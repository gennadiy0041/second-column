// Clauses of a bilingual document and their pairs, without a model: by table row and by clause number.
// Also the comparison of every value in two paired texts.

import { passageOf } from './read.js';
import { low, normal } from './normal.js';
import { findValues } from './values.js';
import { bilingualColumns } from './facts.js';
import { langOf } from './lang.js';
import { compareDates, resolve } from './dates.js';

const LEAD = /^\s*(?:(?:clause|article|section|البند|الماده|بند|ماده)\s*)?\(?(\d{1,2}(?:\s?[.\-/]\s?\d{1,2}){0,3})\)?\s*[.):\-]?(?=\s|\t|[\p{L}])/iu;

export function clauseNumber(line) {
  const n = normal(line).n;
  const m = LEAD.exec(n);
  if (!m) return null;
  // "30 days after ..." is not clause 30.
  if (!/[.\-/)]/.test(m[0]) && !/^\s*(?:clause|article|section|البند|الماده|بند|ماده)/i.test(n)) return null;
  if (/^\s*(?:%|(?:per ?cent|days?|months?|years?|يوم(?:ا|ان|ين)?|ايام|شهر(?:ا|ان|ين)?|سنه)(?!\p{L}))/u.test(n.slice(m[0].length))) return null; // the whole word: يؤمن begins like يوم
  return m[1].replace(/\s/g, '').replace(/[-/]/g, '.');
}

// One passage -> parts: [{ num, text, at, s, e, lang }]. A line without a number belongs to the part above it.
export function partsOf(g) {
  const out = [];
  let pos = 0;
  for (const line of g.text.split('\n')) {
    const s = pos;
    const e = pos + line.length;
    pos = e + 1;
    if (!line.trim()) continue;
    const auto = (g.marks || []).find((m) => m.at === s)?.num ?? null;
    const typed = clauseNumber(line);
    const num = typed ?? (auto && /^\d+(?:\.\d+)*$/.test(auto) ? auto : null);
    const prev = out[out.length - 1];
    if (num || !prev || prev.num === null || langOf(line) !== prev.lang) out.push({ num, text: line, at: g.id, s, e, lang: langOf(line) });
    else { prev.text = g.text.slice(prev.s, e); prev.e = e; }
  }
  return out;
}

// Topics of clauses in both languages
export const GLOSSARY = [
  [/penalt|liquidated|late deliver|delay/, /غرام|جزاء|تاخير|تاخر/], [/confidential/, /سري/], [/warrant|guarantee|\bbond\b/, /ضمان|كفال/], [/terminat|end the contract/, /انهاء|فسخ/], [/force majeure/, /قوه القاهره|القوه القاهره/],
  [/governing law|applicable law|jurisdiction|court/, /القانون|قانون|المحاكم|محاكم/], [/insur/, /تامين/], [/dispute|arbitrat/, /نزاع|خلاف|تحكيم/], [/intellectual property|copyright/, /ملكيه فكريه|الملكيه الفكريه/], [/subcontract/, /الباطن/], [/retention/, /محتجز|يحتجز/], [/inspect|accept/, /فحص|يفحص|قبول/], [/training/, /تدريب/], [/notice/, /اشعار|اخطار/], [/assign/, /تنازل/],
];
const TOPICS = [...GLOSSARY, [/\bpay|\bpaid\b|invoice/, /دفع|سداد|يسدد|فاتور/], [/deliver/, /تسليم|يسلم|تسلم|توريد|يورد/], [/install/, /تركيب|يركب/], [/price|\bfee\b/, /سعر|ثمن|قيمه/], [/\bterm\b|commence|valid from|in force/, /مده (?:ال)?(?:عقد|اتفاقيه)|يسري|ساري/], [/maintenance|repair/, /صيانه|اصلاح/], [/amend|change of/, /تعديل/], [/language|\b(?:arabic|english)\b|\bprevails?\b/, /لغه|باللغ|العربيه|النصين/]];

const letters = (p) => normal(p.text).n.replace(/[^\p{L}]/gu, '').length;
const longEnough = (p) => letters(p) >= 20;
// "7. The contract ends on 30 June 2028." is short, and it says something: a clause with a number and a value.
const clause = (p) => longEnough(p) || (!!p.num && letters(p) >= 12 && findValues(p.text).some((v) => ['money', 'percent', 'date', 'duration'].includes(v.type) && !v.soft));
// The texts without a partner that are too short for a finding of the rules. The language model can say more about them.
const keep = (out, en, ar) => { out.rest = { en: [...(out.rest?.en ?? []), ...en], ar: [...(out.rest?.ar ?? []), ...ar] }; };
const flip = (n) => n.split('.').reverse().join('.');

