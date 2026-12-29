// Pairs of clauses: first by the rules (table row, number, order), then looked at by the language model.
// The model decides only which clause belongs to which. Amounts, dates and words of a pair are compared by code, as before.
// The limits below and in match.js were measured with the files in the folder "model" (see model/README.md). They hold for whole
// clauses in English and Arabic, not for short labels.

import { partsOf } from './clauses.js';
import { together } from './match.js';

const LEAD = /^\s*(?:(?:clause|article|section|البند|المادة|بند|مادة)\s*)?\(?[\d٠-٩]{1,2}(?:\s?[.\-/]\s?[\d٠-٩]{1,2}){0,3}\)?\s*[.):\-–]?\s*/iu;
// The number of a clause says nothing about its subject, and the two languages can count in their own way.
export const bare = (t) => t.replace(LEAD, '').trim();
const LONG = 26; // signs; shorter texts look alike to the model, so the rules keep them
const SENTENCE = 40;
// Names of firms in two alphabets score low, and they are compared by code.
const FIRM = /\b(?:L\.?L\.?C|FZE|FZCO|FZ-LLC|P\.?J\.?S\.?C|PSC|Ltd|Inc|GmbH|represented by)\b|ذ\s?\.\s?م\s?\.\s?م|م\s?\.\s?م\s?\.\s?ح/i;
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const wholeClause = (p) => bare(p.text).length >= LONG;

// P: the result of pairClauses(doc, other). Returns the same shape with
//   used      'rules' (the model agrees with the pairs of the rules), 'model' (its pairs are taken), null (it had nothing to read)
//   failed    why the model gave no answer; the pairs of the rules stay
//   read      { en, ar }: how many clauses of each language it read
//   against   number of pairs of the rules that the model turns down
//   unsure    clauses without a sure partner; nothing in them was compared
//   pairs[]   score; odd: true where the two neighbours speak of different subjects; back: true where the Arabic text stands
//             earlier than the partner of a clause before it, so the two languages have another order
export async function pairWithModel(doc, other, P, model) {
  const same = { ...P, used: null, failed: null, read: { en: 0, ar: 0 }, against: 0, unsure: [] };
  if (!model) return same;
  const place = (d) => { const n = new Map(d.passages.map((g, i) => [g.id, i])); return (x, y) => n.get(x.at) - n.get(y.at) || x.s - y.s; };
  let short = [];
  let E;
  let A;
  let rules = [];
  let spare = [P.enAlone, P.arAlone].map((l) => l.some((p) => !wholeClause(p))); // is there a short text without a partner: in English, in Arabic
  if (P.how === 'none') {
    // No table, no numbers, no order: the sentences of both languages, wherever they stand
    const all = (d, lang) => d.passages.filter((g) => (g.part ?? 'body') === 'body' && !g.table).flatMap(partsOf).filter((p) => p.lang === lang && /\p{L}{3}/u.test(p.text)).map((p) => ({ ...p, file: d.file }));
    [E, A] = [all(doc, 'en'), all(other ?? doc, 'ar')];
    if ([E, A].some((l) => l.filter((p) => bare(p.text).length >= SENTENCE).length < 3)) return same;
    spare = [E, A].map((l) => l.some((p) => !wholeClause(p)));
    [E, A] = [E, A].map((l) => l.filter(wholeClause));
  } else {
    short = P.pairs.filter((x) => !wholeClause(x.en) || !wholeClause(x.ar));
    const L = P.pairs.filter((x) => !short.includes(x));
    if (!L.length) return same;
    E = [...L.map((x) => x.en), ...P.enAlone.filter(wholeClause)].sort(place(doc));
    A = [...L.map((x) => x.ar), ...P.arAlone.filter(wholeClause)].sort(place(other ?? doc));
    rules = L.map((x) => [E.indexOf(x.en), A.indexOf(x.ar)]);
  }
  const texts = [...E, ...A].map((p) => bare(p.text));
  let v;
  try {
    v = await model.embed(texts);
    if (v?.length !== texts.length || v.some((x) => !x?.length || x.length !== v[0].length)) throw new Error('The language model gave a wrong answer.');
  } catch (e) {
    return { ...same, failed: String(e?.message ?? e) };
  }
  const read = { en: E.length, ar: A.length };
  const r = together(E.map((_, i) => A.map((_, j) => dot(v[i], v[E.length + j]))), rules);
  if (r.used === 'rules') {
    const odd = (p, x) => p.odd && bare(x.en.text).length >= SENTENCE && !FIRM.test(x.en.text) && !FIRM.test(x.ar.text);
    return { ...same, used: 'rules', read, pairs: P.pairs.map((x) => { const p = r.pairs.find((q) => E[q.i] === x.en); return p ? { ...x, score: p.score, odd: odd(p, x) } : x; }) };
  }
  let far = -1;
  const back = new Set(r.pairs.filter((p) => { const b = p.j < far; far = Math.max(far, p.j); return b; }));
  const left = r.left.map((i) => E[i]);
  const right = r.right.map((j) => A[j]);
  // When every text of one language has a partner, the short ones too, what is left in the other language has none.
  // A low score alone does not say that: half of a clause that was cut in two scores as low.
  const alone = (!left.length && !spare[0]) || (!right.length && !spare[1]);
  return {
    ...P, how: 'meaning', used: 'model', failed: null, read, against: r.against, uneven: [],
    pairs: [...short, ...r.pairs.map((p) => ({ en: E[p.i], ar: A[p.j], how: p.how, score: p.score, ...(back.has(p) ? { back: true } : {}), ...(E[p.i].row ? { row: E[p.i].row } : {}) }))],
    enAlone: [...P.enAlone.filter((p) => !wholeClause(p)), ...(alone ? left : []).map((p) => ({ ...p, byModel: true, empty: false }))],
    arAlone: [...P.arAlone.filter((p) => !wholeClause(p)), ...(alone ? right : []).map((p) => ({ ...p, byModel: true, empty: false }))],
    unsure: alone ? [] : [...left, ...right],
  };
}
