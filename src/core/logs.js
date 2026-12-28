// Logs and registers count the things that a bill asks money for. Three usual shapes:
//   one column for each thing:  "Week | Blood count | Vitamin D"
//   one row for each thing:     "Test | Week 1 | Week 2 | Total"
//   one row for each time:      "5 March | Pool cleaning | A. Karim"
// The counts are added up and compared with the quantity in the bill or in the order.

import { evidence } from './facts.js';
import { fold, low } from './normal.js';
import { passageOf } from './read.js';
import { round2 } from './values.js';
import { CANCEL, cellNumber, currencyIn, headKind } from './tables.js';
import { STATUS as S, itemsOf, likeness, same, titleOf } from './checks.js';
import { plural, sayNumber, short } from './say.js';

const TOTAL = /^(?:(?:grand |sub-?)?totals?|sum|all|in all|(?:ال)?(?:مجموع|اجمالي)(?: (?:الكلي|العام))?)\s*:?$/;
const OVER = /week|month|\bday|date|\bmon|\btue|\bwed|\bthu|\bfri|\bsat|\bsun|\bjan|\bfeb|\bmar|\bapr|\bmay|\bjun|\bjul|\baug|\bsep|\boct|\bnov|\bdec|branch|site|floor|building|shift|room|location|school|department|اسبوع|شهر|يوم|تاريخ|فرع|موقع|طابق|مبني|قسم|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|الاول|الثاني|الثالث|الرابع|الخامس/;
const MONEY = /price|cost|amount|offer|quot|\bbids?\b|\brates?\b|\bfees?\b|سعر|اسعار|مبلغ|تكلفه|عرض|عروض|اجر/;
const LOG = /\blog\b|register|record|journal|diary|visits?\b|samples?\b|sheet|attendance|jobs?\b|trips?\b|tickets?\b|sessions?\b|calls?\b|سجل|كشف|زيارات|عينات|بيان|رحلات|جلسات/;
const MONTHS = [['january', 'يناير'], ['february', 'فبراير'], ['march', 'مارس'], ['april', 'ابريل'], ['may', 'مايو'], ['june', 'يونيو'], ['july', 'يوليو'], ['august', 'اغسطس'], ['september', 'سبتمبر'], ['october', 'اكتوبر'], ['november', 'نوفمبر'], ['december', 'ديسمبر']];
const monthsIn = (t) => MONTHS.flatMap((l, i) => (l.some((m) => new RegExp(`(?<!\\p{L})${m}(?!\\p{L})`, 'u').test(low(t))) ? [i + 1] : []));

function best(items, label) {
  const f = fold(label);
  if (!f || f.length > 90) return null;
  const hit = items.filter((x) => [x.desc, x.alt, x.code].some((d) => d && fold(d) === f));
  if (hit.length) return hit.length === 1 ? hit[0] : null;
  const l = items.map((x) => [x, Math.max(likeness(x.desc, label), x.alt ? likeness(x.alt, label) : 0)]).filter(([, n]) => n >= 0.6).sort((a, b) => b[1] - a[1]);
  return l.length && (l.length === 1 || l[0][1] > l[1][1]) ? l[0][0] : null;
}

