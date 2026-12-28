// A letter or an e-mail can explain a difference: "From 1 May the price of the monitor is AED 640."
// Used only after a difference was found, and only when the letter says that something changes.

import { evidence } from './facts.js';
import { fold, low } from './normal.js';
import { findValues, round2 } from './values.js';
import { STATUS } from './checks.js';
import { list, sayMoney, sayNumber } from './say.js';

const CHANGE = /confirm|agree|accept|chang|\bnew\b|instead|increas|reduc|revis|amend|updat|from now|postpon|extend|replac|نوكد|موافق|نوافق|تعديل|يعدل|جديد|بدلا|زياده|تخفيض|تمديد|تاجيل|اتفقنا/;
const SMALL = new Set(['the', 'and', 'for', 'with', 'inch', 'من', 'مع']);
const key = (s) => fold(s).split(' ').filter((w) => w.length > 2 && !SMALL.has(w)).map((w) => w.replace(/s$/, ''));
const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;

export const isLetter = (d) => ['letter', 'unknown', 'annex', 'amendment'].includes(d.type) && CHANGE.test(low(d.passages.map((g) => g.text).join('\n')));

// The two values of a finding, and what kind of value it is
function sides(f) {
  const d = f.data ?? {};
  if (f.kind === 'price') return { type: 'money', vals: [d.pb, d.pa], item: d.item };
  if (f.kind === 'quantity') return { type: 'number', vals: [d.qb, d.qa], item: d.item };
  if (f.kind === 'total' || f.kind === 'date' || f.kind === 'term') return { type: f.kind === 'total' ? 'money' : f.kind === 'date' ? 'date' : 'duration', vals: [d.vb, d.va], item: null };
  return null;
}

export function findLetter(findings, letters) {
  const out = [];
  const seen = [];
  for (const f of findings) {
    const x = sides(f);
    if (!x || x.vals.some((v) => v === undefined || v === null)) continue;
    const item = x.item ? key(x.item) : null;
    let hit = null;
    for (const d of letters) for (const g of d.passages) {
      if (hit) break;
      const t = low(g.text);
      const row = g.table ? d.passages.filter((y) => y.table === g.table && y.r === g.r).map((y) => y.text).join(' ') : g.text;
      if (!g.table && !CHANGE.test(t)) continue;
      if (item && item.filter((w) => key(row).includes(w)).length < Math.min(2, item.length)) continue;
      const v = findValues(g.text, { cell: !!g.table }).find((y) => (x.type === 'date' ? y.iso === x.vals[0] : ['money', 'number', 'count', 'duration'].includes(y.type) && near(y.value ?? NaN, x.vals[0])));
      if (v) hit = { d, g, v };
    }
    if (!hit) continue;
    seen.push(hit.d);
    out.push({ ...f, status: STATUS.explained, detail: `Explained by "${hit.d.file}".`, explainedBy: [hit.d.file], evidence: [f.evidence[0], evidence(hit.d, hit.g.id, hit.v.s, hit.v.e, { value: x.vals[0] }), ...f.evidence.slice(1)] });
  }
  return { out, seen };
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
    const files = [...new Set(mine.flatMap((f) => f.explainedBy ?? []))];
    out.push({ ...t, status: STATUS.explained, detail: `The change in ${list(files.map((n) => `"${n}"`))} makes this difference.`, calc: `${mine.map((f) => `${sayNumber(f.data.effect, 2)}`).join(' + ')} = ${sayMoney(sum, t.data.currency)}`, explainedBy: files, evidence: [...t.evidence, ...mine.flatMap((f) => f.evidence.slice(1, 2))].slice(0, 6) });
  }
  return out;
}
