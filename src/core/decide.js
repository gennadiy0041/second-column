// What a person can decide about a finding, and what follows: an edit in a corrected copy, a point in a letter,
// or a rule to remember. Also: how to write a new value in the style of the old one.

import { passageOf } from './read.js';
import { totalsOf, evidence } from './facts.js';
import { wordsEn, wordsAr } from './words.js';
import { round2, findValues } from './values.js';
import { sayDate } from './dates.js';
import { normal, low } from './normal.js';
import { titleOf } from './checks.js';
import { shareGroups } from './shares.js';
import { saySaid } from './said.js';
import { TYPES } from './doctype.js';
import { list, sayMoney, sayNumber, sayPct, short } from './say.js';

// ---------- New value, old style ----------

const toArabicDigits = (s) => s.replace(/\d/g, (d) => String.fromCharCode(0x660 + Number(d)));

export function figureLike(old, value) {
  const arabic = /[\u0660-\u0669]/.test(old);
  const n = normal(old).n;
  const dec = /[.,](\d{1,2})$/.exec(n) && !/^\d{1,3}(?:,\d{3})+$/.test(n) ? /[.,](\d{1,2})$/.exec(n)[1].length : 0;
  const need = [0, 1, 2, 3].find((k) => Math.abs(value * 10 ** k - Math.round(value * 10 ** k)) < 1e-6) ?? 2;
  const decimals = Math.max(dec, need === 1 && !dec && Math.abs(value) >= 100 ? 2 : need);
  const [i, d] = value.toFixed(decimals).split('.');
  const european = /\d\.\d{3}(?:,\d{1,2})?$/.test(n) && /,\d{1,2}$|\.\d{3}\./.test(n);
  const sep = european ? '.' : /\d[\u00A0]\d{3}/.test(n) ? old.match(/[\u00A0\u202F\u2009]/)?.[0] ?? '\u00A0' : /\d \d{3}/.test(n) ? ' ' : /\d,\d{3}/.test(n) || /[.]\d{2}$/.test(n) ? ',' : n.replace(/\D/g, '').length > 3 ? '' : ',';
  let out = i.replace(/\B(?=(\d{3})+(?!\d))/g, sep) + (d ? (european || (/,\d{1,2}$/.test(n) && !/,\d{3}/.test(n)) ? ',' : '.') + d : '');
  if (arabic) out = toArabicDigits(out).replace(/,/g, /٬/.test(old) || !/[,،]/.test(old) ? '٬' : old.includes('،') ? '،' : ',').replace(/\./g, /٫/.test(old) || !/\./.test(old) ? '٫' : '.');
  return out;
}

export function wordsLike(old, value, next = '', more = {}) {
  if (!Number.isInteger(value)) return null;
  if (/[\u0621-\u064A]/.test(old)) {
    const w = normal(old).n;
    const f = {
      gender: /(?:^|\s|و)(?:ثلاث|اربع|خمس|ست|سبع|ثماني|تسع)(?!ه|ون|ين|م|ي)(?:\s|$)/.test(w.replace(/(?:ثلاث|اربع|خمس|ست|سبع|ثماني|تسع)\s+(?:ميه|مايه)/g, '')) || /وحد|سن[هو]|نسخ|دفع|دقيق|ساع|قطع|طالبات/.test(normal(next).n.slice(0, 12)) ? 'f' : 'm',
      obl: /(?:عشرين|ثلاثين|اربعين|خمسين|ستين|سبعين|ثمانين|تسعين|الفين|ميتين|مايتين|اثنين)/.test(w), alif: /مائ/.test(old.replace(/[\u064B-\u065F]/g, '')), joined: !/(?:ثلاث|اربع|خمس|ست|سبع|ثماني?|تسع)\s+(?:ميه|مايه)/.test(w), noun: /^\s*[\u0621-\u064A]/.test(next), ...more,
    };
    return wordsAr(value, f);
  }
  let s = wordsEn(value, { and: /\band\b/i.test(old) || !/hundred\s+\w/i.test(old), hyphen: /-/.test(old) || !/(?:ty)\s+(?:one|two|three|four|five|six|seven|eight|nine)\b/i.test(old) });
  if (old === old.toUpperCase()) s = s.toUpperCase();
  else if (/^[A-Z]/.test(old)) s = /\s[A-Z]/.test(old) ? s.replace(/\b(?!and\b)[a-z]/g, (c) => c.toUpperCase()) : s[0].toUpperCase() + s.slice(1);
  return s;
}

export function dateLike(old, iso) {
  const [y, m, d] = iso.split('-');
  const n = normal(old).n;
  const ar = /[\u0660-\u0669]/.test(old);
  const fix = (s) => (ar ? toArabicDigits(s) : s);
  const num = /^(\d{1,4})([-/.])(\d{1,2})\2(\d{1,4})$/.exec(n);
  if (num) return fix(num[1].length === 4 ? [y, m, d].join(num[2]) : [d, m, y].join(num[2]));
  if (/[\u0621-\u064A]/.test(n)) return fix(`${Number(d)} ${['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][Number(m) - 1]} ${y}`);
  const en = sayDate(iso);
  const mon = en.split(' ')[1];
  return /^[A-Za-z]/.test(n) ? `${mon} ${Number(d)}, ${y}` : en;
}

// Edits that put `value` in the place of one found value. place: { at, s, e, core?, form, fig?, twin?, type }
// "AED 1.3 million", or 1,200 in a table in thousands: how many times the written figure is smaller than the value.
function unitOf(old, now) {
  if (typeof now !== 'number' || !now) return 1;
  const raw = findValues(old, { cell: true }).find((x) => typeof x.value === 'number')?.value;
  return [1000, 1e6, 1e9].find((k) => raw && Math.abs(raw * k - now) < k / 1000) ?? 1;
}