// -> [{ item, value, at, calc }]. month: only the rows of this month count, when the log names the months.
export function countsInLog(sheet, items, month = null) {
  const out = [];
  if (items.length < 1) return out;
  const loose = sheet.passages.filter((g) => !g.table && g.text.length < 120).map((g) => g.text).join('\n');
  for (const t of sheet.tables) {
    const cell = (r, c) => { const id = t.rows[r]?.[c]; return id ? passageOf(sheet, id) : null; };
    const text = (r, c) => cell(r, c)?.text?.trim() ?? '';
    const R = t.rows.length;
    const wide = Math.max(...t.rows.map((x) => x.length));
    const sec = sheet.sections.find((s) => s.table === t.id && s.kind === 'items' && (s.at.price >= 0 || s.at.qty >= 0 || s.at.qtyDelivered >= 0 || s.at.qtyNew >= 0));
    if (sec) continue;
    const top = t.rows.slice(0, 3).flatMap((_, r) => [...Array(wide).keys()].map((c) => text(r, c))).join('\n');
    if (currencyIn(top) || MONEY.test(low(`${top}\n${loose}\n${sheet.file}`))) continue;
    const whole = (r, c) => { const n = cellNumber(cell(r, c)); return n && !n.percent && !n.currency && n.value >= 0 && !cell(r, c).date ? n.value : null; };
    const gone = (r) => CANCEL.test(low(t.rows[r].map((_, c) => text(r, c)).join(' '))) || t.rows[r].some((_, c) => cell(r, c)?.strike);
    const wanted = (r, own) => { if (!month || own) return true; const m = [...new Set(t.rows[r].flatMap((_, c) => monthsOfCell(cell(r, c))))]; return !m.length || m.includes(month); };
    // 1. One column for each thing
    const h = [0, 1, 2, 3].find((r) => { const m = new Set([...Array(wide).keys()].map((c) => (cellNumber(cell(r, c)) ? null : best(items, text(r, c)))).filter(Boolean)); return m.size >= 2 || (m.size === 1 && items.length === 1 && t.rows[r].filter((_, c) => text(r, c)).length === 2); });
    if (h !== undefined && R - h > 1) {
      const found = [];
      for (let c = 0; c < wide; c++) {
        const item = best(items, text(h, c));
        if (!item) continue;
        const rows = [...Array(R - h - 1).keys()].map((i) => h + 1 + i).filter((r) => t.rows[r].some((id) => id));
        const isSum = (r) => t.rows[r].some((_, k) => TOTAL.test(low(text(r, k)).trim()));
        const live = rows.filter((r) => !isSum(r) && !gone(r) && wanted(r) && whole(r, c) !== null);
        if (!live.length || rows.filter((r) => text(r, c) && whole(r, c) === null && !gone(r)).length > live.length * 0.5) continue;
        const value = round2(live.reduce((a, r) => a + whole(r, c), 0));
        const all = rows.find(isSum);
        const at = all !== undefined && whole(all, c) === value ? cell(all, c).id : cell(live[live.length - 1], c).id;
        found.push({ item, value, at, calc: live.length > 1 ? `${live.slice(0, 8).map((r) => sayNumber(whole(r, c))).join(' + ')}${live.length > 8 ? ' + ...' : ''} = ${sayNumber(value)}` : null });
      }
      if (found.length) { out.push(...found.filter((x) => found.filter((y) => y.item === x.item).length === 1)); continue; }
    }
    // The column with the things
    const c0 = [...Array(wide).keys()].map((c) => ({ c, rows: [...Array(R).keys()].filter((r) => text(r, c) && !cellNumber(cell(r, c)) && best(items, text(r, c))) })).sort((a, b) => b.rows.length - a.rows.length)[0];
    if (!c0?.rows.length) continue;
    const kinds = new Set(c0.rows.map((r) => best(items, text(r, c0.c))));
    const head = c0.rows[0] - 1;
    const nums = [...Array(wide).keys()].filter((c) => c !== c0.c && c0.rows.some((r) => whole(r, c) !== null) && !(head >= 0 && ['no', 'code', 'pid', 'date', 'unitPrice', 'share', 'discount', 'vatAmt', 'amountIncl'].includes(headKind(text(head, c)))) && !c0.rows.every((r, i) => whole(r, c) === i + 1));
    // 2. One row for each thing, and the weeks, the days or the places across
    if (kinds.size === c0.rows.length && nums.length >= 2 && head >= 0) {
      const sum = nums.find((c) => TOTAL.test(low(text(head, c)).trim()) || /^(?:ال)?(?:مجموع|اجمالي)|\btotal\b/.test(low(text(head, c))));
      const parts = nums.filter((c) => c !== sum);
      const add = (r) => round2(parts.reduce((a, c) => a + (whole(r, c) ?? 0), 0));
      const fits = sum !== undefined && c0.rows.filter((r) => whole(r, sum) === add(r)).length > c0.rows.length * 0.5;
      if (fits || (sum === undefined && parts.every((c) => OVER.test(low(text(head, c))) || cell(head, c)?.date || /^\d{1,2}$/.test(text(head, c))))) {
        for (const r of c0.rows) if (!gone(r)) out.push({ item: best(items, text(r, c0.c)), value: add(r), at: sum !== undefined && whole(r, sum) === add(r) ? cell(r, sum).id : cell(r, parts[parts.length - 1]).id, calc: `${parts.slice(0, 8).map((c) => sayNumber(whole(r, c) ?? 0)).join(' + ')}${parts.length > 8 ? ' + ...' : ''} = ${sayNumber(add(r))}` });
        continue;
      }
    }
    // 3. One row for each time
    const body = [...Array(R).keys()].filter((r) => r >= c0.rows[0] && text(r, c0.c) && !t.rows[r].some((_, c) => TOTAL.test(low(text(r, c)).trim())));
    const dated = body.filter((r) => t.rows[r].some((_, c) => cell(r, c)?.date || /\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/.test(text(r, c)) || (/\d/.test(text(r, c)) && monthsIn(text(r, c)).length)));
    if (!nums.length && c0.rows.length >= 3 && c0.rows.length >= body.length * 0.6 && (dated.length >= body.length * 0.6 || LOG.test(low(`${loose}\n${sheet.file}\n${top}`)))) {
      for (const item of kinds) {
        const mine = c0.rows.filter((r) => best(items, text(r, c0.c)) === item && !gone(r) && wanted(r));
        if (mine.length) out.push({ item, value: mine.length, at: cell(mine[mine.length - 1], c0.c).id, calc: `${plural(mine.length, 'row')} in the list`, rows: true });
      }
    }
  }
  return out.filter((x, i) => out.findIndex((y) => y.item === x.item) === i);
}
// "5 January", 2027-01-05, 05/01/2027
function monthsOfCell(g) {
  if (!g?.text) return [];
  if (g.date) return [Number(String(g.date).slice(5, 7))];
  const m = /^\s*(?:(\d{1,2})[./-](\d{1,2})[./-]\d{2,4}|\d{4}-(\d{2})-\d{2})\s*$/.exec(g.text);
  if (m) return [Number(m[3] ?? (Number(m[2]) > 12 ? m[1] : m[2]))];
  return g.text.length < 40 ? monthsIn(g.text) : [];
}

