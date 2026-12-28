// Reads .xlsx: every sheet as one table. Numbers keep their value, dates are recognised by the cell style,
// formulas are kept as text next to the value that was saved with the file.

import { openZip, ReadError, LIMITS } from './zip.js';
import { kid, kids, textOf } from './xml.js';
import { parsePart, readRels, mainPart } from './docx.js';
import { langOf } from './lang.js';
import { evaluate } from './formula.js';

export function colName(n) {
  let s = '';
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
export function cellRef(ref) {
  const m = /^\$?([A-Z]{1,3})\$?(\d{1,7})$/.exec(ref || '');
  if (!m) return null;
  let c = 0;
  for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64;
  return { c, r: Number(m[2]) };
}

const BUILTIN = { 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%', 14: 'dd/mm/yyyy', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 22: 'dd/mm/yyyy hh:mm', 37: '#,##0', 38: '#,##0', 39: '#,##0.00', 40: '#,##0.00', 44: '#,##0.00' };
const bare = (fmt) => fmt.replace(/"[^"]*"/g, '').replace(/\\./g, '').replace(/\[(?!\$)[^\]]*\]/g, '').replace(/\[\$[^\]]*\]/g, '').replace(/_./g, '').replace(/\*./g, '');
const isDateFmt = (id, fmt) => (id >= 14 && id <= 17) || id === 22 || (id >= 27 && id <= 36) || (id >= 50 && id <= 58)
  || (!!fmt && /[dy]|m{3}/i.test(bare(fmt)) && !/[#0]/.test(bare(fmt).replace(/0+$/, '')) && !/general/i.test(fmt));

export function serialToIso(n, d1904 = false) {
  if (!(n >= 1 && n < 2958466)) return null;
  // Excel counts a 29 February 1900 that never was.
  const days = Math.floor(n) + (d1904 ? 1462 : 0);
  return new Date(Date.UTC(1899, 11, 30) + (days < 60 ? days + 1 : days) * 864e5).toISOString().slice(0, 10);
}

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const group = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export function formatNumber(v, fmt) {
  const plain = () => String(Number(v.toPrecision(15)));
  if (!fmt || /^general$/i.test(fmt) || fmt === '@') return plain();
  const sections = fmt.split(';');
  const f = v < 0 && sections[1] ? sections[1] : sections[0];
  const b = bare(f);
  if (!/[0#?]/.test(b)) return plain();
  const pct = b.includes('%');
  const dec = (/\.([0#?]+)/.exec(b)?.[1] ?? '').length;
  let x = Math.abs(v) * (pct ? 100 : 1);
  if (/[0#],+(?![0#])/.test(b)) x /= 1000 ** /[0#](,+)(?![0#])/.exec(b)[1].length;
  let s = (Math.round((x + Number.EPSILON) * 10 ** dec) / 10 ** dec).toFixed(dec);
  if (/[#0],[#0]/.test(b)) { const [i, d] = s.split('.'); s = group(i) + (d ? '.' + d : ''); }
  const neg = v < 0 ? (sections[1] && f.includes('(') ? ['(', ')'] : ['-', '']) : ['', ''];
  const lit = [...f.matchAll(/"([^"]*)"|\[\$([^\]-]*)[^\]]*\]/g)].map((m) => ({ t: (m[1] ?? m[2]).trim(), at: m.index })).filter((m) => m.t);
  const first = f.search(/[0#?]/);
  const pre = lit.filter((m) => m.at < first).map((m) => m.t).join(' ');
  const post = lit.filter((m) => m.at > first).map((m) => m.t).join(' ');
  return `${pre ? pre + ' ' : ''}${neg[0]}${s}${pct ? '%' : ''}${neg[1]}${post ? ' ' + post : ''}`;
}

function formatDate(iso, fmt) {
  const [y, m, d] = iso.split('-').map(Number);
  const f = bare(fmt || '').toLowerCase().replace(/(h+[:.]mm|\[h\]|:ss|am\/pm|a\/p|@|;.*)/g, '').trim();
  const p2 = (x) => String(x).padStart(2, '0');
  if (!/[dy]/.test(f)) return `${d} ${MON[m - 1]} ${y}`;
  return f.replace(/yyyy|yy|mmmm|mmm|mm|m|dddd,?|ddd,?|dd|d/g, (t) => ({
    yyyy: y, yy: p2(y % 100), mmmm: MON[m - 1], mmm: MON[m - 1].slice(0, 3), mm: p2(m), m, dd: p2(d), d,
  }[t] ?? '')).replace(/\\/g, '').trim();
}

export async function readXlsx(bytes, limits) {
  const L = { ...LIMITS, ...limits };
  const zip = await openZip(bytes, L);
  const main = await mainPart(zip, 'xl/workbook.xml');
  const src = await zip.text(main);
  if (!src) throw new ReadError('not-excel', 'The file does not contain an Excel workbook.');
  const wb = parsePart(src);
  if (!kid(wb, 'sheets')) throw new ReadError('not-excel', 'The file does not contain an Excel workbook.');
  const rels = await readRels(zip, main);
  const part = async (type) => { const r = rels.find((x) => x.type === type); const t = r && (await zip.text(r.target)); return t ? parsePart(t) : null; };
  const d1904 = ['1', 'true'].includes(kid(wb, 'workbookPr')?.attrs.date1904);

  const sst = await part('sharedStrings');
  const si = sst ? kids(sst, 'si').map(richText) : [];
  const st = await part('styles');
  const custom = {};
  for (const f of kids(kid(st, 'numFmts'), 'numFmt')) custom[f.attrs.numFmtId] = f.attrs.formatCode;
  const fonts = kids(kid(st, 'fonts'), 'font').map((f) => ({ strike: !!kid(f, 'strike') && kid(f, 'strike').attrs.val !== '0', bold: !!kid(f, 'b') && kid(f, 'b').attrs.val !== '0' }));
  const xfs = kids(kid(st, 'cellXfs'), 'xf').map((x) => {
    const id = Number(x.attrs.numFmtId || 0);
    const fmt = custom[id] ?? BUILTIN[id] ?? 'General';
    return { fmt, date: isDateFmt(id, custom[id]), ...(fonts[Number(x.attrs.fontId || 0)] || {}) };
  });

  const passages = [];
  const tables = [];
  const notes = [];
  let cells = 0;
  let noCache = 0;
  for (const s of kids(kid(wb, 'sheets'), 'sheet')) {
    const name = s.attrs.name;
    const rel = rels.find((r) => r.id === (s.attrs['r:id'] ?? Object.entries(s.attrs).find(([k]) => k.endsWith(':id'))?.[1]));
    if (!rel || rel.type !== 'worksheet') { notes.push(`Sheet "${name}" is not a table and was not read.`); continue; }
    const xml = await zip.text(rel.target);
    if (!xml) continue;
    const sheet = parsePart(xml);
    const hidden = s.attrs.state && s.attrs.state !== 'visible';
    if (hidden) notes.push(`Sheet "${name}" is hidden in Excel. It was read.`);
    const rows = new Map();
    const shared = {};
    let maxC = 0;
    let lastR = 0;
    let hiddenRows = 0;
    for (const row of kids(kid(sheet, 'sheetData'), 'row')) {
      const r = Number(row.attrs.r || lastR + 1);
      lastR = r;
      let lastC = 0;
      if (row.attrs.hidden === '1') hiddenRows++;
      for (const c of kids(row, 'c')) {
        const ref = cellRef(c.attrs.r) || { r, c: lastC + 1 };
        lastC = ref.c;
        const x = xfs[Number(c.attrs.s || 0)] || { fmt: 'General' };
        const v = kid(c, 'v');
        const f = kid(c, 'f');
        const type = c.attrs.t || 'n';
        const raw = v ? textOf(v) : '';
        let text = '';
        const extra = {};
        if (type === 's') text = si[Number(raw)] ?? '';
        else if (type === 'inlineStr') text = richText(kid(c, 'is'));
        else if (type === 'str') text = raw;
        else if (type === 'b') text = raw === '1' ? 'TRUE' : 'FALSE';
        else if (type === 'e') { text = raw; extra.error = true; }
        else if (type === 'd') { text = raw.slice(0, 10); extra.date = text; }
        else if (raw !== '' && Number.isFinite(Number(raw))) {
          const n = Number(raw);
          const iso = x.date ? serialToIso(n, d1904) : null;
          if (iso) { extra.date = iso; extra.serial = n; text = formatDate(iso, x.fmt); }
          else { extra.value = n; text = formatNumber(n, x.fmt); if (/%/.test(bare(x.fmt))) extra.percent = true; }
        }
        if (f) {
          let formula = textOf(f);
          if (f.attrs.t === 'shared') {
            if (formula) shared[f.attrs.si] = { formula, at: c.attrs.r };
            else if (shared[f.attrs.si]) formula = shiftFormula(shared[f.attrs.si].formula, cellRef(shared[f.attrs.si].at), ref);
          }
          extra.formula = '=' + formula;
          if (!v || raw === '') { noCache++; extra.noValue = true; extra.fmt = x.fmt; extra.asDate = x.date; }
        }
        if (!text && !f) continue;
        if (++cells > L.cells) throw new ReadError('too-big', 'The workbook has too many cells.');
        const lang = langOf(text);
        const a1 = colName(ref.c) + ref.r;
        const g = { id: `${name}!${a1}`, label: `sheet "${name}", cell ${a1}`, text, lang, dir: lang === 'ar' ? 'rtl' : 'ltr', part: 'body', table: name, sheet: name, r: ref.r, c: ref.c, ...extra };
        if (x.strike) g.strike = true;
        if (x.bold) g.bold = true;
        if (row.attrs.hidden === '1') g.hidden = true;
        if (!rows.has(ref.r)) rows.set(ref.r, new Map());
        rows.get(ref.r).set(ref.c, g);
        maxC = Math.max(maxC, ref.c);
      }
    }
    if (hiddenRows) notes.push(`Sheet "${name}" has ${hiddenRows} hidden row${hiddenRows > 1 ? 's' : ''}. They were read.`);
    const list = [...rows.keys()].sort((a, b) => a - b);
    const t = { id: name, part: 'body', sheet: name, rows: [], rowNo: [], cols: maxC };
    for (const r of list) {
      const m = rows.get(r);
      const line = [];
      for (let c = 1; c <= maxC; c++) line.push(m.get(c)?.id ?? null);
      for (const c of [...m.keys()].sort((a, b) => a - b)) passages.push(m.get(c));
      t.rows.push(line);
      t.rowNo.push(r);
    }
    if (list.length) tables.push(t);
  }
  if (noCache) {
    const left = fillFormulas(passages);
    if (left < noCache) notes.push(`${noCache - left} formula${noCache - left > 1 ? 's were' : ' was'} saved without a result. The agent calculated ${noCache - left > 1 ? 'them' : 'it'}.`);
    if (left) notes.push(`${left} formula${left > 1 ? 's have' : ' has'} no saved result and could not be calculated here. Open the file in Excel, save it, and add it again.`);
  }
  if (!passages.length) throw new ReadError('no-text', 'The workbook is empty.');
  return { passages, tables, notes };
}

// Calculates simple formulas that were saved without a result. Returns how many are left without one.
function fillFormulas(passages) {
  const cell = new Map(passages.map((g) => [g.id, g]));
  const busy = new Set();
  const get = (sheet, a1) => {
    const g = cell.get(`${sheet}!${a1}`);
    if (!g) return null;
    if (g.noValue) {
      if (busy.has(g.id)) throw new Error('circle');
      busy.add(g.id);
      const v = evaluate(g.formula, g.sheet, get);
      busy.delete(g.id);
      if (v !== null) {
        const iso = g.asDate ? serialToIso(v) : null;
        if (iso) { g.date = iso; g.serial = v; g.text = formatDate(iso, g.fmt); } else { g.value = Math.round(v * 1e8) / 1e8; g.text = formatNumber(g.value, g.fmt); if (/%/.test(bare(g.fmt))) g.percent = true; }
        g.computed = true;
        delete g.noValue;
      }
    }
    return g.value ?? g.serial ?? (g.text || null);
  };
  let left = 0;
  for (const g of passages) {
    if (g.noValue) { try { get(g.sheet, colName(g.c) + g.r); } catch { /* stays without a value */ } }
    if (g.noValue) left++;
    delete g.fmt;
    delete g.asDate;
  }
  return left;
}

function richText(node) {
  if (!node) return '';
  let out = '';
  for (const k of node.kids) {
    if (k.name === 't') out += textOf(k);
    else if (k.name === 'r') out += kids(k, 't').map(textOf).join('');
  }
  return out;
}

function shiftFormula(f, from, to) {
  if (!from || !to) return f;
  return f.replace(/("[^"]*")|(\$?)\b([A-Z]{1,3})(\$?)(\d{1,7})\b(?!\()/g, (all, str, ac, col, ar, row) => {
    if (str) return str;
    const p = cellRef(col + row);
    return `${ac}${ac ? col : colName(Math.max(1, p.c + to.c - from.c))}${ar}${ar ? row : Math.max(1, p.r + to.r - from.r)}`;
  });
}