// Every edit is tried on the text first: the new text must read as the new value. If it does not, there is no edit, and a person gets a letter.
export function editsFor(doc, place, value, why) {
  const g = passageOf(doc, place.at);
  const period = typeof value === 'object' && value !== null;
  let out = place.type === 'duration' ? periodEdits(doc, g, place, period ? value : { value, unit: place.unit, working: place.working }, why) : valueEdits(doc, g, place, value, why);
  if (out?.length && ['count', 'number'].includes(place.type) && typeof value === 'number') out = withNoun(g.text, place, out, value);
  if (out?.length && place.type === 'money' && typeof value === 'number') out = withCurrency(g.text, place, out, value);
  return out?.length && proves(g.text, out, place, value) ? out : [];
}
// "104 دراهم" -> "140 درهماً": the word for the currency changes its form with the number, when it had the right form before.
const AR_MONEY = [['درهم', 'درهماً', 'دراهم'], ['ريال', 'ريالاً', 'ريالات'], ['دولار', 'دولاراً', 'دولارات'], ['دينار', 'ديناراً', 'دنانير']];
const AR_LAND = [['إماراتي', 'إماراتياً', 'إماراتية'], ['سعودي', 'سعودياً', 'سعودية'], ['أمريكي', 'أمريكياً', 'أمريكية'], ['كويتي', 'كويتياً', 'كويتية']];
function withCurrency(text, place, edits, value) {
  const old = place.form === 'both' ? place.fig?.value : place.value;
  if (!Number.isInteger(value) || !Number.isInteger(old) || value < 3 || old < 3 || group(old) === group(value)) return edits;
  const fig = edits.find((e) => /\d/.test(normal(e.new).n) && !/\p{L}/u.test(e.new));
  if (!fig) return edits;
  const more = [];
  const bare = (w) => normal(w).n.replace(/\u064B/g, '');
  const change = (list, at) => {
    const m = /^([\s)\u00A0]*)([\p{L}\u064B-\u0652]+)/u.exec(text.slice(at));
    const forms = m && list.find((f) => bare(nounFor(old, f)) === bare(m[2]));
    if (!forms) return null;
    const s = at + m[1].length;
    const tanwin = /ًا?$|اً$/.test(m[2]) || /(?:درهم|شهر|يوم|ريال|دولار)(?:اً|ًا)/.test(text);
    const neu = tanwin ? nounFor(value, forms) : nounFor(value, forms).replace(/\u064B/g, '');
    if (bare(neu) !== bare(m[2])) more.push({ file: fig.file, at: fig.at, s, e: s + m[2].length, old: m[2], new: neu, shown: [m[2], neu], why: fig.why });
    return s + m[2].length;
  };
  const end = change(AR_MONEY, fig.e);
  if (end !== null) change(AR_LAND, end);
  return [...edits, ...more];
}

function proves(text, edits, place, value) {
  let t = text;
  for (const e of [...edits].sort((a, b) => b.s - a.s)) t = t.slice(0, e.s) + e.new + t.slice(e.e);
  const s = Math.min(...edits.map((e) => e.s));
  const e = Math.max(...edits.map((x) => x.e)) + t.length - text.length;
  const want = typeof value === 'object' ? value.value : value;
  const is = (v) => {
    if (typeof want === 'string') return v.iso === want || (v.alts ?? []).includes(want);
    if (typeof value === 'object' && (v.unit !== value.unit || !!v.working !== !!value.working)) return false;
    if (v.odd || v.twin?.odd || (place.form === 'both' && !v.twin) || (v.twin && Math.abs(v.twin.value - want) > 0.005)) return false;
    return [v.value, ...(v.alts ?? [])].some((x) => typeof x === 'number' && [1, 1000, 1e6, 1e9].some((k) => Math.abs(x * k - want) < 0.005 * k));
  };
  return [false, true].some((cell) => findValues(t, { cell }).some((v) => v.s < e && v.e > s && is(v)));
}

// ---------- Periods and counted nouns ----------

