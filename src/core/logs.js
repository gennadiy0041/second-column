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
import { MONTH_LISTS, monthPattern } from './dates.js';

const TOTAL = /^(?:(?:grand |sub-?)?totals?|sum|all|in all|(?:ال)?(?:مجموع|اجمالي)(?: (?:الكلي|العام))?)\s*:?$/;
const OVER = /week|month|\bday|date|\bmon|\btue|\bwed|\bthu|\bfri|\bsat|\bsun|\bjan|\bfeb|\bmar|\bapr|\bmay|\bjun|\bjul|\baug|\bsep|\boct|\bnov|\bdec|branch|site|floor|building|shift|room|location|school|department|اسبوع|شهر|يوم|تاريخ|فرع|موقع|طابق|مبني|قسم|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|الاول|الثاني|الثالث|الرابع|الخامس/;
const MONEY = /price|cost|amount|offer|quot|\bbids?\b|\brates?\b|\bfees?\b|سعر|اسعار|مبلغ|تكلفه|عرض|عروض|اجر/;
const LOG = /\blog\b|register|record|journal|diary|visits?\b|samples?\b|sheet|attendance|jobs?\b|trips?\b|tickets?\b|sessions?\b|calls?\b|سجل|كشف|زيارات|عينات|بيان|رحلات|جلسات/;
const MONTHS = MONTH_LISTS;
const monthsIn = (t) => MONTHS.flatMap((l, i) => (l.some((m) => new RegExp(`(?<!\\p{L})${monthPattern(m)}(?!\\p{L})`, 'u').test(low(t))) ? [i + 1] : []));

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
    if (sec || sheet.sections.some((s) => s.table === t.id && s.summary)) continue;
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

