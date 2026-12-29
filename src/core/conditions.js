// A condition that stands in the free text of two papers of one deal: "a plumber is at the building within 3 hours" in the contract
// and "within 6 hours" in a letter to the tenants. Two sentences belong together when they speak of the same things with the same
// words, and when no other sentence comes near. Also: the limit of a temperature, and if the contract renews by itself.

import { evidence, sentenceAt, totalsOf } from './facts.js';
import { fold, low, normal } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { stemOf } from './rates.js';
import { otherFirm, BEFORE_OLD, NOW_AFTER, QUESTION } from './said.js';
import { sayMoney, sayNumber } from './say.js';
import { readPolicy } from './policy.js';

const ARABIC = /[\u0621-\u064A]{3}/;
const PAPERS = ['letter', 'record', 'quote', 'order', 'annex', 'unknown', 'other', 'purchase_request', 'delivery_note', 'contract', 'purchase_order'];
// "House rules" without any rule that can be checked by code: a note like a letter
const typeOf = (d) => (d.type === 'policy' && !readPolicy(d).length && !readPolicy(d).unread.length ? 'other' : d.type);
const DEALS = ['contract', 'order', 'purchase_order', 'annex'];
const body = (d) => d.passages.filter((g) => !g.part || g.part === 'body');
const named = (d) => (['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`);

// ---------- Periods ----------
const EASY = new Set(`the and for with from into onto that this these those there here then than within after before until during between about over under each every any all some more most less least only also not and but are was were will shall must can may has have had been being its our your their his her you they she him them who whom which what when where while how why one two three four five six seven eight nine ten first second third last next new
hour hours day days week weeks month months year years minute minutes working calendar business time times period date dates today clause article section annex contract agreement order offer party parties side sides both either contract company client customer buyer seller supplier contractor provider owner tenant landlord agreed agree please per said says
من الي علي عن في مع كل بعد قبل خلال حتي عند او ثم ان هذا هذه ذلك تلك التي الذي ما لا لم لن قد كان تكون يكون هو هي هم كما اذا اي بين غير يوم ايام يوما يومين اسبوع اسابيع اسبوعين شهر اشهر شهرا شهرين سنه سنوات عام ساعه ساعات ساعتين دقيقه واحد واحده ثلاثه ثلاث اربعه اربع خمسه خمس سته ست سبعه سبع ثمانيه ثماني تسعه تسع عشره عشر مده تاريخ وقت عمل بند ماده ملحق عقد اتفاقيه طرف طرفان طرفين شركه عميل مورد مشتري بايع مقاول مستاجر موجر مالك متفق عليه يرجي
january february march april may june july august september october november december يناير فبراير مارس ابريل مايو يونيو يوليو اغسطس سبتمبر اكتوبر نوفمبر ديسمبر`.split(/\s+/).map((w) => stemOf(fold(w))));
const FROM = new Set('the this that its their our your his her date day days time end start each every first last من هذا هذه ذلك تاريخ يوم نهايه بدايه كل'.split(' '));
const anchor = (t) => new Set(fold(t).split(' ').filter((w) => w.length > 2 && !/\d/.test(w) && !FROM.has(w)).slice(0, 5).map(stemOf));
const keys = (t, names) => new Set(fold(t).split(' ').filter((w) => w.length > 2 && !/\d/.test(w)).map((w) => stemOf(w.replace(/^(?:و|ف)(?=ال|(?:ي|ت)\p{L}{3})/u, '').replace(/^(?:ي|ت)(?=\p{L}{3,}(?:كم|هم|ها|ه|نا)$)/u, '').replace(/(?<=\p{L}{4})(?:كم|هم|نا)$/u, ''))).filter((w) => w.length > 2 && !EASY.has(w) && !names.has(w)));
const alike = (a, b) => a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a)) && Math.abs(a.length - b.length) < 4) || (a.length > 4 && a.slice(1) === b) || (b.length > 4 && b.slice(1) === a);
const shared = (a, b) => [...a].filter((w) => [...b].some((v) => alike(w, v)));
const HOURS = { minute: 1 / 60, hour: 1, day: 24, week: 168, month: 720, year: 8640 };
const long = (f) => f.value * HOURS[f.unit];
// Words that stand in most contracts: two of them alone do not make two sentences one.
const USUAL = new Set('pay pays paid payment invoice bill price amount deliver delivery signature sign signed signing goods start end notice written receipt يدفع دفع سداد فاتوره ثمن سعر مبلغ تسليم توقيع بضاعه بدايه نهايه اشعار استلام انتهاء دفعه توريد'.split(' ').map((w) => stemOf(fold(w))));
const SAY_NO = /\b(?:would|could|ask(?:s|ed)?|request(?:s|ed)?|wish|hope|maybe|perhaps|usually|normally|(?:about|around)(?= \d)|took|last (?:year|time|week|month))\b|(?<!\p{L})(?:ا|ن)طلب(?!\p{L})|عاده|تقريبا|حوالي|نامل|نود|الماضي/u;
const NOT_DEAL = /\b(?:old|previous|former|other|another) (?:contract|firm|company|supplier|offer)\b|\b(?:exam|holiday|passport|visa|licen[cs]e|guarantee|warranty)\b/;

