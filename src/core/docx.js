// Reads .docx: paragraphs, tables, right-to-left text, automatic numbers, tracked changes (accepted text only),
// headers, footers and footnotes. walkPart() also returns the place of every piece of text in the XML,
// which the writer uses to change one run.

import { openZip, ReadError, LIMITS } from './zip.js';
import { parseXml, kid, kids, walk, XmlError } from './xml.js';
import { langOf } from './lang.js';

const on = (node) => !!node && !['0', 'false', 'off', 'none'].includes(String(node.attrs['w:val'] ?? '1').toLowerCase());

function normalisePrefix(root, src) {
  // Word, LibreOffice and python-docx all use "w". Another prefix is rare; then the names are mapped to "w:".
  for (const [k, v] of Object.entries(root.attrs)) {
    if (!k.startsWith('xmlns:') || !/wordprocessingml\/(2006\/)?main$/.test(v)) continue;
    const p = k.slice(6);
    if (p === 'w') return;
    for (const n of walk(root)) {
      if (n.name.startsWith(p + ':')) n.name = 'w:' + n.name.slice(p.length + 1);
      if (n.attrs) for (const a of Object.keys(n.attrs)) if (a.startsWith(p + ':')) n.attrs['w:' + a.slice(p.length + 1)] = n.attrs[a];
    }
    return;
  }
}

export function parsePart(src) {
  try {
    const root = parseXml(src);
    normalisePrefix(root, src);
    return root;
  } catch (e) {
    if (e instanceof XmlError) throw new ReadError('damaged', 'The file is damaged: its text cannot be read (' + e.message + ').');
    throw e;
  }
}

