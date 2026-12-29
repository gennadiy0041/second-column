// Calculations that stand in sentences: "120 desks at AED 550 each, in total AED 66,000", "four equal payments of AED 12,000",
// "Net AED 145,400, VAT AED 7,270, total with VAT AED 152,670". The tables are calculated in checks.js.
// A sentence is judged only when it surely holds a complete calculation. Everything else is left alone.

import { PER, YEARLY, evidence, totalsOf, vatRate } from './facts.js';
import { low, normal } from './normal.js';
import { passageOf } from './read.js';
import { findValues, round2 } from './values.js';
import { cellNumber } from './tables.js';
import { sentences } from './changes.js';
import { STATUS as S, titleOf, ratesIn } from './checks.js';
import { stayOf } from './trips.js';
import { spanSums } from './spans.js';
import { forSums, unitSums, plainSums, partSums, rentSums, clauseSums, PARTLY } from './units.js';
import { daySums } from './daily.js';
import { thingsIn, bone as rootOf } from './loose.js';
import { dayDiff } from './dates.js';
import { sayMoney, sayNumber } from './say.js';

const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
const TOTAL = /\btotal\w*|\bin all\b|altogether|\bin sum\b|اجمالي|المجموع|مجموعها|بمجموع/;
const EQUAL = /\bequal\b|متساوي|\b(?:quarterly|monthly|yearly|half-yearly|weekly) (?:instal?lments?|payments?|parts)\b|\b(?:instal?lments?|cheques|checks|payments) of (?:aed|usd|eur|sar|\d)|(?:اقساط|دفعات|شيكات) (?:شهريه|ربع سنويه|سنويه)|(?:شيكات|دفعات|اقساط)[^.]{0,20}(?:قيمه|بقيمه|مبلغ) (?:كل|\d)/;
const PERSON = /^\s*\)?\s*(?:per|for (?:each|every|one)|each|every|لكل|عن كل)\s+(?:person|participant|employee|student|trainee|head|attendee|guest|شخص|مشارك|موظف|طالب|متدرب)/;
// "8 pcs x 1,850.00 = 14,800.00"
const FORMULA = /(?<![\d.,])(\d[\d,]*(?:\.\d+)?)\s*(?:\p{L}+\.?\s+){0,3}(?:[x×*]|في)\s*(?:[A-Z]{3}\s*)?(\d[\d,]*(?:\.\d+)?)\s*(?:[A-Z]{3}\s*|\p{L}+\s*)?=\s*(?:[A-Z]{3}\s*)?(\d[\d,]*(?:\.\d+)?)(?![\d])/giu;
const LOCAL = { AED: 5, SAR: 15 }; // the rate of VAT in the country, when the paper gives only the two amounts
const LONG_FORMULA = /(?<![\d.,])\d[\d,]*(?:\.\d+)?\s*(?:\p{L}+\.?\s+){0,2}(?:[x×*]\s*(?:[A-Z]{3}\s*)?\d[\d,]*(?:\.\d+)?\s*(?:(?!x\b)\p{L}+\.?\s*){0,2}){2,3}=\s*(?:[A-Z]{3}\s*)?\d[\d,]*(?:\.\d+)?(?![\d])/giu;
const num = (s) => Number(s.replace(/,/g, ''));

const textOf = (doc, f) => passageOf(doc, f.at).text;

// [{ ok, sure, calc, want, was, at, s, e, more: [evidence] }]
// "USD 10,000 at the rate of 3.6725: AED 36,725.00". One amount in each currency, or nothing is calculated.
const RATE = /(?:\brate\b|exchange|سعر (?:ال)?صرف|بسعر)[^\d\n]{0,40}?(\d{1,3}\.\d{2,6})(?![\d.,])|(?<![\d.,])1(?:\.0+)?\s*(?:usd|eur|gbp|دولار|يورو)\s*(?:=|is|equals|يساوي)\s*(?:aed|sar|kzt)?\s*(\d{1,3}\.\d{2,6})(?![\d.,])/g;
function exchanged(doc) {
  const rates = [];
  for (const g of doc.passages) for (const m of low(g.text).matchAll(RATE)) rates.push({ v: Number(m[1] ?? m[2]), g });
  const v = [...new Set(rates.map((r) => r.v))];
  if (v.length !== 1 || !(v[0] > 0) || Math.abs(v[0] - 1) < 0.001) return [];
  const T = totalsOf(doc);
  const plain = doc.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && !f.per && f.currency && f.value > v[0] * 1.5 && !['vat', 'unit_price', 'discount', 'penalty', 'old_total', 'prepayment', 'retention'].includes(f.role));
  const L = [...T.map((t) => ({ ...t, currency: t.currency ?? doc.currency })), ...plain.filter((f) => !T.some((t) => t.at === f.at && t.s === f.s))].filter((x) => x.currency);
  const cur = [...new Set(L.map((x) => x.currency))];
  if (cur.length !== 2) return [];
  const [a, b] = cur.map((c) => L.filter((x) => x.currency === c));
  const fits = (x, y) => [[x, y], [y, x]].some(([p, q]) => Math.abs(p.value * v[0] - q.value) <= (Number.isInteger(q.value) ? 0.51 : 0.02));
  const E = (x) => evidence(doc, x.at, x.s, x.e, { value: x.value });
  // The amount in the second currency is the one that was calculated: the last one in the text.
  const [from, to] = L.indexOf(a[a.length - 1]) < L.indexOf(b[b.length - 1]) || a.some((x) => T.includes(x)) ? [a, b] : [b, a];
  const t = to[to.length - 1];
  const one = (l) => new Set(l.map((x) => x.value)).size === 1;
  if (from.some((x) => fits(x, t))) return [{ ok: true, sure: true, want: t.value, was: t.value, currency: t.currency, calc: '', at: t.at, s: t.s, e: t.e, more: [E(from.find((x) => fits(x, t)))] }];
  if (!one(from) || !one(to)) return [];
  const f = from[0];
  const up = Math.abs(f.value * v[0] - t.value) < Math.abs(f.value / v[0] - t.value);
  const want = round2(up ? f.value * v[0] : f.value / v[0]);
  // A rate far away from both amounts belongs to something else.
  if (Math.abs(want - t.value) > want * 0.25) return [];
  return [{ ok: false, sure: true, want, was: t.value, currency: t.currency, calc: `${sayNumber(f.value, 2)} ${up ? 'x' : '/'} ${v[0]} = ${sayNumber(want, 2)}`, at: t.at, s: t.s, e: t.e, more: [E(f), evidence(doc, rates[0].g.id)] }];
}

// "Previous reading 48,200, current reading 50,050": the difference is the quantity in the bill.
const BEFORE_READ = /(?:previous|last|old|opening|start(?:ing)?) (?:meter )?reading\D{0,12}?(\d[\d,]*(?:\.\d+)?)|(?:ال)?قراءه (?:ال)?(?:سابقه|قديمه)\D{0,12}?(\d[\d,]*(?:\.\d+)?)/;
const NOW_READ = /(?:current|present|new|closing|end(?:ing)?) (?:meter )?reading\D{0,12}?(\d[\d,]*(?:\.\d+)?)|(?:ال)?قراءه (?:ال)?(?:حاليه|جديده)\D{0,12}?(\d[\d,]*(?:\.\d+)?)/;
function readings(doc) {
  const all = doc.passages.map((g) => ({ g, t: low(g.text) }));
  const find = (re) => { const l = all.map((x) => ({ x, m: re.exec(x.t) })).filter((y) => y.m); return l.length === 1 ? { g: l[0].x.g, v: num(l[0].m[1] ?? l[0].m[2]) } : null; };
  let [a, b] = [find(BEFORE_READ), find(NOW_READ)];
  const lines = doc.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines).filter((l) => l.qty && !l.cancelled);
  // "Previous reading | Current reading" over the numbers, or in the cell before them
  if (!a || !b) {
    const cells = (re) => doc.tables.flatMap((t) => t.rows.flatMap((row, r) => row.map((id, c) => ({ t, r, c, g: id ? passageOf(doc, id) : null })))).filter((x) => x.g && re.test(low(x.g.text)) && !/\d/.test(x.g.text));
    const value = (x) => { const g = [x.t.rows[x.r]?.[x.c + 1], x.t.rows[x.r + 1]?.[x.c]].map((id) => (id ? passageOf(doc, id) : null)).find((y) => y && cellNumber(y)); return g ? { g, v: cellNumber(g).value } : null; };
    const [p, q] = [cells(/(?:previous|last|old|opening)(?: meter)? reading|قراءه (?:ال)?(?:سابقه|قديمه)/), cells(/(?:current|present|new|closing)(?: meter)? reading|قراءه (?:ال)?(?:حاليه|جديده)/)];
    if (p.length === 1 && q.length === 1) { a ??= value(p[0]); b ??= value(q[0]); }
  }
  if (!a || !b || !(b.v >= a.v)) return [];
  const want = round2(b.v - a.v);
  const unit = /kwh|kw|m3|m³|cubic|unit|gallon|consum|كيلوواط|متر مكعب|وحده|استهلاك/;
  const hit = lines.filter((l) => unit.test(low(`${l.qtyLabel ?? ''} ${l.unit ?? ''} ${l.desc}`)));
  const l = hit.length === 1 ? hit[0] : lines.length === 1 ? lines[0] : null;
  if (!l || lines.some((x) => near(x.qty.value, want))) return l ? [{ ok: true, sure: true, unit: 'units', want, was: want, calc: `${sayNumber(b.v)} - ${sayNumber(a.v)} = ${sayNumber(want)}`, at: l.qty.at, s: 0, e: passageOf(doc, l.qty.at).text.length, more: [evidence(doc, a.g.id), evidence(doc, b.g.id)] }] : [];
  return [{ ok: false, sure: true, unit: 'units', want, was: l.qty.value, calc: `${sayNumber(b.v)} - ${sayNumber(a.v)} = ${sayNumber(want)}`, at: l.qty.at, s: 0, e: passageOf(doc, l.qty.at).text.length, more: [evidence(doc, a.g.id), evidence(doc, b.g.id)] }];
}

// "3 meals a day for 60 participants for 10 days, AED 15 for one meal, in total AED 27,000"
const EACH_DAY = /(?<![\d.,])(\d{1,2})\s+([a-z]{4,}|[\u0621-\u064A]{3,})\s+(?:a|per|each|every) day\b|(?<![\d.,])(\d{1,2})\s+([a-z]{4,}) daily\b|(?<![\d.,])(\d{1,2})\s+([\u0621-\u064A]{3,})\s+(?:يوميا|في اليوم|كل يوم)/u;
const root = (w) => w.replace(/^ال(?=\p{L}{3})/u, '').replace(/(?:es|s)$/, '').replace(/(?:ات|ه|ا)$/u, '');
function daily(doc) {
  if (!['contract', 'purchase_order', 'order', 'quote', 'letter'].includes(doc.type)) return [];
  const body = doc.passages.filter((g) => !g.table);
  const hits = body.map((g) => EACH_DAY.exec(low(g.text))).filter(Boolean);
  if (hits.length !== 1) return [];
  const m = hits[0];
  const [n, thing] = [Number(m[1] ?? m[3] ?? m[5]), root(m[2] ?? m[4] ?? m[6])];
  const free = doc.facts.filter((f) => !f.inGrid && !f.limit && f.at && !passageOf(doc, f.at).table);
  const one = (l) => (new Set(l.map((f) => f.value)).size === 1 ? l[0] : null);
  const people = one(doc.facts.filter((f) => f.role === 'headcount' && f.value > 1 && !f.inGrid && !passageOf(doc, f.at).table && !/(?:up to|at least|at most|maximum|minimum|more than|less than|لا يزيد|لا يقل|حد)\D{0,16}$/.test(low(textOf(doc, f).slice(0, f.s)))));
  const days = one(free.filter((f) => f.type === 'duration' && f.unit === 'day' && f.value > 1 && [null, 'term'].includes(f.role)));
  const price = one(free.filter((f) => f.type === 'money' && f.value > 0 && new RegExp(`(?:price|cost|rate|سعر|ثمن|تكلفه)[^\\d.]{0,30}${thing}[^\\d.]{0,24}$`, 'u').test(low(textOf(doc, f).slice(0, f.s))) || f.type === 'money' && new RegExp(`^\\s*(?:for (?:one|each|every|a)|per|each|لل|لكل |عن كل )\\s*(?:ال)?${thing}`, 'u').test(low(textOf(doc, f).slice(f.e, f.e + 40)))));
  const total = one(free.filter((f) => f.type === 'money' && ['total', 'contract_total'].includes(f.role) && f !== price));
  if (!people || !days || !price || !total) return [];
  const want = round2(n * people.value * days.value * price.value);
  const rate = vatRate(doc) ?? 5;
  const ok = [1, 1 + rate / 100].some((k) => near(want * k, total.value, 0.02));
  return [{ ok, sure: true, want, was: total.value, currency: total.currency, calc: `${sayNumber(n)} x ${sayNumber(people.value)} x ${sayNumber(days.value)} x ${sayMoney(price.value)} = ${sayMoney(want)}`, at: total.at, s: total.s, e: total.e, more: [evidence(doc, price.at, price.s, price.e), evidence(doc, people.at, people.s, people.e)] }];
}

