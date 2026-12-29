// A letter or an e-mail can explain a difference: "From 1 May the price of the monitor is AED 640."
// Used only after a difference was found, and only when the letter says that something changes.

import { evidence } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { findValues, round2 } from './values.js';
import { sayDate } from './dates.js';
import { STATUS, itemsOf } from './checks.js';
import { list, sayMoney, sayNumber } from './say.js';
import { CHANGE, REFUSED, agreed, explainRow, turned } from './changes.js';
import { saidIn } from './said.js';

const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;

export const isLetter = (d) => { const t = low(d.passages.map((g) => g.text).join('\n')); return ['letter', 'unknown', 'other', 'annex', 'amendment', 'record', 'purchase_request'].includes(d.type) && (CHANGE.test(t) || FINAL.test(t)); };
// "The final number of guests is 270"
const FINAL = /\bfinal (?:number|count|head-?count|list)\b|العدد النهائي/;

// "Order SG-1450 and your mail of 10 October 2027" on the bill
export const billNames = (b, d) => b.type === 'invoice' && !!d.issued?.iso && ['letter', 'unknown', 'other', 'purchase_request'].includes(d.type) && b.facts.some((f) => f.type === 'date' && f.iso === d.issued.iso && /\b(?:(?:e-?)?mail|letter|message|request|change)s? (?:of|dated|from)(?: the)?\s*$|(?:رساله|رسالت|بريد|طلب)\S*(?: \S+)? (?:في|بتاريخ|المورخ\S*(?: في)?)\s*$/.test(low(passageOf(b, f.at).text.slice(Math.max(0, f.s - 40), f.s))));
// The two values of a finding about the whole deal, and what kind of value it is
function sides(f) {
  const d = f.data ?? {};
  if (f.kind === 'total' || f.kind === 'date' || f.kind === 'term') return { type: f.kind === 'total' ? 'money' : f.kind === 'date' ? 'date' : 'duration', vals: [d.vb, d.va] };
  return null;
}
const sentenceOf = (t, at) => { const a = Math.max(0, ...[...t.slice(0, at).matchAll(/[.;!?؛؟]\s|\n/g)].map((m) => m.index + 1)); const b = t.slice(at).search(/[.;!?؛؟](?:\s|$)|\n/); return t.slice(a, b < 0 ? t.length : at + b); };
// "We reduce our price from AED 91,140 to AED 88,000": the new value after the old one, or null
function after(t, v, vals) {
  if (!/(?:\bfrom|(?:^|\s)من)\s*(?:the )?(?:[a-z]{3}\s*)?$/.test(t.slice(Math.max(0, v.s - 14), v.s))) return null;
  const n = vals.filter((y) => y !== v && y.s >= v.e && (v.iso ? y.iso : y.type === v.type)).sort((a, b) => a.s - b.s)[0];
  return n && /^[\s,،]*(?:درهم\S*|دينار|ريال|aed|dirhams?|without vat|excluding vat|with vat)?[\s,،]*(?:down |up )?(?:to|الي)\s*(?:the )?(?:[a-z]{3}\s*)?$/.test(t.slice(v.e, n.s)) ? n : null;
}
const OFF = /discount|rebate|\boff\b|reduc|خصم|تخفيض/;