// A bill for hours and the sheet of the hours: the rows have other names, the unit is the same.
const HOURS = [['hour', /\bhours?\b|\bhrs?\b|ساعه|ساعات/], ['day', /\b(?:man-?)?days?\b|يوم|ايام/], ['visit', /\bvisits?\b|زياره|زيارات/], ['session', /\bsessions?\b|جلسه|جلسات/], ['trip', /\btrips?\b|رحله|رحلات/], ['lesson', /\blessons?\b|\bclasses\b|حصه|حصص/], ['kilogram', /\bkgs?\b|\bkilos?\b|\bkilograms?\b|(?<!\p{L})(?:كغ|كغم|كجم|كيلو\S*)(?!\p{L})/u], ['kilometre', /\bkms?\b|\bkilomet(?:re|er)s?\b|(?<!\p{L})(?:كم|كيلومتر\S*)(?!\p{L})/u], ['ton', /\btons?\b|\btonnes?\b|(?<!\p{L})(?:طن|اطنان)(?!\p{L})/u], ['litre', /\blit(?:re|er)s?\b|(?<!\p{L})(?:لتر|لترات)(?!\p{L})/u], ['meal', /\bmeals?\b|(?<!\p{L})(?:وجبه|وجبات)(?!\p{L})/u], ['copy', /\bcop(?:y|ies)\b|(?<!\p{L})(?:نسخه|نسخ)(?!\p{L})/u], ['shift', /\bshifts?\b|ورديه|ورديات|مناوبه/]];
const unitIn = (t) => HOURS.filter(([, re]) => re.test(low(t))).map(([n]) => n);
const unitOfRow = (x) => { const u = unitIn(`${x.line?.qtyLabel ?? ''} ${x.line?.unit ?? ''}`); return u.length === 1 ? u[0] : u.length ? null : unitIn(x.desc).length === 1 && /\bper\b|\brate|hourly|daily|[,(-]\s*(?:hours?|days?|visits?|sessions?)\s*\)?$|بالساعه|لكل/.test(low(x.desc)) ? unitIn(x.desc)[0] : null; };
const STOP_COL = /overtime|extra|unpaid|not billable|non-?billable|break|travel|اضافي|استراحه/;
const OVERTIME = /\bovertime\b|\bextra (?:hours?|time)\b|\bot\b|(?:ساعات|ساعه|وقت|عمل) (?:ال)?اضافي/;
// A log with one row for each day (each visit, each trip): the rows are counted. "TOTAL | 11 days" is the place to show.
function rowsInLog(sheet, unit, month) {
  const loose = sheet.passages.filter((g) => !g.table && g.text.length < 120);
  const out = [];
  for (const t of sheet.tables) {
    const cell = (r, c) => { const id = t.rows[r]?.[c]; return id ? passageOf(sheet, id) : null; };
    const text = (r, c) => cell(r, c)?.text?.trim() ?? '';
    const wide = Math.max(...t.rows.map((x) => x.length));
    const cols = [...Array(wide).keys()];
    const top = t.rows.slice(0, 2).flatMap((_, r) => cols.map((c) => text(r, c))).join('\n');
    if (currencyIn(top) || t.rows.length < 3) continue;
    // Other things than days are counted only when the paper names them: "Log of visits".
    if (unit !== 'day' && !unitIn(`${loose.map((g) => g.text).join('\n')}\n${sheet.file}\n${top}`).includes(unit)) continue;
    const isSum = (r) => cols.some((k) => /^(?:grand |sub-?)?totals?\b|^sum\b|^(?:ال)?(?:مجموع|اجمالي)/.test(low(text(r, k)).trim()));
    const dayOf = (r) => cols.map((c) => { const g = cell(r, c); if (!g) return null; if (g.date) return String(g.date).slice(0, 10); const f = sheet.facts.find((x) => x.type === 'date' && x.at === g.id && !x.partial); return f && g.text.trim().length < 30 ? f.iso ?? g.text.trim() : null; }).find(Boolean) ?? null;
    const rows = t.rows.map((_, r) => r).filter((r) => t.rows[r].some((id) => id) && !isSum(r));
    const dated = rows.filter(dayOf);
    if (dated.length < 2 || dated.length < (rows.length - 2) * 0.7) continue;
    // "off", "no work", a row with no hours: the day does not count.
    const zero = (r) => { const h = t.rows[0].length && [0, 1, 2].find((k) => cols.some((c) => unitIn(text(k, c)).includes('hour'))); if (h === undefined) return false; const c = cols.find((k) => unitIn(text(h, k)).includes('hour') && !STOP_COL.test(low(text(h, k)))); return c !== undefined && cellNumber(cell(r, c))?.value === 0; };
    const live1 = dated.filter((r) => !CANCEL.test(low(cols.map((c) => text(r, c)).join(' '))) && !/\b(?:no work|day off|idle|not used|standby|rain day)\b|لم يعمل|اجازه|توقف/.test(low(cols.map((c) => text(r, c)).join(' '))) && !zero(r) && (!month || (() => { const m = [...new Set(cols.flatMap((c) => monthsOfCell(cell(r, c))))]; return !m.length || m.includes(month); })()));
    if (!live1.length) continue;
    const value = unit === 'day' ? new Set(live1.map(dayOf)).size : live1.length;
    const said = t.rows.map((_, r) => r).filter(isSum).flatMap((r) => t.rows[r].filter((id) => id && unitIn(passageOf(sheet, id).text).includes(unit))).find((id) => Number(/\d+(?:\.\d+)?/.exec(low(passageOf(sheet, id).text))?.[0]) === value);
    out.push({ value, at: said ?? t.rows[live1[live1.length - 1]].find((id) => id && (passageOf(sheet, id).date || dayOf(live1[live1.length - 1]))), calc: `${plural(live1.length, 'row')} with a date in the list` });
  }
  return out.length === 1 ? out[0] : null;
}
// A job sheet without a table of days says its hours in one place: "Hours worked: 6", "Hours | 6", "They worked 6 hours."
const JOB = /\b(?:job|time|work|service|visit|repair|labou?r) ?-?(?:sheets?|cards?|reports?|records?|tickets?|logs?)\b|(?:تقرير|كشف|سجل|بطاقه) (?:ال)?(?:عمل|زياره|صيانه|خدمه|ساعات)/;
const HOURS_AT = /^[ \t]*(?:total |all |number of )?(?:(?:working|work|labou?r|man) ?-?)?hours?(?: worked| spent| of work| on site| in (?:all|total))?[ \t]*[:|=][ \t]*(\d{1,3}(?:\.\d{1,2})?)(?:[ \t]*(?:hours?|hrs?|h))?[ \t]*\.?[ \t]*$|^[ \t]*(?:عدد |اجمالي )?(?:ال)?ساعات(?: (?:ال)?عمل)?[ \t]*:[ \t]*(\d{1,3}(?:\.\d{1,2})?)[ \t]*(?:ساعه|ساعات)?[ \t]*$/gmu;
const HOURS_SAID = /\b(?:worked|spent|took|on site)\b[^.\n\d]{0,24}(\d{1,3}(?:\.\d{1,2})?) ?(?:hours?|hrs?)\b|(?<![\d.,:])(\d{1,3}(?:\.\d{1,2})?) ?(?:hours?|hrs?) (?:of work|on site|worked|in (?:all|total))\b/gu;
function hoursSaid(sheet) {
  if (!JOB.test(low(`${sheet.passages.slice(0, 4).map((g) => g.text.slice(0, 80)).join('\n')}\n${sheet.file}`)) || itemsOf(sheet).length) return null;
  const out = [];
  for (const g of sheet.passages) {
    const t = low(g.text);
    if (g.table || t.length !== g.text.length) continue;
    for (const re of [HOURS_AT, HOURS_SAID]) for (const m of t.matchAll(re)) { const n = m[1] ?? m[2]; const s = m.index + m[0].lastIndexOf(n); out.push({ value: Number(n), at: g.id, s, e: s + n.length }); }
  }
  for (const t of sheet.tables) for (const r of t.rows) {
    const c = r.filter(Boolean).map((id) => passageOf(sheet, id)).filter((g) => g.text.trim());
    if (c.length === 2) for (const m of `${low(c[0].text).trim().replace(/:$/, '')}: ${low(c[1].text).trim()}`.matchAll(HOURS_AT)) out.push({ value: Number(m[1] ?? m[2]), at: c[1].id, s: 0, e: null });
  }
  return out.length && out[0].value > 0 && new Set(out.map((x) => x.value)).size === 1 ? { ...out[0], calc: null, said: true } : null;
}
function hoursInLog(sheet, unit, month, over = false) {
  const loose = sheet.passages.filter((g) => !g.table && g.text.length < 120);
  if (MONEY.test(low(loose.map((g) => g.text).join('\n'))) || !LOG.test(low(`${loose.map((g) => g.text).join('\n')}\n${sheet.file}`))) return null;
  for (const t of sheet.tables) {
    const cell = (r, c) => { const id = t.rows[r]?.[c]; return id ? passageOf(sheet, id) : null; };
    const text = (r, c) => cell(r, c)?.text?.trim() ?? '';
    const wide = Math.max(...t.rows.map((x) => x.length));
    if (currencyIn(t.rows.slice(0, 2).flatMap((_, r) => [...Array(wide).keys()].map((c) => text(r, c))).join('\n'))) continue;
    const h = [0, 1, 2].find((r) => [...Array(wide).keys()].some((c) => !cellNumber(cell(r, c)) && text(r, c).length < 40 && (over ? OVERTIME.test(low(text(r, c))) : unitIn(text(r, c)).includes(unit))));
    if (h === undefined) continue;
    const cols = [...Array(wide).keys()].filter((c) => (over ? OVERTIME.test(low(text(h, c))) : unitIn(text(h, c)).includes(unit) && !STOP_COL.test(low(text(h, c)))));
    const num = (r, c) => { const n = cellNumber(cell(r, c)); return n && !n.percent && !n.currency && !cell(r, c).date && n.value >= 0 ? n.value : null; };
    const rows = [...Array(t.rows.length - h - 1).keys()].map((i) => h + 1 + i).filter((r) => t.rows[r].some((id) => id));
    const isSum = (r) => t.rows[r].some((_, k) => /^(?:grand |sub-?)?totals?\b|^sum\b|^(?:ال)?(?:مجموع|اجمالي)/.test(low(text(r, k)).trim()));
    const own = rows.filter((r) => !isSum(r) && !CANCEL.test(low(t.rows[r].map((_, c) => text(r, c)).join(' '))));
    // "Day | Hours": the day of the week is not a number of days.
    const good = cols.filter((c) => own.filter((r) => num(r, c) !== null).length >= Math.max(1, own.length * 0.6) && !own.every((r, i) => num(r, c) === i + 1));
    if (good.length !== 1 || !own.length) continue;
    const c = good[0];
    const mine = own.filter((r) => num(r, c) !== null && (!month || (() => { const m = [...new Set(t.rows[r].flatMap((_, k) => monthsOfCell(cell(r, k))))]; return !m.length || m.includes(month); })()));
    if (!mine.length) continue;
    const value = round2(mine.reduce((a, r) => a + num(r, c), 0));
    const all = rows.find((r) => isSum(r) && t.rows[r].some((_, k) => num(r, k) === value));
    const at = all !== undefined ? t.rows[all].find((id, k) => id && num(all, k) === value) : cell(mine[mine.length - 1], c).id;
    return { value, at, rows: all === undefined ? mine.length : 0, calc: mine.length > 1 ? `${mine.slice(0, 8).map((r) => sayNumber(num(r, c))).join(' + ')}${mine.length > 8 ? ' + ...' : ''} = ${sayNumber(value)}` : null };
  }
  if (over) return null;
  // "Total hours: 42" without a table
  const p = (sheet.pairs ?? []).filter((x) => /total|اجمالي|مجموع/.test(low(x.label)) && unitIn(x.label).includes(unit)).map((x) => [x, cellNumber(passageOf(sheet, x.at))]).filter(([, n]) => n && !n.currency && !n.percent);
  return p.length === 1 ? { value: p[0][1].value, at: p[0][0].at, calc: null } : null;
}
// -> [{ unit, over, rows, sum, log }]: the bill has rows for days or hours and the sheet counts them. Overtime is a thing of its own.
function hoursOf(doc, sheet, docs = []) {
  // Two job sheets make one bill together: one of them alone says nothing.
  const alone = !docs.some((d) => d !== sheet && d !== doc && hoursSaid(d));
  const items = live(doc);
  const out = [];
  for (const unit of HOURS.map(([n]) => n)) {
    const all = items.filter((x) => unitOfRow(x) === unit);
    for (const over of [false, true]) {
      const rows = all.filter((x) => OVERTIME.test(low(x.desc)) === over);
      if (!rows.length || (over && unit !== 'hour')) continue;
      const month = monthOf(doc) ?? (rows.length === 1 && monthsIn(rows[0].desc).length === 1 ? monthsIn(rows[0].desc)[0] : null);
      const log = hoursInLog(sheet, unit, month, over) ?? (unit === 'hour' && !over && alone ? hoursSaid(sheet) : null) ?? (rows.length === 1 && !over && unit !== 'hour' && unit !== 'kilogram' ? rowsInLog(sheet, unit, month) : null);
      if (log) out.push({ unit, over, rows, sum: round2(rows.reduce((a, x) => a + x.qty.value, 0)), log });
    }
  }
  return out;
}

