// Pairs of clauses: first by the rules (table row, number, order), then looked at by the language model.
// The model decides only which clause belongs to which. Amounts, dates and words of a pair are compared by code, as before.
// The limits below and in match.js were measured with the files in the folder "model" (see model/README.md). They hold for whole
// clauses in English and Arabic, not for short labels.

import { partsOf, valuesSay } from './clauses.js';
import { together } from './match.js';

const LEAD = /^\s*(?:(?:clause|article|section|البند|المادة|بند|مادة)\s*)?\(?[\d٠-٩]{1,2}(?:\s?[.\-/]\s?[\d٠-٩]{1,2}){0,3}\)?\s*[.):\-–]?\s*/iu;
// The number of a clause says nothing about its subject, and the two languages can count in their own way.
export const bare = (t) => t.replace(LEAD, '').trim();
const LONG = 26; // signs; shorter texts look alike to the model, so the rules keep them
const SENTENCE = 40;
// Names of firms in two alphabets score low, and they are compared by code.
const FIRM = /\b(?:L\.?L\.?C|FZE|FZCO|FZ-LLC|P\.?J\.?S\.?C|PSC|Ltd|Inc|GmbH|represented by)\b|ذ\s?\.\s?م\s?\.\s?م|م\s?\.\s?م\s?\.\s?ح/i;
// "This Arabic version has the clauses in another order": a sentence about the paper itself has no partner, and nothing is missing.
const ABOUT = /^\s*(?:this|the present) (?:is an? )?(?:[a-z]+ ){0,3}(?:version|translation|copy)\b|^\s*(?:هذه|هذا)\s+(?:هي\s+)?(?:ال)?(?:نسخة|ترجمة|نص)(?![\u0621-\u064A])/i;
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
// These have a reason to stand without a partner, so nobody is asked about them.
export const formal = (p) => (FIRM.test(p.text) && bare(p.text).length < 90) || ABOUT.test(bare(p.text));
export const wholeClause = (p) => bare(p.text).length >= LONG;

// P: the result of pairClauses(doc, other). Returns the same shape with
//   used      'rules' (the model agrees with the pairs of the rules), 'model' (its pairs are taken), null (it had nothing to read)
//   failed    why the model gave no answer; the pairs of the rules stay
//   read      { en, ar }: how many clauses of each language it read
//   against   number of pairs of the rules that the model turns down
//   unsure    clauses without a sure partner; nothing in them was compared
//   enAlone, arAlone  clauses without a partner. byBoth: the model finds no text for it, and the count of the clauses shows a gap too.
//                     byModel: only the model says so; doubt: only the number says so, and the model finds a text that may belong to it
//   pairs[]   joined: number of clauses of one language that stand in one clause of the other; score; odd: true where the two neighbours speak of different subjects; back: true where the Arabic text stands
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
    E = [...L.map((x) => x.en), ...P.enAlone.filter(wholeClause), ...(P.rest?.en ?? []).filter(wholeClause)].sort(place(doc));
    A = [...L.map((x) => x.ar), ...P.arAlone.filter(wholeClause), ...(P.rest?.ar ?? []).filter(wholeClause)].sort(place(other ?? doc));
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
  const r = together(E.map((_, i) => A.map((_, j) => dot(v[i], v[E.length + j]))), rules, (i, j) => valuesSay(E[i], A[j]));
  const list = P.how === 'none' || P.how === 'order' || P.how === 'line'; // no clause numbers: the sentences are not a list that can be counted
  if (r.used === 'rules') {
    const odd = (p, x) => p.odd && bare(x.en.text).length >= SENTENCE && !FIRM.test(x.en.text) && !FIRM.test(x.ar.text);
    const pairs = P.pairs.map((x) => { const p = r.pairs.find((q) => E[q.i] === x.en); return p ? { ...x, score: p.score, odd: odd(p, x) } : x; });
    const mates = pairs.filter((x) => x.score !== undefined);
    const [en, ar] = [r.left.map((i) => E[i]), r.right.map((j) => A[j])];
    const seen = await places(E, A, en, ar, mates, model);
    const own = (l) => l.filter((p) => !seen.get(p)?.inside && !ABOUT.test(bare(p.text))).map((p) => (seen.get(p)?.near ? { ...p, doubt: true } : p));
    // Too short for the rules, but the model finds no text for it either.
    const more = (l) => l.filter((p) => seen.get(p)?.none && !formal(p)).map((p) => ({ ...p, byBoth: true }));
    return { ...same, used: 'rules', read, ...withParts(pairs, seen), enAlone: [...own(P.enAlone), ...more(P.rest?.en ?? [])], arAlone: [...own(P.arAlone), ...more(P.rest?.ar ?? [])] };
  }
  let far = -1;
  const back = new Set(r.pairs.filter((p) => { const b = p.j < far; far = Math.max(far, p.j); return b; }));
  const pairs = r.pairs.map((p) => ({ en: E[p.i], ar: A[p.j], how: p.how, score: p.score, ...(back.has(p) ? { back: true } : {}), ...(E[p.i].row ? { row: E[p.i].row } : {}) }));
  const seen = await places(E, A, r.left.map((i) => E[i]), r.right.map((j) => A[j]), pairs, model);
  const [left, right] = [r.left.map((i) => E[i]), r.right.map((j) => A[j])].map((l) => l.filter((p) => !seen.get(p)?.inside && !ABOUT.test(bare(p.text))));
  // When every text of one language has a partner, the short ones too, what is left in the other language has none.
  // A low score alone does not say that: half of a clause that was cut in two scores as low.
  const alone = (!left.length && !spare[0]) || (!right.length && !spare[1]);
  // Two signs together: the model finds no text for the clause although its neighbours have theirs, and one language has more clauses.
  const paired = (L, k, i) => i < 0 || i >= L.length || pairs.some((x) => x[k] === L[i]);
  const lost = (L, k, mine, theirs) => new Set(pairs.length < Math.min(E.length, A.length) * 0.66 || mine.length <= theirs.length || (list && !alone) ? [] : mine.filter((p) => { const i = L.indexOf(p); return seen.get(p)?.none && !formal(p) && (paired(L, k, i - 1) || paired(L, k, i + 1)); }));
  const [noAr, noEn] = [lost(E, 'en', left, right), lost(A, 'ar', right, left)];
  const mark = (l, sure) => l.filter((p) => alone || sure.has(p)).map((p) => ({ ...p, [sure.has(p) ? 'byBoth' : 'byModel']: true, empty: false }));
  return {
    ...P, how: 'meaning', used: 'model', failed: null, read, against: r.against, uneven: [], ...withParts([...short, ...pairs], seen),
    enAlone: [...P.enAlone.filter((p) => !wholeClause(p)), ...mark(left, noAr)],
    arAlone: [...P.arAlone.filter((p) => !wholeClause(p)), ...mark(right, noEn)],
    unsure: alone ? [] : [...left.filter((p) => !noAr.has(p)), ...right.filter((p) => !noEn.has(p))],
  };
}

