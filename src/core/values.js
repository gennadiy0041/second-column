// Finds every value in a text: money, percents, dates, durations, counts, references. In figures and in words.
// Phone numbers, clause numbers, licence numbers and codes are found too, so that they are never taken for amounts.
//
// value: { type, s, e, form:'figures'|'words', value, ... }
//   money: currency, minor (value in fils or cents); percent; date: iso | ambiguous+alts | partial | hijri | invalid;
//   duration: unit, working; number: noun ('person'|'unit'), after
// A value written both ways, "nine (9)", is one value with .twin = the other form.

import { normal } from './normal.js';
import { findWords } from './words.js';
import { findDates } from './dates.js';

const L0 = '(?<![\\p{L}])';
const L1 = '(?![\\p{L}])';

const CUR = [
  ['QAR', `QAR|Qatari\\s+ri?yals?|ريالا?\\s+قطري\\w*`],
  ['OMR', `OMR|Omani\\s+ri?y?als?|ريالا?\\s+عماني\\w*`],
  ['KWD', `KWD|Kuwaiti\\s+dinars?|دينارا?\\s+كويتي`],
  ['BHD', `BHD|Bahraini\\s+dinars?|دينارا?\\s+بحريني`],
  ['AED', `AED|Dhs?\\b\\.?|DHS\\b\\.?|(?:(?:UAE|U\\.A\\.E\\.|Emirati|United Arab Emirates)\\s+)?dirhams?|درهما?(?:\\s+امارات[\\u0621-\\u064A]*)?|دراهم(?:\\s+امارات[\\u0621-\\u064A]*)?|د\\.\\s?ا\\.?`],
  ['USD', `USD|US\\s?\\$|U\\.S\\.\\s+dollars?|\\$|(?:US|American|United States)?\\s*dollars?|دولارا?(?:\\s+امريكي[\\u0621-\\u064A]*)?|دولارات(?:\\s+امريكي[\\u0621-\\u064A]*)?`],
  ['EUR', `EUR|€|euros?|يورو`],
  ['GBP', `GBP|£|pounds?\\s+sterling`],
  ['SAR', `SAR|S\\.?R\\.?(?=\\s*\\d)|﷼|(?:Saudi\\s+)?ri?yals?|ريالا?(?:\\s+سعودي[\\u0621-\\u064A]*)?|ريالات(?:\\s+سعودي[\\u0621-\\u064A]*)?|ر\\.\\s?س\\.?`],
  ['KZT', `KZT|₸|tenges?|тенге|тг\\.?|تنغ[هيا]|تينغي`],
  ['INR', `INR|₹`],
];
const CUR_RE = new RegExp(CUR.map(([, r]) => `(${edge(r)})`).join('|'), 'giu');
function edge(r) {
  // Words and codes need a word edge, signs do not.
  return r.split(/\|(?![^(]*\))/).map((x) => (/^[A-Za-z(\u0400-\u04FF\u0621-\u064A]/.test(x) ? `${L0}(?:${x})${L1}` : x)).join('|');
}
const CUR_SRC = CUR.map(([, r]) => r).join('|');
const MINOR = /^\s*(?:fils|cents?|halalas?|tiyns?|baisas?|فلسا?|فلوس|سنتا?|سنتات|هلله|هللات)(?![\p{L}])/iu;

const NUM = /\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![\d])|\d{1,2}(?:,\d{2})+,\d{3}(?:\.\d+)?(?!\d)|\d{1,3}(?:\.\d{3})+,\d{1,2}(?!\d)|\d{1,3}(?:\.\d{3}){2,}(?![\d])|\d{1,3}(?:['\u00A0]\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d{1,3}(?: \d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d+)?/g;

// One figure to a number. Returns { value, alts?, grouped }.
export function parseFigure(s) {
  let m;
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s) || /^\d{1,2}(?:,\d{2})+,\d{3}(?:\.\d+)?$/.test(s)) return { value: Number(s.replace(/,/g, '')), grouped: true };
  if (/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(s)) return { value: Number(s.replace(/\./g, '').replace(',', '.')), grouped: true };
  if (/^\d{1,3}(?:\.\d{3}){2,}$/.test(s)) return { value: Number(s.replace(/\./g, '')), grouped: true };
  if (/^\d{1,3}(?:['\u00A0 ]\d{3})+(?:[.,]\d{1,2})?$/.test(s)) return { value: Number(s.replace(/['\u00A0 ]/g, '').replace(',', '.')), grouped: true, spaced: s.includes(' ') };
  if ((m = /^([1-9]\d{0,2})\.(\d{3})$/.exec(s))) return { value: Number(s), alts: [Number(s), Number(m[1] + m[2])], grouped: false };
  if (/^\d+,\d+$/.test(s)) return { value: Number(s.replace(',', '.')), grouped: false };
  return { value: Number(s), grouped: false };
}

const MULT = /^\s?(?:(thousand|k(?![\p{L}])|الف(?:ا)?(?![\p{L}])|الاف(?![\p{L}]))|(million|mn(?![\p{L}])|مليون(?:ا)?(?![\p{L}])|ملايين(?![\p{L}]))|(billion|bn(?![\p{L}])|مليار(?:ا)?(?![\p{L}])))/iu;
const MULT_M = /^\s?[mM](?![\p{L}\p{N}])/u;

const PCT_BEFORE = /(?:^|[^\d%.,])(%[ \u00A0]?)$/; // %40, the way Arabic text often has it
const PCT = /^\s*\)?\s*(?:%|per\s?cent\b|percent(?:age)?\b|pct\b|(?:بال|في ال|ب ال)(?:ميه|مايه)(?![\p{L}]))/iu;

