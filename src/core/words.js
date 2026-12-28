// Numbers written in words, English and Arabic: a reader and a writer.

import { normal } from './normal.js';

// ---------- English ----------

const UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function wordsEn(n, { and = true, hyphen = true } = {}) {
  if (!Number.isInteger(n) || n < 0 || n >= 1e12) throw new RangeError('wordsEn: ' + n);
  if (n < 20) return UNITS[n];
  const small = (x) => {
    let s = '';
    if (x >= 100) { s = UNITS[Math.floor(x / 100)] + ' hundred'; x %= 100; if (x) s += and ? ' and ' : ' '; }
    if (x >= 20) { s += TENS[Math.floor(x / 10)]; if (x % 10) s += (hyphen ? '-' : ' ') + UNITS[x % 10]; } else if (x) s += UNITS[x];
    return s;
  };
  const out = [];
  for (const [v, w] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) {
    if (n >= v) { out.push(small(Math.floor(n / v)) + ' ' + w); n %= v; }
  }
  if (n) out.push((out.length && n < 100 && and ? 'and ' : '') + small(n));
  return out.join(' ');
}

const EN = new Map();
UNITS.forEach((w, i) => EN.set(w, i === 0 ? ['zero', 0] : i < 10 ? ['unit', i] : ['teen', i]));
TENS.forEach((w, i) => { if (w) EN.set(w, ['tens', i * 10]); });
for (const [w, x] of [['fourty', ['tens', 40]], ['ninty', ['tens', 90]], ['fourteen', ['teen', 14]], ['hundred', ['hundred', 100]], ['thousand', ['scale', 1e3]], ['lakh', ['scale', 1e5]], ['lac', ['scale', 1e5]], ['lakhs', ['scale', 1e5]], ['million', ['scale', 1e6]], ['crore', ['scale', 1e7]], ['crores', ['scale', 1e7]], ['billion', ['scale', 1e9]]]) EN.set(w, x);
const ORDINAL = /^(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|(?:twen|thir|for|fif|six|seven|eigh|nine)tieth|hundredth|thousandth)s?$/;

// Reads the longest number that starts at token i. Returns { value, next } or null.
function readEn(T, i, src) {
  let total = 0;
  let cur = 0;
  let last = Infinity;
  let j = i;
  let end = -1;
  let prev = null;
  const gapOk = (a, b) => /^(?:\s+|\s*-\s*|,\s+)$/.test(src.slice(T[a].e, T[b].s)) && (!src.slice(T[a].e, T[b].s).includes(',') || prev === 'scale');
  if (T[i].w === 'a' && T[i + 1] && (T[i + 1].w === 'hundred' || EN.get(T[i + 1].w)?.[0] === 'scale') && /^\s+$/.test(src.slice(T[i].e, T[i + 1].s))) {
    if (T[i + 1].w === 'hundred') cur = 1; else cur = 1;
    j = i + 1;
  }
  const begin = j;
  for (; j < T.length; j++) {
    let k = EN.get(T[j].w);
    if (j > begin && !gapOk(j - 1, j)) break;
    if (!k) {
      if (T[j].w === 'and' && end >= 0 && T[j + 1] && EN.has(T[j + 1].w) && /^\s+$/.test(src.slice(T[j].e, T[j + 1].s)) && prev !== 'unit' && prev !== 'teen' && prev !== 'tens') {
        const nx = EN.get(T[j + 1].w)[0];
        if (nx === 'unit' || nx === 'teen' || nx === 'tens') { continue; }
      }
      break;
    }
    const [kind, v] = k;
    if (kind === 'zero') { if (end >= 0 || cur) break; return { value: 0, next: j + 1 }; }
    if (kind === 'unit') { if (cur % 10 || (cur % 100 >= 10 && cur % 100 < 20)) break; cur += v; } else if (kind === 'teen') { if (cur % 100) break; cur += v; } else if (kind === 'tens') { if (cur % 100) break; cur += v; } else if (kind === 'hundred') {
      if (cur >= 100 || cur === 0) break;
      cur *= 100;
    } else {
      if (v >= last || cur === 0) break;
      total += cur * v;
      last = v;
      cur = 0;
    }
    prev = kind;
    end = j;
  }
  if (end < 0) return null;
  // "thirty-first", "one million and a half", "nine to five" are not plain numbers.
  const nx = T[end + 1];
  if (nx && ORDINAL.test(nx.w) && /^\s*-\s*$|^\s+$/.test(src.slice(T[end].e, nx.s)) && prev !== 'scale') return { value: null, next: end + 2 };
  let value = total + cur;
  let next = end + 1;
  const tail = T.slice(next, next + 4).map((t) => t.w).join(' ');
  const half = /^(?:and )?a half( (thousand|million|billion))?/.exec(tail);
  if (half) {
    if (half[2] && last === Infinity) { value = (value + 0.5) * EN.get(half[2])[1]; next += half[0].split(' ').length; } else if (last !== Infinity && !cur) { value += last / 2; next += half[0].split(' ').length; } else return { value: null, next: next + half[0].split(' ').length };
  }
  return { value, next };
}

