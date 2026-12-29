// The last look before the end. A value of another paper ("Notice for both sides: 30 days") that no check has put next to the
// contract, and that the contract does not have anywhere, is compared with the one value of the contract that has the same meaning.
// Both values must be alone: when the other paper has the value of the contract somewhere, or the other way round, nothing is said.

import { evidence } from './facts.js';
import { low, fold } from './normal.js';
import { passageOf } from './read.js';
import { round2 } from './values.js';
import { cellNumber } from './tables.js';
import { STATUS as S, titleOf, itemsOf, ratesIn, partPrice } from './checks.js';
import { stemOf } from './rates.js';
import { monthEnds, sayDate } from './dates.js';
import { saySaid, notNow } from './said.js';
import { countsAt, noun } from './counts.js';
import { plural, sayMoney, sayNumber } from './say.js';
import { termMonths } from './spans.js';
import { comparePlaces, compareNames, hasPlaces } from './units.js';
import { compareDaily, hasDaily } from './daily.js';
import { compareColumns } from './columns.js';

const near = (a, b) => Math.abs(a - b) < 0.006;
// What a value is about. The nearest meaning before or after the value counts.
const MEANS = {
  duration: [
    ['probation period', /probation|trial period|on trial|(?:ال)?تجرب/], ['notice period', /\bnotice\b|\bterminat|\b(?:end|leave|cancel|stop|quit)\b[^.]{0,30}\b(?:early|earlier|contract|agreement|lease|service)\b|\bleaves? early|اخطار|اشعار|مهله (?:ال)?(?:انهاء|فسخ)|(?:ال)?فسخ|(?:انهاء|(?:ي|ت)نهي) (?:ال)?(?:عقد|اتفاق)/],
    ['paid leave', /(?:annual|yearly|paid|vacation|calendar days of|working days of|days of) (?:leave|holiday)|\bleave\s*(?::|is\b|of\b|per\b|-)|\bvacation|اجازه/],
    ['support', /\bsupport\b|دعم (?:ال)?فني/], ['warranty', /warrant|guarantee|\bdefects?\b|\bfaults?\b|repairs?\b[^.]{0,60}\bfree\b|\bfree\b[^.]{0,30}\brepair|ضمان|كفاله|عيوب|(?:ي|ت)صلح|(?<!\p{L})(?:ي|ت)ضمن(?!\p{L})/],
    ['time for a repair', /\brepair|\bfix(?:es|ed)?\b|\bbroken\b|\bbreakdown|(?:ي|ت)صلح|اصلاح|عطل|اعطال/],
    ['time to replace', /\breplac|\bexchang|(?:ي|ت)ستبدل|استبدال/], ['time to answer', /\brespon[ds]|\banswers?\b|\brepl(?:y|ies)\b|(?<!\p{L})(?:ي|ت)رد(?!\p{L})|(?<!\p{L})(?:ال)?رد علي|\breact|\breaches the|\bcomes? (?:to the|within)|\bon[ -]?site within|استجابه|(?:ي|ت)حضر|(?:ي|ت)صل الفني/u],
    ['payment term', /\bpa(?:y|ys|id|yable|yments?)\b|\binvoices?\b|\bsettle|\bbills?\b|(?:ي|ت|ن)دفع|دفع|سداد|(?:ي|ت)سدد|فاتوره|فواتير/],
    ['delivery time', /deliver|\barriv|hand(?:ed|s)? over|lead time|\bready\b|\bship|تسليم|توريد|(?:ي|ت|ن)سلم|(?:ي|ت|ن)ورد|وصول/],
    ['length of the contract', /\bterm\b|\bruns?\b|\blasts?\b|\bin force\b|\bvalid\b|made for|signed for|مده|(?:ي|ت)سري|ساري/],
    ['hours of work', /^\s*(?:a|per|each|every|in (?:a|each)) (?:week|day)\b|^\s*(?:في|كل) (?:ال)?(?:اسبوع|يوم)|^\s*(?:اسبوعيا|يوميا)|\bhours? (?:a|per|each|every) (?:week|day)|working (?:week|hours|time)|\bwork\b[^.;]{0,40}\b(?:week|day)\b|ساعات (?:ال)?عمل|ساعه (?:في|اسبوعيا|يوميا)/],
  ],
  percent: [
    ['advance payment', /advance|prepay|deposit|\bdown payment|on sign|at sign|(?:with|after) the signature|before (?:the )?(?:start|work|deliver)|up ?front|first (?:part|payment|instal?ment)|مقدم|عند (?:ال)?توقيع|قبل (?:ال)?(?:بدء|بدايه|مباشره)|عربون|الدفعه الاولي/],
    ['price increase', /\b(?:price|fee|rent|cost|salary)s? (?:increase|rise|growth)|\bgo(?:es)? up\b|\bincreas|\braise[sd]?\b|\brises?\b|زياده|(?:ي|ت)?رفع|(?:ي|ت)زداد/], ['retention', /retention|retain|hold back|keeps?\b|محتجز|(?:ي|ت)حتجز/], ['penalty', /\bdelay|\blate\b|penalt|\bfine\b|تاخير|(?:ي|ت)?تاخر|غرام/], ['discount', /discount|rebate|خصم|تخفيض/],
    ['commission', /commission|brokerage|عموله/], ['performance guarantee', /guarantee|\bbond\b|ضمان|كفاله/], ['interest', /interest|فايده/], ['share', /\bshare\b|حصه|نسبه/],
  ],
  date: [
    ['start date', /\bstarts?\b|\bbegins?\b|\bcommenc|\bfirst (?:working )?day\b|\bjoins?\b|\bopens?\b|(?<!\p{L})(?:خاليه?|شاغره?|متاحه?) (?:ابتداء )?من(?!\p{L})|(?:ي|ت|ن)بدا|بدء|بدايه|(?:ي|ت)باشر|مباشره|اول يوم/],
    ['end date', /\bends?\b|\buntil\b|\bexpir|\blast day\b|\bcloses?\b|(?:ي|ت)نتهي|نهايه|انتهاء|اخر يوم/],
    ['delivery date', /deliver|\barriv|\bleaves? the (?:\w+ )?(?:warehouse|factory|port|works)|hand(?:ed|s)? over|\breceiv|\bready\b|\bship|\bneeds? (?:it|them|the|all|\d)|\bneeded\b|تسليم|توريد|(?:ي|ت|ن)سلم|(?:ي|ت|ن)ورد|وصول|(?:ي|ت|ن)ستلم|نحتاج|جاهز/],
    ['date of the work', /\bdate of the (?:work|event|visit|job)|\btakes? place|\bwill be (?:held|on)|(?:ي|ت)قام|موعد/],
  ],
  money: [
    ['whole price', /\b(?:total|whole|full|overall|annual|yearly) (?:contract )?(?:price|value|fee|cost|sum|amount)\b|\bin total\b|\b(?:price|value|cost) (?:of|for) the (?:whole|year|contract)|(?:ال)?(?:قيمه|سعر|مبلغ|اجر|تكلفه) (?:ال)?(?:سنوي|اجمالي|كلي)\S?|(?:و|ب)?(?:ال)?مجموع|اجمالا/],
    ['basic salary', /\bbasic\b|(?:ال)?(?:راتب|اجر) (?:ال)?اساسي/], ['housing allowance', /housing|accommodation|(?:ال)?سكن/], ['transport allowance', /transport(?:ation)? allowance|\btransport(?:ation)?\b[^.]{0,12}$|بدل (?:ال)?(?:نقل|مواصلات)/],
    ['whole salary', /(?:whole|total|gross|full|all)\b[^.]{0,20}\b(?:salary|pay|wages?)\b|\b(?:monthly|month's) (?:pay|salary|wages?)\b|(?:اجمالي|مجموع|كامل) (?:ال)?(?:راتب|اجر)|(?:راتب|اجر) (?:ال)?(?:شهري|اجمالي)/],
    ['cover of the insurance', /\binsur|\bcovers?\b|تامين|تغطيه|(?:ي|ت)غطي/], ['deposit', /\bdeposit\b|\bbond\b|مبلغ (?:ال)?(?:تامين|ضمان)|عربون|تامين (?:مسترد|نقدي)/], ['price of a delivery', /\bdelivery (?:costs?|charge|fee|price)|(?:اجره|رسوم|سعر) (?:ال)?(?:توصيل|نقل)/],
  ],
};
// Dates that belong to something else than the deal
const ELSEWHERE = /\b(?:his|her|their|my) (?:new |first )?(?:job|work|position|post)\b|\breceived (?:your|the|our|an?) (?:\w+ )?(?:message|letter|e-?mail|mail|offer|call|request|order|payment|question|documents?)\b|(?:عمله|عملها|وظيفته|وظيفتها) (?:ال)?جديد|رسالتكم|خطابكم|\b(?:offer|quotation|valid|answer|reply|school|holiday|exam|visa|passport|licen[cs]e|meeting|invoice|trade|insur\w*|last year|budget|fair|exhibition|ramadan|eid)\b|عرض|صلاحي|ساري|الدراسه|مدرس|عطله|اجتماع|رخصه|جواز|فاتوره|رمضان|عيد|الرد/;
const GENERIC = new Set('most maximum minimum least contract agreement order party parties side both either this that these those with from until after before within each every will shall must have has been more than less only other their they them when which price amount total sum cost aed usd eur sar dirham dirhams vat day days week weeks month months year years date time number first last next later earlier please dear yes and the for are our your his her its not all per one two three four five six the one عقد اتفاقيه طرف طرفين خلال بعد قبل من الي حتي كل يوم ايام شهر اشهر سنه سعر مبلغ درهم قيمه اجمالي تاريخ رقم علي في عن مع هذا هذه التي الذي ثم او ان لا'.split(' ').map((w) => stemOf(fold(w))));

// The words that belong to a value: its part of the sentence, up to the values of the same kind beside it
function clauseOf(doc, f) {
  const g = passageOf(doc, f.at);
  const t = g.text;
  const cuts = [...t.matchAll(/[.;؛!?؟](?=\s|$)|\n|,?\s(?=because\s)|[،,]?\s(?=(?:لأن|لان)\S*\s)/g)].map((m) => m.index + 1);
  const a = Math.max(0, ...cuts.filter((i) => i <= f.s));
  const b = Math.min(t.length, ...cuts.filter((i) => i >= f.e));
  const kin = doc.facts.filter((x) => x !== f && !(x.at === f.at && x.s === f.s) && x.at === f.at && x.type === f.type && x.s >= a && x.e <= b && !(x.type === 'duration' && /^(?:an?|per|each|every)\s/i.test(t.slice(x.s, x.e))));
  const left = Math.max(a, ...kin.filter((x) => x.e <= f.s).map((x) => x.e));
  const right = Math.min(b, ...kin.filter((x) => x.s >= f.e).map((x) => x.s));
  let before = low(t.slice(left, f.s));
  // A small table with a label and a value
  if (g.table && t.length < 60) { const row = doc.passages.filter((y) => y.table === g.table && y.r === g.r && y.c < g.c).map((y) => y.text).join(' '); const head = doc.passages.find((y) => y.table === g.table && y.c === g.c && y.r < g.r)?.text ?? ''; before = low(`${head} : ${row} : ${before}`); }
  const lead = low(/^\s*(?:(?:clause|article|البند|المادة)?\s*[\d.]{1,5}[.):]?\s+)?(\p{L}[\p{L} ]{2,30})[.:]\s/iu.exec(t)?.[1] ?? '');
  return { before, after: low(t.slice(f.e, right)), sentence: low(t.slice(a, b)), a, b, lead, self: low(t.slice(f.s, f.e)) };
}
// The nearest meaning: first the words right beside the value, then the words before it, then the words after it
// "within 10 days after the delivery": the delivery is only the day from which the days are counted.
const ANCHOR = /^[\s)\u00a0]*(?:working |calendar |business )?(?:days?|weeks?|months?|years?)?\s*(?:after|from|following|before|since|of (?:the )?(?:date|receipt|day|delivery|invoice|signature|signing|acceptance|completion)|من|بعد|قبل|عن|تاريخ)(?=\s)[^,،:]*/;
const FITS = { 'payment term': (f, c) => ['day', 'week'].includes(f.unit) || (f.unit === 'month' && f.value <= 3 && /(?:within|after|in|خلال|بعد)\s*$/.test(c.before)), 'delivery time': (f) => f.unit !== 'year' && f.unit !== 'hour', 'paid leave': (f) => ['day', 'week'].includes(f.unit), 'hours of work': (f) => f.unit === 'hour', 'time for a repair': (f) => ['hour', 'day', 'week'].includes(f.unit), warranty: (f) => ['month', 'year'].includes(f.unit) || (f.unit === 'day' && f.value >= 30), 'length of the contract': (f) => ['month', 'year'].includes(f.unit), 'probation period': (f) => f.unit !== 'hour', 'notice period': (f) => f.unit !== 'year' };
const ROLE_MEANS = { start: 'start date', end: 'end date', delivery: 'delivery date' };
function meaning(f, c0) {
  // "6. Support. The Studio repairs mistakes free of charge for 6 months": the heading says what the time is
  if (f.type === 'duration' && /^(?:month|year)$/.test(f.unit) && /^\s*(?:technical |free )?support\b|^\s*(?:ال)?دعم/.test(c0.lead ?? '')) return ['support'];

  const type = f.type;
  const c = type === 'duration' ? { ...c0, after: c0.after.replace(ANCHOR, ' ') } : c0;
  const hits = [];
  for (const [name, re] of MEANS[type] ?? []) {
    const R = new RegExp(re.source, 'gu');
    const b = [...c.before.matchAll(R)].pop();
    const x = c.after.search(re);
    const d = Math.min(b ? c.before.length - b.index - b[0].length : 1e9, x >= 0 ? x * 1.2 : 1e9);
    if (d < 1e9) hits.push([name, d]);
  }
  if (!hits.length && type === 'duration' && ['month', 'year'].includes(f.unit) && /(?:^|\s)ل?مده\s/.test(c0.self ?? '')) return ['length of the contract'];
  if (!hits.length && type === 'date' && f.role === 'start' && f.strong && !f.span) return [ROLE_MEANS[f.role]];
  if (type === 'money' && ['unit_price', 'part', 'penalty', 'discount', 'prepayment', 'vat', 'retention', 'guarantee', 'deposit'].includes(f.role)) { const i = hits.findIndex((h) => h[0] === 'whole price'); if (i >= 0) hits.splice(i, 1); }
  if (hits.length > 1) { const i = hits.findIndex((h) => h[0] === 'whole price'); if (i >= 0) hits.splice(i, 1); }
  hits.sort((p, q) => p[1] - q[1]);
  if (type === 'date' && f.strong) { const i = hits.findIndex((h) => h[0] === ROLE_MEANS[f.role]); if (i > 0) hits.unshift(...hits.splice(i, 1)); }
  // "The goods are delivered at a time not later than ...": the time of the work is only a guess
  if (hits.length > 1) { const i = hits.findIndex((h) => h[0] === 'date of the work'); if (i >= 0) hits.splice(i, 1); }
  // 48 hours in a week and 8 hours in a day are two things.
  return hits.map((h) => h[0]).filter((n) => !FITS[n] || type !== 'duration' || FITS[n](f, c0)).map((n) => (n === 'hours of work' && f.value > 16 ? 'hours of work a week' : n));
}
const wordsIn = (c, names) => new Set(fold(`${c.before} ${c.after}`).split(' ').filter((w) => w.length > 2 && !/\d/.test(w)).map(stemOf).filter((w) => w.length > 2 && !GENERIC.has(w) && !names.has(w)));
const DAYS = { day: 1, week: 7, month: 30, year: 365, hour: 1 / 24 };
const size = (f) => (f.unit === 'year' ? f.value * 360 : f.value * (DAYS[f.unit] ?? 1));
const same = (a, b) => (a.type === 'date' ? a.iso === b.iso : a.type === 'duration' ? near(size(a), size(b)) || near(a.value * (DAYS[a.unit] ?? 1), b.value * (DAYS[b.unit] ?? 1)) : near(a.value, b.value));
// "if the delivery is more than 15 days late", "no lessons from 22 February"
const NOT_A_TERM = /(?:more than|over|exceed\w*|longer than|اكثر من|تتجاوز|يتجاوز|تزيد عن|يزيد عن)\s*$/;
const LATE = /^[\s)]*(?:days?|weeks?|months?|يوما|ايام)?\s*(?:late|overdue|of (?:the )?delay|تاخير)/;
const BREAK = /\bno (?:lessons?|classes|work|deliver\w*|visits?|service)\b|\bbreak\b|\bclosed\b|\bpause|\bexcept|(?:^|\s)(?:لا|بدون) (?:دروس|عمل|حصص|تسليم|زيارات|توجد)|توقف|عطله/;
const SKIP = new Set(['issue', 'signed', 'ref_date', 'vat', 'due', 'valid']);