// Where a period stands: its sentence, or its row and the head of its column in a table
function place(d, f) {
  const g = passageOf(d, f.at);
  const t = d.tables?.find((x) => x.id === g.table);
  if (t && g.text.length < 60) {
    const r = t.rows.find((x) => x.includes(g.id));
    const c = r.indexOf(g.id);
    const say = (id) => (id && id !== g.id ? passageOf(d, id).text : '');
    if (t.rows.length < 2 || t.rows.length > 14 || r === t.rows[0]) return null;
    // The other columns with periods of their own are not about this one.
    return { text: g.text, about: [say(r[0]), say(t.rows[0][c]), say(t.rows[0][0])].join(' '), rest: '', s: 0, e: g.text.length };
  }
  if (t && t.rows.length > 14) return null;
  const [a, b] = sentenceAt(g.text, f.s, f.e);
  let [x, y] = [a, b];
  // "urgent calls 2 hours, normal calls 9 hours": only the part up to the next period
  for (const k of d.facts) if (k !== f && k.type === 'duration' && k.at === f.at && k.s >= a && k.e <= b) { const cut = (i, j) => { const m = /[,،;:]|\s(?:and|but|or|و)(?=\s)/.exec(g.text.slice(i, j)); return m ? i + m.index : null; }; if (k.e <= f.s) x = Math.max(x, cut(k.e, f.s) ?? k.e); else if (k.s >= f.e) y = Math.min(y, cut(f.e, k.s) ?? k.s); }
  return { text: g.text.slice(a, b), about: `${g.text.slice(x, f.s)} ${g.text.slice(f.e, y)}`, rest: g.text.slice(f.e, y), s: a, e: b };
}
const DIR = [['after', /^[\s)]*(?:working |calendar |business )?(?:days?|weeks?|months?|hours?|years?)?\s*(?:after|from|following|of)\b|^[\s)]*(?:عمل )?(?:من|بعد)(?!\p{L})/u], ['before', /^[\s)]*(?:working |calendar |business )?(?:days?|weeks?|months?|hours?|years?)?\s*(?:before|prior to|ahead of)\b|^[\s)]*(?:عمل )?قبل(?!\p{L})/u]];
const LEAD = [['before', /قبل\s*$/], ['after', /بعد\s*(?:مرور\s*)?$/]];
function periods(d, names) {
  const out = [];
  const own = new Set(body(d).map((g) => g.id));
  // The facts have no minutes: "within 30 minutes"
  const minutes = body(d).flatMap((g) => { const N = normal(g.text); return N.n.toLowerCase().length !== N.n.length ? [] : [...N.n.toLowerCase().matchAll(/(?<![\d.,:])(\d{1,3})\s*(?:-\s*)?(?:minutes?|دقيقه|دقايق)(?!\p{L})/gu)].map((m) => { const [s, e] = N.span(m.index, m.index + m[0].length); return { type: 'duration', at: g.id, s, e, value: Number(m[1]), unit: 'minute' }; }); });
  for (const f of [...d.facts, ...minutes]) {
    if (f.type !== 'duration' || !own.has(f.at) || !HOURS[f.unit] || !(f.value > 0) || f.hijri) continue;
    const said = passageOf(d, f.at).text.slice(f.s, f.e);
    if (/^\s*(?:an?|per|each|every)\b/i.test(said) || /^\s*(?:كل|في|لكل)\s/.test(low(said))) continue;
    const p = place(d, f);
    if (!p) continue;
    const t = low(p.text);
    const near = low(passageOf(d, f.at).text.slice(Math.max(0, f.s - 60), f.s));
    if (QUESTION.test(t) || SAY_NO.test(t) || NOT_DEAL.test(t) || BEFORE_OLD.test(near) || NOW_AFTER.test(low(p.rest)) || /(?:more than|over|exceed\w*|longer than|every|each|per|اكثر من|تتجاوز|يتجاوز|كل)\s*$/.test(near) || /^[\s)]*(?:late|overdue|a |per |each |old|تاخير|في (?:ال)?(?:يوم|اسبوع|شهر))/.test(low(p.rest))) continue;
    const dir = DIR.find(([, re]) => re.test(low(p.rest)))?.[0] ?? LEAD.find(([, re]) => re.test(near))?.[0] ?? null;
    // "after the delivery", "before the dinner": from when the time is counted
    const from = dir ? anchor(low(p.rest).replace(DIR.find((z) => z[0] === dir)[1], ' ').split(/[,،;:]|\s(?:and|or|when|if|كما|اذا)(?=\s)/)[0]) : new Set();
    out.push({ d, f, p, dir, from, keys: keys(p.about, names), ar: ARABIC.test(p.text), role: ['term', 'warranty', 'notice', 'payment_days'].includes(f.role) ? f.role : null });
  }
  return out;
}
const FAMILY = { minute: 0, hour: 0, day: 1, week: 1, month: 2, year: 2 };
function periodPairs(docs) {
  const names = new Set(docs.flatMap((d) => (d.parties ?? []).flatMap((p) => fold(p.name).split(' ').map(stemOf))));
  const all = docs.map((d) => periods(d, names));
  const has = (l, x) => l.some((y) => y.f.value === x.f.value && y.f.unit === x.f.unit) || l.some((y) => long(y.f) === long(x.f));
  const out = [];
  docs.forEach((a, i) => docs.forEach((b, j) => {
    if (i === j || !DEALS.includes(a.type) || !PAPERS.includes(typeOf(b)) || (DEALS.includes(b.type) && j < i)) return;
    const score = (x, y) => (x.ar === y.ar ? shared(x.keys, y.keys).length : 0);
    // "Help comes within 30 minutes. For other faults help comes within 6 hours": the 6 hours stand in both papers, so only the other pair is left.
    const settled = (x, l) => l.some((y) => y.f.value === x.f.value && y.f.unit === x.f.unit && !(x.dir && y.dir && x.dir !== y.dir) && score(x, y) > 1);
    const [I, J] = [all[i].filter((x) => !settled(x, all[j])), all[j].filter((y) => !settled(y, all[i]))];
    for (const x of all[i]) {
      const rank = (l) => l.map((y) => ({ y, n: score(x, y) })).sort((p, q) => q.n - p.n);
      let [best, next] = rank(all[j]);
      let from = all[i];
      if (best && next && best.n > 1 && next.n >= best.n && I.includes(x)) { [best, next] = rank(J); from = I; if (best?.y.f.unit !== x.f.unit) continue; }
      if (!best || best.n < 2 || (next && next.n >= best.n)) continue;
      const y = best.y;
      const back = from.map((z) => score(z, y));
      if (back.filter((n) => n >= best.n).length > 1) continue;
      // Most of the shorter sentence stands in the other one, too.
      const both = shared(x.keys, y.keys);
      if (best.n < 3 && (best.n / Math.min(x.keys.size, y.keys.size) < 0.5 || best.n / Math.max(x.keys.size, y.keys.size) < 0.2)) continue;
      if (both.filter((w) => !USUAL.has(w)).length < (best.n < 3 ? 2 : 1) && !(x.dir && y.dir && x.dir !== y.dir && shared(x.from, y.from).length)) continue;
      if (x.from.size && y.from.size && !shared(x.from, y.from).length) continue;
      out.push({ x, y, n: best.n, a, b, lone: !has(all[j], x) && !has(all[i], y), change: docs.some((d, k) => k !== i && k !== j && has(all[k], x) && has(all[k], y)) });
    }
  }));
  return out;
}

