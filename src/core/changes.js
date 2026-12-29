// Sentences that change or add one row of goods: "the stools now cost AED 118 and not AED 125",
// "We also need: whiteboard, 3 pcs, at AED 410 each", "delivery is charged once, AED 1,200".

import { evidence } from './facts.js';
import { fold, low } from './normal.js';
import { findValues, round2 } from './values.js';

export const CHANGE = /no problem|\b(?:is|are) (?:fine|ok|okay|possible)\b|\bthat works\b|\bwe can do\b|لا مانع|لا مشكله|confirm|agree|accept|chang|\bnew\b|instead|increas|reduc|revis|amend|updat|from now|postpon|extend|replac|\brais(?:e|ed|es|ing)\b|\blower(?:s|ed)?\b|\bgoes? (?:up|down)\b|\bdrop(?:s|ped)?\b|\badd(?:s|ed|itional|ing)?\b|\balso (?:order|buy|need|take|want)|\bfurther\b|\bextra\b|\bdiscount|\bcharged?\b|\bbecomes?\b|\bnow\b|نوكد|موافق|نوافق|خفضنا|خفضت|رفعنا|(?:ن|ي|ت)خفض|(?:ن|ي|ت)رفع|بدل|تعديل|يعدل|جديد|بدلا|زياد|يزاد|تزاد|يرفع|ترفع|رفع|تخفيض|يخفض|تخفض|خصم|تمديد|تاجيل|اتفق|اضاف|يضاف|تضاف|ايضا|يصبح|تصبح|ليصبح/;

