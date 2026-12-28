// What letters, minutes, requests and approvals say about the terms of the deal: "We deliver by 22 August", "the guarantee is 10%".
// The same words are read in the contract, and the last agreed word must be the one in the contract.

import { evidence, totalsOf, vatRate } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf, codeKey, ev, sayTerm, ratesIn } from './checks.js';
import { sentences, agreed, FIRM } from './changes.js';
import { countsAt } from './counts.js';
import { sayDate } from './dates.js';
import { list, sayMoney, sayNumber } from './say.js';

export const SAID = {
  delivery: 'delivery date', start: 'start date', end: 'end date', warranty: 'warranty', payment_days: 'payment term', notice: 'notice period', delivery_days: 'delivery period',
  contract_term: 'term of the contract', guarantee: 'guarantee', prepayment: 'advance payment', retention: 'retention', penalty: 'penalty for a delay', completion: 'time for the work', secrecy: 'time of secrecy', payback: 'time until the money comes back', fine: 'sum of the penalty', commission: 'commission', royalty: 'royalty', interest: 'interest', service: 'service charge', management: 'management fee', units: 'number of units',
};
const COMES = /deliver|arriv|\bsuppl(?:y|ies)\b|warehouse|hand(?:ed)? ?over|\bship(?:ped|s)?\b|dispatch|تسليم|توريد|(?:ن|ي|ت)سلم|(?:ن|ي|ت)ورد|(?:ت|ي)صل|وصول/;
const THE_DEAL = /contract|agreement|\blease|\bworks?\b|services?\b|\bproject\b|\brent\b|\bjob\b|\blicen[cs]es?\b|(?:ال)?(?:عقد|اتفاقيه|اعمال|عمل|خدمه|خدمات|ايجار|مشروع|تنفيذ)/;
const NOT_ALL = /\b(?:first|second|third|fourth|partial|part|sample|samples|test|trial|proof|draft|drawings?|remaining|rest|batch|documents?|invoice|reply|answer|spare)\b|الاولي|الثانيه|الثالثه|جزء|جزيي|عينه|عينات|تجريبي|الباقي|المتبقي|المستندات|مسوده|الرد/;
const PART_PAY = /\b(?:first|second|third|fourth|partial|part|remaining|rest|balance)\b|الاولي|الثانيه|الثالثه|جزء|الباقي|المتبقي/;
const BEFORE_OLD = /(?:instead of|rather than|\bnot|\bwas|\bwere|had been|previously|formerly|until now|earlier|\bold(?: \w+)?(?: is| was)?|\bfirst (?:offer|proposal|draft)[^.\d]{0,30}|بدلا من|بدل|عوضا عن|وليس|(?:^|\s)(?:لا|كان|كانت)|سابقا)\s*(?:only )?(?:on |by |the |a |an |of |for |within |after |يوم |في |عن |خلال )*$/;
// "The course starts on ...", "We start on ..."
const BEGINS = /\b(?:we|you|(?:the )?(?:course|training|lessons?|classes|rental|hire|maintenance|support|subscription|coverage|policy|campaign|tenancy|cleaning|catering|transport|duty)) (?:will |shall |can )?(?:start|begin|end)s?\b|(?:يبدا|تبدا|نبدا|بدايه|بدء|ينتهي|تنتهي)\S* (?:ال)?(?:دوره|تدريب|دروس|صيانه|دعم|اشتراك|حمله|تنظيف|نقل|تامين)/;
const MOVES = /mov|chang|postpon|exten|shift|reschedul|bring|brought|increas|reduc|\bcut\b|rais|lower|\bgoes\b|\bgo\b|تاجيل|يوجل|نوجل|نقل|تغيير|تتغير|يتغير|تمديد|يمدد|تعديل|يعدل|تعدل|زياده|يزيد|رفع|يرفع|تخفيض|يخفض|خفض|تقديم/;
const PAST = /\b(?:was|were|had been|has been|have been|already)\b[^.]{0,20}\b(?:delivered|received|sent|paid|supplied)\b|\bdelivered on\b|\breceived on\b|(?:^|\s)(?:تم|تمت|سبق)(?:\s|$)/;
const IF = /^\s*(?:\d+[.)]\s*)?(?:but |and |و)?(?:if|unless|in case|should you|اذا|لو|في حال)(?!\p{L})/u;
const QUESTION = /\?\s*$|؟\s*$|^\s*(?:hello|hi|dear)?[^.]{0,30}\b(?:can|could|would|will) (?:you|we|it)\b[^.]*\?|\bis it possible\b|\bwe (?:would like|ask|propose|suggest|hope|want|request)\b|\bplease (?:consider|check|tell|say)\b|(?:^|\s)(?:هل|نقترح|نامل|نود|نطلب|نرجو)(?:\s|$)/;
const YES = /(?:^|\n|[.,!]\s*)\s*(?:yes|ok|okay|sure|fine|of course|agreed|نعم|حسنا|تمام|بالتاكيد)(?!\p{L})|\byes[,.]/u;
const ABOUT_ME = /\b(?:i|my)\b[^.]{0,40}\b(?:leave|holiday|travel|flight|fly|return|back|arrive|trip)|سفري|عودتي|اجازتي|رحلتي/;