// A table has the net sum, and a sentence gives the sum with VAT.
const NOW_WITH = /\b(?:so|which|becomes?|makes?|brings?|total|together|amounts? to|comes to|including|with vat)\b|(?:^|\s)(?:فيصبح|ليصبح|يصبح|تصبح|فتصبح|لتصبح|شامل\S*|اي|بمجموع|ليكون|فيكون)(?!\p{L})/u;
function withTax(doc) {
  if (!['contract', 'purchase_order', 'order', 'quote'].includes(doc.type)) return [];
  const net = doc.sections.filter((s) => s.kind === 'items').flatMap((s) => s.sums).filter((x) => ['total', 'subtotal'].includes(x.kind) && x.value > 0);
  if (net.length !== 1 || doc.sections.some((s) => s.sums.some((x) => x.kind === 'vat'))) return [];
  const out = [];
  for (const r of doc.facts.filter((f) => f.type === 'percent' && f.role === 'vat' && !f.inGrid && !passageOf(doc, f.at).table)) {
    const m = doc.facts.filter((f) => f.type === 'money' && f.at === r.at && !f.inGrid);
    if (m.length !== 1 || m[0].s < r.e || m[0].limit || !(m[0].vat === 'incl' || NOW_WITH.test(low(textOf(doc, m[0]).slice(r.e, m[0].s))))) continue;
    const [t, S0] = [m[0], net[0].value];
    const want = round2(S0 * (1 + r.value / 100));
    const ok = near(t.value, want, 0.02);
    if (!ok && (near(t.value, S0, 0.02) || t.value < want * 0.8 || t.value > want * 1.2)) continue;
    out.push({ ok, sure: true, want, was: t.value, currency: t.currency, calc: `${sayMoney(S0)} + ${sayNumber(r.value)}% = ${sayMoney(want)}`, at: t.at, s: t.s, e: t.e, more: [evidence(doc, net[0].at)] });
  }
  return out;
}

// "Warehouse: 9", "Sales: 8", "Total: 17": numbers in lines of text with their sum under them
const COUNT_LINE = /^\s*(?:[•*–-]\s*)?(\p{L}[^:|\t]{1,60}?)\s*(?:[:|\t]|\s[–-])\s*(\d{1,3}(?:,\d{3})+|\d{1,6})(?:\s+(\p{L}{2,14}))?\s*\.?$/u;
const COUNT_SUM = /^(?:(?:grand|whole) )?(?:totals?|sum|in all|altogether)(?:\s|$)|^(?:ال)?(?:مجموع|اجمالي)(?:\s|$)/;
const NOT_COUNT = /\b(?:date|no|nr|number of (?:the )?(?:order|contract|invoice)|note|contract|order|invoice|tel|phone|mobile|page|ref|year|room|vehicle|box|p\.?o|floor|unit|version|clause)\b|(?:^|\s)(?:ال)?(?:تاريخ|رقم|هاتف|جوال|عقد|سنه|غرفه|صفحه|بند)(?!\p{L})/u;
function countSums(doc) {
  const out = [];
  let run = [];
  for (const g of doc.passages) {
    if (g.table || (g.part && g.part !== 'body')) { run = []; continue; }
    let at = 0;
    for (const line of g.text.split('\n')) {
      const a = at;
      at += line.length + 1;
      if (!line.trim()) continue;
      const m = COUNT_LINE.exec(line.length === normal(line).n.length ? normal(line).n : line);
      const label = m ? low(m[1]).trim() : '';
      if (!m || findValues(line).some((v) => ['money', 'date', 'percent', 'duration', 'time', 'phone'].includes(v.type)) || (NOT_COUNT.test(label) && !COUNT_SUM.test(label))) { run = []; continue; }
      const s = a + line.lastIndexOf(m[2]);
      const x = { v: Number(m[2].replace(/,/g, '')), u: low(m[3] ?? ''), at: g.id, s, e: s + m[2].length };
      if (!COUNT_SUM.test(label) || s < a) { run.push(x); continue; }
      const units = new Set([...run.map((y) => y.u), x.u].filter(Boolean));
      if (run.length > 1 && units.size < 2 && x.v !== run.length && !run.every((y) => y.v === x.v)) {
        const want = run.reduce((p, y) => p + y.v, 0);
        out.push({ ok: want === x.v, sure: true, keep: true, unit: [...units][0] || 'in total', want, was: x.v, currency: null, calc: `${run.map((y) => sayNumber(y.v)).join(' + ')} = ${sayNumber(want)}`, at: x.at, s: x.s, e: x.e, more: run.slice(0, 3).map((y) => evidence(doc, y.at, y.s, y.e, { value: y.v })) });
      }
      run = [];
    }
  }
  return out;
}

