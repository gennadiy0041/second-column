// "The company gives Mr. K. the right to sign contracts up to AED 250,000, from 1 January to 31 December 2027": the price of the
// contract must be inside the sum, and its date inside the period.

import { evidence, totalsOf } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { sayDate } from './dates.js';
import { sayMoney } from './say.js';

export const isMandate = (d) => d.label === 'authority to sign';
const UP_TO = /\b(?:up to|not (?:more than|above|exceeding|over)|maximum(?: of)?|(?:must|may|do|does|shall) not exceed|limit(?: is| of|:)?|at most)\s*(?:the (?:sum|amount|value) of\s*)?(?:[a-z]{3}\s*)?$|(?:حتي|لغايه|لا (?:ت|ي)تجاوز|لا (?:ت|ي)زيد(?: \S+){0,2} علي|بحد اقصي|سقف)(?: (?:مبلغ|قيمه))?\s*$/;
const one = (l, by) => (new Set(l.map(by)).size === 1 ? l[0] : null);

function read(d) {
  const sums = d.facts.filter((f) => f.type === 'money' && f.value > 0 && (f.limit === 'max' || f.role === 'limit' || UP_TO.test(low(passageOf(d, f.at).text.slice(0, f.s)))));
  const days = (role) => one(d.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.invalid && role.includes(f.role)), (f) => f.iso);
  return { sum: one(sums, (f) => f.value), from: days(['start']), to: days(['end', 'valid']) };
}
const priceOf = (deal) => { const T = totalsOf(deal).filter((t) => t.value > 0 && t.kind !== 'old'); return { T, net: T.find((t) => t.vat === 'excl') ?? T.find((t) => t.kind === 'subtotal') ?? T.slice().sort((a, b) => a.value - b.value)[0] ?? null }; };

export const hasMandate = (deal, d) => { if (!isMandate(d) || deal === d) return false; const m = read(d); return (!!m.sum && !!priceOf(deal).net) || (!!(m.from || m.to) && !!deal.issued?.iso); };

export function compareMandate(deal, d) {
  const findings = [];
  const m = read(d);
  const { T, net } = priceOf(deal);
  const E = (x, f) => evidence(x, f.at, f.s, f.e, { value: f.iso ?? f.value });
  const data = { a: deal.file, b: d.file };
  if (m.sum && net) {
    const c = net.currency ?? m.sum.currency;
    const over = T.filter((t) => t.value > m.sum.value * 1.0001);
    const all = net.value > m.sum.value * 1.0001;
    findings.push({
      key: `mandate:${deal.file}|${d.file}`, kind: 'policy', status: all ? S.disagrees : over.length ? S.look : S.agrees,
      title: all || over.length ? `The ${titleOf(deal)} is for ${sayMoney((all ? net : over[0]).value, c)}. "${d.file}" gives the right to sign up to ${sayMoney(m.sum.value, m.sum.currency ?? c)}` : `The price of the ${titleOf(deal)} is inside the right to sign, ${sayMoney(m.sum.value, m.sum.currency ?? c)}`,
      detail: !all && over.length ? 'Without VAT the price is inside this sum. With VAT it is above it.' : '', evidence: [E(deal, all || !over.length ? net : over[0]), E(d, m.sum)], data,
    });
  }
  const day = deal.issued?.iso;
  if (day && (m.from || m.to)) {
    const early = m.from && day < m.from.iso;
    const late = m.to && day > m.to.iso;
    findings.push({
      key: `mandate-day:${deal.file}|${d.file}`, kind: 'date', status: early || late ? S.disagrees : S.agrees,
      title: late ? `The right to sign in "${d.file}" ended on ${sayDate(m.to.iso)}, the ${titleOf(deal)} is dated ${sayDate(day)}` : early ? `The right to sign in "${d.file}" starts on ${sayDate(m.from.iso)}, the ${titleOf(deal)} is dated ${sayDate(day)}` : `The right to sign was valid on ${sayDate(day)}`,
      detail: '', evidence: [E(d, early ? m.from : m.to ?? m.from), E(deal, deal.issued)], data,
    });
  }
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: findings.length ? `${(bad.length ? bad : findings).map((f) => f.title).join('; ')}.` : 'The paper gives no sum and no period.', findings, none: !findings.length };
}