const days = (f) => (f.unit === 'year' ? ['month', f.value * 12] : f.unit === 'week' ? ['day', f.value * 7] : [f.unit, f.value]);
const keyOf = (f) => (f.type === 'date' ? f.iso : f.type === 'money' ? `${f.value}${f.per ?? ''}` : f.type === 'percent' ? `${f.value}%` : f.type === 'count' ? String(f.value) : `${days(f).join(' ')}${f.working ? ' working' : ''}`);
export const saySaid = (f) => (f.type === 'date' ? sayDate(f.iso) : f.type === 'money' ? sayMoney(f.value, f.currency) : f.type === 'count' ? sayNumber(f.value) : sayTerm(f));
const alike = (a, b) => {
  if (keyOf(a) === keyOf(b)) return true;
  if (a.type !== 'duration' || b.type !== 'duration') return false;
  const [x, y] = [days(a), days(b)];
  return x[0] !== y[0] && ['day', 'month'].includes(x[0]) && ['day', 'month'].includes(y[0]) && !!a.working === !!b.working && (x[0] === 'month' ? x[1] * 30 === y[1] : y[1] * 30 === x[1]);
};

const RETAINED = /retention|retain|deposit|\bbond\b|guarantee|محتجز|تامين|ضمان|كفاله/;
const FOR_TERM = /\b(?:subscription|lease|licen[cs]e|contract|agreement|rent(?:al|ing)?|hire|tenancy|policy|membership)\b[^.;]{0,90}\b(?:for|of|runs for|lasts)\s*(?:a (?:term|period) of\s*)?$|(?:عقد|ايجار|استيجار|اشتراك|اتفاقيه|استئجار)(?!\p{L})[^.;]{0,90}(?:لمده|مدته|مدتها)\s*$/u;
const PERCENTS = [['commission', /\bcommission\b|\bbrokerage\b|عموله/], ['royalty', /\broyalt/], ['interest', /\binterest\b|(?:^|\s)(?:ال)?فايده/], ['service', /\bservice charge\b|رسوم (?:ال)?خدمه/], ['management', /\bmanagement fee\b|رسوم (?:ال)?اداره/]];
// Which term of the deal does this value belong to?
function topic(f, t, pos, whole) {
  if (f.type === 'money') return 'fine';
  const near = t.slice(0, pos);
  if (f.type === 'date') {
    if (f.partial || f.ambiguous) return null;
    if (['due', 'valid', 'issue', 'signed'].includes(f.role)) return null;
    if (f.role === 'delivery' || (COMES.test(t) && !/pay|invoice|visit|meet|دفع|فاتوره|زياره|اجتماع/.test(t) && (!f.role || MOVES.test(t)))) return COMES.test(t) || f.role === 'delivery' ? 'delivery' : null;
    if (['start', 'end'].includes(f.role) && f.strong && (THE_DEAL.test(t) || BEGINS.test(t)) && /^(?:ends?$|ending|expir|terminat|commenc|start|begin|effective|in force|with effect|ينتهي|تنتهي|الانتهاء|انتهاء|نهايه|يبدا|تبدا|البدء|البدايه|بدايه|يسري|تسري|ابتداء|اعتبارا)/.test(f.word ?? '')) return f.role;
    return null;
  }
  if (f.type === 'percent') {
    const own = near.split(/[,،;؛]\s|\n/).pop();
    const n = PERCENTS.find(([, re]) => re.test(own)) ?? PERCENTS.find(([, re]) => { const m = re.exec(t.slice(pos + (f.e - f.s))); return m && m.index < 14; });
    if (n && !/advance|retention|\bbond\b|مقدم|محتجز/.test(own)) return n[0];
    if (['prepayment', 'retention', 'guarantee', 'penalty'].includes(f.role)) return f.role;
    if (f.role && f.role !== 'stage') return null;
    if (/guarantee|\bbond\b|ضمان|كفاله/.test(t) && !/warrant/.test(t)) return 'guarantee';
    if (/\bkeeps?\b|hold back|retain|retention|(?:ن|ي|ت)حتجز|محتجز/.test(near)) return 'retention';
    if (/in advance|before (?:we|the work|you) (?:start|begin)|مقدما|مقدمه/.test(t) && !f.role) return 'prepayment';
    return null;
  }
  if (f.type === 'duration') {
    if (/probation|\btrial\b|تجرب/.test(t)) return null; // "during the probation period the notice is 14 days"
    if (/\bsecre|confidential|non-?disclos|سري|(?:ال)?كتمان/.test(near.slice(-110)) && ['month', 'year'].includes(f.unit)) return 'secrecy';
    if (/(?:paid|given|sent) back|\breleas\w*|\breturn(?:s|ed)?\b|\brefund\w*|(?:ي|ت)?رد(?:ها|ه)? |(?:ي|ت)عاد|استرداد/.test(near.slice(-60)) && RETAINED.test(whole ?? t)) return 'payback';
    if (f.whole) return 'contract_term';
    // "I approve the subscription for 24 months"
    if ([null, 'term'].includes(f.role) && ['month', 'year'].includes(f.unit) && FOR_TERM.test(/^(?:لمده|مدته|مدتها)/.test(t.slice(pos)) ? `${near}لمده ` : near) && !/warrant|guarantee|notice|\bfee\b|\bprice\b|\bpay|ضمان|كفاله|اشعار|(?:ي|ت)دفع/.test(near.slice(-90))) return 'contract_term';
    if (f.work) return 'completion';
    if (['warranty', 'payment_days', 'delivery_days', 'notice'].includes(f.role)) return f.role;
    if (f.role && f.role !== 'term') return null;
    if (/notice|اخطار|اشعار/.test(near.slice(-40)) || /^[^.,;]{0,25}(?:notice|اخطار|اشعار)/.test(t.slice(pos + (f.e - f.s)))) return 'notice';
    if (/warrant|guarantee|ضمان|كفاله/.test(t) && ['month', 'year'].includes(f.unit)) return 'warranty';
  }
  return null;
}