export function textSums(doc) {
  const own = countSums(doc);
  return own.length ? [...own, ...moneySums(doc)] : moneySums(doc);
}
function moneySums(doc) {
  const out = [...exchanged(doc), ...readings(doc), ...daily(doc), ...withTax(doc)];
  const free = doc.facts.filter((f) => !f.inGrid);
  const rate = vatRate(doc);
  const people = [...new Set(free.filter((f) => f.role === 'headcount' && f.strong && !f.limit).map((f) => f.value))];
  const formulas = [];
  for (const x of sentences(doc)) {
    const text = x.text;
    const N = normal(text);
    let m;
    // "85 x USD 14 x 3 months = USD 3,570"
    for (const q of N.n.matchAll(LONG_FORMULA)) {
      const [left, right] = [q[0].slice(0, q[0].lastIndexOf('=')), q[0].slice(q[0].lastIndexOf('=') + 1)];
      const f3 = [...left.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((z) => num(z[0]));
      const t3 = /\d[\d,]*(?:\.\d+)?/.exec(right);
      const a3 = q.index + q[0].lastIndexOf('=') + 1 + t3.index;
      const at = N.span(a3, a3 + t3[0].length);
      const want = round2(f3.reduce((z, y) => z * y, 1));
      const r = { ok: near(want, num(t3[0]), 0.51), sure: true, want, was: num(t3[0]), calc: `${f3.map((z) => sayNumber(z, 2)).join(' x ')} = ${sayNumber(want, 2)}`, at: x.g.id, s: x.s + at[0], e: x.s + at[1], currency: doc.currency, more: [] };
      formulas.push(r);
      out.push(r);
    }
    FORMULA.lastIndex = 0;
    while ((m = FORMULA.exec(N.n))) {
      if (/[x×*]\s*(?:[a-z]{3}\s*)?$/i.test(N.n.slice(0, m.index))) continue;
      const [q, p, t] = [num(m[1]), num(m[2]), num(m[3])];
      const at = N.span(m.index + m[0].lastIndexOf(m[3]), m.index + m[0].lastIndexOf(m[3]) + m[3].length);
      const r = { ok: near(q * p, t, Math.max(0.011, q * 0.0051)), sure: true, want: round2(q * p), was: t, calc: `${sayNumber(q)} x ${sayNumber(p, 2)} = ${sayNumber(round2(q * p), 2)}`, at: x.g.id, s: x.s + at[0], e: x.s + at[1], more: [] };
      formulas.push(r);
      out.push(r);
    }
    if (x.g.table && /=/.test(text)) continue;
    const mine = free.filter((f) => f.at === x.g.id && f.type === 'money' && f.s >= x.s && f.e <= x.e);
    if (!mine.length || !(TOTAL.test(low(text)) || EQUAL.test(low(text)))) continue;
    const vals = findValues(text);
    const E = (f) => evidence(doc, f.at, f.s, f.e, { value: f.value });
    const counts = vals.filter((v) => ['number', 'count'].includes(v.type) && v.value > 1 && !(v.s <= 3 && /^\s*[).]/.test(text.slice(v.e))) && !/(?:no|nos|number|clause|article|annex|item|رقم|البند|الماده)\.?\s*$/i.test(low(text.slice(0, v.s))));
    // 120 desks at AED 550 each, in total AED 66,000
    const unit = mine.filter((f) => f.role === 'unit_price' && !f.per);
    const total = mine.filter((f) => f.role !== 'unit_price' && f.value > 0 && TOTAL.test(low(text.slice(Math.max(0, (mine.filter((y) => y.e <= f.s).pop()?.e ?? x.s) - x.s), f.s - x.s)) + ' ' + low(text.slice(f.e - x.s, f.e - x.s + 18))));
    if (unit.length === 1 && total.length === 1) {
      const [p, t] = [unit[0], total[0]];
      const after = low(text.slice(p.e - x.s, p.e - x.s + 40));
      const before = counts.filter((v) => x.s + v.e <= p.s);
      // "a daily allowance of SAR 300 to each employee for 4 days": the people and the days
      const around = `${low(text.slice(Math.max(0, p.s - x.s - 50), p.s - x.s))} ${after}`;
      if (/\b(?:daily|per day|a day|each day)\b|\b(?:person|participant|employee|student|guest) (?:and|per|a|each) (?:night|day)\b|يومي|عن كل يوم|في اليوم/.test(around) && /\b(?:to|for|per) (?:each|every|one)? ?(?:employee|person|participant|student|trainee|guest|delegate)|لكل (?:موظف|شخص|مشارك|طالب)/.test(around)) {
        const by = (re) => counts.filter((v) => re.test(low(text.slice(v.core?.[1] ?? v.e)))).map((v) => v.value);
        const nights = /\bnight\b/.test(around) ? by(/^\s*nights?\b/) : [];
        const days = nights.length ? [...new Set(nights)] : [...new Set(vals.filter((v) => v.type === 'duration' && v.unit === 'day').map((v) => v.value))];
        // "for seven persons and three nights": the people of the same sentence
        const here = by(/^\s*(?:persons?|people|participants?|guests?|students?|employees?|اشخاص|مشاركين|ضيوف)(?!\p{L})/u);
        const heads = here.length ? [...new Set(here)] : [...new Set([...people, ...doc.list.map((l) => l.rows.filter((r) => !r.cancelled).length)])];
        if (days.length === 1 && heads.length) {
          const ok = heads.some((n) => near(n * days[0] * p.value, t.value, 0.02));
          if (ok || heads.length === 1) out.push({ ok, sure: true, want: round2(heads[0] * days[0] * p.value), was: t.value, currency: t.currency, calc: `${sayNumber(heads[0])} x ${sayNumber(days[0])} x ${sayNumber(p.value, 2)} = ${sayNumber(round2(heads[0] * days[0] * p.value), 2)}`, at: t.at, s: t.s, e: t.e, more: [E(p)] });
        }
        continue;
      }
      // "The price for one person is 95, in total 23,750" with 250 guests in another clause
      const each = (PERSON.test(after) || /(?:price|cost|fee|rate) (?:of|for|per) (?:one |each |every |a )?(?:person|participant|employee|student|trainee|guest|attendee)\s*(?:is|:|=)?\s*(?:[a-z]{3}\s*)?$|\b(?:each|every) (?:person|participant|employee|student|trainee|guest|attendee|teacher|worker|volunteer|speaker|member) (?:gets|receives|is paid|has|pays)\s*(?:[a-z]{3}\s*)?$|(?:يحصل|يتقاضي|يستلم|يدفع) كل (?:شخص|مشارك|موظف|طالب|متدرب|معلم|عامل)[^\d.]{0,20}$|(?:سعر|تكلفه|رسوم) (?:ال)?(?:شخص|ضيف|مشارك|طالب|موظف|متدرب)(?: (?:ال)?واحد)?\s*(?:هو|هي|:)?\s*$/.test(low(text.slice(0, p.s - x.s)))) && !before.length;
      const q = each ? (people.length ? people : []) : before.length === 1 && counts.length === 1 && p.s - (x.s + before[0].e) <= 60 ? [before[0].value] : [];
      const k = [1, 1 + (rate ?? 5) / 100];
      const twice = /\b(?:per|each|every)\b.*\b(?:per|each|every|for \d)\b|(?:لكل|عن كل).*(?:لكل|عن كل|في اليوم|يوميا)/.test(after.split(/[,;.،]\s/)[0]);
      if (q.length && !twice) {
        const ok = q.some((n) => k.some((y) => near(n * p.value * y, t.value, 0.02)));
        if (ok || q.length === 1) out.push({ ok, sure: true, want: round2(q[0] * p.value), was: t.value, currency: t.currency, calc: `${sayNumber(q[0])} x ${sayNumber(p.value, 2)} = ${sayNumber(round2(q[0] * p.value), 2)}`, at: t.at, s: t.s, e: t.e, more: [E(p), ...(each ? free.filter((f) => f.role === 'headcount' && f.value === q[0]).slice(0, 1).map(E) : [])] });
      }
    }
    // four equal payments of AED 12,000
    if (EQUAL.test(low(text)) && !/%/.test(text)) {
      const i = low(text).search(EQUAL);
      const two = /(?:دفعت|قسط|شيك|جزء)(?:ين|ان)(?!\p{L})/u.exec(low(text)); // "دفعتين متساويتين": the word itself says two
      const n = counts.filter((v) => v.s <= i + 12 && v.s >= i - 40 && v.value <= 120).pop() ?? (two && Math.abs(two.index - i) < 40 ? { value: 2, s: two.index, e: two.index + two[0].length } : null);
      const part = n && mine.find((f) => f.s - x.s > n.e);
      if (part) {
        const big = mine.filter((f) => f !== part && f.value > part.value);
        const T = big.length ? big : totalsOf(doc).filter((t) => t.value > part.value);
        const ks = [1, 1 + (rate ?? 5) / 100, 1 / (1 + (rate ?? 5) / 100)];
        const hit = T.some((t) => ks.some((k) => near(n.value * part.value * k, t.value, 0.02 * n.value)));
        const single = new Set(T.map((t) => t.value)).size === 1 || (T.length > 1 && T.length < 5 && T.every((t) => ks.some((k) => near(t.value * k, T[0].value, 0.02))) && T.some((t) => t.value < part.value * n.value * 1.3 && t.value > part.value * n.value / 1.3));
        const advance = free.some((f) => ['prepayment', 'retention'].includes(f.role));
        if (hit || (single && (big.length || !advance))) out.push({ ok: hit, sure: true, want: round2(T[0].value / n.value), was: part.value, currency: part.currency, calc: `${sayNumber(n.value)} x ${sayNumber(part.value, 2)} = ${sayNumber(round2(n.value * part.value), 2)}${hit ? '' : `, not ${sayNumber(T[0].value, 2)}`}`, at: part.at, s: part.s, e: part.e, more: [evidence(doc, T[0].at, T[0].s, T[0].e, { value: T[0].value })] });
      }
    }
  }
  const E = (f) => evidence(doc, f.at, f.s, f.e, { value: f.value });
  const money = free.filter((f) => f.type === 'money');
  const say = (n) => sayNumber(n, 2);
  // "The basic salary is 9,000, the housing allowance 4,000 and the transport allowance 1,000. The monthly salary in total is 14,000."
  for (const g of doc.passages) {
    const mine = money.filter((f) => f.at === g.id && f.value > 0 && !f.limit).sort((a, b) => a.s - b.s);
    if (g.table || mine.length < 3 || /of which|including|\bincl\b|منها|شامل/.test(low(g.text))) continue;
    const lead = mine.map((f, i) => low(g.text.slice(i ? mine[i - 1].e : 0, f.s)));
    const last = mine.length - 1;
    if (!/\btotal\b|\bgross\b|in all|altogether|\bwhole\b|\bfull\b|اجمالي|المجموع|كامل/.test(lead[last]) || !lead.slice(0, last).every((t) => /salary|allowance|wage|راتب|بدل|علاوه/.test(t) && !/\btotal\b|\bgross\b|اجمالي/.test(t)) || new Set(mine.map((f) => f.per).filter(Boolean)).size > 1) continue;
    const want = round2(mine.slice(0, last).reduce((z, f) => z + f.value, 0));
    const f = mine[last];
    out.push({ ok: near(want, f.value, 0.02), sure: true, want, was: f.value, currency: f.currency, calc: `${mine.slice(0, last).map((x) => say(x.value)).join(' + ')} = ${say(want)}`, at: f.at, s: f.s, e: f.e, more: mine.slice(0, 2).map(E) });
  }
  // "220 lamps for the rooms: 140 table lamps and 80 floor lamps"
  const nounAfter = (t) => /^\s*((?:\p{Ll}[\p{L}-]*\s+){0,2}?\p{Ll}[\p{L}-]*s)(?![\p{L}])/u.exec(t)?.[1].split(/\s+/).pop();
  for (const g of doc.passages) {
    if (g.table) continue;
    for (const m of g.text.matchAll(/(?<![\d.,-])(\d[\d,]*)\s+([a-z]{3,}s)\b([^:.;\d]{0,40}):\s*([^.:;\n]+)/g)) {
      const parts = [...m[4].matchAll(/(?:^|,\s*|\band\s+)(\d[\d,]*)(?=\s+[a-z])/g)].map((x) => ({ n: num(x[1]), noun: nounAfter(m[4].slice(x.index + x[0].length)) }));
      if (parts.length < 2 || parts.some((p) => p.noun !== m[2]) || parts.length !== (m[4].match(/\d[\d,]*/g) ?? []).length) continue;
      const want = parts.reduce((z, p) => z + p.n, 0);
      out.push({ ok: want === num(m[1]), sure: true, unit: m[2], want, was: num(m[1]), calc: `${parts.map((p) => sayNumber(p.n)).join(' + ')} = ${sayNumber(want)}`, at: g.id, s: m.index, e: m.index + m[1].length, more: [] });
    }
  }
  // "The committee hears four projects by the following table:" over a table with a column "Project title"
  const bone = (w) => (/[\u0600-\u06ff]/.test(w) ? low(w).replace(/^(?:ال|لل)/, '').replace(/[اويهءئؤ]/g, '') : low(w).replace(/(?:ies|es|s|y|e)$/, ''));
  for (const t of doc.tables) {
    const i = doc.passages.findIndex((g) => g.table === t.id);
    const g = doc.passages[i - 1];
    if (i < 1 || !g || g.table || !/following|below|next table|التالي|الاتي|ادناه/.test(low(g.text)) || !/:\s*$/.test(g.text)) continue;
    const V = findValues(g.text).filter((v) => ['number', 'count'].includes(v.type) && Number.isInteger(v.value) && v.value > 1 && !(v.s <= 3 && /^\s*[).]/.test(g.text.slice(v.e))));
    if (V.length !== 1) continue;
    const noun = /^\s*(\p{L}{3,})/u.exec(g.text.slice(V[0].core?.[1] ?? V[0].e))?.[1];
    const head = (t.rows[0] ?? []).map((id) => (id ? passageOf(doc, id).text : ''));
    const k = noun && bone(noun).length > 2 ? head.findIndex((h) => h.split(/\s+/).some((w) => bone(w) === bone(noun))) : -1;
    if (k < 0 || head.some((h) => /qty|quantity|number of|pieces|الكميه|عدد/.test(low(h)))) continue;
    const rows = t.rows.slice(1).filter((r) => r[k] && passageOf(doc, r[k]).text.trim() && !TOTAL.test(low(r.map((id) => (id ? passageOf(doc, id).text : '')).join(' '))));
    if (rows.length < 2) continue;
    out.push({ ok: rows.length === V[0].value, sure: true, unit: rows.length === 1 ? 'row' : 'rows', want: rows.length, was: V[0].value, calc: `${sayNumber(rows.length)} rows in the table`, at: g.id, s: V[0].s, e: V[0].core?.[1] ?? V[0].e, more: [evidence(doc, rows[rows.length - 1][k])] });
  }
  // "The rent for one car is AED 2,400 a month. The rent for three cars is AED 7,200 a month."
  for (const g of doc.passages) {
    const mine = money.filter((f) => f.at === g.id);
    if (mine.length < 2) continue;
    const lead = (f) => normal(g.text.slice(Math.max(0, (mine.filter((y) => y.e <= f.s).pop()?.e ?? 0)), f.s)).n;
    const one = mine.map((f) => ({ f, m: (/^\s*\)?\s*(?:for|per|a|an|each|every)\b/i.test(lead(f)) && mine.some((y) => y.e <= f.s) ? null : /\b(?:one|each|every|a single)\s+([a-z]{3,})\b[^.]*$/i.exec(lead(f))) ?? /^\s*\)?\s*(?:for|per) (?:one|each|every|a)?\s*([a-z]{3,})\b/i.exec(normal(g.text.slice(f.e, f.e + 40)).n) })).filter((x) => x.m && !/^(?:month|year|week|day|the|each|every|one|all)$/i.test(x.m[1]));
    for (const f of mine) {
      const v = findValues(lead(f)).filter((x) => x.type === 'number' && x.value > 1 && Number.isInteger(x.value)).pop();
      const noun = v && /^\s*([a-z]{3,})/i.exec(lead(f).slice(v.core?.[1] ?? v.e))?.[1];
      const o = noun && one.find((x) => x.f !== f && noun.toLowerCase().replace(/(?:es|s)$/, '') === x.m[1].toLowerCase().replace(/e$/, '') || x.f !== f && noun.toLowerCase() === `${x.m[1].toLowerCase()}s`);
      if (!o || (o.f.per ?? null) !== (f.per ?? null) || o.f.value > f.value || PARTLY.test(low(lead(f).slice(0, v.s)))) continue;
      const want = round2(v.value * o.f.value);
      out.push({ ok: near(want, f.value, 0.02), sure: true, want, was: f.value, currency: f.currency, calc: `${sayNumber(v.value)} x ${say(o.f.value)} = ${say(want)}`, at: f.at, s: f.s, e: f.e, more: [E(o.f)] });
    }
  }
  // "AED 450 for each thesis" over a table "Reviewer | Theses | Sum"
  const one = (w) => low(w).replace(/^ال(?=\p{L}{3})/u, '').replace(/ses$/, 'sis').replace(/ies$/, 'y').replace(/s$/, '');
  for (const { f, unit } of ratesIn(doc)) {
    for (const s of doc.sections.filter((x) => ['items', 'people'].includes(x.kind) && x.at.amount >= 0 && x.at.price < 0)) {
      const t = doc.tables.find((x) => x.id === s.table);
      const col = (t?.rows[s.head] ?? []).findIndex((id) => id && passageOf(doc, id).text.trim().split(/\s+/).some((w) => one(w) === one(unit)));
      if (col < 0 || col === s.at.amount) continue;
      const L = s.lines.filter((l) => l.amount && !l.cancelled).map((l) => ({ l, n: t.rows[l.r]?.[col] ? findValues(passageOf(doc, t.rows[l.r][col]).text, { cell: true }).find((v) => ['number', 'count'].includes(v.type))?.value : null })).filter((x) => x.n > 0);
      if (L.length < 2) continue;
      const rate1 = [...new Set(L.map((x) => round2(x.l.amount.value / x.n)))].map((v) => ({ v, k: L.filter((x) => near(x.n * v, x.l.amount.value, 0.02)).length })).sort((a, b) => b.k - a.k)[0];
      if (rate1.k <= L.length / 2) continue;
      out.push({ ok: near(rate1.v, f.value, 0.02), sure: true, want: rate1.v, was: f.value, currency: f.currency, calc: `${say(L[0].l.amount.value)} / ${sayNumber(L[0].n)} = ${say(rate1.v)}`, at: f.at, s: f.s, e: f.e, more: [evidence(doc, L[0].l.amount.at)] });
    }
  }
  // "Three reviewers have read 13 theses. The price for one thesis is AED 450. We ask you to pay AED 5,850 in total."
  for (const g of doc.passages) {
    if (g.table) continue;
    const mine = money.filter((f) => f.at === g.id && !f.limit);
    const R = ratesIn(doc).filter((r) => r.f.at === g.id);
    const T = mine.filter((f) => f !== R[0]?.f && (/^\s*\)?\s*(?:in total|in all|altogether)\b/.test(low(g.text.slice(f.e, f.e + 20))) || /\b(?:in total|in all|altogether)\s*(?:[a-z]{3}\s*)?$/.test(low(g.text.slice(0, f.s)))));
    if (R.length !== 1 || T.length !== 1 || mine.length !== 2) continue;
    // "per room per night": the price has two measures, and the nights must be counted too.
    const twice = /^\s*\)?\s*(?:per|for (?:an?|one|each|every)|an?|each|every|\/)\s*[a-z]+(?: [a-z]+)?\s*(?:,|and)?\s*(?:per|for (?:one|each|every)|an?|each|every|\/)\s*[a-z]{3,}|^\s*(?:\S+\s+)?(?:لل|لكل |عن كل )\p{L}{3,}\s+(?:في ال|لكل |كل |بال|عن كل )\p{L}{3,}/u.test(low(passageOf(doc, R[0].f.at).text.slice(R[0].f.e)));
    const N1 = twice ? [] : [...new Set(doc.facts.filter((f) => ['number', 'count'].includes(f.type) && !f.inGrid && !f.limit && f.value > 1 && !PARTLY.test(low(passageOf(doc, f.at).text.slice(Math.max(0, f.s - 24), f.s))) && low(passageOf(doc, f.at).text.slice(f.core?.[1] ?? f.e)).split(/[.,;:\d]/)[0].trim().split(/\s+/).slice(0, 3).some((w) => w !== R[0].unit && one(w) === one(R[0].unit))).map((f) => f.value))];
    if (N1.length !== 1 || out.some((x) => x.at === T[0].at && x.s === T[0].s)) continue;
    const want = round2(N1[0] * R[0].f.value);
    out.push({ ok: [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, T[0].value, 0.02)), sure: true, want, was: T[0].value, currency: T[0].currency, calc: `${sayNumber(N1[0])} x ${say(R[0].f.value)} = ${say(want)}`, at: T[0].at, s: T[0].s, e: T[0].e, more: [E(R[0].f)] });
  }
  // "Waiting, 3 h x 120 | 360" in one row of a table
  for (const s of doc.sections.filter((x) => x.kind === 'items')) for (const l of s.lines) {
    if (!l.amount || l.cancelled || l.qty || l.price) continue;
    if ((normal(l.desc ?? '').n.match(/\s[x×*]\s/g) ?? []).length !== 1) continue;
    const m = /(?<![\d.,])(\d[\d,]*(?:\.\d+)?)\s*(?:h|hrs?|hours?|km|days?|nights?|trips?|visits?|pcs|pieces|units?|persons?|people|lessons?|pages?|weeks?|months?|ساعات|ساعه|ايام|ليال|زيارات|قطع|وحدات|اشخاص)\.?\s*[x×*]\s*(?:[a-z]{3}\s*)?(\d[\d,]*(?:\.\d+)?)(?![\d.,]*\d|\s*(?:cm|mm|m|ml|kg|h|hours?|days?|nights?|persons?|[x×*])\b)/iu.exec(normal(l.desc ?? '').n);
    if (!m) continue;
    const want = round2(num(m[1]) * num(m[2]));
    out.push({ ok: near(want, l.amount.value, 0.02), sure: true, want, was: l.amount.value, currency: l.amount.currency, calc: `${m[1]} x ${m[2]} = ${say(want)}`, at: l.amount.at, s: 0, e: passageOf(doc, l.amount.at).text.length, more: [evidence(doc, l.descAt)] });
  }
  // "The monthly rent is AED 3,500 and the rent for the whole period is AED 21,000" with a term of 6 months
  const terms = [...new Set(free.filter((f) => f.type === 'duration' && f.role === 'term' && !f.limit && ['month', 'year'].includes(f.unit)).map((f) => f.value * (f.unit === 'year' ? 12 : 1)))];
  const monthly = [...new Map(money.filter((f) => f.per === 'month' && !f.limit).map((f) => [f.value, f])).values()];
  // "Total per month | 9,300" in a table of the rent
  if (!monthly.length) { const l = doc.sections.flatMap((s) => s.sums).filter((x) => x.kind === 'total' && x.value > 0 && /per month|monthly|a month|each month|شهري|في الشهر/.test(low(x.label))); if (l.length === 1) monthly.push({ value: l[0].value, at: l[0].at, s: 0, e: passageOf(doc, l[0].at).text.length, currency: l[0].currency }); }
  if (terms.length === 1 && monthly.length === 1) for (const x of sentences(doc)) {
    const p = monthly[0];
    const t = money.filter((f) => f.at === x.g.id && f.s >= x.s && f.e <= x.e && f !== p && f.value > p.value);
    // "The total for the term is AED 56,700": the monthly price can stand in another clause.
    const forTerm = t.length === 1 && t[0].per !== 'month' && /\btotal (?:\w+ )?(?:for|over|of) (?:the )?(?:whole |entire |full |contract )?(?:term|period|duration)\b|(?:اجمالي|مجموع|قيمه)\S*(?: \S+){0,2} (?:عن|خلال|طوال|لكامل|كامل) (?:كامل )?(?:ال)?مده/.test(low(x.text));
    if (forTerm ? false : p.at !== x.g.id || p.s < x.s || p.e > x.e || t.length !== 1 || !(TOTAL.test(low(x.text)) || /whole (?:period|term|time)|entire (?:period|term)|المده كلها|كامل المده/.test(low(x.text)))) continue;
    const want = round2(terms[0] * p.value);
    // "The rent for one boat is AED 8,000 per month" and three boats: the months and the boats
    const single = /\b(?:one|each|every|per|a single) (?!month|year)[a-z]{3,}|(?:لكل|عن كل|كل) (?!شهر|سنه)\p{L}{3,}|\p{L}{3,} (?:ال)?واحده?(?!\p{L})/u.test(low(passageOf(doc, p.at).text));
    const times = [...new Set(free.filter((f) => ['number', 'count'].includes(f.type) && Number.isInteger(f.value) && f.value > 1 && f.value < 1000).map((f) => f.value))].find((n) => [1, 1 + (rate ?? 5) / 100].some((k) => near(want * n * k, t[0].value, 0.02)));
    if (single && !times && ![1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, t[0].value, 0.02))) continue;
    if (single && times) { out.push({ ok: true, sure: true, want: round2(want * times), was: t[0].value, currency: t[0].currency, calc: `${sayNumber(times)} x ${sayNumber(terms[0])} x ${say(p.value)} = ${say(round2(want * times))}`, at: t[0].at, s: t[0].s, e: t[0].e, more: [E(p)] }); continue; }
    out.push({ ok: [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, t[0].value, 0.02)), sure: true, want, was: t[0].value, currency: t[0].currency, calc: `${sayNumber(terms[0])} x ${say(p.value)} = ${say(want)}`, at: t[0].at, s: t[0].s, e: t[0].e, more: [E(p)] });
  }
  // "Sum AED 104,625, plus 5% VAT AED 5,231.25, together AED 109,856.25"
  for (const x of sentences(doc)) {
    const mine = money.filter((f) => f.at === x.g.id && f.s >= x.s && f.e <= x.e).sort((a, b) => a.s - b.s);
    if (mine.length !== 3 || mine[1].role !== 'vat' || mine[1].value >= mine[0].value) continue;
    const [p, t, w] = mine;
    if (!/(?:together|total|in all|altogether|\bsum|=|to pay|payable|المجموع|الاجمالي|اجمالي|بمجموع|اي)[^.;\d]{0,24}$/.test(low(x.g.text.slice(t.e, w.s)))) continue;
    const want = round2(p.value + t.value);
    out.push({ ok: near(want, w.value, 0.011), sure: true, want, was: w.value, currency: w.currency, calc: `${say(p.value)} + ${say(t.value)} = ${say(want)}`, at: w.at, s: w.s, e: w.e, more: [E(p), E(t)] });
  }
  // "Pay each student EUR 450 a month for five months" with six students, and the total in another clause
  for (const x of sentences(doc)) {
    const mine = money.filter((f) => f.at === x.g.id && f.s >= x.s && f.e <= x.e);
    const t0 = low(x.text);
    if (mine.length !== 1 || mine[0].limit || !/\b(?:each|every|per) (?:of the )?(?:employee|person|participant|student|trainee|guest|delegate|volunteer|intern|worker|researcher)|(?:لكل|كل) (?:موظف|شخص|مشارك|طالب|متدرب|باحث|متطوع)/.test(t0)) continue;
    const unit = /\b(?:monthly|a month|per month|each month)\b|شهري/.test(t0) ? 'month' : /\b(?:weekly|a week|per week|each week)\b|اسبوعي/.test(t0) ? 'week' : /\b(?:daily|a day|per day|each day)\b|يومي/.test(t0) ? 'day' : null;
    const time = [...new Set(findValues(x.text).filter((v) => v.type === 'duration' && v.unit === unit).map((v) => v.value))];
    const T = [...new Map(money.filter((f) => ['total', 'contract_total', 'grand'].includes(f.role) && f.value > mine[0].value * 2).map((f) => [f.value, f])).values()];
    const heads = [...new Set(people)];
    if (!unit || time.length !== 1 || T.length !== 1 || heads.length !== 1 || out.some((y) => y.at === T[0].at && y.s === T[0].s)) continue;
    const want = round2(heads[0] * time[0] * mine[0].value);
    out.push({ ok: near(want, T[0].value, 0.02), sure: true, want, was: T[0].value, currency: T[0].currency, calc: `${sayNumber(heads[0])} x ${sayNumber(time[0])} x ${say(mine[0].value)} = ${say(want)}`, at: T[0].at, s: T[0].s, e: T[0].e, more: [E(mine[0])] });
  }
  // "The cost is 9,600, at 800 for each student" with twelve students
  for (const x of sentences(doc)) {
    const mine = money.filter((f) => f.at === x.g.id && f.s >= x.s && f.e <= x.e).sort((a, b) => a.s - b.s);
    if (mine.length !== 2 || mine[0].value <= mine[1].value || mine.some((f) => f.limit)) continue;
    const [t, p] = mine;
    if (!/(?:\bat|\bat the rate of|\bthat is|\bi\.?e\.?|\bor|بواقع|بمعدل|اي)\s*(?:[a-z]{3}\s*)?$/.test(low(x.g.text.slice(t.e, p.s))) || !PERSON.test(low(x.g.text.slice(p.e, p.e + 40))) || out.some((y) => y.at === t.at && y.s === t.s)) continue;
    const heads = [...new Set(people)];
    if (heads.length !== 1) continue;
    const want = round2(heads[0] * p.value);
    out.push({ ok: [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, t.value, 0.02)), sure: true, want, was: t.value, currency: t.currency, calc: `${sayNumber(heads[0])} x ${say(p.value)} = ${say(want)}`, at: t.at, s: t.s, e: t.e, more: [E(p)] });
  }
  // "Two mowers at AED 34,000 each" and the line "Total: AED 68,000": one price, one number, one total in the whole paper
  if (!doc.sections.some((s) => s.kind === 'items')) {
    const each = money.filter((f) => f.role === 'unit_price' && !f.per && !f.limit);
    const T = [...new Map(money.filter((f) => ['total', 'contract_total'].includes(f.role) && !f.limit).map((f) => [f.value, f])).values()];
    const x = each.length === 1 && T.length === 1 && T[0].at !== each[0].at ? sentences(doc).find((y) => y.g.id === each[0].at && y.s <= each[0].s && y.e >= each[0].e) : null;
    const n = x ? findValues(x.text).filter((v) => v.type === 'number' && v.value > 1 && Number.isInteger(v.value) && x.s + v.e <= each[0].s && !/[\p{L}\d]-$|(?:no|nos|number|clause|article|item|rx|رقم|البند)\.?\s*$/iu.test(x.text.slice(0, v.s))) : [];
    if (n.length === 1 && /\bat (?:[a-z]{3}\s*)?$|[x×*]\s*(?:[a-z]{3}\s*)?$|بسعر\s*$/i.test(low(x.g.text.slice(0, each[0].s))) && !out.some((y) => y.at === T[0].at && y.s === T[0].s)) {
      const want = round2(n[0].value * each[0].value);
      out.push({ ok: [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, T[0].value, 0.02)), sure: true, want, was: T[0].value, currency: T[0].currency, calc: `${sayNumber(n[0].value)} x ${say(each[0].value)} = ${say(want)}`, at: T[0].at, s: T[0].s, e: T[0].e, more: [E(each[0])] });
    }
  }
  // "Total 40,572 / advance received 16,228.80 / balance to pay 24,343.20": lines that make one calculation
  for (const r of ledger(doc, money)) if (!out.some((x) => x.at === r.at && x.s === r.s)) out.push(r);
  // "One copy costs AED 22.40. The total is AED 33,600" and "1,500 copies"
  const singles = money.filter((f) => f.role === 'unit_price' && !f.per && !f.limit);
  const wholes = [...new Map(money.filter((f) => ['total', 'contract_total'].includes(f.role) && !f.limit).map((f) => [f.value, f])).values()];
  if (new Set(singles.map((f) => f.value)).size === 1 && wholes.length === 1 && !doc.sections.some((s) => s.kind === 'items')) {
    const [p, t] = [singles[0], wholes[0]];
    const [pre, post] = [low(textOf(doc, p).slice(Math.max(0, p.s - 60), p.s)).split(/[.;:]\s/).pop(), low(textOf(doc, p).slice(p.e, p.e + 40))];
    const w = (/(?:^|\s)(?:one|each|an?|every|single|per)\s+(\p{L}{3,})(?:\s+(?:costs?|is|will cost|for))?\s*(?:[a-z]{3}\s*)?$/u.exec(pre) ?? /^\s*(?:per|for (?:one|each|every|an?)|each|an?)\s+(\p{L}{3,}|kg)(?!\p{L})/u.exec(post))?.[1];
    // "A cook costs AED 400 per day, in total AED 2,400": the price is for a time, see unitSums
    if (w && !/^(?:day|week|month|year|hour|quarter)$/.test(w) && !/^\s*(?:per|an?|each|every)\s+(?:day|hour|night|visit)\b/.test(post)) {
      const stem = w.replace(/y$/, '').replace(/s$/, '');
      const n = [...new Set(doc.passages.filter((g) => !g.table).flatMap((g) => [...low(g.text).matchAll(new RegExp(`(?<![\\d.,/-])(\\d{1,3}(?:,\\d{3})+|\\d{1,6})\\s+(?:[a-z]+\\s+)?${stem}(?:y|s|es|ies)?(?![a-z])`, 'g'))].filter((m) => !/\b(?:of|per|each|every|clause|no\.?)\s*$/.test(low(g.text).slice(0, m.index))).map((m) => Number(m[1].replace(/,/g, '')))))].filter((x) => x > 1);
      const at0 = out.some((x) => x.at === t.at && x.s === t.s);
      if (n.length === 1 && !at0 && t.value > n[0] * p.value * 0.3 && t.value < n[0] * p.value * 3) { const want = round2(n[0] * p.value); out.push({ ok: [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, t.value, 0.51)), sure: true, want, was: t.value, currency: t.currency, calc: `${sayNumber(n[0])} x ${say(p.value)} = ${say(want)}`, at: t.at, s: t.s, e: t.e, more: [E(p)] }); }
    }
  }
  // "The price for one month is 27,000, that is 3,000 for each worker, and 324,000 for the year"
  const YEAR = /\b(?:annual|yearly|per (?:year|annum)|a year|for the (?:whole )?year|for (?:one|12) (?:year|months))\b|سنوي|(?:في|عن) (?:ال)?سنه/;
  const monthlyIn = [...new Map(money.filter((f) => f.per === 'month' && !f.limit && !/\b(?:each|every|one|per) (?!month)[a-z]+|لكل (?!شهر)|عن كل (?!شهر)/.test(low(textOf(doc, f).slice(f.e, f.e + 22)).split(/[,،.;]/)[0])).map((f) => [f.value, f])).values()];
  if (monthlyIn.length === 1) for (const y of money.filter((f) => f.at === monthlyIn[0].at && f !== monthlyIn[0] && f.per !== 'month' && f.value > monthlyIn[0].value * 6 && !f.limit)) {
    const t = low(textOf(doc, y));
    if (!YEAR.test(`${t.slice(Math.max(0, y.s - 32), y.s).split(/[.;]\s/).pop()} ${t.slice(y.e, y.e + 26).split(/[.,;،]/)[0]}`)) continue;
    const want = round2(12 * monthlyIn[0].value);
    out.push({ ok: [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, y.value, 0.51)), sure: true, want, was: y.value, currency: y.currency, calc: `12 x ${say(monthlyIn[0].value)} = ${say(want)}`, at: y.at, s: y.s, e: y.e, more: [E(monthlyIn[0])] });
  }
  // "5 days of 6 hours, 30 hours in total"
  for (const x of sentences(doc)) {
    const m = /(\d{1,3}) (days?|weeks?|sessions?|lessons?|visits?|months?)(?: (?:of|with|x|by))?(?: (?:of )?)(\d{1,3}) (hours?|days?|lessons?|sessions?)(?: each| a day| every day| per day)?[\s,;(–-]*(?:(?:that is|which is|together|in total|=)[\s:]*)?(\d{1,4}) \4(?: in total| altogether| in all|\b)/i.exec(x.text);
    if (!m || m[2].toLowerCase().replace(/s$/, '') === m[4].toLowerCase().replace(/s$/, '')) continue;
    const s = x.s + m.index + m[0].lastIndexOf(m[5]);
    out.push({ ok: Number(m[1]) * Number(m[3]) === Number(m[5]), sure: true, want: Number(m[1]) * Number(m[3]), was: Number(m[5]), unit: m[4], currency: null, calc: `${m[1]} x ${m[3]} = ${Number(m[1]) * Number(m[3])}`, at: x.g.id, s, e: s + m[5].length, more: [] });
  }
  // "delivers 120 tents at AED 480 for each tent, that is AED 57,600": the three stand in one sentence
  for (const x of sentences(doc)) {
    const mine = money.filter((f) => f.at === x.g.id && f.s >= x.s && f.e <= x.e).sort((a, b) => a.s - b.s);
    for (let i = 0; i + 1 < mine.length; i++) {
    const [p, t] = [mine[i], mine[i + 1]];
    if (p.role !== 'unit_price' || p.limit || t.limit || out.some((y) => y.at === t.at && y.s === t.s)) continue;
    const from = i ? mine[i - 1].e : x.s;
    const text = passageOf(doc, x.g.id).text;
    const between = low(text.slice(p.e, t.s));
    if (!/(?:\bthat is|\bi\.e\.?|\bwhich (?:is|makes|gives)|\bso|=|(?<!\p{L})(?:اي|يعني|بما يعادل|باجمالي|بمجموع|ما مجموعه))\s*(?:[a-z]{3}\s*)?$/u.test(between) || /\d|(?:day|night|week|month|year|hour|visit)s?\b|\b(?:and|x)\b|يوم|ليله|اسبوع|شهر|سنه|ساعه|زياره/.test(between)) continue;
    const vals = findValues(text.slice(from, p.s)).filter((v) => v.type !== 'code');
    const n = vals.filter((v) => ['number', 'count'].includes(v.type) && Number.isInteger(v.value) && v.value > 1 && !(/^\s*(?:clause\s+|البند\s+)?$/.test(low(text.slice(from, from + v.s))) && /^\s*[-.)]/.test(text.slice(from + v.e))));
    if (n.length !== 1 || vals.some((v) => ['duration', 'percent'].includes(v.type))) continue;
    const want = round2(n[0].value * p.value);
    const ok = [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, t.value, 0.02));
    if (ok || (t.value > want / 3 && t.value < want * 3)) out.push({ ok, sure: true, want, was: t.value, currency: t.currency, calc: `${sayNumber(n[0].value)} x ${say(p.value)} = ${say(want)}`, at: t.at, s: t.s, e: t.e, more: [E(p)] });
    }
  }
  // "USD 14 for each user per month, which makes USD 1,190 per month" with 85 users
  for (const x of sentences(doc)) {
    const mine = money.filter((f) => f.at === x.g.id && f.s >= x.s && f.e <= x.e).sort((a, b) => a.s - b.s);
    mine.forEach((p, i) => {
      const t = mine[i + 1];
      if (!t || p.value >= t.value) return;
      const m = /^\s*(?:for (?:each|every|one|an?)|per|each)\s+([a-z]{3,})(?:\s+(?:per|an?|each|every)\s+(day|week|month|quarter|year))?\s*[,(–-]?\s*(?:which (?:makes|is|gives)|that (?:makes|is)|this (?:makes|is)|makes|i\.e\.|=|or|so)\s*(?:[a-z]{3}\s*)?$/.exec(low(x.g.text.slice(p.e, t.s)));
      if (!m || /^(?:day|week|month|quarter|year|hour|night)$/.test(m[1]) || (m[2] && !new RegExp(`^\\s*(?:per|an?|each|every)\\s+${m[2]}\\b`).test(low(x.g.text.slice(t.e))))) return;
      const n = [...new Set([...low(doc.passages.filter((g) => !g.table).map((g) => g.text).join('\n')).matchAll(new RegExp(`(?<![\\d.,/-])(\\d{1,5})\\s+(?:[a-z]+\\s+)?${m[1]}(?:e?s)?\\b`, 'g'))].map((y) => Number(y[1])).filter((y) => y > 1))];
      if (n.length !== 1) return;
      const want = round2(n[0] * p.value);
      out.push({ ok: near(want, t.value, 0.51), sure: true, want, was: t.value, currency: t.currency, calc: `${sayNumber(n[0])} x ${say(p.value)} = ${say(want)}`, at: t.at, s: t.s, e: t.e, more: [E(p)] });
    });
  }
  // "USD 1,190 per month" and "USD 3,570 per quarter"
  const quarterly = [...new Map(money.filter((f) => f.per === 'quarter' && !f.limit).map((f) => [f.value, f])).values()];
  if (quarterly.length === 1 && monthlyIn.length === 1) { const want = round2(3 * monthlyIn[0].value); const y = quarterly[0]; out.push({ ok: near(want, y.value, 0.51), sure: true, want, was: y.value, currency: y.currency, calc: `3 x ${say(monthlyIn[0].value)} = ${say(want)}`, at: y.at, s: y.s, e: y.e, more: [E(monthlyIn[0])] }); }
  if (doc.type !== 'invoice') out.push(...spanSums(doc, { rate, done: out, E }));
  if (doc.type !== 'invoice') out.push(...unitSums(doc, { rates: ratesIn(doc), things: thingsIn(doc), one: rootOf, done: out, rate, E }));
  if (['contract', 'purchase_order', 'order', 'quote'].includes(doc.type)) out.push(...rentSums(doc, { done: out, E }));
  out.push(...forSums(doc, { done: out, E }));
  out.push(...clauseSums(doc, { done: out, rate: vatRate(doc), E }));
  out.push(...plainSums(doc, { rates: ratesIn(doc), things: thingsIn(doc), one: rootOf, done: out, rate, E }));
  if (['contract', 'purchase_order', 'order', 'quote'].includes(doc.type)) out.push(...daySums(doc, { done: out, rate, E }));
  if (['contract', 'purchase_order', 'order', 'quote'].includes(doc.type)) out.push(...partSums(doc, { done: out, rate, E }));
  // "Of this 5% VAT: AED 1,285.52": the tax inside the sum of the bill
  if (['invoice', 'contract', 'order', 'quote'].includes(doc.type) && rate) {
    const T1 = [...new Map(totalsOf(doc).map((t) => [t.value, t])).values()];
    for (const f of free.filter((x) => x.type === 'money' && x.role === 'vat' && !x.limit)) {
      const g = passageOf(doc, f.at);
      const t = low(g.text.slice(g.text.lastIndexOf('\n', f.s - 1) + 1, f.s));
      if (g.table || T1.length !== 1 || !/\bof (?:this|which|it)\b|\binclud(?:es|ing|ed)\b|\bincl\b|\btherein\b|\binside\b|\bcontains?\b|منها|من ذلك|شامل|(?:ي|ت)شمل|متضمن|(?:ي|ت)تضمن/.test(t)) continue;
      const want = round2((T1[0].value * rate) / (100 + rate));
      if (f.value > want * 3 || f.value < want / 3) continue;
      out.push({ ok: near(want, f.value, 0.05), sure: true, want, was: f.value, currency: f.currency, calc: `${say(T1[0].value)} x ${sayNumber(rate)} / ${sayNumber(100 + rate)} = ${say(want)}`, at: f.at, s: f.s, e: f.e, more: [evidence(doc, T1[0].at, T1[0].s ?? 0, T1[0].e ?? null, { value: T1[0].value })] });
    }
  }
  // A bill with one calculation and one total: the two must be the same.
  if (doc.type === 'invoice' && formulas.length === 1 && formulas[0].ok) {
    const T1 = totalsOf(doc).filter((t) => !t.table && !(t.at === formulas[0].at && t.s < formulas[0].e && t.e > formulas[0].s));
    const only = money.every((f) => T1.some((t) => t.at === f.at && t.s === f.s) || f.at === formulas[0].at || f.role === 'vat');
    if (only && T1.length && new Set(T1.map((t) => t.value)).size === 1) out.push({ ok: [1, 1 + (rate ?? 5) / 100].some((k) => near(formulas[0].was * k, T1[0].value, 0.02)), sure: true, want: formulas[0].was, was: T1[0].value, currency: T1[0].currency, calc: formulas[0].calc, at: T1[0].at, s: T1[0].s, e: T1[0].e, more: [evidence(doc, formulas[0].at, formulas[0].s, formulas[0].e, { value: formulas[0].was })] });
  }
  // "6 printers at AED 4,150 each: AED 24,900": the amount right after the price for one is the whole sum
  for (const x of sentences(doc)) {
    const mine = money.filter((f) => f.at === x.g.id && f.s >= x.s && f.e <= x.e).sort((a, b) => a.s - b.s);
    if (mine.length !== 2 || TOTAL.test(low(x.text)) || /%/.test(x.text)) continue;
    const [p, t] = mine;
    if (!/^\s*(?:each|apiece|per [a-z]+|for (?:one|each)|للوحده|لكل \p{L}+|لل\p{L}{3,})\s*[:=–-]\s*$/u.test(low(x.g.text.slice(p.e, t.s)))) continue;
    const q = findValues(x.g.text.slice(x.s, p.s)).filter((v) => ['number', 'count'].includes(v.type) && v.value > 1 && v.form === 'figures');
    if (q.length !== 1) continue;
    const want = round2(q[0].value * p.value);
    out.push({ ok: near(want, t.value, 0.0051 * q[0].value + 0.011), sure: true, want, was: t.value, currency: t.currency, calc: `${sayNumber(q[0].value)} x ${say(p.value)} = ${say(want)}`, at: t.at, s: t.s, e: t.e, more: [E(p)] });
  }
  // "AED 90 an hour" in the text and 90 in every row of the table
  for (const s of doc.sections.filter((q) => q.at.price >= 0)) {
    const L = s.lines.filter((l) => l.price && !l.cancelled);
    const told = [...new Map(money.filter((f) => f.role === 'unit_price' && f.strong && !f.limit).map((f) => [f.value, f])).values()];
    if (L.length < 3 || new Set(L.map((l) => l.price.value)).size !== 1 || told.length !== 1 || doc.sections.filter((q) => q.lines.some((l) => l.price)).length !== 1) continue;
    const ok = near(told[0].value, L[0].price.value, 0.011);
    out.push({ ok, sure: true, want: L[0].price.value, was: told[0].value, currency: told[0].currency, calc: ok ? '' : `The table has ${say(L[0].price.value)} in ${L.length} rows`, at: told[0].at, s: told[0].s, e: told[0].e, more: [evidence(doc, L[0].price.at)] });
  }
  // "650 for one lift, that is 5,200 for all lifts" with 8 lifts
  for (const x of sentences(doc)) {
    const mine = money.filter((f) => f.at === x.g.id && f.s >= x.s && f.e <= x.e).sort((a, b) => a.s - b.s);
    if (mine.length !== 2 || mine[0].value >= mine[1].value) continue;
    const [p, t] = mine;
    const text = x.g.text;
    if (!/(?:\bthat is|\bi\.e\.?|\bwhich (?:is|makes)|\bso|=|(?:^|\s)(?:اي|يعني|ما يعادل)|^\s*for (?:one|each|every|a single) [a-z]+(?: [a-z]+)?,? and)\s*$/.test(low(text.slice(p.e, t.s))) || !/^[^.;]{0,30}(?:for (?:all|the whole|every)|in total|altogether|لجميع|لكل|لكافه|للجميع|اجمالا)/.test(low(text.slice(t.e, x.e)))) continue;
    if (!/\b(?:one|each|per|every|single)\b|واحد|لكل|للوحده/.test(low(text.slice(x.s, t.s)))) continue;
    const n = [...new Set(free.filter((f) => ['number', 'count'].includes(f.type) && Number.isInteger(f.value) && f.value > 1 && f.value < 1000 && !f.limit).map((f) => f.value))];
    if (!n.length) continue;
    const ok = n.find((k) => near(k * p.value, t.value, 0.02 * k));
    const k = ok ?? (n.length === 1 ? n[0] : n.slice().sort((a, b) => Math.abs(a * p.value - t.value) - Math.abs(b * p.value - t.value))[0]);
    out.push({ ok: !!ok, sure: true, want: round2(k * p.value), was: t.value, currency: t.currency, calc: `${sayNumber(k)} x ${say(p.value)} = ${say(round2(k * p.value))}`, at: t.at, s: t.s, e: t.e, more: [E(p)] });
  }
  // "16,420, of which 11,700 for the allowance and 4,720 for the tickets"
  for (const w of money) {
    const parts = money.filter((f) => f.role === 'component' && f.at === w.at && f.whole.s === w.s);
    if (parts.length < 2 || /\brest\b|remain|الباقي|المتبقي/.test(low(passageOf(doc, w.at).text.slice(w.e, w.e + 200).split(/[.;؛](?=\s|$)|\n/)[0]))) continue;
    const sum = round2(parts.reduce((x, f) => x + f.value, 0));
    out.push({ ok: near(sum, w.value, 0.02), sure: true, want: sum, was: w.value, currency: w.currency ?? parts[0].currency, calc: `${parts.map((f) => say(f.value)).join(' + ')} = ${say(sum)}`, at: w.at, s: w.s, e: w.e, more: parts.slice(0, 4).map(E) });
  }
  // "4 buses", "6 months", "AED 4,000 for a bus per month": the whole price
  const STEM = (w) => low(w).replace(/^(?:لل|ال|ب)/, '').replace(/(?:ies|es|(?<![us])s|ه|ات)$/, '').slice(0, 5);
  const TWO = [
    /^\s*\)?\s*(?:is )?(?:per|for (?:an?|one|each|every|a single)|each|a|an|\/)\s*([a-z]{3,})\s*(?:,|and)?\s*(?:for|in|during|over)\s+(?:an?|one|each|every|the|a single)\s+(day|night|week|month|year)\b/,
    /^\s*\)?\s*(?:per|an?|each|every|for (?:one|each|every|a)|\/)\s*(day|night|week|month|year)\s*(?:,|and)?\s*(?:per|for (?:an?|one|each|every|a single)|each|\/)\s*([a-z]{3,})/,
    /^\s*\)?\s*(?:لل|لكل |عن كل |عن ال|ل)(\p{L}{3,})(?: ال?واحده?)?\s+(?:عن|في|لل|خلال)\s*(?:كل )?(?:ال)?(يوم|ليله|اسبوع|شهر|سنه)/u,
    /^\s*\)?\s*(?:في ال|لكل |عن كل |كل |بال|عن ال|لل)(يوم|ليله|اسبوع|شهر|سنه)(?: ال?واحده?)?\s+(?:لل|لكل |عن كل |عن ال)(\p{L}{3,})/u,
    /^\s*\)?\s*(شهريا|يوميا|سنويا|اسبوعيا)\s+(?:لل|لكل |عن كل |عن ال)(\p{L}{3,})/u,
  ];
  const LY = { شهريا: 'شهر', يوميا: 'يوم', سنويا: 'سنه', اسبوعيا: 'اسبوع' };
  const UNITS = /^(?:day|night|week|month|year|يوم|ليله|اسبوع|شهر|سنه)$/;
  // "for one bus for one month", "per month for each bus", "للحافلة الواحدة عن الشهر الواحد"
  const two = (t) => { for (const re of TWO) { const m = re.exec(t); if (!m) continue; const [x, y] = [LY[m[1]] ?? m[1], m[2]]; if (UNITS.test(x) !== UNITS.test(y)) return UNITS.test(x) ? [null, y, x] : [null, x, y]; } return null; };
  const double = money.filter((f) => !f.limit && !f.inGrid).map((f) => ({ f, m: two(low(textOf(doc, f).slice(f.e))) ?? /^\s*\)?\s*(?:per|for (?:an?|one|each|every)|each|\/)\s*([a-z]{3,})\s*(?:,|and)?\s*(?:(?:per|an?|each|every|\/)\s*)?(day|night|week|month|year)\b|^\s*\)?\s*(?:لل|لكل |عن كل )(\p{L}{3,})\s+(?:في ال|لكل |كل |بال|و?ال?)(يوم|ليله|اسبوع|شهر|سنه)/u.exec(low(textOf(doc, f).slice(f.e))) })).filter((x) => x.m);
  if (double.length && new Set(double.map((x) => x.f.value)).size === 1) {
    const { f: p, m } = double[0];
    const unit = { day: 'day', night: 'night', ليله: 'night', week: 'week', month: 'month', year: 'year', يوم: 'day', اسبوع: 'week', شهر: 'month', سنه: 'year' }[m[2] ?? m[4]];
    const noun = STEM(m[1] ?? m[3]);
    // "for one bus for one month": these two belong to the price.
    // "The deposit is returned within 7 days": a last day for something, not the time that is paid for
    const deadline = (f) => unit === 'day' && (!!f.from || /\b(?:within|in|after|before|not later than)\s+(?:the\s+)?(?:first\s+|next\s+)?(?:\S+\s*)?$|(?:خلال|بعد|قبل|في غضون)\s*(?:\S+\s*)?$/.test(low(textOf(doc, f).slice(Math.max(0, f.s - 24), f.core?.[0] ?? f.s + 1))) || /^\s*(?:before|after|ahead of|قبل|بعد)(?!\p{L})/u.test(low(textOf(doc, f).slice(f.e))));
    const own = (f) => f.value === 1 && double.some(({ f: q }) => f.at === q.at && f.s >= q.e && f.s - q.e < 45);
    const N1 = [...new Set(free.filter((f) => ['number', 'count'].includes(f.type) && Number.isInteger(f.value) && f.value > 0 && !f.limit && !own(f) && low(textOf(doc, f).slice(f.core?.[1] ?? f.e, (f.core?.[1] ?? f.e) + 60)).replace(/^\s*\([^)]*\)/, ' ').split(/[.,;:()\d]/)[0].trim().split(/\s+/).slice(0, 3).some((w) => STEM(w) === noun)).map((f) => f.value))];
    const D0 = unit === 'night' ? [...new Set([...low(doc.passages.map((g) => g.text).join('\n')).matchAll(/(?<![\d.,])(\d{1,2}) nights?\b|(?<![\d.,])(\d{1,2}) ليال/g)].map((x) => Number(x[1] ?? x[2])))] : [...new Set(free.filter((f) => f.type === 'duration' && !f.limit && !own(f) && !deadline(f) && (f.unit === unit || (unit === 'month' && f.unit === 'year')) && !['payment_days', 'warranty', 'delivery_days', 'penalty', 'notice'].includes(f.role)).map((f) => f.value * (f.unit === unit ? 1 : 12)))];
    // "Check-in: 10 March. Check-out: 14 March": 4 nights
    const st = unit === 'night' && !D0.length ? stayOf(doc) : null;
    const D1 = st ? [dayDiff(st.s.iso, st.e.iso)] : D0;
    // "AED 95 per user per month ... AED 51,300 for each year"
    if (unit === 'month' && N1.length === 1) for (const [re, n] of [[/^\s*\)?\s*(?:(?:for |in )?(?:each|every|one|per|a|the first) (?:\p{L}+ )?year\b|per annum|annually|yearly|سنويا|(?:لل|في ال|عن كل |لكل )سنه)/u, 12], [/^\s*\)?\s*(?:(?:for )?(?:each|every|one|per|a) quarter\b|quarterly|(?:لكل|عن كل) ربع)/u, 3]]) {
      const y = money.filter((f) => f !== p && !f.limit && f.value > p.value && re.test(low(textOf(doc, f).slice(f.e))));
      if (!y.length || new Set(y.map((f) => f.value)).size !== 1) continue;
      const want = round2(N1[0] * n * p.value);
      const ok = [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, y[0].value, 0.02));
      if (ok || (y[0].value < want * 1.5 && y[0].value > want / 1.5)) out.push({ ok, sure: true, want, was: y[0].value, currency: y[0].currency, calc: `${sayNumber(N1[0])} x ${n} x ${say(p.value)} = ${say(want)}`, at: y[0].at, s: y[0].s, e: y[0].e, more: [E(p)] });
    }
    const T = totalsOf(doc).filter((t) => !t.table);
    if (N1.length === 1 && D1.length === 1 && T.length && T[0].value > p.value * 2 && new Set(T.map((t) => t.value)).size === 1) {
      const want = round2(N1[0] * D1[0] * p.value);
      out.push({ ok: [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, T[0].value, 0.02)), sure: true, want, was: T[0].value, currency: T[0].currency, calc: `${sayNumber(N1[0])} x ${sayNumber(D1[0])} x ${say(p.value)} = ${say(want)}`, at: T[0].at, s: T[0].s, e: T[0].e, more: [E(p)] });
    }
  }
  // "translates 48 pages", "The rate is AED 55 per page", "pays AED 2,640": the three stand in different clauses
  const NOUN = /^\s*\)?\s*(?:per|each|for (?:one|each|every|a)|\/)\s+([a-z]{3,})|^\s*\)?\s*(?:لل|لكل |عن كل )(\p{L}{3,})/u;
  // A second measure that is not understood ("per camera and site"): nothing is calculated.
  const more1 = (t, m) => /^\s*(?:,|and|x|\/)?\s*(?:(?:per|for|each|every|an?|\/|in (?:the|a|one)|over|during)\s+(?:an? |one |each |every |the |single )?[a-z]{3,}|(?:عن|في|كل|لكل|لل|خلال)\s*\p{L}{3,})/u.test(t.slice(m[0].length));
  const priced = money.filter((f) => f.role === 'unit_price' && !f.per && !f.limit && !double.some((y) => y.f === f)).map((f) => { const t = low(textOf(doc, f).slice(f.e)); return { f, t, m: NOUN.exec(t) }; }).filter((x) => x.m && !more1(x.t, x.m));
  const TIME = /^(?:month|day|week|year|hour|quarter|person|employee|student|participant|night|شهر|يوم|اسبوع|سنه|ساعه|شخص|موظف|طالب)/;
  if (priced.length && new Set(priced.map((x) => x.f.value)).size === 1 && money.filter((f) => f.role === 'unit_price').every((f) => f.value === priced[0].f.value) && !out.some((o) => !o.ok)) {
    const p = priced[0];
    const noun = (p.m[1] ?? p.m[2]).replace(/^(?:ال)/, '');
    const same1 = (w) => w === noun || w === `${noun}s` || w === `${noun}es` || (noun.endsWith('y') && w === `${noun.slice(0, -1)}ies`);
    const count = TIME.test(noun) || p.m[2] ? [] : [...new Set(free.filter((f) => ['number', 'count'].includes(f.type) && !f.limit && f.value > 1 && !PARTLY.test(low(textOf(doc, f).slice(Math.max(0, f.s - 24), f.s))) && same1(/^\s*(?:\([^)]*\)\s*)?([a-z]+)/.exec(low(textOf(doc, f).slice(f.core?.[1] ?? f.e)))?.[1] ?? '')).map((f) => f.value))];
    const T = totalsOf(doc).filter((t) => !t.table);
    if (count.length === 1 && T.length && !doc.sections.some((s) => s.kind === 'items') && !free.some((f) => ['discount', 'change', 'new_total'].includes(f.role))) {
      const want = round2(count[0] * p.f.value);
      const ok = T.some((t) => [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, t.value, 0.02)));
      const t = T[0];
      if (ok || new Set(T.map((x) => x.value)).size === 1) out.push({ ok, sure: true, want, was: t.value, currency: t.currency, calc: `${sayNumber(count[0])} x ${say(p.f.value)} = ${say(want)}`, at: t.at, s: t.s, e: t.e, more: [E(p.f)] });
    }
  }
  // Goods in lines of text: "Tomatoes, 120 kg at AED 4.75 per kg", then "Total: AED 990.00"
  const goods = [];
  let other = false; // an amount that is not a price, a tax or a total
  for (const x of sentences(doc)) {
    if (x.g.table && (doc.sections.some((s) => s.table === x.g.table) || x.g.text.length < 30)) continue;
    const mine = money.filter((f) => f.at === x.g.id && f.s >= x.s && f.e <= x.e).sort((a, b) => a.s - b.s);
    if (!mine.length) continue;
    const vals = findValues(x.text).filter((v) => ['number', 'count'].includes(v.type) && v.value > 0 && v.form === 'figures');
    let from = 0;
    for (const f of mine) {
      const s = f.s - x.s;
      const before = vals.filter((v) => v.s >= from && v.e <= s);
      const at = /(?:\bat|@|\bx|بسعر|بقيمه)\s*(?:a (?:price|rate) of\s*)?$/.test(low(x.text.slice(from, s))) || f.role === 'unit_price';
      const q = before.filter((v) => v.noun || before.length === 1);
      if (at && q.length === 1 && s - q[0].e <= 60) goods.push({ q: q[0].value, p: f });
      else if (at || (!['vat', 'total', 'grand', 'subtotal', 'contract_total', 'penalty', 'guarantee'].includes(f.role) && !formulas.some((y) => y.at === f.at && y.s < f.e && y.e > f.s))) other = true;
      from = f.e - x.s;
    }
  }
  const T = totalsOf(doc);
  const tables = doc.sections.some((s) => s.kind === 'items' && s.lines.some((l) => l.amount || l.price));
  if (goods.length && ['contract', 'purchase_order', 'order', 'quote', 'invoice', 'purchase_request'].includes(doc.type) && !other && !tables && T.length && !out.length && !free.some((f) => f.role === 'discount')) {
    // "25 users: USD 12.00 per user and month", then "Total for 12 months"
    const unitOf = (x) => { const m = /^[^.;\d]{0,40}?(?:\b(?:per|and|a|each|every)|\/|(?:^|\s)(?:في|ل|لكل|عن كل|و)?(?:ال)?)\s*(month|week|day|year|شهر\p{L}*|اسبوع\p{L}*|يوم\p{L}*|سنه|سنوي\p{L}*)(?!\p{L})/u.exec(low(textOf(doc, x.p).slice(x.p.e, x.p.e + 60))); return m ? (/^(?:month|شهر)/.test(m[1]) ? 'month' : /^(?:week|اسبوع)/.test(m[1]) ? 'week' : /^(?:day|يوم)/.test(m[1]) ? 'day' : 'year') : null; };
    const units = new Set(goods.map(unitOf));
    const unit = [...units][0];
    const spans = unit ? [...new Set(doc.facts.filter((f) => f.type === 'duration' && !f.limit && (f.unit === unit || (unit === 'month' && f.unit === 'year')) && !['payment_days', 'warranty', 'delivery_days', 'penalty', 'notice'].includes(f.role)).map((f) => f.value * (f.unit === unit ? 1 : 12)))] : [1];
    const one = round2(goods.reduce((a, x) => a + x.q * x.p.value, 0));
    const fit = spans.find((n) => T.some((t) => [1, 1 + (rate ?? 5) / 100].some((k) => near(one * n * k, t.value, 0.02 * goods.length * n))));
    const times = unit ? fit ?? spans[0] : 1;
    const sum = round2(one * times);
    const ok = units.size === 1 && fit !== undefined || T.some((t) => [1, 1 + (rate ?? 5) / 100].some((k) => near(sum * k, t.value, 0.02 * goods.length)));
    const t = T.find((x) => x.kind !== 'grand') ?? T[0];
    if (ok || (units.size === 1 && (!unit || spans.length === 1) && new Set(T.map((x) => x.value)).size <= 2)) out.push({ ok, sure: true, want: sum, was: t.value, currency: t.currency, calc: `${times !== 1 ? `${sayNumber(times)} x (` : ''}${goods.map((x) => `${sayNumber(x.q)} x ${say(x.p.value)}`).join(' + ')}${times !== 1 ? ')' : ''} = ${say(sum)}`, at: t.at, s: t.s, e: t.e, more: goods.slice(0, 3).map((x) => E(x.p)) });
  }
  // "Premium: AED 8,400.00", "VAT 5%: AED 420.00", "Total: AED 8,820.00" in lines one under the other
  const lines = [];
  for (const g of doc.passages) {
    if (g.table || g.part !== 'body') { lines.push(null); continue; }
    let from = 0;
    for (const l of g.text.split('\n')) {
      const mine = money.filter((f) => f.at === g.id && f.s >= from && f.e <= from + l.length);
      // "Hosting: 3 months x USD 2,150 = USD 6,450": the amount of the line is the last one.
      if (mine.length > 1 && formulas.some((y) => y.at === g.id && y.s < mine[mine.length - 1].e && y.e > mine[mine.length - 1].s)) mine.splice(0, mine.length - 1);
      const end = mine.length === 1 && /^[\s.]*(?:[a-z]{3}|درهم\S*)?[\s.]*$/i.test(l.slice(mine[0].e - from));
      if (!l.trim()) lines.push(0); else lines.push(end && (mine[0].role !== 'unit_price' || /^\s*[-•]?\s*(?:less|discount|deduction|خصم)/.test(low(l))) ? { f: mine[0], t: low(l) } : null);
      from += l.length + 1;
    }
  }
  // "Hosting: USD 6,450", "Setup: USD 3,000", "Total: USD 9,450" in lines one under the other, and no tax
  const isTotal = (x) => x && /^\s*(?:the )?(?:grand |sub-?)?total\b|^\s*(?:sum|to pay|amount due|net|balance to pay)\b|^\s*(?:ال)?(?:اجمالي|مجموع|صافي)/.test(x.t);
  // An empty line between the last item and the total is only a space.
  for (let i = lines.length - 2; i > 0; i--) if (lines[i] === 0 && lines[i - 1] && !isTotal(lines[i - 1]) && isTotal(lines[i + 1])) lines.splice(i, 1);
  const v = lines.findIndex((x) => x && (x.f.role === 'vat' || /^(?:\S+ )?(?:vat|tax)\b|^(?:ال)?ضريبه/.test(x.t.trim())));
  const end = lines.findIndex(isTotal);
  if ((v < 0 || end < v) && end >= 2 && !out.some((o) => o.at === lines[end].f.at && o.s === lines[end].f.s)) {
    let a = end;
    while (a > 0 && lines[a - 1] && !isTotal(lines[a - 1])) a--;
    const items = lines.slice(a, end);
    const plain = (x) => /\p{L}{3}/u.test(x.t) && !['prepayment', 'retention', 'limit', 'penalty', 'guarantee', 'old_total', 'part'].includes(x.f.role) && !/advance|deposit|paid|already|balance|remain|budget|limit|مقدم|مدفوع|متبقي|الباقي/.test(x.t);
    if (items.length >= 2 && items.every(plain)) {
      const t = lines[end].f;
      const sum = round2(items.reduce((x, y) => x + (/discount|rebate|\bless\b|خصم/.test(y.t) ? -1 : 1) * Math.abs(y.f.value), 0));
      const ok = [1, 1 + (rate ?? 5) / 100].some((k) => near(sum * k, t.value, 0.011 * items.length));
      out.push({ ok, sure: true, want: sum, was: t.value, currency: t.currency, calc: `${items.map((x) => say(x.f.value)).join(' + ')} = ${say(sum)}`, at: t.at, s: t.s, e: t.e, more: items.slice(0, 4).map((x) => E(x.f)) });
    }
  }
  if (v > 0 && lines[v + 1] && lines[v - 1] && lines.filter((x) => x && (x.f.role === 'vat' || /^(?:\S+ )?(?:vat|tax)\b|^(?:ال)?ضريبه/.test(x.t.trim()))).length === 1 && /total|due|payable|to pay|اجمالي|المجموع|مستحق/.test(lines[v + 1].t)) {
    let a = v - 1;
    while (a > 0 && lines[a - 1]) a--;
    const items = lines.slice(a, v).map((x) => x.f);
    const bases = [round2(items.reduce((x, y) => x + y.value, 0)), items[items.length - 1].value];
    const [tax, total] = [lines[v].f, lines[v + 1].f];
    const ok = bases.some((b) => near(b + tax.value, total.value, 0.02));
    const base = items[items.length - 1];
    out.push({ ok, sure: true, want: round2(base.value + tax.value), was: total.value, currency: total.currency, calc: `${say(base.value)} + ${say(tax.value)} = ${say(round2(base.value + tax.value))}`, at: total.at, s: total.s, e: total.e, more: [E(base), E(tax)] });
    if (ok && rate !== null) { const b = bases.find((x) => near(x + tax.value, total.value, 0.02)); if (!near((b * rate) / 100, tax.value, 0.02)) out.push({ ok: false, sure: true, want: round2((b * rate) / 100), was: tax.value, currency: tax.currency, calc: `${say(b)} x ${sayNumber(rate)}% = ${say(round2((b * rate) / 100))}`, at: tax.at, s: tax.s, e: tax.e, more: [E(base)] }); }
    return out;
  }
  // Net + VAT = total with VAT, in lines of text
  // "four equal parts of 12,100 plus VAT": the VAT of the whole price does not belong to one part.
  const PART_OF = /(?:parts?|instal?lments?|payments?|shares?|tranches|cheques|(?:ال)?(?:دفعات|اقساط|اجزاء|شيكات)(?: \S+){0,3}) (?:of|at|each|بقيمه|قيمه كل \S+|مبلغ|بمبلغ)?\s*(?:[a-z]{2,4}\.?\s*)?$/;
  const text = free.filter((f) => f.type === 'money' && !f.per && !PART_OF.test(low(textOf(doc, f).slice(0, f.s))) && !['unit_price', 'part', 'stage', 'prepayment', 'retention', 'limit', 'change', 'old_total', 'new_total', 'penalty', 'guarantee'].includes(f.role));
  const vat = [...new Map(text.filter((f) => f.role === 'vat').map((f) => [f.value, f])).values()];
  const lead = (f) => { const t = passageOf(doc, f.at).text; const p = text.filter((x) => x.at === f.at && x.e <= f.s).pop(); return low(t.slice(Math.max(p?.e ?? 0, t.lastIndexOf('\n', f.s - 1) + 1), f.s)); };
  const gross = [...new Map(text.filter((f) => f.role === 'grand' || (f.role !== 'vat' && /\bgross\b|\b(?:with|incl\w*) (?:the )?(?:vat|tax)|(?<!غير )شامل|مع (?:ال)?ضريبه/.test(lead(f)) && !/\bnet\b/.test(lead(f))) || (f.vat === 'incl' && f.role !== 'vat')).map((f) => [f.value, f])).values()];
  const net = [...new Map([...text.filter((f) => f.role !== 'vat' && !gross.includes(f) && (f.role === 'subtotal' || f.vat === 'excl')).map((f) => ({ value: f.value, f })), ...(formulas.length === 1 && formulas[0].ok ? [{ value: formulas[0].was, f: formulas[0] }] : [])].map((x) => [x.value, x])).values()];
  // "VAT at 5% is AED 765, and the total is AED 16,065": the total that stands right after the VAT is the sum with VAT
  const open1 = !doc.sections.some((s) => s.kind === 'items' && s.sums.length) && !text.some((f) => f.role === 'discount')
    // "VAT 5% is included: AED 20": this tax is a part of the sum and is not added
    && !vat.some((v) => /\binclud|\bincl\b|\bof (?:this|which|it)\b|\bcontain|منها|من ذلك|(?<!غير )شامل|(?:ي|ت)شمل|متضمن|(?:ي|ت)تضمن/.test(lead(v)));
  if (!gross.length && vat.length === 1 && net.length === 1 && open1) {
    const order = doc.passages.map((g) => g.id);
    const next = text.filter((f) => f !== vat[0] && f.role !== 'vat' && f.vat !== 'excl' && f.value > net[0].value * 0.8 && (f.at === vat[0].at ? f.s >= vat[0].e && f.s - vat[0].e < 90 : order.indexOf(f.at) === order.indexOf(vat[0].at) + 1) && /\btotal\b|\bsum\b|\btogether\b|\bin all\b|\bto pay\b|(?:^|\s)(?:و)?(?:ال)?(?:اجمالي|مجموع)(?!\p{L})/u.test(lead(f)));
    if (next.length === 1) gross.push(next[0]);
  }
  if (vat.length === 1 && net.length === 1 && rate !== null && open1 && vat[0].at !== undefined) {
    const want = round2((net[0].value * rate) / 100);
    const ok = near(want, vat[0].value, 0.06);
    if (!ok && vat[0].value > want / 2 && vat[0].value < want * 2 && !near((net[0].value * rate) / (100 + rate), vat[0].value, 0.06)) {
      out.push({ ok, sure: true, want, was: vat[0].value, currency: vat[0].currency, calc: `${sayNumber(net[0].value, 2)} x ${sayNumber(rate)}% = ${sayNumber(want, 2)}`, at: vat[0].at, s: vat[0].s, e: vat[0].e, more: [evidence(doc, net[0].f.at, net[0].f.s, net[0].f.e, { value: net[0].value })] });
      if (gross.length === 1 && near(net[0].value + want, gross[0].value, 0.06)) gross.length = 0; // the total is right, the VAT is wrong
    }
  }
  if (gross.length === 1 && net.length === 1 && !text.some((f) => f.role === 'discount') && (vat.length === 1 || (!vat.length && (rate !== null || LOCAL[gross[0].currency])))) {
    const add = vat.length ? vat[0].value : round2((net[0].value * (rate ?? LOCAL[gross[0].currency])) / 100);
    const want = round2(net[0].value + add);
    const f = gross[0];
    out.push({ ok: near(want, f.value, 0.02), sure: true, want, was: f.value, currency: f.currency, calc: `${sayNumber(net[0].value, 2)} + ${sayNumber(add, 2)} = ${sayNumber(want, 2)}`, at: f.at, s: f.s, e: f.e, more: [evidence(doc, net[0].f.at, net[0].f.s, net[0].f.e, { value: net[0].value }), ...vat.slice(0, 1).map((v) => evidence(doc, v.at, v.s, v.e, { value: v.value }))] });
  }
  // "AED 400 per room per night": rooms times the price without the nights is not a calculation of the total.
  const two2 = money.filter((f) => /^\s*\)?\s*(?:per|for (?:an?|one|each|every)|an?|each|every|\/)\s*[a-z]+\s*(?:,|and)?\s*(?:per|for (?:one|each|every)|an?|each|every|\/)\s*[a-z]{3,}|^\s*(?:\S+\s+)?(?:لل|لكل |عن كل )\p{L}{3,}\s+(?:في ال|لكل |كل |بال|عن كل )\p{L}{3,}/u.test(low(textOf(doc, f).slice(f.e, f.e + 60))));
  const timed = (o) => PER.test(low(passageOf(doc, o.at).text.slice(o.e, o.e + 40))) || YEARLY.test(low(passageOf(doc, o.at).text.slice(o.e, o.e + 40)));
  const short1 = (o) => (o.calc.match(/ x /g) ?? []).length === 1 && !timed(o) && o.more.some((e) => two2.some((f) => e.at === f.at && e.s === f.s));
  return out.filter((o) => o.ok || o.keep === true || !((!o.keep && short1(o)) || out.some((p) => p.ok && p !== o && p.at === o.at && p.s === o.s)));
}