const UNIT_EN = '(?:(?:consecutive|calendar|working|business|full|more|further|additional|complete)\\s+)*';
const DUR = new RegExp(`^\\s*\\)?\\s*[-]?\\s*(?:${UNIT_EN}(?:(days?)|(weeks?)|(months?)|(years?)|(hours?|hrs?))\\b|(يوما?|ايام)(?![\\p{L}])|(اسبوعا?|اسابيع)(?![\\p{L}])|(شهرا?|اشهر|شهور)(?![\\p{L}])|(سنه|سنوات|سنين|عاما?|اعوام)(?![\\p{L}])|(ساعه|ساعات)(?![\\p{L}]))`, 'iu');
const UNITS = ['day', 'week', 'month', 'year', 'hour'];
const WORK = /working|business|عمل/i;
const DUAL = /(?<![\p{L}])[بلو]?(?:(يومين|يومان|يومي(?=\s+عمل))|(اسبوعين|اسبوعان)|(شهرين|شهران)|(سنتين|سنتان|عامين|عامان)|(ساعتين|ساعتان))(?:\s+عمل)?(?![\p{L}])/gu;
const SINGLE = /(?<![\p{L}])(?:(?:one|a|an)\s+(?:(day)|(week)|(month)|(year)|(hour))\b|(?:خلال|مده|لمده|كل|بعد|قبل)\s+(?:(يوم)|(اسبوع)|(شهر)|(سنه|عام)|(ساعه))|(?<=(?<!\p{L})مده (?:هذا |هذه )?(?:ال)?(?:عقد|اتفاقيه|ايجار|خدمه|تعاقد)(?: هي)?\s+)(?:(يوم)|(اسبوع)|(شهر)|(سنه|عام)|(ساعه))(?!\s+(?:عمل\s+)?واحد)|[لب]?(?:(يوما?)|(اسبوعا?)|(شهرا?)|(سنه|عاما?)|(ساعه))(?=\s+(?:عمل\s+)?واحد))(?:\s+(?:عمل\s+)?واحد(?:ا|ه)?)?(?![\p{L}\p{N}]|\s+\d)/giu;
// "half of the price", ربع الثمن: a part of the price without a figure
const PRICE_EN = '(?:the\\s+|this\\s+)?(?:(?:total|contract|full|agreed|purchase|whole)\\s+)*(?:price|value|amount|sum|fee|cost)\\b';
const PRICE_AR = '(?:من\\s+)?(?:ال|هذا\\s+ال)?(?:ثمن|قيمه|سعر|مبلغ|عقد|تكلفه)(?![\\p{L}])';
const FRACTION = new RegExp(`(?<![\\p{L}\\d-])(?:((?:(?:one|a)[\\s-]+)?half)|((?:(?:one|a)[\\s-]+)?quarter)|((?:(?:one|a)[\\s-]+)?third)|(two[\\s-]+thirds)|(three[\\s-]+quarters))(?=\\s+(?:of\\s+)?${PRICE_EN})|(?<![\\p{L}\\d])(?:(نصف)|(ربع)|(ثلث)|(ثلثا|ثلثي)|(ثلاثه\\s+ارباع))(?=\\s+${PRICE_AR})`, 'giu');
const FRACTIONS = [50, 25, 100 / 3, 200 / 3, 75];

