// "The Contractor keeps an insurance of at least AED 1,000,000 until the end of the works": the certificate must give this sum
// and must be valid on the last day of the contract.

import { evidence } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { sayDate } from './dates.js';
import { sayMoney } from './say.js';

const INSURE = /\binsur|\bindemnity\b|تامين (?:ضد|علي|شامل|ال?مسووليه|ال?طبي|ال?صحي|سيار|مركب)|(?:وثيقه|بوليصه|شهاده) (?:ال)?تامين|(?:ت|ي)ومن علي/;
const DEPOSIT = /deposit|refund|عربون|مسترد|يرد/;
const SUM = /sum insured|insured (?:sum|amount|value)|limit|cover|liability|indemnity|(?:مبلغ|قيمه|حد|سقف) (?:ال)?(?:تامين|تغطيه|مسووليه)|(?:ال)?تغطيه/;
const OFFER = /\binsurance (?:offer|quotation|quote|proposal)\b|\b(?:offer|quotation|quote|proposal) (?:for|of) (?:an? )?insurance\b|عرض (?:ال)?تامين/;
const PAPER = /\binsurance (?:certificate|policy|cover)\b|\bcertificate of insurance\b|(?:وثيقه|بوليصه|شهاده) (?:ال)?تامين/;
const LAST = /\b(?:to|until|till|expir\w*|ends?|valid)\b|(?:^|\s)(?:الي|حتي|ينتهي|تنتهي|انتهاء|لغايه)/;

const heads = (d) => low(`${d.file.replace(/[_.-]+/g, ' ')}\n${d.passages.slice(0, 4).map((g) => g.text.slice(0, 90)).join('\n')}`);
export const isInsurance = (d) => (!['policy', 'invoice', 'price_schedule'].includes(d.type) && OFFER.test(heads(d))) || !['policy', 'invoice', 'quote', 'letter', 'price_schedule'].includes(d.type) && (d.label === 'insurance certificate' || PAPER.test(heads(d)));

const clause = (doc, f) => { const t = passageOf(doc, f.at).text; const a = Math.max(t.lastIndexOf('. ', f.s) + 1, t.lastIndexOf('\n', f.s) + 1, 0); return low(t.slice(Math.max(a, f.s - 160), Math.min(t.length, f.e + 80))); };
function needed(deal) {
  const l = deal.facts.filter((f) => f.type === 'money' && !f.inGrid && f.value >= 1000 && f.limit !== 'max' && INSURE.test(clause(deal, f)) && !DEPOSIT.test(clause(deal, f)) && !/premium|costs?\b|قسط|excess|deductible/.test(clause(deal, f)));
  return new Set(l.map((f) => f.value)).size === 1 ? l[0] : null;
}
function given(cert) {
  const L = cert.facts.filter((f) => f.type === 'money' && f.value >= 1000 && !/premium|excess|deductible|قسط|تحمل/.test(clause(cert, f)));
  const named = L.filter((f) => SUM.test(clause(cert, f)));
  const l = named.length ? named : L;
  return l.length ? l.reduce((m, f) => (f.value > m.value ? f : m)) : null;
}
const lastDay = (doc, test) => { const l = doc.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.invalid && !f.hijri && test(f)); return l.length ? l.reduce((m, f) => (f.iso > m.iso ? f : m)) : null; };
const ends = (cert) => lastDay(cert, (f) => !['issue', 'signed', 'ref_date'].includes(f.role) && (['end', 'valid'].includes(f.role) || LAST.test(low(passageOf(cert, f.at).text.slice(Math.max(0, f.s - 24), f.s)))));
const works = (deal) => lastDay(deal, (f) => f.role === 'end' && !f.limit);

export const hasInsurance = (deal, d) => isInsurance(d) && !isInsurance(deal) && deal !== d && INSURE.test(low(deal.passages.map((g) => g.text).join('\n'))) && ((!!needed(deal) && !!given(d)) || (!!works(deal) && !!ends(d)));

export function compareInsurance(deal, cert) {
  const findings = [];
  const E = (d, f) => evidence(d, f.at, f.s, f.e, { value: f.iso ?? f.value });
  const data = { a: deal.file, b: cert.file };
  const [need, has] = [needed(deal), given(cert)];
  if (need && has && (!need.currency || !has.currency || need.currency === has.currency)) {
    const ok = has.value >= need.value;
    findings.push({ key: `insured:${deal.file}|${cert.file}`, kind: 'term', status: ok ? S.agrees : S.disagrees, title: ok ? `The insurance is for ${sayMoney(has.value, has.currency ?? need.currency)}, and the ${titleOf(deal)} asks for ${sayMoney(need.value, need.currency)}` : `The ${titleOf(deal)} asks for an insurance of ${sayMoney(need.value, need.currency)}, "${cert.file}" says ${sayMoney(has.value, has.currency ?? need.currency)}`, detail: ok ? '' : 'The insured sum is too low.', evidence: [E(deal, need), E(cert, has)], data: { ...data, what: 'insured sum', va: need.value, vb: has.value } });
  }
  const [end, until] = [works(deal), ends(cert)];
  if (end && until) {
    const ok = until.iso >= end.iso;
    findings.push({ key: `insured-until:${deal.file}|${cert.file}`, kind: 'date', status: ok ? S.agrees : S.disagrees, title: ok ? `The insurance is valid until ${sayDate(until.iso)}, after the end of the ${titleOf(deal)}` : `The insurance ends on ${sayDate(until.iso)}, and the ${titleOf(deal)} runs until ${sayDate(end.iso)}`, detail: ok ? '' : 'The last days are not insured.', evidence: [E(deal, end), E(cert, until)], data: { ...data, what: 'end of the insurance', va: end.iso, vb: until.iso } });
  }
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: findings.length ? `${(bad.length ? bad : findings).map((f) => f.title).join('; ')}.` : 'The certificate gives no sum and no last day.', findings, none: !findings.length };
}