// ---------- Arabic ----------

const A_UNIT_M = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة'];
const A_UNIT_F = ['', 'واحدة', 'اثنتان', 'ثلاث', 'أربع', 'خمس', 'ست', 'سبع', 'ثماني', 'تسع', 'عشر'];
const A_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const A_HUND = ['', '', '', 'ثلاث', 'أربع', 'خمس', 'ست', 'سبع', 'ثمان', 'تسع'];

// gender: gender of the counted noun ('m' for درهم, 'f' for وحدة). obl: accusative and genitive forms.
// joined: ثلاثمئة or ثلاث مئة. alif: مائة instead of مئة. noun: a noun follows (ألف درهم, not ألفًا).
export function wordsAr(n, { gender = 'm', obl = false, joined = true, alif = false, noun = false } = {}) {
  if (!Number.isInteger(n) || n < 0 || n >= 1e12) throw new RangeError('wordsAr: ' + n);
  if (n === 0) return 'صفر';
  const M = alif ? 'مائة' : 'مئة';
  const two = (g) => (g === 'm' ? (obl ? 'اثنين' : 'اثنان') : obl ? 'اثنتين' : 'اثنتان');
  const unit = (x, g) => (x === 2 ? two(g) : g === 'm' ? A_UNIT_M[x] : A_UNIT_F[x]);
  const tens = (x) => (obl ? A_TENS[x].replace(/ون$/, 'ين') : A_TENS[x]);
  const below100 = (x, g) => {
    if (x <= 10) return unit(x, g);
    if (x < 20) {
      const u = x - 10;
      if (u === 1) return g === 'm' ? 'أحد عشر' : 'إحدى عشرة';
      if (u === 2) return g === 'm' ? (obl ? 'اثني عشر' : 'اثنا عشر') : obl ? 'اثنتي عشرة' : 'اثنتا عشرة';
      return g === 'm' ? `${A_UNIT_M[u]} عشر` : `${A_UNIT_F[u]} عشرة`;
    }
    const u = x % 10;
    const t = tens(Math.floor(x / 10));
    if (!u) return t;
    return `${u === 1 && g === 'f' ? 'إحدى' : unit(u, g)} و${t}`;
  };
  const hundreds = (h, last) => {
    if (h === 1) return M;
    if (h === 2) return M.slice(0, -1) + (last ? (obl ? 'تي' : 'تا') : obl ? 'تين' : 'تان');
    return `${A_HUND[h]}${joined ? '' : h === 8 ? 'ي ' : ' '}${M}`;
  };
  const below1000 = (x, g, last) => {
    const h = Math.floor(x / 100);
    const r = x % 100;
    const out = [];
    if (h) out.push(hundreds(h, last && !r));
    if (r) out.push(below100(r, g));
    return out.join(' و');
  };
  const SCALES = [[1e9, 'مليار', 'مليارات', 'مليارًا'], [1e6, 'مليون', 'ملايين', 'مليونًا'], [1e3, 'ألف', 'آلاف', 'ألفًا']];
  const out = [];
  for (const [v, one, many, acc] of SCALES) {
    const q = Math.floor(n / v);
    if (!q) continue;
    n %= v;
    const last = noun && n === 0;
    if (q === 1) out.push(one);
    else if (q === 2) out.push(one + (last ? (obl ? 'ي' : 'ا') : obl ? 'ين' : 'ان'));
    else {
      const r = q % 100;
      const form = r >= 3 && r <= 10 ? many : r >= 11 && !last ? acc : one;
      out.push(`${below1000(q, 'm', true)} ${form}`);
    }
  }
  if (n) out.push(below1000(n, gender, noun));
  return out.join(' و');
}