// "from 1 March" in a letter of 28 January 2027: the next 1 March after the letter
function withYear(doc, f) {
  if (f.type !== 'date' || !f.partial || !f.pd || !f.pm || !doc.issued?.iso) return f;
  const y = Number(doc.issued.iso.slice(0, 4));
  const day = (k) => `${k}-${String(f.pm).padStart(2, '0')}-${String(f.pd).padStart(2, '0')}`;
  const iso = day(y) >= doc.issued.iso ? day(y) : day(y + 1);
  return { ...f, partial: false, iso, value: iso };
}
function valuesOf(doc) {
  return doc.facts.map((f) => withYear(doc, f)).filter((f) => ['duration', 'percent', 'date', 'money'].includes(f.type) && f.part !== 'footer' && !f.hijri && !f.person && !f.invalid && !f.partial && !f.ambiguous && !SKIP.has(f.role) && !f.refCode && (f.type === 'date' ? f.iso : Number.isFinite(f.value)) && !(f.type === 'percent' && f.role === 'vat'));
}
// The very value: 30 days and one month are alike when they mean one thing, but "once a month" is not a notice of 30 days.
const exact = (a, b) => (a.type !== 'duration' ? same(a, b) : a.unit === b.unit ? near(a.value, b.value) : ['month', 'year'].includes(a.unit) === ['month', 'year'].includes(b.unit) && near(size(a), size(b)));
const has = (doc, f) => doc.facts.some((x) => x.type === f.type && (x.type === 'date' ? x.iso === f.iso || x.alts?.includes(f.iso) : exact(x, f))) || (f.type === 'money' && doc.passages.some((g) => g.table && near(cellNumber(g)?.value ?? NaN, f.value))) || (f.type === 'date' && doc.passages.some((g) => g.date && String(g.date).slice(0, 10) === f.iso));

