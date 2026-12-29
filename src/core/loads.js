// Cartons, pallets and weights in the papers of a shipment: the packing list, the invoice, the bill of lading, the
// insurance certificate and the delivery note speak of one load.

import { evidence } from './facts.js';
import { low, normal } from './normal.js';
import { passageOf } from './read.js';
import { cellNumber } from './tables.js';
import { STATUS as S, titleOf } from './checks.js';
import { list, plural, sayNumber } from './say.js';

const UNITS = [
  ['cartons', /cartons?|ctns?|كرتون\S*|كراتين/], ['pallets', /pallets?|طبلي\S*|منص(?:ه|ات) نقاله|باليت\S*/], ['packages', /packages?|parcels?|طرود|طرد/], ['crates', /crates?|صناديق خشبيه/], ['drums', /drums?|براميل|برميل/],
  ['bags', /bags?|sacks?|اكياس|كيس/], ['rolls', /rolls?|لفات|لفه/], ['containers', /containers?|حاويات|حاويه/],
];
const WEIGHT = [['gross weight', /gross (?:weight|wt)|الوزن (?:ال)?(?:قايم|اجمالي)|وزن اجمالي/], ['net weight', /net (?:weight|wt)|الوزن (?:ال)?صافي|وزن صافي/]];
const TOTAL = /^(?:grand |sub-?)?totals?\b|^(?:ال)?(?:مجموع|اجمالي)/;
const KG = /^\s*(?:kgs?|kilo(?:gram)?s?|كجم|كغ|كيلو\S*)(?!\p{L})/u;
const unitOf = (t) => UNITS.find(([, re]) => new RegExp(`^(?:${re.source})$`).test(t))?.[0] ?? null;
const PART = /\bpart(?:ial|ly)?\b|\bfirst (?:shipment|batch|delivery)|\bbatch\b|\bremaining\b|دفعه|جزيي|المتبقي/;