// one, 11-99, 3-10, two (nominative), two (after a preposition)
const AR_UNIT = {
  day: ['يوم', 'يوماً', 'أيام', 'يومان', 'يومين'], week: ['أسبوع', 'أسبوعاً', 'أسابيع', 'أسبوعان', 'أسبوعين'], month: ['شهر', 'شهراً', 'أشهر', 'شهران', 'شهرين'],
  year: ['سنة', 'سنة', 'سنوات', 'سنتان', 'سنتين'], aam: ['عام', 'عاماً', 'أعوام', 'عامان', 'عامين'],
  hour: ['ساعة', 'ساعة', 'ساعات', 'ساعتان', 'ساعتين'],
};
const AR_PEOPLE = [
  ['طالب', 'طالباً', 'طلاب', 'طالبان', 'طالبين'], ['موظف', 'موظفاً', 'موظفين', 'موظفان', 'موظفين'], ['شخص', 'شخصاً', 'أشخاص', 'شخصان', 'شخصين'], ['مشارك', 'مشاركاً', 'مشاركين', 'مشاركان', 'مشاركين'],
  ['عامل', 'عاملاً', 'عمال', 'عاملان', 'عاملين'], ['متدرب', 'متدرباً', 'متدربين', 'متدربان', 'متدربين'], ['مهندس', 'مهندساً', 'مهندسين', 'مهندسان', 'مهندسين'], ['معلم', 'معلماً', 'معلمين', 'معلمان', 'معلمين'],
  ['سائق', 'سائقاً', 'سائقين', 'سائقان', 'سائقين'], ['ضيف', 'ضيفاً', 'ضيوف', 'ضيفان', 'ضيفين'], ['طبيب', 'طبيباً', 'أطباء', 'طبيبان', 'طبيبين'], ['فني', 'فنياً', 'فنيين', 'فنيان', 'فنيين'], ['ممرض', 'ممرضاً', 'ممرضين', 'ممرضان', 'ممرضين'],
];
const group = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : n % 100 >= 11 ? 'many' : 'hundred');
const nounFor = (n, f) => ({ few: f[2], many: f[1], hundred: f[0] })[group(n)];
const isArabic = (t) => /[\u0621-\u064A]/.test(t);
const PREP = /(?:^|\s)[وف]?(?:خلال|بعد|قبل|لمده|بمده|مده|في|من|الي|عن|علي|كل|حتي|بعد مرور|اقصاه\S?)\s*[(]?$/;

// "24 months" in the place of "ثلاث سنوات": the number, the noun and its form change together.
function periodEdits(doc, g, place, to, why) {
  const [ws, we] = Array.isArray(place.whole) ? place.whole : [place.s, place.e];
  const whole = g.text.slice(ws, we);
  if (!Number.isInteger(to.value) || to.value < 1) return null;
  const spans = place.form === 'both' ? [place.fig, place.twin].map((x) => x.core ?? [x.s, x.e]).sort((a, b) => a[0] - b[0]) : place.dual || place.single ? [] : [place.core ?? [place.s, place.e]];
  const isNum = spans.length && spans.every(([a, b]) => a >= ws && b <= we && b > a);
  const last = isNum ? spans[spans.length - 1][1] : ws;
  const noun = g.text.slice(last, we);
  const form = (i) => (place.form === 'both' ? (spans[i][0] === (place.fig.core ?? [place.fig.s])[0] ? 'figures' : 'words') : place.form);
  const ar = isArabic(whole) || (!/[a-z]/i.test(whole) && place.lang === 'ar');
  let neu;
  if (ar) {
    const names = to.unit === 'year' && /عام|اعوام/.test(normal(whole).n) ? AR_UNIT.aam : AR_UNIT[to.unit];
    if (!names) return null;
    const numbers = normal(isNum ? g.text.slice(spans[0][0], last) : whole).n;
    const obl = /ين(?:\s|$|\))/.test(numbers) || (!/(?:ون|ان)(?:\s|$|\))/.test(numbers) && PREP.test(low(g.text.slice(Math.max(0, ws - 24), ws))));
    const work = to.working ? ' عمل' : '';
    const more = { gender: (to.unit === 'year' && names !== AR_UNIT.aam) || to.unit === 'hour' ? 'f' : 'm', obl, noun: true };
    if (to.value <= 2) {
      if (place.form === 'both') return null;
      const dual = names[obl ? 4 : 3];
      neu = to.value === 1 ? `${names[0]}${to.working ? ' عمل' : ''} ${more.gender === 'f' ? 'واحدة' : 'واحد'}` : work ? `${dual.replace(/ن$/, '')}${work}` : dual;
    } else {
      const name = (work ? { few: names[2], many: names[0], hundred: names[0] }[group(to.value)] : nounFor(to.value, names)) + work;
      if (!isNum) neu = `${wordsAr(to.value, more)} ${name}`;
      else {
        const nums = spans.map(([a, b], i) => (form(i) === 'words' ? wordsLike(g.text.slice(a, b), to.value, ` ${name}`, more) : figureLike(g.text.slice(a, b), to.value)));
        const lead = /^[\s)\u00A0-]*/.exec(noun)[0] || ' ';
        neu = join(g.text, spans, nums, ws, last) + (noun.trim() ? lead + name : '');
        if (!noun.trim() && to.unit !== place.unit) return null; // the noun stands somewhere else
      }
    }
  } else {
    const adj = to.working ? (/business/i.test(whole) ? 'business ' : 'working ') : /calendar/i.test(whole) ? 'calendar ' : '';
    const hyphen = /^\s*\)?-/.test(noun);
    const name = `${adj}${to.unit}${to.value === 1 || hyphen ? '' : 's'}`;
    if (!isNum) neu = `${wordsEn(to.value, { hyphen: true })} ${name}`;
    else {
      if (!noun.trim() && (to.unit !== place.unit || to.working !== !!place.working)) return null;
      const nums = spans.map(([a, b], i) => (form(i) === 'words' ? wordsLike(g.text.slice(a, b), to.value) : figureLike(g.text.slice(a, b), to.value)));
      const lead = /^[\s)\u00A0-]*/.exec(noun)[0] || ' ';
      const upper = noun.trim() && noun === noun.toUpperCase() ? name.toUpperCase() : name;
      neu = join(g.text, spans, nums, ws, last) + (noun.trim() ? lead + upper : '');
    }
  }
  if (!neu || neu === whole) return null;
  // When only the number changes, only the number is replaced.
  if (isNum && neu.endsWith(noun) && spans.length === 1) {
    const [a, b] = spans[0];
    const old = g.text.slice(a, b);
    const now = neu.slice(a - ws, neu.length - (we - b));
    return [{ file: doc.file, at: place.at, s: a, e: b, old, new: now, shown: [old, now], why }];
  }
  return [{ file: doc.file, at: place.at, s: ws, e: we, old: whole, new: neu, shown: [whole, neu], why }];
}
function join(text, spans, nums, from, to) {
  let out = '';
  let pos = from;
  spans.forEach(([a, b], i) => { out += text.slice(pos, a) + nums[i]; pos = b; });
  return out + text.slice(pos, to);
}

// "9 طلاب" -> "11 طالباً", "9 students" -> "1 student": without a known noun there is no edit.
function withNoun(text, place, edits, value) {
  const end = place.form === 'both' ? Math.max(place.fig.e, place.twin.e) : (place.core ?? [place.s, place.e])[1];
  const old = place.form === 'both' ? place.fig.value : place.value;
  const m = /^([\s)\u00A0]*)([\p{L}\u064B-\u0652]+)/u.exec(text.slice(end));
  if (!m) return edits;
  if (!isArabic(m[2])) return (value === 1) !== (old === 1) && /s$/i.test(m[2]) ? null : edits;
  if (group(old) === group(value) || typeof old !== 'number') return edits;
  const forms = AR_PEOPLE.find((f) => f.some((x) => normal(x).n === normal(m[2]).n));
  const neu = forms && value > 2 ? nounFor(value, forms) : null;
  if (!neu) return null;
  const s = end + m[1].length;
  return neu === m[2] ? edits : [...edits, { file: edits[0].file, at: edits[0].at, s, e: s + m[2].length, old: m[2], new: neu, shown: [m[2], neu], why: edits[0].why }];
}

function valueEdits(doc, g, place, value, why) {
  const out = [];
  const add = (span, form, now) => {
    if (!span) return;
    const old = g.text.slice(span[0], span[1]);
    const unit = form === 'words' ? 1 : unitOf(old, now);
    if (unit > 1 && Math.abs((value / unit) * 1000 - Math.round((value / unit) * 1000)) > 1e-6) return; // it cannot be written in this unit
    const neu = typeof value === 'string' ? dateLike(old, value) : form === 'words' ? wordsLike(old, value, g.text.slice(span[1], span[1] + 20)) : figureLike(old, value / unit);
    if (neu === null || neu === old) return;
    const pct = /^\s?[%\u066A]/.test(g.text.slice(span[1])) ? '%' : '';
    out.push({ file: doc.file, at: place.at, s: span[0], e: span[1], old, new: neu, shown: [old + pct, neu + pct], why });
  };
  if (place.fraction) {
    // "half of the price" -> "30% of the price"
    const [s, e] = place.core ?? [place.s, place.e];
    const old = g.text.slice(s, e);
    const ar = isArabic(old);
    const after = low(g.text.slice(e, e + 8));
    const neu = `${sayPct(value)}${ar ? (/^\s*من(?:\s|$)/.test(after) ? '' : ' من') : /^\s*of\b/.test(after) ? '' : ' of'}`;
    out.push({ file: doc.file, at: place.at, s, e, old, new: neu, shown: [old, neu], why });
  } else if (place.form === 'both' && place.fig && place.twin) {
    if (Math.abs(place.fig.value - value) > 0.005) add(place.fig.core ?? [place.fig.s, place.fig.e], 'figures', place.fig.value);
    if (place.twin.odd || Math.abs(place.twin.value - value) > 0.005) add(place.twin.core ?? [place.twin.s, place.twin.e], 'words');
  } else add(place.core ?? [place.s, place.e], place.form, place.value);
  return out;
}

