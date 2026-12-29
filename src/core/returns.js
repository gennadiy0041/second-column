// Goods that went back to the supplier: "30 cakes were broken and went back", a return note with a table.
// The invoice must take them off: in a row of its own, or in the number of the goods.

import { STATUS as S, itemsOf, titleOf, same } from './checks.js';
import { evidence } from './facts.js';
import { passageOf } from './read.js';
import { low, fold } from './normal.js';
import { round2 } from './values.js';
import { stemOf } from './rates.js';
import { sayNumber, short } from './say.js';

const WENT = /\b(?:returned|returns|sent back|send back|went back|go(?:es)? back|gave back|given back|took back|taken back)\b|(?:^|\s)(?:و)?(?:ا|ت)?(?:عيدت?|عدنا|رجعت?|رجعنا|رجاع)(?!\p{L})|(?:^|\s)(?:ال)?(?:مرتجع|مرتجعه|مرتجعات|مردود|مردودات)(?!\p{L})|(?:^|\s)اعاده (?:ال)?(?:بضاع|قطع|صناديق|كرات)/u;
// Things that are hired go back in any case. Empty boxes and bottles are not the goods.
const HIRED = /\b(?:hire|hired|rental|rent|loan|lent|borrow\w*)\b|(?:^|\s)(?:ال|لل|بال)?(?:تاجير|ايجار|استيجار|مستاجر\S*|اعاره)(?!\p{L})/u;
const NOT_THESE = /\b(?:empt(?:y|ies)|replac\w*|exchang\w*|swap\w*|instead|new ones|if|unless|may|can|deposit|within|will be)\b|(?:^|\s)(?:ال)?(?:فارغ\p{L}*|استبد\p{L}*|بدلا|اذا|يمكن|يحق|يجوز|خلال)(?!\p{L})/u;
export const BACK_ROW = /\b(?:returns?|returned|taken back|sent back|went back|credit(?:ed)?|refund(?:ed)?|goods back)\b|(?:^|\s)(?:ال)?(?:مرتجع\p{L}*|مردود\p{L}*|معاد\p{L}*|مسترجع\p{L}*|استرجاع|ارجاع|اعاده)(?!\p{L})/u;
const TITLE = /\breturn(?:s|ed)?(?: goods)? (?:note|slip|form|voucher)|goods return|\breturn (?:of goods|to supplier)|(?:سند|محضر|اشعار|مذكره|اذن) (?:ال)?(?:ارجاع|مرتجع\p{L}*|اعاده|مردود\p{L}*)/u;
const SMALL = new Set('the and of for with goods item items piece pieces unit units box boxes pcs returned return back credit went sent taken supplier broken damaged were was from this قطعه قطع وحده وحدات صندوق صناديق كرتون من الي علي في مرتجع مرتجعات اعاده ارجاع مردود تالفه تالف مكسوره'.split(' ').map((w) => fold(w)));
const wordsOf = (t) => [...new Set(fold(t ?? '').split(' ').filter((w) => w.length > 2 && !/\d/.test(w) && !SMALL.has(w)).map(stemOf))];
const head = (d) => low(`${d.file.replace(/[_.-]+/g, ' ')}\n${d.passages.filter((g) => !g.table).slice(0, 3).map((g) => g.text.slice(0, 80)).join('\n')}`);
export const isReturnNote = (d) => !['invoice', 'credit_note', 'contract', 'purchase_order', 'order', 'quote', 'policy'].includes(d.type) && TITLE.test(head(d));

