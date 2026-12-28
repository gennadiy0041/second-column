// "Four cheques of AED 21,000 each" in a lease, and the list of the cheques: their number, and no cheque after the last day.

import { evidence } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { cellNumber } from './tables.js';
import { sayDate } from './dates.js';

const CHEQUES = /^\s*(?:\(\s*\d+\s*\)\s*)?(?:(?:equal|post-?dated|quarterly|monthly|bank|separate|uniform)\s+)*(?:cheques|checks)\b|^\s*(?:\(\s*\d+\s*\)\s*)?شيكات(?!\p{L})/u;
const SOME = /\b(?:first|last|next|remaining|rest|other|further|extra|additional|returned|bounced)\s*$|(?:اول|اخر|باقي|بقيه)\s*$/;
const RENT = /\b(?:rent|lease|tenant|tenancy)\b|ايجار|مستاجر/;
const HEAD = /\b(?:cheques?|checks?)\b|شيك/;
const numbered = (doc) => doc.facts.filter((f) => ['number', 'count'].includes(f.type) && Number.isInteger(f.value) && f.value > 1 && f.value < 40 && !f.limit)
  .filter((f) => { const t = low(passageOf(doc, f.at).text); return CHEQUES.test(t.slice(f.e)) && !SOME.test(t.slice(Math.max(0, f.s - 30), f.s)); });

// [{ day, at }] of a table with a cheque in each row
function rowsOf(doc) {
  const out = [];
  for (const t of doc.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const wide = Math.max(0, ...t.rows.map((r) => r.length));
    const heads = [...Array(wide).keys()].map((c) => low(cell(0, c)?.text ?? ''));
    if (!heads.some((h) => HEAD.test(h))) continue;
    for (let r = 1; r < t.rows.length; r++) {
      const day = doc.facts.find((f) => f.type === 'date' && f.iso && !f.invalid && !f.partial && t.rows[r].includes(f.at));
      if (day && [...Array(wide).keys()].some((c) => cell(r, c) && cell(r, c).id !== day.at && cellNumber(cell(r, c)))) out.push(day);
    }
  }
  return out;
}

// null when the two papers do not both speak of cheques
export function takeCheques(deal, paper) {
  const rows = ['contract', 'policy'].includes(paper.type) ? [] : rowsOf(paper);
  const mine = numbered(deal);
  if (rows.length < 2 || !HEAD.test(low(deal.passages.map((g) => g.text).join('\n')))) return null;
  const findings = [];
  const good = [];
  const N = (f) => evidence(deal, f.at, f.s, f.e, { value: f.value });
  const last = evidence(paper, rows[rows.length - 1].at);
  const wrong = mine.filter((f) => f.value !== rows.length);
  if (wrong.length) findings.push({ key: `cheques:${deal.file}|${paper.file}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(deal)} says ${wrong[0].value} cheques, the list in "${paper.file}" has ${rows.length}`, detail: wrong.length < mine.length ? `Another place of the ${titleOf(deal)} says ${mine.find((f) => !wrong.includes(f)).value}.` : '', evidence: [N(wrong[0]), last, ...mine.filter((f) => !wrong.includes(f)).slice(0, 1).map(N)], data: { a: deal.file, b: paper.file, what: 'cheques', va: wrong[0].value, vb: rows.length } });
  else if (mine.length) good.push(N(mine[0]), last);
  const ends = deal.facts.filter((f) => f.type === 'date' && f.role === 'end' && f.strong && f.iso && !f.invalid);
  if (RENT.test(low(deal.passages.map((g) => g.text).join('\n'))) && new Set(ends.map((f) => f.iso)).size === 1) {
    const late = rows.filter((f) => f.iso > ends[0].iso);
    const E = evidence(deal, ends[0].at, ends[0].s, ends[0].e, { value: ends[0].iso });
    if (late.length) findings.push({ key: `cheque-day:${deal.file}|${paper.file}`, kind: 'date', status: S.disagrees, title: `A cheque in "${paper.file}" is dated ${sayDate(late[0].iso)}, the ${titleOf(deal)} ends on ${sayDate(ends[0].iso)}`, detail: 'A cheque for the rent must not be later than the last day.', evidence: [evidence(paper, late[0].at, late[0].s, late[0].e, { value: late[0].iso }), E], data: { a: deal.file, b: paper.file } });
    else good.push(E, last);
  }
  return findings.length || good.length ? { findings, good } : null;
}