// One side only asks: "we propose", "please confirm". Without an answer nothing is agreed.
const ASKS = /\b(?:please|kindly|could you|can you|do you|if you)\b[^.\n]{0,40}\b(?:confirm|agree(?!ment)|accept|approve)|\bwe (?:propose|suggest|would like to|ask you to|ask for|request)\b|\bour proposal\b|\bpropos(?:e|al)\b|نقترح|نرجو (?:ال)?(?:موافق|تاكيد|قبول)|يرجي (?:ال)?(?:موافق|تاكيد)|نطلب (?:ال)?موافق|هل توافق/g;
export const FIRM = /\bno problem\b|\b(?:is|are) (?:fine|ok|okay)\b|\bthat works\b|لا مانع|لا مشكله|\bconfirm(?:ed)?\b|\bagreed?\b|\baccept(?:ed)?\b|\bapproved?\b|\bgo ahead\b|\bdone\b|\baward(?:s|ed)?\b|\bdecid(?:es|ed) to (?:accept|buy|hire|take)\b|نوكد|موافق|نوافق|(?:^|\s)(?:و)?(?:اوافق|وافقنا|وافقت|نقبل|اقبل|قبلنا)(?=\s|$)|تمت الموافقه|اتفق|معتمد|(?:قرر|قررت|يقرر|تقرر)(?: \S+){0,4} (?:قبول|الموافقه|اعتماد|ترسيه|شراء|التعاقد)|(?:تم|جري) (?:قبول|ترسيه|اختيار)/;
// "The meeting did not accept it", "Bluebird was not approved": the word stands there, and it says no.
const NO_FIRM = /\b(?:not|never|cannot|can't|unable to|refus\w*(?: to)?|declin\w*(?: to)?|without|nobody|no one)\b(?: \S+){0,3}? (?:confirm|agree|accept|approve|award|decid)\w*|\b(?:do|does|did|was|were|is|are|has|have|could|would|will)(?:n't| not)(?: \S+){0,2} (?:confirm|agree|accept|approve|award)\w*|(?:لا|لم|لن|لسنا|ليس|غير) (?:\S+ )?(?:نوافق|يوافق|توافق|اوافق|نوكد|يوكد|يقبل|تقبل|نقبل|موافق\S*|معتمد\S*|يعتمد|تعتمد|يتم (?:ال)?(?:موافقه|قبول|اعتماد))|(?:رفض|رفضت|رفضنا)(?: \S+){0,3}/g;
export const isFirm = (t) => FIRM.test(t.replace(NO_FIRM, ' '));
export function agreed(doc) {
  if (doc.ordered || ['amendment', 'annex', 'contract', 'purchase_order', 'order'].includes(doc.type)) return true;
  const t = low(doc.passages.map((g) => g.text).join('\n'));
  if (!t.match(ASKS)) return true; // a plain message: "from 1 May the price is ..."
  return isFirm(t.replace(ASKS, ' ').replace(/\b(?:not|never|cannot|can't|do not) (?:confirm|agree|accept|approve)\w*|لا (?:نوافق|نقبل)/g, ' ').replace(/^.*(?:subject|re|الموضوع)\s*:.*$/gm, ' '));
}

const SMALL = new Set(['the', 'and', 'for', 'with', 'of', 'to', 'in', 'on', 'من', 'مع', 'في', 'علي', 'او']);
const stem = (w) => w.replace(/^(?:وال|بال|لل|ال)(?=\p{L}{3})/u, '').replace(/^([a-z]{3,}?)(?:es|(?<!s)s)$/, '$1').replace(/^([a-z]{3,})e$/, '$1');
const tokens = (t) => [...t.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map((m) => ({ w: stem(fold(m[0]).replace(/ /g, '')), s: m.index, e: m.index + m[0].length })).filter((x) => x.w && !SMALL.has(x.w));
const names = (x) => [...new Set([x.desc, x.alt, ...(x.desc ?? '').split(/\n|\s\/\s|(?<=[A-Za-z0-9)])\s+(?=[\u0621-\u064A])|(?<=[\u0621-\u064A])\s+(?=[A-Za-z])/)].filter((n) => n && /\p{L}{2}/u.test(n)))];

// Where a sentence names the goods, and how much of the name stands there.
function mention(text, item) {
  const T = tokens(text);
  let best = null;
  for (const n of names(item)) {
    const want = new Set(tokens(n).map((x) => x.w));
    if (!want.size) continue;
    for (let i = 0; i < T.length; i++) {
      if (!want.has(T[i].w)) continue;
      const got = new Set();
      let last = i;
      for (let j = i; j < T.length && j - last <= 2; j++) if (want.has(T[j].w)) { got.add(T[j].w); last = j; }
      const part = got.size / want.size;
      const word = [...got].some((w) => /\p{L}{3}/u.test(w));
      if (word && (!best || part > best.part)) best = { s: T[i].s, e: T[last].e, part, got };
    }
  }
  return best;
}

const SERVICE = [/deliver|transport|freight|shipping|توصيل|نقل|شحن/, /install|assembl|mounting|تركيب/, /training|تدريب/, /maintenance|صيانه/, /packing|packag|تغليف/, /insurance|تامين/];
const serviceOf = (t) => SERVICE.find((re) => re.test(low(t)));

export function sentences(doc) {
  const out = [];
  const skip = new Set(doc.sections.filter((s) => s.kind === 'items').map((s) => s.table));
  for (const g of doc.passages) {
    if (g.table && skip.has(g.table)) continue;
    let from = 0;
    for (const m of [...g.text.matchAll(/\n|(?<!\b(?:No|Nos|Art|Mr|Ms|Dr|pcs|approx)|\s\p{L}|^\d{1,2}|\n\d{1,2})[.;؛]\s+/gu), { index: g.text.length, 0: '' }]) {
      const s = from;
      const e = m.index;
      from = e + m[0].length;
      if (g.text.slice(s, e).trim()) out.push({ g, s, e, text: g.text.slice(s, e) });
    }
  }
  return out;
}

// What a paper says about one row. others: the other rows of the lists.
// { d, at, s, e, nums, money, pct, sure, change }
export function changesOf(doc, item, others = [], x0 = null) {
  const out = [];
  const service = item.desc ? serviceOf(item.desc) : null;
  for (const x of sentences(doc)) {
    const t = low(x.text);
    let m = mention(x.text, item);
    // "your old autoclave": no other row has the word "old".
    const rest = m ? new Set(others.filter((o) => o !== item && fold(o.desc ?? '') !== fold(item.desc ?? '')).flatMap((o) => tokens(names(o).join(' ')).map((y) => y.w))) : null;
    const named = m && (m.part >= 0.6 || (m.got.size > 1 && [...m.got].some((w) => /\p{L}{3}/u.test(w) && !rest.has(w))) || ![...others].some((o) => o !== item && fold(o.desc ?? '') !== fold(item.desc ?? '') && tokens(names(o).join(' ')).some((y) => m.got.has(y.w) && /\p{L}/u.test(y.w))));
    // "one autoclave is AED 14,500 instead of AED 14,900": the two values tell which row it is.
    const both = m && !named && x0 && findValues(x.text).filter((v) => v.type === 'money').map((v) => v.value);
    const pair = both && both.some((v) => near(v, x0.from)) && both.some((v) => near(v, x0.to));
    if (!named && !pair) m = null;
    if (!m && !(service && service.test(t))) continue;
    const vals = findValues(x.text).filter((v) => !m || v.e <= m.s || v.s >= m.e);
    if (!vals.length) continue;
    // Two goods in one sentence: the values after the name, and the number just before it.
    const next = m ? others.filter((o) => o !== item && fold(o.desc ?? '') !== fold(item.desc ?? '')).map((o) => mention(x.text, o)).filter((y) => y && y.part >= 0.6 && (y.s >= m.e || y.e <= m.s)) : [];
    const end = Math.min(x.text.length, ...next.filter((y) => y.s >= m.e).map((y) => y.s));
    const mine = !next.length ? vals : vals.filter((v) => (v.s >= m.e && v.e <= end) || (v.e <= m.s && m.s - v.e <= 12));
    const label = (v) => /(?:^|[^\p{L}])(?:item|row|line|position|clause|article|no\.?|number|الصنف|البند|بند|رقم)\s*(?:no\.?|رقم)?\s*[(]?$/iu.test(low(x.text.slice(0, v.s))) || (v.s <= 2 && /^\s*[).]/.test(x.text.slice(v.e)));
    out.push({
      d: doc, at: x.g.id, s: x.s, e: x.e, text: x.text,
      nums: mine.filter((v) => ['number', 'count'].includes(v.type) && !label(v)), money: mine.filter((v) => v.type === 'money'), pct: mine.filter((v) => v.type === 'percent'),
      sure: m ? m.part >= 0.6 && !next.length : false, pair: !!pair, service: !m, change: CHANGE.test(t),
    });
  }
  return out;
}

const near = (a, b, tol = 0.011) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= tol;
const MORE = /\bby\b|\bmore\b|additional|further|extra|بمقدار|اضافي|اخر/;
const OFF = /discount|\bless\b|\boff\b|reduc|lower|down|خصم|تخفيض|يخفض/;
const EACH = /\beach\b|\bper\b|unit|a piece|apiece|for one|للواحد|للوحده|للقطعه|عن كل|لكل/;

// "We cannot give you a discount of 3%", "we ask for a discount": this is not given.
export const REFUSED = /\b(?:cannot|can ?not|can't|not able|unable|not possible|impossible|refus\w*|reject\w*|declin\w*|do not|did not|does not|no longer|will not|won't|asked for|ask for)\b|لا (?:نستطيع|يمكن|نقدر|نوافق|نقبل)|لم (?:نوافق|توافق|يوافق)|نعتذر|يتعذر|رفض|رفضت|لن |طلبنا/;
// "a discount of 3% on our offer": every price of the offer goes down.
// "Urgent work costs 25% more": the row must be the kind of work that the sentence names.
export const MORE_PCT = /\bmore\b|\bextra\b|surcharge|additional|\bplus\b|higher|increase|زياده|تزيد|يزيد|اضافي/;
export function moreFor(doc, from, to, desc, unit = '') {
  const words = new Set(fold(desc).split(' ').map((w) => w.replace(/^ال(?=\p{L}{3})/u, '')).filter((w) => w.length > 3 && w !== unit && w !== `${unit}s`));
  for (const x of sentences(doc)) {
    const t = low(x.text);
    if (!MORE_PCT.test(t) || !fold(x.text).split(' ').some((w) => words.has(w.replace(/^ال(?=\p{L}{3})/u, '')))) continue;
    const p = findValues(x.text).find((v) => v.type === 'percent' && near(round2(from * (1 + v.value / 100)), to, 0.006));
    if (p) return { at: x.g.id, s: x.s, v: p };
  }
  return null;
}
// "at the prices of its price list, less 10%"
const FROM_LIST = /price ?list|list prices?|catalog|قايمه (?:ال)?اسعار|(?:ال)?اسعار (?:ال)?(?:معلنه|قايمه)/;
export function listOff(doc) {
  for (const x of sentences(doc)) {
    const t = low(x.text);
    if (!FROM_LIST.test(t) || !OFF.test(t) || REFUSED.test(t)) continue;
    const p = findValues(x.text).filter((v) => v.type === 'percent' && v.value > 0 && v.value < 90);
    if (p.length === 1) return { file: doc.file, doc, value: p[0].value, at: x.g.id, s: x.s + p[0].s, e: x.s + p[0].e };
  }
  return null;
}
export function onAll(doc, from, to) {
  if (!agreed(doc)) return null;
  for (const x of sentences(doc)) {
    const t = low(x.text);
    if (!OFF.test(t) || REFUSED.test(t)) continue;
    const p = findValues(x.text).find((v) => v.type === 'percent' && near(round2(from * (1 - v.value / 100)), to, 0.02));
    if (p) return { d: doc, at: x.g.id, s: x.s, v: p };
  }
  return null;
}

// x: { kind: 'price' | 'quantity' | 'only', from, to, qty, price, amount }. Does the sentence give the new value?
export function gives(c, x) {
  if (x.kind === 'price') return c.money.find((v) => near(v.value, x.to)) ?? (OFF.test(low(c.text)) && !REFUSED.test(low(c.text)) ? c.pct.find((p) => near(round2(x.from * (1 - p.value / 100)), x.to, 0.02)) : null) ?? null;
  if (x.kind === 'quantity') return c.nums.find((v) => near(v.value, x.to)) ?? (MORE.test(low(c.text)) ? c.nums.find((v) => near(x.from + v.value, x.to)) : null) ?? null;
  // A row that stands only in the second paper
  // "we take the old one back and pay AED 2,200 for it": the row of the contract has -2,200.
  const size = (v) => (typeof v === 'number' ? Math.abs(v) : v);
  const sum = c.money.find((v) => near(size(v.value), size(x.amount)) || near(size(v.value), size(x.price)));
  if (c.service) return sum ?? null;
  const n = c.nums.find((v) => near(v.value, x.qty));
  if (x.qty !== null && c.nums.length) return n && (!c.money.length || sum) ? n : null;
  return sum ?? null;
}
// The sentence surely speaks of this row and gives another value.
export function against(c, x) {
  if (!c.sure || !c.change) return null;
  if (x.kind === 'price') { const v = c.money.filter((y) => !near(y.value, x.from)); return v.length === 1 && (EACH.test(low(c.text)) || c.money.length > 1) ? v[0] : null; }
  if (x.kind === 'quantity') { const v = c.nums.filter((y) => !near(y.value, x.from)); return v.length === 1 && c.nums.length > 1 ? v[0] : null; }
  if (x.qty !== null && c.nums.length === 1 && !near(c.nums[0].value, x.qty)) return c.nums[0];
  return x.price !== null && c.money.length === 1 && EACH.test(low(c.text)) && !near(c.money[0].value, x.price) && !near(c.money[0].value, x.amount) ? c.money[0] : null;
}
export const quote = (c, v) => evidence(c.d, c.at, c.s + v.s, c.s + v.e, { value: v.value });

// The two values of a finding about a row
function rowOf(f) {
  const d = f.data ?? {};
  if (f.kind === 'price' && typeof d.pa === 'number') return { kind: 'price', from: d.pa, to: d.pb };
  if (f.kind === 'quantity' && d.only) return { kind: 'only', qty: d.qty ?? null, price: d.price ?? null, amount: d.amount ?? null };
  if (f.kind === 'quantity' && typeof d.qa === 'number') return { kind: 'quantity', from: d.qa, to: d.qb };
  return null;
}
// The second paper is older than the deal (an offer, a request): then the value of the deal is the new one.
export function turned(f, docs) {
  const [a, b] = [f.data?.a, f.data?.b].map((n) => docs.find((d) => d.file === n));
  return !!a && !!b && (['quote', 'purchase_request'].includes(b.type) || isCatalogue(b, a)) && !['quote', 'purchase_request'].includes(a.type);
}
// The price list that a supplier gives to everybody. It is older than the deal, and it has more goods than the deal takes.
export function isCatalogue(doc, deal = null) {
  if (doc.type !== 'price_schedule' || doc.refs.length) return false;
  const top = low(doc.passages.filter((g) => g.text.trim() && !g.table).slice(0, 4).map((g) => g.text).join('\n'));
  if (!/\bprice list\b|\brate card\b|\bprices? (?:for |of |in )?20\d\d|\bour prices\b|\bcatalog|قايمه (?:ال)?اسعار|اسعار(?:نا)? (?:لعام |عام |لسنه )?20\d\d/.test(`${top} ${low(doc.file)}`) || /contract|agreement|annex|عقد|اتفاقيه|ملحق/.test(top)) return false;
  return !deal || !/\bannex|\bprice (?:list|schedule)|\battached|\benclosed|ملحق|مرفق|قايمه (?:ال)?اسعار/.test(low(deal.passages.map((g) => g.text).join('\n')));
}

// A finding about a row after reading the sentences of other papers: explained, not explained and why, or null.
export function explainRow(f, docs, others = [], turn = false) {
  const x = rowOf(f);
  if (x && turn && x.kind !== 'only') [x.from, x.to] = [x.to, x.from];
  if (!x || !f.data.item) return null;
  const item = { desc: f.data.item, alt: f.data.alt };
  const mine = others.find((o) => o.desc === item.desc) ?? item;
  let asked = null;
  let other = null;
  for (const d of docs) for (const c of changesOf(d, mine, others, x.kind === 'price' ? x : null)) {
    // "AED 325, not AED 340" says it with the two values.
    if (d.type !== 'amendment' && !c.change && !d.ordered && !(x.kind === 'price' && c.money.some((v) => near(v.value, x.from)) && c.money.length > 1) && !(c.service && agreed(d) && d.type !== 'quote') && !(x.kind === 'only' && !c.service && c.money.length && d.type !== 'quote' && CHANGE.test(low(d.passages.map((g) => g.text).join('\n'))))) continue;
    const v = gives(c, x);
    if (v && agreed(d)) return { ...f, status: 'explained', soft: false, detail: `Explained by "${d.file}".`, explainedBy: [d.file], evidence: [f.evidence[0], quote(c, v), ...f.evidence.slice(1)] };
    if (v) asked ??= { d, q: quote(c, v) };
    const w = !v && agreed(d) ? against(c, x) : null;
    if (w) other ??= { d, w, q: quote(c, w) };
  }
  if (x.kind === 'price') for (const d of docs) { const h = onAll(d, x.from, x.to); if (h) return { ...f, status: 'explained', soft: false, detail: `Explained by "${d.file}".`, explainedBy: [d.file], evidence: [f.evidence[0], quote(h, h.v), ...f.evidence.slice(1)] }; }
  if (asked) return { ...f, detail: `"${asked.d.file}" asks for this change. No paper in the folder accepts it.`, evidence: [...f.evidence, asked.q] };
  if (other) return { ...f, status: 'disagrees', soft: false, detail: `"${other.d.file}" gives another value for this row: ${other.q.quote.trim()}.`, evidence: [...f.evidence, other.q] };
  return null;
}
