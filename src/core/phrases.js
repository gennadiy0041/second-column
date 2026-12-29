// Words that change the sense of a clause while every number stays the same: who pays, must or may, before or after,
// for each day or for each week. Compared only when each language has exactly one reading in the clause.

import { normal } from './normal.js';

const BUYER = 'buyer|purchaser|client|customer|employer|tenant|lessee';
const SELLER = 'supplier|seller|vendor|contractor|provider|consultant|landlord|lessor';
const BUYER_AR = 'مشتري|عميل|زبون|مستاجر|صاحب العمل';
const SELLER_AR = 'مورد|بايع|مقاول|متعهد|مزود|موجر|مستشار';
const EN = `(?:(${BUYER})|(${SELLER})|(first party)|(second party))`;
const AR = `(?:(?:ال)?(?:(${BUYER_AR})|(${SELLER_AR}))|(?:ال)?طرف (?:(الاول)|(الثاني)))(?![\\p{L}])`;
const WHO = ['buyer', 'supplier', 'first party', 'second party'];
const AGAINST = { buyer: 'supplier', supplier: 'buyer', 'first party': 'second party', 'second party': 'first party' };

const PAY_EN = [
  new RegExp(`\\b${EN}\\s+(?:(?:shall|must|will|should|may|has to|is to|agrees to)\\s+)?(?:(?:also|alone|then)\\s+)?(?:pays?|bears?|covers?|settles?|reimburses?)\\b`, 'giu'),
  new RegExp(`\\b(?:paid|borne|covered|settled)\\s+by\\s+(?:the\\s+)?${EN}`, 'giu'),
  new RegExp(`\\bat\\s+the\\s+(?:expense|cost)\\s+of\\s+(?:the\\s+)?${EN}|\\bat\\s+the\\s+${EN}['’]s\\s+(?:own\\s+)?(?:expense|cost)`, 'giu'),
  // "The Seller replaces broken pieces at its own cost"
  new RegExp(`\\b${EN}\\s+(?:(?:shall|must|will|should|has to|is to)\\s+)?(?!pays?\\b|bears?\\b|covers?\\b)[a-z]+(?:(?!${BUYER}|${SELLER})[^.;\\n]){0,120}?\\bat\\s+(?:its|his|her|their)\\s+(?:own\\s+)?(?:expense|cost)\\b`, 'giu'),
];
const PAY_AR = [
  new RegExp(`(?<![\\p{L}])(?:و)?(?:ي|ت)(?:دفع|سدد|تحمل|غطي)\\s+${AR}`, 'gu'),
  new RegExp(`(?:يلتزم|يقوم|يتعهد)\\s+${AR}\\s+ب(?:دفع|سداد|تحمل)`, 'gu'),
  new RegExp(`(?<![\\p{L}])${AR}\\s+(?:هو من\\s+|وحده\\s+)?(?:ي|ت)(?:دفع|سدد|تحمل)`, 'gu'),
  new RegExp(`علي\\s+(?:نفقه|حساب|عاتق)\\s+${AR}`, 'gu'),
  new RegExp(`(?<![\\p{L}])(?:و)?(?:س)?(?!(?:ي|ت)(?:دفع|سدد|تحمل))(?:ي|ت)[\\u0621-\\u064A]{2,}\\s+${AR}(?:(?!${BUYER_AR}|${SELLER_AR})[^.;؛\\n]){0,120}?علي\\s+(?:نفقته|نفقتها|حسابه|حسابها)(?![\\p{L}])`, 'gu'),
];
// What each kind is called on the sheet
export const KEY_WORDS = { payer: 'who pays', duty: 'must or may', vat: 'with or without VAT', without: 'without', order: 'before or after', rate: 'for each day, week, month or year', bound: 'at least or at most', keep: 'keeps or gives back', clock: 'times of the day', day: 'days of the week or of the month', sort: 'meals, colours, directions, seasons and in advance', not: 'not' };
const party = (m) => WHO[(m.slice(1).findIndex((x) => x !== undefined)) % 4];

const plain = (say) => () => say;

