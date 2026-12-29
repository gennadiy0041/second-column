// A paper with the notes of several deliveries often ends with a summary: one row for each article, one column for each day, and the sum.
// The summary repeats the deliveries. It is no list of more goods, and its numbers must be the sums of the notes.

import { fold, low } from './normal.js';
import { passageOf } from './read.js';
import { cellNumber } from './tables.js';
import { round2 } from './values.js';

const SUMMARY = /\b(?:summary|overview|recap|totals?|in total|altogether|whole month|month)\b|(?:^|\s)(?:ال)?(?:ملخص|خلاصه|اجمالي|مجموع|موجز)(?!\p{L})/u;
const TOTAL = /\b(?:total|sum|all|together)\b|(?:^|\s)(?:ال)?(?:مجموع|اجمالي)(?!\p{L})/u;
const cameOf = (l) => l.kept ?? l.qtyDelivered ?? l.qty;

// "Article | 3 May | 17 May | Total accepted": the days across, and the units in the cells. The total of the row is what came.
function acrossDays(doc, s) {
  const t = doc.tables.find((x) => x.id === s.table);
  if (!t || s.head < 0 || s.lines.some((l) => l.price)) return;
  const cell = (r, c) => { const id = t.rows[r]?.[c]; return id ? passageOf(doc, id) : null; };
  const heads = (t.rows[s.head] ?? []).map((_, c) => cell(s.head, c));
  const whole = (r, c) => { const n = cellNumber(cell(r, c)); return n && !n.percent && !n.currency ? n.value : null; };
  const L = s.lines.filter((l) => !l.cancelled && l.desc);
  const days = heads.map((g, c) => c).filter((c) => heads[c] && DAY.test(low(heads[c].text)) && L.filter((l) => whole(l.r, c) !== null).length >= L.length * 0.5);
  if (days.length < 2 || !L.length) return;
  const sum = heads.map((g, c) => c).filter((c) => heads[c] && !days.includes(c) && TOTAL.test(low(heads[c].text)) && L.some((l) => whole(l.r, c) !== null)).pop();
  if (L.some((l) => cameOf(l)) && !L.every((l) => !cameOf(l) || (sum !== undefined && cameOf(l).at === cell(l.r, sum)?.id))) return;
  s.summary = [];
  for (const l of L) {
    const parts = days.map((c) => ({ c, v: whole(l.r, c) })).filter((x) => x.v !== null);
    const said = sum !== undefined ? whole(l.r, sum) : null;
    const want = round2(parts.reduce((a, x) => a + x.v, 0));
    if (!parts.length && said === null) continue;
    const at = said !== null ? cell(l.r, sum).id : cell(l.r, parts[parts.length - 1].c).id;
    if (!cameOf(l)) { l.qty = { value: said ?? want, alts: undefined, currency: null, at, percent: false, formula: null }; l.qtyLabel = ''; l.unit = ''; if (l.amount?.at === at) l.amount = null; }
    if (said !== null && parts.length) s.summary.push({ desc: l.desc, at, value: said, want, parts: parts.map((x) => x.v), across: true });
  }
}
const DAY = /\d{1,4}[./-]\d{1,2}(?:[./-]\d{2,4})?|\d{1,2}(?:st|nd|rd|th)?\s+(?:of )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر)|^(?:week|delivery|shipment|trip|day|load|lot)(?: no\.?)? ?\d|^(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|^(?:ال)?(?:اسبوع|تسليم|تسليمه|دفعه|شحنه|يوم) (?:ال)?(?:\d|\p{L}+)/u;

export function markSummaries(doc, sections) {
  for (const s of sections) if (s.kind === 'items' && s.lines.length) acrossDays(doc, s);
  const lists = sections.filter((s) => s.kind === 'items' && s.lines.length);
  const main = lists.filter((s) => s.lines.filter((l) => cameOf(l)).length >= s.lines.length * 0.5);
  for (const s of lists) {
    const t = doc.tables.find((x) => x.id === s.table);
    if (!t || s.head < 0) continue;
    const others = main.filter((x) => x !== s && x.table !== s.table && x.kind === 'items');
    if (others.length < 2) continue;
    const cell = (r, c) => { const id = t.rows[r]?.[c]; return id ? passageOf(doc, id) : null; };
    const heads = (t.rows[s.head] ?? []).map((_, c) => cell(s.head, c));
    const dated = heads.map((g, c) => c).filter((c) => heads[c] && (heads[c].date || DAY.test(low(heads[c].text))));
    const i = doc.passages.findIndex((g) => g.table === s.table);
    const over = i > 0 && !doc.passages[i - 1].table ? doc.passages[i - 1].text : '';
    if (dated.length < 2 && !SUMMARY.test(low(`${t.sheet ?? ''}\n${over}`))) continue;
    const mine = s.lines.filter((l) => !l.cancelled && fold(l.desc));
    const parts = (l) => others.flatMap((x) => x.lines.filter((y) => !y.cancelled && fold(y.desc) === fold(l.desc) && cameOf(y)).map((y) => cameOf(y).value));
    if (!mine.length || !mine.every((l) => parts(l).length)) continue;
    const sum = heads.map((g, c) => c).filter((c) => heads[c] && TOTAL.test(low(heads[c].text))).pop();
    const nums = (r) => (sum !== undefined ? [sum] : dated).map((c) => ({ c, n: cellNumber(cell(r, c)) })).filter((x) => x.n);
    const rows = mine.map((l) => ({ l, n: nums(l.r) })).filter((x) => x.n.length).map(({ l, n }) => ({ desc: l.desc, at: cell(l.r, n[n.length - 1].c).id, value: round2(n.reduce((a, x) => a + x.n.value, 0)), parts: parts(l) }));
    if (!rows.length) continue;
    s.kind = 'other';
    s.summary = rows.map((x) => ({ ...x, want: round2(x.parts.reduce((a, b) => a + b, 0)) }));
  }
}