const live = (doc) => itemsOf(doc).filter((x) => x.qty && !x.cancelled && Number.isFinite(x.qty.value));
// The month of a bill: "Period: January 2027"
const monthOf = (doc) => monthNamed(doc) ?? (() => { const m = [...new Set(doc.passages.slice(0, 12).filter((g) => !g.table && g.text.length < 90 && /(?:^|[,،(–-]\s*)\p{L}{3,}\s+\d{4}\s*[).]?\s*$/u.test(low(g.text)) && !/\d\s+\p{L}+\s+\d{4}\s*[).]?\s*$/u.test(low(g.text))).flatMap((g) => monthsIn(/\p{L}{3,}\s+\d{4}\s*[).]?\s*$/u.exec(low(g.text))[0])))]; return m.length === 1 ? m[0] : null; })();
const monthNamed = (doc) => { const m = [...new Set(doc.passages.filter((g) => !g.table && g.text.length < 90 && /period|month|for |الفتره|شهر|عن /.test(low(g.text))).flatMap((g) => monthsIn(g.text)))]; return m.length === 1 ? m[0] : null; };
export const hasLog = (doc, sheet, docs = []) => live(doc).length > 0 && (countsInLog(sheet, live(doc), monthOf(doc)).length > 0 || hoursOf(doc, sheet, docs).length > 0);