// The same word in one and in many: "children", "orders" and "order", "طقم" and "أطقم"
export const bone = (w) => { const s = stemOf(fold(w)); if (!/^[\u0621-\u064A]/.test(s)) return s === 'child' ? 'children' : s === 'person' ? 'people' : s; const b = s.replace(/^ال/, '').replace(/(?<=.{3})(?:ات|ون|ين|ان|ه)$/, '').replace(/[اويهءىئؤ]/g, ''); return b.length >= 3 ? b : s; };
// "85 children", "320 طقما": every number with the thing it counts
const NOT_THING = /^(?:hour|day|week|month|year|minute|time|percent|party|copy|page|annex|clause|room|floor|phase|stage|part|payment|instal?ment|visit|metre|meter|km|kg|ton|litre|ساعه|يوم|شهر|سنه|مره|نسخه|صفحه|بند|ملحق|دفعه|متر|زياره)s?$/;
const WIDE = /(?<![\p{L}\d.,/:#-])(\d{1,3}(?:,\d{3})+|\d{1,6}|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\+?\s+(?:((?:[a-z][a-z-]+\s+){0,2}?)([a-z]{4,}s|people|children)(?![\p{L}-])|([\u0621-\u064A]{3,}))/gu;
const WIDE_N = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const WIDE_STOP = /^(?:and|or|of|to|in|on|at|by|for|from|with|per|each|every|a|an|the|is|are|was|if|as|than|more|less|days?|weeks?|months?|years?|hours?|minutes?|percent|working|calendar|business|consecutive|times|aed|usd|eur|sar|dirhams?|dollars?|euros?|metres|meters|gallons|litres|liters|kilograms|tonnes|tons|degrees|this|these|its|after|before|within|covers|costs|starts|ends|pays|gives|needs|makes|works|parts|parties|sides|languages|copies|stages|equal|halves|thirds|quarters|درهم\p{L}*|دراهم|دولار|ريال|يوم\p{L}*|ايام|اسبوع\p{L}*|اسابيع|شهر\p{L}*|اشهر|شهور|سنه|سنوات|ساعه|ساعات|دقيقه|دقايق|متر\p{L}*|بالميه|في|من|الي|علي|عن|او|مره|مرات|نسخ\p{L}*|عمل|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|جانفي|شباط|فيفري|اذار|نيسان|افريل|ايار|ماي|يونيه|حزيران|جوان|يوليه|تموز|جويليه|اوت|ايلول)$/u;
export function thingsIn(doc) {
  const out = [];
  for (const f of [...countsAt(doc).map((f) => ({ ...f, noun: f.head })), ...doc.facts.filter((f) => ['headcount', 'maybe_people'].includes(f.role) && f.noun && (!f.limit || f.group) && !f.inGrid && !f.unsure && !f.job)]) {
    // "in each shift 12 workers": the number of a part
    if (/(?:\b(?:each|every|per)|(?:^|\s)(?:في كل|لكل|كل))\s+(?!(?:day|week|month|year|يوم|اسبوع|شهر|سنه)(?!\p{L}))\p{L}+(?:\s+(?:has|have|with|there are|at least))?\s*$/u.test(low(passageOf(doc, f.at).text.slice(Math.max(0, f.s - 40), f.s)))) continue;
    const word = String(f.noun).trim().split(/\s+/).pop();
    if (!Number.isInteger(f.value) || f.value < 2 || (NOT_THING.test(stemOf(fold(word))) && !(f.value > 11 && /^(?:minutes?|دقيقه|دقايق|pages?|cop(?:y|ies)|نسخ\p{L}*|صفح\p{L}*)$/u.test(low(word)))) || passageOf(doc, f.at).table && passageOf(doc, f.at).text.length < 24) continue;
    if (out.some((x) => x.f.at === f.at && x.f.s === f.s)) continue;
    const g = passageOf(doc, f.at).text;
    out.push({ f: { ...f, type: 'count' }, b: bone(word), said: g.slice(f.s, f.e + 40).match(/^[\d.,٠-٩]*[\d٠-٩]\s*(?=\p{L})[\p{L}\u064B-\u0652]+/u)?.[0] ?? (/^[a-z]/i.test(word) ? `${sayNumber(f.value)} ${word}` : sayNumber(f.value)) });
  }
  // "a website with 14 pages", "up to 200 products", "12 old houses", also inside a long clause of a table
  for (const g of doc.passages) {
    if ((g.part && g.part !== 'body') || (g.table && g.text.length < 40)) continue;
    const t = low(g.text);
    if (t.length !== g.text.length) continue;
    for (const m of t.matchAll(WIDE)) {
      const value = WIDE_N[m[1]] ?? Number(m[1].replace(/,/g, ''));
      const adj = (m[2] ?? '').trim().split(/\s+/).filter(Boolean);
      const word = m[3] ?? m[4];
      const b = bone(noun(word));
      const lead = t.slice(Math.max(0, m.index - 24), m.index);
      // "30 أيلول 2027" is a date, whatever the month is called
      if (doc.facts.some((x) => x.type === 'date' && x.at === g.id && x.s < m.index + m[1].length && x.e > m.index)) continue;
      if (value < 2 || (value > 1900 && value < 2100) || adj.some((w) => WIDE_STOP.test(w)) || WIDE_STOP.test(word) || /(?:\b(?:per|each|every|(?:each|every|كل) \p{L}+|no\.?|number|clause|article|item|page|room|floor|first|last|next|other|additional|extra|another|more|of the|aed|usd|eur|sar|dhs)|لكل|كل|رقم|البند|الماده|اول|اخر)\s*$/u.test(lead)) continue;
      if (NOT_THING.test(stemOf(fold(word))) && !(value > 11 && /^(?:pages|photos|صفح\p{L}*)$/u.test(word)) || out.some((x) => (!x.wide && x.b === b) || (x.f.at === g.id && x.f.s <= m.index && x.f.e >= m.index + m[1].length))) continue;
      out.push({ wide: true, f: { type: 'count', at: g.id, s: m.index, e: m.index + m[1].length, value, noun: word }, b, said: g.text.slice(m.index, m.index + m[0].length) });
    }
  }
  // "Number of workers: 24", "عدد العمال 24"
  for (const g of doc.passages) {
    if ((g.table && g.text.length < 24) || (g.part && g.part !== 'body')) continue;
    const t = low(g.text);
    if (t.length !== g.text.length) continue;
    for (const m of t.matchAll(NUMBER_OF)) {
      const value = Number(m[2].replace(/,/g, ''));
      const s = m.index + m[0].length - m[2].length;
      if (value < 2 || NOT_THING.test(stemOf(fold(m[1]))) || out.some((x) => x.f.at === g.id && x.f.s === s)) continue;
      out.push({ f: { type: 'count', at: g.id, s, e: s + m[2].length, value, noun: m[1] }, b: bone(m[1]), said: `${m[2]} (${g.text.slice(m.index, s).trim().replace(/[:\s]+$/, '')})` });
    }
  }
  // "Palm trees | 310", "Team | 5 gardeners": a small table with a name and a value
  for (const t of doc.tables ?? []) {
    // "Number of guides | 5" can stand in a table with a column of values
    const kind9 = doc.sections?.find((s) => s.table === t.id && ['items', 'people'].includes(s.kind))?.kind;
    if (kind9 === 'people') continue;
    for (const r of t.rows) {
      const c = r.filter(Boolean).map((id) => passageOf(doc, id)).filter((g) => g?.text.trim());
      if (c.length !== 2) continue;
      const [a, b] = c;
      const label = fold(a.text);
      if (kind9 && !/^(?:number of|no of|how many|(?:ال)?عدد) /.test(label)) continue;
      const n = cellNumber(b);
      const v = n ? null : /^\s*(\d[\d,]*)\s+((?:[\p{Ll}\u0621-\u064A]+\s+)?[\p{Ll}\u0621-\u064A]{3,})(?=\s*(?:[,،;.]|$))/u.exec(b.text);
      if (v) {
        const word = v[2].split(/\s+/).pop();
        const value = Number(v[1].replace(/,/g, ''));
        if (value > 1 && !NOT_THING.test(stemOf(fold(word)))) out.push({ f: { type: 'count', at: b.id, s: v.index + v[0].indexOf(v[1]), e: v.index + v[0].indexOf(v[1]) + v[1].length, value, noun: word }, b: bone(word), said: v[0].trim() });
      } else if (n && Number.isInteger(n.value) && n.value > 1 && !n.percent && !n.currency && !b.date && a.text.length < 40 && !/\d/.test(label) && !/\b(?:no|nr|number|code|phone|tel|date|year|total|price|fee|cost|amount|rent|sum|id|ref|reference|trn|licen[cs]e|account|box|floor|room|age|vat)\b|رقم|هاتف|تاريخ|سنه|مجموع|سعر|مبلغ|قيمه|رسوم|اجره|اجمالي|رخصه|حساب|ضريبه/.test(label)) {
        const word = label.split(' ').filter((w) => w.length > 2).pop();
        if (word && !NOT_THING.test(stemOf(word))) out.push({ f: { type: 'count', at: b.id, s: 0, e: b.text.length, value: n.value, noun: word }, b: bone(word), said: `${sayNumber(n.value)} (${a.text.trim()})` });
      }
    }
  }
  // "Three guests get a vegetarian menu": a number inside the group is no number of guests.
  const some = doc.facts.filter((f) => f.role === 'part_of_group');
  return some.length ? out.filter((x) => !some.some((f) => f.at === x.f.at && f.s < x.f.e && f.e > x.f.s)) : out;
}
const NUMBER_OF = /(?:\bnumber of|\bno\. of|(?:^|\s)(?:ال)?عدد)\s+(?:the )?(\p{L}{3,})\s*(?::|=|is|will be|-|هو)?\s*(\d[\d,]*)(?![\d.,]*\d|\s*%)/gu;
// A column of numbers under a word: "Group | Children"
const TOTAL_ROW = /\btotals?\b|\bsum\b|\ball\b|\btogether\b|\bclosing\b|\bbalance\b|\bcarried\b|\bend of\b|\boverall\b|مجموع|اجمالي|الختامي|نهايه الشهر|الرصيد/;
function columnsOf(doc) {
  const out = [];
  for (const t of doc.tables ?? []) {
    const text = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c])?.text.trim() ?? '' : '');
    const wide = Math.max(0, ...t.rows.map((r) => r.length));
    const head = t.rows.findIndex((r, i) => r.filter((id, c) => id && /\p{L}{3}/u.test(text(i, c)) && !cellNumber(passageOf(doc, id))).length >= Math.min(2, wide));
    if (head < 0 || head > 3) continue;
    for (let c = 0; c < wide; c++) {
      const h = text(head, c);
      if (!h || h.length > 50 || /price|amount|cost|\brate|\baed|\busd|salary|\bfee|\btotal|سعر|مبلغ|قيمه|درهم|راتب|اجمالي|%/.test(low(h).split(/\bper\b|لكل/)[0]) || /\bper\b|\/|لكل/.test(low(h)) || /\b(?:no|nr|id|code|phone|age|room|grade)\b\.?|^#|رقم|عمر|هاتف/.test(low(h))) continue;
      const cells = [];
      for (let r = head + 1; r < t.rows.length; r++) {
        const id = t.rows[r]?.[c];
        const g = id && passageOf(doc, id);
        const n = g && !g.date ? cellNumber(g) : null;
        if (!n || n.percent || n.currency || !Number.isInteger(n.value) || n.value < 0) { if (g && g.text.trim() && !/^[-–]$/.test(g.text.trim())) { cells.length = 0; cells.bad = true; break; } continue; }
        const label = low(t.rows[r].filter((_, k) => k !== c).map((x) => (x ? passageOf(doc, x).text : '')).join(' '));
        const sum = cells.reduce((s, x) => s + x.value, 0);
        if (cells.length > 1 && near(sum, n.value) && (TOTAL_ROW.test(label) || !label.trim())) continue;
        if (TOTAL_ROW.test(label)) continue;
        cells.push({ id, value: n.value });
      }
      if (cells.bad || !cells.length || (cells.length > 2 && cells.every((x, i) => x.value === cells[0].value + i))) continue;
      out.push({ head: h, bones: fold(h).split(' ').filter((w) => w.length > 2).map(bone), cells, total: round2(cells.reduce((s, x) => s + x.value, 0)) });
    }
  }
  return out;
}