const VAL = ['money', 'percent', 'date', 'duration', 'number', 'code'];
function features(p) {
  const t = low(p.text);
  const i = p.lang === 'ar' ? 1 : 0;
  return { topics: TOPICS.map((x) => x[i].test(t)), vals: findValues(p.text).filter((v) => VAL.includes(v.type) && !v.soft && !(v.type === 'number' && v.value <= 1)) };
}
function alike(a, b) {
  let s = 0;
  a.topics.forEach((x, i) => { if (x && b.topics[i]) s += 1; else if (x !== b.topics[i]) s -= 0.5; });
  const left = b.vals.slice();
  let miss = 0;
  for (const v of a.vals) { const i = left.findIndex((w) => match(v, w)); if (i >= 0) { left.splice(i, 1); s += 1; } else miss++; }
  return s - 0.4 * Math.min(4, miss + left.length);
}
// One language lost a clause and counts on without it: clause 6 stands next to clause 5. The content shows the pairs.
function shifted(E, A, got) {
  const e = E.filter((p) => p.num);
  const a = A.filter((p) => p.num);
  if (e.length === a.length || Math.abs(e.length - a.length) > 3 || Math.min(e.length, a.length) < 3 || e.length > 150 || a.length > 150) return null;
  const fe = e.map(features);
  const fa = a.map(features);
  // A heading (11) stands next to a heading (10), a part (11.1) next to a part (10.1).
  const deep = (p) => p.num.split('.').length;
  const levels = [e, a].every((L) => new Set(L.map(deep)).size > 1);
  const score = (i, j) => alike(fe[i], fa[j]) - (levels && deep(e[i]) !== deep(a[j]) ? 1.5 : 0);
  const now = got.pairs.reduce((s, x) => s + score(e.indexOf(x.en), a.indexOf(x.ar)), 0);
  const T = Array.from({ length: e.length + 1 }, () => new Array(a.length + 1).fill(0));
  const B = Array.from({ length: e.length + 1 }, () => new Array(a.length + 1).fill(0));
  for (let i = 1; i <= e.length; i++) B[i][0] = 1;
  for (let j = 1; j <= a.length; j++) B[0][j] = 2;
  for (let i = 1; i <= e.length; i++) for (let j = 1; j <= a.length; j++) {
    const d = T[i - 1][j - 1] + score(i - 1, j - 1) + 0.6; // a small push to keep neighbours together
    const best = Math.max(d, T[i - 1][j], T[i][j - 1]);
    T[i][j] = best;
    B[i][j] = best === d ? 0 : best === T[i - 1][j] ? 1 : 2;
  }
  const pairs = [];
  let real = 0;
  for (let i = e.length, j = a.length; i || j;) { if (B[i][j] === 0 && i && j) { real += score(i - 1, j - 1); pairs.unshift({ en: e[--i], ar: a[--j], how: 'content' }); } else if (B[i][j] === 1) i--; else j--; }
  // One clause on each side is left between two pairs: they stand in the same place.
  for (let k = pairs.length; k >= 1; k--) {
    const [p, q] = [pairs[k - 1], pairs[k]];
    const [i, j] = [e.indexOf(p.en) + 1, a.indexOf(p.ar) + 1];
    if ((q ? e.indexOf(q.en) : e.length) - i === 1 && (q ? a.indexOf(q.ar) : a.length) - j === 1 && deep(e[i]) === deep(a[j])) pairs.splice(k, 0, { en: e[i], ar: a[j], how: 'order' });
  }
  if (real < now + 2 || pairs.length < Math.min(e.length, a.length) - 1) return null;
  return { pairs, enAlone: E.filter((p) => !pairs.some((x) => x.en === p)), arAlone: A.filter((p) => !pairs.some((x) => x.ar === p)), shifted: true };
}

function byNumber(E, A) {
  const got = numbered(E, A);
  return shifted(E, A, got) ?? got;
}
function numbered(E, A) {
  // Arabic numbers can be typed as 1-4 for clause 4.1. Take the reading that fits the English numbers better.
  const en = new Set(E.map((p) => p.num).filter(Boolean));
  const fit = (f) => A.filter((p) => p.num && en.has(f(p.num))).length;
  const id = (x) => x;
  const f = fit(flip) > fit(id) ? flip : id;
  const pairs = [];
  const used = new Set();
  const enAlone = [];
  for (const p of E) {
    if (!p.num) { enAlone.push(p); continue; }
    const q = A.find((x) => x.num && f(x.num) === p.num && !used.has(x));
    if (q) { used.add(q); pairs.push({ en: p, ar: q, how: 'number' }); } else enAlone.push(p);
  }
  return { pairs, enAlone, arAlone: A.filter((p) => !used.has(p)) };
}