// ---------- Renewal ----------
const RENEW = [
  ['yes', /\b(?:renews?|extends?|is (?:renewed|extended)|will be (?:renewed|extended)|continues?|goes on|rolls over|runs on)\b[^.;\n]{0,40}\b(?:automatically|by itself|itself|for another (?:year|term|\w+ months?)|for (?:a )?further|each time|year by year|from year to year)\b|\bautomatic(?:ally)? (?:renewal|renew(?:s|ed)|extension|extended)\b|(?:ي|ت)(?:ت)?جدد (?:\p{L}+ )?(?:تلقاييا|تلقايي\p{L}*|من تلقاء نفسه|لسنه اخري|لمده مماثله)|تجديد (?:ال)?تلقايي/u],
  ['no', /\b(?:not|never|no)\b[^.;\n]{0,30}\b(?:renew(?:s|ed|al)?|extended|continue|go on)\b(?![^.;\n]{0,30}\bwithout)|\bwithout (?:an? )?(?:automatic )?renewal\b|\bneeds? a new (?:signature|contract|agreement)\b|\bonly (?:with|by) a new (?:signature|contract|agreement)\b|(?<!\p{L})(?:و)?(?:لا|لن) (?:ي|ت)(?:ت)?جدد(?!\p{L})(?![^.;\n]{0,40}(?<!\p{L})الا(?!\p{L}))|غير قابل\p{L}* للتجديد|دون تجديد|الا بعقد جديد|(?:ي|ت)حتاج\p{L}* الي (?:عقد|توقيع) جديد/u],
];
const OTHER_THING = /\b(?:licen[cs]e|insurance|policy|permit|visa|passport|guarantee|membership|subscription|domain|certificate)\b|رخص|تامين|تصريح|تاشير|جواز|شهاد|ضمان/;
function renewal(d) {
  const hits = [];
  for (const g of body(d)) {
    const N = normal(g.text);
    const t = N.n.toLowerCase();
    if (t.length !== N.n.length || !/renew|extend|continue|go(?:es)? on|roll|new (?:signature|contract|agreement)|جدد|تجديد|جديد/.test(t)) continue;
    for (const [is, re] of [...RENEW].reverse()) {
      const m = re.exec(t);
      if (!m) continue;
      const [k, l] = N.span(m.index, m.index + m[0].length);
      const [a, b] = sentenceAt(g.text, k, l);
      const s = low(g.text.slice(a, b));
      // "It is not renewed by itself, so please write to us": the request stands in another part of the sentence
      const part = low(g.text.slice(a, l + Math.max(0, `${g.text.slice(l, b)},`.search(/[,،;؛]/))));
      if (OTHER_THING.test(s) || QUESTION.test(part)) break;
      hits.push({ is, at: g.id, s: k, e: l });
      break;
    }
  }
  return new Set(hits.map((h) => h.is)).size === 1 ? hits[0] : null;
}

// ---------- Temperature ----------
const HEAT = /(?<![\d.,])((?:minus|سالب|ناقص|-)\s?)?(\d{1,3}(?:\.\d)?)\s?(?:°\s?c?|degrees?(?: celsius| c)?|(?:درجه|درجات)(?: مييويه)?)(?![a-z\d])(\s+تحت الصفر|\s+below zero)?/gu;
const HEAT_LIMIT = /\b(?:limit|agreed|maximum|minimum|at all times|always|stores?|kept at|keeps?\b[^.]{0,40}\bat|must|or (?:colder|below|less|lower|warmer|higher)|not (?:above|below|over|warmer|higher|more)|at most|up to|(?:above|below|over|under|(?:higher|lower|warmer|colder) than)\s+(?:minus |-)?(?=\d))|\b(?:always|must)\b|حد|(?:اعلي|اقل|اكثر|فوق|تحت|(?:ي|ت)تجاوز\p{L}*)\s+(?:من |عن |درجه (?:ال)?حراره )?(?=\d)|متفق|(?:ي|ت)حفظ|(?:ي|ت)خزن|لا (?:ي|ت)(?:زيد|تجاوز|قل)|او اقل|دايما/;
const HEAT_WORDS = new Set('store stored storage keep kept hold held temperature temperatures degree degrees celsius limit maximum minimum always colder warmer below above cold warm room minus zero agreed reading week سالب ناقص صفر حفظ يحفظ تحفظ يخزن تخزن تخزين درجه درجات حراره حد اقصي ادني مييويه دايما'.split(' ').flatMap((w) => [w, stemOf(fold(w))]));
// "Truck: -10 °C" in a short note: no word of a limit, so it only counts next to the limit of the contract for the same thing
const HEAT_NOTE = /(?::|\bat|\bto|عند|علي|الي|درجه (?:ال)?حراره)\s*$/;
function heats(d, free = false) {
  const out = [];
  for (const g of body(d)) {
    const N = normal(g.text);
    const t = N.n.toLowerCase();
    if (t.length !== N.n.length || !/°|degree|درج/.test(t)) continue;
    for (const m of t.matchAll(HEAT)) {
      const [k, l] = N.span(m.index, m.index + m[0].length);
      const [a, b] = sentenceAt(g.text, k, l);
      const s = low(g.text.slice(a, b));
      const plain = !HEAT_LIMIT.test(s);
      if ((plain && !(free && HEAT_NOTE.test(low(g.text.slice(a, k))) && !g.table && !d.facts.some((f) => f.type === 'date' && f.at === g.id))) || QUESTION.test(s) || /\b(?:was|rose|fell|reading|measured|highest|lowest)\b(?![^.]{0,30}\bkept)|قراءه|بلغت|ارتفع/.test(s.replace(/\blimit\b[^.]{0,40}\bwas kept\b/, ' '))) continue;
      out.push({ v: (m[1] || m[3] ? -1 : 1) * Number(m[2]), at: g.id, s: k, e: l, plain });
    }
  }
  return out;
}