// Dictionary keys are in the normal form (see normal.js): ة is ه, ئ and ى are ي, all alef forms are ا.
const AR = new Map();
const put = (kind, v, words, form) => words.split(' ').forEach((w) => AR.set(w, { kind, v, form }));
put('zero', 0, 'صفر');
put('unit', 1, 'واحد واحده واحدا');
put('one', 1, 'احد احدي');
put('unit', 2, 'اثنان اثنين اثنا اثني اثنتان اثنتين اثنتا اثنتي ثنتان ثنتين ثنتا اتنين اتنان');
put('unit', 3, 'ثلاث ثلاثه ثلث ثلثه تلات تلاته');
put('unit', 4, 'اربع اربعه');
put('unit', 5, 'خمس خمسه');
put('unit', 6, 'ست سته');
put('unit', 7, 'سبع سبعه');
put('unit', 8, 'ثمان ثماني ثمانيه ثمانيا تمان تماني تمانيه');
put('unit', 9, 'تسع تسعه');
put('ten', 10, 'عشر عشره');
['عشر', 'ثلاث', 'اربع', 'خمس', 'ست', 'سبع', 'ثمان', 'تسع'].forEach((s, i) => put('tens', (i + 2) * 10, `${s}ون ${s}ين`));
put('tens', 30, 'ثلثون ثلثين');
put('tens', 80, 'ثمانيون ثمانيين');
const H1 = ['ميه', 'مايه', 'ماه', 'مييه'];
H1.forEach((h) => put('h100', 100, h));
put('hund', 200, 'ميتان ميتين ميتا ميتي مايتان مايتين مايتا مايتي');
[[3, 'ثلاث ثلث تلات'], [4, 'اربع'], [5, 'خمس'], [6, 'ست'], [7, 'سبع'], [8, 'ثمان ثماني تمان'], [9, 'تسع']].forEach(([d, stems]) => stems.split(' ').forEach((s) => H1.forEach((h) => put('hund', d * 100, s + h))));
put('scale', 1e3, 'الف', 'one'); put('scale', 1e3, 'الفا', 'amb'); put('scale', 1e3, 'الفان الفين الفي', 'two'); put('scale', 1e3, 'الاف', 'many');
put('scale', 1e6, 'مليون', 'one'); put('scale', 1e6, 'مليونا', 'amb'); put('scale', 1e6, 'مليونان مليونين مليوني', 'two'); put('scale', 1e6, 'ملايين', 'many');
for (const s of ['مليار', 'بليون']) { put('scale', 1e9, s, 'one'); put('scale', 1e9, s + 'ا', 'amb'); put('scale', 1e9, `${s}ان ${s}ين ${s}ي`, 'two'); }
put('scale', 1e9, 'مليارات بلايين', 'many');
// Teens written as one word
A_UNIT_M.forEach((w, i) => { if (i > 2 && i < 10) put('teen', i + 10, normal(w).n + 'عشر'); });
A_UNIT_F.forEach((w, i) => { if (i > 2 && i < 10) put('teen', i + 10, normal(w).n + 'عشره'); });

const DAY_NAMES = new Set(['الاحد', 'الاثنين', 'الثلاثاء', 'الاربعاء', 'الخميس']);

function lookAr(w, start) {
  const x = AR.get(w);
  if (x) return { ...x, waw: false };
  if (w.length > 2 && w[0] === 'و') { const y = AR.get(w.slice(1)); if (y) return { ...y, waw: true }; }
  if (start && !DAY_NAMES.has(w)) {
    for (const p of ['وال', 'بال', 'لل', 'ال', 'ب', 'ل']) {
      if (w.startsWith(p)) { const y = AR.get(w.slice(p.length)); if (y && !(p === 'ال' && y.kind === 'one')) return { ...y, waw: false, prefix: p.length }; }
    }
  }
  return null;
}