// Returns { pairs, enAlone, arAlone, uneven, how, rest: { en, ar } }
export function pairClauses(doc, other = null) {
  const out = { pairs: [], enAlone: [], arAlone: [], uneven: [], how: null };
  if (other) {
    // Two files, one in each language
    const E = doc.passages.filter((g) => g.part === 'body' && !gridCell(doc, g)).flatMap(partsOf).filter((p) => p.lang === 'en').map((p) => ({ ...p, file: doc.file }));
    const A = other.passages.filter((g) => g.part === 'body' && !gridCell(other, g)).flatMap(partsOf).filter((p) => p.lang === 'ar').map((p) => ({ ...p, file: other.file }));
    const got = loose(E, A, out);
    if (got.how === 'none') { const line = inOrder(E, A); if (line) return { ...got, ...line }; }
    return got;
  }
  let tables = 0;
  const inTable = new Set();
  for (const t of doc.tables) {
    const cols = bilingualColumns(doc, t);
    if (!cols) continue;
    tables++;
    t.rows.forEach((row, r) => {
      const E = row[cols.en] ? passageOf(doc, row[cols.en]) : null;
      const A = row[cols.ar] ? passageOf(doc, row[cols.ar]) : null;
      row.forEach((id) => id && inTable.add(id));
      const pe = E ? partsOf(E).filter((p) => p.lang !== 'ar') : [];
      const pa = A ? partsOf(A).filter((p) => p.lang !== 'en') : [];
      const tag = (p) => ({ ...p, file: doc.file, row: r + 1 });
      if (!pe.length && !pa.length) return;
      if (!pa.length || !pe.length) {
        // The cell next to it is empty.
        for (const p of pe) if (longEnough(p) || p.num) out.enAlone.push({ ...tag(p), empty: true });
        for (const p of pa) if (longEnough(p) || p.num) out.arAlone.push({ ...tag(p), empty: true });
        return;
      }
      const ne = pe.filter((p) => p.num).length;
      const na = pa.filter((p) => p.num).length;
      if (ne && na) {
        const got = byNumber(pe, pa);
        const re = got.enAlone.filter((p) => p.num);
        const ra = got.arAlone.filter((p) => p.num);
        if (re.length && re.length === ra.length) re.forEach((p, i) => got.pairs.push({ en: p, ar: ra[i], how: 'order' }));
        else { out.enAlone.push(...re.filter(clause).map(tag)); out.arAlone.push(...ra.filter(clause).map(tag)); keep(out, re.filter((p) => !clause(p)).map(tag), ra.filter((p) => !clause(p)).map(tag)); }
        for (const x of got.pairs) out.pairs.push({ en: tag(x.en), ar: tag(x.ar), how: x.how, row: r + 1 });
        const ue = got.enAlone.filter((p) => !p.num);
        const ua = got.arAlone.filter((p) => !p.num);
        if (ue.length && ua.length) out.pairs.push({ en: tag(join(E, ue)), ar: tag(join(A, ua)), how: 'row', row: r + 1 });
      } else {
        const x = { en: tag(join(E, pe)), ar: tag(join(A, pa)), how: 'row', row: r + 1 };
        out.pairs.push(x);
        if (pe.length !== pa.length && pe.filter(longEnough).length !== pa.filter(longEnough).length) out.uneven.push(x);
      }
    });
  }
  if (tables) { out.how = 'table'; return out; }
  const P = doc.passages.filter((g) => g.part === 'body' && !gridCell(doc, g)).flatMap(partsOf).map((p) => ({ ...p, file: doc.file }));
  const [E, A] = [P.filter((p) => p.lang === 'en'), P.filter((p) => p.lang === 'ar')];
  // "3. The rent is AED 126,000 a year." and under it, in the same paragraph, the Arabic text
  const under = [];
  P.forEach((p, i) => { const q = P[i + 1]; if (q && q.at === p.at && p.lang !== q.lang && [p, q].every((x) => ['en', 'ar'].includes(x.lang)) && !under.some((x) => x.en === p || x.ar === p)) under.push({ en: p.lang === 'en' ? p : q, ar: p.lang === 'ar' ? p : q, how: 'row' }); });
  if (under.length > 1) {
    const free = P.filter((p) => !under.some((x) => x.en === p || x.ar === p));
    const got = loose(free.filter((p) => p.lang === 'en'), free.filter((p) => p.lang === 'ar'), out, free);
    return { ...got, pairs: [...under, ...got.pairs], how: got.how === 'none' ? 'line' : got.how };
  }
  const got = loose(E, A, out, P);
  if (got.how === 'none') { const line = inOrder(E, A); if (line) return { ...got, ...line }; }
  return got;
}

