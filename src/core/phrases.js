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
export const KEY_WORDS = { payer: 'who pays', duty: 'must or may', vat: 'with or without VAT', without: 'without', order: 'before or after', rate: 'for each day, week, month or year' };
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
  const seg = n.slice(a, i).replace(/^\s*(?:\(?[\d.]{1,6}[).]?\s+)?/, '');
  return NEG_START.test(seg) || NEG_NEAR.test(seg);
}
const modal = (say) => (m) => (negatedBefore(m.input, m.index) ? 'must not' : say);
const sentence = (m) => { const t = m.input; const a = Math.max(...['.', ';', '؛', '\n'].map((c) => t.lastIndexOf(`${c}`, m.index)).map((i) => (i > 0 && /\d/.test(t[i - 1]) && t[i] === '.' ? -1 : i))) + 1; const r = /[.;؛\n](?=\s|$)/.exec(t.slice(m.index)); return t.slice(a, r ? m.index + r.index : t.length); };
const KINDS = [
  { kind: 'payer', en: PAY_EN.map((re) => [re, party]), ar: PAY_AR.map((re) => [re, party]), clash: (a, b) => AGAINST[a] === b,
    say: (a, b) => `English says that the ${a} pays, Arabic says that the ${b} pays` },
  { kind: 'duty',
    en: [[/\b(?:may|must|shall|can)\s+not\b|\bcannot\b|\bis\s+not\s+(?:allowed|permitted|entitled)\b|\bprohibited\b|\bforbidden\b/gi, plain('must not')], [/\b(?:must|shall|has\s+to|have\s+to|is\s+obliged\s+to|is\s+required\s+to)\b(?!\s+not)/gi, modal('must')], [/\b(?:may|can)\b(?!\s+not)|\bis\s+entitled\s+to\b|\bhas\s+the\s+right\s+to\b/gi, modal('may')]],
    ar: [[/لا\s+(?:يجوز|يحق|يمكن|يسمح)|(?<![\p{L}])(?:يحظر|يمنع|ممنوع)|(?<![\p{L}])ليس\s+ل\S+(?:\s+\S+){0,4}?\s+(?:ان|الحق)(?![\p{L}])|(?:يجب|يلتزم|يتعين|يلزم|يتعهد)\s+(?:(?:علي\s+|ل|ب)?(?!ان(?![\p{L}]))[\p{L}]+\s+){0,4}?(?:الا|ب?عدم)(?![\p{L}])|ليس\s+له/gu, plain('must not')], [/(?<!لا\s)(?<![\p{L}])(?:يجب|يلتزم|يتعين|يلزم|يتعهد)(?!\s+(?:(?:علي\s+|ل|ب)?(?!ان(?![\p{L}]))[\p{L}]+\s+){0,4}?(?:الا|ب?عدم)(?![\p{L}]))/gu, plain('must')], [/(?<!لا\s)(?<![\p{L}])(?:يجوز|يحق|يمكن|له\s+الحق|بامكان)/gu, plain('may')]],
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
export function compareWording(en, ar) {
  const same = [];
  const differ = [];
  for (const k of KINDS) {
    const a = read(en, k.en);
    const b = read(ar, k.ar);
    if (!a.one || !b.one) continue;
    if (k.alone && (k.alone.test(a.n) || k.alone.test(b.n))) continue; // "not before" and "only after" can say one thing
    if (a.one.is === b.one.is) same.push([a.one, b.one, k.kind]);
    else if (k.clash(a.one.is, b.one.is, a.n, b.n)) differ.push({ kind: k.kind, a: a.one, b: b.one, say: k.say(a.one.is, b.one.is) });
  }
  return { same, differ };
}