// Lines below each other, each with one amount: a total, what is taken off, the tax, and what is left to pay.
const L_VAT = /^(?:\+|plus|add|and)?\s*(?:\d+(?:\.\d+)?\s*%\s*)?(?:vat|v\.a\.t|tax|value added)|^(?:\+|يضاف|تضاف)?\s*(?:قيمه |مبلغ )?(?:ال)?ضريبه/;
const L_FINAL = /to (?:pay|be paid)\b|payable|balance|remain|outstanding|\bdue\b|left to|المستحق|المتبقي|الباقي|للدفع|الواجب|المطلوب/;
const L_MINUS = /^(?:less|minus|deduct)|discount|retention|\bkept\b|\bheld\b|advance|deposit|already paid|^(?:amount )?paid|prepaid|received|خصم|محتجز|المدفوع|دفعه مقدمه|الدفعه المقدمه|مسدد|يخصم|ناقص/;
const L_TOTAL = /total|^sum\b|^net\b|\bafter\b|subtotal|المجموع|اجمالي|الصافي|صافي|بعد/;
function ledger(doc, money) {
  const out = [];
  let run = null; let steps = []; let from = null;
  const reset = (v = null, f = null) => { run = v; steps = []; from = f; };
  const step = (f, label, all, E1) => {
    const total = L_TOTAL.test(label) && !/^(?:less|minus|خصم)/.test(label);
    const kind = L_VAT.test(label) ? 'vat' : L_FINAL.test(label) ? 'final' : total && !/^(?:advance|deposit|paid|retention)/.test(label) ? 'total' : L_MINUS.test(label) ? 'minus' : null;
    if (kind === 'vat' && /\bincl|included|شامل|متضمن/.test(all)) return;
    if (run === null) { if (kind === null || kind === 'total' || kind === 'final') reset(f.value, f); return; }
    if (kind === 'vat' || kind === 'minus') { steps.push({ f, k: kind === 'vat' || f.value < 0 ? 1 : -1 }); return; }
    const full = round2(steps.reduce((s, x) => s + x.k * x.f.value, run));
    if (near(full, f.value, 0.02)) { if (steps.length) out.push({ ok: true, sure: true, want: full, was: f.value, currency: f.currency, calc: calcOf(run, steps, full), at: f.at, s: f.s, e: f.e, more: [] }); if (kind) reset(f.value, f); return; }
    if (kind === null || !steps.length || steps.length > 5) { reset(f.value, f); return; }
    // A line can only inform, and a deposit can be added. When one way fits, nothing is wrong.
    let ways = [run];
    for (const x of steps) ways = ways.flatMap((v) => [v, v + x.f.value, v - x.f.value]);
    if (!ways.some((v) => near(v, f.value, 0.02)) && full > 0) out.push({ ok: false, sure: true, want: full, was: f.value, currency: f.currency, calc: calcOf(run, steps, full), at: f.at, s: f.s, e: f.e, more: [from, ...steps.map((x) => x.f)].slice(0, 4).map(E1) });
    reset(f.value, f);
  };
  const E1 = (x) => evidence(doc, x.at, x.s, x.e, { value: x.value });
  // "Net | 5,850.00", "VAT 5% | 292.50", "Total AED | 6,142.50": a small table with a label and an amount in each row
  for (const t of doc.tables) {
    if (doc.sections.some((s) => s.table === t.id && s.kind !== 'other')) continue;
    reset();
    for (const r of t.rows) {
      const cells = r.filter(Boolean).map((id) => passageOf(doc, id)).filter((g) => g.text.trim());
      const n = cells.length === 2 && /\p{L}{2}/u.test(cells[0].text) ? cellNumber(cells[1]) : null;
      if (!n || n.percent || findValues(cells[1].text).some((v) => ['date', 'code', 'duration'].includes(v.type))) { reset(); continue; }
      step({ value: n.value, currency: n.currency ?? doc.currency, at: cells[1].id, s: 0, e: cells[1].text.length }, low(cells[0].text).trim(), low(cells[0].text), E1);
    }
  }
  reset();
  for (const g of doc.passages) {
    if (g.table || (g.part && g.part !== 'body')) { reset(); continue; }
    let at = 0;
    for (const line of g.text.split('\n')) {
      const [a, b] = [at, at + line.length];
      at = b + 1;
      if (!line.trim()) continue;
      const mine = money.filter((f) => f.at === g.id && f.s >= a && f.e <= b);
      // Only "label, amount": no price for one unit, no sentence.
      if (mine.length !== 1 || mine[0].limit || mine[0].role === 'unit_price' || mine[0].s - a > 60 || b - mine[0].e > 24) { reset(); continue; }
      const f = mine[0];
      const label = low(g.text.slice(a, f.s)).replace(/^[\s•*–-]+/, '').trim();
      if (/[.;]\s+\p{L}/u.test(label)) { reset(); continue; }
      step(f, label, low(line), E1);
    }
  }
  return out;
}
const calcOf = (run, steps, full) => `${sayNumber(run, 2)}${steps.map((x) => ` ${x.k > 0 ? '+' : '-'} ${sayNumber(x.f.value, 2)}`).join('')} = ${sayNumber(full, 2)}`;

