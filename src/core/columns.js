// Two tables with the same goods and a column that no other check knows: "Ready in | 8 working days" in the contract and
// "Days | 8" in the price list. The columns belong together when most of their numbers are equal. Then one other number is a
// difference, and the names of the columns are not needed.

import { evidence } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, itemsOf, matchItems, titleOf } from './checks.js';
import { sayNumber } from './say.js';

// The quantity is known only when both tables have one: "Days" in a price list is read as a quantity, too.
const QTY = new Set(['qty', 'qtyOrdered', 'qtyDelivered', 'qtyNew', 'qtyOld', 'qtyTime']);
const KNOWN = new Set(['no', 'code', 'desc', 'name', 'name2', 'pid', 'serial', 'date', 'amount', 'amountIncl', 'incl', 'vat', 'vatAmt', 'unitPrice', 'price', 'share', 'discount', 'part']);
const NAMES = /\b(?:no|nr|number|code|ref|id|phone|serial|page|pos)\b|^#|رقم|كود|رمز|هاتف|صفحه/;

// column -> [number of each matched row]
function columns(doc, rows, counted) {
  const s = doc.sections.find((x) => x.kind === 'items' && x.lines.includes(rows[0]));
  const t = s && doc.tables.find((x) => x.id === s.table);
  if (!t || !rows.every((l) => s.lines.includes(l))) return [];
  const out = [];
  const wide = Math.max(...t.rows.map((r) => r.length));
  for (let c = 0; c < wide; c++) {
    const is = (k) => KNOWN.has(k) || (counted && QTY.has(k));
    if (is(s.cols?.[c]?.kind) || Object.entries(s.at ?? {}).some(([k, v]) => v === c && is(k))) continue;
    const head = t.rows[s.head]?.[c];
    const label = head ? passageOf(doc, head)?.text ?? '' : '';
    if (!label.trim() || NAMES.test(low(label))) continue;
    const cells = rows.map((l) => { const g = t.rows[l.r]?.[c] ? passageOf(doc, t.rows[l.r][c]) : null; const m = g && /^\s*(\d[\d,]*(?:\.\d+)?)\s*(?!\s*[-–/x×:]\s*\d)([\p{L}. ]{0,24})$/u.exec(low(g.text)); return m ? { at: g.id, value: Number(m[1].replace(/,/g, '')), text: g.text.trim() } : null; });
    if (cells.every(Boolean)) out.push({ c, label: label.trim(), cells });
  }
  return out;
}

export function compareColumns(deal, d) {
  const L = matchItems(itemsOf(deal), itemsOf(d)).pairs.filter(([x, y]) => x.line && y.line);
  if (L.length < 3) return [];
  const counted = L.some(([x, y]) => x.qty && y.qty);
  const [A, B] = [columns(deal, L.map((p) => p[0].line), counted), columns(d, L.map((p) => p[1].line), counted)];
  const out = [];
  for (const a of A) {
    // The one column of the other table that has most of the same numbers
    const fits = B.map((b) => ({ b, bad: a.cells.map((x, i) => i).filter((i) => a.cells[i].value !== b.cells[i].value) })).filter(({ b, bad }) => bad.length <= Math.floor(L.length / 3) && new Set(a.cells.filter((x, i) => !bad.includes(i)).map((x) => x.value)).size > 1);
    if (fits.length !== 1) continue;
    const { b, bad } = fits[0];
    if (!bad.length) { out.push({ key: `column-ok:${deal.file}|${d.file}:${a.c}`, kind: 'quantity', status: S.agrees, title: `The numbers under "${a.label}" are the same in the ${titleOf(deal)} and in the ${titleOf(d)}`, detail: '', evidence: [evidence(deal, a.cells[0].at), evidence(d, b.cells[0].at)], data: { a: deal.file, b: d.file } }); continue; }
    for (const i of bad) out.push({ key: `column:${deal.file}|${d.file}:${a.c}:${i}`, kind: 'quantity', status: S.disagrees, title: `"${String(L[i][0].desc).trim().slice(0, 60)}": "${a.label}" is ${a.cells[i].text} in the ${titleOf(deal)} and ${b.cells[i].text} in the ${titleOf(d)}`, detail: `The other ${sayNumber(L.length - bad.length)} rows have the same numbers in both tables.`, evidence: [evidence(deal, a.cells[i].at), evidence(d, b.cells[i].at)], data: { a: deal.file, b: d.file, item: L[i][0].desc } });
  }
  return out;
}
