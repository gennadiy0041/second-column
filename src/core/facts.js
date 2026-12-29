// takeFacts(document) adds what the checks need: document type, typed facts with their role and exact quote,
// table lines and totals, people, parties, document numbers, references and blanks.

import { markSummaries } from './deliveries.js';
import { normal, low, fold } from './normal.js';
import { findValues, cents, round2 } from './values.js';
import { compareDates } from './dates.js';
import { analyseTable, headKind, labelPairs, vatIn, currencyIn, scaleIn } from './tables.js';
import { asksPayment, documentType, beforeCitation } from './doctype.js';
import { markWhole } from './progress.js';
import { partiesIn, sideWords, peopleIn, looksLikeName, between, orgLike } from './names.js';
import { passageOf } from './read.js';
import { markPartsOfGroup, SOME, titleOfList } from './people.js';

// ---------- Places and quotes ----------

const ABBR = /(?:^|[\s(])(?:no|nos|nr|dr|prof|eng|mr|mrs|ms|st|co|ltd|max|min|dhs?|ref|art|approx|inc|incl|excl|qty|est|p\.o|u\.a\.e|e\.g|i\.e|l\.l\.c|ذ\.م|ص|د|م)$/i;
const lead = (text, i) => text.slice(Math.max(0, i - 24), i); // enough for an abbreviation or a clause number
export function sentenceAt(text, s, e) {
  // A "sentence" without an end is cut: 1,500 characters on each side are more than any rule reads.
  const from = Math.max(0, s - 1500);
  const to = Math.min(text.length, Math.max(e, s) + 1500);
  let a = from;
  let b = to;
  for (let i = s - 1; i >= from; i--) {
    const c = text[i];
    if (c === '\n') { a = i + 1; break; }
    if ((c === '.' || c === ';' || c === '؛' || c === '!' || c === '?' || c === '؟') && /\s/.test(text[i + 1] ?? ' ') && !(c === '.' && (ABBR.test(lead(text, i)) || /(?:^|\n)\s*\(?[\d٠-٩]{1,2}(?:[.\-][\d٠-٩]+)*$/.test(lead(text, i))))) { a = i + 1; break; }
  }
  for (let i = Math.max(e - 1, s); i < to; i++) {
    const c = text[i];
    if (c === '\n') { b = i; break; }
    if (i >= e && (c === '.' || c === ';' || c === '؛' || c === '؟' || c === '!') && /^(?:\s|$)/.test(text[i + 1] ?? '') && !(c === '.' && ABBR.test(lead(text, i)))) { b = i + 1; break; }
  }
  while (a < s && /\s/.test(text[a])) a++;
  while (b > e && /\s/.test(text[b - 1])) b--;
  return [a, b];
}

// Evidence: the file, the place, the exact words. quote === passage.text.slice(qs, qe); the value is at s..e.
export function evidence(doc, at, s = 0, e = null, more = {}) {
  const g = passageOf(doc, at);
  if (!g) return { file: doc.file, at, label: at, quote: '', s: 0, e: 0, qs: 0, qe: 0, mark: '', lang: 'none', dir: 'ltr', ...more };
  const end = e ?? g.text.length;
  let [qs, qe] = sentenceAt(g.text, s, end);
  if (qe - qs > 320) {
    qs = Math.max(qs, s - 110);
    qe = Math.min(qe, Math.max(end, s) + 160);
    while (qs > 0 && qs < s && /\S/.test(g.text[qs - 1])) qs++;
    while (qe < g.text.length && qe > end && /\S/.test(g.text[qe])) qe--;
  }
  return { file: doc.file, at, label: g.label, quote: g.text.slice(qs, qe), s, e: end, qs, qe, mark: g.text.slice(s, end), lang: g.lang, dir: g.dir, ...more };
}

// ---------- Roles by the words around a value ----------

const VAT_WORDS = /\b(?:vat|value added tax|tax)(?: of \d+(?:\.\d+)?\s?%)?\s+(?:is |are |will be )?(?:not |also |already )?(?:includ\w*|exclu\w*|extra|added|on top|exempt\w*|applies|applied|zero)|\bplus\s+(?:[a-z]{3}\s*)?\d[\d,.]*\s*(?:[a-z]{3}\s*)?(?:for |of )?(?:the )?(?:vat|tax)\b|\b(?:with |has |have )?no (?:vat|tax)\b|(?:ال)?ضريبه(?: القيمه المضافه)?\s+(?:غير\s+)?(?:مشمول\S*|مضاف\S*(?= الي)|محسوب\S*|تضاف)|(?:exclu\w*|excl\.?|exclusive(?: of)?|without|before|net of|(?:does|do) not include|not includ\w+|includ\w*|incl\.?|inclusive(?: of)?|with|plus)\s+(?:the\s+)?(?:\d+(?:\.\d+)?\s?%\s+)?(?:vat|value added tax|tax)\b|(?:غير\s+)?(?:شامل\S*|لا تشمل|لا يشمل|تشمل|يشمل|بدون|دون|قبل|مع|متضمن\S*|متضمنا)\s+(?:ال)?ضريبه(?:\s+القيمه المضافه)?/g;

// Money that is paid before the goods come, also when the text does not say "advance": "60% on signature".
const PRE = /advance|pre-?\s?payments?|prepaid|down ?-?payment|deposit|up-?front|mobili[sz]ation|(?:on|upon|at|after|following) (?:the )?(?:contract )?(?:signature|signing)|(?:with|on) (?:the )?(?:purchase )?order\b(?! no)|before (?:the )?(?:delivery|shipment|dispatch)|(?:ال|لل)?دفعه (?:ال)?مقدمه|دفعه اولي|الدفعه الاولي|عربون|سلفه|مقدما|(?:عند|بعد|فور) (?:ال)?توقيع|قبل (?:ال)?(?:تسليم|توريد|شحن|بدء|مباشره)/g;
const MONEY = [
  ['vat', /\bvat\b|value added tax|\btax\b|ضريبه/g],
  ['prepayment', PRE],
  ['retention', /retention|retain\w*|withh\w+|\bkeeps?\b|محتجز|يحتجز|تحتجز|احتجاز|استقطاع/g],
  ['penalty', /penalt\w+|liquidated damages|damages|\bdelay\w*|\blate\b|(?<!\b(?:is|are|be|sounds|looks|works|seems|all) )\bfines?\b(?! (?:for|with|by) (?:me|us|you)\b)|غرامه|غرامات|تاخير|جزاء|تاخر/g],
  ['guarantee', /guarantee|\bbond\b|insurance|deductible|insured|ضمان\S? بنكي|خطاب ضمان|كفاله|حسن (?:ال)?(?:تنفيذ|اداء)|تامين/g],
  ['discount', /discount|rebate|خصم/g],
  ['limit', /liabilit\w+|not exceed\w*|exceed\w*|\blimit\w*|\bcap(?:ped)?\b|maximum|at most|threshold|(?:^|(?<!\b(?:as|see|stated|named|listed|described|mentioned|shown|given|written|set out) ))\b(?:above|below)\b(?=\s*(?:(?:the|a|an|this|that|sum|amount|value|price|total|limit|of|aed|usd|eur|sar|kzt|dhs?|dirhams?)\s*)*$)|^\s*(?:and|or) (?:anything )?(?:above|below)\b|up to|more than|less than|(?<!\b(?:hand|hands|handed|handing|take|takes|taken|taking|turn|turns|turned|spread|paid) )\bover\b(?! (?:the )?(?:whole |full |next |entire )?(?:term|period|course|year|season|\d+ (?:months|years|weeks)))|at least|minimum|لا يتجاوز|لا تتجاوز|تتجاوز|يتجاوز|الحد الاقصي|الحد الادني|يزيد عن|يزيد علي|تزيد|سقف|مسووليه|اكثر من|اقل من/g],
  ['change', /(?:increas\w+|decreas\w+|reduc\w+|rais\w+)[^.]{0,40}? by|additional (?:amount|sum|cost|price|value|payment)|increment|(?:يزداد|تزداد|زياده|بزياده|تزيد|يخفض|تخفيض)[^.]{0,30}?(?:بمقدار|بمبلغ|قدرها|مقدارها)|بمبلغ اضافي|مبلغ اضافي/g],
  ['new_total', /(?:new|revised|amended|adjusted|updated)\s+(?:total\s+)?(?:contract\s+)?(?:price|value|total|amount|sum)|becomes?|(?:changed|increased|reduced|raised|amended|revised|from(?!\s+(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:jan|feb|mar|apr|may|june?|july?|aug|sep|oct|nov|dec)[a-z]*\b)(?!\s+\d{1,2}(?:[:.]\d{2}|\s?[ap]\.?m\b))[^.]{3,60}?)\s+to|ليصبح|لتصبح|يصبح|تصبح|(?:القيمه|السعر|المبلغ|الثمن) (?:المعدل\S?|الجديد\S?)/g],
  ['contract_total', /contract\s+(?:price|value|sum|amount|total|cost|fee)|(?:price|value|cost|amount|sum) of (?:the|this) (?:contract|agreement)|(?:ال)?مقابل (?:ال)?(?:مالي|نقدي|اجمالي)|(?:قيمه|ثمن|سعر|مبلغ|اجمالي) (?:هذا |هذه )?(?:ال)?(?:عقد|اتفاقيه)|(?:القيمه|السعر|المبلغ|الثمن) الاجمالي\S? (?:ل|من )?(?:هذا |هذه )?(?:ل?ل?)?(?:عقد|اتفاقيه)/g],
  ['subtotal', /sub-?\s?total|net (?:total|amount)|المجموع الفرعي/g],
  ['grand', /grand total|(?:amount|sum) to (?:pay|be paid)|\bplease (?:pay|transfer|remit)\b|total (?:amount )?(?:due|payable)|amount (?:due|payable)|balance due|invoice total|net payable|المبلغ المستحق|الاجمالي المستحق|المجموع الكلي|الاجمالي العام|اجمالي الفاتوره|المبلغ الاجمالي المستحق/g],
  ['stage', /instal?ments?|milestone|\bstages?\b|\bphases?\b|\bbalance\b|remaining|remainder|\brest\b|second payment|third payment|final payment|first payment|(?:on|upon|after|at) (?:the )?(?:delivery|completion|acceptance|signature|signing|hand-?over|installation|commissioning|approval|opening|testing|receipt)|قسط|(?:ال)?دفعه|المتبقي\S?|الرصيد|الباقي|النسبه المتبقيه|(?:عند|بعد) (?:ال)?(?:تسليم|توقيع|انجاز|استلام|قبول|تركيب|اكتمال)/g],
  ['unit_price', /unit (?:price|rate|cost)|(?:price|rate|cost|fee|charge) (?:for|of) (?:one|each|1)(?= ?(?:$|[:=]|is\b))|(?:سعر|ثمن|تكلفه) (?:ال)?واحد(?:ه)?(?!\p{L})|(?:price|rate|cost|fee) (?:for|of) (?:one|each|every|an? (?:single )?)\s*(?:unit|piece|guest|person|student|participant|hour|day|month|copy|set|item|visit|seat|licen[cs]e)\w*|(?:price|rate|cost|fee) per|per unit|\bmonthly\b|\bdaily\b|\bhourly\b|سعر الوحده|للوحده|شهري\S*|يومي\S*/g],
  ['total', /\btotals?\b|overall|aggregate|al(?:l )?together|\bin all\b|\bprice\b|consideration|اجمالي\S?|الاجمالي\S?|المجموع|مجموع|الثمن|\bالسعر\b/g],
];
const word = (role) => MONEY.find(([k]) => k === role)[1];
const PCT = [
  ['vat', word('vat')], ['prepayment', word('prepayment')], ['retention', word('retention')], ['penalty', word('penalty')], ['guarantee', /guarantee|\bbond\b|ضمان\S? بنكي|خطاب ضمان|كفاله|حسن (?:ال)?(?:تنفيذ|اداء)|performance/g], ['discount', word('discount')], ['interest', /interest|فايده/g], ['stage', word('stage')],
];
// "The price of one lunch is ...", "Each visit costs ...", "سعر الوجبة الواحدة": the price of one unit stands before the amount.
const ONE_BEFORE = /\b(?:price|cost|fee|rate|charge)s? (?:of|for|per) (?:an?|the) (?:hour|day|night|week|month|shift|visit|trip|piece|unit|page|word|lesson|session|class|person|guest|metre|meter|kilometre|ton|box|bag|meal|room|seat|ticket|copy)(?: of [a-z-]+(?: [a-z-]+)?)?(?: (?:is|are|was|will be|comes to))?\s*[:=]?\s*$|(?:سعر|ثمن|تكلفه|اجر|اجره|رسم|رسوم|قيمه) (?:ال)?(?:ساعه|يوم|ليله|اسبوع|شهر|ورديه|زياره|رحله|قطعه|وحده|صفحه|كلمه|حصه|جلسه|شخص|ضيف|متر|كيلومتر|طن|كرتون|صندوق|كيس|وجبه|غرفه|مقعد|تذكره|نسخه)(?: \p{L}+){0,2}(?: (?:هو|هي|يبلغ|تبلغ))?\s*[:=]?\s*$|\b(?:price|cost|fee|rate|charge|pay)s? (?:of|for|per) (?:one|each|every|a single) (?!year)[a-z][a-z-]*(?: [a-z-]+)?(?: (?:is|are|was|of|comes to|will be|shall be))?\s*[:=]?\s*$|\b(?:each|every|one) (?!year)[a-z][a-z-]*(?: [a-z-]+)? (?:costs?|is charged at|is paid at|is priced at|at|gets|receives|is paid)\s*$|(?:سعر|ثمن|تكلفه|اجر|رسوم) (?:(?:ال)?\p{L}+ (?:ال)?واحد(?:ه)?|كل \p{L}+)(?: (?:هو|هي|يبلغ|تبلغ))?\s*[:=]?\s*$|\b(?:for|of|to|per) (?:each|every|one) (?!year|other|us\b|dollar|euro|dirham|usd|eur|aed)[a-z][a-z-]*(?: (?!and\b|or\b|but\b|for\b)[a-z-]+)?(?: (?:is|are|of|comes to|will be|shall be))?\s*[:=]?\s*$|(?:^|\s)(?:ل|ول)?كل (?!سنه|عام|من|ما|منهم)\p{L}+(?: (?:هو|هي|يبلغ|تبلغ|قدرها|قدره|بقيمه|بمبلغ))?\s*[:=]?\s*$/u;
const GROSS_AFTER = /^\s*(?:vat|tax)?\s*,?\s*(?!of\b|on\b|from\b)(?:[a-z]+ ){0,4}?(?:amount|price|sum|total|fee|rent|bill|invoice)\b[^.;\d]{0,24}\b(?:is|are|becomes?|makes?|equals|comes to|will be)\b/;
const WHOLE_TERM = /(?:contract|agreement|lease|licen[cs]e|subscription|tenancy)\s+is\s+for\s+(?:a\s+(?:period|term)\s+of\s+)?$|(?:^|[.;:]\s+|\d[.)]\s*)(?:the\s+)?(?:(?:contract|agreement|service|lease|licen[cs]e|subscription)\s+)?(?:term|period|duration)(?:\s+of\s+(?:the\s+|this\s+)?(?:contract|agreement|lease|licen[cs]e|services?))?\s*(?:is|:|\.|=|shall be|of)?\s*(?:for\s+)?$|(?:contract|agreement|lease|licen[cs]e|subscription|tenancy)\s+(?:is\s+)?(?:made|runs?|signed|concluded|valid|in force|lasts?)\s+(?:for\s+)?(?:a\s+(?:period|term)\s+of\s+)?$|(?:مده (?:ال)?(?:عقد|اتفاقيه|ترخيص|ايجار|اشتراك|تاجير|استيجار)|(?:يسري|تسري|يستمر) (?:هذا |هذه )?(?:ال)?(?:عقد|اتفاقيه) (?:لمده|مده))\s*(?:هي|:)?\s*$/;
export const PER = /^\s*\)?\s*(?:for an? [a-z-]+ (?:per|a|each)\b|لل\S+ (?:في|عن|كل|خلال) |لل\S+ (?:ال)?واحده?(?:\s|$)|per\b|each\b|every\b|(?:for|to) (?:each|every|one)\b|\/\s*(?:unit|month|day|hour|pc|piece|year|kg|m)|an? (?:day|week|month|year|hour|visit|trip|night|piece|page|unit|head|person)(?![a-z])|monthly|daily|yearly|للوحده|لكل|عن كل|شهريا|يوميا|سنويا|لل(?:صفحه|نسخه|قطعه|كلمه|زياره|رحله|ساعه|شخص|فرد|ضيف|طالب|متدرب|مشارك|عامل|حارس|وجبه|لتر|كيلو|كجم|طن|متر|كيلومتر|كم|وحده|عبوه|كرتون|كرتونه|صندوق|كيس|علبه|زجاجه|ليله|غرفه|سياره|شاحنه|حافله|حصه|درس|جلسه|محاضره|شجره|شتله|بطاقه|طرد|كرسي|طاوله|حلقه|لوحه|باقه)(?!\p{L}))/u;

const MEASURED = /^\s*(?:k?ms?|km\/h|kilomet(?:re|er)s?|met(?:re|er)s?|cm|mm|m2|m3|m²|m³|sqm|square (?:kilo)?(?:met(?:re|er)s?|feet|foot)|hectares?|sq\.? ?m|kg|kgs|kilos?|grams?|tons?|tonnes?|lit(?:re|er)s?|ml|kwh|kw|watts?|volts?|lumens?|hours?|minutes?|words?|pages?|copies|pieces|pcs|units|people|persons|guests|seats|كم|كيلومتر\S*|كيلو\S*|كجم|كغ|غرام|جرام|طن|اطنان|لتر\S*|متر\S*|امتار|سم|مم|ساعه|ساعات|دقيقه|كلمه|كلمات|صفحه|صفحات|نسخه|نسخ|قطعه|قطع|وحده|وحدات|شخص\S*)(?![\p{L}\d])/u;
const SPAN = "(?:(?:whole|full|entire|complete) )?(?:(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|eighteen|twenty-four|thirty-six) )?(?:calendar )?(?:days?|nights?|weeks?|months?|quarters?|years?|term|period|season|time|duration|course|programme|project|job|hire|lease|contract)";
const SPAN_AR = '(?:(?:كامل|كل|طوال|مجمل) )?(?:(?:ال)?(?:مده|فتره|موسم|سنه|عام)(?:(?: ال| )(?:عقد|ايجار|كامله|مذكوره))?|\\d+ (?:يوما?|ايام|اسبوعا?|اسابيع|شهرا?|اشهر|شهور|سنه|سنوات)|سنه واحده|سنتين|شهرين)';
const WHOLE_TIME = new RegExp(`\\b(?:rent|price|fees?|costs?|charges?|remuneration|amount|sum) (?:for|over|of) (?:the |all |these )?${SPAN}(?: (?:of|for) [a-z ]{3,30})?,? (?:is|are|=|comes? to|makes?|will be|shall be|amounts? to)\\s*(?:[a-z]{3}\\s*)?$|(?:ايجار|سعر|اجره|اجر|قيمه|تكلفه|اتعاب|رسوم|بدل)(?: \\p{L}+){0,2} (?:عن |ل|خلال |في )?${SPAN_AR}\\s*(?:هي|هو|يبلغ|تبلغ|:)?\\s*$`, 'u');
const WHOLE_AFTER = new RegExp(`^\\s*\\)?\\s*(?:for|over) (?:the |all )?${SPAN}(?![\\p{L}])|^\\s*(?:عن|ل|خلال) ?(?:ال)?${SPAN_AR}(?!\\p{L})`, 'u');
const round100 = (n) => Math.round(n * 100) / 100;
const REST_WORD = /\b(?:the rest|the remaining|the remainder|the balance|remaining|balance)\b[^\d%]{0,40}$|(?:^|[\s،,(])و?(?:ال)?(?:باقي|متبقي|بقيه)[^\d%]{0,40}$/;
const HALVES = '(?:\\s+(?!monthly|yearly|annual|weekly|month|year)\\p{L}+){0,3}\\s+(?:price|total|amount|sum|fees?|cost|value|rent)\\b[^.;\\d%]{0,40}$';
const HALVES_AR = '\\s+(?:ال|من\\s+ال)?(?:\\p{L}+\\s+)?(?:ال)?(?:سعر|ثمن|مبلغ|قيمه|اجمالي|مجموع|اجر\\p{L}*|اتعاب|رسوم)(?!\\p{L})[^.;\\d%]{0,40}$';
const HALF = [
  [new RegExp(`\\bthree quarters of${HALVES}`, 'u'), 75], [new RegExp(`\\b(?:one|a) quarter of${HALVES}`, 'u'), 25], [new RegExp(`\\bhalf(?:\\s+of)?${HALVES}|(?<!\\b(?:in|during|for|until) )\\b(?:the other|the second|the first|one|another) half\\b[^.;\\d%]{0,20}$`, 'u'), 50],
  [new RegExp(`(?:^|\\s)(?:و|ال)?نصف${HALVES_AR}|(?:^|\\s)و?النصف (?:ال)?(?:اخر|ثاني|اول|باقي)[^.;\\d%]{0,20}$`, 'u'), 50], [new RegExp(`(?:^|\\s)(?:و|ال)?ربع${HALVES_AR}`, 'u'), 25],
];
const PERIOD_AFTER = /^\s*\)?\s*(?:per|an?|each|every|\/) (?:day|week|month|quarter|year)\b/;
// a comma and a new subject between a percent and an amount
const OWN_WORD = /(?:[,;،؛\n]|\band\b)\s*(?:(?:and|the|a|an)\s+)*(?:penalt(?:y|ies)|fines?|(?:security |rent )?deposit|rent|salary|insurance|bonus|delivery charge|liquidated damages)\b[^%,;\n]*$|(?:[,;،؛\n]\s*و?|\sو)(?:ال)?(?:غرامه|غرامات|تامين|ايجار|راتب|مكافاه)(?!\p{L})[^%,;،\n]*$/u;
export const YEARLY = /^\s*\)?\s*(?:per (?:year|annum)\b|a year\b|\/\s*year|yearly|annually|سنويا|(?:في|لكل|عن كل|كل) (?:ال)?(?:سنه|عام)(?!\p{L}))/u; // the price of a yearly contract

// The nearest known word before the value, then after it.
function nearest(list, before, after, reach = 60) {
  let best = null;
  for (const [role, re] of list) {
    for (const m of before.matchAll(re)) {
      const end = m.index + m[0].length;
      if (!best || end > best.end || (end === best.end && m[0].length > best.len)) best = { role, end, len: m[0].length, dist: before.length - end, word: m[0] };
    }
  }
  if (best) return best;
  for (const [role, re] of list) {
    for (const m of after.slice(0, reach).matchAll(re)) if (!best || m.index < best.dist) best = { role, dist: m.index, after: true, word: m[0], len: m[0].length };
  }
  return best;
}