// ---------- Options ----------

const canEdit = (doc) => doc?.kind === 'docx';
const OUTSIDE = new Set(['invoice', 'quote', 'delivery_note']);
const SELF = { id: 'self', label: 'I will settle it myself', effect: { type: 'self' } };
const fileOf = (docs, name) => docs.find((d) => d.file === name);

const accept = (label, rule = null) => ({ id: 'accept', label, effect: { type: 'accept' }, rule });
const letterTo = (doc) => (doc && OUTSIDE.has(doc.type) ? 'supplier' : 'author');
const letter = (doc, text) => ({ type: 'letter', to: letterTo(doc), file: doc?.file ?? null, text });
const place = (d) => (d.fig ? { form: 'both', at: d.at, fig: d.fig, twin: d.twin } : { form: 'words', at: d.at, s: d.twin.s, e: d.twin.e, core: d.twin.core });

function correct(doc, edits, fallback) {
  return canEdit(doc) && !OUTSIDE.has(doc.type) && edits.length ? { type: 'edit', file: doc.file, edits } : letter(doc, fallback);
}

// All places in a document where a total with this value stands
function totalEdits(doc, was, right, why) {
  const seen = new Set();
  return doc.facts.filter((f) => f.type === 'money' && !f.inGrid && ['contract_total', 'total', 'subtotal', 'grand', 'new_total'].includes(f.role) && (Math.abs(f.value - was) < 0.005 || (f.twin && Math.abs(f.twin.value - was) < 0.005)))
    .flatMap((f) => { const k = `${f.at}:${f.s}`; if (seen.has(k)) return []; seen.add(k); return editsFor(doc, f, right, why); });
}

// Where else a calculated value stands: in words, in the other language, in another paper.
function standsAlso(doc, d, fact, value, docs) {
  const eq = (x) => typeof x === 'number' && typeof value === 'number' && Math.abs(x - value) < 0.005;
  const out = [];
  if (fact?.twin && eq(fact.twin.value)) out.push('in words');
  const more = doc.facts.find((f) => f !== fact && f.type === 'money' && !f.inGrid && !(f.at === d.at && d.s !== undefined && f.s < d.e && f.e > d.s) && eq(f.value));
  if (more) out.push(fact && more.lang !== fact.lang && doc.bilingual ? 'in the other language' : `in another place of the ${titleOf(doc)}`);
  for (const o of docs) if (o !== doc && o.type !== 'policy' && totalsOf(o).some((t) => eq(t.value))) out.push(`in the ${titleOf(o)}`);
  return out;
}