const COMMERCE = /\bhires?\b|\brents?\b|\bteach|استيجار|تاجير|(?:ي|ت|ن)وجر|\bgives?\b|\bhands? over|\breceiv|\bincludes?\b|^\s*[-–•*]\s*\d|(?:ي|ت)سلم|(?:ي|ت)ستلم|استلم|order|confirm|accept|agree|approv|\boffer|\bneed|deliver|suppl|\bbuy|\bprice|quot|contract|maintain|instal|provid|نوكد|نطلب|طلب|نوافق|موافق|اعتماد|توريد|شراء|قبول|عرض|سعر|عقد|تركيب|صيانه|تقديم/;

const MONEY = /(?:aed|usd|eur|sar|kzt|dhs|\$|€)\s*\d|\d\s*(?:aed|usd|eur|sar|kzt|dhs|dirham|درهم|ريال|دولار)/;
// [{ key, f, old, ask, date }] in the order of the text
export function saidIn(doc) {
  const out = [];
  const S1 = sentences(doc);
  const whole = low(doc.passages.map((g) => g.text).join('\n')).replace(/^.*(?:subject|re|الموضوع)\s*:.*$/gm, ' ');
  // Each mail of a thread has its own date.
  let when = doc.issued?.iso ?? null;
  const dateAt = new Map();
  for (const g of doc.passages) { const d = g.text.length < 90 && doc.facts.find((f) => f.type === 'date' && f.at === g.id && f.role === 'issue' && !f.partial); if (d) when = d.iso; dateAt.set(g.id, when); }
  // "Penalty for a delay: AED 500 per day"
  const fines = doc.facts.filter((f) => f.type === 'money' && f.role === 'penalty' && !f.inGrid && !f.limit && !f.soft && /^\s*\)?\s*(?:per|for (?:each|every)|a|each|every)\s+(?:\p{L}+\s+)?(?:day|week|hour)\b|^\s*\S{0,8}\s*(?:عن كل|لكل|في) (?:ال)?(?:يوم|اسبوع|ساعه)/u.test(low(passageOf(doc, f.at).text.slice(f.e, f.e + 40))));
  // "AED 95 per user per month"
  const rates = doc.type === 'invoice' ? [] : ratesIn(doc).filter((r) => !r.f.inGrid && !/^(?:day|week|month|year|hour|quarter|يوم|شهر|سنه|ساعه|اسبوع)$/.test(r.unit)).map((r) => ({ ...r.f, rateUnit: r.unit }));
  const all = [...fines, ...rates, ...doc.facts.filter((f) => ['date', 'percent', 'duration'].includes(f.type) && !f.inGrid && !f.limit && !f.soft), ...countsAt(doc), ...doc.facts.filter((f) => f.role === 'headcount' && f.noun && (!f.limit || f.group) && !f.inGrid && !f.job && !f.unsure && f.value > 1).map((f) => ({ ...f, people: true }))];
  for (const f of all) {
    const x = S1.find((y) => y.g.id === f.at && f.s >= y.s && f.e <= y.e + 1) ?? { s: 0, e: passageOf(doc, f.at)?.text.length ?? 0, text: passageOf(doc, f.at)?.text ?? '' };
    const t = low(x.text);
    const pos = f.s - x.s;
    if (IF.test(t) || (doc.type === 'letter' && ABOUT_ME.test(t))) continue;
    let key = f.rateUnit ? `rate:${f.rateUnit}` : f.people ? `people:${stemOf(f.noun)}` : f.type === 'count' ? (f.told || COMMERCE.test(t) || MONEY.test(t) ? `units:${f.head}` : null) : topic(f, t, pos, low(passageOf(doc, f.at)?.text ?? ''));
    if (!key || (f.type === 'date' && PAST.test(t))) continue;
    // "The first delivery is on 1 March": a part has its own date.
    if (['delivery', 'delivery_days', 'payment_days'].includes(key) && (key === 'payment_days' ? PART_PAY : NOT_ALL).test(t.slice(Math.max(0, t.slice(0, pos).search(/[^,،;]*$/)), pos)) || (f.type === 'count' && NOT_ALL.test(t))) continue;
    // "20 tons on 5 February and 20 tons on 15 February": two parts, not the whole quantity
    const inside = (y) => y !== f && y.at === f.at && y.s >= x.s && y.e <= x.e + 1;
    if (f.type === 'count' && !f.people && all.some((y) => inside(y) && y.type === 'count' && y.head === f.head) && (all.some((y) => inside(y) && y.type === 'count' && y.head === f.head && y.value === f.value) || doc.facts.filter((y) => inside(y) && y.type === 'date').length > 1)) continue;
    const before = t.slice(Math.max(0, pos - 60), pos);
    const next = all.find((y) => y !== f && y.at === f.at && y.type === f.type && y.s >= f.e && y.s < x.e);
    const to = next && /^\s*(?:days|months|weeks|يوما|ايام|شهرا|اشهر)?\s*(?:to|until|الي|ليصبح|لتصبح|حتي)\s*(?:the |يوم )?$/.test(low(passageOf(doc, f.at).text.slice(f.e, next.s)));
    // "from 30 August to 22 August", "22 August instead of 30 August": the old value
    const old = BEFORE_OLD.test(before) || !!(to && MOVES.test(t) && !(f.type === 'date' && /\bto\b/.test(t) && !COMES.test(t) && THE_DEAL.test(t)));
    const again = all.some((y) => y !== f && y.at === f.at && y.type === f.type && y.s >= x.s && y.e <= x.e + 1);
    if (old && !again && /(?:\bnot|لا)\s*$/.test(before)) continue; // "not 5%" without another value
    const ask = QUESTION.test(t) && !FIRM.test(t.replace(QUESTION, ' ')) ? !(YES.test(whole) || FIRM.test(whole.replace(t, ' ').replace(/\b(?:please|kindly)\b[^.\n]*/g, ' '))) : !agreed(doc);
    out.push({ key, f, old, ask, date: dateAt.get(f.at) ?? null, doc });
  }
  return out;
}

