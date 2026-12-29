// What is this document? Decided from its own title and structure. The reason is kept in words.

import { low, fold } from './normal.js';
import { orgLike } from './names.js';

export const TYPES = {
  contract: 'contract', amendment: 'amendment', price_schedule: 'price schedule', quote: 'quotation', invoice: 'invoice', credit_note: 'credit note', delivery_note: 'delivery note',
  purchase_order: 'purchase order', purchase_request: 'purchase request', order: 'order', people_list: 'list of people', payment_table: 'payment table', policy: 'policy', record: 'record of work', letter: 'letter', annex: 'annex', other: 'paper', unknown: 'unknown document',
};

// Narrow types stand before wide ones: an amendment to a contract is an amendment.
const TITLE = [
  ['amendment', /\b(?:amendment|addendum|variation order|change order|supplement(?:al|ary)? agreement|side letter)\b|(?:^|\s)(?:ملحق تعديل|ملحق (?:رقم|عقد|اتفاقيه)|تعديل (?:رقم|عقد|اتفاقيه|العقد)|اتفاقيه تعديل|ملحق للعقد)/],
  ['delivery_note', /^goods received\b|^(?:اشعار|ايصال) (?:ال)?(?:تسليم|استلام)|^deliveries\b(?=.{0,40}\d)|\bdelivery (?:notes?|orders?|receipts?|dockets?|challans?|slips?|log|register|record)\b|\bgoods (?:received|receipt|delivery) notes?\b|\bpacking (?:list|slip)s?\b|\bgrn\b|\bhand-?\s?over notes?\b|\bacceptance (?:report|certificate)\b|سند (?:ال)?(?:تسليم|استلام|توريد)|سندات (?:ال)?(?:تسليم|استلام|توريد)|(?:اذن|اذون|اذونات) (?:ال)?تسليم|مذكر(?:ه|ات) (?:ال)?تسليم|محضر (?:ال)?(?:تسليم|استلام|قبول)|(?:بيان|سجل|كشف) (?:ال)?(?:تسليم|تسليمات|توريدات|استلام)(?!\p{L})/u],
  // What was done or said, written down after the deal: it names a contract, and it is not the contract.
  ['record', /^hand-?\s?over (?:of|from)\b|^(?:test|site visit|visit|damage|measurement|condition|quality) (?:report|record|protocol)\b|^(?:work|visit|site|daily|training|cleaning|service|maintenance) (?:log|diary|journal)\b|^protocol of\b|^تقرير (?:ال)?(?:فحص|زياره|معاينه|صيانه|اختبار|حاله)|^سجل (?:ال)?(?:زيارات|اعمال|صيانه|عمل)|\b(?:completion|hand-?\s?over|works?|progress|performance|commissioning|inspection|evaluation|site|service|meeting) (?:record|report|certificate|statement|minutes|protocol|sheet|act)\b|\b(?:certificate|records?|statement|minutes|protocol|act|report) (?:of|on) (?:the )?(?:\w+ )?(?:completion|works?|performance|services?|progress|meeting|hand-?\s?over|inspection)\b|^minutes\b|\btime-?\s?sheets?\b|^measured works?\b|\bmeasurement (?:sheet|record|list)s?\b|حصر (?:ال)?(?:كميات|اعمال)|(?:سجل|كشف) (?:ال)?ساعات|(?:^|\s)محضر(?!\p{L})|شهاده (?:ال)?(?:انجاز|اتمام|استكمال|اداء)|تقرير (?:ال)?(?:انجاز|اعمال|سير|تقدم|متابعه)|بيان (?:ال)?(?:اعمال|انجاز)/u],
  ['credit_note', /\b(?:credit|debit) (?:note|memo|memorandum)\b|اشعار (?:دائن|داين|مدين|خصم)/],
  ['invoice', /^(?:fee note|note of fees)\b|\b(?:tax |commercial |proforma |pro forma |sales |advance |final )*invoice\b|\bbill\b(?! to| of (?:quantit|lading|material|sale))|فاتوره/],
  ['price_schedule', /^rate card\b|\b(?:price|pricing|rate|cost|payment) (?:schedule|list|table|annex|breakdown)\b|\bschedule of (?:prices|rates)\b|\bbill of quantities\b|\bboq\b|\bcost breakdown\b|\b(?:cost|price|budget) (?:plan|sheet|overview|calculation)\b|جدول (?:ال)?(?:اسعار|كميات|تكاليف|تكلفه)|قايمه (?:ال)?اسعار|ملحق (?:ال)?اسعار/],
  ['quote', /\b(?:quotation|quote|price offer|commercial offer|proposal|offer (?:no|ref|number)|estimate|bid)\b|^offer\b|عرض (?:ال)?(?:سعر|اسعار|مالي|فني)|(?:ال)?عرض السعر/],
  ['purchase_order', /\bpurchase order\b|\blocal purchase order\b|\bl\.?p\.?o\b|\bp\.?o\.? (?:no|number|#)|امر (?:ال)?شراء/],
  ['purchase_request', /\b(?:purchase|procurement|material|internal|supply|trip|travel|event|training|expense|budget|spending|payment) (?:request|requisition|application)\b|طلب (?:ال)?(?:سفر|مهمه|صرف|تدريب)|\brequest (?:for|to) (?:the )?(?:purchase|buy|procure|order)\b|\b(?:purchase |spending |expense |budget )?approval (?:form|request|note|sheet|slip|memo|record)\b|^(?:budget |purchase |spending |internal |management )?approvals?(?:$|\s*\/|\s+(?:of|for)\b|\s*[-–:,]?\s*\d)|\brequest for (?:the )?approval\b|\bapproval of (?:a |the )?(?:purchase|procurement)\b|^(?:request|requisition)(?: form)?(?: (?:no|number)\b.*)?$|طلب (?:ال)?(?:شراء|اعتماد|موافقه)|نموذج (?:ال)?(?:اعتماد|موافقه)|^(?:ال)?(?:موافقه|اعتماد)(?:$|\s+(?:علي|(?:ال)?(?:شراء|صرف|ميزانيه|مدير|اداره)))/],
  ['policy', /\b(?:(?<!\b(?:insurance|insured|motor|medical|travel) )policy|policies|regulations?|rules|guidelines|manual|procedures?|delegation of authority|authority matrix|approval matrix|(?:approval|signing|signature|authority|purchas\w+|spending|financial) limits?|limits of (?:authority|approval))\b|حدود (?:ال)?(?:صلاحيات|اعتماد|موافقه|شراء|صرف)|\bwho (?:may |can |must )?(?:signs?|approves?|buys?|decides?) (?:what|which)\b|\bsigning (?:powers?|authorit(?:y|ies))\b|(?:ال)?صلاحيات (?:ال)?(?:ماليه|شراء|توقيع|اعتماد|تعاقد)|سياسه|لايحه|^نظام (?:ال)?(?:مشتريات|شراء|صلاحيات|اعتماد|توقيع)|(?:ال)?ضوابط|قواعد|دليل (?:ال)?(?:مشتريات|اجراءات)|مصفوفه (?:ال)?صلاحيات/],
  ['payment_table', /\b(?:interim )?payment certificates?\b|شهاده (?:ال)?دفع|^(?:ال)?مستخلص(?!\p{L})|\b(?:list|table|schedule|plan) of (?:the )?(?:post-?dated )?(?:cheques|checks|payments|instal?lments)\b|\b(?:cheque|check|instal?lment|payment) (?:list|plan|table)s?\b|\b(?:cheques?|checks?|instal?lments?|repayment|rent) (?:schedule|register|overview)s?\b|^(?:(?:post-?dated|rent|bank|security) )+(?:cheques|checks)\b|^cheques (?:for|of|from|to) |^شيكات (?:ال)?(?:ايجار|شقه|محل|مكتب|عقد)|(?:كشف|جدول|قايمه|بيان) (?:ال|ب?ال)?(?:شيكات|دفعات|اقساط)|\b(?:scholarship|stipend|payroll|salary|allowance|grant|payment)s? (?:table|list|schedule|sheet|register)\b|جدول (?:ال)?(?:منح|مكافات|رواتب|مخصصات|بدلات)|كشف (?:ال)?(?:رواتب|مكافات|منح)/u],
  ['people_list', /\b(?:list|register|roster) of (?:the )?(?:students?|participants?|employees?|names|trainees?|attendees?|staff|delegates?|candidates?|persons)\b|\b(?:students?|participants?|employees?|staff|names?|trainees?|attend(?:ees?|ance)|delegates?|candidates?|passengers?) (?:list|register|roster|sheet)\b|(?:قايمه|كشف|جدول|بيان) (?:ب?(?:ال)?)?(?:اسماء|طلاب|طلبه|طالبات|مشاركين|موظفين|متدربين)|قايمه باسماء/],
  ['order', /^confirmation of (?:the |your |our )?order\b|^(?:our|your) order\b|^(?:transport(?:ation)? |carriage |freight |shipping |shipment |loading |collection |haulage |production |print(?:ing)? |repair |maintenance |cleaning |installation |media |advertising |room |group |hotel |university |rector'?s |dean'?s |internal |administrative |service |work |job |task |sales |banquet |catering |conference |event |booking |supply |rental |hire |travel |trip |mission |duty |business |assignment |training |event |licen[cs]e |subscription )*(?:order|decision|decree|directive|resolution)\b|\b(?:order|decision) (?:no|number|#)|^(?:قرار|امر)(?: اداري| جامعي)?(?:$|\s)|^طلبيه(?:\s|$)|^طلب (?:(?:توريد|خدم\S+|تنفيذ|عمل|نقل|طباعه|حجز|تركيب|صيانه|تشغيل|انتاج|تاجير|استيجار|ضيافه|ترجمه|تنظيف|اصلاح) )?(?:رقم(?:\s|$|:)|\S*\d)|^طلب (?:(?:خدمه|خدمات|توريد|نقل|حجز|تركيب|صيانه|تشغيل|ضيافه|ترجمه|تنظيف|طباعه)(?:\s+|$)){1,3}$|قرار رقم|امر رقم|امر اداري/],
  ['letter', /^(?:dear\b|subject:|re:|(?:letter|invitation|reminder)\b|(?:job|employment) offer\b|offer of (?:employment|a job|a post|work)\b|(?:cover|official|guarantee) letter)|^(?:الموضوع\s*:|تحيه طيبه|السيد|عرض (?:عمل|وظيفه|توظيف)(?!\p{L})|خطاب (?:ترسيه|موافقه|قبول|نوايا|تعيين)|تذكير)/u],
  ['contract', /\bengagement letter\b|^licen[cs]e (?:to (?:use|occupy|run|operate)|for the use)\b|^(?:terms of engagement|heads of terms)\b|^ترخيص (?:ب|ل)(?:استخدام|استعمال|اشغال|انتفاع)|\b(?:letter of )?appointment (?:letter|of an? )|\bletter of appointment\b|\bletter of engagement\b|خطاب (?:ال)?ارتباط|\b(?:(?:sub-?)?contract|agreement|memorandum of understanding|terms and conditions|lease)\b|^(?:rental|hire) of\b|\b(?:insurance|motor|medical|travel) policy\b|(?:^|\s)(?:ال)?(?:عقد|اتفاقيه|مذكره تفاهم)|^اتفاق(?:\s|$)|(?:وثيقه|بوليصه) (?:ال)?تامين/],
];
const CHANGE = /\b(?:is|are|shall be) (?:replaced|amended|changed|increased|reduced|extended)\b|\binstead of\b|\bagree(?:d)? to (?:change|extend|increase|reduce|amend)|\b(?:increase|reduce|raise)[sd]? (?:the )?(?:contract )?(?:price|value|amount)|\bis read as\b|تعدل|يعدل|تعديل|بدلا من|زياده قيمه|تمديد|يستبدل|ليصبح|لتصبح|(?:^|\s)و?[يت]صبح(?!\p{L})|اتفق\S*(?: \S+){0,2} علي (?:زياده|تخفيض|تغيير|رفع|خفض|اضافه|الغاء)|\bbecomes?\b/u;
// Papers that go with a deal and do not make it. The word is the name that the person knows.
const OTHER = [
  ['authority to sign', /\bpower of attorney\b|\bauthori[sz]ation to sign\b|\bauthority to sign\b|\b(?:signing|signature) (?:authority|mandate)\b|\bletter of authori[sz]ation\b|^(?:ال)?(?:وكاله|توكيل|تفويض)(?!\p{L})/u],
  ['bill of lading', /\bbills? of lading\b|\b(?:sea|air) ?waybill\b|\b(?:awb|cmr)\b|بوليصه (?:ال)?شحن|سند (?:ال)?شحن/],
  ['insurance certificate', /\binsurance certificate\b|^(?:insurance )?cover note\b|\bcertificate of insurance\b|شهاده (?:ال)?تامين/],
  ['booking', /\b(?:booking|reservation) (?:confirmation|voucher|details)\b|\bconfirmation of (?:the )?(?:booking|reservation)\b|\b(?:hotel|flight|travel|ticket|venue) (?:booking|reservation|confirmation|voucher)s?\b|^(?:(?:event|hall|room|group|table|venue|catering|conference|wedding|party|space|studio|car|van|bus|boat|restaurant|court|field|stage) )?(?:booking|reservation)\b|^(?:e-?)?tickets?$|(?:تاكيد|قسيمه) (?:ال)?حجز|^حجز(?!\p{L})/u],
  ['programme', /^call sheet\b|^(?:conference |event |training |course |workshop |draft |final )*(?:programme|program|agenda|itinerary|timetable)\b|\b(?:programme|program|agenda|itinerary|timetable)$|^(?:برنامج|جدول اعمال)(?!\p{L})/u],
  ['permit', /\bpermit\b|^تصريح(?!\p{L})/u],
  ['receipt', /^(?:payment |cash |official )?receipt\b|^(?:سند قبض|(?:ال)?ايصال(?! (?:ال)?(?:استلام|تسليم)))(?!\p{L})/u],
  ['statement of account', /\bstatement of accounts?\b|\baccount statement\b|^كشف (?:ال)?حساب/],
  ['certificate', /^(?:[a-z-]+ ){0,3}certificate\b(?! (?:of|on) (?:work|perform|progress|complet|service))|^شهاده(?!\p{L})/u],
  ['licence', /^(?:trade |commercial |business |professional )*licen[cs]e(?! (?:agreement|contract|order|terms))\b|رخصه (?:تجاريه|مهنيه|عمل)/],
  ['notice', /^(?:important )?(?:notice|announcement|circular)\b|^(?:اعلان|تعميم)(?!\p{L})/u],
];
const otherOf = (t) => OTHER.find(([, re]) => re.test(t))?.[0] ?? null;

// The name of a paper as the person knows it: "minutes" and "timesheet" are both records.
const LABELS = {
  record: [['minutes', /\bminutes\b|محضر (?:ال)?(?:اجتماع|لجنه|جلسه|مجلس|اللجنه)|^محضر$/], ['timesheet', /\btime-?\s?sheets?\b|(?:سجل|كشف) (?:ال)?ساعات/], ['certificate', /\bcertificate\b|شهاده/], ['report', /\breport\b|تقرير/], ['measured work', /\bmeasured works?\b|\bmeasurement|حصر (?:ال)?(?:كميات|اعمال)/]],
  payment_table: [['payment certificate', /\bpayment certificate\b|شهاده (?:ال)?دفع|مستخلص/], ['list of cheques', /cheque|check (?:list|schedule|table|plan)|شيكات/], ['payroll', /payroll|\bsalar(?:y|ies)\b|رواتب/], ['cost sheet', /\bcosts?\b|تكاليف|تكلفه/]],
  delivery_note: [['packing list', /\bpacking (?:list|slip)/]],
  purchase_request: [['payment request', /\b(?:payment (?:request|requisition|application)|request (?:for|of) (?:the )?payment|application for payment)\b|طلب (?:ال)?(?:صرف|دفع)(?!\p{L})/u], ['approval', /^(?:budget |internal |management )?approvals?\b(?! (?:request|form))|\bapproval (?:note|sheet|slip|memo|record)\b|^(?:ال)?(?:موافقه|اعتماد)(?!\p{L})/u]],
};
// "Payment request": it asks for the money of a bill. A purchase request only plans a price.
export const asksPayment = (doc) => doc.type === 'purchase_request' && doc.label === 'payment request';
// Papers of the house: the minutes of its own committee, its orders, requests and rules. The other side does not get them.
export function isInternal(doc) {
  if (['policy', 'purchase_request'].includes(doc.type)) return true;
  const top = low(doc.passages.filter((g) => g.text.trim()).slice(0, 5).map((g) => g.text).join('\n'));
  if (doc.type === 'record') return /committee|\bboard\b|\binternal\b|head office|management meeting|staff meeting|لجنه|مجلس|داخلي/.test(`${top} ${low(doc.file)}`);
  return doc.type === 'order' && !doc.parties.some((p) => ['supplier', 'party2'].includes(p.role));
}

// A paper between two sides: a change in it means nothing until the other side agrees.
export function isShared(doc) {
  if (isInternal(doc)) return false;
  return ['contract', 'amendment', 'purchase_order', 'order', 'price_schedule', 'quote', 'annex'].includes(doc.type) || new Set(doc.parties.map((p) => low(p.name ?? ''))).size > 1;
}

// No paper of the folder calls itself a contract or an order. "Berth licence", "Studio booking", "Terms of the sale":
// the one paper with two sides, a price and a duty to pay is the deal, and the others are compared with it.
const DEAL_WORD = /\b(?:licen[cs]e|booking|reservation|membership|subscription|engagement|charter|hire|hiring|rental|commission|assignment|undertaking|mandate|deal|order|terms|appointment|sponsorship|sale|arrangement|tenancy|letting)\b|طلبيه|حجز|ترخيص|اشتراك|تكليف|تعهد|التزام|استيجار|تاجير|تفاهم|شروط|رعايه|بيع/;
const PAY_DUTY = /\b(?:pays?|payable|payments?|fees?|rent|deposit|price)\b|(?:ي|ت)دفع|الدفع|اجره|رسوم|السعر|الثمن/;
const NOT_DEAL = /insurance|certificate|receipt|statement|programme|bill of lading|authority|notice|minutes|تامين|شهاده|ايصال|برنامج|وكاله|تفويض|اعلان|محضر|تقرير|\breport\b|\bpermit\b|تصريح|trade licen[cs]e|commercial licen[cs]e|رخصه/;
export function dealAmong(docs) {
  if (docs.some((d) => ['contract', 'purchase_order', 'amendment'].includes(d.type) || (d.type === 'order' && !isInternal(d)))) return null;
  const L = docs.filter((d) => ['unknown', 'other'].includes(d.type) && !['csv', 'xlsx'].includes(d.kind)).map((d) => {
    const body = d.passages.filter((g) => g.part === 'body' && g.text.trim());
    const top = low(body.slice(0, 2).map((g) => g.text.split('\n')[0]).join('\n'));
    const name = fold(d.file.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, ''));
    const text = low(body.slice(0, 80).map((g) => g.text).join('\n'));
    if (NOT_DEAL.test(top) || NOT_DEAL.test(name) || !d.facts.some((f) => f.type === 'money') || !PAY_DUTY.test(text)) return null;
    const word = DEAL_WORD.exec(top) ?? DEAL_WORD.exec(name);
    const sides = Math.max(d.parties.length, body.slice(0, 12).flatMap((g) => g.text.split(/\n|(?<=\.)\s+/)).filter((x) => /^\s*(?:the )?\p{L}[\p{L} ]{2,24}:\s*\p{L}.{3,}/iu.test(x) && !/^\s*(?:date|subject|work|place|item|period|payment|fee|goods|التاريخ|الموضوع|المكان|المده|الدفع|العمل)/i.test(low(x))).length);
    return { d, word: word?.[0], score: (word ? 3 : 0) + (sides >= 2 ? 2 : 0) + (body.length >= 6 ? 1 : 0) };
  }).filter((x) => x && x.score >= 4).sort((a, b) => b.score - a.score);
  if (!L.length || (L[1] && L[1].score === L[0].score)) return null;
  // The hotel booking of a trip request with flights and allowances is a part of the plan, not the deal.
  const sums = (x) => [...(x.sections ?? []).flatMap((s) => s.sums.filter((y) => ['total', 'subtotal', 'grand'].includes(y.kind) && y.value).map((y) => y.value)), ...x.facts.filter((f) => f.type === 'money' && ['total', 'grand', 'subtotal', 'contract_total'].includes(f.role)).map((f) => f.value)];
  const mine = [...sums(L[0].d), ...L[0].d.facts.filter((f) => f.type === 'money').map((f) => f.value)];
  for (const r of docs.filter((d) => d.type === 'purchase_request')) { const want = sums(r); if (want.length && !want.some((v) => mine.some((m) => [1, 1.05, 1 / 1.05].some((k) => Math.abs(m * k - v) < 1)))) return null; }
  const { d, word } = L[0];
  const booked = /booking|reservation|order|حجز|طلبيه/.test(word ?? '');
  const label = /booking|reservation|حجز/.test(word ?? '') ? 'booking' : /licen[cs]e|ترخيص/.test(word ?? '') ? 'licence' : undefined;
  return { d, forced: { type: booked ? 'order' : 'contract', ...(label ? { label } : {}), sure: false, reason: 'No paper in the folder is called a contract or an order. This one has the sides, a price and a duty to pay, so the agent takes it as the deal.', at: d.passages.find((g) => g.text.trim())?.id ?? null } };
}
export const nameOf = (doc) => doc.label ?? TYPES[doc.type] ?? 'document';
function labelFor(type, ...texts) {
  for (const t of texts) for (const [label, re] of LABELS[type] ?? []) if (t && re.test(t)) return label;
  return null;
}

const ANNEX = /^(?:annex|appendix|attachment|enclosure|schedule)\b|^(?:ال)?(?:ملحق|مرفق)(?![\p{L}])/u;
// "Contract No.: 14" inside an invoice names another document. It is not a title.
const NAMED = '(?:(?:the )?(?:contract|agreement|order|purchase order|(?:purchase )?request|po|p\\.o\\.|invoice|quotation|quote|amendment|delivery note|policy|ref(?:erence)?|our ref|your ref)\\s*(?:no\\.?|number|ref\\.?|date|#)?|(?:رقم|تاريخ|مرجع) (?:ال)?\\S+)';
const CITES_PLAIN = new RegExp(`^${NAMED}\\s*[:.]?\\s*\\S*\\d`);
const OWN_TITLE = /^(?:(?:local )?purchase order|(?:(?:work|service|supply|stores|material|job|lodging|transport) )?order|(?:(?:tax|commercial) )?invoice|quotation|quote|delivery note|(?:(?:supply|service|lease|works?) )?(?:contract|agreement)|(?:ال)?(?:امر (?:ال)?(?:شراء|توريد|عمل)|فاتوره(?: ضريبيه)?|عرض (?:ال)?سعر|عقد(?: \p{L}+)?))\s*(?:no\.?|number|nr\.?|رقم|#)?\s*:?\s*/u;
const CITES = new RegExp(`^${NAMED}\\s*:`);
const NAMED_ONLY = /^(?:the )?(?:engagement letter|contract|agreement|order|purchase order|po|p\.o\.|invoice|quotation|quote|decision|(?:ال)?(?:عقد|قرار|امر|امر الشراء|اتفاقيه|فاتوره))(?: (?:no\.?|number|ref\.?|رقم))?\s*:?$/;
const UNDER = /^(?:to|under|as per|ref|reference|according to|annex \d+ to|pursuant to|related to|in reference to|الي|وفقا|بموجب|المرجع)(?![\p{L}])/u;

// "Payments under Order No. 7", "List to Contract No. 5", "محضر أعمال للعقد رقم 5": the words before the citation name the
// document, the number belongs to another one. Returns the words before the citation, or null when nothing is cited.
const CITED_EN = /^(.*?\p{L}{3}.*?)[\s,;:(-]+(?:to|under|for|per|with|from|by|on|of|against|according to|pursuant to|(?:attached|enclosed|related|relating|belonging|annexed) (?:to|with)|in respect of)\s+(?:the |our |your |this )?(?:(?!(?:to|under|for|per|with|from|by|on|of|against)\b)[a-z][a-z-]* ){0,3}?(?:contract|agreement|order|decision|decree|resolution|invoice|lease|p\.?o\.?)(?=[^\p{L}]*(?:(?:no|nos|nr|number|ref|dated|of) ?[.:#]?\s*\S*\d|\S*\d))/iu;
const CITED_AR = /^(.*?\p{L}{3}.*?)(?:[\s,،:(-]+(?:وفق|وفقا|بموجب|بشان|بخصوص|بناء|حسب|طبقا|استنادا|الي|تابعه?|التابعه?|المرفقه?|مرفقه?|الملحقه?|ملحقه?|الخاصه?|خاصه?|ضمن|علي|عن|من)\s+(?:علي |ل)?|\s+(?=لل?\p{L}|ب)|\s*[،,:(-]\s*(?=ال))(?:ل|لل|ب|بال|ال)?(?:عقد|قرار|امر|اتفاقيه)(?!\p{L})[^\d]{0,40}?(?:رقم|المورخ|بتاريخ|\d)/u;
export function beforeCitation(line) {
  const t = low(line).trim();
  const m = CITED_EN.exec(t) ?? CITED_AR.exec(t);
  if (m) return m[1].trim();
  // "Deliveries in March 2027, contract WD-5"
  const c = /^(\p{L}{4,}[^,;:]{4,60})[,;]\s*(?:the )?(?:[\p{L}'’]+ ){0,2}(?:contract|agreement|(?:purchase )?order|عقد|(?:ال)?اتفاقيه|(?:ال)?عقد)\s*(?:(?:no|nr|number|رقم)\.?\s*)?\S*\d\S*(?:\s+(?:of|dated|from|بتاريخ)\s+.{4,24})?$/u.exec(t);
  return c && !/contract|agreement|order|invoice|عقد|اتفاقيه|امر|قرار|فاتوره/.test(c[1]) ? c[1].trim() : null;
}
// "العقد رقم 5" with the article is "the contract No. 5", said about another document. A title has no article.
const THE_AR = /^(?:ال(?:عقد|قرار|امر|اتفاقيه|طلب|فاتوره|سند)|(?:طلب|امر|عرض|سند|عقد|فاتوره) ال\p{L}{3,})(?!\p{L})[^\d]{0,30}?(?:رقم|\d)/u;
const MESSAGE = /^(from|to|cc|date|sent|subject|re|من|الي|التاريخ|الموضوع)\s*:/;

// Lists and tables: what they hold says what they are.
const LISTING = /^(?:the |monthly |annual )?(?:\p{L}[\p{L}'-]* ){0,3}?(?:list|table|register|roster|sheet|payments?|calculation|overview|statement)(?!\p{L})|^(?:ال)?(?:كشف|جدول|قايمه|بيان|المدفوعات|مدفوعات)(?!\p{L})/u;

const PAYS = /\b(?:payments?|stipends?|scholarships?|salar(?:y|ies)|wages|overtime|allowances?|grants?|remunerations?|fees)\b|مدفوعات|مكافات|منح|رواتب|اجور|بدلات|مخصصات/;

// "Comparison of quotes for LPO 93", "تفريغ العروض": the paper stands offers side by side. It is none of them, and not the order that it names.
const COMPARES = /^(?:(?:price|offer|bid|quote|quotation|supplier|vendor|technical|commercial) )*(?:comparison|comparative (?:statement|table|sheet|analysis)|tabulation|side by side)(?: (?:sheet|table|statement))?(?: (?:of|for|between) (?:the )?(?:\w+ )?(?:quot\w+|offers|bids|prices|proposals|suppliers|vendors))?(?=$|\s*[-–:,(]|\s+(?:for|to|on|no|of)\b|\s+\d)|^(?:(?:ال)?جدول |كشف |ورقه )?(?:مقارنه|تفريغ|مفاضله) (?:ال|بين (?:ال)?)?(?:عروض|اسعار|موردين)/;
// "رقم العرض: NF-2251", "Subject: our offer D/27", "عرض 553": the paper gives its own number as an offer.
const OFFER_NO = /^(?:(?:subject|re|الموضوع)\s*:\s*)?(?:our |the )?(?:quote|quotation|offer|bid|proposal|price offer)\s*(?:(?:no|nr|number|ref)\b\.?|#)?\s*[:|]?\s*(?=\S*\d)[\p{L}\d/._-]+(?=$|\s*[,،;(|]|\s+(?:of|dated|from|valid|date)\b)|^(?:الموضوع\s*:\s*)?(?:رقم (?:ال)?عرض(?: (?:ال)?سعر)?|(?:ال)?عرض(?: (?:ال)?(?:سعر|اسعار))?(?: رقم)?)\s*[:|]?\s*(?=\S*\d)[\p{L}\d/._-]+(?=$|\s*[,،;(|]|\s+(?:بتاريخ|تاريخ|صالح|ساري|سار))/u;
const NOT_OURS = /\byour (?:\w+ )?(?:quot|offer|proposal|bid|price)|\bwe (?:accept|order|confirm|agree)\b|\bplease (?:deliver|supply)\b|عرضكم|عرض \S+كم|اسعاركم|(?:نقبل|نوافق علي|نطلب|اعتمدنا|يرجي توريد)/;
function offerPaper(doc, first, whole, message) {
  const rows = doc.tables.slice(0, 1).flatMap((t) => t.rows.slice(0, 5).flatMap((r) => { const c = r.map((id) => (id ? low(first.find((g) => g.id === id)?.text ?? '').trim() : '')).filter(Boolean); return c.flatMap((x, i) => [x, ...(c[i + 1] ? [`${x} ${c[i + 1]}`] : [])].map((x2) => ({ t: x2, id: r.find((y) => y) }))); }));
  const lines = first.filter((g) => !g.table).flatMap((g) => g.text.split('\n').map((x) => ({ t: low(x).trim(), id: g.id, line: x.trim() })));
  const hit = [...lines, ...rows].find((x) => x.t.length < 130 && OFFER_NO.test(x.t));
  if (!hit || NOT_OURS.test(whole)) return null;
  const priced = (doc.sections || []).some((s) => s.kind === 'items' && s.lines.some((l) => l.price || l.amount)) || /\d{3}(?:[.,]\d+)?\s*(?:each|per |dirhams?|dollars?|aed|usd|eur|درهم|دولار|يورو)|\b(?:aed|usd|eur|dhs)\.?\s*[\d,.]{3,}/.test(whole);
  // A message about an offer that was sent before ("the price of the vaccine is now 210") is not the offer.
  const full = /\b(?:sum|total|whole|all (?:the )?(?:items|goods|pieces|lines)|net price|in all|altogether)\b|(?:ال)?مجموع|(?:ال)?اجمالي|كامله|صافي/.test(whole) || (whole.match(/\d(?:[.,]\d+)?\s*(?:each|per )/g) ?? []).length > 1;
  if (message && (!full || CHANGE.test(whole) || /\b(?:now|new price|lower(?:ed)?|discount|corrected|correction|revised|sorry|mistake)\b|تخفيض|خصم|تصحيح|معدل|السعر الجديد/.test(whole))) return null;
  return priced ? { ...hit, line: hit.line ?? first.find((g) => g.id === hit.id)?.text.trim() ?? hit.t } : null;
}
export function documentType(doc) {
  if (doc.forced) return doc.forced;
  const out = typeOf(doc);
  const line = out.at ? low(doc.passages.find((g) => g.id === out.at)?.text ?? '').trim().split('\n')[0] : '';
  const label = out.label ?? labelFor(out.type, line, fold(doc.file.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, '')), ...(out.type === 'purchase_request' ? doc.passages.filter((g) => g.text.trim() && g.text.length < 60).slice(0, 4).map((g) => low(g.text)) : []));
  return label ? { ...out, label } : out;
}

// "Dear Mr. Daou,", "Hello Dina,": what comes after it is a message, and its lines are not titles.
const SALUTE = /^(?:dear\b|hello\b|hi\b|good (?:morning|afternoon|day)\b|greetings\b|to whom it may concern|السلام عليكم|تحيه طيبه|بعد التحيه|(?:السيد|السيده|الساده|الاستاذ|الاستاذه|الدكتور|الدكتوره|المهندس|حضره|عزيز\p{L}*|الاخ|الاخت)(?!\p{L})[^:|]{0,70}(?:المحترم\p{L}*|[,،])\s*$)/u;
const CLOSE = /^(?:(?:with )?(?:(?:best|kind|warm) )?regards|(?:with )?best wishes|yours (?:sincerely|faithfully|truly)|sincerely|respectfully|many thanks|thank you)\b|^(?:مع (?:خالص |فايق |اطيب )?(?:ال)?(?:تحيه|شكر|تقدير|تحيات|احترام)|و?تفضلوا|شاكرين|وشكرا|شكرا)/;
// "We are pleased to inform you ...": the first words of a letter without a salutation
const OPENING = /^(?:we (?:are pleased|are happy|are glad|refer|write|confirm|hereby)|with reference to|further to|thank you for|يسرنا|يسعدنا|نود|نشير|اشاره الي|بالاشاره الي|نفيدكم|نحيطكم|نشكركم)(?!\p{L})/u;
// The text of a message that offers goods for a price
const OFFERS = /\bwe (?:can |are (?:pleased|happy|glad) to |would like to |hereby |now )?(?:offer|quote)\b|\bour (?:best )?(?:price|offer|quotation|quote)\b(?: (?:is|for|as follows|of|includes))|\b(?:offer|quotation|quote|prices?) (?:is|are) valid\b|\bvalid (?:until|for|till)\b|نقدم (?:لكم )?(?:ال)?عرض|نعرض (?:عليكم|لكم)|عرضنا (?:هو|كما|التالي)|(?:يسري|صالح) (?:هذا )?(?:ال)?عرض|(?:ال)?عرض (?:صالح|ساري)/;

function typeOf(doc) {
  const first = doc.passages.filter((g) => g.part === 'body' && g.text.trim()).slice(0, 14);
  const head = doc.passages.filter((g) => g.part === 'header' && g.text.trim()).slice(0, 4);
  const votes = [];
  const list0 = (doc.sections || []).find((s) => s.kind === 'people');
  // "Order | 75-P" in a table of facts under another title is a line about another document.
  // "From: ... Subject: order LT-204" is a message about the order, not the order. A quotation can come as a message.
  const top = first.flatMap((g) => (g.table ? [] : g.text.split('\n'))).slice(0, 8).map((x) => MESSAGE.exec(low(x).trim())?.[1]).filter(Boolean);
  // An invoice can say "From: ... To: ..." too. A message begins with such a line or has a subject.
  const head0 = low(first.find((g) => g.text.trim())?.text.trim().split('\n')[0] ?? '');
  const message = new Set(top).size >= 2 && top.some((x) => /^(?:from|subject|re|من|الموضوع)$/.test(x)) && (top.some((x) => /^(?:subject|re|الموضوع)$/.test(x)) || MESSAGE.test(head0) || /^(?:memo|memorandum|e-?mail|message|letter|note|مذكره|رساله)\b|^(?:مذكره|رساله)/.test(head0));
  // Lines after the salutation, or after the first sentence of a letter, are the text of a letter.
  const flat = first.flatMap((g, i) => (g.table ? [] : g.text.split('\n').map((x) => ({ i, g, t: low(x).trim() })))).filter((x) => x.t);
  const ends = doc.passages.filter((g) => g.part === 'body' && !g.table && g.text.trim()).slice(-5).flatMap((g) => low(g.text).split('\n')).some((t) => CLOSE.test(t.trim()));
  const hi = flat.find((x) => x.i < 9 && SALUTE.test(x.t)) ?? (ends || message ? flat.find((x) => x.i > 0 && x.i < 9 && OPENING.test(x.t)) : null);
  const mail = message || !!hi;
  const whole = low(doc.passages.filter((g) => g.part === 'body').slice(0, 60).map((g) => g.text).join('\n'));
  // "Re: Quote Q-55" and "Your quotation" speak about an offer that came before.
  const answer = /(?:^|\n)\s*(?:subject|الموضوع)?\s*:?\s*(?:re|fw|fwd|رد)\s*:/.test(whole) || (whole.match(/(?:^|\n)\s*(?:from|من)\s*:/g) ?? []).length > 1;
  const offers = mail && !answer && (OFFERS.test(whole) || (doc.sections || []).some((s) => s.kind === 'items' && s.lines.some((l) => l.price || l.amount)));
  const pairCell = (g, i) => { if (!g.table || i < 1) return false; const next = first.find((x) => x.table === g.table && x.r === g.r && x.c > g.c); return !!next && /\d/.test(next.text) && NAMED_ONLY.test(low(g.text.split(/\s+\/\s+/)[0]).trim()); };
  first.forEach((g, i) => {
    if (pairCell(g, i) && first.slice(0, i).some((x) => LISTING.test(low(x.text).trim()) || TITLE.some(([k, re]) => k !== 'letter' && re.test(low(x.text))))) return;
    for (const line of g.text.split('\n').slice(0, 3)) {
      // "Annex 2 to Order No. 118-S. Scholarship table": the words after the citation name the document.
      const t = low(line).trim().replace(/^(?:annex|appendix|attachment|schedule|enclosure|(?:ال)?ملحق|مرفق)\s*(?:no\.?|رقم)?\s*(?:\(?[\p{L}\d]{1,3}\)?\s*)?(?:to|of|ل|ب)\s*.*?\d\S*?[.,:;-]?(?:\s+(?=[-–:]?\s*\p{L}{3})|$)/u, '');
      if (!t || t.length > 130) continue;
      // Sentences are not titles.
      if (/[.;]\s+\S/.test(t.replace(/\b(?:no|nos|nr|ref|dr|prof|eng|mr|mrs|ms|st|co|ltd|annex)\./g, '')) || (t.length > 90 && !g.bold && !g.heading)) continue;
      const strong = g.bold || g.heading;
      const loud = strong || line === line.toUpperCase();
      // Arabic has no capital letters: in a message only a bold line is louder than the others.
      const cry = strong || (/\p{Lu}/u.test(line) && line === line.toUpperCase());
      // "DELIVERY NOTE No. DN-118" as the first line of a text file is its title.
      const shout = (i === 0 && !g.table) || /^[^\p{Ll}]*\p{Lu}{4}[^\p{Ll}]*(?:\s(?:No|Nr|Ref)\b|$)/u.test(line.trim());
      if (hi && !cry && !shout && (i > hi.i || (i === hi.i && !SALUTE.test(t) && g === hi.g && low(g.text).indexOf(t) > low(g.text).indexOf(hi.t)))) continue;
      // "Sum insured: AED 5,000, which is 110% of the invoice value": a line with a fact is not a title.
      if (i > 0 && !strong && !shout && !/^(?:this|the present|هذا|هذه) /.test(t) && (/\d\s?%|\b(?:aed|usd|eur|sar|kzt|dhs?)\b\s*\d|\d\s*(?:aed|usd|eur|sar|dirhams?|درهم\p{L}*|ريال)/u.test(t) || (/[.؟?!]$/.test(t) && t.split(/\s+/).length > 5))) continue;
      const own = beforeCitation(t);
      // "Course on fire safety, 1 to 3 March, Order No. 41" under the title
      const aside = i > 0 && !g.bold && !g.heading && /\p{L}{3}.*[,;(]\s*(?:contract|agreement|order|decision|purchase order|p\.?o\.?|(?:ال)?عقد|(?:ال)?قرار|(?:ال)?امر)\s*(?:(?:no|number|رقم)\b\.?|#)?\s*:?\s*\S*\d/u.test(t);
      const cited = (aside || CITES.test(t) || UNDER.test(t) || (i > 0 && THE_AR.test(t)) || (CITES_PLAIN.test(t) && !loud && !shout)) && !(g.bold && i === 0);
      let named = false;
      for (const [type, re] of TITLE) {
        const m = re.exec(own ?? t);
        if (!m) continue;
        named = true;
        if (cited && type !== 'amendment') break;
        if (type === 'quote' && mail && !cry && (MESSAGE.test(t) || i > 0) && (!offers || /\byour (?:\w+ )?(?:quot|offer|proposal|bid)|عرضكم|عرض \S+كم/.test(t))) break;
        if (message && (MESSAGE.test(t) || !cry) && !['quote', 'letter'].includes(type) && !(type === 'purchase_request' && /^(?:memo|memorandum|internal memo|note|مذكره)/.test(head0))) break;
        let w = 10 - Math.min(i, 9) * 0.8;
        if (loud) w += 4;
        if (g.table && i > 2) w -= 4;
        if (/:\s*\S/.test(t) && !/^\S+ (?:no|number)/.test(t)) w -= 3;
        // "Price Schedule to Contract No. 14": the words before "to" name the document.
        votes.push({ type, w, line: line.trim(), at: g.id });
        break;
      }
      // "Overtime list, March 2027" and "Payments under Order No. 7" over a table with names
      const pays = !list0 && PAYS.test(own ?? t) && (doc.sections || []).some((s) => s.at.amount >= 0);
      if (!named && !cited && (list0 || pays) && i < 3 && LISTING.test(own ?? t)) votes.push({ type: pays || list0.at.amount >= 0 ? 'payment_table' : 'people_list', w: 10 - i * 0.8 + (loud ? 4 : 0), line: line.trim(), at: g.id });
    }
  });
  // "Schedule A" over a table with prices: the words below it ("Contract No. 5") name the contract that it belongs to.
  const priced = (doc.sections || []).some((s) => s.kind === 'items' && s.at.price >= 0 && s.lines.length > 0);
  const f0 = first.find((g) => g.text.trim());
  if (priced && f0 && /^(?:schedule|annex|appendix|(?:ال)?ملحق|(?:ال)?جدول|(?:ال)?مرفق)\s*(?:(?:no\.?|رقم)\s*)?\(?[\p{L}\d]{0,2}\)?(?!\p{L})(?:$|\s*[-–:.,/|])/u.test(low(f0.text).trim()) && f0.text.length < 90 && beforeCitation(f0.text) === null && !votes.some((v) => v.at === f0.id)) votes.push({ type: 'price_schedule', w: 14, line: f0.text.trim().split('\n')[0], at: f0.id });
  // A memo "Subject: purchase of two mowers" asks for a purchase.
  if (message && /^(?:memo|memorandum|internal memo|مذكره)/.test(head0)) { const g = first.find((x) => /^(?:subject|re|الموضوع)\s*:\s*(?:request|purchase|procurement|buying|شراء|طلب|توريد)(?!\p{L})/u.test(low(x.text).trim())); if (g) votes.push({ type: 'purchase_request', w: 9, line: g.text.trim().split('\n')[0], at: g.id }); }
  // "ملحق رقم 1 للعقد" and "Annex 2 to the contract" can be a list of prices or a change of the contract. The words of a change decide.
  const under = first.slice(0, 5).find((g) => ANNEX.test(low(g.text).trim()) && /contract|agreement|عقد|اتفاقيه/.test(low(g.text)) && g.text.length < 130);
  if (under && CHANGE.test(low(doc.passages.slice(0, 60).map((g) => g.text).join('\n')))) votes.push({ type: 'amendment', w: 13, line: under.text.trim().split('\n')[0], at: under.id });
  for (const g of head) {
    const t = low(g.text);
    for (const [type, re] of TITLE) if (re.test(t)) { if (!CITES.test(t) && !UNDER.test(t) && !CITES_PLAIN.test(t)) votes.push({ type, w: 4, line: g.text.trim().split('\n')[0], at: g.id, header: true }); break; }
  }
  const name = fold(doc.file.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, ''));
  const f1 = flat[0] ? { t: flat[0].t, g: flat[0].g } : first[0] ? { t: low(first[0].text).split('\n')[0].trim(), g: first[0] } : null;
  if (f1 && f1.t.length < 130 && COMPARES.test(f1.t)) return { type: 'other', label: 'comparison of offers', sure: true, reason: `The title says "${f1.g.text.trim().split('\n')[0].slice(0, 90)}".`, at: f1.g.id };
  let byName = null;
  for (const [type, re] of TITLE) if (re.test(name)) { byName = type; break; }

  // Structure
  const S = doc.sections || [];
  const limits = S.find((s) => s.kind === 'rules');
  const people = S.find((s) => s.kind === 'people');
  const goods = S.find((s) => s.kind === 'items');
  const text = low(doc.passages.slice(0, 400).map((g) => g.text).join('\n'));
  const count = (re) => (text.match(re) || []).length;
  const structure = [];
  if (limits && !S.some((s) => s.kind === 'items')) structure.push(['policy', 3, 'its table says who may approve an amount']);
  if (goods?.at.qtyDelivered >= 0) structure.push(['delivery_note', 3, 'its table has a column for delivered quantities']);
  if (people && people.at.amount >= 0) structure.push(['payment_table', 3, 'its table has names and amounts']);
  else if (people) structure.push(['people_list', 3, 'its table is a list of names']);
  if (goods && goods.at.price >= 0) structure.push(['price_schedule', 1.5, 'its table has quantities and unit prices']);
  const parties = count(/\b(?:the parties|this (?:contract|agreement)|either party|other party|hereinafter)\b|هذا العقد|هذه الاتفاقيه|الطرف(?:ان|ين)|اي طرف/g);
  if (parties >= 2) structure.push(['contract', Math.min(4, 1 + parties * 0.7), 'it speaks of "the Parties" and "this contract"']);

  // An offer that comes as a message is an offer, also when it starts with "Dear Lara".
  if (offers && votes.some((v) => v.type === 'quote')) for (const v of votes) if (v.type === 'letter') v.w = 0;
  const score = {};
  for (const v of votes) if (!score[v.type] || score[v.type].w < v.w) score[v.type] = v;
  const rank = Object.values(score).map((v) => {
    let w = v.w;
    if (byName === v.type) w += 2;
    for (const [t, k] of structure) if (t === v.type) w += k;
    return { ...v, w };
  });
  // The narrow type wins over "contract" when both words stand in the title area.
  for (const v of rank) if (v.type === 'contract' && rank.some((x) => x.type !== 'contract' && x.type !== 'letter' && x.w >= v.w - 4)) v.w -= 5;
  rank.sort((a, b) => b.w - a.w);
  // "Palm School / Purchase order P-0347 / Tuesday 9 March 2027": a short line near the top with only the kind and the number is the title, when no other line is one.
  if (!rank.length && !mail) {
    const v = first.slice(0, 4).filter((g) => !g.table && g.text.trim().length < 60).map((g) => { const t = low(g.text).trim(); const m = OWN_TITLE.exec(t); return m && !t.slice(m[0].length).includes(' ') && /\d/.test(t.slice(m[0].length)) ? { type: TITLE.find(([, re]) => re.test(m[0].trim()))?.[0], line: g.text.trim(), at: g.id } : null; }).filter((x) => x?.type)[0];
    // "Report on the survey / Order SO-61": the number belongs to another paper, unless the file has the same name or the paper has the table of an order under the name of a company.
    const code = v && fold(v.line).split(' ').pop();
    const own = v && (` ${name} `.includes(` ${code} `) || (code.length > 2 && name.replace(/ /g, '').includes(code)) || (goods?.at.amount >= 0 && goods.sums.length && first.filter((g) => g.text.trim())[0].at !== v.at && orgLike(first.find((g) => g.text.trim()).text)));
    if (own && (!byName || byName === v.type) && !(v.type !== 'delivery_note' && goods?.at.qtyDelivered >= 0) && !(limits && !goods)) rank.push({ ...v, w: 7 });
  }
  if (!rank.some((v) => !['letter', 'price_schedule', 'quote'].includes(v.type)) && !rank.some((v) => v.type === 'quote' && v.w >= 3) && (!byName || ['quote', 'letter'].includes(byName)) && !answer) {
    const o = offerPaper(doc, first, whole, mail);
    if (o) return { type: 'quote', sure: true, reason: `It gives its own number as an offer, "${o.line.split('\n')[0].slice(0, 90)}", and prices.`, at: o.id };
  }
  const best = rank[0];
  if (best && best.w >= 3) {
    let { type } = best;
    // "To ..., Sponsorship agreement SP-12, Thank you ..., With best regards": a letter about the contract
    const bestG = doc.passages.find((g) => g.id === best.at);
    const closing = doc.passages.filter((g) => g.part === 'body' && g.text.trim()).slice(-4).some((g) => /^(?:(?:with )?(?:(?:best|kind|warm) )?regards|(?:with )?best wishes|yours (?:sincerely|faithfully|truly)|sincerely|respectfully)\b|^(?:مع (?:خالص )?(?:ال)?(?:تحيه|شكر|تقدير|تحيات)|وتفضلوا)/.test(low(g.text).trim()));
    if (type === 'contract' && !bestG?.bold && !bestG?.heading && closing && first.slice(0, 8).some((g) => /^(?:to\b|dear\b|attention\b|attn\b|الي |السيد|الساده)/.test(low(g.text).trim()))) return { type: 'letter', sure: true, reason: 'It is written to a person and ends with a greeting.', at: first[0].id };
    if (['people_list', 'record'].includes(type) && people?.at.amount >= 0) type = 'payment_table';
    const s = structure.find(([t]) => t === type);
    return { type, sure: best.w >= 7 || byName === type, reason: `The ${best.header ? 'page header' : 'title'} says "${best.line.slice(0, 90)}"${s ? ' and ' + s[2] : ''}.`, at: best.at };
  }
  // "Booking confirmation", "Bill of lading", "برنامج المؤتمر": a paper that goes with the deal
  const titles = [...flat.filter((x) => x.i < 3 && (!hi || x.i < hi.i) && x.t.length < 100).map((x) => ({ t: x.t, at: x.g.id, line: x.g.text.split('\n').find((y) => low(y).trim() === x.t) ?? x.t })), { t: name, at: null }];
  const side = titles.map((x) => ({ ...x, label: otherOf(x.t) })).find((x) => x.label);
  // "Event booking 7702" with a list of prices is the order itself
  if (side?.label === 'booking' && side.at && !byName && goods?.at.price >= 0 && /\d/.test(side.line)) return { type: 'order', label: 'booking', sure: true, reason: `The title says "${side.line.trim().slice(0, 90)}", and it has a table of prices.`, at: side.at };
  if (side && !byName) return { type: 'other', label: side.label, sure: !!side.at, reason: side.at ? `The title says "${side.line.trim().slice(0, 90)}".` : `The file name says "${name}".`, at: side.at };
  if (byName && !message) return { type: byName, sure: false, reason: `The file name says "${name}". The text has no clear title.`, at: null };
  structure.sort((a, b) => b[1] - a[1]);
  if (structure.length && structure[0][1] >= 2) return { type: structure[0][0], sure: false, reason: `There is no clear title, but ${structure[0][2]}.`, at: null };
  if (message) return { type: 'letter', sure: true, reason: 'It starts like a message, with a sender and a subject.', at: first[0].id };
  if (hi) return { type: 'letter', sure: true, reason: 'It is written to a person.', at: hi.g.id };
  if (/^(?:notes?|messages?|e-?mails?|memos?|sms|chat|whatsapp|call(?! sheet))\b|^(?:رساله|رسايل|مذكره|ملاحظه|ملاحظات|بريد)(?!\p{L})/u.test(name) && !goods && !people) return { type: 'letter', sure: false, reason: `The file name says "${name}".`, at: null };
  const annex = first.slice(0, 4).find((g) => (ANNEX.test(low(g.text).trim()) || (goods?.at.price >= 0 && /^(?:specification|spec|(?:ال)?مواصفات|(?:ال)?مواصفه)(?!\p{L})/u.test(low(g.text).trim()))) && g.text.length < 130);
  if (annex) return { type: goods?.at.price >= 0 ? 'price_schedule' : 'annex', sure: false, reason: `The title says "${annex.text.trim().split('\n')[0].slice(0, 90)}".`, at: annex.id };
  // "LOAN OF EQUIPMENT", "Lender: ...", "Borrower: ...", "1. The Museum lends ...": two sides and numbered clauses make a contract, whatever its title says.
  const sides = new Set(first.flatMap((g) => [...low(g.text).matchAll(/(?:^|\n|\t)\s*(?:the )?(lender|borrower|owner|hirer|landlord|tenant|lessor|lessee|licensor|licensee|seller|buyer|client|contractor|supplier|customer|provider|user|employer|employee|sponsor|organi[sz]er|artist|venue|host|guest|producer|distributor|agent|principal|donor|recipient|first party|second party|المعير|المستعير|المؤجر|المستاجر|البايع|المشتري|الطرف الاول|الطرف الثاني|المالك|العميل|المقاول|المورد)\s*:\s*\p{L}/gu)].map((m) => m[1])));
  if (sides.size === 2 && doc.passages.filter((g) => !g.table && /^\s*(?:\d{1,2}[.)]|[\u0660-\u0669]{1,2}[.)])\s+\p{L}/u.test(g.text)).length > 2) return { type: 'contract', sure: false, reason: 'The title is not known, but it names two sides and has numbered clauses.', at: first[0].id };
  // "Scope Sheet to agreement ITS-2027-05" is a title, and the agent does not know this kind of paper.
  // The first cell of a table is a heading of its column. A row with one cell is a title.
  const lead1 = first.find((g) => g.text.trim());
  const row = lead1?.table ? doc.tables.find((t) => t.id === lead1.table)?.rows.find((r) => r.includes(lead1.id)) : null;
  const line = !lead1 || (row && row.filter(Boolean).length > 1) ? '' : lead1.text.trim().split('\n')[0];
  if (line.length > 5 && line.length < 90 && /\p{L}{4}/u.test(line) && !/[.;!?]$/.test(line)) return { type: 'unknown', sure: false, reason: `The first line says "${line}". The agent does not know this kind of paper.`, at: null };
  return { type: 'unknown', sure: false, reason: 'No title and no known structure was found.', at: null };
}
