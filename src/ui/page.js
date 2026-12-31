// Draws a document that the core has read as a page of paper, with marked passages and changed words.
//
// marks: [{ at, s, e, tone: 'conflict' | 'gap' | 'agree' | 'look' | 'open', end?: 'a' | 'b', here?: true }]   positions in passage.text
//                                    here: a person asked for this place, so the whole clause is lit: the paragraph, or the row with both languages
// edits: [{ at, s, e, old, done }]   done:false - s..e is the old text and `new` comes after it
//                                    done:true  - s..e is the new text and `old` stood there before

import { h } from './el.js';

const RANK = { conflict: 5, gap: 4, agree: 3, open: 2, look: 1 };
const FULL = 260; // blocks (paragraphs and table rows) that are drawn without gaps

export function blocksOf(doc) {
  const byId = new Map(doc.passages.map((g) => [g.id, g]));
  const tables = new Map(doc.tables.map((t) => [t.id, t]));
  const seen = new Set();
  const out = [];
  const put = (g) => {
    if (!g.table || !tables.has(g.table)) { out.push({ g, ids: [g.id] }); return; }
    if (seen.has(g.table)) return;
    seen.add(g.table);
    const t = tables.get(g.table);
    t.rows.forEach((ids, i) => out.push({ t, no: t.rowNo?.[i] ?? null, ids: ids.filter(Boolean), cells: ids.map((id) => (id ? byId.get(id) ?? null : null)) }));
  };
  for (const part of ['header', 'body', null]) for (const g of doc.passages) if (part ? (g.part ?? 'body') === part : !['header', 'body'].includes(g.part ?? 'body')) put(g);
  return out;
}

// Positions of the new words after the changes were written: earlier changes in a passage move the later ones.
export function writtenEdits(edits) {
  const out = [];
  for (const at of new Set(edits.map((e) => e.at))) {
    let move = 0;
    for (const e of edits.filter((x) => x.at === at).sort((a, b) => a.s - b.s)) {
      out.push({ at, s: e.s + move, e: e.s + move + e.new.length, old: e.old, new: e.new, done: true });
      move += e.new.length - e.old.length;
    }
  }
  return out;
}
export const plannedEdits = (edits) => edits.map((e) => ({ at: e.at, s: e.s, e: e.e, old: e.old, new: e.new, done: false }));

// "40" with "%" after it is one number for the eye and for the direction of the line: take the sign with it.
function whole(text, x) {
  const sign = /^\s?[%٪]/.exec(text.slice(x.e))?.[0];
  return sign && /\d$/.test(x.old) ? { ...x, e: x.e + sign.length, old: x.old + sign, new: x.new + sign } : x;
}

const isTitle = (line) => line.length < 60 && !/[.:;،؛]$/.test(line.trim());

export function fillText(el, g, marks = [], edits = []) {
  const text = g.text;
  const E = edits.map((x) => whole(text, x));
  const cuts = new Set([0, text.length]);
  for (const m of [...marks, ...E]) { cuts.add(Math.max(0, m.s)); cuts.add(Math.min(text.length, m.e)); }
  for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) { cuts.add(i); cuts.add(i + 1); }
  for (const n of g.marks ?? []) cuts.add(n.at);
  const at = [...cuts].sort((a, b) => a - b);
  const many = text.includes('\n');
  let line = null;
  const newLine = (from) => {
    const to = text.indexOf('\n', from);
    const words = text.slice(from, to < 0 ? undefined : to);
    line = h(many && from === 0 && isTitle(words) ? 'span.ln.ln-title' : 'span.ln');
    el.append(line);
  };
  newLine(0);
  for (let i = 0; i < at.length - 1; i++) {
    const [a, b] = [at[i], at[i + 1]];
    const bit = text.slice(a, b);
    if (bit === '\n') { newLine(b); continue; }
    const num = (g.marks ?? []).find((n) => n.at === a);
    if (num) line.append(h('span.num', null, `${num.num} `));
    const edit = E.find((x) => x.s <= a && b <= x.e);
    const mark = marks.filter((m) => m.s <= a && b <= m.e).sort((x, y) => RANK[y.tone] - RANK[x.tone] || (y.end ? 1 : 0) - (x.end ? 1 : 0))[0];
    const end = marks.find((m) => m.end && m.s <= a && b <= m.e)?.end;
    if (edit) {
      if (a !== edit.s) { if (edit.done) line.append(h('ins', { data: { edit: '' } }, bit)); continue; }
      line.append(h('del', null, edit.old), ' ', h('ins', { data: { edit: '', ...(end ? { end } : {}) } }, edit.done ? bit : edit.new));
    } else if (mark) line.append(h('mark', { class: `m-${mark.tone}`, data: end ? { end } : {} }, bit));
    else line.append(bit);
  }
  if (!text) line.append('\u00A0');
}