// The one row of the bill that these words name, or null
function rowFor(words, rows) {
  const l = rows.map((x) => { const w = wordsOf(x.desc); const n = w.filter((y) => words.includes(y)).length; return { x, n, part: w.length ? n / w.length : 0 }; }).filter((y) => y.n && y.part >= 0.5).sort((a, b) => b.n - a.n || b.part - a.part);
  return l.length && !(l[1] && l[1].n === l[0].n && l[1].part === l[0].part) ? l[0].x : null;
}
// -> [{ row, n, e, d }]: what went back, by the papers
function told(rows, docs) {
  const out = [];
  for (const d of docs) {
    if (isReturnNote(d)) {
      const l = itemsOf(d, (y) => y.qty ?? y.qtyRejected ?? y.qtyDelivered).filter((y) => !y.cancelled && y.qty?.value > 0).map((y) => ({ row: rowFor(wordsOf(y.desc), rows), n: y.qty.value, d, e: evidence(d, y.qty.at ?? y.at, 0, null, { value: y.qty.value, item: short(y.desc, 80) }) })).filter((y) => y.row);
      if (l.length) { out.push(...l); continue; }
    }
    if (!['record', 'letter', 'unknown', 'other', 'delivery_note', 'annex'].includes(d.type)) continue;
    const title = isReturnNote(d);
    for (const g of d.passages) {
      if (g.table || g.part === 'footer') continue;
      for (const m of g.text.matchAll(/[^.;؛\n]+(?:\.(?=\S)[^.;؛\n]*)*/gu)) {
        const t = low(m[0]);
        if (!(title || WENT.test(t)) || NOT_THESE.test(t)) continue;
        const N = d.facts.filter((f) => f.at === g.id && !f.inGrid && ['count', 'number'].includes(f.type) && f.value > 0 && f.s >= m.index && f.e <= m.index + m[0].length);
        for (const f of N) {
          const next = N.find((y) => y.s > f.s);
          const after = g.text.slice(f.core?.[1] ?? f.e, Math.min(next ? next.s : m.index + m[0].length, f.e + 60));
          const row = rowFor(wordsOf(after.split(/[,،(]|\s(?:were|was|are|because|to|from|with)\s/)[0]), rows) ?? rowFor(wordsOf(g.text.slice(Math.max(m.index, f.s - 40), f.s).split(/[,،]/).pop()), rows);
          if (row) out.push({ row, n: f.value, d, e: evidence(d, g.id, f.s, f.e, { value: f.value }) });
        }
      }
    }
  }
  return out;
}
const minus = (x) => (x.price?.value ?? 0) < 0 || (x.amount?.value ?? 0) < 0 || (x.qty?.value ?? 0) < 0;
export const isBackRow = (x) => minus(x) && BACK_ROW.test(low(x.desc ?? ''));

export function compareReturns(bill, docs) {
  const rest = docs.filter((d) => d !== bill);
  if (HIRED.test(low(itemsOf(bill).map((x) => x.desc ?? '').join('\n'))) || rest.some((d) => ['contract', 'order', 'purchase_order'].includes(d.type) && HIRED.test(head(d)))) return [];
  const all = itemsOf(bill).filter((x) => !x.cancelled && !x.optional);
  const rows = all.filter((x) => !isBackRow(x) && x.qty?.value > 0 && (x.price?.value ?? 1) >= 0);
  const off = all.filter((x) => isBackRow(x) && x.qty);
  if (!rows.length) return [];
  const T = told(rows, rest);
  const out = [];
  const credited = rest.some((d) => d.type === 'credit_note');
  for (const row of rows) {
    const mine = T.filter((t) => t.row === row);
    // A memo and a return note can speak of the same goods.
    const byDoc = [...new Set(mine.map((t) => t.d))].map((d) => { const l = mine.filter((t) => t.d === d); return { d, n: round2(l.reduce((a, t) => a + t.n, 0)), e: l[0].e }; });
    const back = byDoc.length > 1 && byDoc.every((y) => same(y.n, byDoc[0].n)) ? [byDoc[0]] : byDoc;
    const n = round2(back.reduce((a, y) => a + y.n, 0));
    const less = off.filter((x) => rowFor(wordsOf(x.desc), rows) === row);
    const c = round2(less.reduce((a, x) => a + Math.abs(x.qty.value), 0));
    const name = short(row.desc ?? '', 60);
    const files = back.map((y) => `"${y.d.file}"`).join(' and ');
    const E = (x) => evidence(bill, x.qty.at, 0, null, { value: x.qty.value, item: short(x.desc, 80) });
    const base = { kind: 'quantity', data: { a: bill.file, b: back[0]?.d.file, item: row.desc, qa: c || row.qty.value, qb: n } };
    if (less.length && back.length) {
      if (same(c, n)) out.push({ ...base, key: `return:${bill.file}:${row.qty.at}`, status: S.agrees, title: `"${name}": ${sayNumber(n)} went back, and the ${titleOf(bill)} takes them off`, detail: '', evidence: [E(less[0]), ...back.map((y) => y.e)] });
      else out.push({ ...base, key: `return:${bill.file}:${row.qty.at}`, status: S.disagrees, title: `"${name}": ${sayNumber(n)} went back by ${files}, the ${titleOf(bill)} takes off ${sayNumber(c)}`, detail: 'The two numbers must be the same.', calc: `${sayNumber(n)} - ${sayNumber(c)} = ${sayNumber(round2(n - c))}`, evidence: [E(less[0]), ...back.map((y) => y.e)] });
      continue;
    }
    if (less.length) { out.push({ ...base, key: `return:${bill.file}:${row.qty.at}`, status: S.unchecked, title: `"${short(less[0].desc ?? '', 60)}" in the ${titleOf(bill)} was not compared`, detail: 'No paper in the folder says how many went back.', evidence: [E(less[0])] }); continue; }
    if (!back.length || credited) continue;
    // The bill has the full number that came: nothing was taken off.
    const came = rest.filter((d) => d.type === 'delivery_note' && !isReturnNote(d)).flatMap((d) => itemsOf(d, (y) => y.qtyDelivered ?? y.qty).filter((y) => !y.cancelled && y.qty && rowFor(wordsOf(y.desc), rows) === row).map((y) => ({ d, v: y.qty.value, at: y.qty.at })));
    if (!came.length) continue;
    const got = round2(came.reduce((a, y) => a + y.v, 0));
    if (same(row.qty.value, got - n)) { out.push({ ...base, key: `return:${bill.file}:${row.qty.at}`, status: S.agrees, title: `"${name}": ${sayNumber(got)} came and ${sayNumber(n)} went back, the ${titleOf(bill)} has ${sayNumber(row.qty.value)}`, detail: '', calc: `${sayNumber(got)} - ${sayNumber(n)} = ${sayNumber(round2(got - n))}`, evidence: [E(row), ...back.map((y) => y.e)] }); continue; }
    if (row.qty.value < got - n || n > got) continue;
    out.push({ ...base, key: `return:${bill.file}:${row.qty.at}`, status: S.disagrees, title: `"${name}": ${sayNumber(got)} came and ${sayNumber(n)} went back by ${files}, the ${titleOf(bill)} has ${sayNumber(row.qty.value)}`, detail: 'Goods that went back are not paid.', calc: `${sayNumber(got)} - ${sayNumber(n)} = ${sayNumber(round2(got - n))}`, evidence: [E(row), ...back.map((y) => y.e), evidence(came[0].d, came[0].at, 0, null, { value: came[0].v })] });
  }
  return out;
}
