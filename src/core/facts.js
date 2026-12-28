// takeFacts(document) adds what the checks need: document type, typed facts with their role and exact quote,
// table lines and totals, people, parties, document numbers, references and blanks.

import { normal, low, fold } from './normal.js';
import { findValues, cents } from './values.js';
import { compareDates } from './dates.js';
import { analyseTable, labelPairs, vatIn, currencyIn, scaleIn } from './tables.js';
import { documentType } from './doctype.js';
import { partiesIn, peopleIn, looksLikeName } from './names.js';
import { passageOf } from './read.js';

// ---------- Places and quotes ----------

const ABBR = /(?:^|[\s(])(?:no|nos|dr|mr|mrs|ms|st|co|ltd|dhs?|ref|art|approx|inc|p\.o|u\.a\.e|e\.g|i\.e|l\.l\.c|ذ\.م|ص|د|م)$/i;
export function sentenceAt(text, s, e) {
  let a = 0;
  let b = text.length;
  for (let i = s - 1; i >= 0; i--) {
    const c = text[i];
    if (c === '\n') { a = i + 1; break; }
    if ((c === '.' || c === ';' || c === '؛' || c === '!' || c === '?' || c === '؟') && /\s/.test(text[i + 1] ?? ' ') && !(c === '.' && (ABBR.test(text.slice(0, i)) || /(?:^|\n)\s*\(?[\d٠-٩]{1,2}(?:[.\-][\d٠-٩]+)*$/.test(text.slice(0, i))))) { a = i + 1; break; }
  }
  for (let i = Math.max(e - 1, s); i < text.length; i++) {
    const c = text[i];
    if (c === '\n') { b = i; break; }
    if (i >= e && (c === '.' || c === ';' || c === '؛' || c === '؟' || c === '!') && /\s|$/.test(text[i + 1] ?? '') && !(c === '.' && ABBR.test(text.slice(0, i)))) { b = i + 1; break; }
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

const VAT_WORDS = /(?:exclu\w*|excl\.?|exclusive(?: of)?|without|before|net of|(?:does|do) not include|not includ\w+|includ\w*|incl\.?|inclusive(?: of)?|with|plus)\s+(?:the\s+)?(?:\d+(?:\.\d+)?\s?%\s+)?(?:vat|value added tax|tax)\b|(?:غير\s+)?(?:شامل\S*|لا تشمل|لا يشمل|تشمل|يشمل|بدون|دون|قبل|مع|متضمن\S*|متضمنا)\s+(?:ال)?ضريبه(?:\s+القيمه المضافه)?/g;

const MONEY = [
  ['vat', /\bvat\b|value added tax|\btax\b|ضريبه/g],
  ['prepayment', /advance|pre-?\s?payment|prepaid|down ?-?payment|deposit|up-?front|mobili[sz]ation|دفعه مقدمه|الدفعه المقدمه|دفعه اولي|الدفعه الاولي|عربون|سلفه|مقدما/g],
  ['retention', /retention|retain\w*|withh\w+|\bkeeps?\b|محتجز|يحتجز|تحتجز|احتجاز|استقطاع|ضمان حسن/g],
  ['penalty', /penalt\w+|liquidated damages|damages|\bdelay\w*|\blate\b|\bfines?\b|غرامه|غرامات|تاخير|جزاء|تاخر/g],
  ['guarantee', /guarantee|\bbond\b|insurance|deductible|insured|ضمان بنكي|خطاب ضمان|كفاله|تامين/g],
  ['discount', /discount|rebate|خصم/g],
  ['limit', /liabilit\w+|not exceed\w*|exceed\w*|\blimit\w*|\bcap(?:ped)?\b|maximum|at most|threshold|\babove\b|\bbelow\b|up to|more than|less than|\bover\b|at least|minimum|لا يتجاوز|لا تتجاوز|تتجاوز|يتجاوز|الحد الاقصي|الحد الادني|يزيد عن|يزيد علي|تزيد|سقف|مسووليه|اكثر من|اقل من/g],
  ['change', /(?:increas\w+|decreas\w+|reduc\w+|rais\w+)[^.]{0,40}? by|additional (?:amount|sum|cost|price|value|payment)|increment|(?:يزداد|تزداد|زياده|بزياده|تزيد|يخفض|تخفيض)[^.]{0,30}?(?:بمقدار|بمبلغ|قدرها|مقدارها)|بمبلغ اضافي|مبلغ اضافي/g],
  ['new_total', /(?:new|revised|amended|adjusted|updated)\s+(?:total\s+)?(?:contract\s+)?(?:price|value|total|amount|sum)|becomes?|(?:changed|increased|reduced|raised|amended|revised|from[^.]{3,60}?)\s+to|ليصبح|لتصبح|يصبح|تصبح|(?:القيمه|السعر|المبلغ|الثمن) (?:المعدل\S?|الجديد\S?)/g],
  ['contract_total', /contract\s+(?:price|value|sum|amount|total|cost|fee)|(?:price|value|cost|amount|sum) of (?:the|this) (?:contract|agreement)|(?:قيمه|ثمن|سعر|مبلغ|اجمالي) (?:هذا |هذه )?(?:ال)?(?:عقد|اتفاقيه)|(?:القيمه|السعر|المبلغ|الثمن) الاجمالي\S? (?:ل|من )?(?:هذا |هذه )?(?:ل?ل?)?(?:عقد|اتفاقيه)/g],
  ['subtotal', /sub-?\s?total|net (?:total|amount)|المجموع الفرعي/g],
  ['grand', /grand total|total (?:amount )?(?:due|payable)|amount (?:due|payable)|balance due|invoice total|net payable|المبلغ المستحق|الاجمالي المستحق|المجموع الكلي|الاجمالي العام|اجمالي الفاتوره|المبلغ الاجمالي المستحق/g],
  ['stage', /instal?ments?|milestone|\bstages?\b|\bphases?\b|\bbalance\b|remaining|remainder|\brest\b|second payment|third payment|final payment|first payment|(?:on|upon|after) (?:the )?(?:delivery|completion|acceptance|signature|signing)|قسط|(?:ال)?دفعه|المتبقي\S?|الرصيد|الباقي|النسبه المتبقيه|عند (?:ال)?(?:تسليم|توقيع|انجاز)/g],
  ['unit_price', /unit (?:price|rate|cost)|(?:price|rate|cost|fee) (?:for|of) (?:one|each|every|an? (?:single )?)\s*(?:unit|piece|guest|person|student|participant|hour|day|month|copy|set|item|visit|seat|licen[cs]e)\w*|(?:price|rate|cost|fee) per|per unit|\bmonthly\b|\bdaily\b|\bhourly\b|سعر الوحده|للوحده|شهري\S*|يومي\S*/g],
  ['total', /\btotals?\b|overall|aggregate|altogether|\bin all\b|\bprice\b|consideration|اجمالي\S?|الاجمالي\S?|المجموع|مجموع|الثمن|\bالسعر\b/g],
];
const word = (role) => MONEY.find(([k]) => k === role)[1];
const PCT = [
  ['vat', word('vat')], ['prepayment', word('prepayment')], ['retention', word('retention')], ['penalty', word('penalty')], ['guarantee', /guarantee|\bbond\b|ضمان بنكي|خطاب ضمان|كفاله|حسن التنفيذ|performance/g], ['discount', word('discount')], ['interest', /interest|فايده/g], ['stage', word('stage')],
];
const PER = /^\s*\)?\s*(?:per\b|each\b|\/\s*(?:unit|month|day|hour|pc|piece|year|kg|m)|a (?:day|week|month|year)|monthly|daily|yearly|للوحده|لكل|عن كل|شهريا|يوميا|سنويا|لل(?:وحده|قطعه))/;

const YEARLY = /^\s*\)?\s*(?:per (?:year|annum)\b|a year\b|\/\s*year|yearly|annually|سنويا)/; // the price of a yearly contract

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
  let before = low(text.slice(prev ? prev.e : a, v.s)).replace(VAT_WORDS, ' ').replace(/(?:exclu|incl|plus|without)\w*\s+$/, '');
  if (prev) before = before.slice(Math.max(0, ...[...before.matchAll(/\band\b|[,;،]|(?:^|\s)و(?=\s|$|\S)/g)].map((m) => m.index)));
  const after = low(text.slice(v.e, next ? next.s : b)).replace(/^\s*(?:of|من) (?:the |total )?(?:\w+ ){0,2}?(?:price|value|amount|sum|total)/, '');
  const n = nearest(PCT, before, after, 110);
  if (n || !prev) return n;
  return { role: 'stage', dist: 0, word: '' };
}

const REF_TYPES = [
  ['amendment', 'amendment|addendum|(?:ال)?تعديل|(?:ال)?ملحق'],
  ['purchase_order', 'purchase order|p\\.?\\s?o\\.?|l\\.?p\\.?o\\.?|امر (?:ال)?شراء'],
  ['delivery_note', 'delivery note|d\\.?n\\.?|سند (?:ال)?تسليم|اذن (?:ال)?تسليم'],
  ['contract', '(?:[a-z]+ )?(?:contract|agreement)|(?:ال)?عقد|(?:ال)?اتفاقيه|عقد توريد(?: اثاث)?'],
  ['invoice', '(?:tax )?invoice|(?:ال)?فاتوره(?: (?:ال)?ضريبيه)?'],
  ['quote', 'quotation|quote|offer|عرض (?:ال)?(?:سعر|اسعار)'],
  ['order', 'order|decision|decree|(?:ال)?قرار|(?:ال)?امر'],
  ['policy', 'policy'],
];
const REF_BEFORE = REF_TYPES.map(([t, r]) => [t, new RegExp(`(?:^|[^\\p{L}])(?:ل|ب|ال)?(?:${r})\\s*(?:\\/\\s*[^:/]{2,20})?(?:(?:ref(?:erence)?|no|nos|number|رقم)\\s*[.:]?|#)?\\s*[:.(#-]*\\s*$`, 'iu')]);
const REF_LABEL = REF_TYPES.map(([t, r]) => [t, new RegExp(`^(?:رقم )?(?:our |your |the )?(?:${r})(?: (?:ref(?:erence)?|no|number|رقم))?$`, 'iu')]);

const DATE_ROLES = [
  ['delivery', /deliver\w*|hand(?:ed)? ?over|\bsuppl(?:y|ies) (?:by|before)|install\w* (?:by|before|on)|completion|complete[sd]?\b|تسليم|يسلم|تسلم|يورد|توريد/g],
  ['due', /\bdue\b(?: date| on| by)?|pay(?:ment|able|s)?\b(?:[^.]{0,30}?(?:by|before|on|until))?|استحقاق|يستحق|تستحق|الدفع|يدفع/g],
  ['valid', /valid\w*|offer (?:expires|ends)|صالح\S*|صلاحيه|يسري هذا العرض|ساري\S*/g],
  ['end', /\bends?\b|\bending\b|expir\w+|\buntil\b|\btill\b|terminat\w+|through|\bup to\b|closes?|ينتهي|تنتهي|حتي|لغايه|الانتهاء|انتهاء|نهايه/g],
  ['start', /commenc\w+|\bstarts?\b|\bstarting\b|\bbegins?\b|\bbeginning\b|effective|in force|with effect|\bfrom\b|as of|ابتداء|اعتبارا|يبدا|تبدا|البدء|البدايه|بدايه|يسري|تسري/g],
  ['issue', /invoice date|date of (?:the )?(?:invoice|issue|contract|agreement|order)|\bdated?\b|issued?|signed|made on|entered into|تاريخ|بتاريخ|المورخ\S?|حرر|صدر|وقع|ابرم/g],
];

const PEOPLE_LIMIT = /(?:at least|minimum(?: of)?|not? (?:less|fewer) than|up to|maximum(?: of)?|more than|fewer than|less than|at most|not exceed\w*|per|each|every|group of|groups of|for|لا يقل عن|لا يزيد عن|كحد ادني|كحد اقصي|اكثر من|اقل من|لكل|كل)\s*(?:of\s+)?$/;

const PEOPLE_ROW = /^\s*(?:\(?\d{1,3}\)?[.)\-:\t]?\s*)?([^\d,;:(\t|]{5,60}?)\s*(?:[,;(\t|–-]\s*(.*))?$/u;

// ---------- Blanks ----------

const BLANK = [
  /_{3,}(?:[ /.]*_{2,})*/g, /\.{6,}|…{2,}/g,
  /\[(?:\s*|[●•.…*]+|(?:insert|enter|add|date|name|amount|number|tbd|tbc|to be|please|xx|اسم|تاريخ|مبلغ|رقم|ادخل|يحدد)[^\]\n]{0,50})\]/giu,
  /<(?:insert|enter|date|name|amount|number|tbd)[^>\n]{0,40}>/gi, /(?<![A-Za-z])(?:TBD|TBC|T\.B\.D\.?)(?![A-Za-z])/g, /\bto be (?:confirmed|determined|agreed|advised|completed|filled in)\b/gi,
  /(?<![\p{L}\p{N}])[xX]{2,}(?:[-/.][xX]{2,}){0,3}(?![\p{L}\p{N}])/gu, /\b(?:dd|mm)[/.-](?:mm|dd)[/.-]yy(?:yy)?\b/gi, /يحدد لاحقا|سيتم تحديده|●{1,}/g,
];
const SIGN_LINE = /\bsign(?:ature|ed|atory)?\b|stamp|\bseal\b|witness|initials?|on behalf|(?:received|delivered|approved|prepared|checked|accepted|authori[sz]ed|issued) by|توقيع|ختم|الشاهد|المستلم|استلمه|اعتمده|عن (?:ال)?(?:مشتري|مورد|طرف)/i;
const VALUE_WORD = /price|amount|total|deliver|quantity|\bfee\b|percent|penalt|\bdue\b|start|\bend\b|period|السعر|المبلغ|الكميه|التسليم|القيمه|المده/i;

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

function blanksIn(doc) {
  const out = [];
  const order = new Map(doc.passages.map((g, i) => [g.id, i]));
  const tail = lastText(doc);
  for (const g of doc.passages) {
    for (const re of BLANK) {
      for (const m of g.text.matchAll(re)) {
        const s = m.index;
        const e = s + m[0].length;
        if (/^[xX]+$/.test(m[0]) && (m[0].length === 2 ? /(?:article|chapter|part|size|section|annex|no\.?)\s*$/i.test(g.text.slice(0, s)) || !/[:/]\s*$|(?:aed|usd|eur|kzt|sar|dated?|of)\s*$/i.test(g.text.slice(0, s)) : false)) continue;
        if (out.some((x) => x.at === g.id && s < x.e && e > x.s)) continue;
        const [a] = sentenceAt(g.text, s, e);
        const line = low(g.text.slice(a, s));
        const drawn = /^_|^\.|^…/.test(m[0]);
        if (drawn && /^\s*\d{1,3}\s*$/.test(g.text.slice(e).split('\n')[0]) && /^\./.test(m[0])) continue; // a table of contents
        // A line for a signature is meant to stay empty until the signature.
        const sign = drawn && (SIGN_LINE.test(line.slice(-60)) || signBlock(doc, g, s) || (order.get(g.id) > tail && !VALUE_WORD.test(line.slice(-40))));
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
  const D = { ...doc, sections };
  const type = documentType(D);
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

  for (const g of doc.passages) {
    const tab = g.table ? tableOf[g.table] : null;
    const tr = g.table ? doc.tables.find((t) => t.id === g.table) : null;
    const rowIndex = tr ? (tr.rowNo ? tr.rowNo.indexOf(g.r) : g.r - 1) : -1;
    const inGrid = tab && tab.skip.has(rowIndex);
    const label = labels.get(g.id) ?? '';
    for (const p of partiesIn(g.text, inGrid ? '' : label)) if (g.part !== 'footer') parties.push({ ...p, at: g.id, lang: g.lang, labelled: true });
    for (const p of peopleIn(g.text)) people.push({ ...p, at: g.id });
    if (label && /^(?:name|full name|signed by|represented by|contact|الاسم)/i.test(low(label)) && looksLikeName(g.text.trim())) people.push({ name: g.text.trim(), s: 0, e: g.text.length, at: g.id });

    let values;
    if (g.date) {
      const v = findValues(g.text).find((x) => x.type === 'date');
      // A date cell of Excel is a real date, whatever way it is shown.
      values = [{ type: 'date', iso: g.date, s: v?.s ?? 0, e: v?.e ?? g.text.length, form: 'figures', cell: true }];
    } else values = findValues(g.text, { cell: !!g.table && g.text.length < 40 && !/^\s*[\d٠-٩]{1,2}(?:\.[\d٠-٩]{1,2})+\.?\s+\p{L}+\s+\p{L}{2}/u.test(g.text) });
    for (const v of values) if (v.currency) curCount[v.currency] = (curCount[v.currency] || 0) + 1;

    values.forEach((v, i) => {
      if (['link', 'phone', 'id', 'time', 'label', 'clause', 'ordinal', 'minor'].includes(v.type)) return;
      const [a, b] = sentenceAt(g.text, v.s, v.e);
      const prev = values.slice(0, i).reverse().find((x) => x.type === 'money' && x.e <= v.s);
      const next = values.slice(i + 1).find((x) => x.type === 'money');
      const own = (label ? low(label) + ' : ' : '') + low(g.text.slice(a, v.s));
      const before = own.replace(VAT_WORDS, ' ');
      const after = low(g.text.slice(v.e, b));
      const f = { type: v.type, file: doc.file, at: g.id, s: v.s, e: v.e, lang: g.lang, form: v.form, value: v.value ?? null, role: null, strong: false, inGrid: !!inGrid, part: g.part };
      if (v.fig) { f.fig = v.fig; f.twin = v.twin; f.oneCurrency = v.oneCurrency; }
      if (v.alts) f.alts = v.alts;
      if (v.core) f.core = v.core;
      // "Amount in words: ..."
      if (v.form === 'words' && (/in words|كتابه|بالحروف/.test(own) || /^[\s,.]*(?:only\b|فقط)/.test(low(g.text.slice(v.e, v.e + 20))) || /فقط\s*$/.test(own))) f.inWords = true;

      if (v.type === 'code' || v.type === 'year') {
        if (v.type === 'year') return;
        const near = g.text.slice(Math.max(a, v.s - 70), v.s);
        const nb = normal(near).n;
        let t = null;
        for (const [k, re] of REF_BEFORE) if (re.test(nb)) { t = k; break; }
        if (!t && label) { const l = fold(label.split(/\s*\/\s*/)[0]); for (const [k, re] of REF_LABEL) if (re.test(l)) { t = k; break; } }
        const generic = !t && (/(?:^|[\s(])(?:ref(?:erence)?|no|number|رقم|المرجع)\s*[.:#]*\s*$/i.test(nb) || (label && /^(?:ref(?:erence)?|no|number|document no|رقم|المرجع)\b/i.test(low(label))));
        if (t || generic) refs.push({ type: t, code: v.code ?? g.text.slice(v.s, v.e), at: g.id, s: v.s, e: v.e, order: refs.length, strong: !!t });
        return;
      }

      if (v.type === 'money' || (v.type === 'number' && v.grouped && !v.noun)) {
        f.type = 'money';
        f.currency = v.currency ?? null;
        f.bare = v.type === 'number';
        f.scale = 1;
        const sc = scaleIn(label);
        if (sc > 1 && !v.scaled) { f.value *= sc; f.scale = sc; }
        const from = prev && prev.e > a ? low(g.text.slice(prev.e, v.s)) : own;
        const to = next && next.s < b ? low(g.text.slice(v.e, next.s)) : after;
        f.vat = vatIn(label) ?? vatIn(from) ?? (/^[\s,)("']*(?:\([^)]*\))?[\s,)]*(?:and\s+)?(?:exclu|excl|incl|without|before|plus|\+|vat\b|not incl|net of|with\b|غير شامل|شامل|لا تشمل|لا يشمل|تشمل|بدون|دون|قبل|مضاف)/.test(to) ? vatIn(to.slice(0, 60)) : null);
        // "40% of the contract price, AED 154,400" is a part, not the contract price.
        const part = /(\d+(?:\.\d+)?)\s?%[^%]{0,70}?\b(?:of|from)\b[^%]{0,70}$|(\d+(?:\.\d+)?)\s?%[^%]{0,40}?(?:من|قيمه|لقيمه)[^%]{0,70}$/.exec(before);
        const pctBefore = values.slice(0, i).reverse().find((x) => x.type === 'percent' && x.e <= v.s && x.s >= a);
        const afterPart = /^[\s,)(-]*(?:\(?\s*)?(?:which is|equal to|equivalent to|i\.e\.|being|representing|اي|ما يعادل|وهو ما يمثل|تمثل)?[\s(]*(\d+(?:\.\d+)?)\s?%\s*(?:of|من)/.exec(after);
        if ((part && pctBefore) || afterPart || (pctBefore && !(prev && prev.s > pctBefore.e) && v.s - pctBefore.e < 60 && !/vat|tax|ضريبه/.test(before.slice(-90)) && !/total|contract (?:price|value)|اجمالي/.test(low(g.text.slice(pctBefore.e, v.s)).replace(/(?:of|من) .*$/, '')))) {
          const pv = pctBefore && !afterPart ? pctBefore : values.slice(i + 1).find((x) => x.type === 'percent');
          const ctx = pv ? percentRole(g.text, a, b, pv, values) : nearest(PCT, low(g.text.slice(a, v.s)).replace(VAT_WORDS, ' '), low(g.text.slice(v.e, b)), 120);
          f.role = ctx?.role === 'vat' ? 'vat' : 'part';
          f.partOf = ctx?.role ?? 'stage';
          f.pct = pv?.value ?? null;
          f.pctAt = pv ? [pv.s, pv.e] : null;
          f.strong = true;
        } else {
          const n = nearest(MONEY, before, after.replace(VAT_WORDS, ' '));
          if (n) {
            f.role = n.role;
            f.word = n.word.trim();
            f.strong = !n.after || n.dist < 30;
            if (n.role === 'contract_total' && /(?:up to|not exceed\w*|limit\w*|below|above|لا يتجاوز|سقف)[^.]{0,30}$/.test(before.slice(0, n.end))) { f.role = 'limit'; }
            if (['total', 'contract_total', 'subtotal', 'grand'].includes(n.role) && PER.test(after) && !YEARLY.test(after)) f.role = 'unit_price';
            if (n.role === 'total' && /\bprice\b|السعر/.test(n.word) && PER.test(after)) f.role = YEARLY.test(after) ? 'total' : 'unit_price';
          } else if (PER.test(after)) { f.role = 'unit_price'; f.strong = true; }
        }
        // "from AED 127,000.00 to AED 146,050.00"
        if (/\bfrom\s*$|(?:^|\s)من\s*$|بدلا من\s*$|instead of\s*$/.test(before) && next && /^[^.]{0,80}?\b(?:to|becomes?)\b|^[^.]{0,80}?(?:الي|ليصبح|لتصبح)/.test(after)) { f.role = 'old_total'; f.strong = true; }
        else if (prev && prev.e > a && /\bto\s*(?:a (?:new )?total of\s*)?$|(?:الي|ليصبح|لتصبح)\s*$/.test(before) && /\bfrom\b|(?:^|\s)من(?:\s|$)|by|بمقدار|بمبلغ/.test(low(g.text.slice(a, prev.s)))) { f.role = 'new_total'; f.strong = true; }
        else if (/(?:old|previous|original|initial)\s+(?:total\s+)?(?:contract\s+)?(?:price|value|total|amount|sum)[^.]{0,20}$|(?:القيمه|السعر|المبلغ) (?:السابق\S?|الاصلي\S?|القديم\S?)[^.]{0,20}$/.test(before)) { f.role = 'old_total'; f.strong = true; }
        if (f.bare && !f.role && !label) return; // a grouped number without currency and without a money word
        if (f.bare && !inGrid && !label && !f.strong) return;
        add(f);
        return;
      }
      if (v.type === 'percent') {
        const n = percentRole(g.text, a, b, v, values);
        f.role = /^\s*\)?\s*(?:vat|value added|tax|ضريبه)/.test(after) ? 'vat' : n?.role ?? null;
        const capText = low(g.text.slice(a, v.s));
        f.limit = /(?:not exceed\w*|may not be (?:more|higher|greater) than|not (?:be )?(?:more|higher|greater) than|no more than|at most|up to|maximum(?: of)?|limited to|below|under|limit(?: is| of)?|لا يتجاوز|لا تتجاوز|لا يزيد علي|لا يزيد عن|لا تزيد عن|لا تزيد علي|بحد اقصي|الحد الاقصي)[^.%]{0,40}$/.test(capText) ? 'max'
          : /(?:at least|not less than|no less than|minimum(?: of)?|لا يقل عن|لا تقل عن|بحد ادني|الحد الادني)[^.%]{0,40}$/.test(capText) ? 'min' : null;
        if (!f.limit && /^\s*(?:or less|maximum|at most|كحد اقصي)/.test(after)) f.limit = 'max';
        if (!f.limit && /^\s*(?:or more|at least|minimum|كحد ادني)/.test(after)) f.limit = 'min';
        add(f);
        return;
      }
      if (v.type === 'date') {
        Object.assign(f, { iso: v.iso ?? null, alts: v.alts, ambiguous: !!v.ambiguous, partial: !!v.partial, hijri: !!v.hijri, invalid: !!v.invalid, value: v.iso ?? null, order: v.order ?? null });
        const nb = low(g.text.slice(a, v.s)).replace(/\b(deliver\w*|due|start\w*|end|expiry|completion|effective|commencement|validity) dates?\b/g, '$1');
        const cited = values.slice(0, i).reverse().find((x) => x.type === 'code');
        const l = low(label);
        if (cited && cited.s >= a && /^[\s,)(]*(?:dated|of|date|signed(?: on)?|المورخ\S?|بتاريخ|تاريخ|في)\s*(?:the\s+)?$/.test(low(g.text.slice(cited.e, v.s)))) { f.role = 'ref_date'; f.refCode = cited.code; f.strong = true; } else if (label) {
          f.role = /due|استحقاق/.test(l) ? 'due' : /deliver|تسليم|توريد/.test(l) ? 'delivery' : /start|commence|begin|effective|from|بدء|بدايه/.test(l) ? 'start' : /end|expir|until|finish|انتهاء|نهايه/.test(l) ? 'end' : /valid|صلاحي/.test(l) ? 'valid' : /date|dated|issued|تاريخ/.test(l) ? 'issue' : null;
          f.strong = !!f.role;
        }
        if (!f.role) {
          const n = nearest(DATE_ROLES, nb, after, 40);
          if (n) { f.role = n.role; f.strong = !n.after && n.dist < 50; f.word = n.word; }
          const pd = values.slice(0, i).reverse().find((x) => x.type === 'date' && x.s >= a);
          // "from 1 January to 31 December"
          if (pd && /^\s*(?:,|and)?\s*(?:to|until|till|-|and ends? on|الي|حتي|وحتي)\s*(?:the\s+)?$/.test(low(g.text.slice(pd.e, v.s)))) { f.role = 'end'; f.strong = true; }
          if (n?.role === 'issue' && /signed|وقع/.test(n.word)) f.role = 'signed';
          if (f.role === 'end' && /valid|offer|quot|صالح|صلاحي|العرض/.test(nb) && !/contract|agreement|عقد|اتفاقيه/.test(nb)) f.role = 'valid';
          if (n?.role === 'due' && /payment|الدفع/.test(n.word) && n.dist > 25) f.strong = false;
        }
        f.sentence = [a, b];
        add(f);
        return;
      }
      if (v.type === 'duration') {
        Object.assign(f, { unit: v.unit, working: !!v.working, soft: !!v.soft });
        const all = `${low(label)} ${low(g.text.slice(a, b))}`;
        const near = low(g.text.slice(a, v.s));
        // "Due date: 18 March 2027 (30 days)", "Payment terms: 30 days"
        const dueBefore = type.type === 'invoice' && values.slice(0, i).some((x) => x.type === 'date' && x.s >= a && /^\s*[(,;-]\s*(?:net\s*)?$/.test(low(g.text.slice(x.e, v.s)))) && /\bdue\b|pay|استحقاق|الدفع|السداد/.test(near);
        f.role = dueBefore || /(?:payment|credit|settlement) (?:terms?|period|days)\b|^\s*terms\s*:|شروط (?:ال)?(?:دفع|سداد)|مده (?:ال)?(?:دفع|سداد)/.test(all) && !/deliver|warrant|penalt/.test(near) || /(?:invoice|فاتوره)/.test(all) && /pay|due|دفع|تسدد|سداد|يستحق|credit|net\b/.test(all) ? 'payment_days'
          : /warrant|guarantee|ضمان/.test(all) ? 'warranty' : /penalt|delay|late|غرام|تاخ/.test(near) ? 'penalty' : /deliver|تسليم|توريد/.test(near) ? 'delivery_days'
            : /valid|صالح|سار/.test(all) ? 'validity' : /notice|اشعار/.test(all) ? 'notice' : /(?:term|period|duration|valid for|for a|for)\b|مده/.test(near) ? 'term' : null;
        f.from = /(?:from|after|of|following)\s+(?:the\s+)?(?:date\s+(?:of|on)\s+)?(?:the\s+|an?\s+|this\s+|each\s+)*(?:tax\s+)?invoice|invoice date|من (?:تاريخ )?(?:ال)?(?:فاتوره|اصدار)/.test(low(g.text.slice(v.e, b))) ? 'invoice'
          : /(?:from|after|of|following)\s+(?:the\s+)?(?:date\s+of\s+)?(?:the\s+)?(?:receipt|receiving|delivery|acceptance|signature|signing|completion)|من (?:تاريخ )?(?:ال)?(?:استلام|تسليم|توقيع|قبول|التوقيع|التسليم)/.test(low(g.text.slice(v.e, b))) ? 'other' : null;
        add(f);
        return;
      }
      if (v.type === 'number') {
        if (v.noun === 'person') {
          f.type = 'count'; f.role = 'headcount'; f.noun = v.nounText;
          f.limit = PEOPLE_LIMIT.test(low(g.text.slice(a, v.s))) || /^\s*(?:or more|or fewer|maximum|minimum|per\b|each\b|in each|لكل)/.test(after) || /\bquorum|capacity|maximum|يتسع/.test(low(g.text.slice(a, v.s)).slice(-40));
          f.strong = !f.limit && f.value > 1;
        } else if (v.noun === 'unit') { f.type = 'count'; f.role = 'quantity'; f.noun = v.nounText; f.limit = PEOPLE_LIMIT.test(low(g.text.slice(a, v.s))); f.strong = !f.limit; } else f.role = null;
        const lab = fold(label);
        if (label && /number of (?:the )?(?:students?|participants?|employees?|people|persons|trainees?|attendees?|staff)|^(?:students?|participants?|headcount|total (?:students?|participants?|number))$|عدد (?:ال)?(?:طلاب|طلبه|مشاركين|موظفين|اشخاص|متدربين)/.test(lab)) { f.type = 'count'; f.role = 'headcount'; f.strong = true; }
        const inLine = /(?:number of (?:the )?(?:students?|participants?|employees?|people|persons|trainees?)|(?:total|headcount)(?: (?:students?|participants?|people))?)\s*(?:is|are|:|=)?\s*$|عدد (?:ال)?(?:طلاب|طلبه|مشاركين|موظفين|اشخاص|متدربين)\s*[:=]?\s*$/.test(before);
        if (inLine && !v.noun && Number.isInteger(v.value)) { f.type = 'count'; f.role = 'headcount'; f.strong = /number of|عدد|participants|students/.test(before); }
        if (label && !f.role && /^(?:qty|quantity|الكميه|عدد الوحدات)$/.test(lab)) { f.type = 'count'; f.role = 'quantity'; f.strong = true; }
        add(f);
      }
    });
  }
  const currency = Object.entries(curCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? currencyIn(bodyText.slice(0, 20000));
  for (const s of sections) for (const x of s.sums) { x.currency ??= currency; }
  for (const f of facts) if (f.type === 'money') f.currency ??= currency;

  // A contract often names its price without the word "total". One amount in figures and words is the price.
  if (['contract', 'purchase_order', 'order', 'quote'].includes(type.type) && !facts.some((f) => f.type === 'money' && ['contract_total', 'total', 'grand', 'subtotal', 'new_total'].includes(f.role)) && !sections.some((s) => s.sums.some((x) => ['total', 'subtotal', 'grand'].includes(x.kind)))) {
    const full = facts.filter((f) => f.type === 'money' && f.form === 'both' && !f.inGrid && (!f.role || (f.role === 'unit_price' && /\bprice\b|fee|rent|سعر/.test(f.word ?? ''))));
    if (full.length && new Set(full.map((f) => f.value)).size === 1) for (const f of full) { f.role = 'total'; f.strong = true; f.guess = true; }
  }

  // "Contractor: A. Supplier: B." In a subcontract the contractor is the one who buys.
  const sellers = [...new Set(parties.filter((x) => x.role === 'supplier' && x.lang !== 'ar').map((x) => x.name))];
  if (sellers.length === 2 && !parties.some((x) => x.role === 'buyer')) for (const x of parties) if (x.name === sellers[0]) x.role = 'buyer';

  // Names that stand in the document without a label: a letterhead is matched later against the parties of the contract.
  const out = { ...doc, type: type.type, typeSure: type.sure, typeReason: type.reason, typeAt: type.at, currency, vatBasis, facts, sections, pairs, parties, refs, people, approvers, blanks: blanksIn(D), bilingual: Object.values(tableOf).some((t) => t.bilingual) || twoLanguages(doc) };
  out.list = peopleList(out);
  out.number = ownNumber(out);
  out.issued = facts.find((f) => f.type === 'date' && f.role === 'issue' && !f.partial && !f.hijri && f.part !== 'footer') ?? facts.find((f) => f.type === 'date' && f.role === 'signed') ?? null;
  return out;
}

// Which columns hold English and Arabic text of the same clauses. null when the table is not such a table.
export function bilingualColumns(doc, t) {
  const score = {};
  let rows = 0;
  let chars = 0;
  for (const row of t.rows) {
    const cells = row.map((id, c) => [c, id ? passageOf(doc, id) : null]).filter(([, g]) => g && g.text.trim());
    const en = cells.filter(([, g]) => g.lang === 'en');
    const ar = cells.filter(([, g]) => g.lang === 'ar');
    if (!en.length || !ar.length) continue;
    rows++;
    const E = en.sort((a, b) => b[1].text.length - a[1].text.length)[0];
    const A = ar.sort((a, b) => b[1].text.length - a[1].text.length)[0];
    chars += E[1].text.length;
    const k = `${E[0]}|${A[0]}`;
    score[k] = (score[k] || 0) + 1;
  }
  const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] < Math.max(1, rows * 0.6) || best[1] < t.rows.length * 0.4) return null;
  const an = analyseKinds(doc, t);
  if (an.has('qty') || an.has('unitPrice') || an.has('amount') || an.has('name')) return null;
  if (chars / rows < 25) return null;
  const [en, ar] = best[0].split('|').map(Number);
  return { en, ar };
}
function analyseKinds(doc, t) {
  return new Set(analyseTable(doc, t).sections.flatMap((s) => Object.values(s.cols).map((c) => c.kind)));
}
function twoLanguages(doc) {
  let en = 0;
  let ar = 0;
  for (const g of doc.passages) { if (g.text.length < 40) continue; if (g.lang === 'en') en++; else if (g.lang === 'ar') ar++; else if (g.lang === 'mixed') { en += 0.5; ar += 0.5; } }
  return en >= 2 && ar >= 2 && Math.min(en, ar) / Math.max(en, ar) > 0.35;
}

function peopleList(doc) {
  const lists = [];
  for (const s of doc.sections) {
    if (s.kind !== 'people') continue;
    const rows = s.lines.filter((l) => l.name && !/^\d+$/.test(l.name)).map((l) => ({ name: l.name, id: l.pid, at: l.nameAt, idAt: l.pidAt, r: l.r, cancelled: l.cancelled, amount: l.amount }));
    if (rows.length) lists.push({ table: s.table, rows, sums: s.sums });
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
  return lists;
}

const OWN = { contract: ['contract'], amendment: ['amendment'], invoice: ['invoice'], quote: ['quote'], purchase_order: ['purchase_order', 'order'], order: ['order'], delivery_note: ['delivery_note'], policy: ['policy'] };
function ownNumber(doc) {
  const want = OWN[doc.type];
  if (!want) return null;
  const order = new Map(doc.passages.map((g, i) => [g.id, i]));
  const early = doc.refs.filter((r) => (order.get(r.at) ?? 99) < 25);
  return early.find((r) => want.includes(r.type)) ?? (doc.type !== 'amendment' ? early.find((r) => !r.type && (order.get(r.at) ?? 99) < 8) : null) ?? null;
}

// ---------- Views used by the checks ----------

export const docCents = cents;

// All amounts that stand for the whole document: [{ value, currency, vat, kind, exact, at, s, e }]
export function totalsOf(doc) {
  const out = [];
  const basis = (x) => x ?? null;
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.inGrid) continue;
    const m = { value: f.value, alts: f.alts, currency: f.currency, vat: basis(f.vat), at: f.at, s: f.s, e: f.e, lang: f.lang, form: f.form, strong: f.strong, fact: f.id };
    if (f.role === 'contract_total') out.push({ ...m, kind: f.vat === 'incl' ? 'grand' : 'contract', exact: f.strong });
    else if (f.role === 'new_total') out.push({ ...m, kind: 'new', exact: true });
    else if (f.role === 'subtotal') out.push({ ...m, vat: m.vat ?? 'excl', kind: 'subtotal', exact: f.strong });
    else if (f.role === 'grand') out.push({ ...m, vat: m.vat ?? (doc.type === 'invoice' ? 'incl' : null), kind: 'grand', exact: f.strong });
    else if (f.role === 'total' && f.strong) out.push({ ...m, kind: m.vat === 'incl' ? 'grand' : 'total', exact: false });
  }
  for (const s of doc.sections) {
    if (s.kind !== 'items' && s.kind !== 'people') continue;
    const hasVat = s.sums.some((x) => x.kind === 'vat');
    const ends = s.sums.filter((x) => ['subtotal', 'total', 'grand'].includes(x.kind) && x.value !== null);
    ends.forEach((x, i) => {
      const g = passageOf(doc, x.at);
      let vat = x.vat;
      if (!vat && hasVat) vat = x.kind === 'subtotal' || (i === 0 && ends.length > 1) ? 'excl' : 'incl';
      if (!vat && x.kind === 'subtotal') vat = 'excl';
      out.push({ value: x.value, alts: x.alts, currency: x.currency, vat, kind: x.kind === 'total' && vat === 'incl' ? 'grand' : x.kind, exact: true, table: s.table, at: x.at, s: 0, e: g.text.length, lang: g.lang, form: 'figures', strong: true, last: i === ends.length - 1 });
    });
  }
  // A table with one row needs no total: the row is the total.
  if (!out.length && ['quote', 'price_schedule', 'invoice', 'purchase_order'].includes(doc.type)) {
    const goods = doc.sections.filter((s) => s.kind === 'items' && s.lines.some((l) => l.amount));
    const live = goods.length === 1 ? goods[0].lines.filter((l) => l.amount && !l.cancelled) : [];
    if (live.length === 1) { const { amount: m } = live[0]; const g = passageOf(doc, m.at); out.push({ value: m.value, alts: m.alts, currency: m.currency ?? doc.currency, vat: goods[0].cols[goods[0].at.amount]?.vat ?? null, kind: 'total', exact: false, table: goods[0].table, at: m.at, s: 0, e: g.text.length, lang: g.lang, form: 'figures', strong: false, last: true }); }
  }
  // A statement for the whole document ("prices do not include VAT") holds for amounts without their own words.
  for (const x of out) if (!x.vat && doc.vatBasis && x.kind !== 'grand') { x.vat = doc.vatBasis; x.vatFromDoc = true; }
  return out;
}

export function vatRate(doc) {
  const f = doc.facts.find((x) => x.type === 'percent' && x.role === 'vat');
  if (f) return f.value;
  for (const s of doc.sections) for (const x of s.sums) if (x.kind === 'vat' && x.rate) return Number(x.rate);
  return null;
}

export { compareDates };