// ---------- "First payment 25% of AED 114,000" in a plan ----------
// The percent stands in the contract, too, so the amount behind it is the price. An amendment gives the new price.
const PLANS = ['letter', 'unknown', 'other', 'record', 'annex'];
function priceBehind(docs, deal) {
  const take = (d, roles) => d.facts.filter((f) => f.type === 'money' && roles.includes(f.role) && !f.limit && f.form !== 'words').map((f) => ({ d, f }));
  const old = take(deal, ['total', 'contract_total', 'subtotal', 'grand']);
  const now = docs.filter((d) => d.type === 'amendment').flatMap((d) => take(d, ['new_total']));
  const price = now.length ? now : old;
  if (!price.length || new Set(price.map((x) => x.f.value)).size !== 1) return [];
  // After an amendment the old price of the contract is no longer right.
  const gone = now.length && new Set(old.map((x) => x.f.value)).size === 1 && old[0].f.value !== now[0].f.value ? old[0].f.value : null;
  const known = docs.filter((d) => !PLANS.includes(typeOf(d))).flatMap((d) => d.facts.filter((f) => f.type === 'money' && f.value !== gone).map((f) => f.value));
  const parts = new Set(deal.facts.filter((f) => f.type === 'percent' && f.role !== 'vat').map((f) => f.value));
  const out = [];
  for (const d of docs.filter((x) => x !== deal && PLANS.includes(typeOf(x)))) for (const f of d.facts) {
    if (f.type !== 'money' || f.form === 'words' || (f.currency && price[0].f.currency && f.currency !== price[0].f.currency)) continue;
    const m = /(\d{1,2}(?:\.\d+)?)\s*%\s*(?:of|من)\s+(?:the (?:contract )?price of\s+)?(?:[a-z]{3}\s*)?$/.exec(low(passageOf(d, f.at).text.slice(0, f.s)));
    const k = f.value / price[0].f.value;
    if (f.value === gone && d.issued?.iso && now.some((x) => x.d.issued?.iso > d.issued.iso)) continue;
    if (!m || !parts.has(Number(m[1])) || k < 0.5 || k > 2 || known.some((v) => [1, 1.05, 1 / 1.05].some((r) => Math.abs(v * r - f.value) < 0.02))) continue;
    out.push({ what: 'price', a: price[0].d, b: d, x: price[0].f, y: f });
  }
  return out;
}

// ---------- "on Friday, 5 March and on Saturday, 6 March" in two papers ----------
// Two or more days of one list. One day is another one, and all the others are the same.
const DAYS_AND = /^\s*[,،]?\s*(?:(?:and|&|و)\s*)?(?:(?:on|the|يوم)\s+)*(?:(?:[a-z]{6,9}|(?:ال)?(?:احد|اثنين|ثلاثاء|اربعاء|خميس|جمعه|سبت))\s*[,،]?\s*)?$/u;
const MONEY_DAY = /\b(?:pay|paid|payment|instal|due|invoice|rate)|دفع|سداد|قسط|مستحق/;
function dayLists(d) {
  const out = [];
  for (const g of body(d)) {
    const l = d.facts.filter((f) => f.type === 'date' && f.at === g.id && !f.invalid && !f.hijri && !f.ambiguous && (f.pm || f.iso)).sort((a, b) => a.s - b.s).map((f) => ({ f, k: f.iso ? f.iso.slice(5) : `${String(f.pm).padStart(2, '0')}-${String(f.pd).padStart(2, '0')}`, y: f.iso && !f.partial ? f.iso.slice(0, 4) : null }));
    for (let i = 0; i < l.length;) {
      let j = i;
      while (j + 1 < l.length && DAYS_AND.test(low(g.text.slice(l[j].f.e, l[j + 1].f.s))) && /and|&|و|,|،/.test(low(g.text.slice(l[j].f.e, l[j + 1].f.s)))) j++;
      const row = l.slice(i, j + 1);
      const [a, b] = sentenceAt(g.text, row[0].f.s, row[row.length - 1].f.e);
      const t = low(g.text.slice(a, b));
      if (row.length > 1 && new Set(row.map((x) => x.k)).size === row.length && !MONEY_DAY.test(t) && !QUESTION.test(t) && !SAY_NO.test(t)) out.push({ at: g.id, row });
      i = j + 1;
    }
  }
  return out;
}
function dayPairs(docs, deal) {
  const mine = dayLists(deal);
  if (mine.length !== 1) return [];
  const [a] = mine;
  const all = new Set(deal.facts.filter((f) => f.type === 'date' && f.iso).map((f) => f.iso.slice(5)));
  return docs.filter((d) => d !== deal && PLANS.includes(typeOf(d))).flatMap((d) => {
    const yours = dayLists(d);
    if (yours.length !== 1 || yours[0].row.length !== a.row.length) return [];
    const [b] = yours;
    const [p, q] = [a.row.filter((x) => !b.row.some((y) => y.k === x.k)), b.row.filter((x) => !a.row.some((y) => y.k === x.k))];
    const years = new Set([...a.row, ...b.row].map((x) => x.y).filter(Boolean));
    if (p.length !== 1 || q.length !== 1 || years.size > 1 || all.has(q[0].k) || docs.some((o) => o.type === 'amendment')) return [];
    return [{ what: 'days', a: deal, b: d, x: { ...p[0].f, at: a.at }, y: { ...q[0].f, at: b.at } }];
  });
}