// The prices in the rows of a table, with the words of the row and of the heading: "Hot lunch | Price per child and day | AED 14.00"
// "51 to 100", "up to 50", "more than 100": the numbers for which this price counts
function tierOf(t) {
  const n = (x) => Number(x.replace(/,/g, ''));
  let m = /^\s*(?:from |من )?(\d[\d,]*)\s*(?:to|-|–|الي|حتي)\s*(\d[\d,]*)(?!\d)/.exec(t);
  if (m) return [n(m[1]), n(m[2])];
  m = /^\s*(?:up to|to|until|less than|حتي|اقل من)\s*(\d[\d,]*)/.exec(t);
  if (m) return [0, n(m[1])];
  m = /^\s*(?:more than|over|from|above|اكثر من|من)\s*(\d[\d,]*)/.exec(t) ?? /^\s*(\d[\d,]*)\s*(?:and more|or more|\+|فاكثر|او اكثر)/.exec(t);
  return m ? [n(m[1]), Infinity] : null;
}
const PRICE_HEAD = /price|\brate|\bcost|\bfee|tariff|charge|سعر|اجر|تكلفه|تعرفه|رسوم/;
const SUM_HEAD = /\btotal|\bamount|\bsum\b|اجمالي|مجموع|المبلغ/;
function priceRows(doc) {
  const out = itemsOf(doc).filter((x) => x.price && !x.cancelled).map((x) => ({ value: x.price.value, at: x.price.at, currency: x.price.currency ?? doc.currency, words: fold(`${x.desc ?? ''} ${x.alt ?? ''}`).split(' '), name: x.desc ?? '' }));
  for (const s of doc.sections.filter((x) => x.kind === 'items' && x.at.price >= 0)) { const h = low(s.cols[s.at.price]?.label ?? ''); const u = h.split(/\b(?:per|for (?:one|each|every|a)|of (?:one|each|an?))\b|لكل/)[1]; if (u) for (const l of s.lines) { const x = out.find((y) => y.at === l.price?.at); const tier = x && tierOf(low(l.desc ?? '')); if (tier) { x.tier = tier; x.words.push(...fold(u).split(' ')); } } }
  for (const t of doc.tables ?? []) {
    if (doc.sections.some((s) => s.table === t.id && s.kind !== 'other')) continue;
    const text = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c])?.text.trim() ?? '' : '');
    for (let c = 0; c < Math.max(0, ...t.rows.map((r) => r.length)); c++) {
      const h = low(text(0, c));
      if (!PRICE_HEAD.test(h) || SUM_HEAD.test(h)) continue;
      for (let r = 1; r < t.rows.length; r++) {
        const g = t.rows[r]?.[c] && passageOf(doc, t.rows[r][c]);
        const n = g && cellNumber(g);
        const name = t.rows[r].filter((_, k) => k !== c).map((id) => (id ? passageOf(doc, id).text : '')).find((x) => /\p{L}{3}/u.test(x)) ?? '';
        if (n && !n.percent && n.value > 0 && !TOTAL_ROW.test(low(name))) out.push({ value: n.value, at: g.id, currency: n.currency ?? doc.currency, words: [...fold(name).split(' '), ...fold(h.split(/\b(?:per|for (?:one|each|every|a)|of (?:one|each|an?))\b|لكل/)[1] ?? '').split(' ')], name, tier: tierOf(low(t.rows[r].filter((_, k) => k !== c).map((id) => (id ? passageOf(doc, id).text : '')).join(' '))) });
      }
    }
  }
  return out;
}
// "One lunch costs AED 16" and "AED 16 for each lunch"
const saidPrices = (doc) => ratesIn(doc).filter((r) => !r.f.inGrid && !r.f.limit && !r.f.soft).map((r) => ({ f: r.f, unit: bone(r.unit), word: r.unit }));