// Two files of one paper without clause numbers: line after line. A line that only one file has moves the rest, so the content decides.
function inOrder(E, A) {
  const real = (p) => normal(p.text).n.replace(/[^\p{L}\d]/gu, '').length >= 3;
  const e = E.filter(real);
  const a = A.filter(real);
  const [n, m] = [e.length, a.length];
  if (Math.min(n, m) < 3 || n > 250 || m > 250 || Math.min(n, m) < Math.max(n, m) * 0.6) return null;
  const fe = e.map(features);
  const fa = a.map(features);
  const size = (p) => p.text.length;
  const near = (i, j) => { const [x, y] = [size(e[i]), size(a[j])]; return Math.min(x, y) / Math.max(x, y) < 0.3 ? -0.8 : 0; };
  // Lines with the same kinds of values belong together, also when one value is typed wrong.
  const kinds = (f) => f.vals.map((v) => v.type).sort().join();
  const score = (i, j) => alike(fe[i], fa[j]) + near(i, j) + (fe[i].vals.length && kinds(fe[i]) === kinds(fa[j]) ? 0.8 : 0) + 0.6;
  const T = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  const W = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) W[i][0] = 1;
  for (let j = 1; j <= m; j++) W[0][j] = 2;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const d = T[i - 1][j - 1] + score(i - 1, j - 1);
    const best = Math.max(d, T[i - 1][j], T[i][j - 1]);
    T[i][j] = best;
    W[i][j] = best === d ? 0 : best === T[i - 1][j] ? 1 : 2;
  }
  let pairs = [];
  if (n === m && e.every((_, i) => score(i, i) > -1.2)) pairs = e.map((x, i) => ({ en: x, ar: a[i], how: 'order' }));
  else for (let i = n, j = m; i || j;) { if (W[i][j] === 0 && i && j) pairs.unshift({ en: e[--i], ar: a[--j], how: 'order' }); else if (W[i][j] === 1) i--; else j--; }
  // The two files must really be one paper: most values are the same.
  const with1 = pairs.filter((x) => features(x.en).vals.length && features(x.ar).vals.length);
  const good = with1.filter((x) => { const [f, g] = [features(x.en).vals, features(x.ar).vals]; return f.some((v) => g.some((w) => match(v, w))); });
  if (pairs.length < Math.min(n, m) * 0.7 || good.length < 2 || good.length < with1.length * 0.6) return null;
  const said = (p) => normal(p.text).n.replace(/[^\p{L}]/gu, '').length >= 30 && /[.؛;]\s*$/.test(p.text);
  const [ue, ua] = [e.filter((p) => !pairs.some((x) => x.en === p)), a.filter((p) => !pairs.some((x) => x.ar === p))];
  const end = (p) => /[.؛;]\s*$/.test(p.text) && !said(p);
  return { pairs, enAlone: ue.filter(said), arAlone: ua.filter(said), rest: { en: ue.filter(end), ar: ua.filter(end) }, how: 'line' };
}

function gridCell(doc, g) {
  if (!g.table) return false;
  const s = doc.sections?.find((x) => x.table === g.table);
  return !!s && s.kind !== 'other';
}

// Clause 4 with its 4.1, 4.2 and its paragraphs without a number, as one text. The parts keep their own places.
function heads(L) {
  const out = [];
  for (const p of L) {
    const h = p.num ? p.num.split('.')[0] : null;
    const last = out[out.length - 1];
    if (h && (!last || last.num !== h)) out.push({ num: h, text: p.text, at: p.at, s: p.s, e: p.e, lang: p.lang, file: p.file, parts: [p] });
    else if (last) { last.parts.push(p); last.text += '\n' + p.text; }
  }
  return out;
}

