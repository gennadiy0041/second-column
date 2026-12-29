// Do the parts of the payment make the whole price? "40% in advance, 30% on delivery, 40% after acceptance" is 110%.

import { evidence, totalsOf } from './facts.js';
import { passageOf } from './read.js';
import { low } from './normal.js';
import { findValues, round2 } from './values.js';
import { STATUS, titleOf } from './checks.js';
import { sayMoney, sayNumber, sayPct } from './say.js';

const REST = /remain|balance|\brest\b|outstanding|الباقي|باقي|المتبقي|متبقي|الرصيد/;
const NOT_SHARE = /cancel|terminat|refund|penalt|delay|increase|interest|discount|الغاء|(?:^|\s)(?:و?الغي|يلغ|تلغ)|فسخ|غرام|تاخير|فايده|خصم(?! (?:ال)?دفع)|\b(?:takes?|gets?|taken|took)\b[^.;]{0,30}\bback\b|recover|recoup|amorti[sz]|\b(?:deduct|taken off|set off|repa(?:y|id))|(?:^|\s)(?:و?[يت]?سترد|و?استرداد|و?[يت]?سترجع|تستقطع|يستقطع)|\b(?:in|from|of) (?:each|every) (?:\w+ )?(?:certificate|invoice|bill)|(?:في|من) كل (?:شهاده|مستخلص|فاتوره)|\btolerance\b|\bplus or minus\b|\bmore or (?:less|fewer)\b|\bquantit\w*[^.;]{0,50}\b(?:more|less|vary|differ|deviate)\b|(?:كميه|عدد)[^.؛]{0,40}(?:تزيد|يزيد|تنقص|ينقص|زياده|نقص)|(?:تزيد|يزيد|تنقص|ينقص|زياده|نقص)[^.؛]{0,20}(?:كميه|عدد)/;
// "11 x AED 1,648.00 = AED 18,128.00" is a line of goods, not a payment.
const FORMULA = /\d[^=\n]{0,40}[x×*][^=\n]{0,40}\d[^=\n]{0,24}=/;
const lineOf = (g, f) => g.text.slice(g.text.lastIndexOf('\n', f.s - 1) + 1, (g.text + '\n').indexOf('\n', f.e));
// "in three parts:", "على ثلاث دفعات:"
const PARTS = /(?:\bin(?:to)?|علي)\s+(\p{L}+|\d{1,2})\s+(?:equal |unequal )?(?:parts|instal?ments|stages|steps|payments|portions|دفعات|اقساط|مراحل|اجزاء)[^:.]{0,40}[:.]/u;
// "AED 93,000 after the approval of the design": an amount with an event is a part of the payment, whatever the event is.
const EVENT = /^\s*\)?\s*(?:\([^)]*\)\s*)?(?:(?:is|are|will be) (?:paid|payable|due) )?(?:after|when|once|on|upon|at|with|before|by|as soon as|بعد|عند|عندما|لدي|قبل|مع|فور)(?!\p{L})/u;
const langOf = (g) => (g.lang === 'ar' ? 'ar' : g.lang === 'en' ? 'en' : 'other');
const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol + 1e-9;

