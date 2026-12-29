// A list of cheques or payments without a total, against the price in the contract: "4 cheques", 4 x 46,500 = 186,000.
// The deposit stands next to them and must be the same in both papers.

import { evidence, totalsOf, vatRate } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { round2 } from './values.js';
import { cellNumber } from './tables.js';
import { STATUS as S, titleOf } from './checks.js';
import { DEPOSIT_ROW } from './cheques.js';
import { plural, sayMoney, sayNumber } from './say.js';

const near = (a, b, tol = 0.02) => Math.abs(a - b) <= tol;
const TOTAL = /\btotal\b|\bsum\b|اجمالي|المجموع/;
// "4 post-dated cheques", "in four equal payments", "أربعة شيكات"
const WORDS = [['two', 'اثنين', 'شيكان', 'دفعتين'], ['three', 'ثلاثه', 'ثلاث'], ['four', 'اربعه', 'اربع'], ['five', 'خمسه', 'خمس'], ['six', 'سته', 'ست'], ['seven', 'سبعه', 'سبع'], ['eight', 'ثمانيه', 'ثماني'], ['nine', 'تسعه', 'تسع'], ['ten', 'عشره', 'عشر'], ['eleven'], ['twelve']];
const numberOf = (w) => (/^\d+$/.test(w) ? Number(w) : WORDS.findIndex((l) => l.includes(w)) + 2);
const HOW_MANY = new RegExp(`(?<![\\p{L}\\d.,])(\\d{1,2}|${WORDS.flat().join('|')})(?:\\s*\\(\\s*[\\p{L}\\d]+\\s*\\))?\\s+(?:(?:equal|quarterly|monthly|post-? ?dated|bank|separate|dated) )*(?:cheques?|checks?|payments?|instal?lments?|شيكات|شيك|دفعات|اقساط)(?!\\p{L})`, 'u');
const DEPOSIT = /\bdeposit\b|عربون|مبلغ (?:ال)?تامين|تامينا? قدره/;

// The rows of the only table with a date in each row and one column of amounts
export function paymentRows(doc, { sums = false } = {}) {
  if (doc.type !== 'payment_table' || doc.list.length || doc.tables.length !== 1) return [];
  const t = doc.tables[0];
  // In a spreadsheet some lines of title can stand above the heading.
  const lines = t.rows.map((r) => r.map((id) => (id ? passageOf(doc, id) : null)));
  const from = lines.findIndex((r) => r.filter((g) => g?.text.trim()).length > 1);
  const isSum = (r) => r.some((g) => g && TOTAL.test(low(g.text)) && !/\d/.test(g.text));
  const cells = lines.slice(Math.max(0, from)).filter((r, i) => !i || !sums || !isSum(r));
  if (cells.some((r) => r !== cells[0] && isSum(r))) return [];
  const dated = (g) => g && (g.date || doc.facts.some((f) => f.type === 'date' && f.at === g.id));
  const all = cells.filter((r) => r.some(dated));
  // The deposit stands in the list, and it is no part of the price.
  const body = all.filter((r) => !r.some((g) => g && DEPOSIT_ROW.test(low(g.text))));
  if (body.length < 2 || all.length < cells.length - 1) return [];
  const width = Math.max(...body.map((r) => r.length));
  const head = (c) => low(cells[0][c]?.text ?? '');
  const cols = [...Array(width).keys()].filter((c) => body.every((r) => r[c] && !dated(r[c]) && cellNumber(r[c]) && !cellNumber(r[c]).percent) && (/amount|sum|value|aed|usd|eur|sar|مبلغ|قيمه|درهم/.test(head(c)) || body.every((r) => cellNumber(r[c]).currency)));
  return cols.length === 1 ? body.map((r) => ({ value: cellNumber(r[cols[0]]).value, at: r[cols[0]].id })) : [];
}

const deposits = (doc) => { const l = doc.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && (() => { const t = passageOf(doc, f.at).text; return DEPOSIT.test(low(t.slice(Math.max(0, f.s - 60), f.s)).split(/[.;]\s/).pop()); })()); return new Set(l.map((f) => f.value)).size === 1 ? l[0] : null; };