// "Article 2 - Price", and the sentences stand below without a number: the sentences are the clause.
function headed(L) {
  const at = L.map((p, i) => i).filter((i) => L[i].num);
  const short = (p) => p.text.length < 70 && !/[.؛;]\s*$/.test(p.text.replace(/^\s*\S+\s*[\d٠-٩]+\s*[.)]?/, '')) && !findValues(p.text.replace(/[\d٠-٩]+/, '')).some((v) => ['money', 'percent', 'date', 'duration'].includes(v.type));
  if (at.length < 2 || at.filter((i) => short(L[i]) && L[i + 1] && !L[i + 1].num).length < at.length * 0.6) return L;
  const out = [];
  const usual = Math.max(...at.slice(0, -1).map((i, k) => at[k + 1] - i - 1));
  at.forEach((i, k) => {
    const body = L.slice(i + 1, at[k + 1] ?? Math.min(L.length, i + 1 + usual));
    if (!short(L[i]) || !body.length) { out.push(L[i]); return; }
    const [f] = body;
    out.push(body.length === 1 ? { ...f, num: L[i].num } : { num: L[i].num, text: body.map((p) => p.text).join('\n'), at: f.at, s: f.s, e: f.e, lang: f.lang, file: f.file, parts: body });
  });
  return out;
}

// Paragraphs outside a table: by number, else one after the other.
function loose(E, A, out, all = null) {
  // One file numbers the parts of a clause and the other only the clauses: whole clauses are compared.
  const subs = (L) => L.filter((p) => p.num?.includes('.')).length;
  const [se, sa] = [subs(E), subs(A)];
  if (Math.max(se, sa) >= 2 && Math.min(se, sa) <= Math.max(se, sa) * 0.2 && [E, A].every((L) => new Set(L.filter((p) => p.num).map((p) => p.num.split('.')[0])).size >= 2)) { E = heads(E); A = heads(A); }
  E = headed(E); A = headed(A);
  const ne = E.filter((p) => p.num).length;
  const na = A.filter((p) => p.num).length;
  if (ne >= 2 && na >= 2) {
    const got = byNumber(E.filter((p) => p.num), A.filter((p) => p.num));
    out.how = 'number';
    out.pairs = got.pairs;
    // Without a table the numbers must agree well before a missing one means something.
    const good = got.pairs.length >= Math.max(2, Math.min(ne, na) * 0.6);
    if (good) { out.enAlone = got.enAlone.filter(clause); out.arAlone = got.arAlone.filter(clause); keep(out, got.enAlone.filter((p) => !clause(p)), got.arAlone.filter((p) => !clause(p))); } else { out.how = 'none'; out.pairs = []; }
    return out;
  }
  if (all) {
    // "مدة العقد 4 سنوات." is short, and it holds a value: it is the pair of the English line above it.
    const short = (p, i) => p.lang === 'ar' && all[i - 1]?.lang === 'en' && longEnough(all[i - 1]) && /\d/.test(normal(p.text).n) && normal(p.text).n.replace(/[^\p{L}]/gu, '').length >= 8;
    const long = all.filter((p, i) => longEnough(p) || short(p, i));
    let alt = 0;
    const pairs = [];
    for (let i = 0; i + 1 < long.length; i++) if (long[i].lang === 'en' && long[i + 1].lang === 'ar') { alt++; pairs.push({ en: long[i], ar: long[i + 1], how: 'order' }); i++; }
    if (alt && (alt * 2 >= long.length * 0.8 || (alt >= 3 && alt * 2 >= long.length * 0.7))) {
      out.how = 'order'; out.pairs = pairs;
      // A paragraph between the pairs that has no neighbour in the other language
      if (alt >= 3) {
        const used = new Set(pairs.flatMap((x) => [x.en, x.ar]));
        for (const p of long.slice(long.indexOf(pairs[0].en), long.indexOf(pairs[alt - 1].ar))) if (!used.has(p) && ['en', 'ar'].includes(p.lang) && normal(p.text).n.replace(/[^\p{L}]/gu, '').length >= 30) (p.lang === 'en' ? out.enAlone : out.arAlone).push(p);
        // "5. Term / المدة" in both languages, and below it the text in one language only
        const last = long.indexOf(pairs[alt - 1].ar);
        const titled = (p) => { const i = all.indexOf(p); const h = all[i - 1]; return !!h && h.text.length < 80 && /[a-z]{3}/i.test(h.text) && /[\u0621-\u064A]{3}/.test(h.text); };
        for (const p of long.slice(last + 1)) if (!used.has(p) && ['en', 'ar'].includes(p.lang) && titled(p) && !/_{3}/.test(p.text)) (p.lang === 'en' ? out.enAlone : out.arAlone).push(p);
      }
      return out;
    }
  }
  out.how = 'none';
  return out;
}

function join(g, parts) {
  const s = parts[0].s;
  const e = parts[parts.length - 1].e;
  return { num: parts[0].num, text: g.text.slice(s, e), at: g.id, s, e, lang: parts[0].lang };
}

// ---------- Values of two paired texts ----------