// "No part of the Contract may be ...", "Neither party shall ...", "Nothing in this clause can ...": the negation stands
// at the start of the sentence, and the verb is "may" or "shall". The sense is "must not".
const NEG = "(?:no(?! (?:later|less|more|earlier|sooner|longer|fewer) than\\b)|neither|none of|nobody|nothing|no one|never|not one|in no (?:event|case|circumstances)|under no circumstances|at no time|on no account)";
const NEG_START = new RegExp(`(?:^|[,:]\\s+|\\b(?:and|but|that)\\s+)${NEG}\\b(?!.*\\b(?:may|must|shall|can|will|but|however)\\b)[^;]*$`, 'i');
const NEG_NEAR = /(?<!\b(?:if|where|when|is|are|was|has|have|with|there|case)\s)\bno (?:[a-z]+ ){1,5}$|\bnor\s+$/i;
export function negatedBefore(n, i) {
  let a = 0;
  for (const m of n.slice(0, i).matchAll(/[.;!?](?=\s)|\n/g)) if (!/(?:^|\s)(?:no|art|\d{1,2}(?:\.\d{1,2})*)$/i.test(n.slice(Math.max(0, m.index - 8), m.index))) a = m.index + 1;
  // "Clause 7 - Neither party may"
  const seg = n.slice(a, i).replace(/^\s*(?:(?:clause|article|section|art\.?)\s+)?(?:\(?[\d.]{1,6}[).:]?\s+(?:-+\s+)?)?/i, '');
  return NEG_START.test(seg) || NEG_NEAR.test(seg);
}
const modal = (say) => (m) => (negatedBefore(m.input, m.index) ? 'must not' : say);
const sentence = (m) => { const t = m.input; const a = Math.max(...['.', ';', '؛', '\n'].map((c) => t.lastIndexOf(`${c}`, m.index)).map((i) => (i > 0 && /\d/.test(t[i - 1]) && t[i] === '.' ? -1 : i))) + 1; const r = /[.;؛\n](?=\s|$)/.exec(t.slice(m.index)); return t.slice(a, r ? m.index + r.index : t.length); };
const KINDS = [
  { kind: 'payer', en: PAY_EN.map((re) => [re, party]), ar: PAY_AR.map((re) => [re, party]), clash: (a, b) => AGAINST[a] === b,
    say: (a, b) => `English says that the ${a} pays, Arabic says that the ${b} pays` },
  { kind: 'duty',
    en: [[/\b(?:may|must|shall|can)\s+not\b|\bcannot\b|\bis\s+not\s+(?:allowed|permitted|entitled)\b|\bprohibited\b|\bforbidden\b/gi, plain('must not')], [/\b(?:must|shall|has\s+to|have\s+to|is\s+obliged\s+to|is\s+required\s+to)\b(?!\s+not)/gi, modal('must')], [/(?<!\d(?:st|nd|rd|th)?\s+(?:of\s+)?)(?<!\b(?:in|until|by|since|from|during|early|late|end\s+of)\s+)\b(?:may|can)\b(?!\s+(?:not|\d))|\bis\s+entitled\s+to\b|\bhas\s+the\s+right\s+to\b/gi, (m) => (/\b(?:not|no) (?:more|fewer|less|longer|later) than [^.;]{1,60}$|\bat most [^.;]{1,60}$/i.test(m.input.slice(0, m.index).split(/[.;]\s/).pop()) ? 'must not' : modal('may')(m))]],
    ar: [[/لا\s+(?:يجوز|يحق|يمكن|يسمح)|(?<![\p{L}])(?:يحظر|يمنع|ممنوع)|(?<![\p{L}])ليس\s+ل\p{L}+(?:\s+\p{L}+){0,4}?\s+(?:ان|الحق|حق)(?![\p{L}])|(?:يجب|يلتزم|يتعين|يلزم|يتعهد)\s+(?:(?:علي\s+|ل|ب)?(?!ان(?![\p{L}]))[\p{L}]+\s+){0,4}?(?:الا(?!\s+(?:ي|ت)(?:قل|زيد|تجاوز|تعدي))|ب?عدم)(?![\p{L}])/gu, plain('must not')], [/(?<!لا\s)(?<![\p{L}])(?:يجب|يلتزم|يتعين|يلزم|يتعهد)(?!\s+(?:(?:علي\s+|ل|ب)?(?!ان(?![\p{L}]))[\p{L}]+\s+){0,4}?(?:الا|ب?عدم)(?![\p{L}]))/gu, plain('must')], [/(?<!لا\s)(?<![\p{L}])(?:يجوز|يحق|يمكن|له\s+الحق|بامكان)|(?<=(?:^|[.،,؛;:]\s|[\d.)]\s))(?:و)?(?:لكل|لاي|لل\p{L}{3,})(?:\s+\p{L}+){0,2}?\s+ان\s+(?!لا\s)/gu, plain('may')]],
    clash: (a, b, x, y) => a !== b && !onlyIf(a, x, b, y) && !onlyIf(b, y, a, x), say: (a, b) => `English says "${a}", Arabic says "${b}"` },
  { kind: 'vat',
    en: [[/\b(?:exclud\w*|exclusive\s+of|excl\.?|without|before|plus|not\s+includ\w*)\s+(?:\d+\s?%\s+)?(?:the\s+)?(?:vat|value\s+added\s+tax)\b|\b(?:vat|value\s+added\s+tax)\s+(?:is\s+)?(?:not\s+included|excluded|added|extra)/gi, plain('without VAT')], [/\b(?<!not\s)(?:includ\w*|inclusive\s+of|incl\.?|with)\s+(?:\d+\s?%\s+)?(?:the\s+)?(?:vat|value\s+added\s+tax)\b|\b(?:vat|value\s+added\s+tax)\s+(?:is\s+)?included/gi, plain('with VAT')]],
    ar: [[/(?:غير\s+شامل\S*|لا\s+(?:ي|ت)شمل|بدون|دون|قبل|غير\s+متضمن\S*|لا\s+(?:ي|ت)تضمن)\s+(?:ال)?ضريبه|(?:تضاف|يضاف)\s+(?:اليه\S*\s+)?(?:ال)?ضريبه/gu, plain('without VAT')], [/(?<!غير\s)(?<!لا\s)(?<![\p{L}])(?:شامل\S*|(?:ي|ت)شمل|متضمن\S*|(?:ي|ت)تضمن|مع)\s+(?:ال)?ضريبه/gu, plain('with VAT')]],
    clash: (a, b) => a !== b, say: (a, b) => `English says "${a}", Arabic says "${b}"` },
  { kind: 'without', // "No copies without a permission" and "Copies without a permission"
    en: [[/\bwithout\b(?!\s+(?:undue\s+|any\s+)?(?:delay|vat|tax|value|interest|cost|charge|extra|additional|limit))/gi, (m) => (/\b(?:no|not|neither|nor|none|nothing|nobody|never|cannot|only|unless|prohibited|forbidden|refused?|excluded|invalid|void)\b|n't\b/i.test(sentence(m)) ? 'not without' : 'without')]],
    ar: [[/(?<![\p{L}])(?:بدون|دون|من غير)(?![\p{L}])(?!\s+(?:اي\s+)?(?:تاخير|(?:ال)?ضريبه|فوايد|تكلفه|رسوم|مقابل|حد))/gu, (m) => (/(?<![\p{L}])(?:و?لا|لن|لم|ليس|و?(?:يحظر|يمنع)|ممنوع|عدم|الا|باطل\S*|مرفوض\S*)(?![\p{L}])/u.test(sentence(m)) ? 'not without' : 'without')]],
    clash: (a, b) => a !== b, say: (a, b) => (a === 'without' ? 'English allows it, Arabic does not allow it without this condition' : 'Arabic allows it, English does not allow it without this condition') },
  { kind: 'order', alone: /\b(?:not|until|unless|no|never)\b|(?<![\p{L}])(?:لا|لن|الا|ما لم)(?![\p{L}])/iu,
    en: [[/\bbefore\b|\bprior\s+to\b/gi, plain('before')], [/\bafter\b/gi, plain('after')]],
    ar: [[/(?<!من\s)(?<![\p{L}])قبل(?![\p{L}])/gu, plain('before')], [/(?<![\p{L}])بعد(?![\p{L}])/gu, plain('after')]],
    clash: (a, b) => a !== b, say: (a, b) => `English says "${a}", Arabic says "${b}"` },
  { kind: 'rate',
    en: [[/\b(?:per|each|every)\s+(?:(?:calendar|working|full|started|additional)\s+)?(?:(day)|(week)|(month)|(year))\b|\b(?:(daily)|(weekly)|(monthly)|(yearly|annual(?:ly)?))\b/gi, (m) => ['day', 'week', 'month', 'year'][m.slice(1).findIndex((x) => x !== undefined) % 4]]],
    ar: [[/(?<![\p{L}])(?:ل)?كل\s+(?:(يوم)|(اسبوع)|(شهر)|(سنه|عام))(?![\p{L}])|(?<![\p{L}])(?:ال)?(?:(يومي\S{0,2})|(اسبوعي\S{0,2})|(شهري\S{0,2})|(سنوي\S{0,2}))(?![\p{L}])/gu, (m) => ['day', 'week', 'month', 'year'][m.slice(1).findIndex((x) => x !== undefined) % 4]]],
    clash: (a, b) => a !== b, say: (a, b) => `English says for each ${a}, Arabic says for each ${b}` },
  { kind: 'bound',
    en: [[/\bat\s+least\b|\b(?:not|no)\s+(?:less|fewer)\s+than\b|\bminimum\b/gi, plain('at least')], [/\bat\s+(?:the\s+)?most\b|\b(?:not|no)\s+more\s+than\b|\bmaximum\b|\b(?:not|never)\s+exceed/gi, plain('at most')]],
    ar: [[/(?<![\p{L}])(?:علي\s+الاقل|لا\s+(?:ي|ت)قل|كحد\s+ادني|حد\s+ادني|بحد\s+ادني)(?![\p{L}])/gu, plain('at least')], [/(?<![\p{L}])(?:علي\s+الاكثر|لا\s+(?:ي|ت)زيد|لا\s+(?:ي|ت)تجاوز|كحد\s+اقصي|حد\s+اقصي|بحد\s+اقصي)(?![\p{L}])/gu, plain('at most')]],
    clash: (a, b) => a !== b, say: (a, b) => `English says "${a}", Arabic says "${b}"` },
  { kind: 'keep', alone: /\b(?:not|until|unless|no|never)\b[^.;,]{0,20}\b(?:keep|return|refund)|(?<![\p{L}])(?:لا|لن)\s+(?:ي|ت)(?:حتفظ|عيد|رجع)/iu,
    en: [[/\bkeeps?\s+(?:the|this|half|all|any|it|\d)/gi, plain('keeps')], [/\b(?:returns?|refunds?|gives?\s+back|pays?\s+back|repays?)\s+(?:the|this|half|all|any|it|\d)/gi, plain('gives back')]],
    ar: [[/(?<![\p{L}])(?:و|ف)?(?:ي|ت)حتفظ(?![\p{L}])/gu, plain('keeps')], [/(?<![\p{L}])(?:و|ف)?(?:ي|ت)(?:عيد|رجع)(?![\p{L}])/gu, plain('gives back')]],
    clash: (a, b) => a !== b, say: (a, b) => `English says "${a}", Arabic says "${b}"` },
];

// "may be used only for the work" and "must not be used except for the work" say one thing.
const ONLY = /\bonly\b|\bsolely\b|(?<![\p{L}])(?:فقط|حصرا|الا)(?![\p{L}])/iu;
const EXCEPT = /\b(?:except|unless|other than|without|but for)\b|(?<![\p{L}])(?:الا|سوي|بدون|دون|ما لم|باستثناء|بغير)(?![\p{L}])/iu;
const onlyIf = (a, x, b, y) => a !== 'must not' && b === 'must not' && ONLY.test(x) && EXCEPT.test(y);

function read(text, list) {
  const N = normal(text);
  const hits = [];
  for (const [re, name] of list) for (const m of N.n.matchAll(re)) { const [s, e] = N.span(m.index, m.index + m[0].length); hits.push({ is: name(m), s, e }); }
  return { hits, one: new Set(hits.map((h) => h.is)).size === 1 ? hits[0] : null, n: N.n };
}

// { same: [[a, b]], differ: [{ kind, a, b, say }] }; a and b are { is, s, e } in the two texts
// "two rounds of changes" and "ثلاث جولات", "جولتين": one small number in words on each side
const SMALL_EN = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const SMALL_AR = { ثلاث: 3, ثلاثه: 3, اربع: 4, اربعه: 4, خمس: 5, خمسه: 5, ست: 6, سته: 6, سبع: 7, سبعه: 7, ثماني: 8, ثمانيه: 8, تسع: 9, تسعه: 9, عشر: 10, عشره: 10 };
const TIME_EN = 'hundred|thousand|million|months?|weeks?|days?|years?|hours?|minutes?|quarters?|percent|per cent|calendar|working|business|languages|sides|parties|and|of|times';
export function smallNumbers(en, ar) {
  const [E, A] = [normal(en), normal(ar)];
  const l = [...E.n.toLowerCase().matchAll(new RegExp(`(?<![\\p{L}-])(two|three|four|five|six|seven|eight|nine|ten)\\s+(?:\\(\\d+\\)\\s+)?(?!(?:${TIME_EN})\\b)([a-z]{3,})`, 'gu'))].map((m) => ({ v: SMALL_EN[m[1]], s: m.index, e: m.index + m[0].length }));
  const r = [];
  for (const m of A.n.matchAll(/(?<!\p{L})(?:و|ب|ل|في )?(ثلاثه?|اربعه?|خمسه?|سته?|سبعه?|ثمانيه?|تسعه?|عشره?)\s+(?!مي|ماي|مئ|الاف|مليون|ملايين|اشهر|شهور|سنوات|اعوام|ايام|اسابيع|ساعات|دقايق|ارباع|عشر|و)(\p{L}{3,})/gu)) r.push({ v: SMALL_AR[m[1]], s: m.index, e: m.index + m[0].length });
  for (const m of A.n.matchAll(/(?<!\p{L})(?!(?:و|ب|ل)?(?:ال)?(?:سن|ساع|مر|لغ|دقيق|مي|ماي)تين)(\p{L}{2,}تين)(?!\p{L})/gu)) r.push({ v: 2, s: m.index, e: m.index + m[0].length });
  if (l.length !== 1 || r.length !== 1 || l[0].v === r[0].v || /\d/.test(A.n.slice(Math.max(0, r[0].s - 8), r[0].e + 6).replace(/^\s*\d+[.)]/, ''))) return null;
  const [a, b] = [E.span(l[0].s, l[0].e), A.span(r[0].s, r[0].e)];
  return { kind: 'number', a: { s: a[0], e: a[1] }, b: { s: b[0], e: b[1] }, say: `English says "${en.slice(...a)}", Arabic says "${ar.slice(...b)}"` };
}
// "from 10:00 to 22:00" and "من الساعة 10 صباحا إلى 10 مساء": the times of the day in minutes. A time without am or pm can be both.
const CLOCK_EN = /(?<![\d:.,-])(\d{1,2})(?:[:.](\d{2}))?\s?(a\.?m\b\.?|p\.?m\b\.?|o'clock)|(?<![\d:.,-])(\d{1,2}):(\d{2})(?![\d:])|\b(noon|midday|midnight)\b/g;
const CLOCK_AR = /(?<![\d:.,-])(?:(?:ال)?ساعه\s+)?(?<![\d:.,-])(\d{1,2})(?::(\d{2}))?\s?(صباحا|قبل الظهر|مساء|ظهرا|بعد الظهر|عصرا|ليلا|فجرا|[صم](?!\p{L}))|(?:(?:ال)?ساعه\s+)(\d{1,2})(?::(\d{2}))?|(?<![\d:.,-])(\d{1,2}):(\d{2})(?![\d:])|(?<!\p{L})(منتصف (?:ال)?نهار|منتصف (?:ال)?ليل)(?!\p{L})/gu;
const clockIn = (N, ar) => {
  const out = [];
  for (const m of N.n.toLowerCase().matchAll(ar ? CLOCK_AR : CLOCK_EN)) {
    const word = ar ? m[8] : m[6];
    const h = Number(m[1] ?? m[4] ?? (ar ? m[6] : null) ?? 0);
    const min = Number(m[2] ?? m[5] ?? (ar ? m[7] : null) ?? 0);
    const half = m[3] ? (/^a|صباحا|فجرا|قبل|^ص/.test(m[3]) ? 'am' : /^p|مساء|ظهر|عصرا|ليلا|^م/.test(m[3]) ? 'pm' : null) : null;
    if (h > 24 || min > 59) continue;
    const v = word ? (/midnight|ليل/.test(word) ? [0, 1440] : [720]) : half === 'pm' && h === 12 && /ليلا|مساء/.test(m[3]) ? [0, 720, 1440] : half === 'pm' ? [(h % 12) * 60 + min + 720] : half === 'am' ? [(h % 12) * 60 + min] : h > 12 || h === 0 || m[0].startsWith('0') ? [h * 60 + min] : [h * 60 + min, (h % 12) * 60 + min + 720];
    out.push({ v, s: m.index, e: m.index + m[0].length });
  }
  return out;
};
// The day of the month or of a row: "on the tenth day of each month", "في اليوم العاشر من كل شهر"
const NTH_EN = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const NTH_AR = ['اول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس', 'سابع', 'ثامن', 'تاسع', 'عاشر'];
const DAY_EN = new RegExp(`\\b(?:(${NTH_EN.join('|')})|(\\d{1,2})(?:st|nd|rd|th))\\s+(?:(?:working |business |calendar )?day\\b|of (?:each|every|the|the (?:next|following)) month\\b)`, 'g');
const DAY_AR = new RegExp(`(?<!\\p{L})(?:ال)?يوم\\s+(?:(?:ال)?عمل\\s+)?(?:ال)?(${NTH_AR.join('|')})(?!\\p{L}|\\s+عشر)|(?<!\\p{L})(?:ال)?يوم\\s+(\\d{1,2})\\s+من\\s+(?:كل|ال)\\s?شهر|(?<!\\p{L})(?:ال)(${NTH_AR.join('|')})\\s+من\\s+(?:كل\\s+|ال)شهر`, 'gu');
const WEEK_EN = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const WEEK_AR = ['احد', 'اثنين', 'ثلاثاء', 'اربعاء', 'خميس', 'جمعه', 'سبت'];
// [{ kind, a, b, say }] for the places that differ, [[a, b, kind]] for the ones that are the same
// Small groups of words where one excludes the other: "lunch" and "وجبة فطور", "white" and "أسود"
const SORTS = [
  [['breakfast', 'فطور|افطار|فطار'], ['lunch(?:es)?', 'غداء|غدا'], ['dinners?|supper', 'عشاء']],
  [['white', 'ابيض|بيضاء|بيض'], ['black', 'اسود|سوداء|سود'], ['red', 'احمر|حمراء|حمر'], ['blue', 'ازرق|زرقاء|زرق'], ['green', 'اخضر|خضراء|خضر'], ['yellow', 'اصفر|صفراء|صفر'], ['gr[ae]y', 'رمادي\\p{L}*'], ['brown', 'بني|بنيه']],
  [['north(?:ern)?', 'شمال\\p{L}*'], ['south(?:ern)?', 'جنوب\\p{L}*'], ['east(?:ern)?', 'شرق\\p{L}*'], ['west(?:ern)?', 'غرب\\p{L}*']],
  [['summer', 'صيف\\p{L}*'], ['winter', 'شتاء|شتوي\\p{L}*']],
  [['mornings?', 'صباح\\p{L}*'], ['evenings?|nights?', 'مساء|مسايي\\p{L}*|ليل\\p{L}*']],
  [['gold(?:en)?', 'ذهب\\p{L}*'], ['silver', 'فضه|فضي\\p{L}*']],
  [['once (?=(?:an?|per|each|every|in)\\b)', 'مره(?= (?:واحده|كل|في))'], ['twice|two times', 'مرتين|مرتان'], ['three times|thrice', '(?:ثلاث|3) مرات'], ['four times', '(?:اربع|4) مرات'], ['five times', '(?:خمس|5) مرات'], ['six times', '(?:ست|6) مرات']],
  [['in advance', 'مقدما|سلفا'], ['in arrears|afterwards', 'موخرا|لاحقا']],
].map((l) => l.map(([e, a]) => [new RegExp(`(?<![\\p{L}-])(?:${e})(?!\\p{L})`, 'gu'), new RegExp(`(?<!\\p{L})(?:و|ب|ل)?(?:ال|لل)?(?:${a})(?!\\p{L})`, 'gu')]));
export function dayAndHour(en, ar) {
  const [E, A] = [normal(en), normal(ar)];
  const out = { same: [], differ: [] };
  const put = (kind, x, y, same) => {
    const cut = (N, t, v) => { const [s, e] = N.span(v.s, v.e); return { s, e, text: t.slice(s, e).trim() }; };
    const [a, b] = [cut(E, en, x), cut(A, ar, y)];
    if (same) out.same.push([a, b, kind]); else out.differ.push({ kind, a, b, say: `English says "${a.text}", Arabic says "${b.text}"` });
  };
  const [ce, ca] = [clockIn(E, false), clockIn(A, true)];
  if (ce.length && ce.length === ca.length) {
    const fits = (x, y) => x.v.some((p) => y.v.includes(p));
    const bad = ce.map((x, i) => i).filter((i) => !fits(ce[i], ca[i]));
    if (!bad.length) put('clock', ce[0], ca[0], true);
    else if (bad.length === 1 || !bad.every((i) => ca.some((y) => fits(ce[i], y)))) put('clock', ce[bad[0]], ca[bad[0]], false);
  }
  const de = [...E.n.toLowerCase().matchAll(DAY_EN)].map((m) => ({ v: m[1] ? NTH_EN.indexOf(m[1]) + 1 : Number(m[2]), s: m.index, e: m.index + m[0].length }));
  const da = [...A.n.matchAll(DAY_AR)].map((m) => ({ v: m[2] ? Number(m[2]) : NTH_AR.indexOf(m[1] ?? m[3]) + 1, s: m.index, e: m.index + m[0].length }));
  for (const l of SORTS) {
    const [p, q] = [0, 1].map((k) => l.flatMap((r, i) => [...(k ? A.n : E.n.toLowerCase()).matchAll(r[k])].map((m) => ({ v: i, s: m.index, e: m.index + m[0].length }))));
    if (p.length && q.length && new Set(p.map((x) => x.v)).size === 1 && new Set(q.map((x) => x.v)).size === 1) put('sort', p[0], q[0], p[0].v === q[0].v);
  }
  // "The Company does not pass on data" and an Arabic clause without any word that says no, or the other way round
  // Only the main sentence counts: "The Company does not ...", "لا تنقل الشركة ...". "If a visit is not made" can be said without "not".
  const no = [/(?<=(?:^|[.;]\s|\n)\s*(?:\(?[\d.]{1,6}\)?[.)]?\s+)?(?:(?!(?:if|when|where|unless|once|while|in|as|that|which|who|should|disputes?)\b)[a-z-]+\s+){1,4})(?:(?:does|do|did|will|shall|must|may|can|is|are)\s+not\b(?!\s+(?:later|more|less|earlier|only|fewer|exceed|includ\w*(?=[^.;]*\b(?:vat|tax))|before|apply|limited|longer|higher|lower|be (?:more|less|higher|later)))|cannot\b)/.exec(E.n.toLowerCase()), /(?<=(?:^|[.؛]\s|\n)\s*(?:\(?[\d.]{1,6}\)?[.)]?\s+)?)(?:لا|لن)\s+(?!(?:ي|ت)(?:زيد|قل|تجاوز|شمل|تضمن|تعدي|تاخر|قتصر|سري|وجد)(?!\p{L}))(?:ي|ت|ن)\p{L}{2,}/u.exec(A.n)];
  const sayNo = [/\b(?:not|no|non|never|neither|nor|none|nothing|nobody|cannot|without|unless|except\w*|only|refus\w*|prohibit\w*|forbid\w*|exclu\w*|free|fewer|less|at most|maximum|limit\w*|avoid\w*|prevent\w*|instead|until|before|stops?|fail\w*|los[est]\w*|keep\w*|remain\w*|stays?|secret|confidential|un[a-z]{4,}|im[a-z]{4,}|in(?:valid|admiss|eligib)\w*|void|other than|n't)\b|n't\b/, /(?<!\p{L})[وفبل]?(?:لا|لم|لن|ليس\p{L}*|غير|دون|بدون|عدم|(?:ال)?امتناع|(?:ي|ت)متنع|(?:ي|ت)منع|(?:ي|ت)حظر|(?:م|ال)?ممنوع\p{L}*|محظور\p{L}*|الا|ما لم|(?:ي|ت)?رفض\p{L}*|مجان\p{L}*|(?:ي|ت)?عف\p{L}*|خال\p{L}*|خلاف|سوي|فقط|(?:ي|ت)بقي|سري\p{L}*|(?:ي|ت)حتفظ|قبل|حتي|بدل\p{L}*|باطل\p{L}*|(?:ي|ت)فقد|(?:ي|ت)?توقف\p{L}*|(?:ي|ت)?تعذر\p{L}*|(?:ي|ت)سقط|استثناء|(?:ي|ت)ستثني)(?!\p{L})/u];
  const whole = (N) => { const t = N.n.replace(/\s+$/, ''); const s = Math.max(0, t.search(/\p{L}{3}/u)); return { s, e: Math.min(t.length, s + 60 + Math.max(0, t.slice(s + 60).search(/\s|$/))) }; };
  if (no[0] && !sayNo[1].test(A.n)) { const m = no[0]; put('not', { v: 1, s: m.index, e: m.index + m[0].length }, whole(A), false); out.differ[out.differ.length - 1].say = `English says "${m[0]}", and Arabic has no word for "not"`; }
  else if (no[1] && !sayNo[0].test(E.n.toLowerCase())) { const m = no[1]; put('not', whole(E), { v: 1, s: m.index, e: m.index + m[0].length }, false); const d9 = out.differ[out.differ.length - 1]; d9.say = `Arabic says "${d9.b.text}" (not), and English has no word for "not"`; }
  else {
    // "Only water is allowed. Soap is forbidden" and an Arabic text that allows both
    const [f0, f1] = [/\b(?:is|are|be) (?:strictly )?(?:forbidden|prohibited|banned)\b/.exec(E.n.toLowerCase()), /(?<!\p{L})(?:و|ف)?(?:يحظر|يمنع|ممنوع\p{L}*|محظور\p{L}*)(?!\p{L})/u.exec(A.n)];
    const [a0, a1] = [/\b(?:is|are|be) (?:also )?(?:allowed|permitted)\b/.exec(E.n.toLowerCase()), /(?<!\p{L})(?:و|ف)?(?:يسمح|يجوز|مسموح)(?!\p{L})/u.exec(A.n)];
    const never = [/\b(?:not|no|never|nobody|nothing|none|cannot|forbid\w*|prohibit\w*|banned|without|unless|except)\b/, /(?<!\p{L})(?:و|ف)?(?:لا|لن|ليس\p{L}*|غير|عدم|دون|بدون|الا|ما لم|يحظر|يمنع|ممنوع\p{L}*|محظور\p{L}*)(?!\p{L})/u];
    const at = (m) => ({ v: 1, s: m.index, e: m.index + m[0].length });
    if (f0 && a1 && !never[1].test(A.n)) { put('not', at(f0), at(a1), false); out.differ[out.differ.length - 1].say = `English says "${f0[0]}", and Arabic allows it`; }
    // "printed again free of charge" and "على نفقة الناشر"
    const [n0, n1] = [/\b(?:free of charge|for free|without (?:any )?charge|at no (?:cost|charge))\b/.exec(E.n.toLowerCase()), /(?<!\p{L})(?:و|ف|ب)?(?:مجان\p{L}*|(?:دون|بدون|بلا) (?:اي )?(?:مقابل|رسوم|تكلفه|كلفه|اجر))(?!\p{L})/u.exec(A.n)];
    const [c0, c1] = [/\bat the (?:cost|expense) of\b|\bat (?:his|her|its|their|the [a-z]+'s) (?:own )?(?:cost|expense)\b/.exec(E.n.toLowerCase()), /(?<!\p{L})علي (?:نفقه|حساب)(?!\p{L})/u.exec(A.n)];
    if (n0 && c1 && !n1 && !c0) { put('not', at(n0), at(c1), false); out.differ[out.differ.length - 1].say = `English says "${n0[0]}", and Arabic says who pays`; }
    else if (n1 && c0 && !n0 && !c1) { put('not', at(c0), at(n1), false); const d7 = out.differ[out.differ.length - 1]; d7.say = `Arabic says "${d7.b.text}" (free of charge), and English says who pays`; }
    else if (f1 && a0 && !never[0].test(E.n.toLowerCase())) { put('not', at(a0), at(f1), false); const d8 = out.differ[out.differ.length - 1]; d8.say = `Arabic says "${d8.b.text}" (forbidden), and English allows it`; }
  }
  if (de.length === 1 && da.length === 1) put('day', de[0], da[0], de[0].v === da[0].v);
  else if (!de.length || !da.length) {
    const we = [...E.n.toLowerCase().matchAll(new RegExp(`\\b(${WEEK_EN.join('|')})s?\\b`, 'g'))].map((m) => ({ v: WEEK_EN.indexOf(m[1]), s: m.index, e: m.index + m[0].length }));
    const wa = [...A.n.matchAll(new RegExp(`(?<!\\p{L})[ول]?(?:ال|لل)(${WEEK_AR.join('|')})(?!\\p{L})`, 'gu'))].map((m) => ({ v: WEEK_AR.indexOf(m[1]), s: m.index, e: m.index + m[0].length }));
    if (we.length && we.length === wa.length) {
      const [x, y] = [we.filter((p) => !wa.some((q) => q.v === p.v)), wa.filter((p) => !we.some((q) => q.v === p.v))];
      if (!x.length && !y.length) put('day', we[0], wa[0], true);
      else if (x.length && y.length) put('day', x[0], y[0], false);
    }
  }
  return out;
}
export function compareWording(en, ar) {
  const same = [];
  const differ = [];
  for (const k of KINDS) {
    const a = read(en, k.en);
    const b = read(ar, k.ar);
    if (!a.one || !b.one) continue;
    // "may not publish before" and "لا يجوز النشر بعد": both sentences say no in the same simple way
    const no2 = k.kind === 'order' && ['before', 'after'].includes(a.one.is) && ['before', 'after'].includes(b.one.is) && /\b(?:may|must|shall|can) not\b|\bcannot\b/i.test(a.n) && /(?<!\p{L})(?:لا يجوز|لا يحق|لا يمكن|يحظر|يمنع)(?!\p{L})/u.test(b.n) && !/\b(?:until|unless|only|never|no)\b/i.test(a.n) && !/(?<!\p{L})(?:الا|ما لم|فقط|حتي|لن)(?!\p{L})/u.test(b.n) && (a.n.match(/\bnot\b/gi) ?? []).length <= 1;
    if (k.alone && !no2 && (k.alone.test(a.n) || k.alone.test(b.n))) continue; // "not before" and "only after" can say one thing
    if (a.one.is === b.one.is) same.push([a.one, b.one, k.kind]);
    else if (k.clash(a.one.is, b.one.is, a.n, b.n)) differ.push({ kind: k.kind, a: a.one, b: b.one, say: k.say(a.one.is, b.one.is) });
  }
  return { same, differ };
}