// unit -> { value, at, s, e }. A unit with several numbers that do not make one sum is left out.
export function loadOf(doc) {
  const found = new Map();
  const taken = new Map();
  const also = new Map();
  const put = (unit, value, at, s, e, strong = false) => { if (!(value > 0)) return; if (!found.has(unit)) found.set(unit, []); found.get(unit).push({ value, at, s, e, strong }); };
  const inColumn = new Set();
  for (const t of doc.tables) {
    const headRow = t.rows.findIndex((r) => r.filter((id) => { const g = id && passageOf(doc, id); return g && /\p{L}/u.test(g.text) && !cellNumber(g); }).length >= 2);
    if (headRow < 0) continue;
    t.rows[headRow].forEach((id, c) => {
      const h = id && low(passageOf(doc, id).text).trim();
      if (!h || h.length > 40) return;
      const unit = WEIGHT.find(([, re]) => re.test(h))?.[0] ?? unitOf(h.replace(/^(?:no\.? of|number of|qty|quantity|total|عدد)\s*\(?|[)(.]|\s*(?:kg|pcs)$/g, '').trim());
      if (!unit) return;
      const cells = t.rows.slice(headRow + 1).map((r) => ({ r, g: r[c] && passageOf(doc, r[c]) })).filter((x) => x.g && /\d/.test(x.g.text));
      const num = (g) => cellNumber(g)?.value ?? Number(/^\s*([\d,]+(?:\.\d+)?)/.exec(normal(g.text).n)?.[1]?.replace(/,/g, '') ?? NaN);
      const last = cells.find((x) => x.r.some((y) => y && TOTAL.test(low(passageOf(doc, y).text).trim())));
      const rest = cells.filter((x) => x !== last);
      for (const x of cells) inColumn.add(x.g.id);
      // "Packages | 24 pallets": the cell names the unit itself.
      if (rest.length && cells.every((x) => unitOf(low(x.g.text).replace(/[\d,.\s]+/g, ' ').trim()))) { for (const x of cells) inColumn.delete(x.g.id); return; }
      if (last) put(unit, num(last.g), last.g.id, 0, null, true);
      else if (rest.length && rest.every((x) => Number.isFinite(num(x.g)))) put(unit, Math.round(rest.reduce((a, x) => a + num(x.g), 0) * 100) / 100, rest[rest.length - 1].g.id, 0, null, true);
    });
  }
  for (const g of doc.passages) {
    if (inColumn.has(g.id) || (g.part && g.part !== 'body')) continue;
    const N = normal(g.text);
    for (const m of N.n.matchAll(/(?<![\d.,/:-])(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,7}(?:\.\d+)?)[ \t]*([a-z\u0621-\u064A]+)/giu)) {
      const value = Number(m[1].replace(/,/g, ''));
      const [s, e] = N.span(m.index, m.index + m[1].length);
      const before = low(N.n.slice(Math.max(0, m.index - 200), m.index)).split(/[.\n;]\s/).pop();
      const label = low(doc.pairs?.find((p) => p.at === g.id)?.label ?? '');
      if (KG.test(low(N.n.slice(m.index + m[1].length, m.index + m[1].length + 20)))) {
        const w = WEIGHT.map(([k, re]) => [k, [...before.matchAll(new RegExp(re.source, 'g'))].pop()?.index ?? -1]).sort((a, b) => b[1] - a[1])[0];
        // "14,300 kg gross"
        const behind = /^\s*(?:kgs?|kilo(?:gram)?s?|كجم|كغ|كيلو\S*)\s*[,(]?\s*(gross|net|قايم|صافي|اجمالي)(?!\p{L})/u.exec(low(N.n.slice(m.index + m[1].length, m.index + m[1].length + 30)))?.[1];
        const k = behind ? (/net|صافي/.test(behind) ? 'net weight' : 'gross weight') : w[1] >= 0 ? w[0] : WEIGHT.find(([, re]) => re.test(label))?.[0];
        if (k) put(k, value, g.id, s, e);
        continue;
      }
      const unit = unitOf(low(m[2]));
      if (unit) also.set(unit, [...(also.get(unit) ?? []), value]);
      if (unit && !/(?:^|\s)(?:of|per|each|every|x|max|than|to|من|لكل)\s*$/.test(before)) put(unit, value, g.id, s, e);
      // "4 bags were wet and went back. Received: 596 bags."
      if (unit && doc.type === 'delivery_note' && /\b(?:received|accepted|taken over|in good (?:order|condition))\s*:?\s*$|(?:^|\s)(?:ال)?(?:مستلم|مقبول|المقبوله)\s*:?\s*$/.test(before)) taken.set(unit, { value, at: g.id, s, e });
    }
  }
  const out = new Map();
  for (const [unit, l] of found) {
    const best = l.find((x) => x.strong) ?? l[0];
    const v = [...new Set(l.map((x) => x.value))].sort((a, b) => b - a);
    const all = v.length > 1 && Math.abs(v.slice(1).reduce((a, b) => a + b, 0) - v[0]) < 0.51;
    if (v.length === 1) out.set(unit, best);
    else if (all) out.set(unit, l.find((x) => x.value === v[0]));
    const t1 = taken.get(unit);
    if (t1 && out.has(unit) && t1.value < out.get(unit).value && (also.get(unit) ?? []).some((x) => Math.abs(x + t1.value - out.get(unit).value) < 0.51)) out.set(unit, t1);
    if (out.has(unit)) out.set(unit, { ...out.get(unit), also: [...new Set([...(also.get(unit) ?? []), ...v])] });
  }
  return out;
}

const papers = (docs) => docs.filter((d) => !['policy', 'quote', 'price_schedule'].includes(d.type) && !(d.type !== 'invoice' && PART.test(low(d.passages.slice(0, 40).map((g) => g.text).join('\n')))));
export function hasLoads(docs) {
  const seen = new Set();
  for (const d of papers(docs)) for (const u of loadOf(d).keys()) { if (seen.has(u)) return true; seen.add(u); }
  return false;
}

export function compareLoads(docs) {
  const L = papers(docs).map((d) => ({ d, m: loadOf(d) })).filter((x) => x.m.size);
  const order = ['delivery_note', 'invoice', 'contract', 'purchase_order', 'order'];
  L.sort((a, b) => ((order.indexOf(a.d.type) + 1) || 9) - ((order.indexOf(b.d.type) + 1) || 9));
  const findings = [];
  const E = (x, u) => { const v = x.m.get(u); return evidence(x.d, v.at, v.s, v.e, { value: v.value }); };
  const good = new Map();
  // Several delivery notes: each of them is a part.
  const many = L.filter((x) => x.d.type === 'delivery_note').length > 1;
  for (const unit of new Set(L.flatMap((x) => [...x.m.keys()]))) {
    const mine = L.filter((x) => x.m.has(unit) && !(many && x.d.type === 'delivery_note'));
    if (mine.length < 2) continue;
    const [a, ...rest] = mine;
    for (const b of rest) {
      const [x, y] = [a.m.get(unit).value, b.m.get(unit).value];
      // "2,400 bags in loads of 600": the load is a part of the order
      const part1 = ['contract', 'purchase_order', 'order'].includes(b.d.type) && y > x && b.m.get(unit).also.some((v) => v !== y && Math.abs(v - (a.m.get(unit).also.length > 1 ? Math.max(...a.m.get(unit).also) : x)) < 0.51);
      if (Math.abs(x - y) < 0.51 || part1) { if (!good.has(unit)) good.set(unit, [E(a, unit)]); good.get(unit).push(E(b, unit)); continue; }
      findings.push({ key: `load:${unit}:${a.d.file}|${b.d.file}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(a.d)} says ${sayNumber(x)} ${/weight/.test(unit) ? `kg ${unit}` : unit}, the ${titleOf(b.d)} says ${sayNumber(y)}`, detail: 'Both papers speak of one load.', calc: `${sayNumber(x)} - ${sayNumber(y)} = ${sayNumber(Math.round((x - y) * 100) / 100)}`, evidence: [E(a, unit), E(b, unit)], data: { a: a.d.file, b: b.d.file } });
    }
  }
  if (good.size) findings.push({ key: 'load-ok', kind: 'quantity', status: S.agrees, title: `The number of ${list([...good.keys()].map((u) => (/weight/.test(u) ? `kg (${u})` : u)))} is the same in ${plural(new Set([...good.values()].flat().map((e) => e.file)).size, 'document')}`, detail: '', evidence: [...good.values()].flat().slice(0, 16), data: {} });
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'There is no load to compare.', findings, none: !findings.length };
}
