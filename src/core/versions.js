// Two files that carry one number: "Contract v1.docx" and "Contract v2 final.docx". Which one will be signed?

import { evidence, totalsOf, vatRate } from './facts.js';
import { fold } from './normal.js';
import { STATUS, titleOf, alignTotals, codeKey, matchItems, itemsOf, termsOf, termKey, sayTerm, TERMS } from './checks.js';
import { nameOf } from './doctype.js';
import { sayDate } from './dates.js';
import { list, plural, sayMoney, sayNumber, short } from './say.js';

// One document in two versions: the same kind and the same number, or no number and the same title.
export function sameDocument(a, b) {
  if (a === b || a.type !== b.type || ['unknown', 'other', 'policy', 'letter', 'annex', 'people_list', 'payment_table'].includes(a.type)) return false;
  if (a.number && b.number) return codeKey(a.number.code) === codeKey(b.number.code);
  if (a.number || b.number) return false;
  const head = (d) => d.passages.slice(0, 3).map((g) => fold(g.text)).join(' | ');
  return head(a).length > 12 && head(a) === head(b);
}

// Two versions of one document have most of their text in common, or at least the same title line.
// A list, a record of work or a payment sheet can carry the same number, but it reads differently.
export function alikeText(a, b) {
  const words = (d) => d.passages.filter((g) => g.part === 'body' || g.part === undefined).map((g) => fold(g.text)).join(' ').split(' ').filter(Boolean).slice(0, 6000);
  const pairs = (w) => new Set(w.slice(1).map((x, i) => `${w[i]} ${x}`));
  const [A, B] = [pairs(words(a)), pairs(words(b))];
  if (!A.size || !B.size) return false;
  let n = 0;
  for (const x of A) if (B.has(x)) n++;
  const title = (d) => (d.typeAt ? fold(d.passages.find((g) => g.id === d.typeAt)?.text ?? '') : '');
  // A short list repeats the names and amounts of the order. Two versions of one text have about the same length.
  if (Math.min(A.size, B.size) < Math.max(A.size, B.size) * 0.45 && title(a) !== title(b)) return false;
  return n / Math.min(A.size, B.size) >= 0.4 || (title(a).length > 8 && title(a) === title(b) && n / Math.min(A.size, B.size) >= 0.2);
}

export function compareVersions(a, b) {
  const name = `${nameOf(a)}${a.number ? ` ${a.number.code}` : ''}`;
  const base = { key: `versions:${a.file}|${b.file}`, kind: 'versions', data: { a: a.file, b: b.file, name } };
  const lines = (d) => d.passages.filter((g) => g.part === 'body' || g.part === undefined).map((g) => ({ g, t: fold(g.text) })).filter((x) => x.t);
  const [la, lb] = [lines(a), lines(b)];
  const [ta, tb] = [new Set(la.map((x) => x.t)), new Set(lb.map((x) => x.t))];
  const [oa, ob] = [la.filter((x) => !tb.has(x.t)), lb.filter((x) => !ta.has(x.t))];
  const top = (d) => evidence(d, (d.number ?? {}).at ?? d.typeAt ?? d.passages[0].id, d.number?.s ?? 0, d.number?.e ?? null);
  if (!oa.length && !ob.length) {
    return { result: 'The two files have the same text.', findings: [{ ...base, status: STATUS.agrees, title: `Two files hold the same text: the ${name}`, detail: `"${a.file}" and "${b.file}".`, evidence: [top(a), top(b)] }] };
  }
  if (!alikeText(a, b)) {
    const title = `Two files carry the number of the ${name}, and their texts are different`;
    return { result: `${title}.`, findings: [{ ...base, status: STATUS.look, soft: true, title, detail: `"${a.file}" and "${b.file}". They do not look like two versions of one text. One of them may be another paper of the same deal.`, evidence: [top(a), top(b)] }] };
  }
  const diffs = [];
  const ev = [];
  const E = (d, x) => evidence(d, x.at, x.s ?? 0, x.e ?? null, { value: x.value ?? x.iso ?? null });
  const r = alignTotals(totalsOf(a), totalsOf(b), vatRate(a) ?? vatRate(b) ?? 5);
  if (r && !r.match) { diffs.push(`the price is ${sayMoney(r.a.value, r.a.currency)} and ${sayMoney(r.b.value, r.b.currency)}`); ev.push(E(a, r.a), E(b, r.b)); }
  const [A, B] = [termsOf(a), termsOf(b)];
  for (const role of Object.keys(TERMS)) {
    if (!A[role] || !B[role] || A[role].some((x) => B[role].some((y) => termKey(x) === termKey(y)))) continue;
    diffs.push(`the ${TERMS[role]} is ${sayTerm(A[role][0])} and ${sayTerm(B[role][0])}`); ev.push(E(a, A[role][0]), E(b, B[role][0]));
  }
  for (const role of ['issue', 'start', 'end', 'delivery', 'due']) {
    const d = (x) => x.facts.filter((f) => f.type === 'date' && f.role === role && f.iso);
    const [x, y] = [d(a), d(b)];
    if (!x.length || !y.length || x.some((p) => y.some((q) => p.iso === q.iso))) continue;
    diffs.push(`the ${role === 'issue' ? 'date' : `${role} date`} is ${sayDate(x[0].iso)} and ${sayDate(y[0].iso)}`); ev.push(E(a, x[0]), E(b, y[0]));
  }
  for (const [x, y] of matchItems(itemsOf(a), itemsOf(b)).pairs) {
    if (x.qty && y.qty && Math.abs(x.qty.value - y.qty.value) > 0.005) { diffs.push(`the quantity of "${short(x.desc, 50)}" is ${sayNumber(x.qty.value)} and ${sayNumber(y.qty.value)}`); ev.push(evidence(a, x.qty.at), evidence(b, y.qty.at)); }
  }
  const rest = !diffs.length;
  if (rest) { if (oa[0]) ev.push(evidence(a, oa[0].g.id)); if (ob[0]) ev.push(evidence(b, ob[0].g.id)); if (ev.length < 2) ev.push(top(oa[0] ? b : a)); }
  const title = rest ? `Two files are the ${name}, and their texts differ in ${plural(Math.max(oa.length, ob.length), 'place')}` : `Two files are the ${name}, and they differ: ${diffs[0]}`;
  return { result: `${title}.`, findings: [{ ...base, status: STATUS.disagrees, title, detail: `"${a.file}" and "${b.file}".${diffs.length > 1 ? ` Also ${list(diffs.slice(1, 5))}.` : ''} Only one of them can be signed or paid.`, evidence: ev.slice(0, 6), data: { ...base.data, va: r && !r.match ? r.a.value : null, vb: r && !r.match ? r.b.value : null } }] };
}