const letters = (n) => { let x = ''; for (let i = n; i > 0; i = Math.floor((i - 1) / 26)) x = String.fromCharCode(65 + ((i - 1) % 26)) + x; return x; };
const lang = (g) => (g.lang === 'ar' ? 'ar' : g.lang === 'en' ? 'en' : null);

export function drawDoc(doc, { marks = [], edits = [], max = FULL } = {}) {
  const root = h('div.doc', { class: `doc-${doc.kind}` });
  const by = (l) => { const m = new Map(); for (const x of l) { if (!m.has(x.at)) m.set(x.at, []); m.get(x.at).push(x); } return m; };
  const M = by(marks);
  const E = by(edits);
  const fill = (el, g) => { fillText(el, g, M.get(g.id), E.get(g.id)); return el; };
  const here = new Set(marks.filter((m) => m.here).map((m) => m.at));
  const attrs = (g) => ({ dir: g.dir, lang: lang(g), class: [g.bold && 'b', g.strike && 'struck', g.heading && 'head', g.lang === 'none' && 'n'].filter(Boolean).join(' ') || null });

  const blocks = blocksOf(doc);
  let show = null;
  if (blocks.length > max) {
    show = new Set(blocks.slice(0, Math.round(max / 2)).keys());
    blocks.forEach((b, i) => { if (b.ids.some((id) => M.has(id) || E.has(id))) for (let k = i - 12; k <= i + 12; k++) if (blocks[k]) show.add(k); });
  }

  let table = null; // { id, body }
  let gap = 0;
  const closeGap = () => { if (gap) { root.append(h('p.gap', null, `${gap} more ${gap === 1 ? 'line is' : 'lines are'} in the file and not shown here.`)); gap = 0; table = null; } };
  blocks.forEach((b, i) => {
    if (show && !show.has(i)) { gap++; return; }
    closeGap();
    if (b.g) {
      table = null;
      const part = b.g.part && b.g.part !== 'body' ? `part-${b.g.part}` : null;
      const a = attrs(b.g);
      root.append(fill(h('p', { ...a, class: [a.class, part, here.has(b.g.id) && 'here'].filter(Boolean).join(' ') || null }), b.g));
      return;
    }
    const grid = !!b.t.sheet || doc.kind === 'csv';
    if (table?.id !== b.t.id) {
      const body = h('tbody');
      const two = !grid && b.t.cols === 2;
      root.append(h('div.table', null, h('table', { class: grid ? 'grid' : two ? 'two' : null }, grid ? h('thead', { 'aria-hidden': 'true' }, h('tr', null, h('td.corner'), ...Array.from({ length: b.t.cols }, (_, c) => h('td.col', null, b.t.sheet ? letters(c + 1) : c + 1)))) : null, body)));
      table = { id: b.t.id, body };
    }
    const row = h('tr', { class: b.ids.some((id) => here.has(id)) ? 'here' : null });
    if (grid) row.append(h('td.row', { 'aria-hidden': 'true' }, b.no ?? ''));
    const full = b.cells.filter(Boolean);
    if (grid && full.length === 1 && b.cells[0] && b.t.cols > 1) row.append(fill(h('td', { ...attrs(full[0]), colSpan: b.t.cols }), full[0]));
    else for (let c = 0; c < b.t.cols; c++) {
      const g = b.cells[c];
      if (!g) { row.append(h('td')); continue; }
      const span = Math.min(g.span ?? 1, b.t.cols - c);
      row.append(fill(h('td', { ...attrs(g), ...(span > 1 ? { colSpan: span } : {}) }), g));
      c += span - 1;
    }
    table.body.append(row);
  });
  closeGap();
  return root;
}

// How much width a page needs next to another page.
export const widthOf = (doc) => (doc.tables.some((t) => t.sheet) ? 1.3 : doc.tables.some((t) => t.cols > 3) ? 1.15 : doc.tables.some((t) => t.cols === 2 && t.rows.length > 3) ? 1.35 : 1);
