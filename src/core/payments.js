// A list of cheques or payments without a total, against the price in the contract: "4 cheques", 4 x 46,500 = 186,000.
// The deposit stands next to them and must be the same in both papers.

import { evidence, totalsOf, vatRate } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { round2 } from './values.js';
import { cellNumber } from './tables.js';
import { STATUS as S, titleOf } from './checks.js';
import { plural, sayMoney, sayNumber } from './say.js';

const near = (a, b, tol = 0.02) => Math.abs(a - b) <= tol;
const TOTAL = /\btotal\b|\bsum\b|اجمالي|المجموع/;
// "4 post-dated cheques", "in four equal payments", "أربعة شيكات"
const WORDS = [['two', 'اثنين', 'شيكان', 'دفعتين'], ['three', 'ثلاثه', 'ثلاث'], ['four', 'اربعه', 'اربع'], ['five', 'خمسه', 'خمس'], ['six', 'سته', 'ست'], ['seven', 'سبعه', 'سبع'], ['eight', 'ثمانيه', 'ثماني'], ['nine', 'تسعه', 'تسع'], ['ten', 'عشره', 'عشر'], ['eleven'], ['twelve']];
const numberOf = (w) => (/^\d+$/.test(w) ? Number(w) : WORDS.findIndex((l) => l.includes(w)) + 2);
const HOW_MANY = new RegExp(`(?<![\\p{L}\\d.,])(\\d{1,2}|${WORDS.flat().join('|')})(?:\\s*\\(\\s*[\\p{L}\\d]+\\s*\\))?\\s+(?:(?:equal|quarterly|monthly|post-? ?dated|bank|separate|dated) )*(?:cheques?|checks?|payments?|instal?lments?|شيكات|شيك|دفعات|اقساط)(?!\\p{L})`, 'u');
const DEPOSIT = /\bdeposit\b|عربون|مبلغ (?:ال)?تامين|تامينا? قدره/;

// The rows of the only table with a date in each row and one column of amounts
export function paymentRows(doc) {
  if (doc.type !== 'payment_table' || doc.list.length || doc.tables.length !== 1) return [];
  const t = doc.tables[0];
  const cells = t.rows.map((r) => r.map((id) => (id ? passageOf(doc, id) : null)));
  if (cells.some((r) => r.some((g) => g && TOTAL.test(low(g.text)) && !/\d/.test(g.text) && r !== cells[0]))) return [];
  const dated = (g) => g && (g.date || doc.facts.some((f) => f.type === 'date' && f.at === g.id));
  const body = cells.filter((r) => r.some(dated));
  if (body.length < 2 || body.length < cells.length - 1) return [];
  const width = Math.max(...body.map((r) => r.length));
  const head = (c) => low(cells[0][c]?.text ?? '');
  const cols = [...Array(width).keys()].filter((c) => body.every((r) => r[c] && !dated(r[c]) && cellNumber(r[c]) && !cellNumber(r[c]).percent) && (/amount|sum|value|aed|usd|eur|sar|مبلغ|قيمه|درهم/.test(head(c)) || body.every((r) => cellNumber(r[c]).currency)));
  return cols.length === 1 ? body.map((r) => ({ value: cellNumber(r[cols[0]]).value, at: r[cols[0]].id })) : [];
}

const deposits = (doc) => { const l = doc.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && (() => { const t = passageOf(doc, f.at).text; return DEPOSIT.test(low(t.slice(Math.max(0, f.s - 60), f.s)).split(/[.;]\s/).pop()); })()); return new Set(l.map((f) => f.value)).size === 1 ? l[0] : null; };

export const hasPayments = (base, doc) => (totalsOf(base).length > 0 && paymentRows(doc).length > 0) || (doc.type === 'payment_table' && !!deposits(base) && !!deposits(doc));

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
  const [x, y] = [deposits(base), deposits(doc)];
  if (x && y) {
    const same = near(x.value, y.value);
    findings.push({ key: `deposit:${base.file}|${doc.file}`, kind: 'total', status: same ? S.agrees : S.disagrees, title: same ? `The deposit is the same in the ${titleOf(base)} and "${doc.file}"` : `The deposit is ${sayMoney(x.value, x.currency)} in the ${titleOf(base)} and ${sayMoney(y.value, y.currency)} in "${doc.file}"`, detail: '', evidence: [evidence(base, x.at, x.s, x.e, { value: x.value }), evidence(doc, y.at, y.s, y.e, { value: y.value })], data: { a: base.file, b: doc.file } });
  }
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : findings.length ? 'The payments fit the contract.' : 'There are no payments to compare.', findings, none: !findings.length };
}
