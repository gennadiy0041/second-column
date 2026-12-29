// "Monthly salary AED 11,000" in the contract and AED 11,500 in the offer letter: amounts that have one name in two papers.
// Only names that mean one thing in a contract with a person or a tenant. Also the first day of work, a payment with its day,
// and the final number of guests. Everything else is left to the other checks.

import { evidence } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { CHANGE } from './changes.js';
import { plural, sayMoney, sayNumber } from './say.js';
import { round2 } from './values.js';
import { sayDate } from './dates.js';

const OTHER = /separate|another|additional|\bextra\b|\bother\b|second|(?:^|\s)(?:اخر|اضافي|منفصل)/;
const SALARY = /salary|الراتب|راتب/;
const NAMES = [
  ['basic salary', /\bbasic(?: salary| pay)?$|(?:ال)?راتب (?:ال)?اساسي$|^\s*(?:ال)?اساسي$/, true],
  ['housing', /\b(?:housing|accommodation)(?: allowance)?$|(?:بدل )?(?:ال)?سكن$/, true],
  ['transport', /\btransport(?:ation)?(?: allowance)?$|(?:بدل )?(?:ال)?(?:نقل|مواصلات)$/, true],
  ['monthly salary', /\b(?:monthly |gross |total |full )+salary(?: per month)?$|\bsalary(?: per month)?$|(?:ال)?راتب (?:ال)?(?:شهري|اجمالي)$/, true],
  ['monthly rent', /\bmonthly rent$|\brent per month$|(?:ال)?ايجار (?:ال)?شهري$/, false],
  ['amount of one cheque', /\b(?:cheques|checks)$|(?:^|\s)(?:ال)?شيكات$|\b(?:each|every|one) (?:cheque|check)$|(?:^|\s)(?:قيمه )?كل شيك$/, false],
  ['security deposit', /\bsecurity deposit$|\bdeposit$|(?:مبلغ )?(?:ال)?تامين$|تامين مسترد$/, false],
];
// "AED 144,000 per annum", "annual salary": the same pay, told for the whole year
const YEAR_AFTER = /^\s*\)?\s*(?:gross |net )?(?:\(?(?:per|a|each|every)\s+(?:annum|year)|annually|yearly|p\.? ?a\b|\/\s?(?:year|yr)|(?:درهم\S*|ريال\S*)?\s*(?:سنويا|في السنه|بالسنه|كل سنه))/;
const YEAR_BEFORE = /\b(?:annual|yearly)(?: (?:gross|total|basic|full))? (?:salary|pay|rent)$|\b(?:salary|rent) per (?:year|annum)$|(?:راتب|ايجار)(?: (?:ال)?اجمالي)? (?:ال)?سنوي$/;
const JOIN = /\s*(?:\((?:aed|usd|eur|sar|kzt)\)|(?<!\p{L})(?:of the \p{L}+|is|are|of|will be|amounts to|equals|هو|هي|يبلغ|تبلغ|قدره|قدرها|بمبلغ|بقيمه|aed|usd|eur|sar|kzt)|[:=–-])\s*$/u;

// name -> the one amount of this paper, or nothing when the paper gives two of them
export function namedAmounts(doc) {
  const all = low(doc.passages.map((g) => g.text).join('\n'));
  const out = new Map();
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.limit || !(f.value >= 50) || ['vat', 'penalty', 'discount', 'old_total'].includes(f.role)) continue;
    const g = passageOf(doc, f.at);
    // "a separate deposit of AED 2,000": not the one of the contract
    if (OTHER.test(low(g.text.slice(Math.max(0, f.s - 60), f.s)).split(/[.;](?=\s)/).pop())) continue;
    // "AED 4,200 for the deposit"
    if (/^\s*\)?\s*(?:for|as) (?:the |a )?(?:security )?deposit\b|^\s*(?:درهم\S*|ريال\S*)?\s*(?:ك|لل|مبلغ )تامين(?!\p{L})/u.test(low(g.text.slice(f.e)))) { out.set('security deposit', [...(out.get('security deposit') ?? []), f]); continue; }
    // "Please pay AED 10,700 a month" to a person
    if (/\b(?:pay|pays|paid|gets?|receives?|earns?)(?: (?:him|her|you|them))?\s*(?:[a-z]{3}\s*)?$/.test(low(g.text.slice(0, f.s))) && /^\s*\)?\s*(?:a|per|each|every) month\b/.test(low(g.text.slice(f.e))) && SALARY.test(all)) { out.set('monthly salary', [...(out.get('monthly salary') ?? []), f]); continue; }
    let t = low(g.text.slice(0, f.s)).replace(/\d+(?:\.\d+)?\s?%\s*(?:من|of)\s*(?:\S+\s+){1,4}?(?:اي|that is|i\.e\.|which is|or)\s*(?:[a-z]{3}\s*)?$/, ' ').split(/[.;؛\n](?=\s|$)|,\s+|،\s*|\d\s*(?:درهم|ريال|aed)?/).pop();
    // The name can stand in the cell before the amount.
    if (g.table && !t.trim()) { const row = doc.tables.find((x) => x.id === g.table)?.rows.find((r) => r.includes(g.id)); const before = row?.slice(0, row.indexOf(g.id)).filter(Boolean).pop(); t = before ? low(passageOf(doc, before).text).trim() : ''; }
    for (let i = 0; i < 4; i++) t = t.replace(JOIN, '').trimEnd();
    const n = NAMES.find(([, re, pay]) => re.test(t) && (!pay || SALARY.test(all)))?.[0];
    const year = YEAR_AFTER.test(low(g.text.slice(f.e, f.e + 40))) || YEAR_BEFORE.test(t);
    if (year && (YEAR_BEFORE.test(t) || /^monthly/.test(n ?? '')) && (n === 'monthly salary' || /salary|pay$|راتب/.test(t))) { if (SALARY.test(all)) out.set('salary for a year', [...(out.get('salary for a year') ?? []), f]); continue; }
    if (year && /rent|ايجار/.test(t)) { out.set('rent for a year', [...(out.get('rent for a year') ?? []), f]); continue; }
    if (!n) continue;
    out.set(n, [...(out.get(n) ?? []), f]);
  }
  // "Housing allowance | 3,000" in a table of the pay
  if (SALARY.test(all)) for (const s of doc.sections) {
    if (s.kind !== 'items' || s.lines.some((l) => l.qty || l.price)) continue;
    for (const l of s.lines) {
      const n = l.amount && !l.cancelled && !l.amount.percent ? NAMES.find(([, re, pay]) => pay && re.test(low(l.desc).replace(/\([^)]*\)/g, ' ').trim()))?.[0] : null;
      if (n) out.set(n, [...(out.get(n) ?? []), { type: 'money', value: l.amount.value, currency: l.amount.currency ?? doc.currency, at: l.amount.at, s: 0, e: null }]);
    }
    const t = s.sums.filter((x) => ['total', 'grand', 'subtotal'].includes(x.kind) && x.value > 0);
    if (t.length === 1 && s.lines.some((l) => /basic|الاساسي/.test(low(l.desc))) && !out.has('monthly salary') && !out.has('salary for a year')) out.set('monthly salary', [{ type: 'money', value: t[0].value, currency: t[0].currency ?? doc.currency, at: t[0].at, s: 0, e: null }]);
  }
  for (const [n, l] of out) if (new Set(l.map((f) => f.value)).size !== 1) out.delete(n); else out.set(n, l[0]);
  return out;
}