const CLASS = { money: 'money', percent: 'percent', date: 'date', duration: 'duration', number: 'number', code: 'code' };
function span(v) {
  if (v.unit === 'year') return ['m', v.value * 12];
  if (v.unit === 'month') return ['m', v.value];
  if (v.unit === 'week') return ['d', v.value * 7];
  if (v.unit === 'hour') return ['d', v.value / 24];
  return ['d', v.value];
}
const numbers = (v) => [v.value, ...(v.alts && v.type !== 'date' ? v.alts : []), ...(v.twin && !v.twin.odd ? [v.twin.value] : [])].filter((x) => typeof x === 'number');
const codeKey = (c) => normal(c).n.toUpperCase().replace(/[^A-Z0-9\u0621-\u064A]/g, '');

// "from 3 October to 19 December 2027": the first day has no year in both languages. Then the day and the month are compared.
const dayOf = (x) => (x.partial ? `${x.d}.${x.m}` : x.iso && !x.hijri ? `${Number(x.iso.slice(8))}.${Number(x.iso.slice(5, 7))}` : null);
const bothDays = (a, b) => (a.partial || b.partial) && dayOf(a) && dayOf(b);
function match(a, b) {
  if (bothDays(a, b)) return dayOf(a) === dayOf(b);
  if (a.type === 'date' || b.type === 'date') return a.type === b.type && !a.partial && !b.partial && ['same', 'day-first'].includes(compareDates(a, b));
  if (a.type === 'code' || b.type === 'code') return a.type === b.type && codeKey(a.code) === codeKey(b.code);
  if (a.type === 'duration' && b.type === 'duration') { const [u, x] = span(a); const [w, y] = span(b); return u === w && Math.abs(x - y) < 1e-9 && !!a.working === !!b.working; }
  const hit = numbers(a).some((x) => numbers(b).some((y) => Math.abs(x - y) < 0.005));
  if (!hit) return false;
  if (a.type === b.type) return a.type !== 'money' || !a.currency || !b.currency || a.currency === b.currency;
  // One side can leave out the unit: "40 units" and "40".
  return a.type === 'number' || b.type === 'number';
}

// The values of a clause that stand in one of the other texts, too
export function valuesIn(p, others, { order = null } = {}) {
  const take = (x) => (x.parts ?? [x]).flatMap((q) => findValues(q.text).filter((v) => CLASS[v.type] && !v.soft).map((v) => ({ ...(v.type === 'date' ? resolve(v, order) : v), s: v.s + q.s, e: v.e + q.s, at: q.at })));
  const there = others.flatMap(take);
  return take(p).filter((v) => there.some((w) => match(v, w)));
}

// Amounts, percents and dates of a clause that stand in none of the other texts: [{ ...value, s, e, at }]
export function onlyHere(p, others, { order = null } = {}) {
  const take = (x, types) => (x.parts ?? [x]).flatMap((q) => findValues(q.text).filter((v) => types.includes(v.type) && !v.soft).map((v) => ({ ...(v.type === 'date' ? resolve(v, order) : v), s: v.s + q.s, e: v.e + q.s, at: q.at })));
  const there = others.flatMap((x) => take(x, Object.keys(CLASS)));
  return take(p, ['money', 'percent', 'date']).filter((v) => !there.some((w) => match(v, w)));
}

// What the values of two texts say about them: 1 when they share one, -1 when both have values and share none, 0 when there is nothing to compare
export function valuesSay(p, q) {
  const take = (x) => (x.parts ?? [x]).flatMap((y) => findValues(y.text).filter((v) => CLASS[v.type] && !v.soft && !(v.type === 'number' && v.value <= 2) && v.e > leadOf(y)));
  const [a, b] = [take(p), take(q)];
  return !a.length || !b.length ? 0 : a.some((v) => b.some((w) => match(v, w))) ? 1 : -1;
}
// The end of the number of a clause in its text: "7 - Every morning" has no value 7, and the other language can count in another way.
const leadOf = (p) => (clauseNumber(p.text) ? /^\s*(?:\p{L}+\s+)?\(?[\d٠-٩]{1,2}(?:\s?[.\-/]\s?[\d٠-٩]{1,2}){0,3}(?![\d٠-٩])\)?/u.exec(p.text)?.[0].length ?? 0 : 0);