// main: the papers that were compared. Their own text can change a row too.
export function findLetter(findings, letters, main = []) {
  const out = [];
  const seen = [];
  const others = main.flatMap((d) => itemsOf(d));
  // "Order SG-1450 and your mail of 10 October 2027" on the bill: the supplier worked as this mail asked.
  for (const d of letters) if (!d.ordered) d.ordered = main.some((b) => billNames(b, d));
  for (const f of findings) {
    // "We can send the 60 t crane": the letter names the other thing, and the other side agreed.
    if (f.data?.other) {
      const now = turned(f, main) ? f.data.sizeA : f.data.sizeB;
      const names = low(f.data.item).split(/[^\p{L}]+/u).filter((w) => w.length > 3);
      const [n, u] = now.split(' ');
      const re = new RegExp(`(?<![\\d.,])${n.replace(/[.]/g, '\\.')}\\s*${(u ?? '').replace(/[^\p{L}%]/gu, '')}(?![\\p{L}\\d])`, 'u');
      const hit = letters.filter((d) => agreed(d)).flatMap((d) => d.passages.map((g) => ({ d, g, t: low(g.text) }))).map((h) => ({ ...h, m: re.exec(h.t) })).find((h) => h.m && names.some((w) => h.t.includes(w)));
      if (hit) { out.push({ ...f, status: STATUS.explained, detail: `Explained by "${hit.d.file}".`, explainedBy: [hit.d.file], evidence: [f.evidence[0], evidence(hit.d, hit.g.id, hit.m.index, hit.m.index + hit.m[0].length), ...f.evidence.slice(1)] }); seen.push(hit.d); }
      continue;
    }
    if (f.kind === 'price' || f.kind === 'quantity') {
      const r = explainRow(f, [...letters, ...main.filter((d) => d.type !== 'invoice')], others, turned(f, main));
      if (r) { out.push(r); if (r.status === STATUS.explained) seen.push(...r.explainedBy.map((n) => ({ file: n }))); }
      continue;
    }
    const x = sides(f);
    if (!x || x.vals.some((v) => v === undefined || v === null)) continue;
    if (turned(f, main)) x.vals.reverse();
    let hit = null;
    let asked = null;
    let third = null;
    // "The advance is 40%": the letter names the term, so it needs no word of change.
    if (f.kind === 'term') {
      const L = letters.flatMap(saidIn).filter((y) => y.key === f.data.rule && !y.old && y.f.value === x.vals[0]);
      const y = L.find((z) => !z.ask) ?? L[0];
      if (y) { const h = { d: y.doc, g: { id: y.f.at }, v: y.f }; if (y.ask) asked = h; else hit = h; }
      if (y || f.data.rule in { prepayment: 1, retention: 1, guarantee: 1, vat: 1 }) { if (!hit && !asked) continue; }
    }
    for (const d of letters) for (const g of d.passages) {
      if (hit || f.kind === 'term') break;
      const t = low(g.text);
      if (!g.table && !CHANGE.test(t)) continue;
      const vals = findValues(g.text, { cell: !!g.table });
      const v = vals.find((y) => (x.type === 'date' ? y.iso === x.vals[0] : ['money', 'number', 'count', 'duration'].includes(y.type) && near(y.value ?? NaN, x.vals[0])))
        // "The new total without VAT is AED 48,200" in the letter, and the total with VAT in the bill
        ?? (x.type === 'money' && /total|price|amount|sum|اجمالي|مجموع|سعر|قيمه|مبلغ/.test(t) ? vals.find((y) => ['money', 'number'].includes(y.type) && y.value > 100 && [1 + (f.data.rate ?? 5) / 100, 1 / (1 + (f.data.rate ?? 5) / 100)].some((k) => near(y.value * k, x.vals[0], 0.011))) : null)
        // "We give you a discount of 3% on the whole order."
        ?? (x.type === 'money' && OFF.test(t) ? vals.find((y) => y.type === 'percent' && near(x.vals[1] * (1 - y.value / 100), x.vals[0], 0.02) && !REFUSED.test(low(sentenceOf(g.text, y.s)))) : null);
      if (!v) continue;
      // The letter names the old value and a new one, and the papers do not have the new one: this explains nothing.
      const now = after(t, v, vals);
      if (now && !x.vals.some((z) => (v.iso ? now.iso === z : [1, 1 + (f.data.rate ?? 5) / 100, 1 / (1 + (f.data.rate ?? 5) / 100)].some((k) => near(now.value * k, z, 0.02))))) { if (agreed(d)) third ??= { d, g, v: now }; continue; }
      if (agreed(d)) hit = { d, g, v }; else asked ??= { d, g, v };
    }
    if (!hit && f.kind === 'total') hit = heads(f, letters, main, x.vals[0]) ?? newPrice(f, letters, main, x.vals[0]);
    if (!hit && !asked && third) { out.push({ ...f, status: STATUS.disagrees, soft: false, detail: `"${third.d.file}" gives another value: ${x.type === 'date' ? sayDate(third.v.iso) : sayMoney(third.v.value, f.data.currency ?? third.v.currency)}.`, evidence: [...f.evidence, evidence(third.d, third.g.id, third.v.s, third.v.e)] }); continue; }
    if (!hit && !asked) continue;
    const h = hit ?? asked;
    const q = evidence(h.d, h.g.id, h.v.s, h.v.e, { value: x.vals[0] });
    if (!hit) { out.push({ ...f, detail: `"${h.d.file}" asks for this change. No paper in the folder accepts it.`, evidence: [...f.evidence, q] }); continue; }
    seen.push(hit.d);
    out.push({ ...f, status: STATUS.explained, detail: `Explained by "${hit.d.file}".`, explainedBy: [hit.d.file], evidence: [f.evidence[0], q, ...f.evidence.slice(1)] });
  }
  return { out, seen };
}
// "We lower the price of the vaccine from AED 215 to AED 210", "the 60 t crane at AED 2,800 a day": the offer is added up again
// with the new price of one or two rows. It counts only when the sum is then the other total to the fil.
function newPrice(f, letters, main, target) {
  const k = 1 + (f.data.rate ?? 5) / 100;
  for (const m of main) {
    const rows = itemsOf(m).filter((i) => !i.cancelled && i.qty?.value > 0 && i.price?.value > 0);
    const sum = round2(rows.reduce((a, i) => a + i.qty.value * i.price.value, 0));
    if (!rows.length || ![f.data.va, f.data.vb].some((v) => !near(v, target) && [1, k, 1 / k].some((z) => near(sum * z, v, 0.03)))) continue;
    const L = letters.filter((d) => d !== m && agreed(d)).flatMap((d) => d.facts.filter((v) => v.type === 'money' && !v.inGrid && !v.limit && !rows.some((i) => near(i.price.value, v.value))).map((v) => ({ d, g: { id: v.at }, v })));
    const ways = L.flatMap((h) => rows.map((i) => ({ h, i, by: round2(i.qty.value * (h.v.value - i.price.value)) })));
    const fits = (by) => [1, k, 1 / k].some((z) => near((sum + by) * z, target, 0.02));
    const one = ways.find((w) => fits(w.by));
    if (one) return one.h;
    if (ways.length <= 60) for (const a of ways) for (const b of ways) if (a.i !== b.i && a.h !== b.h && fits(a.by + b.by)) return b.h;
  }
  return null;
}
// 250 guests x 95 = 23,750 in the contract. The letter confirms 270 guests: 270 x 95 = 25,650 is the sum of the bill.
function heads(f, letters, main, target) {
  const k = 1 + (f.data.rate ?? 5) / 100;
  // "The board takes five buses and not four": 456,000 x 5 / 4 = 570,000
  const other = [f.data.va, f.data.vb].find((v) => !near(v, target));
  for (const d of letters) if (other && agreed(d)) for (const g of d.passages) for (const m of g.text.matchAll(/[^.;؛\n]+(?:\.(?=\S)[^.;؛\n]*)*/gu)) {
    if (!/\bnot\b|instead|\bfrom\b|\bchang|بدلا|وليس|\bmore\b|زياده/.test(low(m[0]))) continue;
    const l = findValues(m[0]).filter((v) => ['number', 'count'].includes(v.type) && v.value > 1);
    const hit = l.find((v) => l.some((q) => q !== v && q.value !== v.value && [1, k, 1 / k].some((x) => near(other * v.value / q.value * x, target, 0.02)) && main.some((x) => itemsOf(x).some((i) => i.qty?.value === q.value) || x.tables.some((t) => t.rows.some((row) => row.some((id) => id && low(x.passages.find((y) => y.id === id)?.text ?? '').trim() === String(q.value)))))));
    if (hit) return { d, g, v: { ...hit, s: hit.s + m.index, e: hit.e + m.index } };
  }
  for (const m of main) for (const p of m.facts) {
    if (p.type !== 'money' || p.role !== 'unit_price' || p.limit || !(p.value > 0)) continue;
    const n0 = [f.data.va, f.data.vb].map((v) => v / p.value).find((n) => Number.isInteger(round2(n)) && n > 1.5 && (m.facts.some((x) => x.type === 'count' && x.value === round2(n)) || main.some((d) => d.sections.some((s) => s.lines.some((l) => l.price && near(l.price.value, p.value)))) || letters.some((d) => d.facts.some((x) => x.type === 'money' && near(x.value, p.value)))));
    if (n0 === undefined) continue;
    for (const d of letters) if (agreed(d)) for (const g of d.passages) for (const v of findValues(g.text)) {
      if (!['number', 'count'].includes(v.type) || !(v.value > 1) || v.value === round2(n0)) continue;
      const now = round2(v.value * p.value);
      if ([1, k].some((x) => near(now * x, target, 0.02))) return { d, g, v };
    }
  }
  return null;
}
// The changed prices and quantities can make the difference of the totals.
export function totalsAfter(explained, all) {
  const out = [];
  for (const t of all) {
    if (t.kind !== 'total' || ![STATUS.disagrees, STATUS.look].includes(t.status) || typeof t.data?.va !== 'number' || typeof t.data?.vb !== 'number') continue;
    const mine = explained.filter((f) => f.data.a === t.data.a && f.data.b === t.data.b && typeof f.data.effect === 'number');
    if (!mine.length) continue;
    const sum = round2(mine.reduce((x, f) => x + f.data.effect, 0));
    const k = 1 + (t.data.rate ?? 5) / 100;
    const [va, vb] = [t.data.va, t.data.vb];
    const way = [[va + sum, vb], [va + sum * k, vb], [(va + sum) * k, vb], [va + sum, vb * k]].find(([x, y]) => near(x, y, 0.02));
    if (!way) continue;
    // The amendment gives a new price of its own, and its rows give another one.
    const now = t.data.amended;
    if (typeof now === 'number' && ![1, k, 1 / k].some((m) => near(now * m, va + sum, 0.02) || near(now * m, vb, 0.02))) continue;
    const files = [...new Set(mine.flatMap((f) => f.explainedBy ?? []))];
    out.push({ ...t, status: STATUS.explained, detail: `The change in ${list(files.map((n) => `"${n}"`))} makes this difference.`, calc: `${mine.map((f) => `${sayNumber(f.data.effect, 2)}`).join(' + ')} = ${sayMoney(sum, t.data.currency)}`, explainedBy: files, evidence: [...t.evidence, ...mine.flatMap((f) => f.evidence.slice(1, 2))].slice(0, 6) });
  }
  return out;
}