// finding -> { text, options: [{ id, label, effect, rule? }], suggest?, why } or null when nothing is to be decided
export function questionFor(finding, docs, support = null) {
  const d = finding.data ?? {};
  const [e1, e2] = finding.evidence;
  const S = support?.lead ?? null;
  const also = (side, own = null) => { const l = [...new Set((support?.[side] ?? []).map((e) => e.doc))].filter((n) => n !== own); return l.length ? `, as in the ${l.slice(0, 2).join(' and the ')}` : ''; };
  const ask = (doc, label, text) => ({ id: 'letter', label, effect: letter(doc, text) });
  const supportRule = (side) => (S === side ? { kind: 'source', text: 'When two amounts in one contract differ, the one that also stands in the other documents is right.', data: { topic: 'amount', prefer: 'support' } } : null);

  // A letter or minutes say another date, period or percent than the contract.
  if (d.said && d.places) {
    const A = fileOf(docs, d.a);
    const B = fileOf(docs, d.b);
    const value = d.now.type === 'duration' ? { value: d.now.value, unit: d.now.unit, working: !!d.now.working } : d.now.iso ?? d.now.value;
    const edits = d.places.flatMap((p) => editsFor(A, p.type === 'count' ? { ...p, type: 'number' } : p, value, `"${B.file}" says ${saySaid(d.now)}.`));
    const all = new Set(edits.map((e) => `${e.at}:${e.s}`)).size >= d.places.length;
    return { text: `Which ${d.what} is right: ${saySaid(d.places[0])} or ${saySaid(d.now)}?`, options: [
      { id: 'b', label: `${saySaid(d.now)}, as in "${B.file}"`, effect: correct(A, all ? edits : [], `The ${d.what} in the ${titleOf(A)} is ${saySaid(d.places[0])}. We agreed on ${saySaid(d.now)}. Please correct it.`) },
      accept(`${saySaid(d.places[0])}, the ${titleOf(A)}. It was agreed later`), SELF], suggest: null };
  }

  switch (d.ambiguous && finding.status !== 'could not check' ? 'date-order' : finding.kind) {
    case 'words': {
      const doc = fileOf(docs, d.doc);
      if (d.a === undefined) break;
      const say = (x) => (d.type === 'money' ? sayMoney(x, d.currency) : sayNumber(x));
      // Words that cannot be read are not offered as an answer.
      if (d.b === null) {
        const good = d.a !== null;
        const edits = good && d.twin ? editsFor(doc, d.fig ? place(d) : { form: 'words', at: d.at, s: d.twin.s, e: d.twin.e, core: d.twin.core }, d.a, `The words must say ${say(d.a)}.`) : [];
        return { text: good ? `The figures say ${say(d.a)}. The words "${short(d.odd, 80)}" cannot be read as an amount. What should happen?` : `${finding.title}. What should happen?`, options: [
          ...(good ? [{ id: 'a', label: `${say(d.a)} is right${also('a')}. Write the words again`, effect: correct(doc, edits, `The amount in words, "${d.odd}", has a mistake. Please write ${say(d.a)} in words again.`) }] : []),
          ask(doc, 'Ask the author which amount is right', `The amount in words, "${d.odd}", cannot be read.${good ? ` The figures say ${say(d.a)}.` : ''} Please confirm the amount and write it again in figures and in words.`), SELF], suggest: good && d.type === 'money' && S !== 'b' && /spelling/.test(finding.title) ? 'a' : null };
      }
      const fix = (v) => correct(doc, d.fig || d.twin ? editsFor(doc, d.fig ? place(d) : { form: 'words', at: d.at, s: d.twin.s, e: d.twin.e, core: d.twin.core }, v, `The right value is ${say(v)}.`) : [], `Please correct the amount to ${say(v)} in figures and in words.`);
      return { text: `Which value is right: ${say(d.a)} (figures) or ${say(d.b)} (words)?`, options: [{ id: 'a', label: `${say(d.a)}, the figures${also('a')}`, effect: fix(d.a), rule: supportRule('a') }, { id: 'b', label: `${say(d.b)}, the words${also('b')}`, effect: fix(d.b), rule: supportRule('b') }, SELF], suggest: S };
    }
    case 'language-amount':
    case 'language-value': {
      if (!d.sideA || !d.sideB || d.a === undefined) break;
      const doc = fileOf(docs, d.sideA.file);
      const docB = fileOf(docs, d.sideB.file);
      const period = d.cls === 'duration' && d.sideA.unit && d.sideB.unit;
      const term = (x) => ({ value: x.value, unit: x.unit, working: !!x.working });
      const say = (x) => (period ? `${sayNumber(x.value)} ${x.working ? 'working ' : ''}${x.unit}${x.value === 1 ? '' : 's'}` : d.cls === 'money' ? sayMoney(x, d.currency) : d.cls === 'percent' ? sayPct(x) : d.cls === 'date' ? sayDate(x) : sayNumber(x));
      if (d.a === null || d.b === null || d.cls === 'code') break;
      const [va, vb] = period ? [term(d.sideA), term(d.sideB)] : [d.a, d.b];
      if (say(va) === say(vb)) break;
      const why = (v) => `Both languages must say ${say(v)}.`;
      return {
        text: `The English text says ${say(va)} and the Arabic text says ${say(vb)}. Which one is right?`,
        options: [
          { id: 'a', label: `${say(va)}, the English text${also('a')}`, effect: correct(docB, editsFor(docB, d.sideB, va, why(va)), `Please correct the Arabic text to ${say(va)}.`), rule: supportRule('a') },
          { id: 'b', label: `${say(vb)}, the Arabic text${also('b')}`, effect: correct(doc, editsFor(doc, d.sideA, vb, why(vb)), `Please correct the English text to ${say(vb)}.`), rule: supportRule('b') }, SELF],
        suggest: S,
      };
    }
    case 'own-total': {
      const doc = fileOf(docs, d.doc);
      const say = (x) => sayMoney(x, d.currency);
      return { text: `The ${titleOf(doc)} gives two totals. Which one is right?`, options: [
        { id: 'a', label: `${say(d.a)}${also('a')}`, effect: correct(doc, totalEdits(doc, d.b, d.a, `The right total is ${say(d.a)}.`), `Please correct the total to ${say(d.a)}.`), rule: supportRule('a') },
        { id: 'b', label: `${say(d.b)}${also('b')}`, effect: correct(doc, totalEdits(doc, d.a, d.b, `The right total is ${say(d.b)}.`), `Please correct the total to ${say(d.b)}.`), rule: supportRule('b') },
        accept('Both are right: they are two different amounts'), SELF], suggest: S };
    }
    case 'versions': {
      const [x, y] = [fileOf(docs, d.a), fileOf(docs, d.b)];
      if (!x || !y) break;
      const keep = (id, a, b) => ({ id, label: `"${a.file}"${id === 'a' ? also('a') : also('b')}. Put the other file aside`, effect: { type: 'version', keep: a.file, drop: b.file } });
      return { text: `Two files are the ${d.name}, and they do not say the same. Which one is the right one?`, options: [keep('a', x, y), keep('b', y, x), accept('Both are right: they are two different documents'), SELF], suggest: null };
    }
    case 'invoice-twice':
      return { text: `${finding.title}. What should happen?`, options: [ask(fileOf(docs, d.b), 'Write to the supplier', `Two invoices have the number ${d.code}: "${d.a}" and "${d.b}". Please confirm that this is one invoice and that only one must be paid.`), accept('It is one invoice in two files. Only one will be paid'), SELF], suggest: null };
    case 'total': {
      if (d.month) {
        const inv = fileOf(docs, d.b);
        return { text: `${finding.title}. What should happen?`, options: [ask(inv, 'Write to the supplier', `${finding.title}. Please explain the amount or send a corrected invoice.`), accept('The invoice is right'), SELF], suggest: null };
      }
      if (d.sum) {
        const inv = docs.find((x) => x.type === 'invoice');
        return { text: `${finding.title}. Is this right?`, options: [ask(inv, 'No, write to the supplier', `Your invoices together ask for ${sayMoney(d.vb, d.currency)}. The ${titleOf(fileOf(docs, d.a))} gives a price of ${sayMoney(d.va, d.currency)}. Please say which invoice is right.`), accept('Yes, all of them must be paid'), SELF], suggest: null };
      }
      const A = fileOf(docs, d.a);
      const B = fileOf(docs, d.b);
      if (!A || !B || d.va === undefined) break;
      const say = (x) => sayMoney(x, d.currency);
      if (d.relation === 'vat') return { text: `The two totals differ by exactly ${d.rate}% VAT. Is that right?`, options: [accept('Yes, one total is with VAT and the other is without'), { id: 'letter', label: 'No, ask the author to say it clearly', effect: letter(B, `Please say if ${say(d.vb)} is with VAT or without VAT.`) }, SELF], suggest: 'accept' };
      // One total is with VAT and the other is without: the value is carried over with the tax.
      const basis = (t) => (!t ? null : t.vat === 'incl' || t.kind === 'grand' ? 'incl' : t.vat === 'excl' || t.kind === 'subtotal' ? 'excl' : null);
      const [ba, bb] = [basis(d.factA), basis(d.factB)];
      const k = ba && bb && ba !== bb ? 1 + (d.rate ?? 5) / 100 : 1;
      const carry = (v, from) => (k === 1 ? v : round2(from === 'excl' ? v * k : v / k));
      const va = d.amended ?? d.va;
      const fixB = correct(OUTSIDE.has(B.type) ? null : B, OUTSIDE.has(B.type) ? [] : totalEdits(B, d.vb, carry(va, ba), `The ${titleOf(A)} says ${say(va)}.`), '');
      const askB = letter(B, `Please correct the total ${say(d.vb)}. The ${titleOf(A)} says ${say(va)}${d.amended ? ' with the amendment' : ''}.`);
      const fixA = correct(A, totalEdits(A, d.va, carry(d.vb, bb), `The ${titleOf(B)} says ${say(d.vb)}.`), `Please correct the total ${say(d.va)}. The ${titleOf(B)} says ${say(d.vb)}.`);
      if (B.type === 'invoice') return { text: `${finding.title}. Is the invoice right?`, options: [
        { id: 'a', label: `No, ${say(carry(va, ba))} is right${also('a')}. Write to the supplier`, effect: askB, rule: { kind: 'source', text: `The ${TYPES[A.type]} is the source for the total.`, data: { topic: 'total', prefer: A.type } } },
        accept(d.vb < va ? 'Yes, it is for a part of the price' : 'Yes, both amounts are right'), SELF], suggest: S === 'a' ? 'a' : null };
      const src = (doc) => ({ kind: 'source', text: `The ${TYPES[doc.type]} is the source for the total.`, data: { topic: 'total', prefer: doc.type } });
      return { text: `Which total is right: ${say(va)} in the ${titleOf(A)} or ${say(d.vb)} in the ${titleOf(B)}?`, options: [
        { id: 'a', label: `${say(va)}, the ${titleOf(A)}${also('a')}`, effect: fixB.type === 'edit' ? fixB : askB, rule: src(A) }, { id: 'b', label: `${say(d.vb)}, the ${titleOf(B)}${also('b')}`, effect: fixA, rule: src(B) }, accept('Both are right'), SELF], suggest: S };
    }
    case 'delivery': {
      const B = fileOf(docs, d.a);
      if (!(d.short > 0)) return { text: `${finding.title}. Is this right?`, options: [accept('Yes, this is right'), { id: 'letter', label: 'No, write to the supplier', effect: letter(fileOf(docs, d.b), `Please check the quantity of "${d.item}": ${sayNumber(d.got)} in the delivery note, ${sayNumber(d.billed)} in the ${titleOf(B)}.`) }, SELF], suggest: null };
      return { text: `${sayNumber(d.got)} were delivered and ${sayNumber(d.billed)} are in the ${titleOf(B)}. Which number is right?`, options: [
        { id: 'a', label: `${sayNumber(d.got)}, the delivery note. Write to the supplier`, effect: letter(B, `The ${titleOf(B)} has ${sayNumber(d.billed)} units of "${d.item}". The delivery note has ${sayNumber(d.got)}. Please send a corrected invoice for ${sayNumber(d.got)} units${d.money ? `, which is ${sayMoney(d.money, d.currency)} less without VAT` : ''}, or deliver the missing ${sayNumber(d.short)} units and send a delivery note.`), rule: null },
        { id: 'b', label: `${sayNumber(d.billed)}. The missing units came later`, effect: { type: 'accept' } }, SELF], suggest: 'a' };
    }
    case 'quantity':
    case 'price': {
      const A = fileOf(docs, d.a);
      const B = fileOf(docs, d.b);
      const a = d.qa ?? d.pa;
      const b = d.qb ?? d.pb;
      if (a === undefined || !A || !B) return { text: `${finding.title}. Is this right?`, options: [accept('Yes, this is right'), { id: 'letter', label: 'No, write to the author', effect: letter(B, `Please check: ${finding.title}.`) }, SELF], suggest: null };
      const what = finding.kind === 'price' ? 'unit price' : 'quantity';
      // No name of the goods is known: the title says it all.
      if (!d.item) return { text: `${finding.title}. Which one is right?`, options: [
        { id: 'a', label: `${sayNumber(a)}, the ${titleOf(A)}`, effect: letter(B, `Please check: ${finding.title}. The right number is ${sayNumber(a)}, as in the ${titleOf(A)}.`) },
        { id: 'b', label: `${sayNumber(b)}, the ${titleOf(B)}`, effect: letter(A, `Please check: ${finding.title}. The right number is ${sayNumber(b)}, as in the ${titleOf(B)}.`) }, accept('Both are right'), SELF], suggest: null };
      return { text: `"${short(d.item)}": which ${what} is right?`, options: [
        { id: 'a', label: `${sayNumber(a)}, the ${titleOf(A)}`, effect: letter(B, `Please correct the ${what} of "${d.item}" to ${sayNumber(a)}, as in the ${titleOf(A)}.`) },
        { id: 'b', label: `${sayNumber(b)}, the ${titleOf(B)}`, effect: letter(A, `Please correct the ${what} of "${d.item}" to ${sayNumber(b)}, as in the ${titleOf(B)}.`) }, accept('Both are right'), SELF], suggest: null };
    }
    case 'headcount': {
      if (!d.fact) break;
      const A = fileOf(docs, d.a);
      const B = fileOf(docs, d.b);
      const n = d.names;
      return { text: `The ${titleOf(A)} says ${sayNumber(d.count)} people, the list has ${sayNumber(n)} names. Which is right?`, options: [
        { id: 'a', label: `${sayNumber(n)}, the list${also('a')}`, effect: correct(A, editsFor(A, d.fact, n, `The list has ${sayNumber(n)} names.`), `Please correct the number of people to ${sayNumber(n)}.`) },
        { id: 'b', label: `${sayNumber(d.count)}, the ${titleOf(A)}${also('b', titleOf(A))}`, effect: letter(B, `The ${titleOf(A)} says ${sayNumber(d.count)} people, and the list "${d.b}" has ${sayNumber(n)} names. Please send the right list.`) },
        accept('Both are right. The list and the text do not count the same people'), SELF], suggest: S };
    }
    case 'name-spelling':
    case 'party': {
      const A = fileOf(docs, d.docA);
      const B = fileOf(docs, d.docB);
      if (!A || !B || !e1 || !e2) break;
      const swap = (doc, e, from, to) => correct(doc, [{ file: doc.file, at: e.at, s: e.s, e: e.e, old: e.mark, new: to, shown: [e.mark, to], why: `The name is written "${to}" in the other document.` }].filter((x) => x.old === from), `Please correct the name "${from}" to "${to}" in "${doc.file}".`);
      const person = finding.kind === 'name-spelling';
      return { text: person ? `Which spelling is right: "${d.a}" or "${d.b}"?` : `Which name is right: "${d.a}" or "${d.b}"?`, options: [
        { id: 'a', label: `"${d.a}", as in "${d.docA}"`, effect: swap(B, e2, d.b, d.a) }, { id: 'b', label: `"${d.b}", as in "${d.docB}"`, effect: swap(A, e1, d.a, d.b) },
        accept('Both spellings are fine: this is one name', { kind: 'same-name', text: `"${d.a}" and "${d.b}" are the same name.`, data: { a: d.a, b: d.b } }), SELF], suggest: null };
    }
    case 'policy': {
      const main = fileOf(docs, d.doc);
      if (!main || d.a === undefined || d.limit === undefined) {
        return { text: `${finding.title}. What should happen?`, options: [{ id: 'letter', label: 'Write to the author of the contract', effect: { type: 'letter', to: 'author', file: null, text: `${finding.title}.` } }, accept('I have it in another place'), SELF], suggest: null };
      }
      const plans = canEdit(main) ? policyPlans(main, d) : [];
      const opts = plans.map((p, i) => ({ id: i ? `edit-${i + 1}` : 'edit', label: `Change it to ${sayPct(d.limit)}${p.text ? `, and ${p.text},` : ''} in a corrected copy`, effect: { type: 'edit', file: main.file, edits: p.edits } }));
      opts.push({ id: 'letter', label: `Write to the supplier and ask for ${sayPct(d.limit)}`, effect: { type: 'letter', to: 'supplier', file: main.file, text: `The ${d.rule === 'prepayment' ? 'advance payment' : d.rule} in the ${titleOf(main)} is ${sayPct(d.a)}. Our purchase policy allows ${sayPct(d.limit)}. Please confirm that it can be changed to ${sayPct(d.limit)}.` } });
      opts.push(accept('An exception was approved', { kind: 'policy-exception', text: `${sayPct(d.a)} ${d.rule === 'prepayment' ? 'advance payment' : d.rule} is approved for ${d.supplier ?? `the ${titleOf(main)}`}.`, data: { rule: d.rule, value: d.a, supplier: d.supplier, ...(d.supplier ? {} : { where: d.where }) } }), SELF);
      return { text: `${finding.title}. What should happen?`, options: opts, suggest: null };
    }
    case 'clause-alone': {
      const doc = fileOf(docs, d.doc);
      return { text: d.model ? `The agent found no ${d.to} text for ${d.clause ? `clause ${d.clause}` : 'one clause'}. What should happen?` : `${d.clause ? `Clause ${d.clause}` : 'One clause'} is missing in the ${d.to} text. What should happen?`, options: [
        { id: 'letter', label: `Ask the author to add the ${d.to} text`, effect: letter(doc, `${d.clause ? `Clause ${d.clause}` : 'One clause'} stands in the ${d.from} text of "${d.doc}" and has no ${d.to} text: "${short(e1.mark || e1.quote, 260)}" Please add the ${d.to} text of this clause, or remove the clause from both languages.`) },
        accept(`Leave it. The ${d.to} text says this in another place`), SELF], suggest: 'letter' };
    }
    case 'arithmetic':
    case 'part': {
      const doc = fileOf(docs, d.doc);
      if (d.right === undefined || !doc) break;
      const g = passageOf(doc, d.at);
      const n = normal(g.text).n;
      const m = d.s !== undefined ? [d.s, d.e] : (() => { const r = /[\d][\d.,'\u00A0 ]*\d|\d/.exec(n); return r ? normal(g.text).span(r.index, r.index + r[0].length) : null; })();
      // "352,800 (three hundred fifty-two thousand eight hundred)" is one amount: the figures and the words change together, in both languages.
      const fact = m && d.s !== undefined ? doc.facts.find((f) => f.type === 'money' && f.at === d.at && f.s <= m[0] && f.e >= m[1]) : null;
      const total = fact && ['contract_total', 'total', 'subtotal', 'grand', 'new_total'].includes(fact.role) ? totalEdits(doc, d.was, d.right, 'Calculated again.') : [];
      const edits = !m ? [] : total.some((e) => e.at === d.at) ? total : editsFor(doc, fact ?? { at: d.at, s: m[0], e: m[1], form: 'figures', value: d.was }, d.right, 'Calculated again.');
      const [here, there] = [standsAlso(doc, d, fact, d.was, docs), standsAlso(doc, d, fact, d.right, docs)];
      if (here.length && !OUTSIDE.has(doc.type)) return { text: `${finding.title}. What should happen?`, options: [accept(`${sayNumber(d.was, 2)} is right. It also stands ${list(here.slice(0, 3))}`), { id: 'a', label: `Correct it to ${sayNumber(d.right, 2)}${there.length ? `, as ${list(there.slice(0, 2))}` : ''}`, effect: correct(doc, edits, `${finding.title}. Please correct it.`) }, SELF], suggest: null };
      return { text: `${finding.title}. What should happen?`, options: [
        { id: 'a', label: OUTSIDE.has(doc.type) ? 'Ask the author to correct it' : `Correct it to ${sayNumber(d.right, 2)}`, effect: OUTSIDE.has(doc.type) ? letter(doc, `${finding.title}. Please correct it.`) : correct(doc, edits, `${finding.title}. Please correct it.`) }, accept('It is right as it is'), SELF], suggest: 'a' };
    }
    case 'document':
      return { text: `${finding.title}. What should happen?`, options: [accept(finding.key === 'need:deal' ? 'Go on without it' : 'Go on without it. The result stays "not ready"'), SELF], suggest: null };
    case 'date-order':
      return { text: `${finding.title}. How are the dates written in these documents?`, options: [
        { id: 'dmy', label: 'Day first: 03/04 is 3 April', effect: { type: 'date-order', order: 'dmy' }, rule: { kind: 'date-order', text: 'Dates like 03/04/2027 are day/month/year.', data: { order: 'dmy' } } },
        { id: 'mdy', label: 'Month first: 03/04 is 4 March', effect: { type: 'date-order', order: 'mdy' }, rule: { kind: 'date-order', text: 'Dates like 03/04/2027 are month/day/year.', data: { order: 'mdy' } } }, SELF], suggest: null };
    case 'reference': {
      const doc = fileOf(docs, d.a);
      if (!doc || !e1 || d.code === undefined || d.want === undefined) break;
      const own = d.a === d.b;
      return { text: own ? `Which number is right: ${d.want} or ${d.code}?` : `Which number is right in the ${titleOf(doc)}?`, options: [
        { id: 'a', label: `${d.want}`, effect: own ? correct(doc, [{ file: doc.file, at: e2.at, s: e2.s, e: e2.e, old: e2.mark, new: d.want, shown: [e2.mark, d.want], why: 'The number of the document.' }], `The ${titleOf(doc)} has two numbers: ${d.want} and ${e2.mark}. Please correct it.`) : OUTSIDE.has(doc.type) ? letter(doc, `The ${titleOf(doc)} names the number ${d.code}. The right number is ${d.want}. Please correct it.`) : correct(doc, [{ file: doc.file, at: d.at, s: d.s, e: d.e, old: e1.mark, new: d.want, shown: [e1.mark, d.want], why: 'The number of the document in the folder.' }], `Please correct the number ${d.code} to ${d.want}.`) },
        accept(`${d.code} is right: it is another document`), SELF], suggest: 'a' };
    }
    case 'blank':
      return { text: `${finding.title}. What should happen?`, options: [{ id: 'letter', label: 'Ask the author to fill it in', effect: letter(fileOf(docs, d.doc), `A place in "${d.doc}" is not filled in: "${short(e1.quote, 160)}". Please fill it in.`) }, accept('It is empty on purpose'), SELF], suggest: null };
    case 'annex': {
      const doc = fileOf(docs, d.doc);
      return { text: `"${d.what}" is not in the folder. Did you read it yourself?`, options: [accept('Yes, I have it and I read it myself'), ...(doc ? [{ id: 'letter', label: 'Ask the other side for it', effect: letter(doc, `The ${titleOf(doc)} names "${d.what}". This paper did not come with it. Please send it.`) }] : []), SELF], suggest: null };
    }
    case 'file':
      return d.many ? { text: `${finding.title}. Did you check ${d.many === 1 ? 'it' : 'them'} yourself?`, options: [accept(`Yes, I read ${d.many === 1 ? 'it' : 'them'} myself`), SELF], suggest: null }
        : { text: `"${d.doc}" was not read. Did you check it yourself?`, options: [accept('Yes, I read it myself'), SELF], suggest: null };
    default:
  }
  return plainQuestion(finding, docs);
}
// The question for a finding that has no question of its own
export function plainQuestion(finding, docs) {
  const d = finding.data ?? {};
  const doc = fileOf(docs, d.doc ?? d.b ?? d.docB ?? finding.evidence?.[0]?.file);
  return { text: `${finding.title}. What should happen?`, options: [{ id: 'letter', label: doc && OUTSIDE.has(doc.type) ? 'Write to the supplier' : 'Write to the author', effect: letter(doc, `${finding.title}. Please check and correct it.`) }, accept('This is right as it is'), SELF], suggest: null };
}

// 40% -> 30% in the whole document: the percent in both languages, the amounts that follow from it, and the part that takes over the rest.
// With several later payments a person chooses which one grows. No plan is offered when the rest cannot be calculated.
// -> [{ text, edits }]
function policyPlans(doc, d) {
  if (!d.facts?.length) return [];
  const why = `The policy limit is ${sayPct(d.limit)}.`;
  const once = (l) => l.filter((e, i) => l.findIndex((x) => x.at === e.at && x.s === e.s) === i);
  const need = []; // every place must get its edit, or the copy would contradict itself
  const put = (place, value, text) => { const e = editsFor(doc, place, value, text); need.push(e.length > 0); return e; };
  const all = (l) => { const ok = need.every(Boolean); need.length = 0; return ok ? once(l) : []; };
  const plan = (text, edits) => (edits.length ? [{ text, edits }] : []);
  const percents = () => d.facts.flatMap((p) => put({ ...p, type: 'percent' }, d.limit, why));
  if (d.rule !== 'prepayment' || d.a <= d.limit) {
    if (doc.facts.some((f) => f.type === 'money' && f.role === 'part' && f.pct === d.a && f.partOf === d.rule)) return [];
    return plan('', all(percents()));
  }
  const near = (a, b) => Math.abs(a - b) < 0.51;
  // A table of payments has its own rows and totals: it is not changed by code.
  if (doc.sections.some((s) => s.lines.some((l) => l.share && Math.abs(l.share.value - d.a) < 0.01))) return [];
  const cut = round2(d.a - d.limit);
  const T = totalsOf(doc).filter((t) => t.kind !== 'grand');
  const money = doc.facts.filter((f) => f.type === 'money' && !f.limit && ['part', 'prepayment', 'stage'].includes(f.role));
  const totalFor = (v, pct) => T.find((t) => near((t.value * pct) / 100, v))?.value;
  const groups = shareGroups(doc).filter((b) => b.type === 'percent' && b.facts.some((f) => f.role === 'prepayment' && f.value === d.a));
  const later = groups.map((b) => b.facts.filter((f) => !(f.role === 'prepayment' && f.value === d.a)));
  const values = (l) => l.map((f) => f.value).join();
  if (later.some((l) => values(l) !== values(later[0]))) return [];
  const stages = later[0] ?? [];
  if (stages.length && Math.abs(d.a + stages.reduce((x, f) => x + f.value, 0) - 100) > 0.01) return [];
  // The amounts of the advance, in every clause: also "returns the advance of AED 10,000"
  const sums = [];
  for (const f of money.filter((x) => (x.role === 'prepayment' && !x.pct) || (x.role === 'part' && x.pct === d.a && x.partOf === 'prepayment'))) {
    const t = totalFor(f.value, d.a);
    if (!t) { if (f.role === 'part') return []; continue; }
    sums.push([f, round2((t * d.limit) / 100)]);
  }
  const first = () => [...percents(), ...sums.flatMap(([f, v]) => put(f, v, why))];
  if (!stages.length) return plan('', all(first()));
  const out = [];
  stages.forEach((st, i) => {
    const now = round2(st.value + cut);
    const says = `The rest of the price is now ${sayPct(now)}.`;
    const mine = stages.length === 1 ? doc.facts.filter((f) => f.type === 'percent' && f.role === 'stage' && f.value === st.value && !f.inGrid && !f.limit) : later.map((l) => l[i]);
    const edits = [...first(), ...mine.flatMap((f) => put(f, now, says))];
    for (const f of money) {
      const linked = f.pct === st.value && (f.pctAt ? mine.some((x) => x.at === f.at && x.s < f.pctAt[1] && x.e > f.pctAt[0]) : stages.length === 1);
      const t = totalFor(f.value, st.value);
      if (linked && !t) { need.push(false); continue; }
      if (linked || (f.role === 'stage' && !f.pct && t && stages.filter((x) => x.value === st.value).length === 1)) edits.push(...put(f, round2((t * now) / 100), `${sayPct(now)} of the price.`));
    }
    const g = passageOf(doc, st.at);
    const about = g.lang === 'ar' ? '' : /^\s*((?:on|after|upon|at|within|before|with)\b[^,.;:%]{2,40}?)(?=\s+and\b|[,.;:]|$)/i.exec(g.text.slice(st.e))?.[1] ?? '';
    out.push(...plan(stages.length > 1 ? `the ${sayPct(st.value)}${about ? ` ${about}` : ''} to ${sayPct(now)}` : '', all(edits)));
  });
  return out;
}

// Does a saved rule answer the question? -> { option, rule } or null
export function decidedByRule(finding, question, rules, support) {
  for (const r of rules) {
    if (r.kind === 'source' && r.data.topic === 'amount' && ['words', 'language-amount', 'own-total'].includes(finding.kind) && support?.lead) { const o = question.options.find((x) => x.id === support.lead); if (o) return { option: o.id, rule: r }; }
    if (r.kind === 'source' && r.data.topic === 'total' && finding.kind === 'total' && finding.data.factA) {
      if (finding.data.typeA === r.data.prefer && finding.data.typeB !== r.data.prefer) return { option: 'a', rule: r };
      if (finding.data.typeB === r.data.prefer && finding.data.typeA !== r.data.prefer) return { option: 'b', rule: r };
    }
    if (r.kind === 'date-order' && finding.kind === 'date-order') return { option: r.data.order, rule: r };
  }
  return null;
}

export { evidence, low };