// How long the contract lasts: from its words, or from its first and last day
function spanOf(doc) {
  const months = termMonths(doc);
  if (!months) return null;
  const words = doc.facts.filter((f) => f.type === 'duration' && f.role === 'term' && !f.limit && !f.soft && !f.work && ['month', 'year'].includes(f.unit));
  if (words.length) return { months, dates: false, facts: words.slice(0, 1) };
  if (doc.facts.some((f) => f.type === 'duration' && f.role === 'term' && ['month', 'year'].includes(f.unit))) return null;
  const one = (r) => doc.facts.find((f) => f.type === 'date' && f.role === r && f.iso && !f.inGrid);
  return { months, dates: true, facts: [one('start'), one('end')] };
}
const TIME_PER = /^\s*\)?\s*(?:per|an?|each|every|for (?:each|every|one|an?)|\/)\s*(hour|day|week|month|year)\b/;
const PAPERS = ['quote', 'letter', 'record', 'purchase_request', 'other', 'unknown', 'order', 'price_schedule', 'annex'];
// "Shipment: by the end of April 2027": the last day of a month, with what it is for
const endsOf = (doc) => doc.passages.filter((g) => !g.part || g.part === 'body').flatMap((g) => monthEnds(g.text, doc.issued?.iso ?? null).map((x) => { const f = { type: 'date', at: g.id, ...x, value: x.iso, role: null }; const c = clauseOf(doc, f); return { f, c, m: meaning(f, c).filter((n) => n === 'delivery date' || n === 'end date') }; })).filter((x) => x.m.length);
const CAP = /(?:up to|at most|not more than|no more than|maximum|allows?(?: only)?|room for|بحد اقصي|لا يزيد عن|لا يتجاوز)\s+\d{1,5}\s+\p{L}{3}/u;
const sayCap = (doc) => doc.passages.some((g) => CAP.test(low(g.text)));
const FOR_TIME = /\d\s*(?:[a-z]{3}\s*)?for (?:the )?[a-z0-9]+ (?:hours?|days?|weeks?|months?|nights?)\b/;
// "Group | From | To": the rows of a timetable
const [FROM_HEAD, TO_HEAD] = [/^(?:from|start\w*|begin\w*|first day)(?: date| day)?$|^(?:من|(?:تاريخ )?(?:ال)?(?:بدايه|بدء|بدا))(?: تاريخ)?$/, /^(?:to|until|end\w*|finish\w*|last day)(?: date| day)?$|^(?:الي|حتي|(?:تاريخ )?(?:ال)?(?:نهايه|انتهاء))(?: تاريخ)?$/];
function timetable(doc) {
  if (!['other', 'unknown', 'record', 'annex', 'people_list'].includes(doc.type)) return [];
  for (const t of doc.tables ?? []) {
    const g = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const heads = (t.rows[0] ?? []).map((_, c) => low(g(0, c)?.text ?? '').trim());
    const [a, b] = [heads.findIndex((h) => FROM_HEAD.test(h)), heads.findIndex((h) => TO_HEAD.test(h))];
    if (a < 0 || b < 0) continue;
    const day = (x) => { if (!x) return null; if (x.date) return { iso: String(x.date).slice(0, 10), at: x.id }; const l = doc.facts.filter((f) => f.type === 'date' && f.at === x.id && f.iso && !f.partial && !f.ambiguous); return l.length === 1 ? { iso: l[0].iso, at: x.id } : null; };
    return t.rows.slice(1).map((_, r) => ({ a: day(g(r + 1, a)), b: day(g(r + 1, b)) })).filter((x) => x.a && x.b && x.a.iso <= x.b.iso);
  }
  return [];
}
const sayTime = (doc) => doc.passages.some((g) => FOR_TIME.test(low(g.text)));
const INSURED = /insur\w* (?:value|sum|amount)|insured|value for (?:the )?insurance|قيمه (?:ال)?تامين|(?:ال)?قيمه (?:ال)?تاميني/;
const insuredAt = (d, t) => (t.rows[0] ?? []).findIndex((id) => id && INSURED.test(low(passageOf(d, id).text)));
export const isLoose = (deal, d) => (d.tables ?? []).some((t) => insuredAt(d, t) >= 0) || (PAPERS.includes(d.type) && ((endsOf(d).length > 0) || (sayCap(deal) && sayCap(d)) || (sayTime(deal) && sayTime(d)))) || timetable(d).length > 1 || hasPlaces(deal, [d]) || hasDaily(deal, d) || compareColumns(deal, d).length > 0 || (PAPERS.includes(d.type) && d.type !== 'other' && [spanOf(deal), spanOf(d)].every(Boolean)) || (PAPERS.includes(d.type) || d.type === 'people_list') && (columnsOf(d).length > 0 || thingsIn(d).length > 0) && thingsIn(deal).length > 0 || PAPERS.includes(d.type) && ((priceRows(d).length > 0 && saidPrices(deal).length > 0) || (saidPrices(d).length > 0 && saidPrices(deal).length > 0) || (priceRows(deal).length > 0 && (saidPrices(d).length > 0 || d.facts.some((f) => f.type === 'money' && !f.inGrid)))) || PAPERS.includes(d.type) && valuesOf(d).some((f) => !has(deal, f)) && valuesOf(deal).some((f) => !has(d, f));
export function compareLoose(deal, docs, { findings = [], signed = false, all = docs } = {}) {
  const out = [...comparePlaces(deal, docs, all), ...compareNames(deal, docs, { findings }), ...compareDaily(deal, docs), ...docs.filter((d) => d !== deal).flatMap((d) => compareColumns(deal, d))];
  const good = [];
  const names = new Set([deal, ...docs].flatMap((d) => (d.parties ?? []).flatMap((p) => fold(p.name).split(' ').map(stemOf))));
  const live = findings.filter((f) => !f.gone && ![S.unchecked, S.missing].includes(f.status));
  // A value that a check has already put next to another paper, or into a question.
  // The name of a party in the same line says nothing about the values of the line.
  const noValue = (x) => ['date-ok', 'blanks-ok'].includes(x.key) || (['party', 'reference'].includes(x.kind) && x.status === S.agrees);
  const met = (doc, f) => live.some((x) => (x.status !== S.agrees || new Set((x.evidence ?? []).map((e) => e.file)).size > 1) && !noValue(x) && (x.evidence ?? []).some((e) => e.file === doc.file && e.at === f.at && (e.s === undefined || e.s === null || (e.s < f.e && f.s < (e.e ?? 1e9)))));
  const metWith = (doc, f, d) => live.some((x) => (x.status !== S.agrees || (x.evidence ?? []).some((e) => e.file === d.file)) && !noValue(x) && (x.evidence ?? []).some((e) => e.file === doc.file && e.at === f.at && (e.s === undefined || e.s === null || (e.s < f.e && f.s < (e.e ?? 1e9)))));
  const cache = new Map();
  const readAll = (doc) => {
    if (!cache.has(doc)) cache.set(doc, valuesOf(doc).map((f) => { const c = clauseOf(doc, f); return { f, c, m: meaning(f, c), w: wordsIn(c, names) }; }).filter((x) => !(x.f.type === 'duration' && (NOT_A_TERM.test(x.c.before) || LATE.test(x.c.after))) && !(x.f.type === 'date' && BREAK.test(x.c.sentence))));
    return cache.get(doc);
  };
  // A second value with this meaning, also when it was compared: then nobody knows which one is meant.
  const single = (doc, x) => !readAll(doc).some((y) => y !== x && y.f.type === x.f.type && y.m[0] === x.m[0] && !same(y.f, x.f));
  // "available 99.5% of the time" and "Availability: 99.5%"
  const akin = (a, b) => a === b || (a.length > 6 && b.length > 6 && a.slice(0, 7) === b.slice(0, 7));
  const read = (doc, other) => readAll(doc).filter((x) => !has(other, x.f) && !metWith(doc, x.f, other) && (!x.m.length || single(doc, x)));
  // Numbers of things: in two texts, and in a text and a column
  const mine = thingsIn(deal);
  // "85 children ... two children are allergic": a small part of the same people
  const whole = (l, b) => { const v = l.filter((x) => x.b === b); const top = Math.max(...v.map((x) => x.f.value)); return v.filter((x) => x.f.value * 4 > top); };
  const alone = (l, b) => new Set(whole(l, b).map((x) => x.f.value)).size === 1;
  const numbers = (doc) => new Set([...doc.facts.filter((f) => ['number', 'count'].includes(f.type)).map((f) => f.value), ...doc.passages.filter((g) => g.table).map((g) => cellNumber(g)?.value)]);
  // "two languages" does not say anything about "three rounds"
  const T9 = new Map();
  const things9 = (doc) => { if (!T9.has(doc)) T9.set(doc, thingsIn(doc)); return T9.get(doc); };
  // "one guide for every 8 pupils" does not say anything about 8 teachers
  const nounAfter = (doc, f) => bone(noun(/^[\s\d.,]*(\p{L}{4,})/u.exec(low(passageOf(doc, f.at).text.slice(f.s, f.e + 24)))?.[1] ?? ''));
  const known9 = new Set(docs.flatMap((d) => things9(d).map((z) => z.b)));
  const taken = (doc, b, v) => numbers(doc).has(v) && (doc.passages.some((g) => g.table && near(cellNumber(g)?.value ?? NaN, v)) || !doc.facts.filter((f) => ['number', 'count'].includes(f.type) && near(f.value, v)).every((f) => things9(doc).some((z) => z.f.at === f.at && z.f.s < f.e && f.s < z.f.e && z.b !== b) || (known9.has(nounAfter(doc, f)) && nounAfter(doc, f) !== b) || /^\s*(?:languages|copies|parts|sides|parties)\b/.test(low(passageOf(doc, f.at).text.slice(f.e, f.e + 14))) || /^\s*(?:languages|copies|parts|sides|parties)\b/.test(low(passageOf(doc, f.at).text.slice(f.s).replace(/^\S+/, '').slice(0, 14)))));
  // "at least 20 photos" and "24 photos": both can be right
  const bound = (doc, f) => { const g = low(passageOf(doc, f.at).text); return /(?:at least|(?:not|no) (?:less|fewer) than|minimum(?: of)?|more than|\bover|لا يقل عن|لا تقل عن|اكثر من|حد ادني)\s*$/.test(g.slice(Math.max(0, f.s - 30), f.s)) || /^(?:\+|[^.;,،]{0,30}(?:\bor more\b|\bat least\b|علي الاقل|او اكثر|فاكثر))/.test(g.slice(f.e, f.e + 50)) ? 'min' : /(?:up to|at most|(?:not|no) more than|maximum(?: of)?|\bmax\.?|لا يزيد عن|لا تزيد عن|لا يتجاوز|لا تتجاوز|حتي|حد اقصي)\s*$/.test(g.slice(Math.max(0, f.s - 30), f.s)) || /^[^.;,،]{0,30}(?:\bat (?:the )?most\b|علي الاكثر|كحد اقصي)/.test(g.slice(f.e, f.e + 50)) ? 'max' : null; };
  const within = (p, a, q, b) => { const [x, y] = [bound(p, a), bound(q, b)]; return x === y ? false : (x === 'min' && b.value >= a.value) || (x === 'max' && b.value <= a.value) || (!x && y === 'min' && a.value >= b.value) || (!x && y === 'max' && a.value <= b.value); };
  // "60 paid spots and 6 free ones, 66 in all"
  const gift = (a, b, p, q) => [p, q].some((o) => o.facts.some((f) => ['number', 'count'].includes(f.type) && near(f.value, Math.abs(a.value - b.value)) && (() => { const t = low(passageOf(o, f.at).text.slice(f.e, f.e + 60)); const w = t.trim().split(/[\s,.;،]+/).slice(0, 3); return w.some((x) => [a.noun, b.noun].some((n) => { const [p1, q1] = [bone(x), bone(n ?? '')]; return p1.length > 2 && q1.length > 2 && (p1.startsWith(q1) || q1.startsWith(p1)); })) || /^\s*(?:more |others? )?(?:free|spare|extra|مجان\p{L}*)(?: ones?| of charge)?\s*(?:[.,;،]|$)/u.test(t); })() && /\bfree\b|\bspare\b|\bextra\b|\bbonus\b|\bon top\b|مجان|احتياط|اضافي/.test(low(passageOf(o, f.at).text))));
  const digits = (v) => [...String(v)].sort().join('');
  const close = (a, b) => Math.max(a, b) <= 2 * Math.min(a, b) || digits(a) === digits(b); // 130 and 310
  // A newer paper has the number of the contract, or a paper has both numbers: "The number is now 218 pupils and not 212."
  const newer = (x, d, y) => all.find((o) => o !== deal && o !== d && o.type !== 'policy' && (thingsIn(o).some((z) => z.b === x.b && z.f.value === x.f.value) || columnsOf(o).some((c) => c.bones.includes(x.b) && near(c.total, x.f.value))) && (numbers(o).has(y) || (o.type !== 'quote' && !!o.issued?.iso && !!d.issued?.iso && o.issued.iso >= d.issued.iso)));
  // "The number is now 112 guests", and the bill is for 112
  const billed = (x, d, y) => (d.type === 'letter' ? all.find((o) => o.type === 'invoice' && numbers(o).has(y) && !numbers(o).has(x.f.value)) : null);
  const settle = (x, d, y, f) => { const o = newer(x, d, y); const b = o ? null : billed(x, d, y); if (b) { out.push({ ...f, status: S.explained, detail: `Explained by "${d.file}": the bill "${b.file}" has the new number too.`, explainedBy: [d.file] }); return; } out.push(o ? { ...f, status: S.explained, detail: `Explained by "${o.file}": it has the number of the ${titleOf(deal)}.`, explainedBy: [o.file] } : f); };
  for (const d of docs) {
    if (d === deal || !(PAPERS.includes(d.type) || d.type === 'people_list')) continue;
    const yours = thingsIn(d);
    const cols = columnsOf(d);
    for (const x of mine.filter((z) => alone(mine, z.b) && whole(mine, z.b)[0] === z && !metWith(deal, z.f, d))) {
      const where = ['letter', 'unknown', 'other', 'people_list'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`;
      const E1 = evidence(deal, x.f.at, x.f.s, x.f.e, { value: x.f.value });
      const base = { key: `loose:${deal.file}|${d.file}:n:${x.b}`, kind: 'quantity', data: { a: deal.file, b: d.file, item: x.said } };
      let c = cols.filter((z) => z.bones.includes(x.b));
      // "Workers by site.csv" with a column for each shift: the name of the paper says what is counted, all columns together
      if (!c.length && cols.length && !yours.length && fold(d.file.replace(/\.[a-z]+$/i, '')).split(' ').some((w) => w.length > 2 && bone(w) === x.b)) {
        const l = cols.find((z) => near(z.total, x.f.value));
        const all = round2(cols.reduce((s, z) => s + z.total, 0));
        c = [l ?? { head: cols.map((z) => z.head).join('", "'), cells: cols.flatMap((z) => z.cells), total: all }];
      }
      if (c.length === 1) {
        const E2 = c[0].cells.slice(0, 4).map((z) => evidence(d, z.id, 0, null, { value: z.value }));
        const calc = c[0].cells.length > 1 ? `${c[0].cells.slice(0, 8).map((z) => sayNumber(z.value)).join(' + ')}${c[0].cells.length > 8 ? ' + ...' : ''} = ${sayNumber(c[0].total)}` : null;
        if (near(c[0].total, x.f.value)) good.push(E1, ...E2.slice(0, 2));
        else if (close(c[0].total, x.f.value) && !c[0].cells.some((z) => near(z.value, x.f.value)) && !yours.some((y) => y.b === x.b && near(y.f.value, x.f.value)) && !(c[0].cells.length > 1 && c[0].cells.some((z) => met(d, { at: z.id, s: 0, e: 1 })))) settle(x, d, c[0].total, { ...base, status: S.disagrees, title: `The ${titleOf(deal)} says ${x.said}, the column "${c[0].head}" in ${where} ${c[0].cells.length > 1 ? 'adds up to' : 'has'} ${sayNumber(c[0].total)}`, detail: 'The number in the text and the number in the table must be the same.', calc, evidence: [E1, ...E2] });
        continue;
      }
      const about = yours.filter((z) => !notNow(d, deal, z.f, clauseOf(d, z.f)));
      const y = whole(about, x.b)[0];
      if (!y || !alone(about, x.b) || met(d, y.f) || near(x.f.value, y.f.value) || !close(x.f.value, y.f.value) || taken(d, x.b, x.f.value) || gift(x.f, y.f, deal, d) || within(deal, x.f, d, y.f) || taken(deal, x.b, y.f.value) || notNow(d, deal, y.f, clauseOf(d, y.f))) continue;
      // "Two lamps are ready on 10 April, the third one on 20 April": a part of them
      if (y.f.value < x.f.value && /^[^.;\n]*(?:\b(?:the|and|a) (?:third|fourth|fifth|sixth|last|others?|rest|remaining)\b|(?<!\p{L})(?:و|اما )?(?:ال)?(?:باقي|بقيه|متبقي)\p{L}*)/u.test(low(passageOf(d, y.f.at).text.slice(y.f.e)))) continue;
      settle(x, d, y.f.value, { ...base, status: S.disagrees, title: `The ${titleOf(deal)} says ${x.said}, ${where} says ${y.said}`, detail: 'Both papers speak of one deal.', evidence: [E1, evidence(d, y.f.at, y.f.s, y.f.e, { value: y.f.value })] });
    }
  }
  // "Sharjah AED 18, Ajman AED 22" in a letter and the row "Ajman | 22" in the contract
  for (const d of docs) {
    if (d === deal || !['letter', 'record', 'quote', 'order', 'unknown', 'other', 'purchase_request'].includes(d.type)) continue;
    const rows = priceRows(deal);
    const names2 = rows.map((r) => fold(r.name));
    for (const [i, r] of rows.entries()) {
      const n = names2[i];
      if (n.length < 4 || names2.filter((x) => x === n || x.startsWith(`${n} `)).length !== 1 || met(deal, { at: r.at, s: 0, e: 1 })) continue;
      const hits = d.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && new RegExp(`(?<!\\p{L})(?:ال)?${n.replace(/[^\p{L}\d ]/gu, '.')}\\s*(?:is|:|=|-|at|for|costs?|ب|بسعر)?\\s*(?:[a-z]{3}\\s*)?$`, 'u').test(low(passageOf(d, f.at).text.slice(Math.max(0, f.s - n.length - 16), f.s))));
      if (new Set(hits.map((f) => f.value)).size !== 1 || notNow(d, deal, hits[0], clauseOf(d, hits[0]))) continue;
      const E2 = [evidence(deal, r.at, 0, null, { value: r.value }), evidence(d, hits[0].at, hits[0].s, hits[0].e, { value: hits[0].value })];
      if (near(r.value, hits[0].value)) { good.push(...E2); continue; }
      if (!close(r.value, hits[0].value) || rows.some((x) => near(x.value, hits[0].value))) continue;
      out.push({ key: `loose:${deal.file}|${d.file}:r:${n}`, kind: 'price', status: S.disagrees, title: `"${r.name}" is ${sayMoney(r.value, r.currency)} in the ${titleOf(deal)} and ${sayMoney(hits[0].value, hits[0].currency ?? d.currency)} in ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}`, detail: 'Both papers speak of one deal.', evidence: E2, data: { a: deal.file, b: d.file, item: r.name } });
    }
  }
  // The price for one thing in the text of one paper and in the table of the other one
  for (const d of docs) {
    if (d === deal || !['quote', 'price_schedule', 'letter', 'record', 'order', 'annex', 'unknown', 'other', 'purchase_request'].includes(d.type)) continue;
    for (const [p, q] of [[deal, d], [d, deal]]) {
      const rows = priceRows(q);
      if (!rows.length) continue;
      const said = saidPrices(p).filter((x) => x.unit.length > 2 && !NOT_THING.test(x.unit));
      for (const x of said) {
        if (met(p, x.f) || said.some((y) => y.unit === x.unit && y.f.value !== x.f.value)) continue;
        let l = rows.filter((r) => r.words.map(bone).includes(x.unit));
        // Prices by number: the row for the number in the contract
        if (l.length > 1 && l.every((r) => r.tier)) { const n = [...new Set(mine.filter((z) => !z.wide).map((z) => z.f.value))].map((v) => l.filter((r) => v >= r.tier[0] && v <= r.tier[1])).filter((z) => z.length); if (n.length && new Set(n.map((z) => z[z.length - 1])).size === 1) l = n[0].slice(-1); }
        if (!l.length || new Set(l.map((r) => r.value)).size !== 1 || !close(l[0].value, x.f.value) || (x.f.currency && l[0].currency && x.f.currency !== l[0].currency)) continue;
        if (p === d && notNow(d, deal, x.f, clauseOf(d, x.f))) continue;
        const [A1, B1] = [evidence(p, x.f.at, x.f.s, x.f.e, { value: x.f.value }), evidence(q, l[0].at, 0, null, { value: l[0].value })];
        if (near(l[0].value, x.f.value)) { good.push(A1, B1); continue; }
        if (met(q, { at: l[0].at, s: 0, e: 1 }) || priceRows(q).some((r) => near(r.value, x.f.value)) || has(q, x.f)) continue;
        out.push({ key: `loose:${deal.file}|${d.file}:p:${x.unit}`, kind: 'price', status: S.disagrees, title: `The price for one ${/[a-z]/.test(x.word) ? x.word : `unit (${x.word})`} is ${sayMoney(x.f.value, x.f.currency ?? p.currency)} in the ${titleOf(p)} and ${sayMoney(l[0].value, l[0].currency)} in the ${titleOf(q)}`, detail: 'The text gives one price and the table another one.', evidence: p === deal ? [A1, B1] : [B1, A1], data: { a: deal.file, b: d.file } });
      }
    }
  }
  // "AED 3,600 per metre" in the text of both papers
  for (const d of docs) {
    if (d === deal || !['quote', 'letter', 'record', 'order', 'annex', 'unknown', 'other', 'purchase_request'].includes(d.type)) continue;
    const alone1 = (l, x) => !l.some((y) => y.unit === x.unit && y.f.value !== x.f.value);
    const [A, B] = [saidPrices(deal), saidPrices(d)].map((l) => l.filter((x) => x.unit.length > 1 && !/^(?:hour|day|night|week|month|year|quarter|minute|time|percent|party|annex|clause|phase|stage|part|payment|instal?ment|ساعه|يوم|ليله|اسبوع|شهر|سنه|ربع|مره|بند|ملحق|دفعه|مرحله)s?$/.test(low(x.word)) && alone1(l, x)));
    for (const x of A.filter((z, i) => A.findIndex((q) => q.unit === z.unit) === i)) {
      const y = B.find((z) => z.unit === x.unit);
      if (!y || met(deal, x.f) || met(d, y.f) || notNow(d, deal, y.f, clauseOf(d, y.f)) || (x.f.currency && y.f.currency && x.f.currency !== y.f.currency)) continue;
      const E2 = [evidence(deal, x.f.at, x.f.s, x.f.e, { value: x.f.value }), evidence(d, y.f.at, y.f.s, y.f.e, { value: y.f.value })];
      if (near(x.f.value, y.f.value)) { good.push(...E2); continue; }
      if (partPrice(deal, d, x.f.value, y.f.value)) continue;
      if (!close(x.f.value, y.f.value) || has(deal, y.f) || has(d, x.f) || out.some((f) => f.key.endsWith(`${d.file}:p:${x.unit}`))) continue;
      out.push({ key: `loose:${deal.file}|${d.file}:p:${x.unit}`, kind: 'price', status: S.disagrees, title: `The price for one ${/[a-z]/.test(x.word) ? x.word : `unit (${x.word})`} is ${sayMoney(x.f.value, x.f.currency ?? deal.currency)} in the ${titleOf(deal)} and ${sayMoney(y.f.value, y.f.currency ?? d.currency)} in ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}`, detail: 'Both papers speak of one deal.', evidence: E2, data: { a: deal.file, b: d.file, item: x.word, pa: x.f.value, pb: y.f.value } });
    }
  }
  // "More work costs AED 280 per hour" and "Extra work: AED 280 per hour": one price for an hour in each paper, and a word in common
  for (const d of docs) {
    if (d === deal || !['quote', 'letter', 'record', 'order', 'annex', 'unknown', 'other', 'purchase_request'].includes(d.type)) continue;
    const time = (p) => p.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && f.value > 0 && ['hour', 'day', 'week', 'month', 'year'].includes(f.per ?? TIME_PER.exec(low(passageOf(p, f.at).text.slice(f.e, f.e + 24)))?.[1])).map((f) => ({ f, per: f.per ?? TIME_PER.exec(low(passageOf(p, f.at).text.slice(f.e, f.e + 24)))[1] }));
    const [A, B] = [time(deal), time(d)];
    for (const per of new Set(A.map((x) => x.per))) {
      const [a, b] = [A, B].map((l) => [...new Map(l.filter((x) => x.per === per).map((x) => [x.f.value, x.f])).values()]);
      if (a.length !== 1 || b.length !== 1) continue;
      const about = (p, f) => { const g = passageOf(p, f.at).text; const alone = p.facts.filter((z) => z.type === 'money' && z.at === f.at).length === 1 && g.length < 320; return wordsIn(alone ? { before: low(g), after: '' } : clauseOf(p, f), names); };
      const [w1, w2] = [about(deal, a[0]), about(d, b[0])];
      // Each paper has one price for a month and no other price: they speak of one thing.
      const only = [[deal, a[0]], [d, b[0]]].every(([p, f]) => p.facts.filter((z) => z.type === 'money' && !z.inGrid && z.value !== f.value).length === 0) && !/\b(?:old|was|were|until now|current(?:ly)?|now pay|other|elsewhere|market|before)\b|كان|حاليا|سابق/.test(clauseOf(d, b[0]).sentence);
      if ((!only && ![...w1].some((w) => w.length > 3 && [...w2].some((z) => akin(w, z)))) || met(deal, a[0]) || met(d, b[0]) || notNow(d, deal, b[0], (() => { const c = clauseOf(d, b[0]); return { ...c, sentence: c.sentence.replace(/^\s*(?:if|when|in case) (?:you|we|the client) needs?\b|^\s*if (?:it is )?needed\b/, ' ') }; })()) || /\bwould\b|\bif you (?:want|like|wish)\b|\boptional\b/.test(clauseOf(d, b[0]).sentence) || (a[0].currency && b[0].currency && a[0].currency !== b[0].currency)) continue;
      const E2 = [evidence(deal, a[0].at, a[0].s, a[0].e, { value: a[0].value }), evidence(d, b[0].at, b[0].s, b[0].e, { value: b[0].value })];
      if (near(a[0].value, b[0].value)) { good.push(...E2); continue; }
      if (!close(a[0].value, b[0].value) || has(deal, b[0]) || has(d, a[0]) || [1.05, 1 / 1.05].some((k) => Math.abs(a[0].value * k - b[0].value) < 0.02)) continue;
      out.push({ key: `loose:${deal.file}|${d.file}:t:${per}`, kind: 'price', status: S.disagrees, title: `The price for one ${per} is ${sayMoney(a[0].value, a[0].currency ?? deal.currency)} in the ${titleOf(deal)} and ${sayMoney(b[0].value, b[0].currency ?? d.currency)} in ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}`, detail: 'Both papers speak of one deal.', evidence: E2, data: { a: deal.file, b: d.file, item: per, pa: a[0].value, pb: b[0].value } });
    }
  }
  // "The monthly amount is not more than AED 6,000" in the minutes, and one price for a month in the contract
  for (const d of docs) {
    if (d === deal || !['letter', 'record', 'order', 'purchase_request'].includes(d.type)) continue;
    const AHEAD = [['month', /\bmonthly\b[^.;\d]{0,60}$|شهري(?!\p{L}{3})[^.؛\d]{0,40}$/u], ['year', /\b(?:yearly|annual)\b[^.;\d]{0,60}$|سنوي(?!\p{L}{3})[^.؛\d]{0,40}$/u]];
    const perOf = (p, f) => f.per ?? TIME_PER.exec(low(passageOf(p, f.at).text.slice(f.e, f.e + 24)))?.[1] ?? AHEAD.find(([, re]) => re.test(low(passageOf(p, f.at).text.slice(0, f.s))))?.[0];
    for (const b of d.facts.filter((f) => f.type === 'money' && !f.inGrid && (f.limit === 'max' || (f.role === 'limit' && /(?:not (?:be )?more than|no more than|not exceed|at most|up to|(?:لا|الا|لن) (?:ي|ت)(?:زيد|تجاوز)[^.؛\d]{0,40})\s*(?:[a-z]{3}\s*)?$/.test(low(passageOf(d, f.at).text.slice(0, f.s))))) && ['month', 'year', 'week', 'day', 'hour'].includes(perOf(d, f)))) {
      const per = perOf(d, b);
      const a = [...new Map(deal.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && !['penalty', 'discount', 'deposit', 'old_total'].includes(f.role) && perOf(deal, f) === per).map((f) => [f.value, f])).values()];
      if (a.length !== 1 || met(d, b) || (a[0].currency && b.currency && a[0].currency !== b.currency) || !(a[0].value < b.value * 3 && a[0].value > b.value / 3)) continue;
      const E2 = [evidence(deal, a[0].at, a[0].s, a[0].e, { value: a[0].value }), evidence(d, b.at, b.s, b.e, { value: b.value })];
      if (a[0].value <= b.value) { good.push(...E2); continue; }
      out.push({ key: `loose:${deal.file}|${d.file}:m:${per}`, kind: 'term', status: S.disagrees, title: `The price for one ${per} is ${sayMoney(a[0].value, a[0].currency ?? deal.currency)} in the ${titleOf(deal)}. "${d.file}" allows not more than ${sayMoney(b.value, b.currency ?? d.currency)}`, detail: 'The price of the contract is above the limit.', evidence: E2, data: { a: deal.file, b: d.file, what: `price for one ${per}` } });
    }
  }
  // "The works are insured for AED 890,000" and the column "Insurance value" of the list
  for (const d of docs) for (const t of d === deal ? [] : d.tables ?? []) {
    const c = insuredAt(d, t);
    const covers = readAll(deal).filter((z) => z.f.type === 'money' && z.m[0] === 'cover of the insurance' && !z.f.limit);
    if (c < 0 || new Set(covers.map((z) => z.f.value)).size !== 1) continue;
    const rows = t.rows.slice(1).map((r) => ({ id: r[c], n: r[c] ? cellNumber(passageOf(d, r[c])) : null, sum: r.some((id, k) => k !== c && id && TOTAL_ROW.test(low(passageOf(d, id).text))) })).filter((r) => r.n && Number.isFinite(r.n.value));
    const all = round2(rows.filter((r) => !r.sum).reduce((s, r) => s + r.n.value, 0));
    const x = covers[0].f;
    if (!rows.length || !close(x.value, all)) continue;
    const E2 = [evidence(deal, x.at, x.s, x.e, { value: x.value }), evidence(d, rows[rows.length - 1].id, 0, null, { value: rows[rows.length - 1].n.value })];
    if (near(all, x.value)) good.push(...E2);
    else out.push({ key: `loose:${deal.file}|${d.file}:cover`, kind: 'term', status: S.disagrees, title: `The cover of the insurance is ${sayMoney(x.value, x.currency ?? deal.currency)} in the ${titleOf(deal)}, the values in "${d.file}" add up to ${sayMoney(all, x.currency ?? d.currency)}`, detail: 'The insurance must cover the whole list.', evidence: E2, data: { a: deal.file, b: d.file, what: 'cover of the insurance' } });
  }
  // "Shipment: by the end of April 2027" in the offer and "not later than 30 April 2027" in the contract
  for (const d of docs) {
    if (d === deal || !PAPERS.includes(d.type)) continue;
    for (const x of endsOf(d)) {
      const mine2 = readAll(deal).filter((z) => z.f.type === 'date' && z.m[0] === x.m[0]);
      if (new Set(mine2.map((z) => z.f.iso)).size !== 1 || notNow(d, deal, x.f, x.c) || ELSEWHERE.test(x.c.before) || out.some((f) => f.data?.b === d.file && f.data?.said === x.m[0])) continue;
      const y = mine2[0].f;
      const E2 = [evidence(deal, y.at, y.s, y.e, { value: y.iso }), evidence(d, x.f.at, x.f.s, x.f.e, { value: x.f.iso })];
      const [a, b] = [y.iso.slice(0, 7), x.f.iso.slice(0, 7)];
      // "We need it by the end of July" leaves room for an earlier day. "We deliver by the end of July" does not.
      const promise = d.type === 'quote' || /\bwe (?:can |will |shall )?(?:deliver|ship|send|bring|supply|finish|hand)|\b(?:ready|leaves?|shipment|delivery time)\b|(?:^|\s)(?:سوف )?(?:نسلم|سنسلم|نورد|سنورد|نرسل)/.test(x.c.sentence ?? x.c.before);
      if (a === b || (x.m[0] === 'delivery date' && a < b && !promise)) { good.push(...E2); continue; }
      if (met(deal, y)) continue;
      out.push({ key: `loose:${deal.file}|${d.file}:end:${x.f.at}`, kind: 'date', status: S.disagrees, title: `The ${x.m[0]} is ${sayDate(y.iso)} in the ${titleOf(deal)}. ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `The ${titleOf(d)}`} says the end of the month, ${sayDate(x.f.iso)}`, detail: 'Both papers speak of one deal.', evidence: E2, data: { a: deal.file, b: d.file, said: x.m[0] } });
    }
  }
  // "AED 21,000 for six hours" in both papers: one price for the same time
  const forTime = (p) => { const m = new Map(); for (const f of p.facts) { if (f.type !== 'money' || f.inGrid || f.limit || !(f.value > 0) || ['penalty', 'discount', 'deposit', 'old_total'].includes(f.role)) continue; const g = passageOf(p, f.at).text; if (!/^\s*(?:for|per|لمده|مقابل|عن)\s+(?:the |a |all )?$/.test(low(g.slice(f.e, p.facts.find((z) => z.type === 'duration' && z.at === f.at && z.s >= f.e && z.s - f.e < 16)?.s ?? f.e)))) continue; const d9 = p.facts.find((z) => z.type === 'duration' && z.at === f.at && z.s >= f.e && z.s - f.e < 16); const k = `${d9.unit}:${d9.value}`; m.set(k, [...(m.get(k) ?? []), f]); } return m; };
  for (const d of docs) {
    if (d === deal || !PAPERS.includes(d.type)) continue;
    const [A, B] = [forTime(deal), forTime(d)];
    for (const [k, l] of A) {
      const m = B.get(k);
      if (!m || new Set(l.map((f) => f.value)).size !== 1 || new Set(m.map((f) => f.value)).size !== 1) continue;
      const [x, y] = [l[0], m[0]];
      const E2 = [evidence(deal, x.at, x.s, x.e, { value: x.value }), evidence(d, y.at, y.s, y.e, { value: y.value })];
      if (near(x.value, y.value)) { good.push(...E2); continue; }
      if (!close(x.value, y.value) || [1.05, 1 / 1.05].some((q) => Math.abs(x.value * q - y.value) < 1) || (x.currency && y.currency && x.currency !== y.currency) || met(deal, x) || met(d, y) || has(deal, y) || has(d, x) || notNow(d, deal, y, clauseOf(d, y))) continue;
      out.push({ key: `loose:${deal.file}|${d.file}:for:${k}`, kind: 'price', status: S.disagrees, title: `The price for ${sayNumber(Number(k.split(':')[1]))} ${k.split(':')[0]}${k.endsWith(':1') ? '' : 's'} is ${sayMoney(x.value, x.currency ?? deal.currency)} in the ${titleOf(deal)} and ${sayMoney(y.value, y.currency ?? d.currency)} in ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}`, detail: 'Both papers give one price for the same time.', evidence: E2, data: { a: deal.file, b: d.file } });
    }
  }
  // The groups of a timetable stand in the time of the contract
  for (const d of docs) {
    if (d === deal) continue;
    const rows = timetable(d);
    const [st, en] = ['start', 'end'].map((r) => { const l = deal.facts.filter((f) => f.type === 'date' && f.role === r && f.iso && !f.inGrid && !f.limit && !f.partial && !f.ambiguous); return new Set(l.map((f) => f.iso)).size === 1 ? l[0] : null; });
    if (rows.length < 2 || !st || !en) continue;
    const early = rows.filter((x) => x.a.iso < st.iso);
    const late = rows.filter((x) => x.b.iso > en.iso);
    // Everything outside: the table is about another time.
    if (early.length + late.length > rows.length / 2) continue;
    for (const [l, f, k, w] of [[early, st, 'a', 'starts'], [late, en, 'b', 'ends']]) {
      const E2 = (x) => [evidence(deal, f.at, f.s, f.e, { value: f.iso }), evidence(d, x[k].at, 0, null, { value: x[k].iso })];
      if (!l.length) {
        const x = rows.reduce((m, z) => ((k === 'a' ? z.a.iso < m.a.iso : z.b.iso > m.b.iso) ? z : m));
        // The first group starts with the contract, and the last one ends some days before it: only worth a look.
        if (k === 'b' && x.b.iso < en.iso && rows.some((z) => z.a.iso === st.iso)) out.push({ key: `loose:${deal.file}|${d.file}:table-free`, kind: 'date', status: S.look, soft: true, title: `The ${titleOf(deal)} ends on ${sayDate(en.iso)}, the last row of "${d.file}" ends on ${sayDate(x.b.iso)}`, detail: 'Both can be right.', evidence: E2(x), data: { a: deal.file, b: d.file, said: 'last row' } });
        else good.push(...E2(x));
        continue;
      }
      if (met(deal, f)) continue;
      out.push({ key: `loose:${deal.file}|${d.file}:table-${w}`, kind: 'date', status: S.disagrees, title: `The ${titleOf(deal)} ${w} on ${sayDate(f.iso)}, "${d.file}" has ${sayDate(l[0][k].iso)}`, detail: 'A row of the timetable is outside the time of the contract.', evidence: E2(l[0]), data: { a: deal.file, b: d.file, said: `${w} date` } });
    }
  }
  // "up to 40 guests" in both papers: the same limit
  const caps = (p) => { const m = new Map(); for (const g of p.passages) { if (g.part && g.part !== 'body') continue; const t = low(g.text); if (t.length !== g.text.length) continue; for (const x of t.matchAll(/(?<!\p{L})(?:up to|at most|not more than|no more than|a maximum of|maximum|(?:rules|permit|licen[cs]e|law|police|authority)(?: \p{L}+){0,2} allows?(?: only)?|room for|بحد اقصي|لا يزيد عن|لا يتجاوز|يتسع ل|تتسع ل)\s+(\d{1,5})\s+((?:[a-z]+ )?)([a-z]{4,}|[\u0621-\u064A]{3,})/gu)) { if (/s\s$|(?:people|children)\s$/.test(x[2])) x[3] = x[2].trim(); const b = bone(noun(x[3])); if (b.length < 3 || NOT_THING.test(stemOf(x[3])) || /^(?:days?|hours?|weeks?|months?|years?|per|times?|percent|working|calendar|business)$/.test((x[2] || x[3]).trim())) continue; const s = x.index + x[0].indexOf(x[1]); m.set(b, [...(m.get(b) ?? []), { at: g.id, s, e: s + x[1].length, value: Number(x[1]), word: x[3] }]); } } return m; };
  for (const d of docs) {
    if (d === deal || !PAPERS.includes(d.type)) continue;
    const [A, B] = [caps(deal), caps(d)];
    for (const [k, l] of A) {
      const m = B.get(k);
      if (!m || new Set(l.map((f) => f.value)).size !== 1 || new Set(m.map((f) => f.value)).size !== 1) continue;
      const [x, y] = [l[0], m[0]];
      const E2 = [evidence(deal, x.at, x.s, x.e, { value: x.value }), evidence(d, y.at, y.s, y.e, { value: y.value })];
      if (x.value === y.value) { good.push(...E2); continue; }
      if (!close(x.value, y.value) || met(deal, x) || met(d, y) || notNow(d, deal, { type: 'count', ...y }, clauseOf(d, { type: 'count', ...y }))) continue;
      out.push({ key: `loose:${deal.file}|${d.file}:cap:${k}`, kind: 'term', status: S.disagrees, title: `The limit is ${sayNumber(x.value)} ${x.word} in the ${titleOf(deal)} and ${sayNumber(y.value)} in ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}`, detail: 'Both papers give a highest number for the same thing.', evidence: E2, data: { a: deal.file, b: d.file, said: `limit of ${x.word}` } });
    }
  }
  // "24 months for the chairs, 12 months for the lamps" in both papers: the same times, or one of them is wrong
  for (const d of docs) {
    if (d === deal || !['quote', 'letter', 'record', 'order', 'annex', 'purchase_request'].includes(d.type)) continue;
    const times = (p) => [...new Map(p.facts.filter((f) => f.type === 'duration' && f.role === 'warranty' && !f.limit && !f.soft && ['month', 'year'].includes(f.unit)).map((f) => [f.unit === 'year' ? f.value * 12 : f.value, f]))];
    const [a, b] = [times(deal), times(d)];
    if (a.length < 2 || a.length !== b.length) continue;
    const [x, y] = [a.filter(([v]) => !b.some(([w]) => w === v)), b.filter(([v]) => !a.some(([w]) => w === v))];
    if (x.length !== 1 || out.some((f) => f.data?.b === d.file && f.data?.said === 'warranty')) { if (!x.length) good.push(evidence(deal, a[0][1].at, a[0][1].s, a[0][1].e, { value: a[0][1].value }), evidence(d, b[0][1].at, b[0][1].s, b[0][1].e, { value: b[0][1].value })); continue; }
    const [f, h] = [x[0][1], y[0][1]];
    if (met(deal, f) || met(d, h)) continue;
    out.push({ key: `loose:${deal.file}|${d.file}:warranties`, kind: 'term', status: S.disagrees, title: `One warranty is ${saySaid(f)} in the ${titleOf(deal)} and ${saySaid(h)} in ${['letter'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}`, detail: 'The other times of the warranty are the same in both papers.', evidence: [evidence(deal, f.at, f.s, f.e, { value: f.value }), evidence(d, h.at, h.s, h.e, { value: h.value })], data: { a: deal.file, b: d.file, said: 'warranty' } });
  }
  // "from 15 May 2027 to 14 May 2028" in the contract and "for one year" in the decision
  for (const d of docs) {
    if (d === deal || !PAPERS.includes(d.type)) continue;
    if (d.type === 'other') continue; // an insurance or a licence has its own time
    const [x, y] = [spanOf(deal), spanOf(d)];
    if (!x || !y || (!x.dates && !y.dates && (x.facts.some((f) => metWith(deal, f, d)) || y.facts.some((f) => metWith(d, f, deal)))) || out.some((f) => f.data?.b === d.file && f.data?.said === 'length')) continue;
    if (live.some((f) => f.status !== S.agrees && f.kind !== 'arithmetic' && (f.evidence ?? []).some((e) => e.file === d.file && y.facts.some((z) => z.at === e.at && z.s === e.s)))) continue;
    const E2 = [...x.facts.map((f) => evidence(deal, f.at, f.s, f.e, { value: f.iso ?? f.value })), ...y.facts.map((f) => evidence(d, f.at, f.s, f.e, { value: f.iso ?? f.value }))];
    if (x.months === y.months) { good.push(...E2.slice(0, 1), ...E2.slice(-1)); continue; }
    const say1 = (z) => (z.months % 12 === 0 ? `${z.months / 12} year${z.months === 12 ? '' : 's'}` : `${z.months} month${z.months === 1 ? '' : 's'}`);
    out.push({ key: `loose:${deal.file}|${d.file}:length`, kind: 'term', status: S.disagrees, title: `The time is ${say1(x)} in the ${titleOf(deal)}${x.dates ? ' by its dates' : ''} and ${say1(y)} in ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}${y.dates ? ' by its dates' : ''}`, detail: 'Both papers must give the same time.', evidence: E2, data: { a: deal.file, b: d.file, said: 'length' } });
  }
  if (good.length) out.push({ key: `loose-ok:${deal.file}`, kind: 'quantity', status: S.agrees, title: `${plural(Math.ceil(good.length / 2), 'value')} in the text of the ${titleOf(deal)} ${good.length < 3 ? 'is' : 'are'} the same in the other papers`, detail: '', evidence: good.slice(0, 6), data: { a: deal.file } });
  for (const d of docs) {
    if (d === deal || !PAPERS.includes(d.type)) continue;
    const A = read(deal, d);
    const B = read(d, deal).filter((x) => !notNow(d, deal, x.f, x.c));
    if (!A.length || !B.length) continue;
    const pairs = [];
    for (const y of B) {
      const l = A.filter((x) => x.f.type === y.f.type && !!x.f.limit === !!y.f.limit && (x.f.type !== 'duration' || !x.f.working === !y.f.working || x.m[0] === y.m[0])).map((x) => {
        const shared = [...x.w].filter((w) => [...y.w].some((z) => akin(w, z))).length;
        const one = x.m[0] && x.m[0] === y.m[0];
        if ((x.m.length && y.m.length && !one) || same(x.f, y.f)) return null;
        if (y.f.type === 'date' && (ELSEWHERE.test(y.c.before) || ELSEWHERE.test(x.c.before) || (x.f.role && y.f.role && x.f.strong && y.f.strong && x.f.role !== y.f.role))) return null;
        if (y.f.type === 'money' && (!one || (x.f.per && y.f.per && x.f.per !== y.f.per) || [1.05, 1 / 1.05].some((k) => Math.abs(x.f.value * k - y.f.value) < 1) || (!close(x.f.value, y.f.value) && (!/insurance/.test(x.m[0]) || Math.max(x.f.value, y.f.value) > 30 * Math.min(x.f.value, y.f.value))))) return null; // the price of the insurance is not its cover
        const part = shared / Math.max(1, Math.min(x.w.size, y.w.size));
        const score = (one ? 3 : 0) + shared;
        return one || (shared === 1 && y.f.type === 'percent' && y.w.size === 1 && [...y.w][0].length > 5) || (shared >= 3 && part >= 0.5) || (shared >= 2 && part >= 0.67) ? { x, y, score, what: one ? x.m[0] : null } : null;
      }).filter(Boolean).sort((p, q) => q.score - p.score);
      if (!l.length) continue;
      const top = l.filter((p) => p.score === l[0].score);
      if (new Set(top.map((p) => p.x.f.iso ?? size(p.x.f))).size > 1) continue;
      pairs.push(top[0]);
    }
    for (const p of pairs) {
      // Two values of the other paper with one meaning: nobody knows which one is meant.
      if (pairs.some((q) => q !== p && q.x.f.type === p.x.f.type && (q.what ? q.what === p.what : q.x === p.x) && !same(q.y.f, p.y.f))) continue;
      if (out.some((f) => f.data.b === d.file && f.data.key1 === `${p.x.f.at}:${p.x.f.s}`)) continue;
      const what = p.what ?? 'value';
      const later = signed && deal.issued?.iso && d.issued?.iso > deal.issued.iso;
      const kind = p.x.f.type === 'date' ? 'date' : p.x.f.type === 'money' ? 'price' : 'term';
      const where = ['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`;
      const places = A.filter((z) => z.f.type === p.x.f.type && same(z.f, p.x.f) && (z === p.x || (p.what && z.m[0] === p.what))).map((z) => z.f);
      out.push({
        key: `loose:${deal.file}|${d.file}:${p.x.f.at}:${p.x.f.s}`, kind, status: later ? S.explained : S.disagrees,
        title: p.what ? `The ${what} is ${saySaid(p.x.f)} in the ${titleOf(deal)} and ${saySaid(p.y.f)} in ${where}` : `The ${titleOf(deal)} says ${saySaid(p.x.f)}, ${where} says ${saySaid(p.y.f)}`,
        detail: later ? `The paper is newer than the ${titleOf(deal)}.` : 'The two sentences speak of one thing. Read them side by side.', ...(later ? { explainedBy: [d.file] } : {}),
        evidence: [evidence(deal, p.x.f.at, p.x.f.s, p.x.f.e, { value: p.x.f.iso ?? p.x.f.value }), evidence(d, p.y.f.at, p.y.f.s, p.y.f.e, { value: p.y.f.iso ?? p.y.f.value })],
        data: { a: deal.file, b: d.file, said: what, what, key1: `${p.x.f.at}:${p.x.f.s}`, va: p.x.f.iso ?? p.x.f.value, vb: p.y.f.iso ?? p.y.f.value, places, now: p.y.f },
      });
    }
  }
  const bad = out.filter((f) => f.status === S.disagrees);
  return { result: bad.length ? `${bad.map((f) => f.title).join('; ')}.` : 'No single value of the other papers is against the contract.', findings: out, none: !out.length };
}