// "Your start date is 1 June 2027": the first day of work. One day in each paper, or nothing.
const START = /\b(?:start(?:ing)?|joining) date\b[^.\n]{0,25}$|\bfirst (?:working )?day\b[^.\n]{0,25}$|\b(?:starts?|begins?|joins?|works?|employed)\b[^.\n]{0,70}\b(?:from|on|as of)\s*$|\b(?:position|post|job|role)\b[^.\n]{0,120}\b(?:from|as of|starting(?: on)?)\s*$|(?:المباشره|اعتبارا من|يبدا العمل(?: في)?|تاريخ البدء)[^.\n]{0,15}$/;
function firstDay(doc) {
  if (!SALARY.test(low(doc.passages.map((g) => g.text).join('\n')))) return null;
  const l = doc.facts.filter((f) => f.type === 'date' && f.iso && !f.invalid && START.test(low(passageOf(doc, f.at).text.slice(0, f.s))));
  return new Set(l.map((f) => f.iso)).size === 1 ? l[0] : null;
}

// "AED 25,000 by 1 April 2027": an amount with its last day
const BY = /^\s*\)?\s*(?:(?:is|are|will be)\s+)?(?:(?:due|paid|payable)\s+)?(?:by|on|until|before|no later than|not later than|في|قبل|بتاريخ|حتي)\s*(?:the\s*)?$/;
function payDays(doc) {
  const out = [];
  for (const m of doc.facts) {
    if (m.type !== 'money' || m.limit || !(m.value > 0)) continue;
    const t = passageOf(doc, m.at).text;
    const d = doc.facts.find((x) => x.type === 'date' && x.iso && !x.invalid && x.at === m.at && x.s >= m.e && BY.test(low(t.slice(m.e, x.s))));
    if (d) out.push({ m, d });
  }
  return out;
}