// ---------- "Each show starts at 10:15" ----------
const TIME = /(?<![\d:.,/-])(\d{1,2}):(\d{2})(?![\d:])(?:\s?(am|pm|a\.m\.?|p\.m\.?|صباحا|مساء|ص|م)(?!\p{L}))?/gu;
const BY = /(?:\bbefore|\bby|\buntil|\bnot later than|\blatest|قبل|حتي|اقصاه|لا يتجاوز)\s*(?:the |at )?(?:(?:ال)?ساعه\s*)?$/;
// The hours of a Friday, a holiday or a season are other hours, not a mistake.
const WHEN = /\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b|\b(?:holidays?|weekends?|ramadan|summer|winter|season|school break|vacation|exception\w*)\b|(?<!\p{L})(?:ال)?(?:سبت|احد|اثنين|ثلاثاء|اربعاء|خميس|جمعه|عطل\p{L}*|رمضان|صيف\p{L}*|شتاء|اعياد|عيد)(?!\p{L})/gu;
const whenOf = (t) => (low(t).match(WHEN) ?? []).map((w) => w.replace(/s$/, '')).sort().join(' ');
const UP_TO = /^\s*(?:to|until|till|and|-|–|الي|حتي|و)\s*(?:the |(?:ال)?ساعه )?$/;
function clocks(d, names) {
  const out = [];
  for (const g of body(d)) {
    const N = normal(g.text);
    const t = N.n.toLowerCase();
    if (g.table || t.length !== N.n.length) continue;
    for (const m of t.matchAll(TIME)) {
      const [h, min] = [Number(m[1]), Number(m[2])];
      if (h > 23 || min > 59) continue;
      const [k, l] = N.span(m.index, m.index + m[0].length);
      const s = low(g.text.slice(...sentenceAt(g.text, k, l)));
      if (QUESTION.test(s) || SAY_NO.test(s)) continue;
      // "The bus for the old town leaves at 8:00, the bus for the mountains leaves at 6:45": each time has its own part of the sentence
      const [i, j] = sentenceAt(g.text, k, l);
      const part = (g.text.slice(i, k).match(TIME) ?? []).length ? g.text.slice(i, k).split(/\d{1,2}:\d{2}[^,،;]*[,،;]\s*/).pop() + g.text.slice(l, j).split(/[,،;]/)[0] : (g.text.slice(l, j).match(TIME) ?? []).length ? g.text.slice(i, k) + g.text.slice(l, j).split(/[,،;]/)[0] : g.text.slice(i, j);
      out.push({ v: (/^p|مساء|^م/.test(m[3] ?? '') && h < 12 ? h + 12 : h) * 60 + min, half: !!m[3], by: BY.test(t.slice(Math.max(0, m.index - 24), m.index)), at: g.id, s: k, e: l, keys: keys(low(part), names), when: whenOf(g.text.slice(i, j)) });
    }
  }
  return out;
}
const clockSpans = (d, l) => l.slice(1).flatMap((y, i) => (l[i].at === y.at && UP_TO.test(low(passageOf(d, y.at).text.slice(l[i].e, y.s))) ? [[l[i], y]] : []));
// "from 21:00 to 6:00" and "from 22:00 to 6:00" about the same work: one end is the same, the other one is not
// "The cafe in the hall is open" and "The hall is open": a word like "open" does not make them one thing.
const PLAIN_WORD = /^(?:open|clos|work|start|end|begin|stop|run|com|leav|day|time|hour|يفتح|فتح|مفتوح|يعمل|عمل|يبدا|بدا|ينتهي|انته|دوام|يوم)/;
function clockSpan(a, mine, b, yours) {
  const [A, B] = [clockSpans(a, mine), clockSpans(b, yours)];
  const same = (x, y) => x.v === y.v || (x.half !== y.half && Math.abs(x.v - y.v) === 720);
  const out = B.flatMap((q) => {
    if (A.some((p) => same(p[0], q[0]) && same(p[1], q[1]))) return [];
    return A.flatMap((p) => [0, 1].filter((i) => !same(p[i], q[i]) && same(p[1 - i], q[1 - i]) && p[i].when === q[i].when && shared(p[i].keys, q[i].keys).filter((w) => !PLAIN_WORD.test(w)).length >= 2 && !mine.some((x) => same(x, q[i]))).map((i) => ({ what: 'clock', a, b, x: p[i], y: q[i] })));
  });
  return out.length === 1 ? out : [];
}
function clockPairs(docs, deal) {
  const names = new Set(docs.flatMap((d) => (d.parties ?? []).flatMap((p) => fold(p.name).split(' ').map(stemOf))));
  const mine = clocks(deal, names);
  if (!mine.length || docs.some((d) => d.type === 'amendment')) return [];
  return docs.filter((d) => d !== deal && PLANS.includes(typeOf(d))).flatMap((d) => {
    const yours = clocks(d, names);
    const span = clockSpan(deal, mine, d, yours);
    if (span.length) return span;
    const same = (x, y) => x.v === y.v || (x.half !== y.half && Math.abs(x.v - y.v) === 720);
    const p = mine.filter((x) => !yours.some((y) => same(x, y)));
    const q = yours.filter((y) => !mine.some((x) => same(x, y)));
    if (!q.length || !p.length) return [];
    const score = (x, y) => shared(x.keys, y.keys).length;
    const y = [...q].sort((a, b) => Math.max(...p.map((x) => score(x, b))) - Math.max(...p.map((x) => score(x, a))))[0];
    const l = p.map((x) => ({ x, n: score(x, y) })).sort((a, b) => b.n - a.n);
    if (q.some((z) => z.v !== y.v && score(l[0].x, z) >= l[0].n)) return [];
    // The better sentence for this time is one of the contract with a time that the letter has, too.
    if (l[0].n < 2 || (l[1] && l[1].x.v !== l[0].x.v && l[1].n >= l[0].n) || mine.some((x) => !p.includes(x) && shared(x.keys, y.keys).length >= l[0].n)) return [];
    const { x } = l[0];
    // "before 7:20" and "at 7:05" fit together
    if (x.by && y.v < x.v) return [];
    return [{ what: 'clock', a: deal, b: d, x, y }];
  });
}

// ---------- "Warranty: oven 2 years, mixers 1 year" in two papers ----------
function warrantyPairs(docs, deal) {
  const list = (d) => d.facts.filter((f) => f.type === 'duration' && f.role === 'warranty' && !f.limit && !f.soft && ['month', 'year'].includes(f.unit)).map((f) => ({ f, m: f.value * (f.unit === 'year' ? 12 : 1) }));
  const mine = list(deal);
  if (mine.length < 2 || deal.bilingual || docs.some((d) => d.type === 'amendment')) return [];
  return docs.filter((d) => d !== deal && ['quote', 'order', 'letter'].includes(d.type) && !d.bilingual).flatMap((d) => {
    const yours = list(d);
    if (yours.length !== mine.length || new Set(yours.map((y) => y.m)).size < 2) return [];
    const [a, b] = [mine, yours].map((l) => l.map((z) => z.m).sort((i, j) => i - j));
    const odd = a.map((v, i) => i).filter((i) => a[i] !== b[i]);
    if (odd.length !== 1) return [];
    return [{ what: 'warranty', a: deal, b: d, x: mine.find((z) => z.m === a[odd[0]]).f, y: yours.find((z) => z.m === b[odd[0]]).f, la: a, lb: b }];
  });
}

