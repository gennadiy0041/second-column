// Dates in English and Arabic text. A date like 03/04/2027 has two readings: it is returned with both and iso = null.

import { normal } from './normal.js';

const EN_M = ['jan(?:uary)?', 'feb(?:ruary)?', 'mar(?:ch)?', 'apr(?:il)?', 'may', 'june?', 'july?', 'aug(?:ust)?', 'sept?(?:ember)?', 'oct(?:ober)?', 'nov(?:ember)?', 'dec(?:ember)?'];
// Gulf and Egypt, then Levant and Iraq, then North Africa. In the normal form of normal.js.
const AR_M = [
  ['يناير', 'كانون الثاني', 'جانفي'], ['فبراير', 'شباط', 'فيفري'], ['مارس', 'اذار'], ['ابريل', 'نيسان', 'افريل'], ['مايو', 'ايار', 'ماي'], ['يونيو', 'يونيه', 'حزيران', 'جوان'],
  ['يوليو', 'يوليه', 'تموز', 'جويليه'], ['اغسطس', 'اب', 'اوت'], ['سبتمبر', 'ايلول'], ['اكتوبر', 'تشرين الاول'], ['نوفمبر', 'تشرين الثاني'], ['ديسمبر', 'كانون الاول'],
];
// The names of each month in one list: "march", "مارس", "آذار". "آب" is also a father: it is a month only before a year or after the word month.
export const MONTH_LISTS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].map((m, i) => [m, ...AR_M[i]]);
export const monthPattern = (w) => (w === 'اب' ? '(?:(?<=شهر )اب|اب(?=\\s+20\\d\\d))' : w.replace(' ', '\\s+'));
const MONTH = {};
AR_M.forEach((l, i) => l.forEach((w) => { MONTH[w] = i + 1; }));
const AR_ANY = AR_M.flat().sort((a, b) => b.length - a.length).join('|');
const EN_ANY = EN_M.join('|');
const monthEn = (s) => EN_M.findIndex((r) => new RegExp(`^(?:${r})$`, 'i').test(s)) + 1;
const monthAr = (s) => MONTH[s.replace(/\s+/g, ' ')] || 0;

const HIJRI = 'محرم|صفر|ربيع الاول|ربيع الاخر|ربيع الثاني|جمادي الاولي|جمادي الاخره|جمادي الثانيه|رجب|شعبان|رمضان|شوال|ذو القعده|ذي القعده|ذو الحجه|ذي الحجه';

const ORD_EN = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];
const ORD_AR = ['الاول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر', 'السادس عشر', 'السابع عشر', 'الثامن عشر', 'التاسع عشر', 'العشرين', 'الحادي والعشرين', 'الثاني والعشرين', 'الثالث والعشرين', 'الرابع والعشرين', 'الخامس والعشرين', 'السادس والعشرين', 'السابع والعشرين', 'الثامن والعشرين', 'التاسع والعشرين', 'الثلاثين', 'الحادي والثلاثين'];
const ordEn = (s) => {
  const w = s.toLowerCase();
  const i = ORD_EN.indexOf(w);
  if (i >= 0) return i + 1;
  if (w === 'thirtieth') return 30;
  const m = /^(twenty|thirty)[- ](\w+)$/.exec(w);
  return m ? (m[1] === 'twenty' ? 20 : 30) + ORD_EN.indexOf(m[2]) + 1 : 0;
};

const pad = (n) => String(n).padStart(2, '0');
export const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export function iso(y, m, d) {
  return y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m) ? `${y}-${pad(m)}-${pad(d)}` : null;
}
const year = (s) => (s.length === 2 ? 2000 + Number(s) : Number(s));

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const sayDate = (x) => (x ? `${Number(x.slice(8))} ${MON[Number(x.slice(5, 7)) - 1]} ${x.slice(0, 4)}` : '');
export const sayDateAr = (x) => (x ? `${Number(x.slice(8))} ${['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][Number(x.slice(5, 7)) - 1]} ${x.slice(0, 4)}` : '');

