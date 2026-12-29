// "Four cheques of AED 21,000 each" in a lease, and the list of the cheques: their number, and no cheque after the last day.

import { evidence, sentenceAt } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { cellNumber } from './tables.js';
import { sayDate } from './dates.js';

const CHEQUES = /^\s*(?:\(\s*\d+\s*\)\s*)?(?:(?:equal|post-?dated|quarterly|monthly|bank|separate|uniform)\s+)*(?:cheques|checks)\b|^\s*(?:\(\s*\d+\s*\)\s*)?شيكات(?!\p{L})/u;
const SOME = /\b(?:first|last|next|remaining|rest|other|further|extra|additional|returned|bounced)\s*$|(?:اول|اخر|باقي|بقيه)\s*$/;
const RENT = /\b(?:rent|lease|tenant|tenancy)\b|ايجار|مستاجر/;
// "The rent of each year is paid with 2 cheques": the list for two years has 4
const YEAR_EACH = /\b(?:each|every|per|a) (?:contract |rental |lease )?(?:year|half-?year|period|term)\b|\b(?:yearly|annually)\b|(?:لكل|كل|في|عن كل) (?:ال)?سنه|سنويا/;
const HEAD = /\b(?:cheques?|checks?)\b|شيك/;
const numbered = (doc) => doc.facts.filter((f) => ['number', 'count'].includes(f.type) && Number.isInteger(f.value) && f.value > 1 && f.value < 40 && !f.limit)
  .filter((f) => { const t = low(passageOf(doc, f.at).text); const [a, b] = sentenceAt(t, f.s, f.e); return CHEQUES.test(t.slice(f.e)) && !SOME.test(t.slice(Math.max(0, f.s - 30), f.s)) && !YEAR_EACH.test(t.slice(f.e, b)) && !/\b(?:for|of|in) (?:each|every) (?:\p{L}+ )?year\b|(?:لكل|كل|عن كل) سنه/u.test(t.slice(a, f.s)); });

// The security deposit has its own cheque or transfer. It is not one of the cheques for the rent.
export const DEPOSIT_ROW = /\bdeposit\b|\bguarantee\b|عربون|(?:ال)?تامين|(?:ال)?ضمان/;

// [day] of a table with a cheque in each row. In a spreadsheet the heading stands under some lines of title.
function rowsOf(doc) {
  const out = [];
  let deposit = 0;
  for (const t of doc.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const wide = Math.max(0, ...t.rows.map((r) => r.length));
    const texts = (r) => [...Array(wide).keys()].map((c) => low(cell(r, c)?.text ?? '')).filter((x) => x.trim());
    const h0 = t.rows.findIndex((_, r) => { const l = texts(r); return r < 12 && l.length > 1 && l.some((h) => HEAD.test(h)) && !l.some((h) => /\d{3}/.test(h)); });
    if (h0 < 0) continue;
    for (let r = h0 + 1; r < t.rows.length; r++) {
      // 1/4/2027 can be read in two ways: the row is a cheque all the same.
      const day = doc.facts.find((f) => f.type === 'date' && !f.invalid && !f.partial && t.rows[r].includes(f.at));
      if (!day || ![...Array(wide).keys()].some((c) => cell(r, c) && cell(r, c).id !== day.at && cellNumber(cell(r, c)))) continue;
      if (texts(r).some((x) => DEPOSIT_ROW.test(x))) deposit++;
      else out.push(day);
    }
  }
  return Object.assign(out, { deposit });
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
  const wrong = mine.filter((f) => f.value !== rows.length && f.value !== rows.length + rows.deposit);
  if (wrong.length) findings.push({ key: `cheques:${deal.file}|${paper.file}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(deal)} says ${wrong[0].value} cheques, the list in "${paper.file}" has ${rows.length}`, detail: wrong.length < mine.length ? `Another place of the ${titleOf(deal)} says ${mine.find((f) => !wrong.includes(f)).value}.` : '', evidence: [N(wrong[0]), last, ...mine.filter((f) => !wrong.includes(f)).slice(0, 1).map(N)], data: { a: deal.file, b: paper.file, what: 'cheques', va: wrong[0].value, vb: rows.length } });
  else if (mine.length) good.push(N(mine[0]), last);
  const ends = deal.facts.filter((f) => f.type === 'date' && f.role === 'end' && f.strong && f.iso && !f.invalid);
  if (RENT.test(low(deal.passages.map((g) => g.text).join('\n'))) && new Set(ends.map((f) => f.iso)).size === 1) {
    const late = rows.filter((f) => f.iso && f.iso > ends[0].iso);
    const E = evidence(deal, ends[0].at, ends[0].s, ends[0].e, { value: ends[0].iso });
    if (late.length) findings.push({ key: `cheque-day:${deal.file}|${paper.file}`, kind: 'date', status: S.disagrees, title: `A cheque in "${paper.file}" is dated ${sayDate(late[0].iso)}, the ${titleOf(deal)} ends on ${sayDate(ends[0].iso)}`, detail: 'A cheque for the rent must not be later than the last day.', evidence: [evidence(paper, late[0].at, late[0].s, late[0].e, { value: late[0].iso }), E], data: { a: deal.file, b: paper.file } });
    else good.push(E, last);
  }
  return findings.length || good.length ? { findings, good } : null;
}