// ---------- "We confirm your order 811 for AED 16,350.00" ----------
const FOR_SUM = /(?:بمبلغ|بقيمه|بسعر|قيمت(?:ه|ها)|مبلغ(?:ه|ها)|(?:ب)?اجمالي\p{L}*|\bfor|\bof|\btotal(?:s|ling)?|\bworth|\bamounts? to|\bvalue|\bprice)\s*(?:(?:of|is|to|a total of|and|و|اجمالي\p{L}*|قدره|قدرها|وقدره)\s*){0,2}(?:[a-z]{3}\s*)?$/u;
const DEAL_WORD = /\b(?:order|contract|agreement)\b|(?<!\p{L})(?:و|ب|ل)?(?:ال|لل)?(?:امر|عقد|طلب|طلبيه|اتفاقيه)(?:كم|نا)?(?!\p{L})/u;
const OTHER_SUM = /\b(?:pay\w*|paid|transfer\w*|received|advance|deposit|part|instal\w*|penalt\w*|fine|credit|old|previous|last|first|second|extra|more|discount|insur\w*|each|per|every|if|was|instead|offer(?:ed)?|other|another|limit)\b|%|دفعه|مقدم|عربون|قسط|غرام|تامين|السابق|الماضي|القديم|خصم|لكل|عن كل|دفع|سداد|تحويل|اذا|بدلا|اضافي|حد/;
function sumPairs(docs, deal) {
  const price = totalsOf(deal).filter((x) => typeof x.value === 'number' && x.form !== 'words');
  if (!price.length) return [];
  const known = docs.flatMap((d) => [...d.facts.filter((f) => f.type === 'money'), ...totalsOf(d)].map((f) => ({ d, v: f.value })));
  return docs.filter((d) => d !== deal && ['letter', 'unknown', 'other'].includes(d.type)).flatMap((d) => d.facts.filter((f) => f.type === 'money' && f.form !== 'words' && !f.inGrid).flatMap((f) => {
    const t = passageOf(d, f.at).text;
    const [a, b] = sentenceAt(t, f.s, f.e);
    const s = low(t.slice(a, b));
    if (!FOR_SUM.test(low(t.slice(a, f.s))) || !DEAL_WORD.test(s) || OTHER_SUM.test(s) || QUESTION.test(s)) return [];
    if (known.some((k) => k.d !== d && [1, 1.05, 1 / 1.05].some((r) => Math.abs(k.v * r - f.value) < 0.02))) return [];
    const x = [...price].sort((i, j) => Math.abs(i.value - f.value) - Math.abs(j.value - f.value))[0];
    if (f.value < x.value * 0.5 || f.value > x.value * 2 || (x.currency && f.currency && x.currency !== f.currency)) return [];
    return [{ what: 'sum', a: deal, b: d, x, y: f }];
  }));
}

// ---------- "we deliver 900 blue tiles and 300 white tiles" next to the table of the order ----------
function countPairs(docs, deal) {
  const has = (d) => d.sections.some((s) => s.kind === 'items');
  const notes = docs.filter((d) => d !== deal && ['letter', 'unknown', 'other', 'order'].includes(d.type) && !has(d));
  if (has(deal)) return countsIn(deal, notes, (q, f, d) => ({ what: 'count', a: deal, b: d, x: q, y: f }));
  // The text of the contract next to the table of the offer
  if (deal.type !== 'contract' || docs.some((d) => d.type === 'amendment')) return [];
  const offers = docs.filter((d) => d.type === 'quote' && has(d));
  return offers.length === 1 ? countsIn(offers[0], [deal], (q, f) => ({ what: 'count', a: deal, b: offers[0], x: f, y: q })) : [];
}
function countsIn(deal, notes, put) {
  const items = deal.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines.filter((l) => !l.cancelled));
  const want = items.map((l) => l.qty).filter((q) => q && Number.isInteger(q.value) && q.value > 1);
  if (want.length < 2 || want.length !== items.length || want.length > 6) return [];
  const all = new Set(deal.facts.filter((f) => typeof f.value === 'number').map((f) => f.value));
  return notes.flatMap((d) => body(d).filter((g) => !g.table).flatMap((g) => {
    const l = d.facts.filter((f) => f.at === g.id && !(g.text.slice(0, f.s).trim() === '' && /^[.)-]/.test(g.text.slice(f.e))) && ['number', 'count', 'quantity'].includes(f.type) && Number.isInteger(f.value) && (f.type !== 'number' || /^\s+\p{L}{3}/u.test(g.text.slice(f.e))));
    if (l.length !== want.length) return [];
    const [a, b] = sentenceAt(g.text, l[0].s, l[l.length - 1].e);
    const s = low(g.text.slice(a, b));
    if (QUESTION.test(s) || SAY_NO.test(s) || l.some((f) => f.s < a)) return [];
    const left = want.map((q) => q.value);
    const odd = l.filter((f) => { const i = left.indexOf(f.value); if (i < 0) return true; left.splice(i, 1); return false; });
    if (odd.length !== 1 || all.has(odd[0].value)) return [];
    const q = want.find((z) => z.value === left[0]);
    return [put({ at: q.at, s: 0, e: passageOf(deal, q.at).text.length, value: q.value }, odd[0], d)];
  }));
}

// ---------- "every Sunday and Wednesday" ----------
const WEEKDAYS = [['sundays?', 'احد'], ['mondays?', 'اثنين'], ['tuesdays?', 'ثلاثاء'], ['wednesdays?', 'اربعاء'], ['thursdays?', 'خميس'], ['fridays?', 'جمعه'], ['saturdays?', 'سبت']].map(([e, a], i) => [i, new RegExp(`\\b(?:${e})\\b|(?<!\\p{L})(?:و|ب|ل)?(?:ال|لل)?${a}(?!\\p{L})`, 'gu')]);
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const NO_WORK = /\b(?:closed|except|off|free|holidays?|not|no|never|without|other|another)\b|مغلق|عطله|ما عدا|عدا|باستثناء|(?<!\p{L})(?:لا|لن|دون|غير)(?!\p{L})/u;
function weekDays(d) {
  const out = [];
  for (const g of body(d)) {
    const N = normal(g.text);
    const t = N.n.toLowerCase();
    if (g.table || t.length !== N.n.length || d.facts.some((f) => f.type === 'date' && f.at === g.id)) continue;
    const l = WEEKDAYS.flatMap(([i, re]) => [...t.matchAll(re)].map((m) => ({ v: i, s: m.index, e: m.index + m[0].length }))).sort((a, b) => a.s - b.s);
    if (!l.length) continue;
    const at = l.map((x) => { const [s, e] = N.span(x.s, x.e); return { v: x.v, at: g.id, s, e }; });
    out.push({ l: at, t: low(g.text) });
  }
  return out;
}
function weekPairs(docs, deal) {
  if (docs.some((d) => d.type === 'amendment')) return [];
  const mine = weekDays(deal);
  if (mine.length !== 1 || mine[0].l.length < 2 || NO_WORK.test(mine[0].t)) return [];
  return docs.filter((d) => d !== deal && PLANS.includes(typeOf(d))).flatMap((d) => {
    const yours = weekDays(d);
    if (yours.length !== 1 || yours[0].l.length !== mine[0].l.length || NO_WORK.test(yours[0].t) || QUESTION.test(yours[0].t) || SAY_NO.test(yours[0].t)) return [];
    const [p, q] = [mine[0].l.filter((x) => !yours[0].l.some((y) => y.v === x.v)), yours[0].l.filter((y) => !mine[0].l.some((x) => x.v === y.v))];
    // Both speak of one thing: "The spa opens on Monday, Tuesday and Friday" says nothing about the laundry.
    const about = (z) => keys(WEEKDAYS.reduce((t, [, re]) => t.replace(re, ' '), z.t), new Set());
    if (!shared(about(mine[0]), about(yours[0])).length) return [];
    return p.length === 1 && q.length === 1 ? [{ what: 'week', a: deal, b: d, x: p[0], y: q[0] }] : [];
  });
}

