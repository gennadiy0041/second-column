// Calculations that stand in sentences: "120 desks at AED 550 each, in total AED 66,000", "four equal payments of AED 12,000",
// "Net AED 145,400, VAT AED 7,270, total with VAT AED 152,670". The tables are calculated in checks.js.
// A sentence is judged only when it surely holds a complete calculation. Everything else is left alone.

import { evidence, totalsOf, vatRate } from './facts.js';
import { low, normal } from './normal.js';
import { passageOf } from './read.js';
import { findValues, round2 } from './values.js';
import { sentences } from './changes.js';
import { STATUS as S, titleOf } from './checks.js';
import { sayMoney, sayNumber } from './say.js';

const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
const TOTAL = /\btotal\w*|\bin all\b|altogether|\bin sum\b|اجمالي|المجموع|مجموعها|بمجموع/;
const EQUAL = /\bequal\b|متساوي/;
const PERSON = /^\s*\)?\s*(?:per|for (?:each|every|one)|each|every|لكل|عن كل)\s+(?:person|participant|employee|student|trainee|head|attendee|guest|شخص|مشارك|موظف|طالب|متدرب)/;
// "8 pcs x 1,850.00 = 14,800.00"
const FORMULA = /(?<![\d.,])(\d[\d,]*(?:\.\d+)?)\s*(?:\p{L}+\.?\s+){0,3}(?:[x×*]|في)\s*(?:[A-Z]{3}\s*)?(\d[\d,]*(?:\.\d+)?)\s*(?:[A-Z]{3}\s*|\p{L}+\s*)?=\s*(?:[A-Z]{3}\s*)?(\d[\d,]*(?:\.\d+)?)(?![\d])/gu;
const num = (s) => Number(s.replace(/,/g, ''));