// Payment parts that stand together: [{ lang, type: 'percent' | 'money', facts, text, one }]. one: all in one passage
export function shareGroups(doc) {
  const out = [];
  for (const type of ['percent', 'money']) for (const lang of ['en', 'ar']) {
    let block = null;
    let gap = 0;
    for (const g of doc.passages) {
      if (langOf(g) !== lang || !['body', undefined].includes(g.part)) continue;
      const mine = doc.facts.filter((f) => f.at === g.id && f.type === type && !f.limit && !f.soft && !f.inGrid && !NOT_SHARE.test(low(evidence(doc, f.at, f.s, f.e).quote)) && !(type === 'money' && FORMULA.test(low(lineOf(g, f)))));
      const facts = mine.filter((f) => ['prepayment', 'stage'].includes(f.role));
      // "The Sponsor pays USD 20,000 by 1 June and USD 20,000 by 1 September": each amount has its own day.
      if (type === 'money' && !facts.length && /\bpa(?:y|ys|id|yable|yment)\b|(?:^|\s)(?:و?[يت]?دفع|تسدد|يسدد)/.test(low(g.text))) {
        const dated = mine.filter((f) => [null, 'total', 'stage'].includes(f.role) && /^\s*\)?\s*(?:(?:is|are|will be) (?:paid|payable|due) )?(?:by|on|until|before|not later than|no later than|في|قبل|بتاريخ|حتي)\s+(?:the\s+)?\d/.test(low(g.text.slice(f.e, f.e + 60))));
        if (dated.length > 1) facts.push(...dated);
      }
      // "It is paid in three parts: AED 44,100 when the contract is signed, AED 73,500 when ..."
      const parts = PARTS.exec(low(g.text));
      const n = parts && findValues(parts[1]).find((v) => v.type === 'number')?.value;
      if (n > 1 && facts.length !== n) { const rest = mine.filter((f) => f.role !== 'vat' && f.s >= parts.index + parts[0].length); if (rest.length === n) { facts.length = 0; facts.push(...rest); } }
      if (type === 'money' && facts.length) facts.push(...mine.filter((f) => !facts.includes(f) && f.role === null && EVENT.test(low(g.text.slice(f.e, f.e + 60)))).map((f) => ({ ...f, unsure: true })));
      // "25% when the roof is closed": a part of the payment in words that the agent does not know
      if (type === 'percent' && (facts.length || block)) facts.push(...mine.filter((f) => f.role === null).map((f) => ({ ...f, unsure: true })));
      // "- AED 35,400 when the films are approved": a line that begins with an amount
      if (type === 'money' && (facts.length || block)) facts.push(...mine.filter((f) => f.role === null && /^\s*(?:[-•–*]|\(?[a-z\d][).])\s*(?:[a-z]{3}\s*)?$/.test(low(g.text.slice(g.text.lastIndexOf('\n', f.s - 1) + 1, f.s)))));
      facts.sort((a, b) => a.s - b.s);
      if (!facts.length) { if (block && ++gap > 1) block = null; continue; }
      gap = 0;
      if (!block) { block = { lang, type, facts: [], at: [], text: '' }; out.push(block); }
      block.facts.push(...facts);
      block.at.push(g.id);
      block.text += '\n' + g.text;
    }
  }
  for (const b of out) b.one = b.at.length === 1;
  return out;
}

// "in two instalments of AED 25,500": the amount counts twice.
const WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8, ten: 10, twelve: 12 };
const TIMES = /(\d{1,2}|two|three|four|five|six|eight|ten|twelve)\)?(?: (?:equal|quarterly|monthly|yearly|annual|half-yearly))* (?:instal?ments?|payments?|parts|cheques|checks) of (?:[a-z]{3}\s*)?$/;
const times = (doc, f) => { const m = TIMES.exec(low(passageOf(doc, f.at).text.slice(Math.max(0, f.s - 70), f.s))); return m ? WORDS[m[1]] ?? Number(m[1]) : 1; };
// A deposit that comes back is not a part of the price.
const BACK = /return|refund|given back|paid back|يعاد|تعاد|يرد|ترد|مسترد|استرداد/;
const comesBack = (doc, f) => /deposit|تامين|عربون|وديعه/.test(low(evidence(doc, f.at, f.s, f.e).quote)) && BACK.test(low(passageOf(doc, f.at).text));
const add = (l) => round2(l.reduce((x, f) => x + f.value * (f.times ?? 1), 0));
const unique = (l) => l.filter((f, i) => l.findIndex((x) => x.value === f.value && x.role === f.role) === i);