// "The final number of guests is 194" in the letter, and the bill for them
const FINAL = /\bfinal (?:number|count|head-?count)\b[^.\d]{0,40}$|العدد النهائي[^.\d]{0,40}$/;
export const finalCount = (doc) => { const l = doc.facts.filter((f) => ['number', 'count'].includes(f.type) && f.value > 1 && Number.isInteger(f.value) && FINAL.test(low(passageOf(doc, f.at).text.slice(Math.max(0, f.s - 90), f.s)))); return new Set(l.map((f) => f.value)).size === 1 ? l[0] : null; };
const billed = (doc) => doc.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines).filter((l) => l.qty && l.price && !l.cancelled);

// "School discount 10%" in the table of the contract and "thank you for the 10% discount" in the letter
function discount(doc) {
  const l = doc.facts.filter((f) => f.type === 'percent' && !f.limit && f.value > 0 && (/^\s*\)?\s*(?:\p{L}+ )?(?:discount|rebate|خصم)/u.test(low(passageOf(doc, f.at).text.slice(f.e))) || /(?:discount|rebate|خصم)\s*(?:of|is|قدره|بنسبه|:|\()?\s*$/.test(low(passageOf(doc, f.at).text.slice(0, f.s)))));
  return new Set(l.map((f) => f.value)).size === 1 ? l[0] : null;
}

export const hasFinal = (letter, bill) => bill.type === 'invoice' && !!finalCount(letter) && billed(bill).length > 0;
// [name, the paper with the month, the paper with the year]
const YEARS = [['monthly salary', 'salary for a year'], ['monthly rent', 'rent for a year']];
const byYear = (A, B) => YEARS.filter(([m, y]) => (A.has(m) && !B.has(m) && B.has(y)) || (B.has(m) && !A.has(m) && A.has(y)));
export const hasNamed = (a, b) => { const B = namedAmounts(b); return byYear(namedAmounts(a), B).length > 0 || [...namedAmounts(a).keys()].some((n) => B.has(n)) || (!!firstDay(a) && !!firstDay(b)) || (!!discount(a) && !!discount(b)) || (payDays(a).length > 0 && payDays(b).length > 0) || hasFinal(b, a); };

