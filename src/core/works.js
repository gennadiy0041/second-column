// A certificate or a record of accepted work names an amount: "finished works for AED 120,000 without VAT".
// The invoice for this work must have the same amount.

import { evidence, totalsOf, vatRate } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { round2 } from './values.js';
import { sentences } from './changes.js';
import { STATUS as S, codeKey, titleOf } from './checks.js';
import { sayMoney, sayNumber } from './say.js';

const DONE = /\b(?:accept(?:s|ed)?|finish(?:ed)?|complet(?:ed|ion)|perform(?:ed)?|carried out|provided|deliver(?:ed)?|certif(?:y|ies|ied)|done|executed)\b|(?:^|\s)(?:تم|تمت|انجز|انجاز|قبول|استلام|نفذ|تنفيذ|اعتماد|المنجزه|المقبوله)/;
const SUM_TO_DATE = /since the (?:start|beginning)|to date|so far|until now|in total since|cumulative|previous|منذ (?:ال)?بدا|حتي (?:الان|تاريخه)|السابق/;
const near = (a, b) => Math.abs(a - b) <= 0.02;

// The amounts of accepted work in a record
export function acceptedSums(doc) {
  if (!['record', 'delivery_note'].includes(doc.type)) return [];
  const out = [];
  for (const x of sentences(doc)) {
    const t = low(x.text);
    if (!DONE.test(t) || SUM_TO_DATE.test(t)) continue;
    const m = doc.facts.filter((f) => f.type === 'money' && f.at === x.g.id && f.s >= x.s && f.e <= x.e && !f.inGrid && !f.limit && !['unit_price', 'vat', 'penalty', 'guarantee', 'part'].includes(f.role));
    if (m.length === 1) out.push(m[0]);
  }
  return out;
}

// One record with one amount, and one invoice: more of them can be about other work.
export function worksPair(docs) {
  const R = docs.filter((d) => acceptedSums(d).length);
  const I = docs.filter((d) => d.type === 'invoice' && totalsOf(d).length);
  if (R.length !== 1 || I.length !== 1 || new Set(acceptedSums(R[0]).map((f) => f.value)).size !== 1) return null;
  const codes = (d) => d.refs.filter((r) => r.strong).map((r) => codeKey(r.code));
  return codes(R[0]).some((c) => codes(I[0]).includes(c)) || codes(R[0]).includes(I[0].number ? codeKey(I[0].number.code) : '') ? [I[0], R[0]] : null;
}

export function compareWorks(invoice, record) {
  const f = acceptedSums(record)[0];
  const k = 1 + (vatRate(invoice) ?? vatRate(record) ?? 5) / 100;
  const cells = invoice.sections.filter((s) => s.kind === 'items').flatMap((s) => [...s.lines.map((l) => l.amount).filter(Boolean), ...s.sums.filter((x) => x.value !== null && ['total', 'subtotal', 'grand'].includes(x.kind))]);
  const all = [...totalsOf(invoice), ...cells];
  const lines = round2(invoice.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines).filter((l) => l.amount && !l.cancelled).reduce((a, l) => a + l.amount.value, 0));
  const fits = (v) => [f.value, f.value * k, f.value / k].some((w) => near(v, round2(w)));
  const hit = all.find((x) => fits(x.value));
  const R = evidence(record, f.at, f.s, f.e, { value: f.value });
  const key = `works:${record.file}|${invoice.file}`;
  const data = { a: record.file, b: invoice.file, va: f.value };
  if (hit || fits(lines)) return { result: 'The invoice has the amount of the accepted work.', findings: [{ key, kind: 'total', status: S.agrees, title: `The amount of the accepted work is the same in "${record.file}" and the ${titleOf(invoice)}`, detail: '', evidence: [R, ...(hit ? [evidence(invoice, hit.at, hit.s, hit.e, { value: hit.value })] : [])], data }] };
  // The nearest amount without VAT: the lines of the invoice, or its total
  const x = [...cells, ...totalsOf(invoice)].filter((y) => y.value > 0).sort((a, b) => Math.abs(a.value - f.value) - Math.abs(b.value - f.value))[0];
  const currency = f.currency ?? invoice.currency;
  const title = `"${record.file}" accepts work for ${sayMoney(f.value, currency)}, the ${titleOf(invoice)} says ${sayMoney(x.value, currency)}`;
  return { result: `${title}.`, findings: [{ key, kind: 'total', status: S.disagrees, title, detail: 'The invoice must have the amount of the work that was accepted.', calc: `${sayNumber(x.value, 2)} - ${sayNumber(f.value, 2)} = ${sayNumber(round2(x.value - f.value), 2)}`, evidence: [R, evidence(invoice, x.at, x.s, x.e, { value: x.value })], data: { ...data, vb: x.value, currency } }] };
}