// Compares all values. Returns { same: [[a, b]], differ: [{ a, b, cls, why }], one: [{ v, side, cls }], left: number of small words not compared }
const PERIODS = [
  [3, /\bquarterly\b|\b(?:each|every|per|a) (?:calendar )?quarter\b|ربع سنوي|كل ربع|ربعي(?!\p{L})|فصلي/u],
  [6, /\b(?:half|semi|bi)-?\s?(?:yearly|annual(?:ly)?)\b|\btwice (?:a|per) year\b|\bevery half(?:-| a )?year\b|نصف سنوي|كل نصف سنه|مرتين (?:في السنه|سنويا)/u],
  [12, /\b(?:yearly|annual(?:ly)?|per annum|(?:each|every|a|per) year)\b|سنوي|كل (?:سنه|عام)/u],
  [1, /\bmonthly\b|\b(?:each|every|a|per) month\b|شهري|كل شهر/u],
];

const UNIT_WORD = { hour: /^(?:hours?|ساع\S*)$/, day: /^(?:days?|يوم\S*|ايام)$/, week: /^(?:weeks?|اسبوع\S*|اسابيع)$/, month: /^(?:months?|شهر\S*|اشهر|شهور)$/, year: /^(?:years?|سن\S*|عام\S*|اعوام)$/ };
// One or two words can stand between the number and the unit.
function farUnit(all, v, unit) {
  const p = (all.parts ?? [all]).find((x) => x.at === v.at && x.s === v.off) ?? all;
  const next = low(p.text.slice(v.e - (v.off ?? 0))).trim().split(/[\s,;.]+/).slice(0, 3);
  return !!UNIT_WORD[unit] && next.some((w) => UNIT_WORD[unit].test(w));
}
export function compareValues(en, ar, { order = null } = {}) {
  // "office 1204" and "المكتب رقم 1204": digits after "No." are a number too.
  const plain = (v) => (v.type === 'code' && /^\d{1,9}$/.test(normal(v.code ?? '').n) ? { ...v, type: 'number', form: 'figures', value: Number(normal(v.code).n) } : v);
  const take = (all) => (all.parts ?? [all]).flatMap((p) => findValues(p.text).filter((v) => CLASS[v.type] && !(['number', 'code'].includes(v.type) && v.e <= leadOf(p))).map((v) => ({ ...(v.type === 'date' ? resolve(v, order) : plain(v)), s: v.s + p.s, e: v.e + p.s, at: p.at, off: p.s })));
  const E = take(en);
  const A = take(ar);
  const same = [];
  const usedE = new Set();
  const usedA = new Set();
  for (const strict of [true, false]) {
    for (const a of E) {
      if (usedE.has(a)) continue;
      const b = A.find((x) => (strict ? !usedA.has(x) : true) && match(a, x));
      if (b) { usedE.add(a); usedA.add(b); same.push([a, b]); }
    }
    for (const b of A) {
      if (usedA.has(b)) continue;
      const a = E.find((x) => match(x, b));
      if (a) { usedA.add(b); same.push([a, b]); }
    }
  }
  const small = (v) => v.soft || (v.type === 'number' && v.form !== 'figures' && v.value <= 2) || (v.type === 'number' && v.value <= 1);
  const LE = E.filter((v) => !usedE.has(v) && !small(v));
  const LA = A.filter((v) => !usedA.has(v) && !small(v));
  const differ = [];
  const one = [];
  for (const cls of ['money', 'percent', 'date', 'duration', 'number', 'code']) {
    let x = LE.filter((v) => CLASS[v.type] === cls);
    let y = LA.filter((v) => CLASS[v.type] === cls);
    if (cls === 'money' || cls === 'percent') { // one side without the unit
      if (x.length && !y.length) y = LA.filter((v) => v.type === 'number' && (cls === 'percent' || v.value >= 1000));
      if (y.length && !x.length) x = LE.filter((v) => v.type === 'number' && (cls === 'percent' || v.value >= 1000));
    }
    if (cls === 'duration' && x.length + y.length === 1) { // "10 training days": the unit does not stand next to the number
      const [here, there, text] = x.length ? [x, LA, ar] : [y, LE, en];
      const far = there.filter((v) => v.type === 'number' && v.form === 'figures' && farUnit(text, v, here[0].unit));
      if (far.length === 1) { if (x.length) y = far; else x = far; }
    }
    const n = Math.min(x.length, y.length);
    for (let i = 0; i < n; i++) {
      const a = x[i];
      const b = y[i];
      let why = 'value';
      if (cls === 'date' && !bothDays(a, b) && compareDates(a, b) === 'unclear') why = 'unclear';
      if (cls === 'money' && Math.abs(a.value - b.value) < 0.005) why = 'currency';
      if (cls === 'duration' && a.type === b.type) { const [u, p] = span(a); const [w, q] = span(b); if (u === w && p === q) why = 'working'; else if (u !== w && Math.abs((u === 'm' ? p * 30 : p) - (w === 'm' ? q * 30 : q)) <= 2 + p / 6) why = 'unit'; }
      differ.push({ a, b, cls, why, sure: x.length === y.length });
      LE.splice(LE.indexOf(a), 1);
      LA.splice(LA.indexOf(b), 1);
    }
    for (const v of x.slice(n)) if (LE.includes(v) && cls !== 'number') { one.push({ v, side: 'en', cls }); }
    for (const v of y.slice(n)) if (LA.includes(v) && cls !== 'number') { one.push({ v, side: 'ar', cls }); }
  }
  // "20 by 30 metres and 30 tables" and "20 في 30 مترا و40 طاولة": the 30 stands twice in one text, and 40 in the other text has no pair.
  {
    const fig = (l) => l.filter((v) => v.type === 'number' && v.form === 'figures' && v.value > 1);
    const [fe, fa] = [fig(E), fig(A)];
    const [le, la] = [fig(LE), fig(LA)];
    if (fe.length === fa.length && le.length + la.length === 1) {
      const [mine, his, v] = le.length ? [fe, fa, le[0]] : [fa, fe, la[0]];
      const o = his[mine.indexOf(v)];
      if (o && his.filter((x) => x.value === o.value).length > 1 && mine.every((x, i) => x === v || x.value === his[i].value)) differ.push({ a: le.length ? v : o, b: le.length ? o : v, cls: 'number', why: 'value', sure: true });
    }
  }
  // A duration written as one word on the other side: "one month" and شهر
  const softs = [...E, ...A].filter((v) => v.soft && !usedE.has(v) && !usedA.has(v));
  // "25% in advance and the rest" and "25% مقدما و75% عند التسليم" say the same.
  const rest = (x) => {
    if (x.cls !== 'percent') return false;
    const [here, there, used] = x.side === 'en' ? [E, ar, usedE] : [A, en, usedA];
    const others = here.filter((v) => v.type === 'percent' && v !== x.v && used.has(v)).map((v) => v.value);
    const sums = [others.reduce((a, b) => a + b, 0), ...others];
    return /remain|balance|\brest\b|الباقي|باقي|المتبقي|متبقي|الرصيد/.test(low(there.text)) && sums.some((s) => s > 0 && Math.abs(100 - s - x.v.value) < 0.01);
  };
  // "2 years" and لمدة سنة: the other side says the period in one word, and it is another period.
  for (const x of one.slice()) {
    if (x.cls !== 'duration' || x.v.working || x.v.soft) continue;
    const [L, text] = x.side === 'en' ? [A, ar] : [E, en];
    const other = L.filter((v) => v.soft && !usedA.has(v) && !usedE.has(v));
    if (other.length !== 1 || L.some((v) => v.type === 'duration' && !v.soft && !usedA.has(v) && !usedE.has(v))) continue;
    const p = (text.parts ?? [text]).find((q) => q.at === other[0].at && q.s === other[0].off) ?? text;
    const lead = low(p.text.slice(0, other[0].s - (other[0].off ?? 0)));
    if (other[0].unit !== x.v.unit || other[0].value === x.v.value || !/(?:\bfor|\bis|\bof|within|لمده|مدته|مدتها|مدته\S*|خلال|(?:^|\s)مده(?: \S+)?(?: هي)?)\s*$/.test(lead.replace(/\s*(?:an?|one)\s*$/, ' ')) && !/^(?:لمده|خلال|مده)/.test(low(p.text.slice(other[0].s - (other[0].off ?? 0))))) continue;
    one.splice(one.indexOf(x), 1);
    differ.push({ a: x.side === 'en' ? x.v : other[0], b: x.side === 'en' ? other[0] : x.v, cls: 'duration', why: 'value', sure: true });
  }
  // A Hijri date next to the same date of the Gregorian calendar
  // "quarterly" and "every three months" are one period.
  const twinPeriod = (x) => { if (x.cls !== 'duration' || x.v.working) return false; const [u, p] = span(x.v); const t = low((x.side === 'en' ? ar : en).text); return u === 'm' && PERIODS.some(([m, re]) => m === p && re.test(t)); };
  const twinDate = (x) => x.v.hijri && (x.side === 'en' ? E : A).some((v) => v.type === 'date' && !v.hijri && v.at === x.v.at && (x.side === 'en' ? usedE : usedA).has(v));
  return { same, differ, one: one.filter((x) => !(x.cls === 'duration' && softs.length) && !rest(x) && !twinDate(x) && !twinPeriod(x)), values: E.length + A.length };
}