// "in 4 equal cheques of AED 45,000", "four equal instalments", "أربعة شيكات متساوية": what one payment of the contract is
const EQUAL = /\bequal\b|متساوي/;
function eachOf(base, n) {
  for (const g of base.passages) {
    if (g.table && g.text.length < 40) continue;
    for (const m of low(g.text).matchAll(new RegExp(HOW_MANY, 'gu'))) {
      if (numberOf(m[1]) !== n) continue;
      const end = m.index + m[0].length;
      const tail = low(g.text).slice(end, end + 40);
      const f = /^\s*(?:,\s*)?(?:(?:of|for|at|each|each of|in the amount of|بقيمه|بمبلغ|قيمه كل منها)\s*)+/.test(tail) ? base.facts.find((x) => x.type === 'money' && x.at === g.id && x.s >= end && x.s <= end + 24 && !x.limit) : null;
      if (f) return { at: g.id, s: m.index, e: f.e, value: f.value, currency: f.currency };
      if (EQUAL.test(m[0]) || EQUAL.test(tail.slice(0, 14))) return { at: g.id, s: m.index, e: end, value: null };
    }
  }
  return null;
}
// "Security deposit, cheque 100235 | 15 January 2027 | 9,000": the deposit in a row of the list
function depositRow(doc) {
  const l = doc.tables.flatMap((t) => t.rows).map((r) => r.map((id) => (id ? passageOf(doc, id) : null)).filter((g) => g?.text.trim())).filter((r) => r.some((g) => DEPOSIT.test(low(g.text))))
    .map((r) => r.map((g) => ({ g, n: g.date || doc.facts.some((f) => f.type === 'date' && f.at === g.id) ? null : cellNumber(g) })).filter((x) => x.n && !x.n.percent && x.n.value >= 1)).filter((r) => r.length);
  if (l.length !== 1) return null;
  const x = l[0][l[0].length - 1];
  return { at: x.g.id, s: 0, e: x.g.text.length, value: x.n.value, currency: x.n.currency ?? doc.currency };
}
const depositIn = (doc) => deposits(doc) ?? (doc.type === 'payment_table' ? depositRow(doc) : null);

export const hasPayments = (base, doc) => (paymentRows(doc).length > 0 && totalsOf(base).length > 0) || !!eachOf(base, paymentRows(doc, { sums: true }).length) || (doc.type === 'payment_table' && !!deposits(base) && !!depositIn(doc));