// "basic 6,000, housing 2,500, transport 700, total 9,200": a total that is the sum of the amounts before it is right,
// whatever else could be calculated with the numbers of the paper.
function addsUp(doc, x) {
  const g = passageOf(doc, x.at);
  const run = (l) => { for (let n = 2, s = l[l.length - 1] ?? 0; n <= Math.min(12, l.length); n++) { s = round2(s + l[l.length - n]); if (near(s, x.was, 0.011)) return n; } return 0; };
  const mine = doc.facts.filter((f) => f.at === x.at && f.type === 'money' && f.e <= x.s).sort((a, b) => a.s - b.s).map((f) => f.value);
  if (run(mine) >= 2) return true;
  const t = g?.table && doc.tables.find((y) => y.id === g.table);
  if (!t) return false;
  const r = t.rows.findIndex((y) => y.includes(x.at));
  const c = t.rows[r].indexOf(x.at);
  return run(t.rows.slice(0, r).map((y) => (y[c] ? cellNumber(passageOf(doc, y[c]))?.value : null)).filter((v) => typeof v === 'number')) >= 3;
}

// "tunes 14 pianos twice a year", 14 x 350 = 4,900 and "9,800 a year": the paper has one more number for this calculation
const TIMES = [[2, /\b(?:twice|two|both|second)\b|مرتين|مرتان|زيارتين|زيارتان|اثن/], [3, /\bthree\b|\bthrice\b|ثلاث/], [4, /\bfour\b|quarter|اربع|ربع/], [5, /\bfive\b|خمس/], [6, /\bsix\b/], [12, /month|twelve|شهر/], [52, /week|اسبوع/]];
function moreTimes(doc, x) {
  const k = x.want ? x.was / x.want : 0;
  const n = [k, k / (1 + 5 / 100)].map(Math.round).find((v, i) => v >= 2 && v <= 366 && near(x.want * v * (i ? 1.05 : 1), x.was, 0.02));
  if (!n) return false;
  const text = low(doc.passages.filter((g) => !g.table).map((g) => g.text.replace(/^\s*\(?\d{1,2}[.)-]/, ' ')).join('\n'));
  // "on Friday, 5 March and on Saturday, 6 March": two days
  const days = (g) => new Set(doc.facts.filter((f) => f.type === 'date' && f.at === g.id).flatMap((f) => f.days ?? [f.iso ?? `${f.pm}-${f.pd}`])).size;
  if (n < 11 && doc.passages.some((g) => days(g) === n)) return true;
  return TIMES.some(([v, re]) => v === n && re.test(text)) || new RegExp(`(?<![\\d.,/:-])${n}(?![\\d/:%]|[.,]\\d)`).test(text);
}