// [{ ok, sure, calc, want, was, at, s, e, more: [evidence] }]
export function textSums(doc) {
  const out = [];
  const free = doc.facts.filter((f) => !f.inGrid);
  const rate = vatRate(doc);
  const people = [...new Set(free.filter((f) => f.role === 'headcount' && f.strong && !f.limit).map((f) => f.value))];
  const formulas = [];
  for (const x of sentences(doc)) {
    const text = x.text;
    const N = normal(text);
    let m;
    FORMULA.lastIndex = 0;
    while ((m = FORMULA.exec(N.n))) {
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
    const unit = mine.filter((f) => f.role === 'unit_price' && f.per !== 'month');
    const total = mine.filter((f) => f.role !== 'unit_price' && f.value > 0 && TOTAL.test(low(text.slice(Math.max(0, (mine.filter((y) => y.e <= f.s).pop()?.e ?? x.s) - x.s), f.s - x.s)) + ' ' + low(text.slice(f.e - x.s, f.e - x.s + 18))));
    if (unit.length === 1 && total.length === 1) {
      const [p, t] = [unit[0], total[0]];
      const after = low(text.slice(p.e - x.s, p.e - x.s + 40));
      const before = counts.filter((v) => x.s + v.e <= p.s);
      const each = PERSON.test(after) && !before.length;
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
      const n = counts.filter((v) => v.s <= i + 12 && v.s >= i - 40 && v.value <= 120).pop() ?? null;
      const part = n && mine.find((f) => f.s - x.s > n.e);
      if (part) {
        const big = mine.filter((f) => f !== part && f.value > part.value);
        const T = big.length ? big : totalsOf(doc).filter((t) => t.value > part.value);
        const ks = [1, 1 + (rate ?? 5) / 100, 1 / (1 + (rate ?? 5) / 100)];
        const hit = T.some((t) => ks.some((k) => near(n.value * part.value * k, t.value, 0.02 * n.value)));
        const single = new Set(T.map((t) => t.value)).size === 1;
        const advance = free.some((f) => ['prepayment', 'retention'].includes(f.role));
        if (hit || (single && (big.length || !advance))) out.push({ ok: hit, sure: true, want: round2(T[0].value / n.value), was: part.value, currency: part.currency, calc: `${sayNumber(n.value)} x ${sayNumber(part.value, 2)} = ${sayNumber(round2(n.value * part.value), 2)}, not ${sayNumber(T[0].value, 2)}`, at: part.at, s: part.s, e: part.e, more: [evidence(doc, T[0].at, T[0].s, T[0].e, { value: T[0].value })] });
      }
    }
  }
  // Net + VAT = total with VAT, in lines of text
  const text = free.filter((f) => f.type === 'money' && !f.per && !['unit_price', 'part', 'stage', 'prepayment', 'retention', 'limit', 'change', 'old_total', 'new_total', 'penalty', 'guarantee'].includes(f.role));
  const vat = [...new Map(text.filter((f) => f.role === 'vat').map((f) => [f.value, f])).values()];
  const lead = (f) => { const t = passageOf(doc, f.at).text; return low(t.slice(t.lastIndexOf('\n', f.s - 1) + 1, f.s)); };
  const gross = [...new Map(text.filter((f) => f.role === 'grand' || (f.role !== 'vat' && /\bgross\b|\b(?:with|incl\w*) (?:the )?(?:vat|tax)|شامل|مع (?:ال)?ضريبه/.test(lead(f)) && !/\bnet\b/.test(lead(f))) || (f.vat === 'incl' && f.role !== 'vat')).map((f) => [f.value, f])).values()];
  const net = [...new Map([...text.filter((f) => f.role !== 'vat' && !gross.includes(f) && (f.role === 'subtotal' || f.vat === 'excl')).map((f) => ({ value: f.value, f })), ...(formulas.length === 1 && formulas[0].ok ? [{ value: formulas[0].was, f: formulas[0] }] : [])].map((x) => [x.value, x])).values()];
  if (gross.length === 1 && net.length === 1 && !text.some((f) => f.role === 'discount') && (vat.length === 1 || (!vat.length && rate !== null))) {
    const add = vat.length ? vat[0].value : round2((net[0].value * rate) / 100);
    const want = round2(net[0].value + add);
    const f = gross[0];
    out.push({ ok: near(want, f.value, 0.02), sure: true, want, was: f.value, currency: f.currency, calc: `${sayNumber(net[0].value, 2)} + ${sayNumber(add, 2)} = ${sayNumber(want, 2)}`, at: f.at, s: f.s, e: f.e, more: [evidence(doc, net[0].f.at, net[0].f.s, net[0].f.e, { value: net[0].value }), ...vat.slice(0, 1).map((v) => evidence(doc, v.at, v.s, v.e, { value: v.value }))] });
  }
  return out;
}

export function compareTextSums(doc) {
  const all = textSums(doc);
  const findings = all.filter((x) => !x.ok).map((x) => ({
    key: `text-sum:${doc.file}:${x.at}:${x.s}`, kind: 'arithmetic', status: S.disagrees, title: `The calculation gives ${sayMoney(x.want, x.currency)}, and the ${titleOf(doc)} says ${sayMoney(x.was, x.currency)}`, detail: 'The numbers stand in one text and do not fit together.', calc: x.calc,
    evidence: [evidence(doc, x.at, x.s, x.e, { value: x.was }), ...x.more], data: { doc: doc.file, at: x.at, s: x.s, e: x.e, was: x.was, right: x.want, currency: x.currency },
  }));
  const good = all.filter((x) => x.ok);
  if (good.length) findings.push({ key: `text-sum-ok:${doc.file}`, kind: 'arithmetic', status: S.agrees, title: `The calculation in the text of the ${titleOf(doc)} is right`, detail: '', calc: good[0].calc, evidence: good.slice(0, 3).map((x) => evidence(doc, x.at, x.s, x.e, { value: x.was })), data: { doc: doc.file } });
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : `${good.length === 1 ? 'The calculation in the text is' : 'The calculations in the text are'} right.`, findings, none: !findings.length };
}
