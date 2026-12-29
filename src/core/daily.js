// The days of an event: "on 9, 10 and 11 November 2027" in the contract, "8 to 12 November" on the permit, one row for each
// day in a list. Every day of the contract must stand there. Then the most people or cars of one day, and prices for a day.

import { evidence, totalsOf } from './facts.js';
import { low, fold } from './normal.js';
import { passageOf } from './read.js';
import { round2 } from './values.js';
import { addDays, dayDiff, findDates, sayDate } from './dates.js';
import { STATUS as S, titleOf, ratesIn } from './checks.js';
import { list, sayMoney, sayNumber } from './say.js';

const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
const nameOf = (d) => (['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`);
const PAPERS = ['letter', 'record', 'order', 'unknown', 'other', 'purchase_request', 'annex', 'quote'];

// The days that a sentence counts one by one
const daysIn = (doc) => doc.facts.filter((f) => f.type === 'date' && f.days && !f.inGrid && f.role !== 'due');
// "8 to 12 November 2027" -> its first and last day
function spansIn(doc) {
  const out = [];
  for (const f of doc.facts) {
    if (f.type !== 'date' || !f.iso || f.partial || f.inGrid) continue;
    const g = passageOf(doc, f.at);
    const m = /(?:^|[\s,:(])(\d{1,2})(?:st|nd|rd|th)?\s*(?:to|until|till|-|–|الي|حتي)\s*(?:the\s+)?$/.exec(low(g.text.slice(0, f.s)));
    const own = Number(f.iso.slice(8));
    if (m && Number(m[1]) > 0 && Number(m[1]) < own) { out.push({ f, from: `${f.iso.slice(0, 8)}${m[1].padStart(2, '0')}`, to: f.iso, s: f.s - (m[0].length - m[0].search(/\d/)) }); continue; }
    const p = doc.facts.filter((x) => x.type === 'date' && x.iso && !x.partial && x.at === f.at && x.e <= f.s).pop();
    if (p && /^\s*(?:to|until|till|-|–|الي|حتي)\s*(?:the\s+)?$/.test(low(g.text.slice(p.e, f.s))) && dayDiff(p.iso, f.iso) > 0 && dayDiff(p.iso, f.iso) < 62) out.push({ f, from: p.iso, to: f.iso, s: p.s });
  }
  return out;
}
// "4 days, from 14 to 16 May 2027", "from 14 May 2027, 10:00 to 16 May 2027, 10:00 (2 days)": the number of days beside its first and last day
const CLOCK = '(?:\\s*,?\\s*(?:at |الساعه )?\\d{1,2}[:.]\\d{2}(?:\\s*(?:am|pm|hours))?)?';
const JOIN = new RegExp(`^${CLOCK}\\s*,?\\s*(?:to|until|till|-|–|الي|حتي)\\s*(?:and including )?(?:the\\s+)?(?:(?:يوم )?(?:\\p{L}+day|ال\\p{L}+),?\\s*)?$`, 'u');
export function spanDays(doc) {
  const out = [];
  const L = spansIn(doc).filter((x) => x.s !== undefined);
  for (const f of doc.facts) {
    if (f.type !== 'date' || !f.iso || f.partial || f.inGrid || L.some((x) => x.f === f)) continue;
    const p = doc.facts.filter((x) => x.type === 'date' && x.iso && !x.partial && x.at === f.at && x.e <= f.s).pop();
    if (p && JOIN.test(low(passageOf(doc, f.at).text.slice(p.e, f.s))) && dayDiff(p.iso, f.iso) > 0 && dayDiff(p.iso, f.iso) < 62) L.push({ f, from: p.iso, to: f.iso, s: p.s });
  }
  for (const x of L) {
    const g = passageOf(doc, x.f.at);
    const n = dayDiff(x.from, x.to);
    if (!(n > 0) || n > 61) continue;
    for (const d of doc.facts) {
      if (d.type !== 'duration' || d.at !== x.f.at || !['day', 'week'].includes(d.unit) || d.limit || d.per || !Number.isInteger(d.value) || d.value < 2) continue;
      const lead = low(g.text.slice(Math.max(0, d.s - 24), d.s));
      if (/(?:within|after|before|every|each|at least|up to|least|most|than|another|first|last|خلال|بعد|قبل|كل|اول|اخر)\s*(?:the |of )?$/.test(lead)) continue;
      const tight = d.s >= x.f.e ? new RegExp(`^${CLOCK}\\s*[,،(:–-]*\\s*(?:that is|this is|i\\.e\\.|=|in all|together|for|or|so|وهي|اي|لمده|مده)?\\s*[:,]?\\s*$`).test(low(g.text.slice(x.f.e, d.s)))
        : d.e <= x.s && /^\s*[,،(:–-]*\s*(?:(?:it is|it lasts|the work is|and is|, )\s*)?(?:from|on|starting|من)?\s*(?:the\s+)?(?:(?:يوم )?(?:\p{L}+day|ال\p{L}+),?\s*)?$/u.test(low(g.text.slice(d.e, x.s)));
      if (!tight) continue;
      const after = low(g.text.slice(d.e, d.e + 30));
      if (/^\s*(?:of |and |per |a |after|before|later|earlier|notice|من |بعد|قبل)/.test(after) && d.s >= x.f.e) continue;
      const worked = d.working || /^\s*(?:working|training|teaching|business|عمل)|working|business/.test(low(g.text.slice(d.s, d.e + 20)));
      // "from 14 May, 10:00 to 16 May, 10:00" is two days, not three.
      const hours9 = [low(g.text.slice(x.s, x.f.s)), low(g.text.slice(x.f.e, x.f.e + 16))].map((t) => /^[^\d]*?(\d{1,2})[:.](\d{2})/.exec(t.replace(/^\s*\d{1,2}\s+\p{L}+\s+\d{4}/u, '')));
      if (d.unit === 'day' && hours9.every(Boolean)) { const [p1, q1] = hours9.map((m) => Number(m[1]) * 60 + Number(m[2])); const v = q1 > p1 ? [n, n + 1] : [n]; out.push({ ok: v.includes(d.value), n: v[0], d, x, clock: true }); continue; }
      const ok = d.unit === 'day' ? d.value === n || d.value === n + 1 || ((worked || n > 6) && d.value < n) : Math.abs((n + 1) / 7 - d.value) <= 0.72;
      out.push({ ok, n: d.unit === 'day' ? n + 1 : Math.round(((n + 1) / 7) * 10) / 10, d, x });
    }
  }
  return out;
}
// A table with one row for each day
function rowsOfDays(doc) {
  for (const t of doc.tables ?? []) {
    if (t.rows.length < 3) continue;
    const wide = Math.max(...t.rows.map((r) => r.length));
    for (let c = 0; c < wide; c++) {
      const l = t.rows.map((r) => (r[c] ? doc.facts.find((f) => f.type === 'date' && f.at === r[c] && f.iso && !f.partial) : null));
      const have = l.filter(Boolean);
      if (have.length >= 2 && have.length >= t.rows.length - 2) return { t, days: have, of: l };
    }
  }
  return null;
}
// "from 7 to 11 June": the first and the last day in one month, also without the year
function monthSpans(doc) {
  const out = [];
  for (const g of doc.passages) {
    if ((g.part && g.part !== 'body') || PART_OF.test(low(g.text))) continue;
    for (const x of findDates(g.text)) {
      const [d, m] = x.iso ? [Number(x.iso.slice(8)), Number(x.iso.slice(5, 7))] : x.partial ? [x.d, x.m] : [];
      const a = d && /(?:^|[\s,:(])(\d{1,2})(?:st|nd|rd|th)?\s*(?:to|until|till|-|–|الي|حتي)\s*(?:the\s+)?$/.exec(low(g.text.slice(0, x.s)));
      if (a && Number(a[1]) > 0 && Number(a[1]) < d) out.push({ at: g.id, s: x.s - (a[0].length - a[0].search(/\d/)), e: x.e, value: `${a[1]}-${d}`, m, y: x.iso?.slice(0, 4) ?? null });
    }
  }
  return new Set(out.map((x) => `${x.value} ${x.m}`)).size === 1 ? out[0] : null;
}
const PART_OF = /set-?\s?up|prepar|clean|rehears|build|dismantl|only|except|holiday|closed|free day|تجهيز|تنظيف|بروف|عدا|فقط|عطله/;
const bone = (w) => (/[\u0621-\u064A]/.test(w) ? low(w).replace(/^(?:ال|لل)/, '').replace(/[اويهءئؤ]/g, '') : low(w).replace(/(?:ies|es|s|y|e)$/, ''));
// "no more than 35 people and 9 vehicles", "a team of 12 people": the numbers of the contract that one day can have
function mostOf(doc) {
  const out = [];
  for (const g of doc.passages) {
    if (g.table && g.text.length < 40) continue;
    const t = low(g.text);
    if (t.length !== g.text.length) continue;
    for (const m of t.matchAll(/(?:(?:no|not) more than|at most|up to|maximum(?: of)?|not exceed(?:ing)?|(?:لا|الا) (?:ي|ت)(?:زيد|تجاوز)(?: \p{L}+){0,2}(?: (?:عن|علي))?|(?:ب|ك)?حد اقصي)\s*:?\s*(\d[\d,]*)\s+(\p{L}{3,})(?:\s+(?:and|و)\s?(\d[\d,]*)\s+(\p{L}{3,}))?/gu)) {
      if (/^\s*(?:per|each|every|for each|a|in (?:a|each)|لكل|في كل)(?!\p{L})(?! day| يوم)/u.test(t.slice(m.index + m[0].length))) continue;
      for (const [n, w] of [[m[1], m[2]], [m[3], m[4]]]) if (n && !/^(?:days?|weeks?|months?|years?|hours?|minutes?|per|percent|aed|dirhams?|usd|eur|working|calendar|times|درهم\p{L}*|يوم\p{L}*|ايام|شهر\p{L}*|ساعه|ساعات)$/u.test(w)) out.push({ value: Number(n.replace(/,/g, '')), b: bone(w), word: w, at: g.id, s: m.index + m[0].indexOf(n), e: m.index + m[0].indexOf(n) + n.length });
    }
    // "People: up to 40"
    const l = /^\s*(\p{L}[\p{L} ]{2,24})\s*:\s*(?:up to|at most|max(?:imum)?\.?|(?:no|not) more than|حتي|بحد اقصي|لا يزيد عن)\s*(\d[\d,]*)\s*\.?\s*$/u.exec(t);
    if (l) out.push({ value: Number(l[2].replace(/,/g, '')), b: bone(l[1].trim().split(' ').pop()), word: l[1].trim().split(' ').pop(), at: g.id, s: t.lastIndexOf(l[2]), e: t.lastIndexOf(l[2]) + l[2].length });
  }
  return out;
}
const one = (l) => (new Set(l.map((x) => x.value)).size === 1 ? l[0] : null);

// "The Contractor finishes the work before 5 November", and the minutes: "The exhibition opens on 1 November"
const FINISH = /\b(?:finish\w*|complet\w*|hands? over|ready|deliver\w*|install\w*|set up|builds?)\b|(?:ي|ت)نجز|انجاز|(?:ي|ت)نتهي|(?:ي|ت)نهي|(?:ي|ت)سلم|تسليم|جاهز|(?:ي|ت)كمل|اكتمال/;
const LAST = /(?:\bby|\bbefore|\bnot later than|\bno later than|\buntil|\blatest|قبل|حتي|اقصاه|لا يتجاوز)\s*(?:the |يوم |تاريخ |نهايه )*$/;
const OPENS = /\b(?:opens|opening|will open|inaugurat\w*)\b|(?:ي|ت)فتتح|افتتاح/;
const clause = (doc, f) => { const t = passageOf(doc, f.at).text; const a = Math.max(0, ...[...t.slice(0, f.s).matchAll(/[.;؛](?=\s)|\n/g)].map((m) => m.index + 1)); const z = t.slice(f.e).search(/[.;؛](?=\s|$)|\n/); return { before: low(t.slice(a, f.s)), all: low(t.slice(a, z < 0 ? t.length : f.e + z)) }; };
const dated = (doc) => doc.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.inGrid && !f.days && f.part !== 'footer' && !['issue', 'signed', 'ref_date', 'due', 'valid'].includes(f.role));
const deadlines = (doc) => dated(doc).filter((f) => { const c = clause(doc, f); return LAST.test(c.before) && FINISH.test(c.before) && !/\bpay|دفع|سدد/.test(c.before); });
const openings = (doc) => dated(doc).filter((f) => { const c = clause(doc, f); return OPENS.test(c.all) && !LAST.test(c.before) && !/\bbid|\btender|\benvelope|\baccount|عطاء|مظروف|مظاريف|حساب/.test(c.all); });

// "You may carry out works from 14 June to 31 August": the time in which somebody else allows the work
const ALLOWS = /\bmay\b|\bpermit\w*|\ballow\w*|\bauthori[sz]\w*|\bpermission\b|\bconsent\w*|\baccess\b|\bavailable\b|\bfree\b|(?:ي|ت)سمح|مسموح|(?:ي|ت)جوز|تصريح|(?:ي|ت)حق|(?:ي|ت)صرح|متاح/;
function windowsIn(doc) {
  if (doc.type === 'quote') return [];
  const out = [];
  for (const f of doc.facts) {
    if (f.type !== 'date' || !f.iso || f.partial || f.inGrid) continue;
    const t = passageOf(doc, f.at).text;
    const p = doc.facts.filter((x) => x.type === 'date' && x.iso && !x.partial && x.at === f.at && x.e <= f.s).pop();
    if (!p || !/^\s*(?:to|until|till|and|-|–|الي|حتي|و)\s*(?:the\s+)?$/.test(low(t.slice(p.e, f.s))) || dayDiff(p.iso, f.iso) < 1 || !/(?:from|between|within|من|بين|خلال)\s*(?:the |يوم |تاريخ )*$/.test(low(t.slice(0, p.s)))) continue;
    const c = clause(doc, f);
    if (ALLOWS.test(c.all) || doc.label === 'permit') out.push({ value: `${p.iso}|${f.iso}`, from: p.iso, to: f.iso, f, s: p.s });
  }
  return out;
}
const workDays = (deal) => ({ start: one(deal.facts.filter((f) => f.type === 'date' && f.role === 'start' && f.iso && !f.partial && !f.inGrid).map((f) => ({ value: f.iso, f })))?.f, end: one(deadlines(deal).map((f) => ({ value: f.iso, f })))?.f });

export const hasDaily = (deal, d) => PAPERS.includes(d.type) && (windowsIn(d).length > 0 && !!workDays(deal).end || (!!monthSpans(deal) && !!monthSpans(d)) || deadlines(deal).length > 0 && openings(d).length > 0 || (daysIn(deal).length > 0 && (spansIn(d).length > 0 || !!rowsOfDays(d) || daysIn(d).length > 0)) || (mostOf(deal).length > 0 && (mostOf(d).length > 0 || !!rowsOfDays(d))) || dayRates(d).length > 0 && daysIn(deal).length > 0);

export function compareDaily(deal, docs) {
  const out = [];
  const L = daysIn(deal);
  const E = (d, x, more) => evidence(d, x.at, x.s, x.e, more);
  const my = one(L.map((f) => ({ value: f.days.join(), f })))?.f;
  const most = mostOf(deal);
  const last = one(deadlines(deal).map((f) => ({ value: f.iso, f })))?.f;
  for (const d of docs) {
    if (d === deal || !PAPERS.includes(d.type)) continue;
    // "7 to 11 July" in the contract and "7 to 11 June" in the letter: the same days of another month
    const [m1, m2] = [monthSpans(deal), monthSpans(d)];
    if (m1 && m2 && m1.value === m2.value && (!m1.y || !m2.y || m1.y === m2.y)) {
      const bad = m1.m !== m2.m;
      const text = (z, x) => passageOf(z, x.at).text.slice(x.s, x.e);
      out.push({ key: `${bad ? 'month' : 'month-ok'}:${deal.file}|${d.file}`, kind: 'date', status: bad ? S.disagrees : S.agrees, title: bad ? `The days are ${text(deal, m1)} in the ${titleOf(deal)} and ${text(d, m2)} in ${nameOf(d)}` : `The first and the last day are the same in the ${titleOf(deal)} and in ${nameOf(d)}`, detail: bad ? 'The days are the same, the month is not.' : '', evidence: [E(deal, m1), E(d, m2)], data: { a: deal.file, b: d.file } });
    }
    const rows = rowsOfDays(d);
    const day = last && one(openings(d).map((f) => ({ value: f.iso, f })))?.f;
    if (day) {
      const bad = last.iso > day.iso;
      out.push({ key: `${bad ? 'opening' : 'opening-ok'}:${deal.file}|${d.file}`, kind: 'date', status: bad ? S.disagrees : S.agrees, title: bad ? `The ${titleOf(deal)} gives time until ${sayDate(last.iso)}. The opening in ${nameOf(d)} is on ${sayDate(day.iso)}` : `The last day in the ${titleOf(deal)} is before the opening in ${nameOf(d)}`, detail: bad ? 'The work can come too late.' : '', evidence: [E(deal, last), E(d, day)], data: { a: deal.file, b: d.file } });
    }
    const free = one(windowsIn(d));
    const work = workDays(deal);
    if (free && work.end && dayDiff(free.from, work.end.iso) > -400) {
      const late = work.end.iso > free.to;
      const early = !late && work.start && work.start.iso < free.from;
      const x = early ? work.start : work.end;
      out.push({ key: `${late || early ? 'window' : 'window-ok'}:${deal.file}|${d.file}`, kind: 'date', status: late || early ? S.disagrees : S.agrees, title: late ? `The ${titleOf(deal)} gives time until ${sayDate(work.end.iso)}, ${nameOf(d)} allows the work only until ${sayDate(free.to)}` : early ? `The work starts on ${sayDate(work.start.iso)} in the ${titleOf(deal)}, ${nameOf(d)} allows it only from ${sayDate(free.from)}` : `The days of the work in the ${titleOf(deal)} are inside the days that ${nameOf(d)} allows`, detail: late || early ? 'A part of the work is outside the allowed time.' : '', evidence: [E(deal, x), evidence(d, free.f.at, free.s, free.f.e, { value: late ? free.to : free.from })], data: { a: deal.file, b: d.file } });
    }
    if (my) {
      const spans = spansIn(d).filter((x) => !PART_OF.test(low(passageOf(d, x.f.at).text)));
      const yours = daysIn(d).filter((x) => !PART_OF.test(low(passageOf(d, x.at).text)));
      const all = rows ? rows.days.map((f) => f.iso) : spans.length === 1 ? Array.from({ length: dayDiff(spans[0].from, spans[0].to) + 1 }, (_, i) => addDays(spans[0].from, i)) : yours.length === 1 ? yours[0].days : null;
      const at = rows ? { at: rows.days[0].at, s: 0, e: null } : spans.length === 1 ? { at: spans[0].f.at, s: Math.max(0, spans[0].s), e: spans[0].f.e } : yours[0] && { at: yours[0].at, s: yours[0].s, e: yours[0].e };
      if (all?.some((x) => my.days.includes(x))) {
        const miss = my.days.filter((x) => !all.includes(x));
        const say = rows ? 'has no row for this day' : spans.length === 1 ? `is for ${sayDate(spans[0].from)} to ${sayDate(spans[0].to)}` : `is for ${list(all.map(sayDate))}`;
        const base = { kind: 'date', evidence: [E(deal, my), evidence(d, at.at, at.s, at.e)], data: { a: deal.file, b: d.file } };
        if (miss.length) out.push({ ...base, key: `days:${deal.file}|${d.file}`, status: S.disagrees, title: `The ${titleOf(deal)} names ${list(miss.map(sayDate))}. ${nameOf(d).replace(/^the/, 'The')} ${say}`, detail: `The days in the ${titleOf(deal)} are ${list(my.days.map(sayDate))}.` });
        else out.push({ ...base, key: `days-ok:${deal.file}|${d.file}`, status: S.agrees, title: `The days of the ${titleOf(deal)} stand in ${nameOf(d)}`, detail: '' });
      }
    }
    for (const b of new Set(most.map((x) => x.b))) {
      const x = one(most.filter((y) => y.b === b));
      if (!x || b.length < 3) continue;
      // A permit for 40 people, and the contract allows 55
      const y = one(mostOf(d).filter((z) => z.b === b));
      if (y && y.value !== x.value) {
        const bad = x.value > y.value;
        out.push({ key: `${bad ? 'most' : 'most-ok'}:${deal.file}|${d.file}:${b}`, kind: 'quantity', status: bad ? S.disagrees : S.agrees, title: bad ? `The ${titleOf(deal)} allows ${sayNumber(x.value)} ${x.word}, ${nameOf(d)} only ${sayNumber(y.value)}` : `${sayNumber(x.value)} ${x.word} in the ${titleOf(deal)} are not more than ${nameOf(d)} allows`, detail: '', evidence: [E(deal, x, { value: x.value }), E(d, y, { value: y.value })], data: { a: deal.file, b: d.file } });
      }
      if (!rows) continue;
      const head = rows.t.rows.find((r) => r.filter(Boolean).length > 1) ?? [];
      const cols = head.map((id, c) => ({ c, t: id ? passageOf(d, id)?.text ?? '' : '' })).filter((h) => fold(h.t).split(' ').map(bone).includes(b));
      if (cols.length !== 1) continue;
      const cells = rows.t.rows.map((r, i) => ({ g: r[cols[0].c] ? passageOf(d, r[cols[0].c]) : null, day: rows.of[i] })).filter((z) => z.g && z.day && /^\s*\d+\s*$/.test(low(z.g.text))).map((z) => ({ ...z, n: Number(low(z.g.text)) }));
      if (cells.length < 2) continue;
      const top = cells.reduce((p, z) => (z.n > p.n ? z : p));
      const bad = top.n > x.value;
      out.push({ key: `${bad ? 'daily' : 'daily-ok'}:${deal.file}|${d.file}:${b}`, kind: 'quantity', status: bad ? S.disagrees : S.agrees, title: bad ? `The ${titleOf(deal)} allows ${sayNumber(x.value)} ${x.word}, ${nameOf(d)} has ${sayNumber(top.n)} on ${sayDate(top.day.iso)}` : `${nameOf(d).replace(/^the/, 'The')} never has more than ${sayNumber(x.value)} ${x.word} on one day`, detail: '', evidence: [E(deal, x, { value: x.value }), evidence(d, top.g.id, 0, null, { value: top.n })], data: { a: deal.file, b: d.file } });
    }
    // "3 filming days at 7,000 and 2 days at 2,500" and the prices for a day in the contract
    const said = dayRates(d);
    const mine = [...new Map(ratesIn(deal).filter((r) => /^(?:day|يوم)$/.test(r.unit)).map((r) => [r.f.value, r.f])).values()];
    if (said.length && said.length === mine.length) {
      const [x, y] = [mine.filter((f) => !said.some((z) => near(z.price, f.value))), said.filter((z) => !mine.some((f) => near(f.value, z.price)))];
      if (x.length === 1) out.push({ key: `day-price:${deal.file}|${d.file}`, kind: 'price', status: S.disagrees, title: `The price for a day is ${sayMoney(x[0].value, x[0].currency ?? deal.currency)} in the ${titleOf(deal)} and ${sayMoney(y[0].price, x[0].currency ?? deal.currency)} in ${nameOf(d)}`, detail: '', evidence: [E(deal, x[0], { value: x[0].value }), E(d, y[0], { value: y[0].price })], data: { a: deal.file, b: d.file, item: 'one day', pa: x[0].value, pb: y[0].price } });
      else if (!x.length) out.push({ key: `day-price-ok:${deal.file}|${d.file}`, kind: 'price', status: S.agrees, title: `The prices for a day are the same in the ${titleOf(deal)} and in ${nameOf(d)}`, detail: '', evidence: [E(deal, mine[0], { value: mine[0].value }), E(d, said[0], { value: said[0].price })], data: { a: deal.file, b: d.file } });
    }
  }
  return out;
}

const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
// "3 filming days at 7,000", "two days at AED 2,500"
export function dayRates(doc) {
  const out = [];
  if (!['letter', 'record', 'unknown', 'other', 'purchase_request', 'order'].includes(doc.type)) return out;
  for (const g of doc.passages) {
    const t = low(g.text);
    if (t.length !== g.text.length) continue;
    for (const m of t.matchAll(/(?<![\d.,-])(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:[a-z]+\s+){0,2}days?\s+(?:at|for|x|à|of)\s+(?:aed|dhs|usd|eur|sar)?\s*(\d[\d,]*(?:\.\d+)?)(?![\d%])(?!\s*(?:people|guests|persons|days|hours|km))/g)) {
      const price = Number(m[2].replace(/,/g, ''));
      if (price < 50) continue;
      const s = m.index + m[0].lastIndexOf(m[2]);
      out.push({ n: NUM[m[1]] ?? Number(m[1]), price, at: g.id, s, e: s + m[2].length });
    }
  }
  return out;
}

// "AED 7,000 for each day of filming and AED 2,500 for each of the two other days. Total AED 26,000", and the contract names
// three days of filming. The form is that of sums.js.
export function daySums(doc, { done = [], rate = null, E }) {
  const my = one(daysIn(doc).map((f) => ({ value: f.days.join(), f })))?.f;
  const R = my ? ratesIn(doc).filter((r) => /^(?:day|يوم)$/.test(r.unit) && !['penalty'].includes(r.f.role)) : [];
  if (!R.length || new Set(R.map((r) => r.f.at)).size !== 1) return [];
  const g = passageOf(doc, R[0].f.at);
  const T = [...new Map(totalsOf(doc).filter((t) => t.kind !== 'old' && t.at && !R.some((r) => r.f.at === t.at && r.f.s === t.s)).map((t) => [t.value, t])).values()];
  if (T.length !== 1) return [];
  let want = 0;
  const calc = [];
  let plain = 0;
  for (const { f } of R) {
    const m = /^\s*\)?\s*(?:for each of|for every one of|for each|per day (?:for|on))\s+(?:the )?(two|three|four|five|six|\d{1,2})\s+(?:other |more |further )?days?\b/.exec(low(g.text.slice(f.e, f.e + 60)));
    const n = m ? NUM[m[1]] ?? Number(m[1]) : (plain++, my.days.length);
    want += n * f.value;
    calc.push(`${sayNumber(n)} x ${sayNumber(f.value)}`);
  }
  want = round2(want);
  const t = T[0];
  if (plain !== 1 || done.some((x) => x.at === t.at && x.s < t.e && x.e > t.s)) return [];
  const ok = [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, t.value, 0.51));
  if (!ok && (t.value > want * 1.6 || t.value < want / 1.6)) return [];
  return [{ ok, keep: 'sure', sure: true, want, was: t.value, currency: t.currency, calc: `${calc.join(' + ')} = ${sayNumber(want)}`, at: t.at, s: t.s, e: t.e, more: [E(R[0].f), evidence(doc, my.at, my.s, my.e)] }];
}