// "The Client tells the final number of guests by 17 November": the number in the contract is not the last one.
const LATER = /(?:final|exact|actual|definitive) (?:number|count|head-?count)|العدد (?:النهايي|الفعلي)/;
const stemOf = (w) => low(w).replace(/^ال(?=\p{L}{3})/u, '').replace(/s$/, '').replace(/(?:ين|ون|ا)$/, '');
// "Yes, agreed: AED 18,500 without VAT": the price of the whole deal in a letter or in minutes
const PRICE = /\b(?:price|fee|fees|sum|amount|total|cost|costs)\b|\bfor (?:aed|usd|eur|sar|kzt)|سعر|مبلغ|قيمه|اتعاب|(?:ال)?اجر(?:ه)?(?!\p{L})|تكلفه|اجمالي|مقابل/u;
const NOT_PRICE = /\b(?:per|each|every|monthly|weekly|daily|hourly|advance|deposit|down ?payment|penalt\w*|fine|discount|sav(?:e|es|ing)|budget|limit|up to|maximum|at least|minimum|vat of|tax of|paid|already|balance|remaining|rest|instal?ment|first|second|third|half|part|extra|additional|delivery|transport|shipping|install?ation|training|option(?:al)?|last year|other|another|competitor|their|compare\w*|worth|insurance|guarantee|cheques?|salary|rent|allowance)\b|لكل|شهري|يومي|مقدم|عربون|تامين|غرامه|خصم|ميزانيه|سقف|دفعه|قسط|متبقي|باقي|اضافي|توصيل|نقل|تركيب|تدريب|عرض اخر|راتب|ايجار|شيك|ضمان|واحد|للوحده/;
function pricesIn(doc) {
  const out = [];
  const S1 = sentences(doc);
  const when = new Map(saidDates(doc));
  const asked = /\?|؟/;
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.inGrid || f.limit || f.per || f.twin || !(f.value >= 100) || ['vat', 'unit_price', 'penalty', 'guarantee', 'discount', 'prepayment', 'retention', 'stage', 'part', 'change'].includes(f.role)) continue;
    const x = S1.find((y) => y.g.id === f.at && f.s >= y.s && f.e <= y.e + 1);
    if (!x) continue;
    const t = low(x.text);
    if (IF.test(t) || NOT_PRICE.test(t) || !(PRICE.test(t) || FIRM.test(t))) continue;
    const pos = f.s - x.s;
    out.push({ f, doc, old: f.role === 'old_total' || BEFORE_OLD.test(t.slice(Math.max(0, pos - 60), pos)), ask: asked.test(t) || (QUESTION.test(t) && !FIRM.test(t)), firm: FIRM.test(t) || f.role === 'new_total', date: when.get(f.at) ?? doc.issued?.iso ?? null });
  }
  return out;
}
const letters1 = (d) => d.type === 'letter' || d.type === 'record';
// Is there a price that was agreed in the letters, and is it the price of the contract?
export function agreedPrice(deal, papers, rate = 5) {
  const T = totalsOf(deal).filter((t) => t.kind !== 'old' && t.value > 0);
  if (!T.length) return null;
  const k = 1 + rate / 100;
  const mine = (v) => T.find((t) => [t.value, t.value * k, t.value / k].some((z) => Math.abs(z - v) <= 0.02));
  const l = papers.filter(letters1).flatMap(pricesIn).map((x, i) => ({ ...x, i })).sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '') || a.i - b.i);
  const firm = l.filter((x) => x.firm && !x.ask && !x.old);
  const last = firm[firm.length - 1];
  if (!last) return null;
  // Both prices stand in the letters: one was the offer, the other one was agreed. A price that stands alone can be the price of something else.
  const before = l.filter((x) => x !== last && mine(x.f.value) && !(x.firm && !x.old && !x.ask && (x.date ?? '') === (last.date ?? '')));
  const hit = mine(last.f.value);
  if (hit) return { ok: true, last, t: hit };
  if (!before.length || deal.facts.some((f) => f.type === 'money' && Math.abs(f.value - last.f.value) < 0.011) || (last.f.currency && T[0].currency && last.f.currency !== T[0].currency)) return null;
  return { ok: false, last, t: mine(before[before.length - 1].f.value), was: before[before.length - 1] };
}
// Each mail of a thread has its own date.
function saidDates(doc) {
  let when = doc.issued?.iso ?? null;
  return doc.passages.map((g) => { const d = g.text.length < 90 && doc.facts.find((f) => f.type === 'date' && f.at === g.id && f.role === 'issue' && !f.partial); if (d) when = d.iso; return [g.id, when]; });
}
export function comparePrice(deal, papers, { signed = false } = {}) {
  const p = agreedPrice(deal, papers, vatRate(deal) ?? 5);
  if (!p) return { result: 'The letters do not agree on a price.', findings: [], none: true };
  const E = (d, x) => evidence(d, x.at, x.s, x.e, { value: x.value });
  const c = p.last.f.currency ?? deal.currency;
  const later = signed && deal.issued?.iso && p.last.date > deal.issued.iso;
  const f = p.ok
    ? { key: `said-price:${deal.file}`, kind: 'price', status: S.agrees, title: `The price in the ${titleOf(deal)} is the price that was agreed in "${p.last.doc.file}"`, detail: '', evidence: [E(deal, p.t), E(p.last.doc, p.last.f)], data: { a: deal.file, b: p.last.doc.file } }
    : { key: `said-price:${deal.file}`, kind: 'price', status: later ? S.explained : S.disagrees, title: `The ${titleOf(deal)} says ${sayMoney(p.t.value, c)}. The last agreed price in "${p.last.doc.file}" is ${sayMoney(p.last.f.value, c)}`, detail: later ? `The letter is newer than the ${titleOf(deal)}.` : 'The price in the contract was named earlier, and then it was changed.', ...(later ? { explainedBy: [p.last.doc.file] } : {}), calc: `${sayNumber(p.t.value, 2)} - ${sayNumber(p.last.f.value, 2)} = ${sayNumber(p.t.value - p.last.f.value, 2)}`, evidence: [E(deal, p.t), E(p.last.doc, p.last.f), E(p.was?.doc ?? p.last.doc, p.was?.f ?? p.last.f)], data: { a: deal.file, b: p.last.doc.file, what: 'price', va: p.t.value, vb: p.last.f.value } };
  return { result: `${f.title}.`, findings: [f], none: false };
}

