// "Contract price 240,000 | Finished work, 49% 117,600 | Less retention 10% -11,760 | Less paid before -54,000":
// a bill for the work that is finished until now. The first row is the price of the whole deal and is not billed.

import { evidence, totalsOf } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { round2 } from './values.js';
import { sayMoney, sayNumber, sayPct } from './say.js';
import { STATUS as S, titleOf } from './checks.js';

const WHOLE = /^(?:total |full |whole |original |agreed )?(?:contract|agreement|order|project) (?:price|value|sum|amount)\b|^(?:price|value|sum|amount) of the (?:contract|works?|project|order)\b|^(?:ال)?(?:قيمه|سعر|مبلغ) (?:ال)?(?:عقد|اعمال|مشروع|امر)/;
const DONE = /\b(?:finished|completed?|executed|done|performed|certified)\b|\bprogress\b|\bto date\b|\buntil now\b|\bso far\b|منجز|منفذ|انجاز|تنفيذ|حتي (?:تاريخه|الان)/;
const pctIn = (t) => { const l = [...low(t).matchAll(/(?<![\d.,])(\d{1,3}(?:\.\d+)?)\s*(?:%|per ?cent|في الم[اي]يه|بالم[اي]يه)/g)].map((m) => ({ v: Number(m[1]), s: m.index, e: m.index + m[0].length })); return l.length === 1 && l[0].v <= 100 ? l[0] : null; };
const close = (a, b) => Math.abs(a - b) < 0.02;

// Takes the row with the price of the whole deal out of the rows that are added up.
export function markWhole(sections) {
  for (const s of sections) {
    if (s.kind !== 'items' || s.lines.length < 2 || s.lines.some((l) => l.price || l.qty)) continue;
    const [a, b] = s.lines;
    if (!a.amount || !b.amount || !WHOLE.test(low(a.desc ?? '')) || !DONE.test(low(b.desc ?? '')) || !(a.amount.value >= b.amount.value)) continue;
    s.whole = a;
    s.lines = s.lines.slice(1);
  }
}

const doneRow = (doc) => doc.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines.filter((l) => l.amount && DONE.test(low(l.desc ?? '')) && pctIn(l.desc ?? '')).map((l) => ({ l, whole: s.whole ?? null, pct: pctIn(l.desc) })));
const TAKEN = (doc) => doc.sections.some((s) => s.sums.some((x) => ['advance', 'retention'].includes(x.kind)));
export const isProgress = (doc) => doc.sections.some((s) => s.whole) || (doneRow(doc).length > 0 && TAKEN(doc));
const REPORT = ['record', 'letter', 'unknown', 'other', 'annex', 'certificate'];
const ALL = /\b(?:contract price|price of the (?:contract|work)|in all|altogether|total|overall|whole)\b|(?:ال)?اجمال|(?:ال)?مجموع|قيمه (?:ال)?عقد/;

// The share that a report gives for the whole work: "Finished work in all: 49% of the contract price."
const saidShare = (doc) => {
  const l = doc.passages.filter((g) => !g.table && g.part !== 'footer').flatMap((g) => [...g.text.matchAll(/[^.;؛\n]+(?:\.(?=\S)[^.;؛\n]*)*/gu)].map((m) => ({ g, s: m.index, t: m[0] }))).filter((x) => DONE.test(low(x.t)) && ALL.test(low(x.t)) && pctIn(x.t)).map((x) => ({ at: x.g.id, ...pctIn(x.t), s: x.s + pctIn(x.t).s, e: x.s + pctIn(x.t).e }));
  return new Set(l.map((x) => x.v)).size === 1 ? l[0] : null;
};
// "Work | Share of the price | Finished": the shares and how much of each is finished
function table(doc) {
  for (const t of doc.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const heads = (t.rows[0] ?? []).map((_, c) => low(cell(0, c)?.text ?? ''));
    const w = heads.findIndex((h) => /\b(?:share|weight|part)\b|%? of (?:the )?(?:price|contract)|(?:ال)?(?:وزن|حصه|نسبه من)/.test(h) && !DONE.test(h));
    const d = heads.findIndex((h, c) => c !== w && DONE.test(h));
    if (w < 0 || d < 0) continue;
    const L = t.rows.slice(1).map((_, i) => ({ w: pctIn(cell(i + 1, w)?.text ?? ''), d: pctIn(cell(i + 1, d)?.text ?? ''), at: cell(i + 1, d)?.id, wAt: cell(i + 1, w)?.id })).filter((x) => x.w && x.d);
    if (L.length < 2 || !close(L.reduce((a, x) => a + x.w.v, 0), 100)) continue;
    return { sum: round2(L.reduce((a, x) => a + (x.w.v * x.d.v) / 100, 0)), L };
  }
  return null;
}

export const hasProgress = (deal, bill) => !!deal && deal !== bill && isProgress(bill);