const roman = (n) => {
  let s = '';
  for (const [v, t] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (n >= v) { s += t; n -= v; }
  return s;
};
const letter = (n) => String.fromCharCode(97 + ((n - 1) % 26)).repeat(Math.floor((n - 1) / 26) + 1);
function counterText(n, fmt) {
  switch (fmt) {
    case 'lowerLetter': return letter(n);
    case 'upperLetter': return letter(n).toUpperCase();
    case 'lowerRoman': return roman(n);
    case 'upperRoman': return roman(n).toUpperCase();
    case 'decimalZero': return String(n).padStart(2, '0');
    default: return String(n);
  }
}

export function readNumbering(numbering, styles) {
  const abs = {};
  const nums = {};
  const byStyle = {};
  const headings = {};
  if (numbering) {
    for (const a of kids(numbering, 'w:abstractNum')) {
      const levels = {};
      for (const l of kids(a, 'w:lvl')) {
        levels[l.attrs['w:ilvl']] = {
          start: Number(kid(l, 'w:start')?.attrs['w:val'] ?? 1),
          fmt: kid(l, 'w:numFmt')?.attrs['w:val'] ?? 'decimal',
          text: kid(l, 'w:lvlText')?.attrs['w:val'] ?? '',
        };
      }
      abs[a.attrs['w:abstractNumId']] = levels;
    }
    for (const x of kids(numbering, 'w:num')) {
      const starts = {};
      for (const o of kids(x, 'w:lvlOverride')) {
        const s = kid(o, 'w:startOverride');
        if (s) starts[o.attrs['w:ilvl']] = Number(s.attrs['w:val']);
      }
      nums[x.attrs['w:numId']] = { abs: kid(x, 'w:abstractNumId')?.attrs['w:val'], starts };
    }
  }
  if (styles) {
    const raw = {};
    for (const s of kids(styles, 'w:style')) {
      const pPr = kid(s, 'w:pPr');
      const np = kid(pPr, 'w:numPr');
      raw[s.attrs['w:styleId']] = {
        name: kid(s, 'w:name')?.attrs['w:val'] ?? '',
        based: kid(s, 'w:basedOn')?.attrs['w:val'],
        num: np ? { id: kid(np, 'w:numId')?.attrs['w:val'], lvl: kid(np, 'w:ilvl')?.attrs['w:val'] ?? '0' } : null,
        outline: kid(pPr, 'w:outlineLvl')?.attrs['w:val'],
      };
    }
    for (const id of Object.keys(raw)) {
      let s = raw[id];
      for (let hops = 0; s && hops < 12; hops++) {
        if (s.num?.id && !byStyle[id]) byStyle[id] = s.num;
        const h = /^heading (\d)/i.exec(s.name);
        if (h && !headings[id]) headings[id] = Number(h[1]);
        if (/^title$/i.test(s.name)) headings[id] = headings[id] ?? 0.5;
        s = raw[s.based];
      }
    }
  }
  const counts = {};
  function label(numId, lvl) {
    const n = nums[numId];
    const levels = n && abs[n.abs];
    const L = levels && levels[lvl];
    if (!L) return null;
    const key = n.abs;
    const c = (counts[key] ||= {});
    if (n.starts[lvl] !== undefined && !(counts['o' + numId] ||= {})[lvl]) {
      counts['o' + numId][lvl] = true;
      c[lvl] = n.starts[lvl];
    } else c[lvl] = c[lvl] === undefined ? L.start : c[lvl] + 1;
    for (const k of Object.keys(c)) if (Number(k) > Number(lvl)) delete c[k];
    if (L.fmt === 'bullet' || L.fmt === 'none') return null;
    return L.text.replace(/%(\d)/g, (_, d) => {
      const k = Number(d) - 1;
      const at = levels[k];
      return at ? counterText(c[k] ?? at.start, at.fmt) : '';
    }).trim().replace(/[.)]$/, '').replace(/^\(/, '') || null;
  }
  return { label, byStyle, headings };
}

// Collects the text of one paragraph. Returns { text, segs, ... }.
function readParagraph(p, ctx) {
  const out = { text: '', segs: [], struck: 0, bold: 0, rtl: 0 };
  let field = 0;
  let inInstr = false;
  const add = (t, seg) => {
    if (!t) return;
    if (seg) out.segs.push({ s: out.text.length, e: out.text.length + t.length, ...seg });
    out.text += t;
  };
  function run(r, trail) {
    const pr = kid(r, 'w:rPr');
    if (on(kid(pr, 'w:vanish')) ) { ctx.hidden++; return; }
    const before = out.text.length;
    for (const k of r.kids) {
      switch (k.name) {
        case 'w:fldChar': {
          const t = k.attrs['w:fldCharType'];
          if (t === 'begin') { field++; inInstr = true; } else if (t === 'separate') inInstr = false; else if (t === 'end') { field = Math.max(0, field - 1); inInstr = false; }
          break;
        }
        case 'w:t':
          if (!inInstr) add(k.kids.map((x) => x.text).join(''), { run: r, t: k, trail });
          break;
        case 'w:tab': case 'w:ptab': add('\t'); break;
        case 'w:br': case 'w:cr': add('\n'); break;
        case 'w:noBreakHyphen': add('-'); break;
        case 'w:drawing': case 'w:pict': case 'w:object': case 'mc:AlternateContent': ctx.shapes.push(k); break;
        default:
      }
    }
    const len = out.text.length - before;
    if (on(kid(pr, 'w:strike')) || on(kid(pr, 'w:dstrike'))) out.struck += len;
    if (on(kid(pr, 'w:b')) || on(kid(pr, 'w:bCs'))) out.bold += len;
    if (on(kid(pr, 'w:rtl'))) out.rtl += len;
  }
  function inner(node, trail) {
    for (const k of node.kids) {
      switch (k.name) {
        case 'w:r': run(k, trail); break;
        case 'w:del': case 'w:moveFrom': ctx.deleted++; break;
        case 'w:ins': case 'w:moveTo': ctx.inserted++; inner(k, [...trail, k]); break;
        case 'w:hyperlink': case 'w:smartTag': case 'w:sdt': case 'w:sdtContent': case 'w:fldSimple':
        case 'w:customXml': case 'w:dir': case 'w:bdo': inner(k, [...trail, k]); break;
        default:
      }
    }
  }
  inner(p, []);
  return out;
}

// Walks one part (document, header, footer, footnotes).
export function walkPart(root, opts) {
  const { part = 'body', prefix = '', numbering = null, limits = LIMITS } = opts;
  const passages = [];
  const tables = [];
  const ctx = { deleted: 0, inserted: 0, hidden: 0, shapes: [], pictures: 0 };
  let pn = 0;
  let tn = 0;
  let carry = null;

  function paraInfo(p) {
    const pr = kid(p, 'w:pPr');
    const style = kid(pr, 'w:pStyle')?.attrs['w:val'] ?? null;
    const np = kid(pr, 'w:numPr');
    let num = null;
    const id = np ? kid(np, 'w:numId')?.attrs['w:val'] : numbering?.byStyle[style]?.id;
    const lvl = np ? kid(np, 'w:ilvl')?.attrs['w:val'] ?? '0' : numbering?.byStyle[style]?.lvl;
    const markGone = !!kid(kid(pr, 'w:rPr'), 'w:del');
    if (numbering && id && id !== '0' && !markGone) num = numbering.label(id, lvl ?? '0');
    return { style, num, markGone, bidi: on(kid(pr, 'w:bidi')), heading: numbering?.headings[style] ?? null };
  }

  function takeParagraph(p) {
    const info = paraInfo(p);
    const got = readParagraph(p, ctx);
    got.segs.forEach((s) => { s.p = p; });
    if (carry) {
      got.segs = [...carry.segs, ...got.segs.map((s) => ({ ...s, s: s.s + carry.text.length, e: s.e + carry.text.length }))];
      got.text = carry.text + got.text;
      carry = null;
    }
    if (info.markGone) { carry = got; return null; }
    return { ...got, ...info };
  }

  function push(id, label, parts, extra = {}) {
    let text = '';
    const segs = [];
    const marks = [];
    let struck = 0;
    let bold = 0;
    let rtl = 0;
    parts.forEach((x, i) => {
      if (i) text += '\n';
      for (const s of x.segs) segs.push({ ...s, s: s.s + text.length, e: s.e + text.length, line: i });
      if (x.num) marks.push({ at: text.length, num: x.num });
      text += x.text;
      struck += x.struck; bold += x.bold; rtl += x.bidi || x.rtl ? 1 : 0;
    });
    const solid = text.replace(/\s/g, '').length;
    const lang = langOf(text);
    const g = { id, label, text, lang, dir: rtl > parts.length / 2 || lang === 'ar' ? 'rtl' : 'ltr', part, segs, ...extra };
    if (marks.length) g.marks = marks;
    if (solid && struck >= solid) g.strike = true;
    if (solid && bold >= solid * 0.8) g.bold = true;
    if (passages.length >= limits.passages) throw new ReadError('too-big', 'The file has too many paragraphs.');
    passages.push(g);
    return g;
  }

  function table(tbl) {
    const t = { id: `${prefix}t${++tn}`, part, rows: [], cols: 0 };
    tables.push(t);
    const nested = [];
    const collectRows = (node) => node.kids.flatMap((k) => (k.name === 'w:tr' ? [k]
      : ['w:sdt', 'w:sdtContent', 'w:ins', 'w:customXml'].includes(k.name) ? collectRows(k) : []));
    let r = 0;
    for (const tr of collectRows(tbl)) {
      if (kid(kid(tr, 'w:trPr'), 'w:del')) { ctx.deleted++; continue; }
      r++;
      const row = [];
      let c = Number(kid(kid(tr, 'w:trPr'), 'w:gridBefore')?.attrs['w:val'] ?? 0);
      for (let i = 0; i < c; i++) row.push(null);
      const collectCells = (node) => node.kids.flatMap((k) => (k.name === 'w:tc' ? [k]
        : ['w:sdt', 'w:sdtContent', 'w:customXml'].includes(k.name) ? collectCells(k) : []));
      for (const tc of collectCells(tr)) {
        const pr = kid(tc, 'w:tcPr');
        const span = Math.min(60, Number(kid(pr, 'w:gridSpan')?.attrs['w:val'] ?? 1) || 1);
        const vm = kid(pr, 'w:vMerge');
        const merged = vm && vm.attrs['w:val'] !== 'restart';
        const parts = [];
        const inCell = (node) => {
          for (const k of node.kids) {
            if (k.name === 'w:p') { const x = takeParagraph(k); if (x) parts.push(x); }
            else if (k.name === 'w:tbl') nested.push(k);
            else if (['w:sdt', 'w:sdtContent', 'w:customXml', 'w:ins'].includes(k.name)) inCell(k);
          }
        };
        inCell(tc);
        if (carry) { parts.push({ ...carry, num: null }); carry = null; }
        while (parts.length > 1 && !parts[parts.length - 1].text.trim()) parts.pop();
        c++;
        const id = `${t.id}.r${r}.c${c}`;
        const g = push(id, `${where}table ${tn0(t)}, row ${r}, column ${c}`, parts, { table: t.id, r, c });
        if (merged) g.merged = true;
        if (span > 1) g.span = span;
        row.push(id);
        for (let i = 1; i < span; i++) { row.push(null); c++; }
      }
      t.cols = Math.max(t.cols, row.length);
      t.rows.push(row);
    }
    nested.forEach(table);
  }
  const tn0 = (t) => t.id.replace(/^.*t/, '');
  const where = part === 'body' ? '' : part + ', ';

  function block(node) {
    for (const k of node.kids) {
      if (k.name === 'w:p') {
        const x = takeParagraph(k);
        if (!x) continue;
        pn++;
        if (x.text.trim()) {
          const extra = {};
          if (x.num) extra.num = x.num;
          if (x.heading) extra.heading = x.heading;
          push(`${prefix}p${pn}`, `${where}paragraph ${pn}`, [x], extra);
        }
        flushShapes();
      } else if (k.name === 'w:tbl') { table(k); flushShapes(); }
      else if (['w:sdt', 'w:sdtContent', 'w:customXml', 'w:ins', 'w:moveTo', 'w:footnote', 'w:endnote', 'w:body'].includes(k.name)) block(k);
    }
  }

  // Text boxes: read once (Word stores the same box twice, new and old style). Pictures are counted.
  function flushShapes() {
    const list = ctx.shapes.splice(0);
    for (const s of list) {
      let src = s;
      if (s.name === 'mc:AlternateContent') src = kid(s, 'mc:Choice') || kid(s, 'mc:Fallback') || s;
      let box = false;
      for (const n of walk(src)) if (n.name === 'w:txbxContent') { box = true; block(n); }
      if (!box) for (const n of walk(src)) if (n.name === 'pic:pic' || n.name === 'v:imagedata') { ctx.pictures++; break; }
    }
  }

  block(root);
  if (carry && carry.text.trim()) { pn++; push(`${prefix}p${pn}`, `${where}paragraph ${pn}`, [{ ...carry, num: null }]); }
  return { passages, tables, ctx };
}

function relTarget(base, target) {
  if (target.startsWith('/')) return target.slice(1);
  const out = base.split('/').slice(0, -1);
  for (const s of target.split('/')) if (s === '..') out.pop(); else if (s !== '.') out.push(s);
  return out.join('/');
}

export async function readRels(zip, part) {
  const i = part.lastIndexOf('/');
  const src = await zip.text(`${part.slice(0, i + 1)}_rels/${part.slice(i + 1)}.rels`);
  if (!src) return [];
  return kids(parsePart(src), 'Relationship').filter((r) => r.attrs.TargetMode !== 'External')
    .map((r) => ({ id: r.attrs.Id, type: String(r.attrs.Type).split('/').pop(), target: relTarget(part, r.attrs.Target || '') }));
}

export async function mainPart(zip, fallback) {
  const src = await zip.text('_rels/.rels');
  if (src) {
    const r = kids(parsePart(src), 'Relationship').find((x) => /\/officeDocument$/.test(x.attrs.Type));
    if (r) return relTarget('x', r.attrs.Target);
  }
  return fallback;
}

// All text parts of the package, in reading order. Used by the reader and by the writer.
export async function walkDocx(zip, limits = LIMITS) {
  const main = await mainPart(zip, 'word/document.xml');
  const src = await zip.text(main);
  if (!src) throw new ReadError('not-word', 'The file does not contain a Word document.');
  const rels = await readRels(zip, main);
  const partOf = async (type) => { const r = rels.find((x) => x.type === type); const t = r && (await zip.text(r.target)); return t ? parsePart(t) : null; };
  const numbering = readNumbering(await partOf('numbering'), await partOf('styles'));
  const root = parsePart(src);
  const parts = [{ name: main, src, root, ...walkPart(root, { numbering, limits }) }];
  for (const [type, label, prefix] of [['header', 'header', 'h'], ['footer', 'footer', 'f'], ['footnotes', 'footnote', 'n'], ['endnotes', 'endnote', 'e']]) {
    let i = 0;
    const seen = new Set();
    for (const r of rels.filter((x) => x.type === type)) {
      const t = await zip.text(r.target);
      if (!t) continue;
      const rt = parsePart(t);
      const got = walkPart(rt, { part: label, prefix: `${prefix}${++i}.`, numbering, limits });
      const sig = got.passages.map((x) => x.text).join('\n');
      if (!sig.trim() || seen.has(sig)) continue;
      seen.add(sig);
      parts.push({ name: r.target, src: t, root: rt, ...got });
    }
  }
  return { main, parts };
}

export async function readDocx(bytes, limits) {
  const zip = await openZip(bytes, limits);
  const { parts } = await walkDocx(zip, { ...LIMITS, ...limits });
  const notes = [];
  const sum = (k) => parts.reduce((s, x) => s + x.ctx[k], 0);
  if (sum('deleted')) notes.push('Tracked changes: text marked as deleted was left out, inserted text was read.');
  else if (sum('inserted')) notes.push('Tracked changes: inserted text was read.');
  if (sum('hidden')) notes.push('The file has hidden text. It was not read.');
  if (sum('pictures')) notes.push(`The file has ${sum('pictures')} picture${sum('pictures') > 1 ? 's' : ''}. Text inside pictures was not read.`);
  const passages = parts.flatMap((x) => x.passages.map(({ segs, ...g }) => g));
  if (!passages.some((g) => g.text.trim())) throw new ReadError('no-text', 'No text was found in the file. It may be a scan.');
  return { passages, tables: parts.flatMap((x) => x.tables), notes };
}