const live = (doc) => itemsOf(doc).filter((x) => x.qty && !x.cancelled && Number.isFinite(x.qty.value));
// The month of a bill: "Period: January 2027"
const monthOf = (doc) => { const m = [...new Set(doc.passages.filter((g) => !g.table && g.text.length < 90 && /period|month|for |الفتره|شهر|عن /.test(low(g.text))).flatMap((g) => monthsIn(g.text)))]; return m.length === 1 ? m[0] : null; };
export const hasLog = (doc, sheet) => live(doc).length > 0 && countsInLog(sheet, live(doc), monthOf(doc)).length > 0;

export function compareLog(doc, sheet) {
  const counts = countsInLog(sheet, live(doc), monthOf(doc));
  const findings = [];
  const good = [];
  const bill = doc.type === 'invoice';
  for (const { item, value, at, calc } of counts) {
    const n = item.qty.value;
    const e = [evidence(doc, item.qty.at, 0, null, { value: n, item: short(item.desc || item.code, 80) }), evidence(sheet, at, 0, null, { value })];
    if (same(n, value)) { good.push(...e); continue; }
    const less = bill && n < value;
    findings.push({
      key: `log:${doc.file}|${sheet.file}:${fold(item.desc || item.code)}`, kind: 'quantity', status: less ? S.look : S.disagrees, soft: less, title: `"${short(item.desc || item.code)}": ${sayNumber(n)} in the ${titleOf(doc)}, ${sayNumber(value)} in the ${sheet.type === 'unknown' ? titleOf(sheet) : `${titleOf(sheet)} ("${sheet.file}")`}`,
      detail: less ? 'The bill has fewer units than the list. It may be for a part.' : 'The rows of the list were added up.', calc: `${calc ? `${calc}; ` : ''}${sayNumber(n)} - ${sayNumber(value)} = ${sayNumber(round2(n - value))}`, evidence: e,
      data: { a: sheet.file, b: doc.file, item: item.desc || item.code, qa: value, qb: n, effect: item.price ? round2((n - value) * item.price.value) : null },
    });
  }
  const ok = good.length / 2;
  if (ok) findings.push({ key: `log-ok:${doc.file}|${sheet.file}`, kind: 'quantity', status: S.agrees, title: `${plural(ok, 'item')} ${ok === 1 ? 'has' : 'have'} the same quantity in the ${titleOf(doc)} and in "${sheet.file}"`, detail: '', evidence: good.slice(0, 6), data: { a: doc.file, b: sheet.file } });
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'The list does not count the goods of the other document.', findings, none: !findings.length };
}