export function compareProgress(deal, bill, docs) {
  const findings = [];
  const E = (d, c, v) => evidence(d, c.at, c.s ?? 0, c.e ?? null, { value: v });
  const T = totalsOf(deal).filter((t) => t.kind !== 'old' && t.value > 0);
  const cur = deal.currency ?? bill.currency;
  const whole = bill.sections.find((s) => s.whole)?.whole ?? null;
  if (whole && T.length) {
    const ok = T.some((t) => close(t.value, whole.amount.value));
    const vat = !ok && T.some((t) => [1.05, 1.15].some((k) => close(round2(t.value * k), whole.amount.value) || close(round2(whole.amount.value * k), t.value)));
    if (!vat) findings.push({ key: `progress-price:${deal.file}|${bill.file}`, kind: 'total', status: ok ? S.agrees : S.disagrees, title: ok ? `The ${titleOf(bill)} counts from the price of the ${titleOf(deal)}` : `The price of the whole work is ${sayMoney(T[0].value, cur)} in the ${titleOf(deal)} and ${sayMoney(whole.amount.value, cur)} in the ${titleOf(bill)}`, detail: ok ? `Both say ${sayMoney(whole.amount.value, cur)}.` : '', evidence: [evidence(deal, T[0].at, T[0].s ?? 0, T[0].e ?? null, { value: T[0].value }), E(bill, whole.amount, whole.amount.value)], data: { a: deal.file, b: bill.file, va: T[0].value, vb: whole.amount.value } });
  }
  const base = whole?.amount.value ?? (T.length && new Set(T.map((t) => t.value)).size === 1 ? T[0].value : null);
  const rows = doneRow(bill);
  if (rows.length !== 1) return done(findings);
  const { l, pct } = rows[0];
  if (base) {
    const want = round2((base * pct.v) / 100);
    const ok = [1, 1.05, 1 / 1.05].some((k) => Math.abs(want * k - l.amount.value) < 0.51);
    findings.push({ key: `progress-share:${bill.file}:${l.amount.at}`, kind: 'arithmetic', status: ok ? S.agrees : S.disagrees, title: ok ? `The finished work is ${sayPct(pct.v)} of the price` : `${sayPct(pct.v)} of ${sayMoney(base, cur)} is ${sayMoney(want, cur)}, the ${titleOf(bill)} says ${sayMoney(l.amount.value, cur)}`, detail: '', calc: `${sayPct(pct.v)} of ${sayNumber(base, 2)} = ${sayNumber(want, 2)}`, evidence: [E(bill, { at: l.descAt, s: pct.s, e: pct.e }, pct.v), E(bill, l.amount, l.amount.value)], data: { doc: bill.file } });
  }
  for (const d of docs) {
    if (d === deal || d === bill || !REPORT.includes(d.type)) continue;
    const said = saidShare(d);
    const sum = table(d);
    if (said && sum && Math.abs(said.v - sum.sum) > 0.5) findings.push({ key: `progress-sum:${d.file}`, kind: 'arithmetic', status: S.disagrees, title: `The rows in "${d.file}" make ${sayPct(sum.sum)}, the text says ${sayPct(said.v)}`, detail: '', calc: `${sum.L.map((x) => `${sayPct(x.w.v)} x ${sayPct(x.d.v)}`).join(' + ')} = ${sayPct(sum.sum)}`, evidence: [E(d, said, said.v), ...sum.L.slice(0, 3).map((x) => E(d, { at: x.at, s: x.d.s, e: x.d.e }, x.d.v))], data: { doc: d.file } });
    else if (said && sum) findings.push({ key: `progress-sum:${d.file}`, kind: 'arithmetic', status: S.agrees, title: `The rows in "${d.file}" make ${sayPct(sum.sum)}, as the text says`, detail: '', calc: `${sum.L.map((x) => `${sayPct(x.w.v)} x ${sayPct(x.d.v)}`).join(' + ')} = ${sayPct(sum.sum)}`, evidence: sum.L.flatMap((x) => [E(d, { at: x.wAt, s: x.w.s, e: x.w.e }, x.w.v), E(d, { at: x.at, s: x.d.s, e: x.d.e }, x.d.v)]), data: { doc: d.file } });
    const v = said?.v ?? sum?.sum;
    if (v === undefined) continue;
    const ok = Math.abs(v - pct.v) <= 0.5;
    findings.push({ key: `progress:${bill.file}|${d.file}`, kind: 'quantity', status: ok ? S.agrees : S.disagrees, title: ok ? `The finished work is ${sayPct(pct.v)} in the ${titleOf(bill)} and in "${d.file}"` : `The finished work is ${sayPct(pct.v)} in the ${titleOf(bill)} and ${sayPct(v)} in "${d.file}"`, detail: '', evidence: [E(bill, { at: l.descAt, s: pct.s, e: pct.e }, pct.v), said ? E(d, said, said.v) : E(d, { at: sum.L[0].at, s: sum.L[0].d.s, e: sum.L[0].d.e }, sum.L[0].d.v)], data: { a: bill.file, b: d.file, item: l.desc, qa: pct.v, qb: v } });
  }
  return done(findings);
}
function done(findings) {
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: findings.length ? `${(bad.length ? bad : findings).map((f) => f.title).join('; ')}.` : 'No share of the finished work was found.', findings, none: !findings.length };
}