export function compareShares(doc) {
  const findings = [];
  const good = [];
  const retention = doc.facts.filter((f) => f.type === 'percent' && f.role === 'retention' && !f.limit).map((f) => f.value);
  const groups = shareGroups(doc);
  const E = (f) => evidence(doc, f.at, f.s, f.e, { value: f.value });
  const T = totalsOf(doc).filter((t) => t.value > 0);
  for (const b of groups.filter((x) => x.type === 'percent' && x.facts.length > 1)) {
    const whole = (l) => [0, ...retention].some((r) => near(add(l) + r, 100));
    const parts = b.at.map((id) => b.facts.filter((f) => f.at === id));
    const known = b.facts.filter((f) => !f.unsure);
    const sets = [b.facts, unique(b.facts), known, unique(known), ...parts.filter((l) => l.length > 1)];
    const ok = sets.find((l) => l.length > 1 && whole(l));
    if (ok) { good.push(...ok.map(E)); continue; }
    const set = parts.find((l) => l.length > 1 && add(l) > 100.01) ?? unique(b.facts);
    const sum = add(b.one ? b.facts : set);
    const l = b.one ? b.facts : set;
    if (sum < 100 && REST.test(low(b.text)) && !l.some((f) => REST.test(low(near60(doc, f))))) continue; // "40% in advance and the rest on delivery"
    const roles = l.filter((f) => f.role === 'prepayment').length <= 1;
    findings.push({
      key: `shares:${doc.file}:${b.at[0]}`, kind: 'shares', status: ((b.one || roles) && !l.some((f) => f.unsure)) || (b.one && sum >= 80 && sum < 100 && !retention.length && !REST.test(low(b.text)) && !/retain|retention|kept|withh|محتجز|يحتجز/.test(low(doc.passages.map((g) => g.text).join('\n'))) && /\bpa(?:y|ys|id|yable|yment|yments)\b|invoice|دفع|سداد|تسدد|فاتور/.test(low(b.text))) || (b.one && sum > 100.01 && sum <= 200 && l.every((f) => /\bpa(?:y|id|yable|yment)|due|دفع|سداد|تسدد/.test(low(passageOf(doc, f.at).text)))) ? STATUS.disagrees : STATUS.look, title: `The parts of the payment add up to ${sayPct(sum)}, not 100%`, detail: `They stand in ${b.one ? 'one place' : `${b.at.length} places`} of the ${titleOf(doc)}. ${sum > 100 ? 'The buyer would pay more than the price.' : `${sayPct(round2(100 - sum))} of the price has no date.`}`,
      calc: `${l.map((f) => sayPct(f.value)).join(' + ')} = ${sayPct(sum)}`, evidence: l.slice(0, 5).map(E), data: { doc: doc.file, sum, lang: b.lang },
    });
  }
  // Amounts without percents: AED 10,000 and AED 10,000 of AED 25,000
  for (const b of groups.filter((x) => x.type === 'money').map((x) => ({ ...x, facts: x.facts.filter((f) => !comesBack(doc, f)).map((f) => ({ ...f, times: times(doc, f) })) })).filter((x) => x.facts.length > 1 || x.facts[0]?.times > 1).map((x) => ({ ...x, one: new Set(x.facts.map((f) => f.at)).size === 1 }))) {
    if (groups.some((x) => x.type === 'percent' && x.facts.length > 1 && x.at.some((id) => b.at.includes(id))) || !T.length) continue;
    const known = b.facts.filter((f) => !f.unsure);
    const sets = [b.facts, unique(b.facts), known, unique(known)].filter((l) => l.length);
    if (sets.some((l) => T.some((t) => near(add(l), t.value, 0.51)))) { good.push(...b.facts.map(E)); continue; }
    const sum = add(b.facts);
    const t = T.find((x) => x.kind === 'contract') ?? T[0];
    if (sum < t.value && REST.test(low(b.text)) && !b.facts.some((f) => REST.test(low(near60(doc, f))))) continue;
    findings.push({
      key: `shares-sum:${doc.file}:${b.at[0]}`, kind: 'shares', status: (b.one && sum > Math.max(...T.map((x) => x.value))) || ((b.facts.length > 1 || b.facts[0].times > 1) && new Set(T.map((x) => x.value)).size === 1 && !REST.test(low(b.text)) && Math.abs(sum - t.value) < t.value * 0.2) ? STATUS.disagrees : STATUS.look, title: `The payments add up to ${sayMoney(sum, t.currency)}, the price is ${sayMoney(t.value, t.currency)}`, detail: `Both stand in the ${titleOf(doc)}.`,
      calc: `${b.facts.map((f) => `${f.times > 1 ? `${f.times} x ` : ''}${sayNumber(f.value, 2)}`).join(' + ')} = ${sayNumber(sum, 2)}`, evidence: [...b.facts.slice(0, 4).map(E), evidence(doc, t.at, t.s, t.e, { value: t.value })], data: { doc: doc.file, sum, want: t.value, lang: b.lang },
    });
  }
  // One mistake in both languages is one point.
  for (const f of [...findings]) { const first = findings.find((x) => x.title === f.title); if (first !== f) { first.evidence.push(...f.evidence); findings.splice(findings.indexOf(f), 1); } }
  if (good.length) findings.push({ key: `shares-ok:${doc.file}`, kind: 'shares', status: STATUS.agrees, title: `The parts of the payment make the whole price in the ${titleOf(doc)}`, detail: '', evidence: good.slice(0, 6), data: { doc: doc.file } });
  const bad = findings.filter((f) => f.status !== STATUS.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : good.length ? 'The parts of the payment add up to 100%.' : 'The parts of the payment are not all given as numbers.', findings, none: !findings.length };
}
const near60 = (doc, f) => { const t = passageOf(doc, f.at).text; return t.slice(Math.max(0, f.s - 30), Math.min(t.length, f.e + 12)); };

export const hasShares = (doc) => shareGroups(doc).some((b) => b.facts.length > 1 || (b.type === 'money' && b.facts.some((f) => times(doc, f) > 1)));