export function compareNamed(a, b) {
  const [A, B] = [namedAmounts(a), namedAmounts(b)];
  const good = [];
  const findings = [];
  const E = (d, f) => evidence(d, f.at, f.s, f.e, { value: f.value });
  // A message that asks for a change gives a new amount on purpose.
  const asksAt = (at) => b.type === 'letter' && CHANGE.test(low(passageOf(b, at).text).replace(/please confirm|to confirm|confirmation|\b(?:dis)?agreements?\b|as agreed|we (?:have )?agreed|additional/g, ' '));
  for (const [n, f] of A) {
    if (n === 'rent for a year') continue; // the price of the lease: the totals are compared elsewhere
    const y = B.get(n);
    if (!y || (f.currency && y.currency && f.currency !== y.currency)) continue;
    // The letter also has the amount of the contract, in other words.
    if (Math.abs(f.value - y.value) >= 0.011 && (b.facts.some((x) => x.type === 'money' && Math.abs(x.value - f.value) < 0.011))) continue;
    if (Math.abs(f.value - y.value) < 0.011) { good.push(E(a, f), E(b, y)); continue; }
    const c = f.currency ?? y.currency;
    findings.push({ key: `named:${a.file}|${b.file}:${n}`, kind: 'price', status: asksAt(y.at) ? S.look : S.disagrees, title: `The ${n} is ${sayMoney(f.value, c)} in the ${titleOf(a)} and ${sayMoney(y.value, c)} in the ${titleOf(b)}`, detail: asksAt(y.at) ? 'The letter can speak of a change.' : 'Both papers speak of one amount.', calc: `${sayNumber(y.value, 2)} - ${sayNumber(f.value, 2)} = ${sayNumber(round2(y.value - f.value), 2)}`, evidence: [E(a, f), E(b, y)], data: { a: a.file, b: b.file } });
  }
  for (const [m, y] of byYear(A, B)) {
    const [dm, M, dy, Y] = A.has(m) && B.has(y) && !B.has(m) ? [a, A.get(m), b, B.get(y)] : [b, B.get(m), a, A.get(y)];
    if (M.currency && Y.currency && M.currency !== Y.currency) continue;
    const c = M.currency ?? Y.currency;
    const whole = round2(M.value * 12);
    // A month can be rounded to one dirham.
    if (Math.abs(whole - Y.value) <= (Number.isInteger(M.value) ? 6 : 0.07)) { good.push(E(dm, M), E(dy, Y)); continue; }
    findings.push({ key: `named:${a.file}|${b.file}:${m}`, kind: 'price', status: asksAt(B.get(y)?.at ?? B.get(m)?.at) ? S.look : S.disagrees, title: `The ${m} is ${sayMoney(M.value, c)} in the ${titleOf(dm)}, and the ${titleOf(dy)} says ${sayMoney(Y.value, c)} for a year`, detail: `Twelve months make ${sayMoney(whole, c)}.`, calc: `${sayNumber(M.value, 2)} x 12 = ${sayNumber(whole, 2)}`, evidence: [E(dm, M), E(dy, Y)], data: { a: dm.file, b: dy.file } });
  }
  const day = (f) => sayDate(f.iso);
  const [p, q] = [firstDay(a), firstDay(b)];
  if (p && q) {
    if (p.iso === q.iso) good.push(E(a, p), E(b, q));
    else findings.push({ key: `named:${a.file}|${b.file}:first day`, kind: 'date', status: asksAt(q.at) ? S.look : S.disagrees, title: `The first day of work is ${day(p)} in the ${titleOf(a)} and ${day(q)} in the ${titleOf(b)}`, detail: 'Both papers speak of one start.', evidence: [E(a, p), E(b, q)], data: { a: a.file, b: b.file } });
  }
  const [u, w] = [discount(a), discount(b)];
  if (u && w && u.value === w.value) good.push(E(a, u), E(b, w));
  else if (u && w) findings.push({ key: `named:${a.file}|${b.file}:discount`, kind: 'price', status: asksAt(w.at) && !/thank|شكر/.test(low(passageOf(b, w.at).text)) ? S.look : S.disagrees, title: `The discount is ${u.value}% in the ${titleOf(a)} and ${w.value}% in the ${titleOf(b)}`, detail: '', evidence: [E(a, u), E(b, w)], data: { a: a.file, b: b.file } });
  const [P, Q] = [payDays(a), payDays(b)];
  for (const y of Q) {
    if (P.some((x) => x.m.value === y.m.value && x.d.iso === y.d.iso)) { const x = P.find((z) => z.m.value === y.m.value && z.d.iso === y.d.iso); good.push(E(a, x.m), E(b, y.m)); continue; }
    const byDay = P.filter((x) => x.d.iso === y.d.iso);
    const bySum = P.filter((x) => x.m.value === y.m.value);
    if (byDay.length === 1 && !bySum.length && !a.facts.some((x) => x.type === 'money' && x.value === y.m.value)) findings.push({ key: `payday:${a.file}|${b.file}:${y.d.iso}`, kind: 'price', status: asksAt(y.m.at) ? S.look : S.disagrees, title: `The payment of ${day(y.d)} is ${sayMoney(byDay[0].m.value, byDay[0].m.currency)} in the ${titleOf(a)} and ${sayMoney(y.m.value, y.m.currency)} in the ${titleOf(b)}`, detail: '', evidence: [E(a, byDay[0].m), E(b, y.m)], data: { a: a.file, b: b.file } });
    else if (bySum.length === 1 && !byDay.length && !b.facts.some((x) => x.type === 'date' && x.iso === bySum[0].d.iso)) findings.push({ key: `payday:${a.file}|${b.file}:${y.m.value}`, kind: 'date', status: asksAt(y.m.at) ? S.look : S.disagrees, title: `The payment of ${sayMoney(y.m.value, y.m.currency)} is due on ${day(bySum[0].d)} in the ${titleOf(a)} and on ${day(y.d)} in the ${titleOf(b)}`, detail: '', evidence: [E(a, bySum[0].d), E(b, y.d)], data: { a: a.file, b: b.file } });
  }
  const n = a.type === 'invoice' ? finalCount(b) : null;
  if (n) {
    const l = billed(a);
    const hit = l.find((x) => x.qty.value === n.value);
    if (hit) good.push(evidence(a, hit.qty.at), E(b, n));
    else if (l.length === 1) findings.push({ key: `final:${a.file}|${b.file}`, kind: 'headcount', status: S.disagrees, title: `The final number is ${sayNumber(n.value)} in the ${titleOf(b)}, and the ${titleOf(a)} is for ${sayNumber(l[0].qty.value)}`, detail: '', calc: `${sayNumber(l[0].qty.value)} - ${sayNumber(n.value)} = ${sayNumber(l[0].qty.value - n.value)}`, evidence: [E(b, n), evidence(a, l[0].qty.at)], data: { a: a.file, b: b.file } });
  }
  if (good.length) findings.push({ key: `named-ok:${a.file}|${b.file}`, kind: 'price', status: S.agrees, title: `${plural(good.length / 2, 'value')} with one meaning ${good.length === 2 ? 'is' : 'are'} the same in the ${titleOf(a)} and the ${titleOf(b)}`, detail: '', evidence: good.slice(0, 6), data: { a: a.file, b: b.file } });
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? `${bad.map((f) => f.title).join('; ')}.` : good.length ? 'The values are the same.' : 'No value has one meaning in both papers.', findings, none: !findings.length };
}