const sentences = (t) => { const l = bare(t).split(/(?<=[.؛;!?؟])\s+|\n+/).map((x) => x.trim()).filter((x) => x.length >= 20); return l.length > 1 ? l : []; };
const pieces = (t) => { const l = bare(t).split(/(?<=[.؛;!?؟،,])\s+|\n+|\s+(?:and|but)\s+|\s+(?=و[\u0621-\u064A]{3})/).map((x) => x.trim()).filter((x) => x.length >= 20); return l.length > 1 ? l : []; };

// The texts of one paper that the model will probably read, the clauses first. The page lets it begin before the agent asks.
export function textsAhead(doc) {
  const all = (doc?.passages ?? []).filter((g) => (g.part ?? 'body') === 'body').flatMap(partsOf).filter(wholeClause);
  const [en, ar] = ['en', 'ar'].map((l) => all.filter((p) => p.lang === l));
  if (en.length < 3 || ar.length < 3) return [];
  // Another number of clauses: one of them will have no partner, and then the model reads the sentences too.
  const [long, short] = en.length > ar.length ? [en, ar] : [ar, en];
  const more = en.length === ar.length ? [] : [...long.flatMap((p) => sentences(p.text)), ...short.flatMap((p) => [...sentences(p.text), ...pieces(p.text)])];
  return [...new Set([...all.map((p) => bare(p.text)), ...more])];
}

// The clauses that have no partner: does one of them stand inside a longer clause of the other language, or is it nowhere?
// A piece of text belongs to a clause when no other clause of the paper is nearer to it. -> Map(clause -> { none, inside: the pair })
//   none    the pieces of the other language are nearer to other clauses, or none of them is near
//   near    a piece belongs to this clause, but not clearly
//   inside  one piece clearly belongs to this clause; a smaller distance is enough when the clause around it has more sentences than its partner
async function places(E, A, left, right, pairs, model) {
  const out = new Map();
  if (!left.length && !right.length) return out;
  const texts = (L, cut) => L.map((p) => [bare(p.text), ...new Set(cut(p.text))]);
  const both = (t) => [...sentences(t), ...pieces(t)];
  for (const [mine, L, Q, k, q] of [[left, E, A, 'en', 'ar'], [right, A, E, 'ar', 'en']]) {
    if (!mine.length) continue;
    const [own, theirs] = [texts(L, sentences), texts(Q, both)];
    const all = [...own, ...theirs].flat();
    const got = await model.embed(all);
    let n = 0;
    const [vo, vt] = [own, theirs].map((l) => l.map((x) => x.map(() => got[n++])));
    for (const p of mine) {
      const at = L.indexOf(p);
      let best = { by: -1, score: 0, j: -1 };
      vt.forEach((vs, j) => vs.forEach((w) => {
        const score = dot(vo[at][0], w);
        const by = score - Math.max(...vo.flatMap((x, i) => (i === at ? [] : x.map((z) => dot(z, w)))));
        if (by > best.by) best = { by, score, j };
      }));
      const x = pairs.find((y) => y[q] === Q[best.j]);
      const more = x && sentences(x[q].text).length > Math.max(1, sentences(x[k].text).length);
      // Measured with 1298 clauses whose partner was taken out (94 of 100 are "none") and with clauses that stand inside another one (2 of 100).
      const none = best.by < -0.005 || (!(more && best.by >= 0) && ((best.score < 0.84 && best.by < 0.02) || (best.score < 0.86 && best.by < 0.01)));
      const inside = x && !x.odd && best.score >= 0.84 && best.by >= (more ? 0.01 : 0.03) ? x : null;
      out.set(p, { none, inside, near: best.by >= (more ? 0 : 0.022), side: k });
    }
  }
  return out;
}
// Two clauses of one language and the clause of the other language that holds both of them are one pair.
function withParts(pairs, seen) {
  const add = new Map();
  for (const [p, s] of seen) if (s.inside) add.set(s.inside, [...(add.get(s.inside) ?? []), [p, s.side]]);
  return { pairs: pairs.map((x) => { const l = add.get(x); if (!l) return x; const k = l[0][1]; const parts = [x[k], ...l.filter((y) => y[1] === k).map((y) => y[0])]; return { ...x, [k]: { ...x[k], text: parts.map((p) => p.text).join('\n'), parts }, joined: parts.length }; }) };
}