export function comparePayments(base, doc) {
  const findings = [];
  const rows = paymentRows(doc);
  const T = totalsOf(base).filter((t) => t.kind !== 'old');
  const R = (x) => evidence(doc, x.at, 0, null, { value: x.value });
  if (rows.length && T.length) {
    const sum = round2(rows.reduce((a, x) => a + x.value, 0));
    const k = 1 + (vatRate(base) ?? 5) / 100;
    const hit = T.find((t) => [1, k, 1 / k].some((q) => near(t.value * q, sum, 0.02 * rows.length)));
    const t = hit ?? T[0];
    const calc = `${rows.slice(0, 8).map((x) => sayNumber(x.value, 2)).join(' + ')}${rows.length > 8 ? ' + ...' : ''} = ${sayNumber(sum, 2)}`;
    const E = [evidence(base, t.at, t.s, t.e, { value: t.value }), ...rows.slice(0, 4).map(R)];
    const key = `payments:${base.file}|${doc.file}`;
    const data = { a: base.file, b: doc.file, sum };
    // The contract says how many payments there are, and all of them stand in the list.
    const all = base.passages.some((g) => HOW_MANY.test(low(g.text)) && [...low(g.text).matchAll(new RegExp(HOW_MANY, 'gu'))].some((m) => numberOf(m[1]) === rows.length)) || base.facts.some((f) => ['number', 'count'].includes(f.type) && f.value === rows.length && /^\s*\)?\s*(?:equal |quarterly |monthly |post-?dated )?(?:cheques?|checks?|payments?|instal?lments?|parts)|^\s*\)?\s*(?:شيك|دفع|قسط|اقساط)/.test(low(passageOf(base, f.at).text.slice(f.core?.[1] ?? f.e))));
    if (hit) findings.push({ key, kind: 'total', status: S.agrees, title: `The ${plural(rows.length, 'payment')} in "${doc.file}" make the price of the ${titleOf(base)}`, detail: '', calc, evidence: E, data });
    else findings.push({ key, kind: 'total', status: all || sum > Math.max(...T.map((x) => x.value)) * k ? S.disagrees : S.look, soft: true, title: `The ${plural(rows.length, 'payment')} in "${doc.file}" add up to ${sayMoney(sum, t.currency ?? doc.currency)}, the ${titleOf(base)} says ${sayMoney(t.value, t.currency ?? base.currency)}`, detail: all ? 'All payments of the contract stand in this list.' : 'The list can be a part of the payments.', calc, evidence: E, data });
  }
  // "4 equal cheques of AED 45,000": every row of the list has this amount, with or without the tax.
  const L = rows.length ? rows : paymentRows(doc, { sums: true }); // also when the list has a row with its total
  const each = L.length ? eachOf(base, L.length) : null;
  if (each) {
    const k = 1 + (vatRate(base) ?? 5) / 100;
    const goal = each.value ?? null;
    const sizes = goal ? [goal, round2(goal * k)] : [];
    const usual = goal ?? L.map((r) => r.value).sort((a, b) => L.filter((r) => near(r.value, b)).length - L.filter((r) => near(r.value, a)).length)[0];
    const fits = (r) => (goal ? sizes.some((s) => near(r.value, s)) : near(r.value, usual, 1));
    const off = L.filter((r) => !fits(r));
    const E1 = evidence(base, each.at, each.s, each.e, goal ? { value: goal } : {});
    if (off.length && off.length <= L.length / 2) {
      const i = findings.findIndex((f) => f.key.startsWith('payments:'));
      if (i >= 0) findings.splice(i, 1);
      findings.push({ key: `payments:${base.file}|${doc.file}`, kind: 'total', status: S.disagrees, title: `The ${titleOf(base)} says ${goal ? `${L.length} payments of ${sayMoney(goal, each.currency ?? base.currency)}` : `${L.length} equal payments`}, one row in "${doc.file}" has ${sayMoney(off[0].value, doc.currency ?? base.currency)}`, detail: off.length > 1 ? `${plural(off.length, 'row is', 'rows are')} different.` : `The other rows have ${sayMoney(L.find(fits).value, doc.currency ?? base.currency)}.`, calc: `${sayNumber(off[0].value, 2)} - ${sayNumber(usual, 2)} = ${sayNumber(round2(off[0].value - usual), 2)}`, evidence: [E1, R(off[0])], data: { a: base.file, b: doc.file } });
    } else if (!off.length && !findings.length) findings.push({ key: `payments:${base.file}|${doc.file}`, kind: 'total', status: S.agrees, title: `The ${plural(L.length, 'payment')} in "${doc.file}" have the amount in the ${titleOf(base)}`, detail: '', evidence: [E1, ...L.slice(0, 4).map(R)], data: { a: base.file, b: doc.file } });
  }
  const [x, y] = [deposits(base), depositIn(doc)];
  if (x && y) {
    const same = near(x.value, y.value);
    findings.push({ key: `deposit:${base.file}|${doc.file}`, kind: 'total', status: same ? S.agrees : S.disagrees, title: same ? `The deposit is the same in the ${titleOf(base)} and "${doc.file}"` : `The deposit is ${sayMoney(x.value, x.currency)} in the ${titleOf(base)} and ${sayMoney(y.value, y.currency)} in "${doc.file}"`, detail: '', evidence: [evidence(base, x.at, x.s, x.e, { value: x.value }), evidence(doc, y.at, y.s, y.e, { value: y.value })], data: { a: base.file, b: doc.file } });
  }
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : findings.length ? 'The payments fit the contract.' : 'There are no payments to compare.', findings, none: !findings.length };
}