// Professions, and then any word that is built like one ("surveyors"), when it is not a thing ("containers").
const JOBS = '(?:security\\s+)?guards?|engineers?|nurses?|drivers?|technicians?|doctors?|physicians?|professors?|lecturers?|instructors?|tutors?|mentors?|operators?|cleaners?|officers?|specialists?|experts?|managers?|directors?|accountants?|analysts?|developers?|programmers?|designers?|architects?|electricians?|plumbers?|welders?|carpenters?|painters?|mechanics|labou?rers?|foremen|foreman|surveyors?|inspectors?|auditors?|lawyers?|translators?|interpreters?|secretar(?:y|ies)|receptionists?|cooks?|chefs?|waiters?|pilots?|crew(?:\\s+members?)?|seafarers?|sailors?|divers?|paramedics?|pharmacists?|dentists?|surgeons?|therapists?|caregivers?|players?|athletes?|referees?|musicians?|artists?|actors?|performers?|dancers?|singers?|journalists?|photographers?|editors?|pupils?|children|men|women|males?|females?|apprentices?|fellows?|academics?|personnel|assistants?|coordinators?|representatives?|beneficiar(?:y|ies)|scientists?|examiners?|invigilators?|adults?|individuals?|graduates?|undergraduates?|residents?|tenants?|patients?|applicants?|nominees?|escorts?|companions?|helpers?|porters?|hosts?|hostess(?:es)?|stewards?|ushers?|librarians?|counsell?ors?|colleagues?';
const JOB_LIKE = /^\s*\)?\s*(?:[a-z-]+\s+){0,2}?([a-z]{3,}(?:ers|ors|ists|ians|ants|ees|eers|men|women))\b/i;
const NOT_A_JOB = /^(?:containers|computers|printers|monitors|servers|sensors|projectors|routers|adapt[eo]rs|chargers|trailers|covers|filters|boilers|heaters|coolers|tractors|generators|elevators|extinguishers|transformers|scanners|speakers|numbers|papers|orders|letters|posters|folders|cylinders|drawers|met(?:er|re)s|liters|quarters|others|offers|dinners|towers|compressors|motors|connectors|detectors|reactors|conditioners|calculators|radiators|ventilators|refrigerators|freezers|doors|floors|colou?rs|errors|factors|sectors|corridors|mirrors|anchors|indicators|displays|layers|stickers|markers|staplers|shredders|toners|buffers|breakers|inverters|converters|controllers|batters|bidders|suppliers|vendors|contractors|consultants|committees|fees|trees|degrees|payments|plants|grants|variants|warrants|specimen|binders|holders|hangers|lockers|counters|dispensers|mixers|blenders|cookers|dryers|washers|loaders|lifters|cutters|grinders|hammers|screwdrivers|spanners|rulers|erasers|registers|chapters|corners|headers|parameters|semesters|centers|banners|flyers|tenders|vouchers|receivers|transmitters|amplifiers|simulators|resistors|capacitors|semiconductors|processors|actuators|regulators|exhibitors|visitors)$/i;
const PERSON = new RegExp(String.raw`^\s*\)?\s*(?:(?:enrolled|registered|selected|eligible|new|international|male|female|full-time|part-time|listed|named|following|of the|graduate|undergraduate|master'?s|bachelor'?s|university|final-year|exchange)\s+){0,3}(students?|participants?|employees?|persons?|people|workers?|trainees?|attendees?|delegates?|scholars?|candidates?|staff|supervisors?|accompanying|chaperones?|coaches|coach|visitors?|members?|guests?|passengers?|volunteers?|interns?|teachers?|researchers?|travell?ers?|names?|${JOBS})\b`, 'i');
const PERSON_AR = /^\s*\)?\s*(?:من\s+)?(?:ال)?(طلاب|طالبا?|طالبات|طالبه|طلبه|مشاركا?|مشاركين|مشاركون|مشاركه|مشاركات|موظفا?|موظفين|موظفون|موظفه|موظفات|شخصا?|اشخاص|عاملا?|عمال|متدربا?|متدربين|متدربون|مرشحا?|مرشحين|مشرفا?|مشرفين|عضوا?|اعضاء|اسما?|اسماء|ضيفا?|ضيوف|باحثا?|باحثين|باحثون|باحثات|مدربا?|مدربين|مدربون|معلما?|معلمين|معلمون|معلمات|مهندسا?|مهندسين|مهندسون|حارسا?|حراس|سايقا?|سايقين|فنيا?|فنيين|طبيبا?|اطباء|ممرضا?|ممرضين|ممرضات|لاعبا?|لاعبين|متطوعا?|متطوعين|متطوعون|زايرا?|زوار|مسافرا?|مسافرين|مندوبا?|مندوبين|طفلا?|اطفال|تلميذا?|تلاميذ|تلميذات|مريضا?|مرضي|راكبا?|ركاب|منشدا?|منشدين|عازفا?|عازفين|ممثلا?|ممثلين|مترجما?|مترجمين|مترجمات|مرافقا?|مرافقين|مستفيدا?|مستفيدين|مقيما?|مقيمين|ساكنا?|سكان|مستخدما?|مستخدمين|طباخا?|طباخين|بستانيا?|بستانيين|محاضرا?|محاضرين|مصورا?|مصورين|متسابقا?|متسابقين|رجلا?|رجال|منظفا?|منظفين|مشتركا?|مشتركين|منقذا?|منقذين)(?![\p{L}])/u;
const UNIT = /^\s*\)?\s*(?:(?:new|additional|more|further|split|complete|identical|original|of the)\s+){0,2}(units?|pieces?|pcs?|sets?|items?|boxes|box|cartons?|copies|copy|originals?|devices?|laptops?|chairs?|desks?|licen[cs]es?|quotations?|quotes?|offers?|bids?|installments?|instalments?|rooms?|seats?|tables?|pumps?|cameras?|servers?|printers?|monitors?|vehicles?|cars?|bags?|rolls?|pallets?|tonnes?|tons?|kg|metres?|meters?|panels?|lamps?|tablets?)\b/i;
const UNIT_AR = /^\s*\)?\s*(?:ال)?(وحده|وحدات|قطعه|قطع|جهازا?|اجهزه|طقما?|اطقم|صندوقا?|صناديق|نسخه|نسخ|كرسيا?|كراسي|مكتبا?|مكاتب|رخصه|رخص|عروض|عرضا?|دفعات|دفعه|اقساط|قسطا?|مقعدا?|مقاعد|طاوله|طاولات|غرفه|غرف|حاسوبا?|حواسيب|شاشه|شاشات|كاميرا|كاميرات|مضخه|مضخات|طابعه|طابعات|مركبه|مركبات)(?![\p{L}])/u;