// "40% in advance (EUR 25,600) and 60% (EUR 38,400) after delivery": every percent has its own words.
function percentRole(text, a, b, v, values) {
  const list = values.filter((x) => x.type === 'percent' && x.s >= a && x.e <= b);
  const i = list.findIndex((x) => x.s === v.s);
  const prev = list[i - 1];
  const next = list[i + 1];
  // "With VAT of 5% the monthly amount is ..."
  if (/\b(?:vat|value added tax)\s*(?:of|at|at the rate of|:|=|\()?\s*$|(?:^|\s)(?:ال)?ضريبه(?: (?:ال)?قيمه (?:ال)?مضافه)?\s*(?:بنسبه|بواقع|\()?\s*$/.test(low(text.slice(prev ? prev.e : a, v.s)))) return { role: 'vat', dist: 0, word: 'vat' };
  let before = low(text.slice(prev ? prev.e : a, v.s)).replace(VAT_WORDS, ' ').replace(/(?:exclu|incl|plus|without)\w*\s+$/, '');
  if (prev) before = before.slice(Math.max(0, ...[...before.matchAll(/\band\b|[,;،]|(?:^|\s)و(?=\s|$|\S)/g)].map((m) => m.index)));
  const after = low(text.slice(v.e, next ? next.s : b)).replace(/^\s*(?:of|من) (?:the |total )?(?:\w+ ){0,2}?(?:price|value|amount|sum|total)/, '');
  const n = nearest(PCT, before, after, 110);
  if (n || !prev) return n;
  return { role: 'stage', dist: 0, word: '' };
}

const REF_TYPES = [
  ['purchase_request', '(?:purchase|procurement|material|internal) (?:request|requisition)|(?:request|requisition)(?: form)?|p\\.?r\\.?|طلب (?:ال)?(?:شراء|اعتماد(?: (?:ال)?شراء)?|موافقه(?: علي (?:ال)?شراء)?)'],
  ['amendment', 'amendment|addendum|(?:ال)?تعديل|(?:ال)?ملحق'],
  ['purchase_order', 'purchase order|p\\.?\\s?o\\.?|l\\.?p\\.?o\\.?|امر (?:ال)?شراء'],
  ['delivery_note', 'delivery note|goods (?:received|delivery) note|grn|d\\.?n\\.?|(?:سند|اذن|مذكره|بيان|محضر) (?:ال)?(?:تسليم|استلام)(?: (?:ال)?بضاعه)?'],
  ['contract', '(?:[a-z]+ )?(?:(?:sub-?)?contract|agreement)|engagement letter|letter of engagement|خطاب (?:ال)?ارتباط|grant|tenancy|lease|insurance policy|(?:وثيقه|بوليصه) (?:ال)?تامين|(?:ال)?عقد(?: ال(?!تالي|حالي)\\p{L}{3,}ي)?|عقد(?:كم|نا)|(?:ال)?اتفاقيه(?: ال(?!تاليه|حاليه)\\p{L}{3,}يه)?|اتفاقيت(?:كم|نا)|عقد توريد(?: اثاث)?'],
  ['credit_note', '(?:credit|debit) (?:note|memo)|اشعار (?:دائن|داين|مدين)'],
  ['invoice', '(?:tax )?invoice|(?:ال)?فاتوره(?: (?:ال)?ضريبيه)?'],
  ['quote', 'quotation|quote|offer|estimate|عرض (?:ال)?(?:سعر|اسعار)|(?:ال)?عرض(?:ه|ها|هم|كم|نا)?(?=\\s+رقم)'],
  ['order', 'order(?: form| confirmation| acknowledge?ment)?|decision|decree|(?:ال)?قرار(?: (?!رقم)\\p{L}+){0,3}(?= رقم)|(?:ال)?قرار|(?:ال)?امر(?: (?:ال)?(?:اداري|عمل|شغل|تكليف|توريد|اسناد|تنفيذ))?'],
  ['policy', 'policy'],
  ['booking', '(?:[a-z]+ )?(?:booking|reservation)|(?:ال)?حجز'],
];
const REF_BEFORE = REF_TYPES.map(([t, r]) => [t, new RegExp(`(?:^|[^\\p{L}])(?:ل|ب|ال)?(?:${r})\\s*(?:\\/\\s*[^:/]{2,20})?(?:(?:ref(?:erence)?|no|nos|nr|number|رقم)\\s*[.:]?|#)?\\s*[:.(#-]*\\s*$`, 'iu')]);
const REF_LABEL = REF_TYPES.map(([t, r]) => [t, new RegExp(`^(?:رقم )?(?:our |your |the )?(?:${r})(?: (?:ref(?:erence)?|no|nr|number|رقم))?$`, 'iu')]);

// "delivery notes 7001 and 7016", "سندات التسليم رقم 12 و15": one word for several papers
const MANY = [['delivery_note', 'delivery notes|goods (?:received|delivery) notes|سندات (?:ال)?(?:تسليم|استلام)'], ['invoice', '(?:tax )?invoices|(?:ال)?فواتير'], ['quote', 'quotations|quotes|offers|عروض (?:ال)?(?:سعر|اسعار)|(?:ال)?عروض'], ['contract', 'contracts|agreements|(?:ال)?عقود'], ['purchase_order', 'purchase orders|pos|اوامر (?:ال)?شراء']]
  .map(([t, r]) => [t, new RegExp(`(?<![\\p{L}])(?:${r})\\s*(?:(?:nos?|numbers|رقم|ارقام)\\s*)?[.:]?\\s*((?:[a-z]{0,5}[-/]?\\d[\\p{L}\\d/-]*)(?:\\s*(?:,|and|&|و|,\\s*and)\\s*(?:no\\.?\\s*|رقم\\s*)?(?:[a-z]{0,5}[-/]?\\d[\\p{L}\\d/-]*))+)(?!\\s*(?:%|days?|aed|usd|sar|ايام|يوم))`, 'giu')]);
function listed(text) {
  const N = normal(text);
  const out = [];
  for (const [type, re] of MANY) for (const m of N.n.matchAll(re)) {
    const from = m.index + m[0].lastIndexOf(m[1]);
    const codes = [...m[1].matchAll(/[a-z]{0,5}[-/]?\d[\p{L}\d/-]*/giu)];
    if (codes.length > 1 && codes.every((c) => /\d{2}/.test(c[0]))) for (const c of codes) { const [s, e] = N.span(from + c.index, from + c.index + c[0].length); out.push({ type, s, e, code: text.slice(s, e) }); }
  }
  return out;
}

// "Say: twelve thousand dirhams", "اثنا عشر ألف درهم": a line that holds an amount in words and nothing else is the sum of the paper in words.
const SAID_ALONE = (g, v) => {
  if (g.table || v.type !== 'money') return false;
  const from = g.text.lastIndexOf('\n', v.s - 1) + 1;
  const to = (g.text + '\n').indexOf('\n', v.e);
  const lead = low(g.text.slice(from, v.s)).replace(/[\s:.,()*–-]+/g, ' ').trim();
  const tail = low(g.text.slice(v.e, to)).replace(/[\s:.,()*–-]+/g, ' ').trim();
  return /^(?:(?:we |i )?say|in letters|(?:the )?(?:sum|amount|total)(?: of| is)?|(?:aed|usd|sar|eur|uae)(?: dirhams?)?|(?:ال)?مبلغ(?: وقدره)?|وقدره|اي|نقول)?$/.test(lead) && /^(?:only|فقط|فقط لا غير|لا غير)?$/.test(tail);
};
// "Annex No. 1 to the contract", وملحق العقد رقم 1: the number belongs to the annex.
const ANNEX_OF = /(?:^|[^\p{L}])(?:و)?(?:annex(?:es)?|appendix|schedule|attachment|(?:ال)?ملحق\S*|(?:ال)?مرفق\S*)\s+(?:(?:to|of) )?(?:the |this )?(?:ال)?(?:contract|agreement|order|عقد|اتفاقيه|امر)?\s*(?:(?:no|number|رقم)\s*[.:]?)?\s*$/iu;

const DATE_ROLES = [
  ['delivery', /deliver\w*|(?:needed|required|wanted) (?:by|before|on|not later than)|مطلوب (?:قبل|في|بحلول)|hand(?:ed)? ?over|\bsuppl(?:y|ies) (?:by|before)|install\w* (?:by|before|on)|completion|complete[sd]?\b|تسليم|يسلم|تسلم|يورد|توريد/g],
  ['due', /\bdue\b(?: date| on| by)?|pay(?:ment|able|s)?\b(?:[^.]{0,30}?(?:by|before|on|until))?|استحقاق|يستحق|تستحق|الدفع|يدفع|(?:ال)?سداد|(?:ي|ت)سدد/g],
  ['valid', /valid\w*|offer (?:expires|ends)|صالح\S*|صلاحيه|يسري هذا العرض|ساري\S*/g],
  ['end', /\bends?\b|\bending\b|expir\w+|\buntil\b|\btill\b|terminat\w+|through|\bup to\b|closes?|ينتهي|تنتهي|حتي|لغايه|الانتهاء|انتهاء|نهايه/g],
  ['start', /commenc\w+|\bstarts?\b|\bstarting\b|\bbegins?\b|\bbeginning\b|effective|in force|with effect|\bfrom\b|as of|ابتداء|اعتبارا|يبدا|تبدا|نبدا|(?:ي|ت|ن)باشر|البدء|البدايه|بدايه|يسري|تسري/g],
  ['issue', /invoice date|date of (?:the )?(?:invoice|issue|contract|agreement|order)|\bdated?\b|issued?|signed|made on|entered into|تاريخ|بتاريخ|المورخ\S?|حرر|صدر|(?<![مت])وقع|ابرم/g],
];

const PEOPLE_LIMIT = /(?:at least|minimum(?: of)?|not? (?:less|fewer) than|up to|maximum(?: of)?|more than|fewer than|less than|at most|not exceed\w*|per|each|every|group of|groups of|for|(?:لا|الا) (?:ي|ت)قل(?: \p{L}+){0,2} عن|(?:لا|الا) (?:ي|ت)زيد(?: \p{L}+){0,2} عن|كحد ادني|كحد اقصي|اكثر من|اقل من|لكل|كل)\s*(?:of\s+)?$/u;

const PEOPLE_ROW = /^\s*(?:\(?\d{1,3}\)?[.)\-:\t]?\s*)?([^\d,;:(\t|]{5,60}?)\s*(?:[,;(\t|–-]\s*(.*))?$/u;

const NEXT_VAT = /^[^.;؛\n]{0,160}[.;؛]\s+((?:it|this (?:sum|amount|price|total|fee)?|the (?:sum|amount|price|total|fee)|vat|the vat|value added tax|(?:هذا |هذه )?(?:ال)?(?:مبلغ|سعر|قيمه|ثمن|اجر)|(?:و?(?:هو|هي) )?(?:شامل|يشمل|تشمل|لا يشمل|لا تشمل|غير شامل|ويشمل|وتشمل|ولا يشمل|ولا تشمل|تضاف|يضاف|الضريبه|ضريبه))[^.;؛\n]{0,70}(?:vat|tax|ضريبه)[^.;؛\n]{0,60}|vat [^.;؛\n]{0,60})/;

// ---------- Blanks ----------

const BLANK = [
  /(?:\.{3,}|…+|_{2,})(?:\s?[/-]\s?(?:\.{3,}|…+|_{2,}|\d{2,4}(?!\d)))+/g, // "..../..../2027" is one empty date
  /_{3,}(?:[ /.]*_{2,})*/g, /(?<=\p{L}:?[ \u00a0]|\d[ \u00a0])__(?=[ \u00a0]\p{L}|[ \u00a0]?[.,;]|$)/gu, /\.{6,}|…{2,}/g,
  /\[(?:\s*|[●•.…*]+|(?:insert|enter|add|date|name|amount|number|tbd|tbc|to be|please|xx|اسم|تاريخ|مبلغ|رقم|ادخل|يحدد)[^\]\n]{0,50})\]/giu,
  // "[cost centre]", "[delivery address]": words in square brackets are a place to fill in, except the notes of a copy or a translation.
  /\[(?!\s*(?:signed|sic|stamp\w*|seal\w*|copy|original|end|blank|translat\w+|notes?|confidential|draft|page|logo|signature|initials?|annex|appendix|clause|schedule|table|figure|see|ref|picture|image|illegible|omitted|continued|emphasis|توقيع|ختم|صوره|ترجمه|شعار|موقع)(?![\p{L}]))\s*\p{L}[\p{L}'’&/ -]{2,40}\]/giu,
  /<(?:insert|enter|date|name|amount|number|tbd)[^>\n]{0,40}>/gi, /(?<![A-Za-z])(?:TBD|TBC|T\.B\.D\.?)(?![A-Za-z])/g, /\bto be (?:confirmed|determined|agreed|advised|completed|filled in)\b/gi,
  /(?<![\p{L}\p{N}])[xX]{2,}(?:[-/.][xX]{2,}){0,3}(?![\p{L}\p{N}])/gu, /\b(?:dd|mm)[/.-](?:mm|dd)[/.-]yy(?:yy)?\b/gi, /يحدد لاحقا|سيتم تحديده|●{1,}/g,
];
const FOR_PARTY = /^[\s\d.)]*(?:for |on behalf of |عن )?(?:the )?(?:buyer|purchaser|seller|supplier|vendor|client|customer|(?:sub-?)?contractor|(?:service )?provider|consultant|lessor|lessee|landlord|tenant|owner|hirer|renter|lender|borrower|licen[cs]or|licen[cs]ee|guarantor|agent|principal|partner|engineer|(?:general |project |finance |purchasing |procurement )?manager|(?:managing |finance )?director|dean|rector|head(?: of [a-z ]{2,30})?|employer|employee|company|university|school|(?:first|second) party|party [ab12]|name|title|position|job title|place|(?:ال)?(?:مشتري|بايع|مورد|عميل|مقاول|مالك|موجر|مستاجر|مستشار|مدير|عميد|ريس القسم|صاحب العمل|مقدم الخدمه|كفيل|وكيل|اسم|صفه|وظيفه|مكان|جامعه)|الطرف (?:ال)?(?:اول|ثاني))\s*[:.]?\s*$/i;
const BLANK_AFTER = /^\s*(?:%|per ?cent|(?:working |calendar )?(?:days?|weeks?|months?|years?)\b|aed\b|usd\b|eur\b|dhs?\b|dirhams?|january|february|march|april|may\b|june|july|august|september|october|november|december|20\d\d|[/.-]\s*(?:\d|x)|درهم|يوم|ايام|شهر|اشهر|سنه|سنوات|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|جانفي|شباط|فيفري|اذار|نيسان|افريل|ايار|ماي|يونيه|حزيران|جوان|يوليه|تموز|جويليه|اوت|ايلول)/i;
const SIGN_LINE = /\bsign(?:ature|ed|atory)?\b|stamp|\bseal\b|witness|initials?|on behalf|(?:received|delivered|approved|prepared|checked|accepted|authori[sz]ed|issued) by|توقيع|ختم|الشاهد|المستلم|استلمه|اعتمده|عن (?:ال)?(?:مشتري|مورد|طرف)/i;
export const VALUE_WORD = /price|amount|total|deliver|quantity|\bfee\b|percent|penalt|\bdue\b|start|\bend\b|period|السعر|المبلغ|الكميه|التسليم|القيمه|المده/i;

// The last clause, table of goods or long paragraph: what stands after it is the place for signatures.
function lastText(doc) {
  let last = -1;
  doc.passages.forEach((g, i) => {
    if (g.part !== 'body') return;
    const s = g.table && doc.sections.find((x) => x.table === g.table && x.kind !== 'other');
    const text = g.text.replace(/[_.…]{3,}/g, '');
    if (s || text.length > 150 || g.num || /^\s*[\d٠-٩]{1,2}(?:[.-][\d٠-٩]+)*[.)]?\s+\p{L}/u.test(text)) last = i;
  });
  return last < 0 ? Math.floor(doc.passages.length * 0.6) : last;
}

function blanksIn(doc, parties = []) {
  const out = [];
  // "Owner: ______   Contractor: ______" in one line is a place for two signatures, also in the middle of the document.
  const names = new Set(parties.map((p) => fold(p.name)));
  const labelled = (t) => FOR_PARTY.test(t) || names.has(fold(t.replace(/\s*:\s*$/, '')));
  const signRow = (text) => { const l = text.split(/[_.…]{3,}/); const lab = l.slice(0, -1).map((x) => low(x)); return lab.length > 1 && !fold(l[l.length - 1]) && lab.every((x) => x.trim() && !VALUE_WORD.test(x) && x.trim().split(/\s+/).length <= 4) && (lab.every(labelled) || (lab.length === 2 && lab.some(labelled))); };
  const order = new Map(doc.passages.map((g, i) => [g.id, i]));
  const tail = lastText(doc);
  for (const g of doc.passages) {
    for (const re of BLANK) {
      for (const m of g.text.matchAll(re)) {
        const s = m.index;
        const e = s + m[0].length;
        if (/^[xX]+$/.test(m[0]) && m[0].length === 2) {
          const [pre, post] = [g.text.slice(Math.max(0, s - 40), s), low(g.text.slice(e, e + 20))];
          if (/(?:article|chapter|part|size|section|annex|no\.?)\s*$/i.test(pre) || !(/[:/]\s*$|(?:aed|usd|eur|kzt|sar|dated?|of|درهم)\s*$/i.test(pre) || BLANK_AFTER.test(post))) continue;
        }
        if (out.some((x) => x.at === g.id && s < x.e && e > x.s)) continue;
        const [a] = sentenceAt(g.text, s, e);
        const line = low(g.text.slice(a, s));
        const drawn = /^_|^\.|^…/.test(m[0]);
        if (drawn && /^\s*\d{1,3}\s*$/.test(g.text.slice(e).split('\n')[0]) && /^\./.test(m[0])) continue; // a table of contents
        // A line for a signature is meant to stay empty until the signature.
        const own = drawn && low(g.text.slice(g.text.lastIndexOf('\n', s - 1) + 1, s).split(/[_.…]{3,}|\t/).pop());
        // "The work is checked by Mr ____ on Monday" is a sentence with a hole, not a place for a signature.
        const rest = g.text.slice(e).split('\n')[0];
        const hole = drawn && (rest.match(/\p{L}/gu) ?? []).length >= 3 && !/[_.…]{3,}/.test(rest) && /\b(?:is|are|was|were|shall|will|must|may|can)\b|(?:^|[^\p{L}])(?:mr|ms|mrs|dr|السيده?)\.?\s*\/?\s*$/u.test(line);
        // "within ____ days", or a long sentence that goes on after the line
        const words = (t) => (t.match(/\p{L}{2,}/gu) ?? []).length;
        const goes = drawn && !/[_.…]{3,}/.test(rest) && ((words(line) >= 2 && BLANK_AFTER.test(low(rest))) || (words(line) >= 4 && words(rest) >= 3 && !SIGN_LINE.test(low(`${line} ${rest}`))));
        const sign = drawn && !hole && !goes && (signRow(g.text.slice(g.text.lastIndexOf('\n', s - 1) + 1).split('\n')[0]) || SIGN_LINE.test(line.slice(-60)) || signBlock(doc, g, s) || (own.trim() && FOR_PARTY.test(own) && !VALUE_WORD.test(own)) || (order.get(g.id) > tail && !VALUE_WORD.test(line.slice(-40))));
        out.push({ at: g.id, s, e, text: m[0], sign });
      }
    }
  }
  return out;
}
function signBlock(doc, g, s) {
  const i = doc.passages.indexOf(g);
  if (VALUE_WORD.test(low(g.text.slice(Math.max(0, s - 40), s)))) return false;
  const near = [g.text.slice(Math.max(0, s - 120), s + 160), doc.passages[i - 1]?.text ?? '', doc.passages[i + 1]?.text ?? ''].join('\n');
  return SIGN_LINE.test(low(near));
}

// ---------- The whole document ----------

export function takeFacts(doc) {
  const facts = [];
  const add = (f) => { f.id = `f${facts.length + 1}`; facts.push(f); return f; };
  const sections = [];
  const tableOf = {};
  const labels = new Map();
  const pairs = [];
  for (const t of doc.tables) {
    const a = analyseTable(doc, t);
    sections.push(...a.sections);
    const skip = new Set();
    a.sections.forEach((s) => {
      if (s.kind === 'other') return;
      const last = Math.max(s.head, ...s.lines.map((l) => l.r), ...s.sums.map((l) => l.r));
      for (let r = s.head; r <= last; r++) skip.add(r);
    });
    tableOf[t.id] = { skip, bilingual: bilingualColumns(doc, t) };
    if (!tableOf[t.id].bilingual) for (const p of labelPairs(doc, t, skip)) { labels.set(p.at, p.label); pairs.push(p); }
  }
  markWhole(sections);
  const D = { ...doc, sections };
  const type = documentType(D);
  if (type.type === 'delivery_note') markSummaries(doc, sections);
  const bodyText = low(doc.passages.map((g) => g.text).join('\n'));

  // VAT and currency said for the whole document
  let vatBasis = null;
  for (const g of doc.passages) {
    for (const line of g.text.split(/\n|(?<=\.)\s+/)) {
      const t = low(line);
      if (/price|amount|fee|rates?\b|cost|vat of|سعر|اسعار|القيمه|المبالغ|الثمن|تضاف/.test(t) && !/\d{3}/.test(t.replace(/\b(?:no|clause)\b.*/, ''))) { const v = vatIn(line); if (v) { vatBasis = v; break; } }
    }
    if (vatBasis) break;
  }
  const curCount = {};
  const refs = [];
  const parties = [];
  const people = [];
  const approvers = [];
  const unread = []; // numbers that the agent cannot read

  // "Reseller: X LLC", "Y Est (the Clinic)": the words of this paper for its two sides
  const sides = ['contract', 'order', 'purchase_order', 'amendment'].includes(type.type) ? sideWords(doc.passages.filter((g) => g.part === 'body' && g.text.trim()).slice(0, 24).flatMap((g) => g.text.split('\n').concat(labels.get(g.id) && g.text.length < 120 ? [`${labels.get(g.id)}: ${g.text}`] : []))) : null;

  for (const g of doc.passages) {
    const tab = g.table ? tableOf[g.table] : null;
    const tr = g.table ? doc.tables.find((t) => t.id === g.table) : null;
    const rowIndex = tr ? (tr.rowNo ? tr.rowNo.indexOf(g.r) : g.r - 1) : -1;
    const inGrid = tab && tab.skip.has(rowIndex);
    const label = labels.get(g.id) ?? '';
    const many = listed(g.text);
    // "Delivery note No." at the head of a column of a goods table
    const colHead = inGrid ? (() => { const sec = sections.filter((s) => s.table === g.table && s.head < rowIndex).pop(); const id = sec && tr.rows[sec.head]?.[(g.c ?? 0) - 1]; const h = id && passageOf(doc, id); return h && h.c === g.c && h.text.length < 40 ? fold(h.text.split(/\s*\/\s*/)[0]) : ''; })() : '';
    const refLabel = (t) => { const l = t ?? (label ? fold(label.split(/\s*\/\s*/)[0]).replace(/\s*\.$/, '') : colHead); return l ? REF_LABEL.find(([, re]) => re.test(l))?.[0] ?? null : null; };
    for (const p of partiesIn(g.text, inGrid ? '' : label, sides?.size ? sides : null)) if (g.part !== 'footer') parties.push({ ...p, at: g.id, lang: g.lang, labelled: true });
    for (const p of peopleIn(g.text)) people.push({ ...p, at: g.id });
    if (label && /^(?:name|full name|signed by|represented by|contact|الاسم)/i.test(low(label)) && looksLikeName(g.text.trim())) people.push({ name: g.text.trim(), s: 0, e: g.text.length, at: g.id });

    let values;
    if (g.date) {
      const v = findValues(g.text).find((x) => x.type === 'date');
      // A date cell of Excel is a real date, whatever way it is shown.
      values = [{ type: 'date', iso: g.date, s: v?.s ?? 0, e: v?.e ?? g.text.length, form: 'figures', cell: true }];
    } else values = findValues(g.text, { cell: !!g.table && g.text.length < 40 && !/^\s*[\d٠-٩]{1,2}(?:\.[\d٠-٩]{1,2})+\.?\s+\p{L}+\s+\p{L}{2}/u.test(g.text) });
    // "PO number | 4500-1187", "رقم الأمر | 2027/214": the whole cell is the number of the document.
    if (g.table && !g.date && /^\p{L}{0,6}[-/ ]?\d[\d\p{L}]*(?:[-/.]\d*\p{L}*)+$/u.test(g.text.trim()) && g.text.trim().length <= 24 && !values.some((v) => v.type === 'date') && refLabel()) { const s = g.text.indexOf(g.text.trim()); values = [{ type: 'code', s, e: s + g.text.trim().length, code: g.text.trim(), form: 'figures' }]; }
    for (const v of values) if (v.currency) curCount[v.currency] = (curCount[v.currency] || 0) + 1;

    values.forEach((v, i) => {
      if (v.type === 'toolong') { unread.push({ at: g.id, s: v.s, e: v.e }); return; }
      if (['link', 'phone', 'id', 'time', 'label', 'clause', 'ordinal', 'minor'].includes(v.type)) return;
      const [a, b] = sentenceAt(g.text, v.s, v.e);
      const prev = values.slice(0, i).reverse().find((x) => x.type === 'money' && x.e <= v.s);
      const next = values.slice(i + 1).find((x) => x.type === 'money');
      const own = (label ? low(label) + ' : ' : '') + low(g.text.slice(a, v.s));
      const before = own.replace(/\(?\b(?:excl\.?|excluding|without|before|net of|incl\.?|including)\s+(?:the )?(?:vat|tax(?:es)?)\b\.?\)?|(?:بدون|قبل|شامل\S*|غير شامل\S*) (?:ال)?ضريبه(?: القيمه المضافه)?/g, ' ').replace(VAT_WORDS, ' ');
      const after = low(g.text.slice(v.e, b)).replace(/^\s*\/\s*[-=]+/, ''); // "Dhs 140/- for each hour"
      const f = { type: v.type, file: doc.file, at: g.id, s: v.s, e: v.e, lang: g.lang, form: v.form, value: v.value ?? null, role: null, strong: false, inGrid: !!inGrid, part: g.part };
      if (v.fig) { f.fig = v.fig; f.twin = v.twin; f.oneCurrency = v.oneCurrency; }
      if (v.alts) f.alts = v.alts;
      if (v.core) f.core = v.core;
      if (v.odd) f.odd = v.odd;
      // "Amount in words: ..."
      if (v.form === 'words' && (/in words|كتابه|بالحروف/.test(own) || /^[\s,.]*(?:only\b|فقط)/.test(low(g.text.slice(v.e, v.e + 20))) || /فقط\s*$/.test(own) || SAID_ALONE(g, v))) f.inWords = true;

      const inList = many.find((x) => v.s < x.e && v.e > x.s);
      if (inList) { if (!refs.some((r) => r.at === g.id && r.s === inList.s)) refs.push({ type: inList.type, code: inList.code, at: g.id, s: inList.s, e: inList.e, order: refs.length, strong: true }); return; }
      if (v.type === 'oddwords') { if (f.inWords || /(?:in words|كتابه|بالحروف)/.test(low(label))) { f.inWords = true; add(f); } return; }
      // "Delivery note No. | 118": a cell that holds one plain number, next to the name of a document
      const plain = v.type === 'number' && v.form === 'figures' && !v.grouped && Number.isInteger(v.value) && v.value > 0 && !v.noun && !v.like;
      // "TAX INVOICE 558" as a line of its own near the top
      const ls = plain ? g.text.lastIndexOf('\n', v.s) + 1 : 0;
      const le = plain ? (g.text + '\n').indexOf('\n', v.e) : 0;
      const titled = plain && !g.table && g.part === 'body' && doc.passages.indexOf(g) < 5 && /^\s*(?:$|[,(]|[-–|]\s*\d{1,2}[ ./]|of\b|dated\b|from\b|بتاريخ)/i.test(g.text.slice(v.e, le)) ? refLabel(fold(g.text.slice(ls, v.s))) : null;
      const plainRef = titled ? titled : !plain ? null : g.text.trim() === g.text.slice(v.s, v.e).trim() ? refLabel()
        // "Delivery note: 118" in a line of text
        : /(?:[:#]|(?:no|nos|nr|number|رقم)\.?)\s*$/i.test(normal(g.text.slice(Math.max(0, v.s - 14), v.s)).n) && /^\s*(?:$|[.,;)\n،؛]|dated\b|of\b|بتاريخ)/i.test(normal(g.text.slice(v.e, v.e + 12)).n) ? REF_BEFORE.find(([, re]) => re.test(normal(g.text.slice(Math.max(a, v.s - 70), v.s)).n))?.[0] ?? null
        // "we accept your offer 88.", "order 5521, delivery note 3"
        : /^\s*(?:$|[.,;)\n،؛]|dated\b|of\s+\d|and\b|بتاريخ|المورخ)/i.test(normal(g.text.slice(v.e, v.e + 12)).n) ? (v.value > 9 && /(?:^|[^\p{L}])(?:your|the|our|to|on|under|this) (?:offer|quotation|quote)\s*$|(?:^|[^\p{L}])(?:ال)?عرض(?:كم)?\s*$/iu.test(normal(g.text.slice(Math.max(a, v.s - 40), v.s)).n) ? 'quote' : /(?:^|[^\p{L}])(?:delivery note|goods received note|waybill|(?:سند|اذن|مذكره) (?:ال)?(?:تسليم|استلام))\s*$/iu.test(low(normal(g.text.slice(Math.max(a, v.s - 40), v.s)).n)) ? 'delivery_note' : null) : null;
      if (v.type === 'code' || v.type === 'year' || plainRef) {
        if (v.type === 'year') return;
        const near = g.text.slice(Math.max(a, v.s - 70), v.s);
        const nb = normal(near).n;
        // "Annex 2 to the contract": 2 is the number of the annex. "Attachment to Order 31/HR": this is the order.
        if (ANNEX_OF.test(nb) && /^\D*\d{1,2}\D*$/.test(v.code ?? '') && !(/\d[/-]\p{L}{2,}|\p{L}{2,}[/-]\d/u.test(v.code ?? '') && /\s(?:to|of|ل\S*)\s+(?:the |this )?(?:contract|agreement|order)\s*(?:(?:no|number)\s*[.:]?)?\s*$|(?:لل|بال)(?:عقد|قرار|امر|اتفاقيه)\s*(?:رقم)?\s*$/iu.test(nb))) return;
        let t = plainRef;
        if (!t) for (const [k, re] of REF_BEFORE) if (re.test(nb)) { t = k; break; }
        if (!t) t = refLabel();
        // "طلب رقم 88" in an order: the request that it comes from. "أمر" is the word for an order there.
        if (!t && type.type === 'purchase_order' && /(?:^|[^\p{L}])(?:ال)?طلب\s*رقم\s*[:#]?\s*$/u.test(low(nb))) t = 'purchase_request';
        // "AC-551, 12 October 2027" as a line of its own under the title
        const ln = g.text.lastIndexOf('\n', v.s - 1) + 1;
        const lone = v.type === 'code' && !g.table && g.part === 'body' && doc.passages.filter((x) => x.part === 'body' && x.text.trim()).slice(0, 5).includes(g) && !g.text.slice(ln, v.s).trim() && (() => { const rest = (g.text + '\n').slice(v.e, (g.text + '\n').indexOf('\n', v.e)); const d = values.find((x) => x.type === 'date' && x.s >= v.e); return /\d/.test(v.code ?? '') && (!rest.trim() || (d && /^[\s,،/|–-]*(?:of|dated|date|from|بتاريخ)?\s*[:.]?\s*$/i.test(g.text.slice(v.e, d.s)) && !(g.text + '\n').slice(d.e, (g.text + '\n').indexOf('\n', d.e)).trim())); })();
        const generic = !t && (lone || /(?:^|[\s(])(?:ref(?:erence)?|no|nr|number|رقم|الرقم|المرجع)\s*[.:#]*\s*$/i.test(nb) || (label && /^(?:ref(?:erence)?|no|number|document no|رقم|المرجع)\b/i.test(low(label))));
        if (t || generic) refs.push({ type: t, code: v.code ?? g.text.slice(v.s, v.e), at: g.id, s: v.s, e: v.e, order: refs.length, strong: !!t });
        return;
      }

      // "5% VAT: 682.50": two decimals after a word for money
      const cents = v.type === 'number' && !v.grouped && !v.noun && !g.table && /^\d+\.\d\d$/.test(g.text.slice(v.s, v.e)) && /(?:\bvat|\btax|\btotal|\bsum|\bamount|\bprice|\bdue|\bnet|ضريبه|مجموع|اجمالي|مبلغ|صافي)[^.\n\d]{0,24}[:=]\s*$/.test(low(g.text.slice(a, v.s))) || (v.type === 'number' && !g.table && /^\d+\.\d\d$/.test(g.text.slice(v.s, v.e)) && /^\s*(?:each\b|apiece\b|a piece\b|per (?:piece|pc|unit|item|set|box|pack|bag|roll|carton)\b|لل(?:وحده|قطعه|حبه|كرتون|علبه|طقم)|لكل (?:وحده|قطعه|حبه|كرتون|علبه|طقم))/.test(low(g.text.slice(v.e, v.e + 20))));
      // "from 3,500 km to 4,000 km per van": a number with its unit is not money.
      if (v.type === 'number' && v.grouped && (!g.table || !inGrid) && MEASURED.test(low(g.text.slice(v.core?.[1] ?? v.e, (v.core?.[1] ?? v.e) + 24)))) { f.type = 'number'; add(f); return; }
      if (v.type === 'money' || cents || (v.type === 'number' && v.grouped && !v.noun)) {
        f.type = 'money';
        f.currency = v.currency ?? null;
        f.bare = v.type === 'number';
        f.scale = 1;
        const sc = scaleIn(label);
        if (sc > 1 && !v.scaled) { f.value *= sc; f.scale = sc; }
        const from = prev && prev.e > a ? low(g.text.slice(prev.e, v.s)) : own;
        const to = next && next.s < b ? low(g.text.slice(v.e, next.s)) : after;
        const right = prev && prev.e > a ? /^[\s,)("']*((?:with|incl\S*|without|excl\S*|before|net of|plus|غير شامل\S*|شامل\S*|بدون|قبل|مع)[^.;\d]{0,26}?(?:vat|tax|ضريبه))/.exec(to)?.[1] : null;
        f.vat = vatIn(label) ?? (right ? vatIn(right) : null) ?? vatIn(from) ?? (/^[\s,)("']*(?:\([^)]*\))?[\s,)]*(?:and\s+)?(?:exclu|excl|incl|without|before|plus|\+|vat\b|not incl|net of|with\b|غير شامل|شامل|لا تشمل|لا يشمل|تشمل|بدون|دون|قبل|مضاف)/.test(to) ? vatIn(to.slice(0, 60)) : null);
        // "60% of USD 18,400: USD 11,040": the first amount is the whole, the second is the part.
        const wholeOf = /(\d+(?:\.\d+)?)\s?%\s*(?:of|from|من)\s*(?:the (?:price|total|contract price|amount)(?: of)?\s*)?(?:[a-z]{3}\s*)?$/.test(before) && next && next.s < b && /^\s*\)?\s*(?:[:=,–-]|which is|that is|i\.e\.|is|اي|هو)\s*(?:[a-z]{3}\s*)?$/.test(to);
        // "40% of the contract price, AED 154,400" is a part, not the contract price.
        const part = /(\d+(?:\.\d+)?)\s?%[^%]{0,70}?\b(?:of|from)\b[^%]{0,70}$|(\d+(?:\.\d+)?)\s?%[^%]{0,40}?(?:من|قيمه|لقيمه)[^%]{0,70}$/.exec(before);
        const pctBefore = values.slice(0, i).reverse().find((x) => x.type === 'percent' && x.e <= v.s && x.s >= a);
        const afterPart = /^[\s,)(-]*(?:\(?\s*)?(?:which is|equal to|equivalent to|i\.e\.|being|representing|اي|ما يعادل|وهو ما يمثل|تمثل)?[\s(]*(\d+(?:\.\d+)?)\s?%\s*(?:of|من)/.exec(after);
        // "30% advance on contract value of AED 87,150": the whole price, told in the line of its part
        const told = pctBefore && /(?:contract|agreement|order|total|full|whole)\s+(?:value|price|amount|sum)\s+of\s*(?:[a-z]{3}\s*)?$/.test(before);
        // "a discount of 2.5%, so the price is now 140,400": the new price, not a part of a price
        const ownWord = pctBefore && OWN_WORD.test(low(g.text.slice(pctBefore.e, v.s)));
        const cut = pctBefore && /discount|rebate|reduc|\boff\b|\bless\b|lower|خصم|تخفيض|حسم/.test(low(g.text.slice(Math.max(a, pctBefore.s - 30), pctBefore.e + 14))) && /\b(?:so|now|becom\w*|new|final|brings?|makes?|down to|to pay|result\w*)\b|اصبح|يصبح|تصبح|ليصير|صار|الجديد|النهاي|ليكون|فيكون|بعد الخصم/.test(low(g.text.slice(pctBefore.e, v.s)));
        const each = PER.test(after) && !YEARLY.test(after);
        // "30%, that is 26,460, and the rest 61,740": the second amount belongs to what is left of the 100%.
        const lead = prev && prev.e > a ? low(g.text.slice(prev.e, v.s)) : '';
        const shared = pctBefore && prev && pctBefore.e <= prev.s && REST_WORD.test(lead) ? round100(100 - [...new Set(values.slice(0, i).filter((x) => x.type === 'percent' && x.s >= a).map((x) => x.value))].reduce((x, y) => x + y, 0)) : null;
        // "half of the total, AED 24,255"
        const half = !pctBefore ? HALF.find(([re]) => re.test(before))?.[1] : null;
        // "USD 8,700 (30%) after the signature and USD 20,300 (70%) before the shipment": the percent in the brackets belongs to the sum before it
        const behind = values.find((x) => x.type === 'percent' && x.s >= v.e && /^\s*[([]\s*$/.test(g.text.slice(v.e, x.s)) && /^\s*(?:of [^)]{3,30}|من [^)]{3,30})?[)\]](?!\s*(?:vat|tax|discount|ضريبه|خصم))/.test(low(g.text.slice(x.e, x.e + 50))));
        const role9 = behind && !each ? percentRole(g.text, a, b, behind, values)?.role : undefined;
        if (behind && !each && !['vat', 'discount', 'penalty', 'retention', 'guarantee'].includes(role9) && !/vat|tax|discount|penalt|ضريبه|خصم|غرام/.test(low(g.text.slice(Math.max(a, v.s - 40), v.s)))) { f.role = 'part'; f.pct = behind.value; f.pctAt = [behind.s, behind.e]; f.partOf = role9 ?? 'stage'; f.strong = true; } else if (half) { f.role = 'part'; f.pct = half; f.pctAt = null; f.partOf = 'stage'; f.strong = true; } else if (shared > 0 && shared < 100 && !each) { f.role = 'part'; f.pct = shared; f.pctAt = null; f.partOf = 'stage'; f.strong = true; f.rest = true; } else if (cut) { f.role = each ? 'unit_price' : 'total'; f.strong = true; f.word = 'new'; f.cut = pctBefore.value; } else if (told) { f.role = type.type === 'invoice' ? null : 'contract_total'; f.strong = type.type !== 'invoice'; f.told = true; } else if (wholeOf) { f.role = 'total'; f.strong = true; f.word = 'of'; } else if ((part && pctBefore && !ownWord) || afterPart || (pctBefore && !ownWord && !(prev && prev.s > pctBefore.e && !/%\s*(?:of|from|من)\s*(?:[a-z ]{0,24})?$/.test(low(g.text.slice(a, prev.s)))) && v.s - pctBefore.e < 60 && !/vat|tax|ضريبه/.test(before.slice(-90)) && !/total|contract (?:price|value)|اجمالي/.test(low(g.text.slice(pctBefore.e, v.s)).replace(/(?:of|من) .*$/, '')))) {
          const pv = pctBefore && !afterPart ? pctBefore : values.slice(i + 1).find((x) => x.type === 'percent');
          const ctx = pv ? percentRole(g.text, a, b, pv, values) : nearest(PCT, low(g.text.slice(a, v.s)).replace(VAT_WORDS, ' '), low(g.text.slice(v.e, b)), 120);
          // "With VAT of 5% the monthly amount is AED 18,900": the sum with VAT, not the VAT
          if (ctx?.role === 'vat' && !afterPart && GROSS_AFTER.test(low(g.text.slice(pv.e, v.s)))) { f.role = 'grand'; f.vat = 'incl'; } else {
            f.role = ctx?.role === 'vat' ? 'vat' : 'part';
            f.partOf = ctx?.role ?? 'stage';
            f.pct = pv?.value ?? null;
            f.pctAt = pv ? [pv.s, pv.e] : null;
          }
          f.strong = true;
        } else {
          // "AED 10,000 on signature and AED 10,000 on delivery": the second amount has its own words after it.
          const tail = prev && prev.e > a && prev.type === 'money' ? from.slice(Math.max(0, ...[...from.matchAll(/\band\b|[,;،]|(?:^|\s)و(?=\s|$|\S)/g)].map((m) => m.index))) : null;
          const next2 = tail !== null && !nearest(MONEY, tail, '') ? nearest(MONEY.filter(([k]) => ['prepayment', 'stage', 'retention'].includes(k)), '', to, 45) : null;
          const n = next2 ?? nearest(MONEY, before, after.replace(VAT_WORDS, ' '));
          // "Sum: AED 32,570.00", "Estimated amount | 9,400": the amount of the whole offer or request
          const whole = /^[\s\d.)(-]*(?:the\s+)?(?:(?:total|full|offer(?:ed)?|quoted|estimated|requested|approved|expected|proposed|purchase|order|deal|request|procurement|agreed|our)\s+)*(?:sum|amount|price|cost|value|offer|budget|fees?|remuneration|consideration)(?:\s+(?:requested|estimated|approved|of (?:the |this )?(?:offer|purchase|request|goods|order|deal)))?(?:\s+(?:is|of|for)\b[^\d.:]{0,60})?\s*[:=-]?\s*$|^[\s\d.)(-]*(?:ال)?(?:مبلغ|قيمه|سعر|تكلفه|ثمن|اتعاب)(?:\s+(?:ال)?(?:مطلوب\S?|تقديري\S?|مقدر\S?|اجمالي\S?|عرض|طلب|شراء|امر|صفقه))*\s*[:=-]?\s*$/.test(before);
          if (whole && !PER.test(after) && !/(?:price|cost|fee|rate|charge)s? (?:for|of|per) (?:one|each|1)(?: (?:unit|piece|item))?\s*[:=]?\s*$|(?:سعر|ثمن|تكلفه) (?:ال)?واحد(?:ه)?\s*[:=]?\s*$/.test(before) && !['vat', 'prepayment', 'retention', 'penalty', 'guarantee', 'discount', 'stage'].includes(n && !n.after ? n.role : null)) { f.role = n && !n.after && ['contract_total', 'subtotal', 'grand', 'new_total'].includes(n.role) ? n.role : 'total'; f.word = 'amount'; f.strong = true; } else if (n) {
            f.role = n.role;
            f.word = n.word.trim();
            f.strong = !n.after || n.dist < 30;
            if (n.role === 'contract_total' && /(?:up to|not exceed\w*|limit\w*|below|above|لا يتجاوز|سقف)[^.]{0,30}$/.test(before.slice(0, n.end))) { f.role = 'limit'; }
            if (['total', 'contract_total', 'subtotal', 'grand'].includes(n.role) && PER.test(after) && !YEARLY.test(after)) f.role = 'unit_price';
            // "AED 45 per picture, for not more than 60 pictures": the limit is about the pictures
            if (n.role === 'limit' && n.after && PER.test(after)) f.role = 'unit_price';
            if (n.role === 'total' && /\bprice\b|السعر/.test(n.word) && PER.test(after)) f.role = YEARLY.test(after) ? 'total' : 'unit_price';
          } else if (PER.test(after)) { f.role = 'unit_price'; f.strong = true; }
          // "7,600 درهم شهرياً، أي 91,200 درهم في السنة"
          if (f.role === 'unit_price' && YEARLY.test(after) && /شهر\S*\s*[،,]?\s*(?:اي|يعني|(?:ب)?ما يعادل)\s*$/.test(before)) { f.role = 'total'; f.word = 'amount'; f.strong = true; }
          // A price for each month is not the price of the contract.
          const month = YEARLY.test(after) || /^\s*\)?\s*(?:per|an?|each|every|\/) quarter\b/.test(after) ? false : /^\s*\)?\s*(?:per month\b|(?:for )?(?:a|each|every|one) month\b|\/\s*month|monthly|شهريا|(?:لكل|عن كل|كل|في) (?:ال)?شهر)/.test(after) || /\bmonthly\b[^.\d]{0,40}$|\b(?:per|each|every|one) month\b[^.\d]{0,40}$|شهري\S*[^.\d]{0,40}$/.test(before) || /monthly|per month|شهري/.test(low(label));
          // "SAR 9,000 each quarter", "AED 600 a week": also a price that comes again
          const again = month ? 'month' : [['quarter', /^\s*\)?\s*(?:per|(?:for )?(?:a|each|every|one)|\/) quarter\b|^\s*\)?\s*quarterly\b|^\s*\)?\s*(?:لكل|عن كل|كل) ربع (?:سنه|سنوي)/, /\bquarterly\b[^.\d]{0,40}$|\b(?:per|each|every|one) quarter\b[^.\d]{0,40}$|ربع سنوي\S*[^.\d]{0,40}$/], ['week', /^\s*\)?\s*(?:per|(?:for )?(?:a|each|every|one)|\/) week\b|^\s*\)?\s*weekly\b|^\s*\)?\s*(?:لكل|عن كل|كل) (?:ال)?اسبوع/, /\bweekly\b[^.\d]{0,40}$|\b(?:per|each|every|one) week\b[^.\d]{0,40}$|اسبوعي\S*[^.\d]{0,40}$/]].find(([, x, y]) => x.test(after) || (y.test(before) && !PERIOD_AFTER.test(after)))?.[0] ?? null;
          // "8 pcs x 1,850.00 = 14,800.00"
          if (!f.role && /\d\s*(?:[a-z]{3}\s*)?=\s*(?:[a-z]{3}\s*)?$|\d[^=\n]{0,40}[x×*][^=\n]{0,40}\d[^=\n]{0,20}=\s*(?:[a-z]{3}\s*)?$/.test(low(g.text.slice(a, v.s)))) { f.role = 'total'; f.strong = true; f.sum = true; }
          // "at the rate of AED 4,000", "بواقع 4,000 درهم للحافلة"
          if (/(?:\bat (?:the|a) rate of|(?:^|\s)(?:بواقع|بمعدل))\s*$/.test(before) && ['total', 'contract_total', null].includes(f.role)) { f.role = 'unit_price'; f.strong = true; }
          if (ONE_BEFORE.test(before) && ['total', 'contract_total', 'unit_price', null].includes(f.role)) { f.role = 'unit_price'; f.strong = true; }
          // "AED 11,400 per bus per month for 10 months, which is AED 570,000 for the school year"
          if (f.role === null && !PER.test(after) && prev?.type === 'money' && prev.e > a && facts.some((x) => x.at === g.id && x.s === prev.s && x.role === 'unit_price') && /\b(?:which|that|this) (?:is|makes|gives|comes to)\s*(?:[a-z]{3}\s*)?$|(?:^|[\s،])(?:اي|بما يعادل|ما مجموعه|وهو ما يعادل)\s*$/.test(before)) { f.role = 'total'; f.strong = true; }
          // "SAR 3,600 in total"
          // "a deposit of two monthly rents, AED 7,480": a sum of some months, not the price of one
          const someMonths = /(?<!\p{L})(?:two|three|four|five|six|[2-9]|1\d)\s+(?:monthly (?:rents?|payments?|fees?)|months?['’]? (?:of )?(?:the )?(?:rent|fee)|months of (?:the )?(?:rent|fee))[^\d.;]{0,20}$|(?:ايجار|اجره) (?:شهرين|(?:ثلاثه|اربعه|\d) (?:اشهر|شهور))[^\d.;]{0,20}$/u.test(before) && !PER.test(after);
          if (someMonths) { if (f.role === 'unit_price' || ['total', null].includes(f.role)) { f.role = 'deposit'; f.strong = true; } }
          else if (/^\s*\)?\s*(?:in total|in all|altogether|in sum|اجمالا|في المجموع|بالمجموع)(?![\p{L}])/u.test(after) && [null, 'unit_price', 'total'].includes(f.role)) { const extra = /\b(?:transport\w*|deliver\w*|freight|shipping|install\w*|fuel|insurance|training|set-?up|clean-?up|cleaning after|parking|packing)\b(?:(?!\bprice|\bcontract|\bwork)[^.;])*$|(?:^|\s)و?(?:ال)?(?:نقل|توصيل|شحن|تركيب|تامين|تدريب|تغليف)(?!\p{L})[^.;]*$/u.test(before); f.role = extra ? 'unit_price' : 'total'; f.strong = true; f.per = undefined; }
          else if (again && (['total', 'contract_total', 'unit_price', null].includes(f.role) || (f.role === 'prepayment' && PERIOD_AFTER.test(after)))) { f.role = 'unit_price'; f.per = again; f.strong = true; }
        }
        // "The rent for 24 months is AED 228,000", "AED 75,600 for the 12 months": the price of the whole time
        if (!inGrid && !label && !f.limit && ['contract', 'purchase_order', 'order', 'quote', 'amendment'].includes(type.type) && [null, 'unit_price', 'total'].includes(f.role) && !/\b(?:first|last|next|extra|additional|late|each|every|per|deposit|penalt\w*|fine)\b[^.;,،]{0,30}$/.test(before.slice(-40)) && (WHOLE_TIME.test(before) || (WHOLE_AFTER.test(after) && facts.some((x) => x.type === 'money' && x.role === 'unit_price' && x.at === g.id)))) { if (f.role !== 'total') f.span = true; f.role = 'total'; f.strong = true; f.per = undefined; }
        // "VAT of 5% is AED 11,400. Together AED 239,400."
        if (!f.role && !inGrid && !label && !f.limit && prev && facts.some((x) => x.at === g.id && x.s === prev.s && x.role === 'vat') && /^\s*(?:together|altogether|in total|in all|this makes|معا|المجموع|الاجمالي|فيكون المجموع|ويصبح المجموع)\s*(?:is|are|هو|هي)?\s*:?\s*(?:[a-z]{3}\s*)?$/.test(low(g.text.slice(a, v.s)))) { f.role = 'total'; f.strong = true; f.vat = 'incl'; f.addsVat = true; }
        // "16,420 in total, of which 11,700 for the allowance and 4,720 for the tickets": the later amounts are parts of the first one.
        if ([null, 'total', 'contract_total', 'subtotal', 'grand'].includes(f.role) && !label && !inGrid) {
          const from0 = Math.max(0, ...[...g.text.slice(0, v.s).matchAll(/\n|[.;؛]\s/g)].map((m) => m.index + m[0].length));
          const whole0 = values.find((x) => x.type === 'money' && x.s >= from0 && x.e <= v.s && OF_WHICH.test(low(g.text.slice(x.e, v.s))));
          if (whole0) { f.role = 'component'; f.strong = false; f.whole = { s: whole0.s, value: whole0.value }; }
        }
        // "The Sponsor takes the Gold package for USD 40,000", "We order according to your quotation for AED 6,160": the one amount of the sentence is the price.
        if (!f.role && !f.limit && !inGrid && !label && ['contract', 'purchase_order', 'order'].includes(type.type) && values.filter((x) => x.type === 'money' && x.s >= a && x.s < b).length === 1 && /\b(?:takes?|buys?|purchases?|orders?|sells?|books?|hires?|acquires?)\b[^.;]{3,110}\bfor (?:the (?:price|sum|amount) of )?(?:[a-z]{3}\s*)?$/.test(before) && !PER.test(after)) { f.role = 'total'; f.strong = true; }
        // "VAT of 5% is added, together AED 33,390"
        if (f.role === 'vat' && !f.limit && !inGrid && !label && /(?:vat|tax|ضريبه).{0,60}(?:\b(?:together|in total|in all|altogether|which (?:makes|gives)|it makes)|(?:^|\s)(?:معا|(?:ليصبح|فيصبح|فيكون|ويكون|ليكون)(?: (?:ال)?(?:مبلغ|مجموع|اجمالي|سعر|قيمه)(?: (?:ال)?(?:اجمالي|كلي|نهايي|كامل))?)?|اي ما مجموعه|بمجموع))\s*:?\s*(?:[a-z]{3}\s*)?$/.test(low(g.text.slice(Math.max(0, v.s - 90), v.s)))) { f.role = 'total'; f.strong = true; f.vat = 'incl'; f.addsVat = true; }
        // "The Sponsor supports the race with AED 60,000"
        if (!f.role && !f.limit && !inGrid && !label && type.type === 'contract' && values.filter((x) => x.type === 'money' && x.s >= a && x.s < b).length === 1 && /\b(?:supports?|sponsors?|funds?|finances?)\b[^.;]{3,110}\bwith (?:(?:the|a) (?:sum|amount|total) of )?(?:[a-z]{3}\s*)?$/.test(before) && !PER.test(after)) { f.role = 'total'; f.strong = true; }
        // "from AED 127,000.00 to AED 146,050.00"
        if (/\bfrom\s*$|(?:^|\s)من\s*$|بدلا من\s*$|instead of\s*$/.test(before) && next && /^[^.]{0,80}?\b(?:to|becomes?)\b|^[^.]{0,80}?(?:الي|ليصبح|لتصبح)/.test(after)) { f.role = 'old_total'; f.strong = true; }
        else if (prev && prev.e > a && /\bto\s*(?:a (?:new )?total of\s*)?$|(?:الي|ليصبح|لتصبح)\s*$/.test(before) && /\bfrom\b|(?:^|\s)من(?:\s|$)|by|بمقدار|بمبلغ/.test(low(g.text.slice(a, prev.s)))) { f.role = 'new_total'; f.strong = true; }
        else if (/(?:old|previous|original|initial)\s+(?:total\s+)?(?:contract\s+)?(?:price|value|total|amount|sum)[^.]{0,20}$|(?:القيمه|السعر|المبلغ) (?:السابق\S?|الاصلي\S?|القديم\S?)[^.]{0,20}$/.test(before)) { f.role = 'old_total'; f.strong = true; }
        // "3,000 guide books": a number of things
        if (f.bare && !f.role && !label && !inGrid && Number.isInteger(f.value) && /^\s+(?!thousand|million)(?:[a-z-]{3,}\s+){0,2}[a-z-]{3,}s\b/.test(low(g.text.slice(v.core?.[1] ?? v.e, (v.core?.[1] ?? v.e) + 40)))) { add({ ...f, type: 'number', bare: undefined, currency: undefined }); return; }
        if (f.bare && !f.role && !label) return; // a grouped number without currency and without a money word
        if (f.bare && !inGrid && !label && !f.strong) return;
        add(f);
        return;
      }
      if (v.type === 'percent') {
        const n = percentRole(g.text, a, b, v, values);
        f.role = /^\s*\)?\s*(?:vat|value added|tax|ضريبه)/.test(after) ? 'vat' : n?.role ?? null;
        const capText = low(g.text.slice(a, v.s));
        f.limit = limitOf(capText, after);
        if (!f.limit && /^\s*(?:or less|maximum|at most|كحد اقصي)/.test(after)) f.limit = 'max';
        if (!f.limit && /^\s*(?:or more|at least|minimum|كحد ادني)/.test(after)) f.limit = 'min';
        // "20% now, the rest after the work"
        if ([null, 'stage'].includes(f.role) && /^\s*(?:(?:of|من) [^.;,،]{3,30} )?(?:now|today|at once|immediately|straight away|right away|الان|فورا|حالا)(?!\p{L})/u.test(after)) f.role = 'prepayment';
        add(f);
        return;
      }
      if (v.type === 'date') {
        Object.assign(f, { iso: v.iso ?? null, alts: v.alts, ambiguous: !!v.ambiguous, partial: !!v.partial, ...(v.partial ? { pd: v.d, pm: v.m } : {}), hijri: !!v.hijri, invalid: !!v.invalid, value: v.iso ?? null, order: v.order ?? null });
        const nb = low(g.text.slice(a, v.s)).replace(/\b(deliver\w*|due|start\w*|end|expiry|completion|effective|commencement|validity) dates?\b/g, '$1');
        const cited = values.slice(0, i).reverse().find((x) => x.type === 'code' || (x === values[i - 1] && x.type === 'number' && Number.isInteger(x.value) && refs.some((r) => r.at === g.id && r.s === x.s) && (x.code = g.text.slice(x.s, x.e))));
        const l = low(label);
        if (cited && cited.s >= a && /^[\s,)(]*(?:dated|of|date|signed(?: on)?|المورخ\S?|بتاريخ|تاريخ|في)\s*(?:the\s+)?$/.test(low(g.text.slice(cited.e, v.s)))) { f.role = 'ref_date'; f.refCode = cited.code; f.strong = true; } else if (label) {
          f.role = /due|استحقاق/.test(l) ? 'due' : /deliver|(?:need|requir|want)ed\b|تسليم|توريد|مطلوب/.test(l) ? 'delivery' : /start|commence|begin|effective|from|بدء|بدايه|^من$/.test(l) ? 'start' : /end|expir|until|finish|انتهاء|نهايه|^(?:الي|حتي|to)$/.test(l) ? 'end' : /valid|صلاحي/.test(l) ? 'valid' : /date|dated|issued|تاريخ/.test(l) ? 'issue' : null;
          f.strong = !!f.role;
        }
        if (!f.role) {
          const n = nearest(DATE_ROLES, nb, after, 40);
          if (n) { f.role = n.role; f.strong = !n.after && n.dist < 50; f.word = n.word; }
          // "on 11 November 2027, from 6 am to 8 pm": the hours of the day
          if (n?.after && n.role === 'start' && /^(?:from|as of)$/.test(n.word)) { f.role = null; f.strong = false; f.word = undefined; }
          // "Prices valid from 1 January 2027": the prices, not the contract
          if (f.role === 'start' && ['price_schedule', 'quote', 'policy', 'unknown', 'other'].includes(type.type) && /(?:\bvalid|\bin force|\bprices?|صالح\S*|ساري\S*|تسري|يسري|(?:ال)?اسعار)\s*(?:from|since|as of|as from|(?:(?:اعتبارا|ابتداء|بدءا) )?من)\s*(?:the |يوم |تاريخ )?$/u.test(nb)) f.role = 'valid';
          // "on 9, 10 and 11 November 2027": three days
          const row = v.iso && !v.partial ? /(?:^|[\s,:(،])((?:\d{1,2}(?:st|nd|rd|th)?\s*[,،]\s*)*\d{1,2}(?:st|nd|rd|th)?)\s*[,،]?\s*(?:and|&|و)\s*$/.exec(low(g.text.slice(a, v.s))) : null;
          if (row && !/\b(?:clauses?|articles?|items?|rooms?|floors?|pages?|no)\.?\s*$|(?:بند|ماده|رقم|غرفه)\s*$/.test(low(g.text.slice(a, v.s)).slice(0, row.index + 1))) {
            const l = row[1].match(/\d{1,2}/g).map(Number);
            const own = Number(v.iso.slice(8));
            if (l.every((d, k) => d > 0 && d < (l[k + 1] ?? own))) { f.days = [...l.map((d) => `${v.iso.slice(0, 8)}${String(d).padStart(2, '0')}`), v.iso]; if (f.role === 'start' && !n?.after && !/\b(?:starts?|begins?|commenc)/.test(nb)) f.role = null; }
          }
          const pd = values.slice(0, i).reverse().find((x) => x.type === 'date' && x.s >= a);
          // "from 1 January to 31 December"
          const between = pd ? low(g.text.slice(a, pd.s)) : '';
          // "from Monday 8 February 2027 to Friday 12 February 2027", "from 14 May 2027, 10:00 to 16 May 2027"
          const mid = pd ? low(g.text.slice(pd.e, v.s)).replace(/\b(?:sun|mon|tues|wednes|thurs|fri|satur)day\b,?\s*|(?:يوم )?(?:ال)(?:احد|اثنين|ثلاثاء|اربعاء|خميس|جمعه|سبت)[،,]?\s*/g, '').replace(/^\s*,?\s*(?:at |الساعه )?\d{1,2}[:.]\d{2}(?:\s*(?:am|pm|hours))?/, '') : '';
          const joined = pd && (/^\s*(?:,|and)?\s*(?:to|until|till|-|–|and ends? on|الي|حتي|وحتي)\s*(?:the\s+)?$/.test(mid) || (/(?:\bbetween|(?:^|\s)بين)\s*(?:the\s+)?$/.test(between) && /^\s*(?:and|و)\s*(?:the\s+)?$/.test(low(g.text.slice(pd.e, v.s)))));
          // "The delivery moves from 30 August to 22 August": an old and a new date, not a period
          const moved = joined && /(?:\b(?:(?:mov|chang|postpon|shift|reschedul|brought|advanc)\w*|bring\w* forward)|تاجيل|(?:ي|ت|ن)وجل|نقل|(?:ي|ت|ن)نقل|تغيير|(?:ي|ت)تغير|تعديل|(?:ي|ت)عدل|تقديم)[^.;]{0,60}(?:from|من)\s*(?:the |يوم )?$/.test(between);
          if (moved) {
            const kind = /deliver|arriv|suppl|hand|ship|تسليم|توريد|وصول/.test(between) ? 'delivery' : /start|begin|بدء|بدايه/.test(between) ? 'start' : /\bend|expir|انتهاء|نهايه/.test(between) ? 'end' : null;
            const p = facts.find((x) => x.type === 'date' && x.at === g.id && x.s === pd.s);
            if (p) { p.role = 'old_date'; p.strong = false; }
            f.role = kind; f.strong = !!kind; f.word = kind ?? undefined;
          } else if (joined) {
            f.role = 'end'; f.strong = true; f.span = true;
            // "من 7 مايو حتى 9 مايو", "7 May - 9 May": the first date is the start
            const p = facts.find((x) => x.type === 'date' && x.at === g.id && x.s === pd.s);
            if (p && (!p.role || p.role === 'start' || (p.role === 'end' && !p.strong))) { p.role = 'start'; p.strong = true; p.span = true; }
          }
          // "The work starts on 5 July 2027, and is ready on 20 August 2027."
          if (/\b(?:ready|finished|completed|complete|done) (?:on|by|before)\s*(?:the\s+)?$/.test(nb) && /\b(?:starts?|begins?|started)\b/.test(low(g.text.slice(a, v.s)))) { f.role = 'end'; f.strong = true; }
          // "from 7 to 10 November 2027": this is the last day
          // "60 days from the invoice date, that is 11 July 2027"
          const dur = values.slice(0, i).reverse().find((x) => x.type === 'duration' && x.s >= a);
          if (!f.role || (f.role === 'issue' && !n?.after)) { if (dur && /invoice|payment|\bpay|\bdue\b|فاتور|دفع|سداد/.test(low(g.text.slice(a, v.s))) && /(?:that is|i\.?e\.?|=|\bso\b|which is|meaning|\bon\b|\bby\b|اي|يعني|وهو)\s*(?:by|on|until|no later than|في|يوم)?\s*$/.test(low(g.text.slice(dur.e, v.s))) && /[,(;=،]|that is|which is|اي/.test(low(g.text.slice(dur.e, v.s)))) { f.role = 'due'; f.strong = true; } }
          if (!joined && /(?:\bfrom|\bbetween|(?:^|\s)(?:من|بين))\s+(?:the\s+)?\d{1,2}(?:st|nd|rd|th)?\s*(?:to|until|till|and|-|–|الي|حتي|و)\s*(?:the\s+)?$/.test(low(g.text.slice(a, v.s)))) { f.role = 'end'; f.strong = true; }
          // "the accounts for the year that ends on 31 December": the end of a year, not of the contract
          if (f.role === 'end' && /\b(?:financial |fiscal |accounting |tax )?(?:year|quarter|month|period) (?:that |which )?(?:ends?|ended|ending)(?: on)?\s*(?:the\s+)?$|(?:ال)?سنه (?:ال)?(?:ماليه )?(?:ال)?منتهيه (?:في)?\s*$/.test(low(g.text.slice(a, v.s)))) { f.role = null; f.strong = false; }
          // "The number of guests can be made smaller until 11 February": the last day for a change, not the end of the deal
          if (f.role === 'end' && !joined && /^(?:until|till|up to|حتي|لغايه)$/.test(n?.word ?? '') && /(?:\b(?:can|may|could|might)\b(?! (?:be )?(?:extend|renew|prolong|run|last|stay|continue))|(?:^|\s)(?:يمكن|يجوز)(?!\p{L})(?! تمديد))[^.;؛]{0,80}$/u.test(nb) && !/\b(?:contract|agreement|lease|service|work)s? (?:can|may|could|might)\b/.test(nb)) { f.role = null; f.strong = false; f.word = undefined; }
          if (n?.role === 'issue' && /signed|وقع/.test(n.word)) f.role = 'signed';
          // "11 to 14 November 2027": the last day of a few days
          if (!joined && (!f.role || (f.role === 'start' && !n?.after)) && /(?:^|[\s,:(])\d{1,2}(?:st|nd|rd|th)?\s*(?:to|until|till|-|–|الي|حتي)\s*(?:the\s+)?$/.test(low(g.text.slice(a, v.s))) && !/\d\s*(?:\/|\.)\s*\d{1,2}\s*(?:-|–)\s*$/.test(g.text.slice(a, v.s))) { f.role = 'end'; f.strong = false; f.span = true; }
          // "for two years from 1 April 2027"
          if (dur && ['month', 'year', 'week'].includes(dur.unit) && /(?:\bfor|\blasts?|\bterm of|لمده|مدته\S?|مده)\s*(?:a period of )?\s*$/.test(low(g.text.slice(a, dur.s))) && /^\s*,?\s*(?:(?:which )?(?:starting|beginning|commencing|starts?|begins?|counted) )?(?:from|on|من|(?:تبدا|يبدا|ابتداء|اعتبارا|بدءا) من)\s*(?:the |يوم |تاريخ )?$/.test(low(g.text.slice(dur.e, v.s)))) { f.role = 'start'; f.strong = true; }
          // "Our offer: 2 vans from 10 May 2027 to 24 May 2027": the days of the vans, not of the offer
          const hired = /(?:offer\p{L}*|quot\p{L}+|(?:ال)?عرض\S*)[^.;\n]*?(?::|\d \p{L}{3,})[^.;\n]*(?:\bfrom|(?:^|\s)من)\s[^.;\n]*(?:to|until|till|الي|حتي)\s*(?:the |يوم )?$/u.test(low(g.text.slice(a, v.s))) && !/valid|صالح|صلاحي|ساري/.test(nb);
          if (f.role === 'end' && !hired && /valid|offer|quot|صالح|صلاحي|العرض/.test(nb) && !/contract|agreement|عقد|اتفاقيه/.test(nb)) f.role = 'valid';
          if (n?.role === 'due' && /payment|الدفع/.test(n.word) && n.dist > 25) f.strong = false;
        }
        // "Date of arrival", "تاريخ العودة": the day of an event, not of the paper
        if (f.role === 'issue' && EVENT_DAY.test(label ? l : nb)) { f.role = null; f.strong = false; }
        // "The goods come before the start of the school year, not later than 20 August"
        if (f.role === 'start' && /(?:not|no) later than(?: the)?\s*$|at the latest(?: on| by)?\s*$|(?:موعد|تاريخ) اقصاه\s*(?:يوم )?$/.test(nb)) { f.role = /deliver|suppl|ship|arriv|تسليم|توريد|استلام/.test(low(g.text.slice(a, v.s))) ? 'delivery' : null; f.strong = f.role === 'delivery'; }
        f.sentence = [a, b];
        add(f);
        return;
      }
      if (v.type === 'duration') {
        // "AED 8,100 a month" is a price, not a period.
        if (/^(?:a|an|one|per|each|every) /i.test(g.text.slice(v.s, v.e)) && values.some((x) => x.type === 'money' && x.e <= v.s && /^\s*$/.test(g.text.slice(x.e, v.s)))) return;
        Object.assign(f, { unit: v.unit, working: !!v.working, soft: !!v.soft });
        const all = `${low(label)} ${low(g.text.slice(a, b))}`;
        const near = low(g.text.slice(a, v.s));
        // "Due date: 18 March 2027 (30 days)", "Payment terms: 30 days"
        // "Payment: 90 days after the delivery.", "net 90", "The Buyer pays within 90 days". Not an advance, a refund or a delay.
        // "Advance 25%, the rest 30 days after the delivery": the last words before the days say what is paid.
        const restOf = /(?:\bbalance|\brest|\bremaining|\bremainder|(?:ال)?باقي|(?:ال)?متبقي)(?:[^.;\d]*)$/.exec(near)?.[0];
        // "24 months of guarantee, payment in 15 days"
        const lastPart = near.split(/[,،]\s/).pop();
        const payLine = restOf ? `payment ${restOf}` : /^\s*(?:and |و)?(?:the |ال)?(?:payments?|pay|سداد|دفع)(?!\p{L})/u.test(lastPart) ? `${low(label)} ${lastPart}` : `${low(label)} ${near}`;
        // "once a month", "every three months", "cancels one day before": how often, or another act, and not a time to pay
        const words = low(g.text.slice(v.e, b));
        // "The end needs a notice of 90 days", "keeps the papers for five years", "the rent of a year": not the time to pay
        const noticeHere = /(?:\bnotice\b|اشعار|اخطار|مهله (?:ال)?(?:انهاء|فسخ))(?:(?!pay|invoice|دفع|سداد|فاتور)[^.;,،\d]){0,30}$/.test(near) || /^\s*\)?\s*(?:of |in )?(?:advance |written |prior |previous )?(?:notice\b|اشعار|اخطار)/.test(words);
        const kept = /\b(?:keeps?|stores?|retains?|archives?|confidential\w*|secret)\b[^.;,،\d]{0,60}$|(?:ي|ت)حتفظ|حفظ|سريه/.test(near);
        const ofYear = v.unit === 'year' && /^(?:a|an|one|the)\s/i.test(g.text.slice(v.s, v.e)) && /\b(?:of|for)\s*$/.test(near);
        const often = /\b(?:once|twice|times?|visits?|payments?)\s*$/.test(near) && /^(?:a|an|per|each|every)\s/i.test(g.text.slice(v.s, v.e)) || /^(?:each|every)\s/i.test(g.text.slice(v.s, v.e)) || /\b(?:every|each)\s*$|(?:^|\s)كل\s*$/.test(near);
        const otherAct = /\b(?:cancel\w*|tells?|told|informs?|orders?|asks?|calls?|notif\w*|chang\w*|books?|visits?)\b[^.;,،\d]{0,28}$|(?:يلغي|تلغي|الغاء|يخبر|تخبر|يبلغ|تبلغ|يطلب|تطلب)(?!\p{L})[^.;,،\d]{0,28}$/u.test(near) && !/\b(?:pay|invoice)\w*[^.;,،\d]{0,28}$/.test(near);
        if (often && !/^\s*\)?\s*(?:after|from|following|of the|once|بعد|من)(?!\p{L})/u.test(low(g.text.slice(v.e, b)))) { f.soft = true; add(f); return; }
        const pays = !otherAct && (/\b(?:pay(?:ment|s|able|ing)?|paid|settles?|settled|credit|net)\b|(?:^|\s)(?:ال)?(?:دفع|سداد)|(?:ي|ت)(?:دفع|سدد)/.test(payLine) || /^\s*\)?\s*(?:net|credit)\b/.test(low(g.text.slice(v.e, b))))
          && !/advance|pre-?pay|prepaid|deposit|retention|retain|guarantee|refund|return|reimburs|penalt|\blate\b|delay|overdue|fail|\bnot pay|does not|terminat|suspend|interest|warrant|instal?ment|\bstage\b|\bfirst\b|\bsecond\b|deliver\w*\s+(?:is\s+)?(?:within|in)|\d\s?%|مقدم|محتجز|ضمان|غرام|تاخ|فسخ|رد |اعاد/.test(payLine);
        // "Pay a daily allowance for 4 days": the time that is paid for
        const paidFor = /\bfor (?:the )?(?:first |next |all )?$/.test(near) && !/invoice|deliver|فاتور/.test(low(g.text.slice(v.e, b)));
        const post = low(g.text.slice(v.e, b));
        // "more than 15 days late" is about a delay, "10 days after delivery to check the goods" is about the check: neither says when the goods come.
        const lateBy = /penalt|delay|\blate\b|overdue|غرام|تاخ/.test(near) || /^\s*\)?\s*(?:late\b|overdue|(?:of|in) (?:the )?(?:delay|arrears)|behind|past (?:the )?(?:due|deliver)|after the (?:agreed |due )?(?:delivery )?(?:date|deadline)|(?:من )?(?:ال)?تاخ)/.test(post);
        const comes = /deliver|lead time|تسليم|توريد/.test(near) && !/(?:after|upon|on|from|following|of) (?:the )?(?:date of )?(?:delivery|receipt)|cancel|terminat|withdraw|reject|\breturn|inspect|claim|complain|notif|بعد (?:ال)?(?:تسليم|توريد|استلام)|من (?:تاريخ )?(?:ال)?(?:تسليم|استلام|توريد)|الغاء|يلغي|فسخ|رفض|فحص|اشعار|اخطار|اعتراض/.test(near);
        // "Shipment: 6 weeks after the first payment": the goods leave the factory, they do not arrive yet.
        const ships = v.unit !== 'hour' && /\b(?:shipment|shipped|dispatch(?:ed)?)\b|(?:^|\s)(?:ت|ي)?(?:ال)?شحن(?!\p{L})/u.test(near) && !/\b(?:after|before|from|of|on|upon) (?:the )?(?:shipment|dispatch)|(?:بعد|قبل|من) (?:ال)?شحن|\bpay|cancel|دفع|الغاء/.test(near);
        // "During the warranty the Supplier repairs a fault within 5 days": the 5 days are not the warranty.
        const defects = ['month', 'year'].includes(v.unit) && /\bdefects? (?:(?:liability|notification|correction|repair) )?(?:period|time)\b|\b(?:repairs?|corrects?|fix(?:es)?|makes? good|mends?|puts? right) (?:(?!within|in\b)[a-z]+ ){0,4}(?:defects?|faults?|breakages?|seams)\b[^.;\d]{0,50}$|(?:ي|ت)?صلح (?:\S+ ){0,3}(?:ال)?عيوب|اصلاح (?:\S+ )?(?:ال)?عيوب|المسووليه عن العيوب/.test(all);
        const guarantee = defects || (['month', 'year'].includes(v.unit) && /(?<!\p{L})(?:ي|ت)ضمن(?!\p{L})/u.test(near)) || /warrant|guarantee|ضمان/.test(all) && (['month', 'year'].includes(v.unit) || /(?:warrant\w*|guarantee|ضمان)[^.,;،]{0,24}$/.test(payLine));
        const dueBefore = type.type === 'invoice' && values.slice(0, i).some((x) => x.type === 'date' && x.s >= a && /^\s*[(,;-]\s*(?:net\s*)?$/.test(low(g.text.slice(x.e, v.s)))) && /\bdue\b|pay|استحقاق|الدفع|السداد/.test(near);
        const trial = /(?:\bprobation(?:ary)?|\btrial period|فتره (?:ال)?(?:تجربه|اختبار))(?:(?!notice|اشعار|اخطار)[^.;,،\d]){0,40}$/.test(near) || /^\s*\)?\s*(?:of |as (?:a )?)?(?:probation|trial period)/.test(post);
        const off = v.unit === 'day' && !/sick|matern|patern|unpaid|marriage|bereave|hajj|مرضي|وضع|حج|زواج|دون (?:راتب|اجر)/.test(low(g.text.slice(a, b))) && (/^\s*\)?\s*(?:(?:calendar|working|days|of|paid|annual) ?){0,5}(?:annual |paid )?(?:leave|holiday|vacation)\b|^\s*(?:تقويمي\S*|عمل)?\s*(?:من |ك)?اجازه/.test(post) || /(?:(?:annual|paid|yearly) (?:leave|holiday|vacation)|اجازه)(?:(?!notice|اشعار)[^.;,،\d]){0,40}$/.test(near));
        // "It is renewed for one year unless a side gives notice 60 days before the end": the year is not the notice.
        const renewed = /\b(?:renew\w*|extend\w*|prolong\w*) (?:\w+ ){0,3}?(?:for|by)\s*(?:a |an |another |a further |a new )?$|(?:(?:ي|ت)?(?:ت)?جدد\S*|(?:ي|ت)مدد\S*|تجديد\S*|تمديد\S*)(?: \S+){0,2}\s*$/.test(near);
        f.role = kept || (ofYear && pays) ? null : noticeHere && !renewed ? 'notice' : trial ? 'probation' : off ? 'leave' : dueBefore || (pays && !paidFor) || /(?:payment|credit|settlement) (?:terms?|period|days)\b|^\s*terms\s*:|شروط (?:ال)?(?:دفع|سداد)|مده (?:ال)?(?:دفع|سداد)/.test(all) && !/deliver|warrant|penalt/.test(near) || /(?:invoice|فاتوره)/.test(all) && /pay|due|دفع|تسدد|سداد|يستحق|credit|net\b/.test(all) ? 'payment_days'
          : guarantee ? 'warranty' : lateBy ? 'penalty' : comes ? 'delivery_days' : ships ? 'shipping_days'
            : renewed ? null : /valid|صالح|سار/.test(all) ? 'validity' : /notice|اشعار/.test(all) ? 'notice' : /(?:term|period|duration|valid for|for a|for)\b|مده/.test(near) && !renewed && !/(?:قبل|بعد) (?:نهايه|انتهاء|بدايه|بدء) (?:\S+ ){1,3}(?:ب|بحوالي )$|\b(?:before|after) the (?:end|start) of (?:the |this )?(?:\w+ )?(?:term|period)\b[^.;\d]*$/.test(near) || (['month', 'year'].includes(v.unit) && !renewed && /^لمده /.test(low(g.text.slice(v.s, v.e)))) ? 'term' : null;
        // "from 6 September 2027 to 5 June 2028, nine months"
        const lastDate = values[i - 1];
        if (!f.role && ['month', 'year'].includes(v.unit) && lastDate?.type === 'date' && facts.some((x) => x.type === 'date' && x.at === g.id && x.s === lastDate.s && x.role === 'start') && /^[\s,(،]*(?:for|لمده)?\s*$/.test(low(g.text.slice(lastDate.e, v.s))) && !/^\s*(?:notice|warrant|probation|from|after|before|ago)/.test(low(g.text.slice(v.e, b)))) f.role = 'term';
        if (!f.role && ['month', 'year'].includes(v.unit) && lastDate?.type === 'date' && facts.some((x) => x.type === 'date' && x.at === g.id && x.s === lastDate.s && x.role === 'end') && /^[\s,(،]*(?:that is|i\.?e\.?|=|so|in all|which is|for|altogether|اي|يعني|لمده|وهي|بمده)?\s*$/.test(low(g.text.slice(lastDate.e, v.s)))) f.role = 'term';
        // "Term: 36 months", "The contract runs for two years": how long the whole contract lasts
        const line = low(`${label ? `${label}: ` : ''}${g.text.slice(g.text.lastIndexOf('\n', v.s - 1) + 1, v.s)}`);
        if ((!f.role || ['term', 'validity'].includes(f.role)) && (WHOLE_TERM.test(line) || (type.type === 'contract' && ['month', 'year'].includes(v.unit) && /^\s*(?:\(?[\da-z]{1,3}[.)]\s*)?$/.test(line) && /^\s*\)?,?\s*(?:from|starting|beginning|commencing|counted from|تبدا من|من تاريخ|من) (?:the )?(?:\d|date|signature|signing|تاريخ)/.test(low(g.text.slice(v.e, b)))))) { f.role = 'term'; f.whole = true; }
        if ((!f.role || f.role === 'term') && !f.whole) { const t = low(`${label ? `${label}: ` : ''}${near.slice(-110)}`).split(/[.;؛]\s/).pop(); if (WORK_TIME.test(t) && !NOT_WORK.test(t)) f.work = true; }
        f.from = /(?:from|after|of|following)\s+(?:the\s+)?(?:date\s+(?:of|on)\s+)?(?:the\s+|an?\s+|this\s+|each\s+)*(?:tax\s+)?invoice|invoice date|من (?:تاريخ )?(?:ال)?(?:فاتوره|اصدار)/.test(low(g.text.slice(v.e, b))) ? 'invoice'
          : /(?:from|after|of|following)\s+(?:the\s+)?(?:date\s+of\s+)?(?:the\s+)?(?:receipt|receiving|delivery|acceptance|signature|signing|completion|installation|hand-?over|arrival|assembly|repairs?|works?|visit|event|wedding|training|course|inspection|approval|unloading|collection|return|opening|end|last day)\b|(?:من|بعد) (?:تاريخ )?(?:ال)?(?:استلام|تسليم|توقيع|قبول|تركيب|انتهاء|نهايه|وصول|زياره|اصلاح|تنفيذ|انجاز|اعتماد|فحص|تشغيل)(?!\p{L})/u.test(low(g.text.slice(v.e, b))) ? 'other' : null;
        add(f);
        return;
      }
      if (v.type === 'number') {
        if (v.noun === 'person') {
          f.type = 'count'; f.role = 'headcount'; f.noun = v.nounText;
          f.limit = PEOPLE_LIMIT.test(low(g.text.slice(a, v.s))) || /^\s*(?:(?:or|and) (?:more|fewer|less|above|over|up)|maximum|minimum|per\b|each\b|in each|لكل|(?:ف|او |و)(?:اكثر|اقل|ما فوق))/.test(after) || /(?:^|[^\d])\d{1,3}\s*(?:to|-|–|الي|حتي)\s*$/.test(low(g.text.slice(a, v.s))) || /\bquorum|capacity|maximum|(?:ي|ت)تسع|(?<!\p{L})(?:ال|ب)?سعه(?!\p{L})/u.test(low(g.text.slice(a, v.s)).slice(-40));
          f.group = f.limit && /(?<!price |cost |fee |rate |charge )\bfor\s*$/.test(low(g.text.slice(a, v.s))) && !/^\s*(?:or more|or fewer|maximum|minimum|per\b|each\b|in each)/.test(after); // "the dinner for 300 guests"
          // "The tour is for five students": this is the number of people.
          if (f.limit && /\b(?:tour|trip|training|course|visit|programme|program|workshop|seminar|internship|travel|excursion|camp) (?:is|are|was|takes place|is (?:organi[sz]ed|planned|held)) for\s*$/.test(low(g.text.slice(a, v.s)))) f.limit = false;
          f.strong = !f.limit && f.value > 1;
        } else if (v.like && !label) {
          // "nine surveyors": a noun that is built like a profession. It counts only when the folder has a list of names.
          f.type = 'count'; f.role = 'maybe_people'; f.noun = v.like; f.limit = PEOPLE_LIMIT.test(low(g.text.slice(a, v.s)));
        } else if (v.noun === 'unit') { f.type = 'count'; f.role = 'quantity'; f.noun = v.nounText; f.limit = PEOPLE_LIMIT.test(low(g.text.slice(a, v.s))); f.strong = !f.limit; } else f.role = null;
        const lab = fold(label);
        // "Guaranteed number of guests | 48": the size of the group in a form
        const size = label && !f.noun && Number.isInteger(v.value) && !/\b(?:max\w*|min\w*|up to|at least|limit)\b/.test(lab) ? /\bnumber of (?:the )?(?:\p{L}+ )?(guests|visitors|delegates|travell?ers|passengers|pupils|children|workers|guards|cleaners|members|players)\b/u.exec(lab)?.[1] : null;
        if (size) { f.type = 'count'; f.role = 'headcount'; f.noun = size; f.strong = true; }
        if (label && /number of (?:the )?(?:students?|participants?|employees?|people|persons|trainees?|attendees?|staff)|^(?:students?|participants?|headcount|total (?:students?|participants?|number))$|عدد (?:ال)?(?:طلاب|طلبه|مشاركين|موظفين|اشخاص|متدربين)/.test(lab)) { f.type = 'count'; f.role = 'headcount'; f.strong = true; }
        const inLine = /(?:number of (?:the )?(?:students?|participants?|employees?|people|persons|trainees?)|(?:total|headcount)(?: (?:students?|participants?|people))?)\s*(?:is|are|:|=)?\s*$|عدد (?:ال)?(?:طلاب|طلبه|مشاركين|موظفين|اشخاص|متدربين)\s*[:=]?\s*$/.test(before);
        if (inLine && !v.noun && Number.isInteger(v.value)) { f.type = 'count'; f.role = 'headcount'; f.strong = /number of|عدد|participants|students/.test(before); }
        // "Expected guests: 54"
        const who = !f.role && Number.isInteger(v.value) && v.value > 1 && /(?:^|[\n.;,(]\s*)(?:(?:expected|final|confirmed|planned|registered|invited|total|estimated|number of|no\.? of) )*(guests|visitors|delegates|travell?ers|pupils|children|workers|passengers|members|attendees|participants|students|trainees|employees|people|persons)(?: \((?:expected|final|confirmed)\))?\s*:\s*$|(?:عدد )?(?:ال)?(ضيوف|زوار|حضور|مسافرين|عمال|اعضاء|تلاميذ|مدعوين)(?: (?:ال)?(?:متوقع|موكد|نهايي))?\s*:\s*$/.exec(`${label ? `${lab}: ` : ''}${label ? '' : before}`);
        if (who) { f.type = 'count'; f.role = 'headcount'; f.noun = who[1] ?? who[2]; f.strong = true; }
        if (label && !f.role && /^(?:qty|quantity|الكميه|عدد الوحدات)$/.test(lab)) { f.type = 'count'; f.role = 'quantity'; f.strong = true; }
        add(f);
      }
    });
  }
  markPartsOfGroup(facts, (x) => passageOf(D, x.at).text, sentenceAt);
  const currency = Object.entries(curCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? currencyIn(bodyText.slice(0, 20000));
  for (const s of sections) for (const x of s.sums) { x.currency ??= currency; }
  for (const f of facts) if (f.type === 'money') f.currency ??= currency;

  // "Amount requested: AED 6,300": the only amount in a payment request
  if (asksPayment({ type: type.type, label: type.label }) && !facts.some((f) => f.type === 'money' && ['contract_total', 'total', 'grand', 'subtotal'].includes(f.role)) && !sections.some((s) => s.sums.length)) {
    const l = facts.filter((f) => f.type === 'money' && !f.role && !f.limit && !f.inGrid && f.value >= 10);
    if (new Set(l.map((f) => f.value)).size === 1) for (const f of l) { f.role = 'grand'; f.strong = true; f.guess = true; }
  }

  // "نطلب 3 مترجمين. السعر 1,600 درهم للمترجم": the paper counts several of them, so this is the price of one and not of the whole order
  for (const f of facts) if (f.type === 'money' && !f.inGrid && f.role === 'total') {
    const m = low(passageOf(doc, f.at).text.slice(f.e)).match(/^\s*لل(\p{L}{4,})(?!\p{L})/u);
    const stem = m?.[1].replace(/(?:ه|ي)$/, '');
    if (!stem || /^(?:عقد|مشروع|عمل|خدم|طلب|دور|سن|عام|شهر|فتر|مد|مورد|مقاول|عميل|مشتر|بايع|شرك|طرف)/.test(stem)) continue;
    const many = new RegExp(`(?<![\\d.,\\p{L}])(?:[2-9]|[1-9]\\d+|و?(?:ثلاث|اربع|خمس|ست|سبع|ثماني|تسع|عشر)ه?) ${stem}\\p{L}{0,3}(?!\\p{L})`, 'u');
    if (doc.passages.some((g) => many.test(low(g.text)))) { f.role = 'unit_price'; f.strong = true; }
  }
  // "40 مقعدا بسعر 65 درهم للمقعد": the price of one
  // "The price of Arabic bread is AED 1.20 and the price of brown bread is AED 2.50", "الخبز العربي 1.20 درهم للرغيف، والخبز الأسمر 2.50 درهم للرغيف":
  // two or more goods with a price each are a list of prices, not the price of the deal.
  {
    const priced = facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && f.value > 0 && [null, undefined, 'total', 'contract_total', 'unit_price'].includes(f.role)).map((f) => {
      const t = passageOf(doc, f.at).text;
      const before = low(t.slice(Math.max(0, f.s - 90), f.s)).split(/[.;؛\n](?=\s)/).pop();
      const x = /\b(?:price|cost|rate)s? (?:of|for) (?:the |an? )?([^.;:\d]{3,40}?)\s*(?:is|are|will be|:|=)\s*(?:[a-z]{3}\s*)?$|(?:^|[\s،,:])و?سعر ([^.;:،,\d]{3,40}?)\s*(?:هو|يبلغ|:|=)?\s*$/.exec(before);
      const each = /^\s*(?:درهم\S*|ريال\S*|دينار\S*)?\s*لل(?!مورد|مقاول|عقد|طلب|مشروع|طرف|عميل|مشتري|بايع|دفعه)\p{L}{3,}(?=\s*[،,.;؛)]|\s*$|\s+و)/u.test(low(t.slice(f.e))) ? before.split(/[،,:]|\sو(?=ال)/).pop().trim() : null;
      const name = (x?.[1] ?? x?.[2] ?? each ?? '').trim();
      return name.length > 2 && !/\b(?:contract|agreement|order|works?|project|goods|whole|all|total|services?|course|event)\b|(?:^|\s)(?:ال)?(?:عقد|اتفاقيه|طلب|امر|اعمال|مشروع|بضاعه|كامل|اجمالي|خدمات|دوره|مبلغ)(?!\p{L})/u.test(name) ? { f, name } : null;
    }).filter(Boolean);
    if (new Set(priced.map((x) => x.name)).size > 1) for (const { f } of priced) { f.role = 'unit_price'; f.strong = true; }
  }
  for (const f of facts) if (f.type === 'money' && !f.inGrid && !f.role) { const t = passageOf(doc, f.at).text; if (/(?:^|\s)(?:بسعر|سعر|بقيمه|بمبلغ|مقابل)\s*$/.test(low(t.slice(0, f.s))) && /^\s*لل\p{L}{3,}(?:\s*[:=،,.;؛]|\s*$|\s+و)/u.test(low(t.slice(f.e))) && !/^\s*لل(?:مورد|مقاول|عميل|مشتري|بايع|شركه|موجر|مستاجر|طرف|موظف|عمل|شهر|سنه|عام|دوره|مشروع)/.test(low(t.slice(f.e)))) { f.role = 'unit_price'; f.strong = true; } }

  // A contract often names its price without the word "total". One amount in figures and words is the price.
  if (['contract', 'purchase_order', 'order', 'quote'].includes(type.type) && !facts.some((f) => f.type === 'money' && ['contract_total', 'total', 'grand', 'subtotal', 'new_total'].includes(f.role)) && !sections.some((s) => s.sums.some((x) => ['total', 'subtotal', 'grand'].includes(x.kind)))) {
    const full = facts.filter((f) => f.type === 'money' && f.form === 'both' && !f.inGrid && (!f.role || (f.role === 'unit_price' && /\bprice\b|fee|rent|سعر/.test(f.word ?? ''))));
    if (full.length && new Set(full.map((f) => f.value)).size === 1) for (const f of full) { f.role = 'total'; f.strong = true; f.guess = true; }
    // "The Client pays AED 2,640 within 10 days": the only amount that is paid, next to a price for one page
    const paid = facts.filter((f) => f.type === 'money' && !f.role && !f.limit && !f.inGrid && f.value >= 100 && (() => { const t = passageOf(doc, f.at).text; const [a, b] = sentenceAt(t, f.s, f.e); return /\b(?:pays?|will pay|to pay|is paid|fee|price)\b[^.%]{0,60}$|(?:^|\s)(?:ي|ت)دفع\S*[^.%]{0,60}$/.test(low(t.slice(a, f.s))) && !/%|\bif\b|late|delay|penalt|deposit|advance|first|second|instal|اذا|تاخ|مقدم|غرام/.test(low(t.slice(a, b))); })());
    // "The Client pays AED 88,500 plus VAT:" and the parts of the payment below
    const taxed = facts.filter((f) => f.type === 'money' && !f.role && !f.limit && !f.inGrid && f.vat && f.value >= 100 && /\b(?:pays?|will pay|to pay|receives?)\s*(?:the [a-z]+ )?(?:[a-z]{3}\s*)?$|(?:^|\s)(?:ي|ت)دفع\S*(?: \S+){0,3}\s*$/.test(low(passageOf(doc, f.at).text.slice(0, f.s))));
    if (!full.length && type.type === 'contract' && taxed.length && new Set(taxed.map((f) => f.value)).size === 1) for (const f of taxed) { f.role = 'total'; f.strong = true; f.guess = true; }
    else if (!full.length && type.type === 'contract' && paid.length && new Set(paid.map((f) => f.value)).size === 1 && facts.every((f) => f.type !== 'money' || paid.includes(f) || f.role === 'unit_price' || f.value === paid[0].value)) for (const f of paid) { f.role = 'total'; f.strong = true; f.guess = true; }
    // "The Contractor trains the guards for AED 14,000 without VAT", and beside it only a limit or a price for one hour
    const work = facts.filter((f) => f.type === 'money' && !f.role && !f.limit && !f.inGrid && f.value >= 100 && (() => { const t = passageOf(doc, f.at).text; const [a, b] = sentenceAt(t, f.s, f.e); return /\b(?!is\b|was\b|has\b|this\b)[a-z]{3,}s\b[^.;%]{3,110}\bfor (?:the (?:price|sum|amount) of )?(?:[a-z]{3}\s*)?$/.test(low(t.slice(a, f.s))) && !/\bif\b|late|delay|penalt|deposit|advance|\b(?:first|second|each|every|per|extra|additional|insur\w*|liab\w*|damages?|option\w*)\b/.test(low(t.slice(a, b))); })());
    if (!full.length && type.type === 'contract' && !facts.some((f) => f.type === 'money' && f.role === 'total') && work.length && new Set(work.map((f) => f.value)).size === 1 && facts.every((f) => f.type !== 'money' || work.includes(f) || f.value === work[0].value || f.limit || ['unit_price', 'limit', 'penalty', 'guarantee', 'deposit', 'vat', 'part', 'stage', 'prepayment'].includes(f.role) || f.per)) for (const f of work) { f.role = 'total'; f.strong = true; f.guess = true; }
    // "AED 38 per student and year, AED 34,200 for the first year": the sum of a year beside its price for one
    const year1 = facts.filter((f) => f.type === 'money' && !f.role && !f.limit && !f.inGrid && f.value >= 100 && /^\s*\)?\s*(?:for|in) the (?:first |whole |full )?year\b/.test(low(passageOf(doc, f.at).text.slice(f.e, f.e + 40))));
    if (!full.length && type.type === 'contract' && year1.length === 1 && !facts.some((f) => f.type === 'money' && (f.role === 'total' || (f !== year1[0] && f.value > year1[0].value))) && facts.some((f) => f.type === 'money' && f.role === 'unit_price')) { year1[0].role = 'total'; year1[0].strong = true; year1[0].guess = true; }
    // "6 printers at AED 4,150 each: AED 24,900": one amount is the number times another one
    if (!full.length && type.type === 'quote') {
      const M = facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && !['vat', 'discount', 'penalty', 'guarantee'].includes(f.role));
      const Q = [...new Set(facts.filter((f) => ['number', 'count'].includes(f.type) && !f.inGrid && Number.isInteger(f.value) && f.value > 1).map((f) => f.value))];
      const whole = M.filter((t) => M.some((p) => p !== t && p.value < t.value && Q.some((q) => Math.abs(q * p.value - t.value) < 0.011 * q)));
      if (whole.length && new Set(whole.map((f) => f.value)).size === 1 && whole[0].value === Math.max(...M.map((f) => f.value))) for (const f of whole) { f.role = 'total'; f.strong = true; f.guess = true; }
    }
    // "Net offer: 81,100": the sum has its own word, or it is the sum of the amounts at the ends of the lines.
    if (type.type === 'quote' && !facts.some((f) => f.type === 'money' && f.role === 'total')) {
      const M = facts.filter((f) => ['money'].includes(f.type) && !f.inGrid && !f.limit && !['vat', 'discount', 'penalty', 'guarantee', 'deposit'].includes(f.role));
      const word = M.filter((f) => /(?:^|[\n.;؛])\s*(?:(?:the )?(?:net|whole|full|our) (?:offer|quote|price|bid)|(?:price|value|sum) of (?:the |our )?(?:offer|quote|quotation|bid)|(?:صافي|قيمه|مبلغ|سعر|مجموع|اجمالي) (?:ال)?عرض(?:نا)?)\s*(?:(?:is|هو|هي)\s*)?[:=]?\s*(?:[a-z]{3}\s*)?$/.test(low(passageOf(doc, f.at).text.slice(0, f.s))));
      const ends = new Map();
      for (const f of M) { const t = passageOf(doc, f.at).text; const line = t.slice(0, f.s).split('\n').length; const k = `${f.at}:${line}`; const l = ends.get(k) ?? []; l.push(f); ends.set(k, l); }
      const rows = [...ends.values()].filter((l) => l.length > 1 && l[l.length - 1].value >= l[0].value).map((l) => l[l.length - 1].value);
      const sum = rows.reduce((a, x) => a + x, 0);
      const whole = word.length ? word : rows.length > 1 ? M.filter((f) => Math.abs(f.value - sum) < 0.02) : [];
      if (whole.length && new Set(whole.map((f) => f.value)).size === 1) for (const f of whole) { f.role = 'total'; f.strong = true; f.guess = true; }
    }
    // "Cooling unit: 1 pc, AED 38,500 excl. VAT": the only amount of an offer is its price.
    const all = facts.filter((f) => f.type === 'money');
    if (!full.length && !facts.some((f) => f.type === 'money' && f.role === 'total') && all.length && all.every((f) => !f.role && !f.limit && !f.inGrid && f.value === all[0].value && all[0].value >= 100) && !/^\s*(?:per|each|a |\/)/.test(low(passageOf(doc, all[0].at).text.slice(all[0].e)))) for (const f of all) { f.role = 'total'; f.strong = true; f.guess = true; }
  }
  // "The yearly rent is AED 186,000" in a contract for one year is its price.
  if (type.type === 'contract' && !facts.some((f) => f.type === 'money' && ['contract_total', 'total', 'grand', 'subtotal', 'new_total'].includes(f.role)) && !sections.some((s) => s.sums.length)) {
    const YEAR_PRICE = /\b(?:annual|yearly) (?:rent|fee|price|premium|charge|amount|cost)\b[^.;\d]{0,24}$|\b(?:rent|fee|price|premium)\b[^.;\d]{0,24}\b(?:year|annum)\b[^.;\d]{0,12}$|(?:ال)?(?:ايجار|اجره|رسوم|قيمه|قسط)\S* (?:ال)?سنوي\S*[^.;\d]{0,24}$/;
    const l = facts.filter((f) => f.type === 'money' && !f.limit && [null, 'unit_price'].includes(f.role) && f.per !== 'month' && YEAR_PRICE.test(low(`${passageOf(doc, f.at).text.slice(0, f.s).trim() ? '' : labels.get(f.at) ?? ''} ${passageOf(doc, f.at).text.slice(0, f.s)}`).trim()));
    const D1 = ['start', 'end'].map((r) => [...new Set(facts.filter((f) => f.type === 'date' && f.role === r && f.iso).map((f) => f.iso))]);
    const long = facts.some((f) => f.type === 'duration' && f.whole && (f.unit === 'year' ? f.value > 1 : f.unit === 'month' && f.value > 12)) || (D1.every((x) => x.length === 1) && (Date.parse(D1[1][0]) - Date.parse(D1[0][0])) / 864e5 > 370);
    if (l.length && !long && new Set(l.map((f) => f.value)).size === 1) for (const f of l) { f.role = 'total'; f.strong = true; f.guess = true; }
  }
  // "Please approve the offer of X LLC for AED 38,500": the sum that a request asks for
  if (type.type === 'purchase_request' && !facts.some((f) => f.type === 'money' && ['contract_total', 'total', 'grand', 'subtotal'].includes(f.role)) && !sections.some((s) => s.sums.length)) {
    const asked = facts.filter((f) => f.type === 'money' && !f.role && !f.inGrid && (() => { const t = passageOf(doc, f.at).text; const [a, b] = sentenceAt(t, f.s, f.e); const lead = low(t.slice(a, f.s)); return /approv|authori[sz]|الموافقه|اعتماد|يعتمد/.test(low(t.slice(a, b))) && /(?:\bfor|\bof|\bat|amount|sum|price|بمبلغ|بقيمه|بسعر)\s*:?\s*$/.test(lead) && !facts.some((x) => x !== f && x.type === 'money' && x.at === f.at && x.s >= a && x.e <= b); })());
    if (asked.length && new Set(asked.map((f) => f.value)).size === 1) for (const f of asked) { f.role = 'total'; f.strong = true; f.guess = true; }
  }

  // "Customer: X Inc." and "Agency: Y LLC" at the top of a contract: the other side, whatever word it has
  // "paid in four equal parts of AED 12,100", "أربع دفعات قيمة كل منها 12,100"
  const PARTS_OF = /\b(?:parts?|instal?lments?|payments?|shares?|tranches|cheques|checks)\s+(?:of|at)\s*(?:[a-z]{2,4}\.?\s*)?$|(?:دفعات|اقساط|اجزاء|شيكات)[^.;؛\d]{0,30}(?:قيمه|بقيمه|مبلغ|بمبلغ|بواقع)(?: كل \S+(?: \S+)?)?\s*$/u;
  const inParts = (f) => PARTS_OF.test(low(passageOf(D, f.at).text.slice(Math.max(0, f.s - 70), f.s)));
  // "The price for one contract year is AED 21,600" in a contract for one year: the price of the contract
  if (['contract', 'order', 'purchase_order', 'quote'].includes(type.type) && !facts.some((f) => f.type === 'money' && !f.inGrid && ['contract_total', 'total', 'new_total'].includes(f.role) && f.value > 0 && !inParts(f))) {
    const ONE_YEAR = /\b(?:price|fee|cost|rent|sum|amount)s? (?:for|of) (?:one|each|every|the|a) (?:(?:contract|full|whole) )?year(?: of (?:the |this )?contract)?\s*(?:is|:|=|comes to)?\s*(?:[a-z]{2,4}\.?\s*)?$|(?:^|\s)(?:ال)?(?:سعر|قيمه|اجر|ثمن|مبلغ|تكلفه)\S* (?:ل|عن |في )?(?:ال)?(?:سنه|سنويه?)(?: (?:ال)?(?:تعاقديه|واحده|عقديه))?\s*(?:هو|هي|:)?\s*$/u;
    const l = facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && ['unit_price', null, undefined].includes(f.role) && ONE_YEAR.test(low(passageOf(D, f.at).text.slice(Math.max(0, f.s - 90), f.s))));
    const two = facts.some((f) => f.type === 'duration' && (f.whole || f.role === 'term') && (f.unit === 'year' ? f.value > 1 : f.unit === 'month' && f.value > 12));
    if (!two && l.length && new Set(l.map((f) => f.value)).size === 1) for (const f of l) { f.role = 'total'; f.strong = true; f.per = undefined; }
  }
  // "With 5% VAT (AED 1,080) it is AED 22,680", "وتبلغ مع ضريبة القيمة المضافة (1,800 درهم) 37,800 درهم": the sum with VAT
  const AFTER_TAX = /(?:\b(?:with|incl\w*|plus|after adding|together with) (?:the )?(?:\d+(?:\.\d+)?\s?% )?(?:vat|tax)\b|(?:^|\s)(?:مع|بعد|شامل\S*|باضافه|متضمن\S*) (?:احتساب |اضافه )?(?:ال)?ضريبه)/gu;
  for (const f of facts) {
    if (f.type !== 'money' || f.inGrid || f.role || f.limit || f.per) continue;
    const t = passageOf(D, f.at).text;
    const a = sentenceAt(t, f.s, f.e)[0];
    const lead = low(t.slice(a, f.s));
    const m = [...lead.matchAll(AFTER_TAX)].pop();
    const mid = facts.filter((x) => x.type === 'money' && x.at === f.at && x.s >= a + (m?.index ?? 0) && x.e <= f.s);
    if (m && lead.length === f.s - a && mid.length === 1 && mid[0].role === 'vat' && mid[0].value < f.value && /[)\s](?:it is|is|it comes to|that is|that makes|it makes|the (?:price|sum|total|amount|fee) is|=)?\s*(?:[a-z]{2,4}\.?\s*)?$/.test(lead.slice(m.index)) && !/\b(?:and|or)\b/.test(lead.slice(m.index))) { f.role = 'grand'; f.strong = true; f.vat = 'incl'; }
  }
  // "paid in four equal parts of AED 12,100 plus VAT", "أربع دفعات قيمة كل منها 12,100": one part, beside the whole price
  for (const f of facts) {
    if (f.type === 'money' && !f.inGrid && !f.limit && inParts(f)) f.equal = true;
    if (f.type !== 'money' || f.inGrid || !['total', 'contract_total', 'grand', 'vat'].includes(f.role) || !inParts(f)) continue;
    if (facts.some((x) => x !== f && x.type === 'money' && ['total', 'contract_total', 'grand', 'subtotal'].includes(x.role) && x.value > f.value * 1.3)) { f.role = 'stage'; f.vat = undefined; }
  }
  // "From 100 pieces the price of a cartridge is AED 35", "عند طلب 50 كرسيا او اكثر يصبح السعر 220": a price that depends on the number
  const FROM_N = /\b(?:from|above|over|more than|at least|or more|if|when|starting (?:at|from))\b[^.;]{0,30}\d[^.;]{0,90}\b(?:price|cost|rate)\b|(?:بلغ\S*|تجاوز\S*|زاد\S*|اكثر من|عند (?:طلب|شراء)|ابتداء من)[^.;؛]{0,40}\d[^.;؛]{0,90}(?:^|\s)(?:ال)?سعر/u;
  for (const f of facts) {
    if (f.type !== 'money' || f.inGrid || !['total', 'contract_total', 'new_total', null, undefined].includes(f.role)) continue;
    const t = passageOf(D, f.at).text;
    const lead = low(t.slice(sentenceAt(t, f.s, f.e)[0], f.s));
    if (FROM_N.test(lead) && facts.some((x) => ['count', 'number'].includes(x.type) && x.at === f.at && x.e <= f.s && x.value > 1 && x.s >= sentenceAt(t, f.s, f.e)[0])) { f.role = 'unit_price'; f.strong = true; f.tier = true; }
  }
  // "Item | AED" without quantities, sums and a total: the amounts of such a list are the prices of one unit.
  if (['contract', 'price_schedule', 'quote'].includes(type.type) && !facts.some((f) => f.type === 'money' && ['total', 'contract_total', 'new_total', 'grand', 'subtotal'].includes(f.role))) {
    const L = sections.filter((s) => s.kind === 'items');
    const s = L.length === 1 ? L[0] : null;
    if (s && s.at.amount >= 0 && s.at.price < 0 && s.at.qty < 0 && !s.sums.length && s.lines.filter((l) => l.amount && l.desc).length > 1 && /\bprices\b|\brates\b|price list|(?:ال)?اسعار/.test(bodyText)) {
      const g = passageOf(D, D.tables.find((t) => t.id === s.table)?.rows[s.head]?.[s.at.amount]);
      if (g && headKind(g.text, true) === 'amount') { s.at = { ...s.at, price: s.at.amount, amount: -1 }; for (const l of s.lines) if (l.amount) { l.price = l.amount; l.amount = null; } }
    }
  }
  // The same price in the list: "Pool salt | 24.00", and "From 80 bags the price of pool salt is AED 21".
  for (const f of facts.filter((x) => x.tier)) {
    const t = passageOf(D, f.at).text;
    const [a, b] = sentenceAt(t, f.s, f.e);
    const own = new Set(fold(t.slice(a, b)).split(' '));
    const n = facts.filter((x) => ['count', 'number'].includes(x.type) && x.at === f.at && x.e <= f.s && x.s >= a && x.value > 1).pop();
    const L = sections.filter((s) => s.kind === 'items' && s.at.qty < 0).flatMap((s) => s.lines.filter((l) => l.price && l.desc && !l.prices).map((l) => ({ l, hits: fold(l.desc).split(' ').filter((w) => w.length > 2 && !/\d/.test(w) && own.has(w)).length })));
    const best = Math.max(0, ...L.map((x) => x.hits));
    const mine = L.filter((x) => x.hits === best);
    if (n && best && mine.length === 1) mine[0].l.prices = [{ ...mine[0].l.price, label: '' }, { value: f.value, currency: f.currency, at: f.at, label: `${/\b(?:over|above|more than|exceeds?)\b|اكثر من|تجاوز|زاد/.test(low(t.slice(a, n.s))) ? 'over ' : ''}${n.value}` }];
  }
  // "AED 160 for each room and AED 900 for the restaurant": the second amount is the price of a part, not of everything
  for (const f of facts) {
    if (f.type !== 'money' || !['total', 'contract_total'].includes(f.role) || f.inGrid) continue;
    const t = passageOf(D, f.at).text;
    const p = facts.filter((x) => x.type === 'money' && x.at === f.at && x.e <= f.s && x.role === 'unit_price').pop();
    if (p && /^\s*(?:for|per|a|an|each|لكل|عن كل)\b[^.;:\d]{2,40}(?:,|\band\b|و)\s*(?:[a-z]{3}\s*)?$|^\s*(?:لكل|عن كل)[^.;:\d]{2,40}$/.test(low(t.slice(p.e, f.s))) && /^\s*\)?\s*(?:for the\b|for an?\b|عن ال|لل)(?!\s?(?:whole|total|full|entire|first|next|(?:\S+ )?(?:years?|terms?|contract|period|works?|months?|weeks?|days?|quarters?|season)\b|all\b|\d|سنه|عام|مده|فتره|عقد|شهر))/.test(low(t.slice(f.e, f.e + 40)))) { f.role = 'unit_price'; f.strong = true; }
  }
  // "The Fund gives AED 180,000 for the project": the money of a grant is the sum of the contract
  if (['contract', 'order'].includes(type.type) && !facts.some((f) => f.type === 'money' && ['total', 'contract_total', 'grand', 'new_total'].includes(f.role))) {
    const l = facts.filter((f) => f.type === 'money' && !f.role && !f.limit && !f.inGrid && /\b(?:gives?|grants?|donates?|awards?|provides?|contributes?|lends?|sponsors? [^.;]{0,40} with|grant of|loan of|donation of|sponsorship of)\s*(?:the \S+\s+)?(?:up to )?(?:[a-z]{3}\s*)?$|(?:(?:ي|ت)منح|(?:ي|ت)قدم|منحه|قرض|تبرع|(?:ي|ت)قرض)[^.;،\d]{0,40}$/.test(low(passageOf(D, f.at).text.slice(Math.max(0, f.s - 90), f.s))));
    if (new Set(l.map((f) => f.value)).size === 1 && !facts.some((f) => f.type === 'money' && f.value > l[0].value)) for (const f of l) { f.role = 'total'; f.strong = true; }
  }
  if (type.type === 'contract' && !parties.some((x) => ['party1', 'party2'].includes(x.role)) && new Set(parties.map((x) => x.role)).size === 1) {
    const have = parties[0].role;
    for (const g of doc.passages.filter((x) => x.part === 'body' && !x.table && x.text.trim()).slice(0, 10)) {
      const m = /^\s*(\p{L}[\p{L} ]{2,24})\s*:\s*([^,،;\n]{3,80}?(?:\s(?:LLC|L\.L\.C\.?|FZE|FZCO|FZC|DMCC|Ltd\.?|Limited|Inc\.?|Est\.?|GmbH|Company|Co\.?)))(?![\p{L}])/u.exec(g.text) ?? /^\s*(\p{L}[\p{L} ]{2,24})\s*:\s*((?:شركة|مؤسسة|مكتب|مركز)\s[^,،;\n(]{3,60})/u.exec(g.text);
      if (!m || parties.some((x) => x.at === g.id) || /bank|project|address|place|guarant|insur|بنك|مشروع|عنوان|مكان|ضامن/.test(low(m[1]))) continue;
      const s = m.index + m[0].length - m[2].length;
      parties.push({ role: have === 'buyer' ? 'supplier' : 'buyer', name: m[2].trim(), s, e: s + m[2].trim().length, at: g.id, lang: g.lang, labelled: true });
      break;
    }
  }
  // "From: Colour Yard Paints LLC", "To: Hilltop Primary School" on an offer, a bill or an order
  if (['quote', 'invoice', 'credit_note', 'purchase_order', 'order', 'delivery_note'].includes(type.type) && !doc.bilingual && !parties.some((x) => ['buyer', 'supplier'].includes(x.role))) {
    const got = [];
    for (const g of doc.passages.filter((x) => x.part === 'body' && !x.table && x.text.trim()).slice(0, 10)) for (const m of g.text.matchAll(/(?:^|\n)[ \t]*(from|to|for|من|الى|إلى)[ \t]*:?[ \t]+([^\n@:]{4,70})/giu)) {
      const w = low(m[1]);
      const cut = m[2].search(/[,،;(]|\s{2}|\.\s/);
      const name = (cut > 3 ? m[2].slice(0, cut) : m[2]).trim();
      const colon = /:\s*$/.test(m[0].slice(0, m[0].length - m[2].length));
      if (!orgLike(name) || /\d/.test(name) || (!colon && (!/^for$/.test(w) || got.some((x) => x.to)))) continue;
      const s = m.index + m[0].length - m[2].length + m[2].indexOf(name);
      got.push({ to: !/^(?:from|من)$/.test(w), name, s, e: s + name.length, at: g.id, lang: g.lang });
    }
    const asks = ['purchase_order', 'order'].includes(type.type);
    for (const to of [false, true]) { const l = got.filter((x) => x.to === to); if (new Set(l.map((x) => fold(x.name))).size === 1) { const { to: _, ...x } = l[0]; parties.push({ role: to !== asks ? 'buyer' : 'supplier', ...x, labelled: true }); } }
  }
  // "Between Villa Community Al Reem (the Community) and Green Hands Gardens LLC (the Gardener)": who pays is the buyer.
  if (type.type === 'contract' && !parties.length) {
    const two = between(D).filter((x) => !/^(?:the )?(?:contract|agreement|project|parties|العقد|الاتفاقيه|المشروع)$/.test(low(x.word)));
    if (two.length === 2 && two[0].at === two[1].at && low(two[0].word) !== low(two[1].word)) {
      const text = doc.passages.map((g) => low(g.text)).join('\n');
      const pays = (w) => new RegExp(`(?<!\\p{L})(?:the )?${w}\\s+(?:(?:shall|will|must) )?pays?(?!\\p{L})|(?<!\\p{L})(?:ي|ت)(?:دفع|سدد)\\s+${w}(?!\\p{L})`, 'u').test(text);
      const [a, b] = two.map((x) => pays(low(x.word).replace(/[^\p{L} ]/gu, '')));
      two.forEach((x, i) => parties.push({ role: a === b ? `party${i + 1}` : (i ? b : a) ? 'buyer' : 'supplier', name: x.name, s: x.s, e: x.e, at: x.at, lang: passageOf(D, x.at)?.lang, labelled: true }));
    }
  }
  // "Contractor: A. Supplier: B." In a subcontract the contractor is the one who buys.
  for (const ar of [false, true]) {
    const names = parties.filter((x) => x.role === 'supplier' && /[\u0621-\u064A]/.test(x.name) === ar).map((x) => x.name);
    if (new Set(names).size === 2 && !parties.some((x) => x.role === 'buyer' && /[\u0621-\u064A]/.test(x.name) === ar)) for (const x of parties) if (x.name === names[0]) x.role = 'buyer';
  }

  // Names that stand in the document without a label: a letterhead is matched later against the parties of the contract.
  if (type.type === 'delivery_note' && !sections.some((s) => s.kind === 'items')) { const s = goodsInText(doc); if (s) sections.push(s); }
  // "The price is AED 41,475. It includes VAT at 5%.": the next sentence speaks of the sum before it.
  for (const f of facts) {
    if (f.type !== 'money' || f.vat || f.inGrid || f.limit || !['total', 'contract_total', 'grand', 'new_total', 'subtotal', 'total_or_amount'].includes(f.role)) continue;
    const g = doc.passages.find((x) => x.id === f.at);
    const m = g && NEXT_VAT.exec(low(g.text.slice(f.e)));
    if (m && !facts.some((x) => x.type === 'money' && x.at === f.at && x.s >= f.e && x.s < f.e + m.index + 2 && x.form !== 'words')) f.vat = vatIn(m[1]);
  }
  // "The total price is AED 10,000: the design AED 4,000 and the print AED 6,000": the sums after the colon are parts
  for (const f of facts) {
    if (f.type !== 'money' || f.inGrid || f.per || !['total', 'contract_total', 'grand', 'subtotal'].includes(f.role)) continue;
    const g = doc.passages.find((x) => x.id === f.at);
    if (!g) continue;
    const stop = g.text.slice(f.e).search(/[.;؛](?=\s|$)|\n/);
    const next = facts.filter((x) => x !== f && x.type === 'money' && x.at === f.at && !x.inGrid && x.form !== 'words' && x.s >= f.e && (stop < 0 || x.s < f.e + stop)).sort((x, y) => x.s - y.s);
    if (next.length < 2 || next.some((x) => x.value >= f.value) || !/^\s*(?:\([^)]{0,40}\)|[\p{L} ]{0,24})\s*:/u.test(g.text.slice(f.e, next[0].s))) continue;
    for (const x of next) if (['total', 'contract_total', 'grand', 'subtotal'].includes(x.role)) { x.role = null; x.strong = false; }
  }
  const out = { ...doc, type: type.type, typeSure: type.sure, typeReason: type.reason, typeAt: type.at, label: type.label ?? null, currency, vatBasis, facts, sections, pairs, parties, refs, people, approvers, unread, blanks: blanksIn(D, parties), bilingual: Object.values(tableOf).some((t) => t.bilingual) || twoLanguages(doc) };
  // "within 4 weeks from the date of the contract, but not later than 12 July 2027": the last day, not the day of the paper
  for (const f of facts) if (f.type === 'date' && f.role === 'issue' && /(?:not later than|no later than|at the latest(?: on)?|\bby|\bbefore|\buntil|في موعد اقصاه|حتي|قبل)\s*$/.test(low(doc.passages.find((x) => x.id === f.at)?.text.slice(0, f.s) ?? ''))) { f.role = /deliver|install|assembl|complet|finish|ready|تسليم|يسلم|توريد|انجاز|تركيب/.test(low(doc.passages.find((x) => x.id === f.at).text.slice(0, f.s))) ? 'delivery' : null; f.strong = !!f.role; }
  // "The cost must stay under AED 40,000 a year"
  for (const f of facts) if (f.type === 'money' && !f.inGrid && !f.limit && /\b(?:must|may|should|shall|has to|have to) (?:only )?(?:stay|remain|be|keep) (?:under|below|within)(?: the limit of)?\s*(?:[a-z]{3}\s*)?$/.test(low(doc.passages.find((x) => x.id === f.at)?.text.slice(Math.max(0, f.s - 60), f.s) ?? ''))) { f.limit = 'max'; f.role = 'limit'; }
  // "The price is AED 21,000 for six hours. Food is AED 6,660. All together AED 27,660": the last one is the total
  // "The monthly amount is not more than AED 6,000": a limit, also for a price of one month
  for (const f of facts) if (f.type === 'money' && f.per && !f.inGrid && !f.limit && /(?:\bnot (?:be )?more than|\bno more than|\bnot exceed|\bat most|\bup to|(?:^|\s)(?:لا|الا|لن) (?:ي|ت)(?:زيد|تجاوز)(?:\s[^.؛،]{0,40})?(?:\s(?:عن|علي))?)\s*(?:[a-z]{3}\s*)?$/.test(low(doc.passages.find((x) => x.id === f.at)?.text.slice(Math.max(0, f.s - 70), f.s) ?? ''))) { f.limit = 'max'; f.role = 'limit'; }
  // "Net AED 5,970, VAT 5% AED 298.50, total AED 6,268.50": the sums tell which one has the tax
  for (const v of facts.filter((f) => f.type === 'money' && f.role === 'vat' && !f.inGrid && f.value > 0)) {
    const l = facts.filter((f) => f.type === 'money' && f.at === v.at && f !== v && !f.limit && f.form !== 'words');
    for (const t of l) { const n = l.find((f) => f !== t && Math.abs(f.value + v.value - t.value) < 0.02); if (n && !t.vat && !n.vat) { t.vat = 'incl'; n.vat = 'excl'; } }
  }
  const all9 = facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && /\b(?:all together|altogether|in all|together)\s*(?:is|are|this is|it is|that is|:)?\s*(?:[a-z]{3}\s*)?$/.test(low(doc.passages.find((x) => x.id === f.at)?.text.slice(Math.max(0, f.s - 40), f.s) ?? '')));
  if (all9.length === 1 && ['contract', 'purchase_order', 'order', 'quote'].includes(type.type)) {
    const [t9, i9] = [all9[0], facts.indexOf(all9[0])];
    const less = facts.slice(0, i9).filter((f) => f.type === 'money' && !f.inGrid && ['total', 'contract_total'].includes(f.role) && f.value < t9.value && (f.at !== t9.at || /[.;؛]\s/.test(doc.passages.find((x) => x.id === f.at).text.slice(f.e, t9.s))));
    if (less.length && !facts.slice(i9 + 1).some((f) => f.type === 'money' && f.role === 'total')) { for (const f of less) { f.role = null; f.strong = false; f.partly = true; } t9.role = 'total'; t9.strong = true; }
    // "Hood AED 7,800, fan AED 2,350. Together AED 10,150": no other sum is called the price
    else if (!t9.role && !facts.some((f) => f.type === 'money' && ['total', 'contract_total', 'grand'].includes(f.role)) && !doc.sections?.some((s) => s.sums?.length) && facts.slice(0, i9).filter((f) => f.type === 'money' && f.value < t9.value).length > 1 && !facts.some((f) => f.type === 'money' && !f.inGrid && f.value > t9.value)) { t9.role = 'total'; t9.strong = true; }
  }
  // "You have 5 years of experience", "chairs that are 9 years old": not a time of the contract
  for (const f of facts) if (f.type === 'duration' && /^\s*\)?\s*(?:years? |months? |سنوات |سنه )?(?:of (?:\w+ )?experience|(?:\w+ )?experience\b|old\b|of age\b|in (?:this |the )?(?:business|trade|market)|(?:من )?(?:ال)?خبره)/.test(low(doc.passages.find((x) => x.id === f.at)?.text.slice(f.e, f.e + 40) ?? ''))) { f.role = null; f.soft = true; f.whole = false; f.person = true; }
  // "Hours | 48 per week" in a table of two columns
  for (const t of doc.tables) for (const row of t.rows) {
    if (row.length !== 2 || !row[0] || !row[1]) continue;
    const [h, g] = row.map((id) => doc.passages.find((x) => x.id === id));
    if (!h || !g || !/^(?:working |weekly |daily )?(?:hours|time)(?: of work)?$|^(?:ال)?ساعات(?: (?:ال)?عمل)?$/.test(low(h.text).trim())) continue;
    const m = /^\s*(\d{1,2})\s*(?:(?:hours? )?(?:per|a|each) (?:week|day)|(?:ساعه )?(?:في )?(?:ال)?(?:اسبوع\p{L}*|يوم\p{L}*))\s*$/u.exec(low(g.text));
    if (!m || facts.some((x) => x.at === g.id && x.type === 'duration')) continue;
    const s1 = g.text.indexOf(m[1]);
    if (s1 >= 0) facts.push({ type: 'duration', file: doc.file, at: g.id, s: s1, e: s1 + m[1].length, lang: g.lang, form: 'figures', value: Number(m[1]), unit: 'hour', role: null, strong: false, inGrid: false, part: g.part, core: [s1, s1 + m[1].length], id: `f${facts.length + 1}h` });
  }
  // "Article 4. Warranty" and under it "24 months for the chairs, 12 months for the lamps"
  for (const f of facts) {
    if (f.type !== 'duration' || (f.role && f.role !== 'term') || f.inGrid || !['month', 'year'].includes(f.unit)) continue;
    const i = doc.passages.findIndex((x) => x.id === f.at);
    const [top, g] = [doc.passages[i - 1], doc.passages[i]];
    if (top && !top.table && !g.table && /^\s*(?:(?:article|clause|section|البند|الماده)?\s*\(?[\d.]{0,5}[.):]*\s*)?(?:the )?(?:warranty|guarantee|(?:ال)?(?:ضمان|كفاله))\s*[.:]?\s*$/.test(low(top.text)) && !/\bwithin\b|\bafter\b|خلال|بعد/.test(low(g.text.slice(Math.max(0, f.s - 14), f.s)))) { f.role = 'warranty'; f.whole = false; }
  }
  // "3. Payment" and under it "40% in advance, 60% (AED 21,117) within 10 days after the delivery": the title says that the days are for the payment
  for (const f of facts) {
    if (f.type !== 'duration' || f.role || f.inGrid || !['day', 'week'].includes(f.unit)) continue;
    const i = doc.passages.findIndex((x) => x.id === f.at);
    const g = doc.passages[i];
    const top = doc.passages[i - 1];
    if (!top || top.table || g.table || !/^\s*(?:(?:article|clause|section|البند|الماده)?\s*\(?[\d.]{1,5}[.):]*\s*)?(?:(?:terms? of |the )?payments?(?: terms?)?|price and payment|(?:شروط |طريقه )?(?:ال)?(?:دفع|سداد)(?: و(?:ال)?سداد)?)\s*[.:]?\s*$/.test(low(top.text))) continue;
    const near1 = low(g.text.slice(Math.max(0, f.s - 90), f.s)).split(/[.;؛]\s/).pop();
    if (/(?:%|aed|usd|eur|sar|درهم|balance|\brest\b|remain\w*|باقي)[^;]{0,30}(?:within|in|after|خلال|بعد)?\s*$/.test(near1) && !/retention|retain|deposit|\blate\b|delay|refund|محتجز|تاخ/.test(near1) && /^\s*\)?\s*(?:after|from|of|following|من|بعد)(?!\p{L})/u.test(low(g.text.slice(f.e, f.e + 30)))) f.role = 'payment_days';
  }
  out.list = peopleList(out);
  out.number = ownNumber(out);
  // "No. OB/918 of 21 October 2027" at the top: the date after the own number is the date of the document.
  if (out.number) for (const f of facts) if (f.role === 'ref_date' && f.at === out.number.at && f.refCode === out.number.code) f.role = 'issue';
  // "to Contract SP-27, dated 25 January 2027" on a paper without another date: after a comma it is the date of this paper.
  if (['amendment', 'annex', 'record', 'delivery_note', 'invoice'].includes(out.type) && !facts.some((f) => f.type === 'date' && ['issue', 'signed'].includes(f.role) && f.part !== 'footer')) {
    const f = facts.find((x) => x.role === 'ref_date' && doc.passages.filter((g) => g.part === 'body' && g.text.trim()).slice(0, 5).some((g) => g.id === x.at && /[,،]\s*(?:dated|date|بتاريخ|المورخ\S*)?\s*$/.test(low(g.text.slice(0, x.s)))));
    if (f) f.role = 'issue';
  }
  // "in total USD 6,000 for the interpreters", "USD 1,950 for the booths", "The Client pays USD 7,950": the sum that is paid is the price
  if (['contract', 'purchase_order', 'order'].includes(type.type) && !sections.some((s) => s.kind === 'items' && s.sums?.length)) {
    const T = facts.filter((f) => f.type === 'money' && f.role === 'total' && !f.inGrid && !f.limit && f.form !== 'words');
    const rest = facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && !f.per && f.form !== 'words' && f.value > 0 && [null, undefined, 'part'].includes(f.role));
    if (T.length && new Set(T.map((f) => f.value)).size === 1) {
      const paid = rest.find((p) => p.value > T[0].value && /\b(?:pays?|to pay|is paid|total|price)\b[^.;]{0,40}$|(?:^|\s)(?:ي|ت)دفع[^.;]{0,40}$/.test(low(passageOf(doc, p.at).text.slice(0, p.s))) && rest.some((q) => q !== p && Math.abs(q.value + T[0].value - p.value) < 0.02 && !facts.some((c) => c.type === 'percent' && Math.abs(T[0].value * c.value / 100 - q.value) < 0.02)));
      // "The Client pays AED 3,800" with parts of 2,400 and 900: the sum may be wrong, but it is still the one that is paid
      const parts9 = (p) => T[0].value + rest.filter((q) => q !== p).reduce((s, q) => s + q.value, 0);
      const alone = paid || facts.some((c) => c.type === 'percent' && rest.some((q) => Math.abs(T[0].value * c.value / 100 - q.value) < 0.02)) ? null : rest.find((p) => p.value > T[0].value && rest.length === 2 && rest.every((q) => q.value <= p.value) && Math.abs(p.value / T[0].value - 1.05) > 0.002 && parts9(p) > p.value * 0.7 && parts9(p) < p.value * 1.4 && (() => { const t = low(passageOf(doc, p.at).text); return /\b(?:pays?|to pay)\s+(?:[a-z]{3}\s*)?$|(?:^|\s)(?:ي|ت)دفع(?: \S+){0,2}\s*$/.test(t.slice(0, p.s)) && !/deposit|advance|penalt|\bif\b|\blate\b|instal|first|عربون|تامين|مقدم|غرام|اذا/.test(t); })());
      if (alone) out.paidFrom = { whole: alone, parts: [T[0], rest.find((q) => q !== alone)] };
      if (alone) { for (const f of T) { f.role = 'part'; f.strong = false; } alone.role = 'total'; alone.strong = true; }
      if (paid) { for (const f of T) { f.role = 'part'; f.strong = false; } paid.role = 'total'; paid.strong = true; }
    }
  }
  // "Event | Yearly dinner", "Date | 18 February 2027", "Time | 19:00", "Room | Al Safa Hall": this is the day of the event, not the date of the paper.
  for (const f of facts) {
    if (f.type !== 'date' || f.role !== 'issue' || !f.iso || !labels.get(f.at)) continue;
    const l = low(labels.get(f.at)).trim();
    const own = /^(?:date|day) (?:of|for) (?:the )?(?:event|function|party|dinner|lunch|wedding|conference|workshop|ceremony|trip|visit|show|concert|training|course|meeting|booking|celebration|exhibition)s?$|^(?:event|function|party|dinner|wedding|conference|workshop|ceremony|trip|show|concert|training|booking) (?:date|day)$|^(?:ال)?(?:تاريخ|يوم) (?:ال)?(?:فعاليه|حفل|حفله|مناسبه|موتمر|ورشه|رحله|دوره|زفاف|عشاء|حجز)$/.test(l);
    const t = own ? null : doc.tables.find((x) => x.rows.some((r) => r.includes(f.at)));
    const near1 = t && /^(?:date|day|(?:ال)?(?:تاريخ|يوم))$/.test(l) ? t.rows.map((r) => low(labels.get(r.filter(Boolean)[1]) ?? '').trim()) : [];
    const kind = near1.some((x) => /^(?:(?:name|type|kind) of (?:the )?)?(?:event|occasion|function)(?: name| type)?$|^(?:ال)?(?:(?:اسم|نوع) (?:ال)?)?(?:فعاليه|مناسبه|حفل)$/.test(x));
    const more = near1.filter((x) => /^(?:time|times|hours|start time|start|from|room|hall|venue|place|location|(?:.{0,20} )?number of (?:guests|people|persons|participants)|guests|menu|set-?up|layout)$|^(?:ال)?(?:وقت|ساعه|قاعه|مكان|موقع|عدد (?:ال)?(?:ضيوف|حضور|اشخاص|مدعوين)|قايمه)$/.test(x)).length;
    if (own || (kind && more) || more > 2) { f.role = null; f.strong = false; f.event = true; }
  }
  out.issued = facts.find((f) => f.type === 'date' && f.role === 'issue' && !f.partial && !f.hijri && f.part !== 'footer') ?? facts.find((f) => f.type === 'date' && f.role === 'signed' && !f.partial) ?? null;
  // "ORDER No. 41" and a line that is only a date under it: the date of the paper.
  if (!out.issued) {
    const body = doc.passages.filter((g) => g.part === 'body' && g.text.trim());
    const grid = body.findIndex((g) => g.table);
    const top = body.slice(0, grid > 0 ? Math.min(grid, 8) : 8);
    const f = facts.find((x) => x.type === 'date' && !x.role && !x.partial && !x.hijri && (x.iso || x.alts) && top.some((g) => g.id === x.at && !g.table && (() => { const a = g.text.lastIndexOf('\n', x.s - 1) + 1; const b = (g.text + '\n').indexOf('\n', x.e); return /^[\p{L} .,&'’()-]{0,45}$/u.test(g.text.slice(a, x.s)) && /^[\s.,]*$/.test(g.text.slice(x.e, b)); })()));
    // A line that is nothing but a date, and the other dates stand inside sentences
    const bare = (x) => { const g = top.find((y) => y.id === x.at && !y.table); return !!g && /^\s*$/.test(g.text.slice(0, x.s)) && /^[\s.,]*$/.test(g.text.slice(x.e)); };
    const free = facts.filter((x) => x.type === 'date' && !x.role && top.some((g) => g.id === x.at));
    if (f && (free.length === 1 || (bare(f) && free.filter(bare).length === 1))) { f.role = 'issue'; out.issued = f; }
  }
  return out;
}

// The words around a percent or a period in a rule: "not more than", "at least", "above 20% are not allowed".
export function limitOf(before, after) {
  // "not earlier than 30 days after the invoice", "no later than 45 days"
  if (/(?:not|no|never) (?:earlier|sooner) than\s*$|not before\s*$|ليس قبل\s*$|لا (?:ي|ت)\p{L}+ قبل\s*$/u.test(before)) return 'min';
  if (/(?:not|no) later than\s*$|(?:في )?موعد اقصاه\s*$/.test(before)) return 'max';
  if (/\b(?:not|never|no)\b(?: [\p{L}-]+){0,3} (?:more|higher|greater|longer|bigger|larger|above|over|beyond)(?: than)?\s*$|\bno\b(?: [\p{L}-]+){1,4} (?:may|can|shall|must|will|should) (?:be (?:more|higher|greater|longer|larger) than|exceed|be (?:above|over))\s*$|(?:لا|الا|لن|عدم) (?:ي|ت)?(?:زيد|تجاوز|تعدي|زياده)\S*[^.%]{0,60}(?:عن|علي)\s*$|الحد الاعلي[^.%]{0,50}$/u.test(before)) return 'max';
  if (/\b(?:not|never|no)\b(?: [\p{L}-]+){0,3} (?:less|lower|shorter|smaller|below|under|fewer)(?: than)?\s*$|(?:لا|الا|لن|عدم) (?:ي|ت)قل\S*[^.%]{0,60}عن\s*$/u.test(before)) return 'min';
  if (/\b(?:must|may|should|shall|has to|have to) (?:only )?(?:stay|remain|be|keep) (?:under|below|within)(?: the limit of)?\s*(?:[a-z]{3}\s*)?$|(?:^|\s)(?:يجب|علي) (?:ان )?[^.؛]{0,40}(?:دون|تحت)\s*$/.test(before)) return 'max';
  if (/(?:not (?:to )?exceed\w*|may not be (?:more|higher|greater|longer) than|not (?:be )?(?:more|higher|greater|longer|above|over) (?:than)?|no (?:more|longer|higher) than|at most|up to|\bmax(?:imum)?\b\.?(?: of)?|limited to|limit(?: is| of)?|لا يتجاوز|لا تتجاوز|الا (?:ي|ت)(?:تجاوز|زيد)|لا يجوز ان (?:ي|ت)(?:تجاوز|زيد)|لا يزيد علي|لا يزيد عن|لا تزيد عن|لا تزيد علي|بحد اقصي|الحد الاقصي|حد اقصي)[^.%]{0,40}$/.test(before)) return 'max';
  if (/(?:at least|not (?:be )?(?:less|shorter|lower|below|under) (?:than)?|no (?:less|shorter|lower) than|\bmin(?:imum)?\b\.?(?: of)?|لا يقل عن|لا تقل عن|الا (?:ي|ت)قل عن|بحد ادني|الحد الادني|حد ادني)[^.%]{0,40}$/.test(before)) return 'min';
  const no = /^[^.;]{0,60}?(?:(?:is|are) (?:not|never) (?:allowed|permitted|accepted|possible)|(?:is|are) (?:prohibited|forbidden|refused)|(?:must|may|shall|can) not|not allowed|غير (?:مسموح|جايز|مقبول)|(?:ممنوع|محظور))|^[^.;]{0,40}?(?:needs?|requires?|must be approved|يحتاج|تحتاج|يتطلب|تتطلب)/;
  if (/(?:above|over|more than|exceeding|higher than|greater than|longer than|تزيد (?:عن|علي)|يزيد (?:عن|علي)|تتجاوز|يتجاوز|اكثر من|فوق)\s*$/.test(before) && (no.test(after) || /(?:^|\s)(?:no|not allowed|forbidden|prohibited|يمنع|يحظر|لا يجوز|لا يسمح|لا تقبل|لا يقبل)\s/.test(before))) return 'max';
  if (/(?:below|under|less than|shorter than|lower than|تقل عن|يقل عن|اقل من)\s*$/.test(before) && (no.test(after) || /(?:^|\s)(?:no|يمنع|يحظر|لا يجوز|لا يسمح|لا تقبل|لا يقبل)\s/.test(before))) return 'min';
  if (/(?:\bbelow|\bunder)[^.%]{0,40}$/.test(before)) return 'max';
  after = after.replace(/^\s*(?:(?:per|a|each|every|for each|for every) (?:started |full |calendar |working )?[a-z]+|عن كل \p{L}+|لكل \p{L}+|في ال\p{L}+)(?=\s)/u, '');
  if (/^[^.;]{0,24}?\bat the latest\b/.test(after)) return 'max';
  if (/^[^.;]{0,24}?\bat the earliest\b/.test(after)) return 'min';
  if (/^\s*(?:(?:or|and) (?:less|shorter|fewer|earlier|below)\b|maximum|max\b|at most|كحد اقصي|(?:او|ف)\s?اقل)/.test(after)) return 'max';
  if (/^\s*(?:(?:or|and) (?:more|longer|higher|later|over|above)\b|at least|minimum|min\b|كحد ادني|(?:او|ف)\s?اكثر)/.test(after)) return 'min';
  return null;
}

// Goods in the lines of a text file: "21 x Monitor 24 inch", "Monitor 24 inch: 21 pcs", "- Monitor - 21".
const COUNT_FIRST = /^\s*(?:[-*•]\s*|\d{1,2}[.)]\s+)?(\d{1,3}(?:,\d{3})+|\d{1,5})\s*(?:(?:x|×|\*)\s*|(?:pcs|pieces?|units?|nos?|sets?|boxes|قطعه|قطع|وحده|وحدات)\b\.?\s*(?:of\s+|من\s+)?|\s)(\p{L}[^:;]{2,80}?)\s*\.?$/iu;
const COUNT_LAST = /^\s*(?:[-*•]\s*|\d{1,2}[.)]\s+)?(\p{L}.{2,80}?)\s*(?:[:|\t–—x×]|,(?!\d)|\s-)\s*(\d{1,3}(?:,\d{3})+|\d{1,5})\s*(?:pcs|pieces?|units?|nos?|ea|sets?|boxes|قطعه|قطع|وحده|وحدات)?\.?\s*(?:delivered|received)?\.?$/iu;
const NOT_GOODS = /\b(?:date|no|number|note|contract|order|invoice|tel|phone|page|total|vehicle|box|ref|time|address|p\.?o)\b|تاريخ|رقم|هاتف|العقد|المجموع/i;
function goodsInText(doc) {
  const lines = [];
  for (const g of doc.passages) {
    if (g.table || g.part !== 'body' || g.text.includes('\n')) continue;
    const N = normal(g.text);
    if (findValues(g.text).some((v) => ['date', 'money', 'percent', 'phone', 'time'].includes(v.type))) continue;
    const a = COUNT_FIRST.exec(N.n);
    const b = a ? null : COUNT_LAST.exec(N.n);
    if (!a && !b) continue;
    const [qty, desc] = a ? [a[1], a[2]] : [b[2], b[1]];
    if (NOT_GOODS.test(low(desc)) || desc.split(/\s+/).length > 10) continue;
    const i = N.n.indexOf(desc);
    const [s, e] = N.span(i, i + desc.length);
    lines.push({ r: lines.length, cancelled: false, desc: g.text.slice(s, e), code: '', descAt: g.id, lead: g.text, qtyDelivered: { value: Number(qty.replace(/,/g, '')), at: g.id }, name: '', nameAt: null, pid: '', pidAt: null, cells: 1 });
  }
  if (!lines.length) return null;
  const none = Object.fromEntries(['no', 'code', 'desc', 'qty', 'qtyOld', 'qtyNew', 'qtyDelta', 'qtyOrdered', 'qtyDelivered', 'price', 'amount', 'vat', 'incl', 'discount', 'share', 'name', 'pid', 'status', 'approver', 'date'].map((k) => [k, -1]));
  return { table: null, kind: 'items', head: -1, cols: {}, at: none, lines, sums: [] };
}

// Which columns hold English and Arabic text of the same clauses. null when the table is not such a table.
export function bilingualColumns(doc, t) {
  const score = {};
  let rows = 0;
  let chars = 0;
  let longest = 0;
  for (const row of t.rows) {
    const cells = row.map((id, c) => [c, id ? passageOf(doc, id) : null]).filter(([, g]) => g && g.text.trim());
    const en = cells.filter(([, g]) => g.lang === 'en');
    const ar = cells.filter(([, g]) => g.lang === 'ar');
    if (!en.length || !ar.length) continue;
    rows++;
    const E = en.sort((a, b) => b[1].text.length - a[1].text.length)[0];
    const A = ar.sort((a, b) => b[1].text.length - a[1].text.length)[0];
    chars += E[1].text.length;
    longest = Math.max(longest, E[1].text.length);
    const k = `${E[0]}|${A[0]}`;
    score[k] = (score[k] || 0) + 1;
  }
  const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] < Math.max(1, rows * 0.6) || best[1] < t.rows.length * 0.4) return null;
  const an = analyseKinds(doc, t);
  // "English | العربية" and nothing else in the first row: these are two languages, also when a short clause looks like the heading of a column
  const top = t.rows[0].map((id) => (id ? fold(passageOf(doc, id).text) : '')).filter(Boolean);
  const named = top.length === 2 && top.some((x) => /^(?:the )?(?:english|english (?:text|version)|(?:ال)?نص (?:ال)?(?:انجليزي|انكليزي)|(?:ال)?(?:انجليزيه|انكليزيه))$/.test(x)) && top.some((x) => /^(?:the )?(?:arabic|arabic (?:text|version)|(?:ال)?(?:نص |لغه )?(?:ال)?عربيه?)$/.test(x));
  if (named && rows > 2) { const [en, ar] = best[0].split('|').map(Number); return { en, ar }; }
  if (an.has('qty') || an.has('unitPrice') || an.has('amount') || an.has('name')) return null;
  // Short cells are labels ("Buyer | المشتري"), unless the heading says that the columns are two languages.
  const head = low(t.rows[0].map((id) => (id ? passageOf(doc, id).text : '')).join(' | '));
  if (chars / rows < 25 && !(longest >= 25 && /english|الانجليزي|الانكليزي/.test(head) && /arabic|العربيه/.test(head))) return null;
  const [en, ar] = best[0].split('|').map(Number);
  return { en, ar };
}
function analyseKinds(doc, t) {
  // A long sentence is not the heading of a column.
  return new Set(analyseTable(doc, t).sections.flatMap((s) => Object.values(s.cols).filter((c) => !(s.kind === 'other' && (c.label ?? '').length > 40)).map((c) => c.kind)));
}
function twoLanguages(doc) {
  let en = 0;
  let ar = 0;
  for (const g of doc.passages) { if (g.text.length < 40) continue; if (g.lang === 'en') en++; else if (g.lang === 'ar') ar++; else if (g.lang === 'mixed') { en += 0.5; ar += 0.5; } }
  return en >= 2 && ar >= 2 && Math.min(en, ar) / Math.max(en, ar) > 0.35;
}

