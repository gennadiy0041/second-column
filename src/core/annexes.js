// "The dates and amounts are in the Payment Plan (Annex A)": a paper that belongs to the contract and is not in the folder.
// The person signs it, too. So the sheet names it, with the words of the contract.

import { evidence, sentenceAt } from './facts.js';
import { fold, low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { nameOf } from './doctype.js';
import { short } from './say.js';

const TAG = /(?:\b(annex(?:ure)?|appendix|schedule|exhibit|attachment|enclosure)|(?<!\p{L})(?:ال|لل|بال|وال)?(ملحق|مرفق))\s*(?:(?:no\.?|number|رقم)\s*)?\(?([a-h]|\d{1,2}|[ابجد])\)?(?![\p{L}\d]|[./-]\d)/gu;
const LETTER = { ا: 'a', ب: 'b', ج: 'c', د: 'd' };
const tagsIn = (text) => [...low(text).matchAll(TAG)].map((m) => ({ no: LETTER[m[3]] ?? String(Number(m[3]) || m[3]), s: m.index, e: m.index + m[0].length }));
const topOf = (d) => [d.file.replace(/\.[a-z]+$/i, '').replace(/[_.-]+/g, ' '), ...d.passages.filter((g) => g.text.trim() && g.part !== 'footer').slice(0, 5).map((g) => g.text.slice(0, 90))];
// "the Cheque Schedule", "the Bill of Quantities": a paper without a number
const PAPER = /\b(?:in|see|as (?:in|per)|under|according to) the ((?:attached |enclosed )?(?:bill of quantities|(?:[a-z-]+ ){1,2}(?:schedule|sheet|list|plan|programme|specification|roster)))\b(?! (?:below|above|of (?:this|the) (?:contract|agreement)))/g;
const PLAIN = /^(?:the|and|for|with|from|annex|appendix|schedule|sheet|list|plan|attached|enclosed|no|of|in)$/;
const bones = (t) => fold(t).split(' ').filter((w) => w.length > 2 && !PLAIN.test(w)).map((w) => w.replace(/s$/, ''));
const PARTS = ['people_list', 'price_schedule', 'payment_table', 'annex', 'record', 'other', 'unknown', 'quote', 'order', 'purchase_request'];

export function missingPapers(main, docs) {
  if (!main || !['contract', 'order', 'purchase_order', 'amendment'].includes(main.type)) return [];
  const body = main.passages.filter((g) => (!g.part || g.part === 'body') && g.text.trim());
  const others = docs.filter((d) => d !== main && d.type !== 'policy');
  const free = new Set(others.filter((d) => PARTS.includes(d.type) || (d.type === 'contract' && topOf(d).some((t) => /^\W*(?:annex|appendix|schedule|(?:ال)?ملحق|(?:ال)?مرفق)/u.test(low(t))))));
  for (const d of [...free]) if (topOf(d).some((t) => tagsIn(t).some((x) => x.s < 4))) free.delete(d); // it has a number of its own
  // The annexes that stand in the paper itself, and the ones that are files
  const heads = body.filter((g) => g.text.length < 110 && tagsIn(g.text).some((t) => t.s < 4 && !/[.;]\s*$/.test(g.text) && !/^\s*(?:is|are|shows?|gives?|has|contains?|lists?)\b/.test(low(g.text).slice(t.e))));
  const inside = new Set(heads.flatMap((g) => tagsIn(g.text).slice(0, 1).map((t) => t.no)));
  const files = new Map();
  for (const d of others) for (const t of topOf(d)) for (const x of tagsIn(t)) if (!files.has(x.no)) files.set(x.no, d);
  const out = [];
  const seen = new Set();
  for (const g of body) {
    if (heads.includes(g) || (g.lang === 'ar' && body.some((x) => x.lang === 'en' && tagsIn(x.text).length))) continue;
    for (const t of tagsIn(g.text)) {
      const before = low(g.text).slice(0, t.s);
      if (seen.has(t.no) || inside.has(t.no) || files.has(t.no) || /\b(?:will be|to be) (?:agreed|signed|added|made) (?:later )?(?:as|in)\s*$/.test(before)) continue;
      seen.add(t.no);
      // "Payment Plan (Annex A)", "Annex A: list of the machines": a file with these words is this annex.
      const [a, b] = sentenceAt(g.text, t.s, t.e);
      const title = /((?:\p{Lu}[\p{L}-]*\s+(?:of\s+|and\s+)?){1,4})\(?\s*$/u.exec(g.text.slice(a, t.s));
      const w = bones(title?.[1] ?? '');
      const twin = [...free].find((d) => w.length && w.every((x) => bones(topOf(d).join(' ')).includes(x)));
      const taken = twin ?? null;
      if (taken) { free.delete(taken); continue; }
      const s = title && w.length ? a + title.index : t.s;
      out.push({ g, s, e: Math.min(b, t.e), tag: true, say: g.text.slice(s, t.e).trim().replace(/^(?:The|the)\s+/, '').replace(/^\(|(?<!\([^)]*)\)$/g, '') });
    }
  }
  // A file without a number can be the annex: only when more annexes are named than files are left, one of them is missing.
  if (out.length && free.size >= out.length) return [];
  if (!out.length && !files.size && !others.some((d) => PARTS.includes(d.type)) && !main.tables.length) for (const g of body) for (const m of low(g.text).matchAll(PAPER)) {
    if (low(g.text).length !== g.text.length || seen.has(m[1]) || body.some((x) => x !== g && x.text.length < 80 && low(x.text).includes(m[1]))) continue;
    seen.add(m[1]);
    const s = m.index + m[0].length - m[1].length;
    out.push({ g, s, e: s + m[1].length, say: g.text.slice(s, s + m[1].length) });
  }
  return out.slice(0, 4);
}

export function checkAnnexes(main, docs, { unread = [] } = {}) {
  // A file that nobody could read can be the annex. The sheet speaks of this file already.
  const L = unread.length ? [] : missingPapers(main, docs);
  const findings = L.map((x) => ({ key: `annex:${main.file}:${fold(x.say)}`, kind: 'annex', status: S.look, soft: !x.tag, title: `The ${titleOf(main)} names "${short(x.say, 60)}", and it is not in the folder`, detail: `It belongs to the ${nameOf(main)}. Ask for it and read it before you sign.`, evidence: [evidence(main, x.g.id, x.s, x.e)], data: { doc: main.file, what: x.say } }));
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'Every paper that is named is in the folder.', findings, none: !findings.length };
}
