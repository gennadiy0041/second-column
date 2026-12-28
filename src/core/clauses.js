// Clauses of a bilingual document and their pairs, without a model: by table row and by clause number.
// Also the comparison of every value in two paired texts.

import { passageOf } from './read.js';
import { normal } from './normal.js';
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
  if (/^\s*(?:%|per ?cent|days?|months?|years?|يوم|ايام|شهر|سنه)/.test(n.slice(m[0].length))) return null;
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

const longEnough = (p) => normal(p.text).n.replace(/[^\p{L}]/gu, '').length >= 20;
const flip = (n) => n.split('.').reverse().join('.');

function byNumber(E, A) {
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

// Returns { pairs, enAlone, arAlone, uneven, how }
export function pairClauses(doc, other = null) {
  const out = { pairs: [], enAlone: [], arAlone: [], uneven: [], how: null };
  if (other) {
    // Two files, one in each language
    const E = doc.passages.filter((g) => g.part === 'body' && !gridCell(doc, g)).flatMap(partsOf).filter((p) => p.lang === 'en').map((p) => ({ ...p, file: doc.file }));
    const A = other.passages.filter((g) => g.part === 'body' && !gridCell(other, g)).flatMap(partsOf).filter((p) => p.lang === 'ar').map((p) => ({ ...p, file: other.file }));
    return loose(E, A, out);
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
        for (const p of pe) if (longEnough(p) || p.num) out.enAlone.push(tag(p));
        for (const p of pa) if (longEnough(p) || p.num) out.arAlone.push(tag(p));
        return;
      }
      const ne = pe.filter((p) => p.num).length;
      const na = pa.filter((p) => p.num).length;
      if (ne && na) {
        const got = byNumber(pe, pa);
        const re = got.enAlone.filter((p) => p.num);
        const ra = got.arAlone.filter((p) => p.num);
        if (re.length && re.length === ra.length) re.forEach((p, i) => got.pairs.push({ en: p, ar: ra[i], how: 'order' }));
        else { out.enAlone.push(...re.filter(longEnough).map(tag)); out.arAlone.push(...ra.filter(longEnough).map(tag)); }
        for (const x of got.pairs) out.pairs.push({ en: tag(x.en), ar: tag(x.ar), how: x.how, row: r + 1 });
        const ue = got.enAlone.filter((p) => !p.num);
        const ua = got.arAlone.filter((p) => !p.num);
        if (ue.length && ua.length) out.pairs.push({ en: tag(join(E, ue)), ar: tag(join(A, ua)), how: 'row', row: r + 1 });
      } else {
        const x = { en: tag(join(E, pe)), ar: tag(join(A, pa)), how: 'row', row: r + 1 };
        out.pairs.push(x);
        if (pe.filter(longEnough).length !== pa.filter(longEnough).length) out.uneven.push(x);
      }
    });
  }
  if (tables) { out.how = 'table'; return out; }
  const P = doc.passages.filter((g) => g.part === 'body' && !gridCell(doc, g)).flatMap(partsOf).map((p) => ({ ...p, file: doc.file }));
  return loose(P.filter((p) => p.lang === 'en'), P.filter((p) => p.lang === 'ar'), out, P);
}

function gridCell(doc, g) {
  if (!g.table) return false;
  const s = doc.sections?.find((x) => x.table === g.table);
  return !!s && s.kind !== 'other';
}

// Paragraphs outside a table: by number, else one after the other.
function loose(E, A, out, all = null) {
  const ne = E.filter((p) => p.num).length;
  const na = A.filter((p) => p.num).length;
  if (ne >= 2 && na >= 2) {
    const got = byNumber(E.filter((p) => p.num), A.filter((p) => p.num));
    out.how = 'number';
    out.pairs = got.pairs;
    // Without a table the numbers must agree well before a missing one means something.
    const good = got.pairs.length >= Math.max(2, Math.min(ne, na) * 0.6);
    if (good) { out.enAlone = got.enAlone.filter(longEnough); out.arAlone = got.arAlone.filter(longEnough); } else { out.how = 'none'; out.pairs = []; }
    return out;
  }
  if (all) {
    const long = all.filter(longEnough);
    let alt = 0;
    const pairs = [];
    for (let i = 0; i + 1 < long.length; i++) if (long[i].lang === 'en' && long[i + 1].lang === 'ar') { alt++; pairs.push({ en: long[i], ar: long[i + 1], how: 'order' }); i++; }
    if (alt && alt * 2 >= long.length * 0.8) { out.how = 'order'; out.pairs = pairs; return out; }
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
const numbers = (v) => [v.value, ...(v.alts && v.type !== 'date' ? v.alts : []), ...(v.twin ? [v.twin.value] : [])];
const codeKey = (c) => normal(c).n.toUpperCase().replace(/[^A-Z0-9\u0621-\u064A]/g, '');

function match(a, b) {
  if (a.type === 'date' || b.type === 'date') return a.type === b.type && !a.partial && !b.partial && ['same', 'day-first'].includes(compareDates(a, b));
  if (a.type === 'code' || b.type === 'code') return a.type === b.type && codeKey(a.code) === codeKey(b.code);
  if (a.type === 'duration' && b.type === 'duration') { const [u, x] = span(a); const [w, y] = span(b); return u === w && Math.abs(x - y) < 1e-9 && !!a.working === !!b.working; }
  const hit = numbers(a).some((x) => numbers(b).some((y) => Math.abs(x - y) < 0.005));
  if (!hit) return false;
  if (a.type === b.type) return a.type !== 'money' || !a.currency || !b.currency || a.currency === b.currency;
  // One side can leave out the unit: "40 units" and "40".
  return a.type === 'number' || b.type === 'number';
}

// Compares all values. Returns { same: [[a, b]], differ: [{ a, b, cls, why }], one: [{ v, side, cls }], left: number of small words not compared }
export function compareValues(en, ar, { order = null } = {}) {
  const take = (p) => findValues(p.text).filter((v) => CLASS[v.type]).map((v) => ({ ...(v.type === 'date' ? resolve(v, order) : v), s: v.s + p.s, e: v.e + p.s }));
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
    const n = Math.min(x.length, y.length);
    for (let i = 0; i < n; i++) {
      const a = x[i];
      const b = y[i];
      let why = 'value';
      if (cls === 'date' && compareDates(a, b) === 'unclear') why = 'unclear';
      if (cls === 'money' && Math.abs(a.value - b.value) < 0.005) why = 'currency';
      if (cls === 'duration') { const [u, p] = span(a); const [w, q] = span(b); if (u === w && p === q) why = 'working'; else if (u !== w && Math.abs((u === 'm' ? p * 30 : p) - (w === 'm' ? q * 30 : q)) <= 2 + p / 6) why = 'unit'; }
      differ.push({ a, b, cls, why, sure: x.length === y.length });
      LE.splice(LE.indexOf(a), 1);
      LA.splice(LA.indexOf(b), 1);
    }
    for (const v of x.slice(n)) if (LE.includes(v) && cls !== 'number') { one.push({ v, side: 'en', cls }); }
    for (const v of y.slice(n)) if (LA.includes(v) && cls !== 'number') { one.push({ v, side: 'ar', cls }); }
  }
  // A duration written as one word on the other side: "one month" and شهر
  const softs = [...E, ...A].filter((v) => v.soft && !usedE.has(v) && !usedA.has(v));
  return { same, differ, one: one.filter((x) => !(x.cls === 'duration' && softs.length)), values: E.length + A.length };
}