const REPLACED = /(?:replaced by|swapped with|(?:his|her) place (?:goes|went) to|(?:حل|حلت) (?:محله|محلها)|استبدل(?:ت)? ب)\s*:?\s*([^,;.()]{3,60})/;
function peopleList(doc) {
  const lists = [];
  for (const s of doc.sections) {
    if (s.kind !== 'people') continue;
    // "09:45 | Food at school | Dr Salem": a programme with the names of the speakers is not a list of the people who come.
    const named = s.lines.filter((l) => l.name);
    if (named.filter((l) => !looksLikeName(l.name)).length > named.length / 2 && named.filter((l) => (doc.tables.find((t) => t.id === s.table)?.rows[l.r] ?? []).some((id) => id && /^\s*[\d٠-٩]{1,2}[:.][\d٠-٩]{2}(?:\s|$|-|–)/.test(passageOf(doc, id).text))).length > named.length / 2) continue;
    const rows = s.lines.filter((l) => l.name && !/^\d+$/.test(l.name)).map((l) => ({ name: l.name, id: l.pid, at: l.nameAt, idAt: l.pidAt, r: l.r, cancelled: l.cancelled, amount: l.amount, ...(ESCORT.test(low(`${l.group ?? ''} / ${l.about ?? ''}`)) ? { escort: true } : {}), ...(SPARE.test(low(`${l.group ?? ''} / ${l.about ?? ''}`)) ? { spare: true } : {}) }));
    // "Marko Petrov, Yara Salem" in one cell: two people
    const split = rows.flatMap((r) => {
      const t = r.at ? passageOf(doc, r.at).text : '';
      if (!/[,،\n]|\sand\s/.test(t) || r.id) return [r];
      const parts = [...t.matchAll(/[^,،\n]+/g)].flatMap((m) => { const i = m[0].search(/\sand\s/); return i < 0 ? [[m[0], m.index]] : [[m[0].slice(0, i), m.index], [m[0].slice(i + 5), m.index + i + 5]]; }).map(([x, i]) => ({ name: x.trim(), s: i + x.length - x.trimStart().length })).filter((x) => x.name);
      return parts.length > 1 && parts.every((p) => looksLikeName(p.name)) ? parts.map((p) => ({ ...r, name: p.name, s: p.s, e: p.s + p.name.length })) : [r];
    });
    // A register has a row for each day, each trip or each visit, and one person stands in many rows. The list of its people has each of them once.
    const once = split.filter((r, i) => split.findIndex((x) => fold(x.name) === fold(r.name) && (x.id || '') === (r.id || '')) === i);
    // "Khalid Darwish, replaced by Omar Saad", and Omar Saad has a row of his own: Khalid does not count.
    for (const r of split) { const by = r.cancelled ? null : REPLACED.exec(low(s.lines.find((l) => l.r === r.r && l.nameAt === r.at)?.about ?? '')); if (by && split.some((x) => x !== r && fold(x.name).split(' ')[0] && fold(by[1]).startsWith(fold(x.name).split(' ')[0]))) r.cancelled = true; }
    const register = split.length >= 4 && once.length <= split.length * 0.6;
    if (split.length) lists.push({ table: s.table, rows: register ? once : split, sums: s.sums, ...(register ? { register: split.length } : {}) });
  }
  // Names in numbered paragraphs
  let run = [];
  const flush = () => { if (run.length >= 3) lists.push({ table: null, rows: run, sums: [] }); run = []; };
  for (const g of doc.passages) {
    if (g.table || g.part !== 'body') { flush(); continue; }
    for (const [i, line] of g.text.split('\n').entries()) {
      const m = PEOPLE_ROW.exec(line);
      const name = m && m[1].trim();
      const numbered = /^\s*\(?[\d٠-٩]{1,3}\)?[.)\-:\t]/.test(line) || g.num;
      if (name && numbered && looksLikeName(name)) {
        const off = g.text.split('\n').slice(0, i).join('\n').length + (i ? 1 : 0) + line.indexOf(name);
        run.push({ name, id: (m[2] || '').match(/[A-Z]*[-\d]*\d{3,}/)?.[0] ?? '', at: g.id, s: off, e: off + name.length, cancelled: !!g.strike || /cancel|withdrawn|ملغ|منسحب/i.test(line) });
      } else flush();
    }
  }
  flush();
  // "Aya Haddad - 10 May 2027", line by line: each person has a day
  if (!lists.length) {
    let days = [];
    const done = () => { if (days.length >= 3) lists.push({ table: null, rows: days, sums: [], text: true }); days = []; };
    for (const g of doc.passages) {
      if (g.table || g.part !== 'body') { done(); continue; }
      let at = 0;
      for (const line of g.text.split('\n')) {
        const m = /^\s*(?:[-•*]\s*)?([^\d,،;:(|–-]{5,50}?)\s*(?:[-–—:|,،\t]|\bon\b)\s*(?=\S*\d)/u.exec(line);
        const name = m?.[1].trim();
        if (name && looksLikeName(name) && findValues(line).some((v) => v.type === 'date')) { const s = at + line.indexOf(name); days.push({ name, id: '', at: g.id, s, e: s + name.length, cancelled: false }); } else if (line.trim()) done();
        at += line.length + 1;
      }
    }
    done();
  }
  // "Allergies: | Name | Allergy | Chitra Pillai | nuts": a table with one or two people, under the list of everybody
  if (lists.some((l) => l.rows.length > 2)) for (const t of doc.tables) {
    if (t.rows.length < 2 || t.rows.length > 3 || lists.some((l) => l.table === t.id)) continue;
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const c = t.rows[0].findIndex((_, i) => cell(0, i) && /^(?:(?:full|guest|student|participant) )?names?$|^(?:guest|participant|student|pupil|person|who)$|^(?:ال)?(?:اسم|مشارك|ضيف|طالب|متدرب)(?: (?:ال)?كامل)?$/.test(fold(cell(0, i).text)));
    const G = c >= 0 ? t.rows.slice(1).map((_, i) => ({ g: cell(i + 1, c), r: i + 1 })).filter((x) => x.g?.text.trim()) : [];
    if (!G.length || !G.every((x) => looksLikeName(x.g.text.trim()))) continue;
    const l = { table: t.id, rows: G.map((x) => ({ name: x.g.text.trim(), id: '', at: x.g.id, r: x.r, cancelled: false })), sums: [] };
    if (SOME.test(low(`${titleOfList(doc, l)} / ${t.rows[0].map((_, i) => cell(0, i)?.text ?? '').join(' / ')}`))) lists.push(l);
  }
  if (!lists.length) { const rows = namesInText(doc); if (rows.length >= 3) lists.push({ table: null, rows, sums: [], text: true }); }
  return lists;
}
// People who go with the group and are not a part of its number
// "Time for completion: 120 days", "The works are finished within 6 weeks", "مدة التنفيذ 45 يوماً"
const WORK_TIME = /(?:time (?:for|of|to) (?:completion|complete)|completion (?:period|time)|(?:execution|implementation|construction|installation|project|works?) (?:period|duration|time)|(?:period|duration) (?:of|for) (?:the )?(?:execution|implementation|construction|installation|works?|project)|\b(?:complet|finish|carr(?:y|ied) out|execut|implement)\w*\b[^.;]{0,60}\b(?:within|in)|مده (?:ال)?(?:تنفيذ|انجاز|اعمال|عمل|مشروع|تركيب|اتمام)|(?:تنفيذ|انجاز|اتمام|انهاء|(?:ي|ت|ن)نجز|(?:ي|ت|ن)نفذ)[^.;؛]{0,60}(?:خلال|في مده|في غضون|لمده|مده))\s*(?:is|are|will be|shall be|of|هي|:|=|a|period|max(?:imum)?|اقصاها|قدرها|لا تتجاوز|not (?:more than|exceeding))*\s*(?:\(?\s*)$/;
const NOT_WORK = /\b(?:stage|phase|first|second|third|part|repair|fault|defect|snag|training|test|cancel|terminat|pay|invoice|probation|exam)|مرحله|الاولي|الثانيه|اصلاح|عطل|تجرب|دفع|فاتوره|فسخ|اختبار/;
const EVENT_DAY = /\b(?:arrival|departure|return|travel|flight|event|birth|exam|check-?\s?(?:in|out))(?: date| day)?\s*:?\s*(?:on\s*)?$|\bdate of (?:the )?(?:arrival|departure|return|travel|flight|event|birth|exam)\w*\s*:?\s*$|تاريخ (?:ال)?(?:مغادره|عوده|وصول|سفر|اقلاع|دخول|خروج|ذهاب|اياب|رحله|فعاليه|حفل|اختبار|امتحان|مباشره|ميلاد)\s*:?\s*$/;
// "of which", "made up of", "منه"
const OF_WHICH = /\bof (?:this|that|which|these|it)\b|\bthereof\b|\bmade up of\b|\bconsist\w* of\b|\bcompris\w*\b|\b(?:split|divided|broken down) (?:in)?to\b|(?:^|[\s،,(])و?(?:منه|منها|موزع\S*|مقسم\S*|يتكون|تتكون|يتوزع|تتوزع)(?=\s|$)/;
// "reserve", "replaces the others on leave": this person comes only when another one does not.
const SPARE = /\breserve\b|\bstand-?by\b|\bsubstitute\b|\breplacement\b|\breliever\b|\bback-?up\b|\bspare\b|\balternate\b|\bwaiting list\b|بديل|بدلاء|احتياط/;
const ESCORT = /supervis|accompan|chaperon|escort|group leader|head of (?:the )?group|مشرف|مرافق|رييس المجموعه/;

// "Sales: Maryam Saif Alnoor, Omar Khalid Zayed. Finance: Huda Salem Karim."
const PEOPLE_WORD = /participant|\bguests?\b|passenger|visitor|employee|student|\bstaff\b|\bnames?\b|attend|\bteam\b|delegat|\bpersons?\b|\bpeople\b|trainee|members?\b|candidate|travel|مشارك|موظف|اسماء|طلاب|طلبه|متدرب|فريق|حضور|يحضر|يسافر/;
const ROLE_LABEL = /sign|approved|prepared|request(?:ed)? by|(?:checked|reviewed|issued|written|received|drafted|submitted) by|طلب|اعد|contact|represent|attention|attn|buyer|supplier|client|seller|vendor|contractor|dean|director|manager|توقيع|يمثل|المشتري|المورد|المدير/;
const WAW_NAMES = /^(?:وليد|وايل|وسام|وفاء|وداد|وجدان|وسيم|وهيب|وحيد|ورده|وجيه|وضحي)$/;
function namesInText(doc) {
  const rows = [];
  const body = doc.passages.filter((g) => g.part === 'body' && !g.table);
  body.forEach((g, i) => {
    if (!PEOPLE_WORD.test(low([body[i - 2]?.text, body[i - 1]?.text, g.text].filter(Boolean).join('\n').slice(-1500)))) return;
    for (const m of g.text.matchAll(/[^\n;؛]+?(?:[.](?=\s|$)|[;؛\n]|$)/g)) {
      const seg = m[0].replace(/[.;؛\n]+$/, '');
      const colon = seg.lastIndexOf(':');
      const label = colon >= 0 ? seg.slice(0, colon) : '';
      if (colon < 0 || (label.length < 60 && ROLE_LABEL.test(low(label)))) continue;
      let pos = m.index + colon + 1;
      const parts = [];
      for (const piece of seg.slice(colon + 1).split(/([,،]\s*(?:and\s+)?|\s+and\s+|\s+(?=و\p{L}{2}))/u)) {
        const t = piece.replace(/\([^)]*\)/g, (x) => ' '.repeat(x.length));
        const name = t.trim();
        if (name && !/^(?:[,،]|and$)/.test(name)) {
          const lead2 = /^و(?=\p{L}{2})/u.test(name) && !WAW_NAMES.test(name.split(/\s+/)[0]) && parts.length ? 1 : 0;
          const s = pos + t.indexOf(name) + lead2;
          parts.push({ name: name.slice(lead2), s, e: s + name.length - lead2 });
        }
        pos += piece.length;
      }
      if (!parts.length || !parts.every((p) => looksLikeName(p.name)) || (parts.length < 2 && label.length > 30)) continue;
      for (const p of parts) rows.push({ name: p.name, id: '', at: g.id, s: p.s, e: p.e, cancelled: false });
    }
  });
  return rows;
}

const OWN = { contract: ['contract'], purchase_request: ['purchase_request'], amendment: ['amendment'], invoice: ['invoice'], quote: ['quote'], purchase_order: ['purchase_order', 'order'], order: ['order', 'booking'], delivery_note: ['delivery_note'], credit_note: ['credit_note'], policy: ['policy'] };
const PLACE_BEFORE = /(?:\b(?:office|unit|flat|apartment|villa|shop|room|plot|warehouse|building|store)|(?:^|[^\p{L}])(?:ال)?(?:مكتب|شقه|فيلا|محل|وحده|قطعه|غرفه|مستودع|مبني|بنايه))\s*(?:no\.?|number|رقم)?\s*[:#]?\s*$/u;
function ownNumber(doc) {
  const want = OWN[doc.type];
  if (!want) return null;
  const order = new Map(doc.passages.map((g, i) => [g.id, i]));
  // "Terms to Order No. 7": the number after the words "to Order" belongs to the order, not to this document.
  const cited = (r) => { const t = passageOf(doc, r.at).text; const a = t.lastIndexOf('\n', r.s - 1) + 1; if (doc.type === 'order' && /\byour (?:purchase )?(?:order|p\.?o\.?)\b[^\n]{0,12}$/.test(low(t.slice(a, r.s)))) return true; return beforeCitation(t.slice(a, r.e)) !== null; };
  const place = (r) => !r.type && PLACE_BEFORE.test(low(passageOf(doc, r.at).text.slice(Math.max(0, r.s - 40), r.s)));
  const early = doc.refs.filter((r) => (order.get(r.at) ?? 99) < 25 && !cited(r) && !place(r));
  // "Policy No. IP-70031" in an insurance policy is the number of the contract itself.
  if (doc.type === 'contract' && !early.some((r) => want.includes(r.type)) && early.some((r) => r.type === 'policy')) return early.find((r) => r.type === 'policy');
  return early.find((r) => want.includes(r.type)) ?? (doc.type !== 'amendment' ? early.find((r) => !r.type && (order.get(r.at) ?? 99) < 8) : null) ?? null;
}

// ---------- Views used by the checks ----------

export const docCents = cents;

// All amounts that stand for the whole document: [{ value, currency, vat, kind, exact, at, s, e }]
export function totalsOf(doc) {
  const out = [];
  const sums = doc.facts.filter((f) => f.sum).length;
  const basis = (x) => x ?? null;
  // "The price for a full year is ..." next to a table with the sum for one month: the table is the price that other papers repeat.
  const table = doc.sections.some((s) => ['items', 'people'].includes(s.kind) && s.sums.some((x) => ['subtotal', 'total', 'grand'].includes(x.kind) && x.value !== null && /month|شهر/.test(low(`${x.label ?? ''} ${s.cols[s.at.amount]?.label ?? ''}`))));
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.inGrid || (f.sum && sums > 1) || (f.span && table)) continue;
    const m = { value: f.value, alts: f.alts, currency: f.currency, vat: basis(f.vat), at: f.at, s: f.s, e: f.e, lang: f.lang, form: f.form, strong: f.strong, fact: f.id };
    if (f.role === 'contract_total') out.push({ ...m, kind: f.vat === 'incl' ? 'grand' : 'contract', exact: f.strong });
    else if (f.role === 'new_total') out.push({ ...m, kind: 'new', exact: true });
    else if (f.role === 'subtotal') out.push({ ...m, vat: m.vat ?? 'excl', kind: 'subtotal', exact: f.strong });
    else if (f.role === 'grand') out.push({ ...m, vat: m.vat ?? (doc.type === 'invoice' ? 'incl' : null), kind: 'grand', exact: f.strong });
    else if (f.role === 'total' && f.strong) {
      // "The total amount is AED 9,500": the text says that this is the whole sum.
      const t = passageOf(doc, f.at).text;
      const lead = low(t.slice(t.lastIndexOf('\n', f.s - 1) + 1, f.s)).slice(-40);
      const said = (/\btotal\b(?! (?:hours|days|of the (?:month|week)))|(?:^|\s)(?:ال)?(?:مجموع|اجمالي)/.test(lead) || /^\s*\)?\s*in total\b/.test(low(t.slice(f.e)))) && !/month|week|\bper\b|\beach\b|\bone\b|شهر|لكل/.test(`${lead} ${low(t.slice(f.e, f.e + 25)).split(/[.,;\n]/)[0]}`) && !/\d/.test(low(t.slice(f.e, f.e + 25)).split(/[.,;\n]/)[0]);
      out.push({ ...m, kind: m.vat === 'incl' ? 'grand' : 'total', exact: false, said });
    }
  }
  for (const s of doc.sections) {
    if (s.kind !== 'items' && s.kind !== 'people') continue;
    const hasVat = s.sums.some((x) => x.kind === 'vat');
    const ends = s.sums.filter((x) => ['subtotal', 'total', 'grand'].includes(x.kind) && x.value !== null && !x.group);
    const off = s.sums.filter((x) => x.kind === 'discount' && !x.cancelled && !/advance|pre-?pa(?:id|y)|\bpaid\b|deposit|retention|retained|previous|instal?ment|مقدم|مدفوع|سدد|محتجز|عربون|سابق|دفعه/.test(low(x.label ?? ''))).map((x) => x.r);
    ends.forEach((x, i) => {
      const g = passageOf(doc, x.at);
      let vat = x.vat;
      if (!vat && hasVat) vat = x.kind === 'subtotal' || (i === 0 && ends.length > 1) ? 'excl' : 'incl';
      if (!vat && x.kind === 'subtotal') vat = 'excl';
      out.push({ value: x.value, alts: x.alts, currency: x.currency, vat, kind: x.kind === 'total' && vat === 'incl' ? 'grand' : x.kind, exact: true, table: s.table, at: x.at, s: 0, e: g.text.length, lang: g.lang, form: 'figures', strong: true, last: i === ends.length - 1, ...(off.some((r) => r > x.r) && ends.some((y) => off.some((r) => r > x.r && y.r > r)) ? { pre: true } : {}), ...(doc.type === 'invoice' ? { bill: true } : {}) });
      // The same row gives the sum with VAT in a column of its own.
      if (x.incl) out.push({ value: x.incl.value, alts: x.incl.alts, currency: x.incl.currency ?? x.currency, vat: 'incl', kind: 'grand', exact: true, table: s.table, at: x.incl.at, s: 0, e: passageOf(doc, x.incl.at).text.length, lang: g.lang, form: 'figures', strong: true, last: i === ends.length - 1 });
    });
  }
  // A table with one row needs no total: the row is the total.
  if (!out.length && ['quote', 'price_schedule', 'invoice', 'purchase_order', 'purchase_request', 'order'].includes(doc.type)) {
    const goods = doc.sections.filter((s) => s.kind === 'items' && s.lines.some((l) => l.amount));
    const live = goods.length === 1 ? goods[0].lines.filter((l) => l.amount && !l.cancelled) : [];
    if (live.length === 1) { const { amount: m } = live[0]; const g = passageOf(doc, m.at); out.push({ value: m.value, alts: m.alts, currency: m.currency ?? doc.currency, vat: goods[0].cols[goods[0].at.amount]?.vat ?? null, kind: 'total', exact: false, table: goods[0].table, at: m.at, s: 0, e: g.text.length, lang: g.lang, form: 'figures', strong: false, last: true }); }
  }
  // "8 persons x AED 850 = AED 6,800" is the only amount after "=": this is the price of the offer.
  if (!out.length && ['quote', 'invoice'].includes(doc.type) && !doc.sections.some((s) => s.kind === 'items')) {
    const L = doc.facts.filter((f) => f.type === 'money' && !f.role && !f.limit && !f.inGrid && /\d[^=\n]{0,40}[x×*][^=\n]{0,40}\d[^=\n]{0,24}=\s*(?:[a-z]{3}\s*)?$/.test(low(passageOf(doc, f.at).text.slice(0, f.s))));
    if (L.length === 1) { const [f] = L; out.push({ value: f.value, alts: f.alts, currency: f.currency ?? doc.currency, vat: basis(f.vat), kind: 'total', exact: false, at: f.at, s: f.s, e: f.e, lang: f.lang, form: f.form, strong: false, fact: f.id }); }
  }
  // A statement for the whole document ("prices do not include VAT") holds for amounts without their own words.
  for (const x of out) if (!x.vat && doc.vatBasis && x.kind !== 'grand') { x.vat = doc.vatBasis; x.vatFromDoc = true; }
  // "The price is AED 142,000 without VAT", and a table of payments with the total 142,000: the same sum has the same basis.
  for (const x of out) if (!x.vat) { const v = new Set(out.filter((y) => y !== x && y.vat && y.value === x.value).map((y) => y.vat)); if (v.size === 1) { x.vat = [...v][0]; x.vatFromDoc = true; } }
  return out;
}

export function vatRate(doc) {
  const f = doc.facts.find((x) => x.type === 'percent' && x.role === 'vat');
  if (f) return f.value;
  for (const s of doc.sections) for (const x of s.sums) if (x.kind === 'vat' && x.rate) return Number(x.rate);
  return null;
}

export { compareDates, round2 };