function readAr(T, i, src, orig) {
  let total = 0;
  let h = 0; let u = 0; let t = 0;
  let last = Infinity;
  let end = -1;
  let prefix = 0;
  let hadScale = false;
  const gap = (a, b) => /^[\s\u00A0]*$/.test(src.slice(T[a].e, T[b].s));
  let j = i;
  while (j < T.length) {
    if (j > i && !gap(j - 1, j)) break;
    let waw = false;
    let k;
    let at = j;
    if (T[j].w === 'و' && end >= 0 && T[j + 1] && gap(j, j + 1)) { waw = true; at = j + 1; k = lookAr(T[at].w, false); } else k = lookAr(T[j].w, end < 0);
    if (!k) {
      const half = /^و?نصف$/.exec(T[at].w);
      if (half && hadScale && !h && !u && !t && (waw || T[at].w[0] === 'و')) { total += last / 2; end = at; }
      break;
    }
    waw ||= k.waw;
    if (end < 0) { if (waw && k.waw) { prefix = 1; } prefix = k.prefix || prefix; }
    const started = end >= 0;
    const nx = T[at + 1] && gap(at, at + 1) ? lookAr(T[at + 1].w, false) : null;
    // وأحد ("and one" in 111) and واحد ("one") are the same letters once the hamza is gone.
    if (T[at].w === 'واحد' && !waw && nx && ((nx.kind === 'ten' && !nx.waw) || (started && nx.kind === 'tens' && nx.waw))) { k = { kind: 'one', v: 1 }; waw = started; }
    if (k.kind === 'zero') { if (started) break; return { value: 0, next: at + 1, prefix }; }
    if (k.kind === 'one') {
      // "أحد" alone means "one of"; it is a number in 11, 21, 31 ...
      if (u || t || (started && !waw)) break;
      if (nx && nx.kind === 'ten' && !nx.waw) { u = 11; end = at + 1; j = at + 2; continue; }
      const w2 = nx && nx.waw ? nx : T[at + 1]?.w === 'و' && T[at + 2] ? lookAr(T[at + 2].w, false) : null;
      if (w2 && w2.kind === 'tens') { u = 1; end = at; j = at + 1; continue; }
      break;
    }
    if (k.kind === 'teen') { if (u || t || (started && !waw)) break; u = k.v; end = at; j = at + 1; continue; }
    if (k.kind === 'unit') {
      if (u || t || (started && !waw)) break;
      if (nx && !nx.waw && nx.kind === 'h100' && k.v >= 3 && !h) { h = k.v * 100; end = at + 1; j = at + 2; continue; }
      if (nx && !nx.waw && nx.kind === 'ten') { u = 10 + k.v; end = at + 1; j = at + 2; continue; }
      u = k.v;
    } else if (k.kind === 'ten') { if (u || t || (started && !waw)) break; u = 10; } else if (k.kind === 'tens') {
      if (t || u > 9 || (started && !waw)) break;
      t = k.v;
    } else if (k.kind === 'h100' || k.kind === 'hund') { if (h || u || t || (started && !waw)) break; h = k.v; } else if (k.kind === 'scale') {
      if (k.v >= last) break;
      const g = h + u + t;
      if (g) {
        if (waw || k.form === 'two') break;
        total += g * k.v;
        h = u = t = 0;
      } else {
        if ((started && !waw) || k.form === 'many') break;
        // ألفا: "one thousand" with tanwin, otherwise the dual before a noun (ألفا درهم = 2,000).
        const tanwin = /\u064B/.test(orig.slice(T[at].os, T[at].oe + 1));
        total += k.v * (k.form === 'two' || (k.form === 'amb' && !tanwin) ? 2 : 1);
      }
      last = k.v;
      hadScale = true;
    }
    end = at;
    j = at + 1;
  }
  if (end < 0) return null;
  return { value: total + h + u + t, next: end + 1, prefix };
}

// All numbers in words: [{ value, s, e, ns, ne, lang, words }] ; s,e in the original text, ns,ne in the normal form.
export function findWords(text, N = normal(text)) {
  const src = N.n;
  const out = [];
  const T = [];
  for (const m of src.matchAll(/[A-Za-z]+|[\u0621-\u064A]+/g)) {
    const [os, oe] = N.span(m.index, m.index + m[0].length);
    T.push({ w: m[0].toLowerCase(), s: m.index, e: m.index + m[0].length, os, oe });
  }
  for (let i = 0; i < T.length;) {
    const ar = T[i].w.charCodeAt(0) > 0x600;
    const r = ar ? readAr(T, i, src, text) : readEn(T, i, src);
    if (!r) { i++; continue; }
    if (r.value !== null) {
      const ns = T[i].s + (r.prefix || 0);
      const ne = T[r.next - 1].e;
      const [s, e] = N.span(ns, ne);
      out.push({ value: r.value, s, e, ns, ne, lang: ar ? 'ar' : 'en', words: r.next - i });
    }
    i = Math.max(i + 1, r.next);
  }
  return out;
}

export function parseWords(text) {
  const all = findWords(text);
  return all.length === 1 ? all[0].value : null;
}