const PAPERS = ['letter', 'record', 'purchase_request', 'other', 'unknown'];
export const isPaper = (d) => PAPERS.includes(d.type);
export const hasSaid = (deal, d, lists = false) => { const mine = new Set(saidIn(deal).map((x) => x.key)); return saidIn(d).some((x) => mine.has(x.key) && !(lists && x.key.startsWith('people:'))); };

export function compareSaid(deal, papers, { amendments = [], signed = false, lists = false } = {}) {
  const mine = saidIn(deal).filter((x) => !x.old);
  const changed = amendments.flatMap(saidIn).filter((x) => !x.old);
  const said = papers.flatMap((d) => saidIn(d));
  const findings = [];
  const good = [];
  const names = [];
  const name = (key) => (key.startsWith('units:') ? SAID.units : key.startsWith('people:') ? 'number of people' : key.startsWith('rate:') ? `price for one ${/[a-z]/.test(key) && !/[\u0621-\u064A]/.test(key) ? key.slice(5) : `unit (${key.slice(5)})`}` : SAID[key]);
  for (const key of [...new Set(mine.map((x) => x.key))]) {
    const have = [...mine, ...changed].filter((x) => x.key === key);
    // The mail gives the list price and the price for this deal: the paper has the right one.
    const theirs = said.filter((x) => x.key === key && !x.old).filter((x, _, l) => !(key.startsWith('rate:') && x.f.value !== have[0].f.value && l.some((y) => y.doc === x.doc && y.f.value === have[0].f.value)));
    if (!theirs.length) continue;
    if (/^(?:units|people|rate):/.test(key) && new Set(have.map((x) => x.f.value)).size !== 1) continue;
    // The list of names has its own check. "about 40 guests" and a quarter of them are two different things.
    if (key.startsWith('people:') && (lists || LATER.test(low(deal.passages.map((g) => g.text).join('\n'))) || ![...have, ...theirs].some((x) => x.f.strong || x.doc.facts.some((y) => y.role === 'headcount' && y.strong && y.value === x.f.value)) || new Set(theirs.map((x) => x.f.value)).size !== 1 || Math.max(have[0].f.value, theirs[0].f.value) > 2 * Math.min(have[0].f.value, theirs[0].f.value))) continue;
    const mineIs = (x) => have.some((h) => alike(h.f, x.f));
    const firm = theirs.filter((x) => !x.ask);
    const E = (x) => evidence(x.doc, x.f.at, x.f.s, x.f.e, { value: x.f.iso ?? x.f.value });
    const hit = firm.filter(mineIs);
    // The word that counts is the last one. Papers without a date come first.
    const at = (x) => x.date ?? '';
    const last = firm.reduce((m, x) => (at(x) > m ? at(x) : m), '');
    const other = firm.filter((x) => !mineIs(x));
    const late = other.filter((x) => at(x) === last || !last);
    const base = { evidence: [E(have[0])], data: { a: deal.file, said: key } };
    const kind = key.startsWith('people:') ? 'headcount' : key.startsWith('units:') ? 'quantity' : ['delivery', 'start', 'end'].includes(key) ? 'date' : 'term';
    if (!firm.length) {
      const x = theirs.find((y) => !mineIs(y));
      if (x) findings.push({ ...base, key: `said:${deal.file}|${x.doc.file}:${key}`, kind, status: S.look, soft: true, title: `"${x.doc.file}" asks for ${saySaid(x.f)} (${name(key)}), the ${titleOf(deal)} says ${saySaid(have[0].f)}`, detail: 'No paper in the folder accepts it.', evidence: [E(have[0]), E(x)], data: { ...base.data, b: x.doc.file } });
      continue;
    }
    // Signed first, changed later: the letter is the newer word.
    if (!hit.length && signed && deal.issued?.iso && late.every((x) => at(x) > deal.issued.iso)) { findings.push({ ...base, key: `said:${deal.file}|${late[0].doc.file}:${key}`, kind, status: S.explained, title: `The ${name(key)} was ${saySaid(have[0].f)} in the ${titleOf(deal)}. "${late[0].doc.file}" changed it to ${saySaid(late[0].f)}`, detail: `The letter is newer than the ${titleOf(deal)}.`, explainedBy: [late[0].doc.file], evidence: [E(have[0]), E(late[0])], data: { ...base.data, b: late[0].doc.file } }); continue; }
    if (hit.length && (!other.length || hit.some((x) => at(x) >= last || !late.length))) {
      good.push(E(have.find((h) => alike(h.f, hit[0].f))), E(hit[hit.length - 1]));
      names.push(name(key));
      const was = [...other, ...said.filter((x) => x.key === key && x.old && !mineIs(x))][0];
      const by = hit[hit.length - 1];
      if (was) findings.push({ ...base, key: `said:${deal.file}|${was.doc.file}:${key}`, kind, status: S.explained, title: `The ${name(key)} was first ${saySaid(was.f)}. ${`"${by.doc.file}" says ${saySaid(by.f)}`}, as in the ${titleOf(deal)}`, detail: `Explained by "${by.doc.file}".`, explainedBy: [by.doc.file], evidence: [E(have.find((h) => alike(h.f, by.f))), E(by), E(was)], data: { ...base.data, b: was.doc.file } });
      continue;
    }
    const x = late[0] ?? other[0];
    const many = new Set(have.map((h) => keyOf(h.f))).size;
    const now = late.map((y) => keyOf(y.f));
    const clear = new Set(now).size === 1;
    const place = have.filter((h) => h.doc === deal);
    findings.push({
      ...base, key: `said:${deal.file}|${x.doc.file}:${key}`, kind, status: clear && many === 1 && !(!!x.f.working !== !!have[0].f.working) ? S.disagrees : S.look,
      title: `The ${name(key)} is ${saySaid(have[0].f)} in the ${titleOf(deal)} and ${saySaid(x.f)} in ${x.doc.type === 'letter' || x.doc.type === 'unknown' ? `"${x.doc.file}"` : `the ${titleOf(x.doc)}`}`,
      detail: hit.length ? `"${hit[0].doc.file}" had ${saySaid(hit[0].f)}, and "${x.doc.file}" is newer.` : many > 1 ? `The ${titleOf(deal)} has more than one value: ${list([...new Set(have.map((h) => saySaid(h.f)))])}.` : 'Both papers speak of one deal.',
      evidence: [E(have[0]), ...late.filter((y, i) => late.findIndex((z) => z.doc === y.doc) === i).slice(0, 3).map(E)],
      data: { ...base.data, b: x.doc.file, what: name(key), va: have[0].f.iso ?? have[0].f.value, vb: x.f.iso ?? x.f.value, ...(many === 1 && clear ? { places: place.map((h) => h.f), now: x.f } : {}) },
    });
  }
  if (good.length) findings.push({ key: `said-ok:${deal.file}`, kind: 'term', status: S.agrees, title: `The ${list([...new Set(names)])} ${new Set(names).size === 1 ? 'is' : 'are'} the same in the ${titleOf(deal)} and in the letters and notes`, detail: '', evidence: good.slice(0, 8), data: { a: deal.file } });
  const bad = findings.filter((f) => [S.disagrees, S.look].includes(f.status));
  return { result: findings.length ? `${(bad.length ? bad : findings).map((f) => f.title).join('; ')}.` : `The other papers do not speak of the terms of the ${titleOf(deal)}.`, findings, none: !findings.length };
}