export function compareLog(doc, sheet, docs = []) {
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
  for (const h of counts.length ? [] : hoursOf(doc, sheet, docs)) {
    const things = `${h.unit}s${h.over ? ' of overtime' : ''}`;
    const e = [...h.rows.slice(0, 3).map((x) => evidence(doc, x.qty.at, 0, null, { value: x.qty.value, item: short(x.desc, 80) })), evidence(sheet, h.log.at, h.log.s ?? 0, h.log.e ?? null, { value: h.log.value })];
    // The cell of the last row does not show the sum: the label says so.
    if (h.log.rows > 1) { const z = e[e.length - 1]; z.label = `${z.label} (the last of ${h.log.rows} rows that were added up)`; }
    if (same(h.sum, h.log.value)) findings.push({ key: `log-ok:${doc.file}|${sheet.file}:${h.unit}${h.over ? ':over' : ''}`, kind: 'quantity', status: S.agrees, title: `The ${titleOf(doc)} and "${sheet.file}" have the same number of ${things}: ${sayNumber(h.sum)}`, detail: '', calc: h.log.calc, evidence: e, data: { a: doc.file, b: sheet.file } });
    else {
      const less = bill && h.sum < h.log.value;
      // 12 hours in the bill and 6 in the job sheet: two persons may have worked 6 hours each.
      const times = h.log.said && !less && Number.isInteger(round2(h.sum / h.log.value));
      findings.push({ key: `log:${doc.file}|${sheet.file}:${h.unit}${h.over ? ':over' : ''}`, kind: 'quantity', status: less || times ? S.look : S.disagrees, soft: less || times, title: `The ${titleOf(doc)} is for ${sayNumber(h.sum)} ${h.sum === 1 ? `${h.unit}${h.over ? " of overtime" : ""}` : things}, "${sheet.file}" has ${sayNumber(h.log.value)}`, detail: less ? 'The bill has fewer units than the list. It may be for a part.' : times ? `${sayNumber(h.log.value)} x ${sayNumber(round2(h.sum / h.log.value))} = ${sayNumber(h.sum)}. Did more than one person work these hours?` : h.log.said ? 'Pay for the hours that were worked.' : `The ${h.unit}s in the list were added up.`, calc: `${h.log.calc ? `${h.log.calc}; ` : ''}${sayNumber(h.sum)} - ${sayNumber(h.log.value)} = ${sayNumber(round2(h.sum - h.log.value))}`, evidence: e, data: { a: sheet.file, b: doc.file, item: h.rows.length === 1 ? h.rows[0].desc : null, qa: h.log.value, qb: h.sum, effect: h.rows.length === 1 && h.rows[0].price ? round2((h.sum - h.log.value) * h.rows[0].price.value) : null } });
    }
  }
  // The bill is for February, and one row of the log is in March.
  const month = monthOf(doc);
  if (bill && month) for (const t of sheet.tables) {
    const rows = t.rows.slice(1).map((r) => { const l = r.map((id) => (id ? passageOf(sheet, id) : null)).filter((g) => g && (g.date || /\d/.test(g.text)) && g.text.length < 24 && (g.date || sheet.facts.some((f) => f.type === 'date' && f.at === g.id))); return l.length ? { g: l[0], m: monthsOfCell(l[0]) } : null; }).filter((x) => x && x.m.length === 1);
    const odd = rows.filter((x) => x.m[0] !== month);
    if (rows.length >= 4 && odd.length && odd.length <= Math.max(1, rows.length * 0.2)) findings.push({ key: `log-month:${doc.file}|${sheet.file}`, kind: 'date', status: S.disagrees, title: `${plural(odd.length, 'row')} of "${sheet.file}" ${odd.length === 1 ? 'is' : 'are'} not in the month of the ${titleOf(doc)}: ${short(odd[0].g.text.trim(), 24)}`, detail: 'The other rows are in the month of the bill.', evidence: [evidence(sheet, odd[0].g.id), evidence(doc, doc.passages.find((g) => !g.table && g.text.length < 90 && monthsIn(g.text).includes(month))?.id ?? doc.passages[0].id)], data: { a: doc.file, b: sheet.file } });
  }
  const ok = good.length / 2;
  if (ok) findings.push({ key: `log-ok:${doc.file}|${sheet.file}`, kind: 'quantity', status: S.agrees, title: `${plural(ok, 'item')} ${ok === 1 ? 'has' : 'have'} the same quantity in the ${titleOf(doc)} and in "${sheet.file}"`, detail: '', evidence: good.slice(0, 6), data: { a: doc.file, b: sheet.file } });
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'The list does not count the goods of the other document.', findings, none: !findings.length };
}