// ---------- "From 1 February to 15 April there are 32 hives" ----------
// One end of the time is the same and the other one is not, and both sentences speak of the same things.
function spans(d) {
  const day = (f) => (f.iso ? f.iso.slice(5) : f.pm ? `${String(f.pm).padStart(2, '0')}-${String(f.pd).padStart(2, '0')}` : null);
  const out = [];
  for (const g of body(d)) {
    const l = d.facts.filter((f) => f.type === 'date' && f.at === g.id && !f.invalid && !f.hijri && !f.ambiguous && day(f)).sort((a, b) => a.s - b.s);
    l.slice(1).forEach((y, i) => {
      const x = l[i];
      if (!/^\s*(?:to|until|till|-|–|الي|حتي)\s*(?:the |يوم )?$/.test(low(g.text.slice(x.e, y.s)))) return;
      const t = low(g.text.slice(...sentenceAt(g.text, x.s, y.e)));
      if (!QUESTION.test(t) && !SAY_NO.test(t) && !MONEY_DAY.test(t)) out.push({ at: g.id, ends: [x, y], k: [day(x), day(y)], year: [x, y].map((f) => (f.iso && !f.partial ? f.iso.slice(0, 4) : null)), keys: keys(t, new Set()) });
    });
  }
  return out;
}
function spanPairs(docs, deal) {
  const mine = spans(deal);
  if (mine.length !== 1 || docs.some((d) => d.type === 'amendment')) return [];
  const [a] = mine;
  const all = new Set(deal.facts.filter((f) => f.type === 'date' && f.iso).map((f) => f.iso.slice(5)));
  return docs.filter((d) => d !== deal && PLANS.includes(typeOf(d))).flatMap((d) => {
    const yours = spans(d);
    if (yours.length !== 1) return [];
    const [b] = yours;
    const odd = [0, 1].filter((i) => a.k[i] !== b.k[i]);
    if (odd.length !== 1 || all.has(b.k[odd[0]]) || new Set([...a.year, ...b.year].filter(Boolean)).size > 1 || shared(a.keys, b.keys).length < 2) return [];
    return [{ what: 'span', a: deal, b: d, x: { ...a.ends[odd[0]], at: a.at }, y: { ...b.ends[odd[0]], at: b.at }, end: odd[0] }];
  });
}

export const hasConditions = (docs) => find(docs).length > 0;
function find(docs) {
  const out = [];
  for (const p of periodPairs(docs)) {
    const { x, y } = p;
    const apart = x.dir && y.dir && x.dir !== y.dir;
    if (p.change || (long(x.f) === long(y.f) && !apart) || (!p.lone && !apart)) continue;
    // One month and 30 days, a year and 12 months
    if (!apart && FAMILY[x.f.unit] !== FAMILY[y.f.unit] && Math.abs(long(x.f) / long(y.f) - 1) < 0.1) continue;
    out.push({ what: 'period', ...p, apart });
  }
  const deal = docs.find((d) => ['contract', 'purchase_order', 'order'].includes(d.type));
  if (!deal) return out;
  out.push(...priceBehind(docs, deal), ...dayPairs(docs, deal), ...clockPairs(docs, deal), ...warrantyPairs(docs, deal), ...sumPairs(docs, deal), ...countPairs(docs, deal), ...weekPairs(docs, deal), ...spanPairs(docs, deal));
  for (const [what, read] of [['renewal', renewal], ['heat', heats]]) {
    const mine = read(deal);
    if (!mine || mine.length === 0) continue;
    for (const d of docs) {
      if (d === deal || !PAPERS.includes(typeOf(d)) || d.type === 'contract') continue;
      // "the honey at not more than 25 °C and the wax at not more than 15 °C": each limit has its own part of the sentence
      const about = (o, z) => { const t = passageOf(o, z.at).text; let [i, j] = sentenceAt(t, z.s, z.e); for (const k of o === deal ? mine : heats(o, true)) if (k.at === z.at && k.s !== z.s) { if (k.e <= z.s) i = Math.max(i, k.e); else if (k.s >= z.e) j = Math.min(j, z.e + t.slice(z.e, k.s).split(/[,،;]|\s(?:and|but|و)(?=\s)/)[0].length); } return new Set([...keys(low(t.slice(i, j)), new Set())].filter((w) => !HEAT_WORDS.has(w))); };
      const all = what === 'heat' ? read(d, ['letter', 'unknown', 'other'].includes(d.type)) : read(d);
      // Several of them are readings of a day, not limits.
      const yours = what === 'heat' ? all.filter((z) => !z.plain || all.filter((k) => k.plain).length === 1 && mine.some((m) => shared(about(deal, m), about(d, z)).length)) : all;
      if (what === 'renewal') { if (yours && yours.is !== mine.is && !docs.some((o) => o.type === 'amendment' && read(o))) out.push({ what, a: deal, b: d, x: mine, y: yours }); continue; }
      const [A, B] = [mine, yours].map((l) => [...new Set(l.map((z) => z.v))]);
      const [p, q] = [A.filter((v) => !B.includes(v)), B.filter((v) => !A.includes(v))];
      if (!B.length || q.length !== 1 || !p.length) continue;
      const y = yours.find((z) => z.v === q[0]);
      // One limit is for the honey and another one for the wax: the words of the sentence say which one the letter means.
      const l = mine.filter((z) => p.includes(z.v)).map((z) => ({ z, n: shared(about(deal, z), about(d, y)).length })).sort((i, j) => j.n - i.n);
      const x = A.length === B.length && p.length === 1 && !y.plain ? mine.find((z) => z.v === p[0]) : l[0].n && !(l[1] && l[1].z.v !== l[0].z.v && l[1].n >= l[0].n) ? l[0].z : null;
      if (x) out.push({ what, a: deal, b: d, x, y });
    }
  }
  return out;
}