// Things that look like numbers and are not values.
const EMAIL = /(?<![\w.+-])[\w.+-]{1,64}@[\w-]+\.[\w.-]+|https?:\/\/\S+|www\.\S+/gi;
const PHONE = /(?<![\w])(?:\+|00)\d[\d\s().-]{6,}\d/g;
const LABELLED = /(?<![\p{L}])(?:tel(?:ephone)?|phone|mobile|mob|fax|whatsapp|p\.?\s?o\.?\s?box|po box|trn|vat\s+(?:reg(?:istration)?\.?\s*)?(?:no|number)|tax\s+(?:registration\s+)?(?:no|number)|trade\s+licen[cs]e(?:\s+(?:no|number))?|licen[cs]e\s+(?:no|number)|registration\s+(?:no|number)|passport(?:\s+(?:no|number))?|emirates\s+id|id\s+(?:no|number)|iban|account\s+(?:no|number)|swift|postal\s+code|هاتف|جوال|موبايل|متحرك|فاكس|ص\.?\s?ب|صندوق بريد|الرقم الضريبي|رقم التسجيل الضريبي|رقم الرخصه|رخصه تجاريه(?: رقم)?|الرخصه التجاريه(?: رقم)?|رقم الهويه|جواز السفر(?: رقم)?|رقم الحساب|رقم الايبان|السجل التجاري(?: رقم)?)(?![\p{L}])\.?\s*(?:no\.?|number|#|رقم)?\s*[:.#(]*\s*([A-Z0-9][A-Z0-9\s\-/+().]*\d)/giu;
const IBAN = /(?<![A-Z0-9])[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{3,4}){3,8}(?![A-Z0-9])/g;
const CLAUSE = /(?<![\p{L}])(?:clauses?|articles?|sections?|sub-?clauses?|paragraphs?|annex(?:es)?|appendix|appendices|schedule|exhibit|attachments?|amendment|addendum|page|pages|step|version|rev(?:ision)?\.?|stage|milestone|instal?ments?|payment|option|batch|group|semester|week|month|day|year|table|figure|phase|lot|level|grade|floor|building|room|block|gate|part|chapter|items?\s+no|line|البند|البندين|البنود|بند|الماده|المادتين|ماده|المواد|الفقره|فقره|الملحق|ملحق|المرفق|مرفق|الجدول|جدول|التعديل|تعديل|صفحه|القسم|المرحله|مرحله|الدفعه|القسط|الطابق|مبني|غرفه|الجزء|الفصل)\s*(?:no\.?|number|nos\.?|رقم)?\s*[(#:]?\s*\d{1,3}(?:[.\-/]\d{1,2})*(?![\d%]|\s*(?:%|per ?cent|(?:working |business |calendar )?(?:days?|weeks?|months?|years?)\b|(?:يوما?|ايام|شهرا?|اشهر|سنه|سنوات|اسبوعا?|اسابيع)(?![\p{L}]))|[.,]\d)\)?(?:\s*(?:,|and|to|of|&|-|او|و|من)\s*\d+(?:\.\d+)+)*/giu;
const PAGE_OF = /(?<![\p{L}])(?:page|صفحه)\s*\d+\s*(?:of|من|\/)\s*\d+/giu;
const CODE = /(?<![\p{L}\p{N}])(?=[A-Z0-9\u0621-\u064A/._-]*\d)(?=[A-Z0-9\u0621-\u064A/._-]*[A-Z\u0621-\u064A])[A-Z0-9\u0621-\u064A]{1,12}(?:[-/._][A-Z0-9\u0621-\u064A]{1,12}){0,5}(?:[-/._](?:[A-Z0-9\u0621-\u064A]{1,12}|(?<=\d[-/])[A-Z][a-z]{1,2}))(?![\p{L}\p{N}])/gu;
const MODEL = /(?<![\p{L}\p{N}])(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{2,14}(?![\p{L}\p{N}])/gu;
// AED500, 5KG, 3M are values written without a space, not model numbers.
const STUCK = /^(?:AED|DHS?|USD|EUR|SAR|KZT|GBP|QAR|OMR)\d+$|^\d+(?:AED|DHS?|USD|EUR|SAR|KZT|KG|KM|M|K|MM|CM|PCS|GB|TB|W|KW)$/;
const NUMBERED = /(?<![\p{L}])(?:(?:no|nos|nr|number|ref(?:erence)?|رقم|الرقم|المرجع)\s*[.:#]*|#)\s*:?\s*\(?\s*(\d[\d\-/]*)/giu;
// "Order: 4500123", "Invoice 2027-311", "DN 88120": a number after the name of a document.
const NAMED = new RegExp(`(?<![\\p{L}])(?:contract|agreement|order|invoice|quotation|quote|delivery\\s+note|p\\.?o\\.?|l\\.?p\\.?o\\.?|d\\.?n\\.?|inv|عقد|العقد|فاتوره|الفاتوره|امر\\s+(?:ال)?(?:شراء|عمل|شغل|تكليف|توريد)|سند\\s+(?:ال)?تسليم|(?:offer|tender|request)(?=[^\\d\\p{L}]*(?:no|number|ref)?[^\\d\\p{L}]*\\d+[-/]\\d))\\s*(?:(?:no|number|ref|id|رقم)\\s*\\.?)?\\s*[:#-]?\\s*(\\d[\\d/-]{2,14}\\d)(?![\\d]|[.,]\\d|\\s*(?:%|days?|(?:${CUR_SRC})))`, 'giu');
// "Payment: net 90", "terms net 30"
const NET = /(?<![\p{L}])(?:payments?|payable|terms|paid|due|invoices?)(?![\p{L}])[^.\n\d]{0,30}\bnet\s*-?\s*(\d{1,3})(?![\d.,]*\d|\s*(?:%|\p{L}))/giu;
const NUMBER_OF = /(?:\bno\.?|number|#|№|رقم|\b(?:contract|agreement|order|invoice|quotation|offer|ref\.?|reference))\s*:?\s*$/i;
const TIME = /(?<!\d)\d{1,2}:\d{2}(?::\d{2})?(?:\s?[ap]\.?m\.?)?(?!\d)|(?<!\d)\d{1,2}\s?[ap]\.?m\.?(?![\p{L}])/giu;
const LEAD = /^[ \t]*(?:\(?(\d{1,2}(?:[.\-]\d{1,2}){1,3})\)?[.):]?(?=\s+[^\d\s%]|\t)|\(?(\d{1,2})[.):](?=\s|\t|[\p{L}])|\((\d{1,2})\)(?=\s))/gmu;

const BIGGEST = 1e15; // above it a number is not exact any more, and no contract has it

export function findValues(text, opts = {}) {
  const N = normal(text);
  const src = N.n;
  const used = [];
  const free = (s, e) => !used.some((x) => s < x.ne && e > x.ns);
  const out = [];
  const mark = (ns, ne, type, more = {}) => {
    if (!free(ns, ne)) return null;
    const [s, e] = N.span(ns, ne);
    const v = { type, s, e, ns, ne, ...more };
    used.push(v);
    out.push(v);
    return v;
  };

  // 1. Masks: things that hold digits and are not values.
  for (const m of src.matchAll(EMAIL)) mark(m.index, m.index + m[0].length, 'link');
  for (const d of findDates(text, N)) { if (free(d.ns, d.ne)) { used.push(d); out.push({ ...d, form: 'figures' }); } }
  for (const m of src.matchAll(PAGE_OF)) mark(m.index, m.index + m[0].length, 'label');
  for (const m of src.matchAll(IBAN)) if (/\d{6}/.test(m[0].replace(/\s/g, ''))) mark(m.index, m.index + m[0].length, 'id');
  // "as we said on the phone: 24 months": a period is not a number of a phone.
  // "Swift pays 50,000": a firm with this name and a sentence behind it
  for (const m of src.matchAll(LABELLED)) { if (/(?:^|\s)[a-z]{2,}\s+[a-z]{2,}\s/.test(m[1]) || /^(?:pays?|gives?|gets?|has|will|shall|must|may|can|sells?|buys?|orders?|rents?|sends?|takes?|brings?|needs?|delivers?|offers?|keeps?|does)\s/.test(m[1])) continue; const s = m.index + m[0].length - m[1].length; if (m[1].length < 4 && /^\s*(?:working |calendar )?(?:days?|weeks?|months?|years?|hours?|يوما?|ايام|اسبوع|اسابيع|شهرا?|اشهر|سنه|سنوات)(?!\p{L})/u.test(src.slice(s + m[1].length))) continue; mark(s, s + m[1].length, 'id'); }
  for (const m of src.matchAll(PHONE)) mark(m.index, m.index + m[0].length, 'phone');
  for (const m of src.matchAll(TIME)) mark(m.index, m.index + m[0].length, 'time');
  // "the employees of the annex (8 persons)": 8 is not the number of the annex.
  for (const m of src.matchAll(CLAUSE)) { const rest = src.slice(m.index + m[0].length, m.index + m[0].length + 60); if (/\(\s*\d+$/.test(m[0]) && (PERSON.test(rest.replace(/^\s*\)?/, ' ')) || PERSON_AR.test(rest)) && !/^\s*\)/.test(rest)) continue; if (/:\s*\d+$/.test(m[0]) && (PERSON.test(rest) || UNIT.test(rest) || PERSON_AR.test(rest) || UNIT_AR.test(rest))) continue; 
    // "level 1, 9.5 square metres": the last number has its own unit
    const tail = /\s*(?:,|،|&|\band\b|\sو)\s*\d[\d.,]*$/u.exec(m[0]);
    const cut = tail && new RegExp(`^\\s*(?:%|per ?cent|sq|square|m2|m²|met(?:re|er)s?\\b|km\\b|kg\\b|(?:${CUR_SRC})|(?:working |calendar )?(?:days?|weeks?|months?|years?|hours?)\\b|متر|يوما|ايام|شهرا|اشهر)`, 'iu').test(rest) ? tail[0].length : 0;
    mark(m.index, m.index + m[0].length - cut, 'label'); }
  for (const m of src.matchAll(NET)) { const s = m.index + m[0].length - m[1].length; mark(s, s + m[1].length, 'duration', { value: Number(m[1]), unit: 'day', working: false, form: 'figures', core: [s, s + m[1].length] }); }
  if (!opts.cell) {
    for (const m of src.matchAll(LEAD)) {
      const num = m[1] || m[2] || m[3];
      const rest = src.slice(m.index + m[0].length, m.index + m[0].length + 24);
      // "4.2 The price" is a clause number, "4.5 % of" and "2.5 million" are values.
      if (m[1] && !m[0].includes('(') && (PCT.test(rest) || MULT.test(rest) || DUR.test(rest) || new RegExp(`^\\s*(?:${CUR_SRC})`, 'iu').test(rest))) continue;
      mark(m.index, m.index + m[0].length, 'clause', { num: num.replace(/-/g, '.') });
    }
  }
  // "م د/118/2027": two single letters before the number. "و ن/204" is "and" and a number.
  for (const m of src.matchAll(/(?<![\p{L}\p{N}])(?![ولبفك] )[\u0621-\u064A] [\u0621-\u064A][-/]\d{1,6}(?:[-/]\d{2,6}){0,2}(?![\p{L}\p{N}])/gu)) mark(m.index, m.index + m[0].length, 'code', { code: text.slice(...N.span(m.index, m.index + m[0].length)) });
  for (const m of src.matchAll(CODE)) {
    if (new RegExp(`^(?:${CUR_SRC})[-./]`, 'iu').test(m[0]) && /^[^\d]*[-./]?[\d.,]+$/.test(m[0]) && !(/^\p{L}+-\d/u.test(m[0]) && NUMBER_OF.test(src.slice(Math.max(0, m.index - 16), m.index)))) continue; // AED-500, but "Contract No. DH-6"
    if (/^[\u0621-\u064A.]+$/.test(m[0].replace(/[\d.,]+$/, '')) && !/[-/]/.test(m[0])) continue;
    mark(m.index, m.index + m[0].length, 'code', { code: text.slice(...N.span(m.index, m.index + m[0].length)) });
  }
  for (const m of src.matchAll(MODEL)) if (!STUCK.test(m[0])) mark(m.index, m.index + m[0].length, 'code', { code: m[0] });
  for (const m of src.matchAll(NAMED)) { const s = m.index + m[0].length - m[1].length; if (!/^(?:19|20)\d\d$/.test(m[1])) mark(s, s + m[1].length, 'code', { code: m[1] }); }
  for (const m of src.matchAll(NUMBERED)) { const s = m.index + m[0].length - m[1].length; mark(s, s + m[1].length, 'code', { code: m[1] }); }

  // 2. Currency words and signs.
  const cur = [];
  for (const m of src.matchAll(CUR_RE)) {
    const i = m.slice(1).findIndex((x) => x !== undefined);
    // "Contract No. DH-6": letters of a number, not a currency
    if (/^-\d/.test(src.slice(m.index + m[0].length)) && NUMBER_OF.test(src.slice(Math.max(0, m.index - 16), m.index + m[0].length - m[0].trimStart().length))) continue;
    if (free(m.index, m.index + m[0].length)) {
      const lead = m[0].length - m[0].trimStart().length;
      cur.push({ code: CUR[i][0], ns: m.index + lead, ne: m.index + m[0].length, used: false });
    }
  }
  const curBefore = (ns) => { const c = cur.find((x) => x.ne <= ns && ns - x.ne <= 6 && /^[\s:.(-]*$/.test(src.slice(x.ne, ns))); return c && !c.used ? c : null; };
  const curAfter = (ne) => { const c = cur.find((x) => x.ns >= ne && x.ns - ne <= 4 && /^[\s)/-]*$/.test(src.slice(ne, x.ns))); return c && !c.used ? c : null; };

  // 3. Durations without a figure: "two months" is one word in Arabic, شهرين.
  for (const m of src.matchAll(DUAL)) { const i = m.slice(1).findIndex((x) => x !== undefined); mark(m.index, m.index + m[0].length, 'duration', { value: 2, unit: UNITS[i], working: WORK.test(m[0]), form: 'words', dual: true }); }
  // "a day" and كل يوم are often part of a phrase. "one day" and يوم واحد are a period that somebody agreed on.
  for (const m of src.matchAll(SINGLE)) { const i = m.slice(1).findIndex((x) => x !== undefined) % 5; const said = /^one\b|واحد/i.test(m[0]); mark(m.index, m.index + m[0].length, 'duration', { value: 1, unit: UNITS[i], working: WORK.test(m[0]), form: 'words', ...(said ? { single: true } : { soft: true }) }); }
  for (const m of src.matchAll(FRACTION)) { const i = m.slice(1).findIndex((x) => x !== undefined) % 5; mark(m.index, m.index + m[0].length, 'percent', { value: FRACTIONS[i], form: 'words', fraction: true, core: [m.index, m.index + m[0].length] }); }

  // 4. Figures and number words.
  const figs = [];
  for (let m, re = new RegExp(NUM.source, 'g'); (m = re.exec(src));) {
    let raw = m[0];
    const ns = m.index;
    const prev = src[ns - 1] || ' ';
    if (raw.includes(' ')) {
      // 386 000 with plain spaces: a number when a currency is next to it, or when nothing else is in the cell.
      const alone = src.trim() === raw || /^\s*$/.test(src.slice(0, ns) + src.slice(ns + raw.length));
      const long = / \d{3} \d{3}(?:\D|$)/.test(raw) || new RegExp(`^\\s*\\([^()\\n]{5,120}\\)\\s*(?:${CUR_SRC})`, 'iu').test(src.slice(ns + raw.length));
      if (!(alone || long || curBefore(ns) || curAfter(ns + raw.length))) { raw = raw.split(' ')[0]; re.lastIndex = ns + raw.length; }
    }
    let ne = ns + raw.length;
    if (!free(ns, ne)) { continue; }
    if (/[\p{L}_#@\\]/u.test(prev) && !cur.some((c) => c.ne === ns)) { // digits stuck to a word: a model number, unless it is a currency or an Arabic prefix
      if (!/[\u0621-\u064A]/.test(prev)) { while (ne < src.length && /[\p{L}\p{N}]/u.test(src[ne])) ne++; mark(ns, ne, 'code', { code: src.slice(ns, ne) }); re.lastIndex = ne; continue; }
    }
    const nextCh = src[ne] || ' ';
    if (/[A-Za-z]/.test(nextCh) && !MULT.test(src.slice(ne)) && !MULT_M.test(src.slice(ne)) && !cur.some((c) => c.ns === ne) && !DUR.test(src.slice(ne)) && !UNIT.test(src.slice(ne)) && !/^(st|nd|rd|th)\b/i.test(src.slice(ne))) {
      while (ne < src.length && /[\p{L}\p{N}]/u.test(src[ne])) ne++;
      mark(ns, ne, 'code', { code: src.slice(ns, ne) }); re.lastIndex = ne; continue;
    }
    if (/^(st|nd|rd|th)\b/i.test(src.slice(ne))) { mark(ns, ne + 2, 'ordinal'); continue; }
    if (raw.replace(/\D/g, '').length >= 10 && !/[.,' \u00A0]/.test(raw)) { mark(ns, ne, 'id'); continue; }
    const f = parseFigure(raw);
    if (!(f.value < BIGGEST)) { mark(ns, ne, 'toolong'); re.lastIndex = ne; continue; }
    figs.push({ ns, ne, raw, ...f });
  }

  const classify = (x, form) => {
    const rest = () => src.slice(x.ne);
    let { value } = x;
    let ne = x.ne;
    const more = { form };
    if (x.alts) more.alts = x.alts;
    if (x.odd) more.odd = x.odd;
    let core = [x.ns, x.ne];
    let before = curBefore(x.ns);
    if (form === 'words') {
      // "twenty-five thousand and no/100 dirhams"
      const f = /^\s*,?\s*(?:and|و)\s*(no|nil|zero|xx|\d{1,2})\s?\/\s?100(?!\d)/i.exec(rest());
      if (f) { const c = Number(f[1]) || 0; value = round2(value + c / 100); ne += f[0].length; more.minorPart = true; if (c) core = [x.ns, ne]; }
    }
    if (form === 'figures') {
      const mm = MULT.exec(rest());
      if (mm) { const k = mm[1] ? 1e3 : mm[2] ? 1e6 : 1e9; value *= k; ne += mm[0].length; more.scaled = k; delete more.alts; } else if (before && MULT_M.test(rest())) { value *= 1e6; ne += MULT_M.exec(rest())[0].length; more.scaled = 1e6; delete more.alts; }
    }
    const tail = src.slice(ne);
    const pct = PCT.exec(tail);
    if (pct) return mark(x.ns, ne + pct[0].length, 'percent', { ...more, value, words: x.words, core });
    const lead = form === 'figures' && value <= 1000 ? PCT_BEFORE.exec(src.slice(Math.max(0, x.ns - 3), x.ns)) : null;
    if (lead && free(x.ns - lead[1].length, ne)) return mark(x.ns - lead[1].length, ne, 'percent', { ...more, value, core });
    let after = curAfter(ne);
    // "100 AED 200 AED": the sign belongs to the number before it when that number has no other sign.
    if (before && after && before.used) before = null;
    const c = before || after;
    if (c) {
      c.used = true;
      let ns = x.ns;
      if (c === before) ns = c.ns; else ne = c.ne;
      // "... dirhams and fifty fils"
      const m2 = /^\s*(?:,\s*)?(?:and|و)\s*/i.exec(src.slice(ne));
      if (m2) {
        let at = ne + m2[0].length;
        // "... dirhams and fils ninety"
        const lead = /^(?:fils|halalas?|cents?|tiyi?n)\s+(?=\d|[a-z])/i.exec(src.slice(at));
        if (lead) at += lead[0].length;
        const q = /^(\d{1,2}|(?:no|nil|zero)(?=\s?\/))(?:\s?\/\s?100)?/i.exec(src.slice(at));
        const w = q ? null : wordAt(at) || (src[ne + m2[0].trimEnd().length - 1] === 'و' ? wordAt(at) : null);
        const end = q ? at + q[0].length : w ? w.ne : -1;
        const small = q ? Number(q[1]) || 0 : w ? w.value : 0;
        if (end > 0 && small < 100) {
          const mi = MINOR.exec(src.slice(end));
          if (mi || lead || (q && q[0].includes('100'))) { value += small / 100; ne = end + (mi ? mi[0].length : 0); more.minorPart = true; if (w) w.taken = true; }
        }
      }
      return mark(ns, ne, 'money', { ...more, value: round2(value), currency: c.code, core, words: x.words });
    }
    // "600/-": an amount of money as shops in the Gulf write it
    const shop = form === 'figures' && /^\s?\/[-=](?![\d\p{L}])/u.exec(tail);
    if (shop) return mark(x.ns, ne + shop[0].length, 'money', { ...more, value: round2(value), currency: null, core });
    if (MINOR.test(tail) && !DUR.test(tail)) return mark(x.ns, ne, 'minor', { ...more, value });
    const du = DUR.exec(tail);
    if (du && Number.isInteger(value * 2)) {
      const i = du.slice(1).findIndex((z) => z !== undefined) % 5;
      let end = ne + du[0].length;
      const w = /^\s+(عمل)(?![\p{L}])/u.exec(src.slice(end));
      if (w) end += w[0].length;
      return mark(x.ns, end, 'duration', { ...more, value, unit: UNITS[i], working: WORK.test(du[0]) || !!w || (UNITS[i] === 'hour' && /^\s+of work\b/i.test(src.slice(end))), core: [x.ns, x.ne] });
    }
    const p = PERSON.exec(tail) || PERSON_AR.exec(tail);
    if (p && Number.isInteger(value)) return mark(x.ns, ne + p[0].length, 'number', { ...more, value, noun: 'person', nounText: p[1], core: [x.ns, x.ne] });
    const u = UNIT.exec(tail) || UNIT_AR.exec(tail);
    if (u) return mark(x.ns, ne + u[0].length, 'number', { ...more, value, noun: 'unit', nounText: u[1], core: [x.ns, x.ne] });
    const j = JOB_LIKE.exec(tail);
    if (j && !NOT_A_JOB.test(j[1]) && Number.isInteger(value) && value > 1 && value < 1000 && !/[^\s\p{L}()-]/u.test(j[0])) more.like = j[1];
    if (form === 'figures' && !x.grouped && /^(19|20)\d\d$/.test(x.raw)) return mark(x.ns, ne, 'year', { value });
    return mark(x.ns, ne, 'number', { ...more, value, grouped: x.grouped, core: [x.ns, x.ne] });
  };

  const words = findWords(text, N).filter((w) => free(w.ns, w.ne));
  const wordAt = (at) => words.find((w) => w.ns === at || (w.ns === at - 1 && src[at - 1] === 'و') || (w.ns <= at && w.ns >= at - 1));
  const items = [...figs.map((x) => ['figures', x]), ...words.map((x) => ['words', { ...x, orig: x }])].sort((a, b) => a[1].ns - b[1].ns);
  for (const [form, x] of items) {
    if (x.orig?.taken || !free(x.ns, x.ne)) continue;
    if (x.value === null) { mark(x.ns, x.ne, 'oddwords', { form, value: null, odd: x.odd, core: [x.ns, x.ne] }); continue; }
    classify(x, form);
  }

  // The Arabic definite form puts the number after the noun: الطلاب التسعة
  for (const v of out) {
    if (v.type === 'number' && !v.noun && v.form === 'words') {
      const p = /(?:^|[^\p{L}])(?:ال)(طلاب|طلبه|طالبات|مشاركين|مشاركون|موظفين|موظفون|عمال|اشخاص|متدربين|مرشحين)\s*$/u.exec(src.slice(0, v.ns).replace(/ال$/, ''));
      if (p && /^ال/.test(src.slice(v.ns - 2, v.ns))) { v.noun = 'person'; v.nounText = p[1]; }
    }
  }
  out.sort((a, b) => a.ns - b.ns);
  // core: the place of the number itself, without the currency or the unit
  const place = (x) => (x?.core ? { ...x, core: [N.at[x.core[0]], N.span(x.core[0], x.core[1])[1]] } : x);
  return pairUp(out, src, N).map(({ ns, ne, ...v }) => { const x = place(v); if (x.fig) { x.fig = place(x.fig); x.twin = place(x.twin); } return x; });
}

export const cents = (x) => Math.round(x * 100);
export const round2 = (x) => Math.round((x + Number.EPSILON * Math.sign(x)) * 100) / 100;

const FILLER = `(?:only|say|per (?:year|annum|month|day)|yearly|annually|monthly|net|gross|(?:excluding|including|excl\\.?|incl\\.?|without|with|plus|before) (?:\\d+ ?% )?vat|سنويا|شهريا|in words|in figures|i\\.e\\.?|namely|being|and|equal to|total|amount|sum|of|uae|dirhams?|فقط|لا غير|اي|كتابه|رقما|بالحروف|بالارقام|مبلغ|مبلغا|وقدره|قدره|(?:${CUR_SRC}))`;
const GAP = new RegExp(`^[\\s"'\\[\\](){}:،,;./=-]*(?:${FILLER}[\\s"'\\[\\](){}:،,;./=-]*)*$`, 'iu');
const STRONG_GAP = /[([{/=:-]|only|say|in words|فقط|كتابه|بالحروف/i;

// "(twenty-xyz thousand dirhams)": the number breaks off at a word that is not a number, and the amount goes on.
const TAIL = new RegExp(`\\s*(?:${CUR_SRC}|only|فقط|لا غير)[\\s.,/-]*$`, 'iu');
const MORE = new RegExp(`(?<![\\p{L}])(?:hundred|thousand|million|الف|الفا|الاف|ميه|مايه|مليون|${CUR_SRC})`, 'iu');
function brokenWords(a, b, src, N) {
  if (b.form !== 'words' || !/[([]\s*$/.test(src.slice(a.ne, b.ns)) || a.type !== 'money' || !['number', 'oddwords'].includes(b.type)) return null;
  const close = src.slice(b.ne, b.ne + 200).search(/[)\]]/);
  let rest = close < 0 ? '' : src.slice(b.ne, b.ne + close);
  if (!/^\s*-?\s*[\p{L}]/u.test(rest) || !(MORE.test(rest) || /^-\p{L}/u.test(rest))) return null;
  for (let i = 0; i < 4 && TAIL.test(rest); i++) rest = rest.replace(TAIL, '');
  if (!/\p{L}/u.test(rest)) return null;
  const [s, e] = N.span(b.ns, b.ne + rest.length);
  return { ...b, type: 'oddwords', value: null, odd: [rest.replace(/^[\s-]+/, '').split(/\s+/)[0]], s, e, ne: b.ne + rest.length, core: [b.ns, b.ne + rest.length] };
}

// "AED 386,000 (three hundred eighty-six thousand)" is one value written twice.
function pairUp(list, src, N) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    let b = list[i + 1];
    const can = (x) => x && x.form && ['money', 'percent', 'duration', 'number', 'oddwords'].includes(x.type) && !x.dual && !x.soft && !x.single && !x.fraction;
    if (can(a) && can(b) && a.form !== b.form) {
      const gap = src.slice(a.ne, b.ns);
      const broken = brokenWords(a, b, src, N);
      if (broken) { while (list[i + 2] && list[i + 2].ns < broken.ne) list.splice(i + 2, 1); b = broken; }
      const odd = (x) => x.type === 'oddwords';
      const type = odd(a) ? b.type : odd(b) ? a.type : a.type !== 'number' ? a.type : b.type;
      const fits = a.type === b.type || odd(a) || odd(b) || (a.type === 'number' && !a.noun) || (b.type === 'number' && !b.noun);
      const oneCurrency = a.type !== 'money' || b.type !== 'money' || a.currency === b.currency;
      // In "thirty (30) days" the bracket stands between the word and the figure.
      // "above AED 5,000 three written offers are collected": the word counts the offers.
      const counts = /^\s*$/.test(gap) && a.form === 'figures' && b.type === 'number' && !b.currency && b.value < a.value / 10 && /^\s+(?!only\b|and\b|dirhams?\b|dollars?\b|euros?\b|aed\b|usd\b|فقط|لا غير|درهم|دولار|ريال)\p{L}{3}/iu.test(src.slice(b.ne));
      // "for one lift 650 dirhams", "المصعد الواحد 650 درهما": the word counts the lifts.
      const ofOne = a.form === 'words' && a.value === 1 && b.value > 1 && /^\s*[:=-]?\s*$/.test(gap);
      // "for the five buses 36,000 dirhams", "الحافلات الخمس 36,000 درهم": the word counts the buses
      const ofSome = a.form === 'words' && a.type === 'number' && !a.currency && a.value > 1 && b.type === 'money' && b.value > a.value * 10 && /^\s*$/.test(gap);
      // "at the rate of 3.67 for one US dollar: AED 31,234": two amounts, not one amount written twice
      const apart = !oneCurrency && a.currency && b.currency && a.value !== b.value && !odd(a) && !odd(b) && !/\(/.test(gap);
      // "For 60 rooms: two bedside tables, one desk": the word counts other things than the figure
      const others = a.form === 'figures' && a.type === 'number' && b.type === 'number' && a.value !== b.value && !/[([]/.test(gap) && (() => {
        const n = /\p{L}{3,}/u.exec(src.slice((a.core ?? [a.ns, a.ne])[1], a.ne))?.[0].slice(0, 5);
        const m = /^\s+((?:\p{L}+[ \t]+){0,2}\p{L}{3,})/u.exec(src.slice((b.core ?? [b.ns, b.ne])[1]));
        return !!n && !!m && !/^(?:only|and|in words|فقط|لا غير)/i.test(m[1]) && !m[1].toLowerCase().includes(n.toLowerCase());
      })();
      // "Price for one: AED 90": the word names the unit, it is not a number of its own.
      if (ofOne && /[:=]/.test(gap) && b.type === 'money') { list.splice(i, 1); i--; continue; }
      if (fits && !counts && !ofOne && !ofSome && !apart && !others && gap.length <= 60 && GAP.test(gap) && (STRONG_GAP.test(gap) || (type === 'money' && /^\s*$/.test(gap))) && !/\n.*\n/.test(gap)) {
        const fig = a.form === 'figures' ? a : b;
        const word = a.form === 'words' ? a : b;
        const main = odd(a) ? b : odd(b) ? a : a.type !== 'number' ? a : b.type !== 'number' ? b : a.noun ? a : b;
        out.push({
          ...main, type, s: a.s, e: b.e, ns: a.ns, ne: b.ne, form: 'both', value: fig.value, alts: fig.alts, core: fig.core,
          unit: a.unit || b.unit, working: a.working || b.working, noun: a.noun || b.noun, nounText: a.nounText || b.nounText,
          currency: fig.currency || word.currency, oneCurrency,
          fig: { value: fig.value, s: fig.s, e: fig.e, core: fig.core, currency: fig.currency }, twin: { value: word.value, s: word.s, e: word.e, core: word.core, currency: word.currency, ...(word.odd ? { odd: word.odd } : {}) },
          odd: undefined, like: a.like ?? b.like,
        });
        i++;
        continue;
      }
    }
    out.push(a);
  }
  return out;
}