export const addDays = (x, n) => new Date(Date.parse(x + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const dayDiff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
export function addMonths(x, n) {
  const [y, m, d] = x.split('-').map(Number);
  const t = m - 1 + n;
  const Y = y + Math.floor(t / 12);
  const M = ((t % 12) + 12) % 12 + 1;
  return iso(Y, M, Math.min(d, daysIn(Y, M)));
}

// "20 فبراير و21 فبراير": the letter for "and" is glued to the number.
const B = '(?:(?<![\\p{L}\\p{N}])|(?<=(?<![\\p{L}\\p{N}])[وفبل](?=\\d)))';
const E = '(?![\\p{L}\\p{N}])';
const AR_MONTH = `(?:ا?شهر\\s+)?(${AR_ANY})(?:\\s*[/(-]\\s*(?:${AR_ANY})\\s*\\)?)?`;
const RULES = [
  // 2027-04-03, 2027/04/03
  [new RegExp(`${B}(\\d{4})([-/.])(\\d{1,2})\\2(\\d{1,2})(?:\\s?م)?${E}`, 'gu'), (m) => ({ y: +m[1], m: +m[3], d: +m[4] })],
  // 03/04/2027, 3.4.27
  [new RegExp(`(?:(?<![\\p{L}\\p{N}/.,-])|(?<=(?<![\\p{L}\\p{N}])[وفبل]))(\\d{1,2})\\s?([-/.])\\s?(\\d{1,2})\\s?\\2\\s?(\\d{4}|\\d{2})(?:\\s?م)?(?![\\p{L}\\p{N}]|[/-]\\d|[.,]\\d)`, 'gu'), (m) => ({ num: true, a: +m[1], b: +m[3], y: year(m[4]), short: m[4].length === 2, sep: m[2] })],
  // 3 April 2027, 3rd day of April, 2027, 3-Apr-2027
  [new RegExp(`${B}(\\d{1,2})(?:\\s?(?:st|nd|rd|th))?(?:\\s+day)?(?:\\s+of)?[\\s-]{1,2}(${EN_ANY})\\.?,?[\\s-]{1,2}(\\d{4}|\\d{2}(?=\\s*(?:$|[).,;])))${E}`, 'giu'), (m) => ({ y: year(m[3]), m: monthEn(m[2]), d: +m[1] })],
  // April 3, 2027
  [new RegExp(`${B}(${EN_ANY})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})${E}`, 'giu'), (m) => ({ y: +m[3], m: monthEn(m[1]), d: +m[2] })],
  // the third day of April 2027
  [new RegExp(`${B}((?:twenty|thirty)[- ])?(${ORD_EN.join('|')}|thirtieth)\\s+(?:day\\s+)?(?:of\\s+)?(${EN_ANY}),?\\s+(\\d{4})${E}`, 'giu'), (m) => ({ y: +m[4], m: monthEn(m[3]), d: ordEn((m[1] || '') + m[2]) })],
  // ٣ أبريل ٢٠٢٧, 3 نيسان/أبريل 2027
  [new RegExp(`${B}(\\d{1,2})\\s*(?:من\\s+)?[-/]?\\s*${AR_MONTH}\\s*(?:من\\s+)?(?:سنه|عام|لسنه|لعام)?\\s*[-/،,]?\\s*(\\d{4})(?:\\s?م)?${E}`, 'gu'), (m) => ({ y: +m[3], m: monthAr(m[2]), d: +m[1] })],
  // الثالث من أبريل 2027
  [new RegExp(`${B}(${[...ORD_AR].sort((a, b) => b.length - a.length).join('|')})\\s+(?:من\\s+)?${AR_MONTH}\\s*(?:سنه|عام|لسنه|لعام|من)?\\s*(\\d{4})(?:\\s?م)?${E}`, 'gu'), (m) => ({ y: +m[3], m: monthAr(m[2]), d: ORD_AR.indexOf(m[1]) + 1 })],
];
const HIJRI_RULE = new RegExp(`${B}\\d{1,2}\\s*(?:من\\s+)?(?:${HIJRI})\\s*(?:من\\s+)?(?:سنه|عام)?\\s*\\d{4}\\s*(?:ه${E}|هـ)?|${B}\\d{1,4}[-/]\\d{1,2}[-/]\\d{1,4}\\s*ه(?:ـ)?${E}`, 'gu');
// Day and month without a year.
const PART_EN = new RegExp(`${B}(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)${E}(?!\\s*,?\\s*\\d{4})`, 'giu');
const PART_AR = new RegExp(`${B}(\\d{1,2})\\s+(${AR_ANY.split('|').filter((w) => w !== 'اب' && w !== 'ماي').join('|')})${E}(?!\\s*،?\\s*\\d{4})`, 'gu');

export function findDates(text, N = normal(text)) {
  const src = N.n;
  const out = [];
  const free = (s, e) => !out.some((x) => s < x.ne && e > x.ns);
  const add = (m, x) => {
    const ns = m.index;
    const ne = ns + m[0].length;
    if (!free(ns, ne)) return;
    const [s, e] = N.span(ns, ne);
    out.push({ type: 'date', s, e, ns, ne, iso: null, ...x });
  };
  for (const m of src.matchAll(HIJRI_RULE)) add(m, { hijri: true });
  for (const [re, get] of RULES) {
    for (const m of src.matchAll(re)) {
      const g = get(m);
      if (g.num) {
        if (g.short && g.sep === '.') continue; // 3.4.27 is more often a clause number
        const dmy = iso(g.y, g.b, g.a);
        const mdy = iso(g.y, g.a, g.b);
        if (!dmy && !mdy) { if (g.a <= 31 && g.b <= 31 && g.y >= 1990 && g.y < 2100 && !g.short) add(m, { invalid: true }); continue; }
        if (g.y < 1950 || g.y > 2150) continue;
        if (dmy && mdy && dmy !== mdy) add(m, { ambiguous: true, alts: [dmy, mdy] });
        else add(m, { iso: dmy || mdy, order: dmy && mdy ? null : dmy ? 'dmy' : 'mdy' });
      } else {
        const x = iso(g.y, g.m, g.d);
        if (x) add(m, { iso: x });
        else if (g.d >= 1 && g.d <= 31 && g.m) add(m, { invalid: true });
      }
    }
  }
  for (const [re, f] of [[PART_EN, monthEn], [PART_AR, monthAr]]) for (const m of src.matchAll(re)) if (+m[1] >= 1 && +m[1] <= 31) add(m, { partial: true, d: +m[1], m: f(m[2]) });
  return out.sort((a, b) => a.ns - b.ns);
}

// Applies a known order of day and month to an ambiguous date. The order comes from a person or a saved rule.
export function resolve(date, order) {
  if (!date.ambiguous || !order) return date;
  return { ...date, iso: date.alts[order === 'mdy' ? 1 : 0], byOrder: order };
}

// How a document writes its dates, shown by a date with one reading only: 25/03/2027 means that the day stands first.
export function orderShown(dates) {
  const seen = new Set(dates.map((d) => d.order).filter(Boolean));
  return seen.size === 1 ? [...seen][0] : null;
}

// 'same' | 'different' | 'unclear' | 'day-first' (one date has two readings, and they agree when the day stands first)
export function compareDates(a, b) {
  const A = a.iso ? [a.iso] : a.alts;
  const C = b.iso ? [b.iso] : b.alts;
  if (!A || !C) return 'unclear';
  if (A.length === 1 && C.length === 1) return A[0] === C[0] ? 'same' : 'different';
  if (A.length === 2 && C.length === 2) return A[0] === C[0] ? 'same' : A.some((x) => C.includes(x)) ? 'unclear' : 'different';
  if (A[0] === C[0]) return 'day-first';
  return A.some((x) => C.includes(x)) ? 'unclear' : 'different';
}

// "by the end of April 2027", "نهاية أبريل": the last day of the month. Without a year: the next one after the day of the paper.
const END_OF = new RegExp(`${B}(?:(?:the\\s+)?end\\s+of\\s+(${EN_ANY})|(?:نهايه|اخر|اواخر)\\s+(?:شهر\\s+)?(${AR_ANY}))(?:,?\\s+(\\d{4}))?${E}`, 'giu');
export function monthEnds(text, from = null) {
  const N = normal(text);
  const out = [];
  for (const m of N.n.matchAll(END_OF)) {
    const k = m[1] ? monthEn(m[1]) : monthAr(m[2]);
    const y0 = m[3] ? Number(m[3]) : from ? Number(from.slice(0, 4)) : 0;
    if (!k || !y0) continue;
    const y = m[3] || `${y0}-${pad(k)}-${daysIn(y0, k)}` >= from ? y0 : y0 + 1;
    const [s, e] = N.span(m.index, m.index + m[0].length);
    out.push({ s, e, iso: iso(y, k, daysIn(y, k)) });
  }
  return out;
}