export function compareConditions(docs, { findings: before = [], all = docs } = {}) {
  const live = before.filter((f) => !f.gone && ![S.unchecked, S.missing].includes(f.status));
  // Another check has put this value next to the other paper, or into a question.
  const asked = (d, z, o, apart) => live.some((f) => !(apart && f.status === S.agrees) && (f.evidence ?? []).some((e) => e.file === d.file && e.at === z.at && (e.s === undefined || e.s === null || (e.s < z.e && z.s < (e.e ?? 1e9)))) && (f.status !== S.agrees || (f.evidence ?? []).some((e) => e.file === o.file)));
  const deal = docs.find((d) => ['contract', 'purchase_order', 'order'].includes(d.type));
  const findings = [];
  const said = new Set();
  for (const p of find(docs)) {
    const [x, y] = p.what === 'period' ? [p.x.f, p.y.f] : [p.x, p.y];
    // The row or the line can stand in a point that agrees about something else, as the name of the firm.
    const free = p.apart || ['count', 'week', 'days', 'clock', 'span'].includes(p.what);
    if (asked(p.a, x, p.b, free) || asked(p.b, y, p.a, free) || said.has(`${p.b.file}|${y.at}|${y.s}`) || (deal && otherFirm(p.b, deal, passageOf(p.b, y.at).text))) continue;
    said.add(`${p.b.file}|${y.at}|${y.s}`);
    const word = (d, z, more = 0) => passageOf(d, z.at).text.slice(z.s, z.e + more).trim();
    const E = [evidence(p.a, x.at, x.s, x.e), evidence(p.b, y.at, y.s, y.e)];
    const base = { key: `cond:${p.a.file}|${p.b.file}:${x.at}:${x.s}`, status: S.disagrees, evidence: E, data: { a: p.a.file, b: p.b.file } };
    if (p.what === 'renewal') findings.push({ ...base, kind: 'term', title: `The contract ${x.is === 'yes' ? 'renews by itself' : 'does not renew by itself'} in ${named(p.a)}, and ${y.is === 'yes' ? 'it does' : 'it does not'} in ${named(p.b)}`, detail: 'Both papers speak of one deal.' });
    else if (p.what === 'days') findings.push({ ...base, kind: 'date', title: `One of the days is ${word(p.a, x)} in ${named(p.a)} and ${word(p.b, y)} in ${named(p.b)}`, detail: 'The other days are the same.' });
    else if (p.what === 'clock') findings.push({ ...base, kind: 'date', title: `The time is ${word(p.a, x)} in ${named(p.a)} and ${word(p.b, y)} in ${named(p.b)}`, detail: 'The two sentences speak of the same thing.' });
    else if (p.what === 'span') findings.push({ ...base, kind: 'date', title: `The time ${p.end ? 'ends' : 'starts'} on ${word(p.a, x)} in ${named(p.a)} and on ${word(p.b, y)} in ${named(p.b)}`, detail: `The ${p.end ? 'start' : 'end'} is the same in both papers.` });
    else if (p.what === 'week') findings.push({ ...base, kind: 'date', title: `The day of the week is ${DAY_NAMES[x.v]} in ${named(p.a)} and ${DAY_NAMES[y.v]} in ${named(p.b)}`, detail: 'The other days are the same.' });
    else if (p.what === 'sum') findings.push({ ...base, kind: 'price', title: `The price is ${sayMoney(x.value, x.currency)} in ${named(p.a)} and ${sayMoney(y.value, y.currency)} in ${named(p.b)}`, detail: 'The letter names this contract or order with another sum.' });
    else if (p.what === 'count') findings.push({ ...base, kind: 'quantity', title: `The quantity is ${sayNumber(x.value)} in ${named(p.a)} and ${sayNumber(y.value)} in ${named(p.b)}`, detail: 'The other quantities are the same.' });
    else if (p.what === 'warranty') { const list = (l) => l.map((m) => (m % 12 ? `${m} months` : m === 12 ? '1 year' : `${m / 12} years`)).join(' and '); findings.push({ ...base, kind: 'term', title: `The warranty periods are ${list(p.la)} in ${named(p.a)} and ${list(p.lb)} in ${named(p.b)}`, detail: 'One of the periods is different.' }); }
    else if (p.what === 'price') findings.push({ ...base, kind: 'price', title: `The price is ${sayMoney(x.value, x.currency)} in ${named(p.a)}, and ${named(p.b)} takes a percent of ${sayMoney(y.value, y.currency)}`, detail: 'The percent is the same in the contract.' });
    else if (p.what === 'heat') findings.push({ ...base, kind: 'term', title: `The temperature is ${sayNumber(x.v)} °C in ${named(p.a)} and ${sayNumber(y.v)} °C in ${named(p.b)}`, detail: 'Both papers speak of the agreed limit.' });
    else {
      const say = (z) => `${sayNumber(z.f.value)} ${z.f.working ? 'working ' : ''}${z.f.unit}${z.f.value === 1 ? '' : 's'}${p.apart ? ` ${z.dir}` : ''}`;
      findings.push({ ...base, kind: 'term', title: `${named(p.a).replace(/^the /, 'The ')} says ${say(p.x)}, ${named(p.b)} says ${say(p.y)}: "${passageOf(p.b, y.at).text.slice(p.y.p.s, p.y.p.e).replace(/\s+/g, ' ').trim().slice(0, 90)}"`, detail: 'The two sentences speak of the same thing.' });
    }
  }
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'No condition says something else.', findings, none: !findings.length };
}
