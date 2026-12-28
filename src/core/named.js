// "Monthly salary AED 11,000" in the contract and AED 11,500 in the offer letter: amounts that have one name in two papers.
// Only names that mean one thing in a contract with a person or a tenant. Everything else is left to the other checks.

import { evidence } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { CHANGE } from './changes.js';
import { plural, sayMoney, sayNumber } from './say.js';
import { round2 } from './values.js';

const SALARY = /salary|الراتب|راتب/;
const NAMES = [
  ['basic salary', /\bbasic(?: salary| pay)?$|الراتب الاساسي$|^الاساسي$/, true],
  ['housing', /\b(?:housing|accommodation)(?: allowance)?$|(?:بدل )?(?:ال)?سكن$/, true],
  ['transport', /\btransport(?:ation)?(?: allowance)?$|(?:بدل )?(?:ال)?(?:نقل|مواصلات)$/, true],
  ['monthly salary', /\b(?:monthly |gross |total |full )+salary(?: per month)?$|\bsalary(?: per month)?$|(?:ال)?راتب (?:ال)?(?:شهري|اجمالي)$/, true],
  ['monthly rent', /\bmonthly rent$|\brent per month$|(?:ال)?ايجار (?:ال)?شهري$/, false],
  ['security deposit', /\bsecurity deposit$|\bdeposit$|(?:مبلغ )?(?:ال)?تامين$|تامين مسترد$/, false],
];
const JOIN = /\s*(?:\((?:aed|usd|eur|sar|kzt)\)|\b(?:of the \p{L}+|is|are|of|will be|amounts to|equals|:|=|هو|هي|يبلغ|تبلغ|قدره|قدرها|بمبلغ|بقيمه|aed|usd|eur|sar|kzt)\b|[:=–-])\s*$/u;

// name -> the one amount of this paper, or nothing when the paper gives two of them
export function namedAmounts(doc) {
  const all = low(doc.passages.map((g) => g.text).join('\n'));
  const out = new Map();
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.limit || !(f.value >= 50) || ['vat', 'penalty', 'discount', 'old_total'].includes(f.role)) continue;
    const g = passageOf(doc, f.at);
    let t = low(g.text.slice(0, f.s)).split(/[.;؛\n](?=\s|$)|,\s+|،\s*|\d\s*(?:درهم|ريال|aed)?/).pop();
    // The name can stand in the cell before the amount.
    if (g.table && !t.trim()) { const row = doc.tables.find((x) => x.id === g.table)?.rows.find((r) => r.includes(g.id)); const before = row?.slice(0, row.indexOf(g.id)).filter(Boolean).pop(); t = before ? low(passageOf(doc, before).text).trim() : ''; }
    for (let i = 0; i < 4; i++) t = t.replace(JOIN, '').trimEnd();
    const n = NAMES.find(([, re, pay]) => re.test(t) && (!pay || SALARY.test(all)))?.[0];
    if (!n) continue;
    out.set(n, [...(out.get(n) ?? []), f]);
  }
  for (const [n, l] of out) if (new Set(l.map((f) => f.value)).size !== 1) out.delete(n); else out.set(n, l[0]);
  return out;
}

export const hasNamed = (a, b) => { const B = namedAmounts(b); return [...namedAmounts(a).keys()].some((n) => B.has(n)); };

export function compareNamed(a, b) {
  const [A, B] = [namedAmounts(a), namedAmounts(b)];
  const good = [];
  const findings = [];
  const E = (d, f) => evidence(d, f.at, f.s, f.e, { value: f.value });
  // A message that asks for a change gives a new amount on purpose.
  const asks = b.type === 'letter' && CHANGE.test(low(b.passages.map((g) => g.text).join('\n')).replace(/please confirm|to confirm|confirmation/g, ' '));
  for (const [n, f] of A) {
    const y = B.get(n);
    if (!y || (f.currency && y.currency && f.currency !== y.currency)) continue;
    if (Math.abs(f.value - y.value) < 0.011) { good.push(E(a, f), E(b, y)); continue; }
    const c = f.currency ?? y.currency;
    findings.push({ key: `named:${a.file}|${b.file}:${n}`, kind: 'price', status: asks ? S.look : S.disagrees, title: `The ${n} is ${sayMoney(f.value, c)} in the ${titleOf(a)} and ${sayMoney(y.value, c)} in the ${titleOf(b)}`, detail: asks ? 'The letter can speak of a change.' : 'Both papers speak of one amount.', calc: `${sayNumber(y.value, 2)} - ${sayNumber(f.value, 2)} = ${sayNumber(round2(y.value - f.value), 2)}`, evidence: [E(a, f), E(b, y)], data: { a: a.file, b: b.file } });
  }
  if (good.length) findings.push({ key: `named-ok:${a.file}|${b.file}`, kind: 'price', status: S.agrees, title: `${plural(good.length / 2, 'amount')} with one name ${good.length === 2 ? 'is' : 'are'} the same in the ${titleOf(a)} and the ${titleOf(b)}`, detail: '', evidence: good.slice(0, 6), data: { a: a.file, b: b.file } });
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? `${bad.map((f) => f.title).join('; ')}.` : good.length ? 'The amounts are the same.' : 'No amount has one name in both papers.', findings, none: !findings.length };
}