export function compareTextSums(doc) {
  const all = textSums(doc).filter((x) => x.ok || (!addsUp(doc, x) && !moreTimes(doc, x)));
  const findings = all.filter((x) => !x.ok).map((x) => ({
    key: `text-sum:${doc.file}:${x.at}:${x.s}`, kind: 'arithmetic', status: S.disagrees, title: `The calculation gives ${x.unit ? `${sayNumber(x.want)} ${x.unit}` : sayMoney(x.want, x.currency)}, and the ${titleOf(doc)} says ${x.unit ? `${sayNumber(x.was)} ${x.unit}` : sayMoney(x.was, x.currency)}`, detail: 'The numbers stand in one text and do not fit together.', calc: x.calc,
    evidence: [evidence(doc, x.at, x.s, x.e, { value: x.was }), ...x.more], data: { doc: doc.file, at: x.at, s: x.s, e: x.e, was: x.was, right: x.keep === true ? undefined : x.want, currency: x.currency },
  }));
  const good = all.filter((x) => x.ok);
  if (good.length) findings.push({ key: `text-sum-ok:${doc.file}`, kind: 'arithmetic', status: S.agrees, title: `The calculation in the text of the ${titleOf(doc)} is right`, detail: '', calc: good[0].calc, evidence: good.slice(0, 3).map((x) => evidence(doc, x.at, x.s, x.e, { value: x.was })), data: { doc: doc.file } });
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : `${good.length === 1 ? 'The calculation in the text is' : 'The calculations in the text are'} right.`, findings, none: !findings.length };
}
