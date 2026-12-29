// Papers of a trip: the order says when people leave and come back, the hotel has its own days and nights,
// and the bill has tickets, visas and rooms. The nights must fit the days, and the tickets must fit the people.

import { evidence } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { addDays, dayDiff, sayDate } from './dates.js';
import { cellNumber } from './tables.js';
import { finalCount } from './named.js';
import { listsOf, titleOfList } from './people.js';
import { STATUS as S, itemsOf, titleOf } from './checks.js';
import { list, plural, sayNumber, short } from './say.js';

const IN = /check(?:ing)?[- ]?in\b|\barriv\w*|تسجيل (?:ال)?(?:دخول|وصول)|(?:ال)?(?:وصول|دخول)(?!\p{L})/u;
const OUT = /check(?:ing)?[- ]?out\b|\bdepart\w*|\bleaving\b|تسجيل (?:ال)?(?:خروج|مغادره)|(?:ال)?(?:مغادره|خروج)(?!\p{L})/u;
const LEAVE = /\bleav\w*|\bdepart\w*|\boutbound\b|\bout\b|\boutward\b|travels? (?:on|out)|(?:ال)?(?:سفر|ذهاب|مغادره|انطلاق)(?!\p{L})/u;
const BACK = /\breturn\w*|\bback\b|\binbound\b|\bhomeward\b|(?:ال)?(?:عوده|اياب|رجوع)(?!\p{L})/u;
const HOTEL = /hotel|\bresort\b|\broom\b|\bstay\b|\bguest ?house\b|accommodation|lodging|hostel|apartment|check-?\s?in|فندق|غرف|اقامه|نزل/;
// ---------- Days on a bill ----------
// The bill charges 7 days of a generator. The contract runs from 10 to 15 February, or the machine came back on 14 February: that is less.
const GIVEN = /\b(?:given|handed (?:over|out)|handover|picked up|collected|delivered|out|from|start\w*|received by)\b|تسليم|استلم|من|بدايه/;
const CAME_BACK = /\b(?:returned|came back|back|return|brought back|collected on|end\w*|until)\b|اعاد|ارجاع|اعيد|حتي|نهايه/;
export function daysCharged(bill, docs) {
  const unit = (x) => { const l = low(`${x.line?.unit?.value ?? x.line?.unit ?? ''} ${x.line?.qtyLabel ?? ''}`); const s = bill.sections.find((z) => z.lines.includes(x.line)); const head = s && s.at?.qty >= 0 ? low(s.cols[s.at.qty]?.label ?? '') : ''; return /^(?:no\.? of |number of |عدد (?:ال)?)?(?:days?|ايام|يوم)$/.test(head.trim().replace(/^ال/, '')) || /^\s*(?:days?|ايام|يوم)\s*$/.test(l); };
  // "Qty 2 | Days 6 | Rate 850": the days stand in a column of their own
  const own = (x) => { const s = bill.sections.find((z) => z.lines.includes(x.line)); return s && s.at?.factor >= 0 && x.line?.factor && !x.line.factor.percent && /^(?:no\.? of |number of |عدد (?:ال)?)?(?:days?|ايام|يوم)$/.test(low(s.cols[s.at.factor]?.label ?? '').trim().replace(/^ال/, '')) ? { ...x, qty: x.line.factor } : x; };
  const rows = itemsOf(bill).map(own).filter((x) => !x.cancelled && Number.isInteger(x.qty?.value) && x.qty.value > 0 && (x.qty === x.line?.factor || unit(x)));
  if (!rows.length) return [];
  const top = rows.reduce((m, x) => (x.qty.value > m.qty.value ? x : m));
  const out = [];
  for (const d of docs) {
    if (d === bill || ['invoice', 'credit_note', 'policy', 'quote'].includes(d.type)) continue;
    const D = dates(d).filter((f) => !f.inGrid);
    const one = (test) => { const l = D.filter(test); return new Set(l.map((f) => f.iso)).size === 1 ? l[0] : null; };
    const deal = ['contract', 'purchase_order', 'order'].includes(d.type);
    // "The rental period is 5 days", and the bill charges 6
    const term = deal ? d.facts.filter((f) => f.type === 'duration' && f.role === 'term' && !f.inGrid) : [];
    if (new Set(term.map((f) => `${f.value}${f.unit}`)).size === 1 && term[0].unit === 'day' && !term[0].limit && !term[0].working && top.qty.value > term[0].value) {
      out.push({ key: `days-charged:${bill.file}|${d.file}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(bill)} charges ${plural(top.qty.value, 'day')}, and the ${titleOf(d)} is for ${plural(term[0].value, 'day')}`, detail: '', calc: `${sayNumber(top.qty.value)} - ${sayNumber(term[0].value)} = ${sayNumber(top.qty.value - term[0].value)}`, evidence: [evidence(bill, top.qty.at, 0, null, { value: top.qty.value, item: short(top.desc ?? '', 80) }), evidence(d, term[0].at, term[0].s, term[0].e, { value: term[0].value })], data: { a: d.file, b: bill.file } });
      continue;
    }
    const s = one((f) => f.role === 'start') ?? (deal ? null : one((f) => GIVEN.test(lead(d, f)) && !CAME_BACK.test(lead(d, f))));
    const e = one((f) => f.role === 'end') ?? (deal ? null : one((f) => CAME_BACK.test(lead(d, f))));
    if (!s || !e || s === e || e.iso < s.iso || (bill.issued?.iso && s.iso > bill.issued.iso)) continue;
    const n = dayDiff(s.iso, e.iso) + 1;
    if (n > 366 || top.qty.value <= n) continue;
    const text = `${sayDate(s.iso)} to ${sayDate(e.iso)}`;
    out.push({ key: `days-charged:${bill.file}|${d.file}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(bill)} charges ${plural(top.qty.value, 'day')}, and ${deal ? `the ${titleOf(d)}` : `"${d.file}"`} has ${plural(n, 'day')}`, detail: `From ${text}, the first and the last day counted.`, calc: `${sayNumber(top.qty.value)} - ${sayNumber(n)} = ${sayNumber(top.qty.value - n)}`, evidence: [evidence(bill, top.qty.at, 0, null, { value: top.qty.value, item: short(top.desc ?? '', 80) }), evidence(d, s.at, s.s, s.e, { value: s.iso }), evidence(d, e.at, e.s, e.e, { value: e.iso })], data: { a: bill.file, b: d.file, item: top.desc } });
  }
  return out;
}
const NIGHTS = /^\s*\)?\s*(?:hotel |room )?nights?\b|^\s*\)?\s*(?:ليال|ليله|ليالي)(?!\p{L})/u;

// The words that say what a value is: the label of its cell, the head of its column, or the words before it in the line.
function lead(doc, f) {
  const g = passageOf(doc, f.at);
  const before = g.text.slice(Math.max(0, f.s - 300), f.s).split(/\n|[.;؛](?=\s)/).pop();
  const label = doc.pairs?.find((p) => p.at === f.at)?.label ?? '';
  if (/\p{L}{2}/u.test(before)) return low(before);
  if (label) return low(label);
  const t = g.table && doc.tables.find((x) => x.id === g.table);
  if (!t) return low(before);
  const s = doc.sections.find((x) => x.table === g.table);
  const id = t.rows[s?.head ?? 0]?.[(g.c ?? 1) - 1];
  return id && id !== g.id ? low(passageOf(doc, id).text) : low(before);
}
// The last of the two words before the date counts: "arrival on 3 May and departure on" -> departure
const lastWord = (t, re) => { let at = -1; for (const m of t.matchAll(new RegExp(re.source, 'gu'))) at = m.index; return at; };
const dates = (doc) => doc.facts.filter((f) => f.type === 'date' && f.iso && !f.invalid && !f.partial && f.part !== 'footer' && !['issue', 'due', 'valid', 'signed', 'ref_date'].includes(f.role));

function nightsIn(doc) {
  const out = [];
  for (const f of doc.facts) {
    if (!['number', 'count', 'duration'].includes(f.type) || !Number.isInteger(f.value) || f.value < 1 || f.value > 90 || f.inGrid) continue;
    const g = passageOf(doc, f.at);
    const label = low(doc.pairs?.find((p) => p.at === f.at)?.label ?? '');
    const from = f.core?.[1] ?? f.e;
    const after = low(g.text.slice(from, from + 40));
    const own = f.unit === 'night' || NIGHTS.test(after) || NIGHTS.test(low(g.text.slice(f.s, f.e)).replace(/^[\d\s]+/, ''));
    if (/charg|cancel|no.?show|penalt|\bfee\b|\brate\b|\bprice|\bper\b|refund|رسوم|الغاء|غرامه|سعر/.test(low(g.text.slice(Math.max(0, f.s - 70), f.s)).split(/[.;\n]/).pop())) continue;
    if (own || (/^(?:number of |no\.? of |total |hotel |عدد (?:ال)?)?(?:nights?|ليالي?)$/.test(label.replace(/^ال/, '')) && g.text.trim().length < 12)) out.push(f);
  }
  return out;
}

// { s, e, nights } of the hotel in this paper, or null
export function stayOf(doc) {
  if (!HOTEL.test(low(doc.passages.map((g) => g.text).join('\n')))) return null;
  const D = dates(doc).map((f) => ({ f, t: lead(doc, f) }));
  const one = (a, b) => { const l = D.filter(({ t }) => { const x = lastWord(t, a); return x >= 0 && x > lastWord(t, b); }).map((x) => x.f); return new Set(l.map((f) => f.iso)).size === 1 ? l[0] : null; };
  let [s, e] = [one(IN, OUT), one(OUT, IN)];
  // "3 rooms from 4 to 9 May 2027"
  if (!s && !e) { const p = D.filter(({ t, f }) => ['start', 'end'].includes(f.role) && /hotel|room|stay|night|فندق|غرف|اقامه|ليال/.test(`${t} ${low(evidence(doc, f.at, f.s, f.e).quote)}`)); const [x, y] = ['start', 'end'].map((r) => p.filter((z) => z.f.role === r).map((z) => z.f)); if (x.length === 1 && y.length === 1) [s, e] = [x[0], y[0]]; }
  const n = nightsIn(doc);
  if (!s || !e || s.iso >= e.iso || dayDiff(s.iso, e.iso) > 90) return null;
  return { doc, s, e, nights: new Set(n.map((f) => f.value)).size === 1 ? n[0] : null };
}
// The day of leaving and the day of coming back
export function tripOf(doc) {
  const D = dates(doc).map((f) => ({ f, t: lead(doc, f) }));
  const pick = (a, b) => { const l = D.filter(({ t }) => { const x = lastWord(t, a); return x >= 0 && x > lastWord(t, b); }).map((x) => x.f); return new Set(l.map((f) => f.iso)).size === 1 ? l[0] : null; };
  const e = pick(BACK, LEAVE);
  const s = pick(LEAVE, BACK);
  return s && e && s.iso <= e.iso ? { doc, s, e } : null;
}

export function tripPapers(docs) {
  const stays = docs.map(stayOf).filter(Boolean);
  const trips = docs.map(tripOf).filter(Boolean);
  const told = docs.filter((d) => !stays.some((x) => x.doc === d)).flatMap((d) => { const n = nightsIn(d); return new Set(n.map((f) => f.value)).size === 1 ? [{ doc: d, f: n[0] }] : []; });
  return { stays, trips, told };
}
export const hasTrip = (docs) => { const { stays, trips, told } = tripPapers(docs); return stays.some((x) => x.nights) || (stays.length > 0 && (trips.length > 0 || told.length > 0)) || trips.length > 1; };

export function compareTrip(docs) {
  const { stays, trips, told } = tripPapers(docs);
  const findings = [];
  const good = [];
  const nights = [];
  const E = (d, f) => evidence(d, f.at, f.s, f.e, { value: f.iso ?? f.value });
  // The paper that sends the people comes before the papers of the hotel and of the airline.
  const base = trips.find((t) => ['order', 'contract', 'purchase_order', 'letter', 'purchase_request'].includes(t.doc.type)) ?? trips[0] ?? null;
  for (const x of stays) {
    const n = dayDiff(x.s.iso, x.e.iso);
    const says = [...(x.nights ? [{ doc: x.doc, f: x.nights }] : []), ...told];
    const other = says.filter((y) => y.f.value !== n);
    const back = base && base.doc !== x.doc ? base : null;
    if (other.length && !(stays.length > 1 && !x.nights)) {
      const y = other[0];
      findings.push({
        key: `nights:${x.doc.file}`, kind: 'date', status: S.disagrees, title: `${plural(y.f.value, 'night')} from ${sayDate(x.s.iso)} end on ${sayDate(addDays(x.s.iso, y.f.value))}, the hotel ends on ${sayDate(x.e.iso)}`,
        detail: `${other.length > 1 ? `${plural(y.f.value, 'night')} also stand in "${other[1].doc.file}".` : y.doc === x.doc ? `Both stand in "${x.doc.file}".` : `The number of nights stands in "${y.doc.file}".`}${back && back.e.iso !== x.e.iso ? ` The return in "${back.doc.file}" is on ${sayDate(back.e.iso)}.` : ''}`,
        calc: `${sayDate(x.e.iso)} - ${sayDate(x.s.iso)} = ${plural(n, 'night')}`, evidence: [E(x.doc, x.e), E(y.doc, y.f), E(x.doc, x.s), ...(back ? [E(back.doc, back.e)] : [])], data: { doc: x.doc.file, a: x.doc.file, b: y.doc.file },
      });
      continue;
    }
    for (const y of says) nights.push(E(x.doc, x.e), E(y.doc, y.f));
    if (!back || stays.length > 1) continue;
    // A stay before the people leave or after they are back cannot be right. A gap can be a night in a plane.
    if (x.s.iso < back.s.iso || x.e.iso > back.e.iso) {
      const [p, q, word] = x.e.iso > back.e.iso ? [x.e, back.e, ['ends', 'return']] : [x.s, back.s, ['starts', 'day of leaving']];
      findings.push({ key: `stay:${x.doc.file}|${back.doc.file}`, kind: 'date', status: S.disagrees, title: `The hotel ${word[0]} on ${sayDate(p.iso)}, the ${word[1]} in "${back.doc.file}" is ${sayDate(q.iso)}`, detail: 'The hotel is booked for a day when the people are not there.', evidence: [E(x.doc, p), E(back.doc, q)], data: { doc: x.doc.file, a: x.doc.file, b: back.doc.file } });
    } else if (x.e.iso < back.e.iso) {
      findings.push({ key: `stay:${x.doc.file}|${back.doc.file}`, kind: 'date', status: S.look, soft: says.length > 0, title: `The hotel ends on ${sayDate(x.e.iso)}, the return in "${back.doc.file}" is on ${sayDate(back.e.iso)}`, detail: `${plural(dayDiff(x.e.iso, back.e.iso), 'night')} without a hotel. It can be a night on the way.`, evidence: [E(x.doc, x.e), E(back.doc, back.e)], data: { doc: x.doc.file, a: x.doc.file, b: back.doc.file } });
    } else good.push(E(x.doc, x.e), E(back.doc, back.e));
  }
  for (const t of trips) {
    if (!base || t.doc === base.doc) continue;
    const bad = [['s', 'day of leaving'], ['e', 'return']].filter(([k]) => t[k].iso !== base[k].iso);
    if (!bad.length) { good.push(E(base.doc, base.e), E(t.doc, t.e)); continue; }
    for (const [k, name] of bad) findings.push({ key: `trip:${k}:${t.doc.file}|${base.doc.file}`, kind: 'date', status: S.disagrees, title: `The ${name} is ${sayDate(base[k].iso)} in "${base.doc.file}" and ${sayDate(t[k].iso)} in "${t.doc.file}"`, detail: 'Both papers speak of one trip.', evidence: [E(base.doc, base[k]), E(t.doc, t[k])], data: { doc: t.doc.file, a: base.doc.file, b: t.doc.file } });
  }
  if (nights.length) findings.push({ key: 'trip-nights', kind: 'date', status: S.agrees, title: `The number of nights fits the days in ${list([...new Set(nights.map((e) => `"${e.file}"`))].slice(0, 3))}`, detail: '', evidence: nights.slice(0, 6), data: {} });
  if (good.length) findings.push({ key: 'trip-ok', kind: 'date', status: S.agrees, title: `The days of the trip fit in ${list([...new Set(good.map((e) => `"${e.file}"`))].slice(0, 4))}`, detail: '', evidence: good.slice(0, 8), data: {} });
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'There are no days of a trip to compare.', findings, none: !findings.length };
}

// ---------- One for each person ----------

// Rows of a bill that are paid once for each person
const EACH = /\btickets?\b|\bflights?\b|\bvisas?\b|(?:travel|medical|health) insurance|\bregistration\b|\bpasses\b|\bbadges?\b|\bparticipants?\b|\bpersons?\b|\bpeople\b|\bdelegates?\b|\btrainees?\b|\bstudents?\b|\bguests?\b|\bcertificates?\b|(?:exam|course|conference|training) fees?|(?:ال)?(?:تذكره|تذاكر|تاشيره|تاشيرات|تسجيل|مشارك|مشاركين|متدرب|متدربين|طالب|طلاب|شخص|اشخاص|ضيف|ضيوف|شهادات)(?!\p{L})|تامين (?:ال)?(?:سفر|صحي|طبي)/u;
const ROOMNIGHT = /room[- ]?nights?|nights? (?:in|at) |hotel.{0,30}nights?|(?:ليله|ليال|ليالي)/;
const NOT_EACH = /bus|car\b|transfer|driver|leader|service fee|baggage|luggage|per group|child|حافله|سياره|نقل|سايق|امتعه/;

function groupOf(docs) {
  const lists = docs.filter((d) => ['people_list', 'other', 'unknown', 'annex', 'payment_table', 'order', 'contract', 'letter'].includes(d.type) && d.list.some((l) => l.table));
  // A list with a few of the names ("Allergies") is no group of its own; "Pupils" and "Staff" of one file are two groups and one trip.
  const some = new Set(listsOf(docs).filter((x) => x.part).map((x) => x.l));
  const sizes = lists.flatMap((d) => { const own = d.list.filter((l) => l.table && !some.has(l)); return own.length > 1 && new Set(own.map((l) => titleOfList(d, l))).size > 1 ? [own, ...own.map((l) => [l])].map((l) => ({ d, l })) : [{ d, l: own }]; }).map(({ d, l: own }) => { const rows = own.flatMap((l) => l.rows).filter((r) => !r.cancelled); const all = rows.filter((r, i) => rows.findIndex((x) => low(x.name) === low(r.name)) === i); return { d, n: all.filter((r) => !r.escort && !r.spare).length, all: all.length, at: all[all.length - 1] }; }).filter((x) => x.all > 1);
  const said = docs.flatMap((d) => d.facts.filter((f) => f.role === 'headcount' && f.strong && f.value > 1 && !f.limit && !f.inGrid && !f.job).map((f) => ({ d, f })));
  for (const d of docs) { const f = finalCount(d); if (f) said.push({ d, f }); }
  return { sizes, said };
}
// "AED 700 for each trainee": a row with this price is paid for each person, whatever it is called.
const FOR_ONE = /^\s*\)?\s*(?:(?:درهم|ريال|دولار)(?: (?:ال)?(?:اماراتي|امريكي|سعودي))?)?\s*(?:per|for (?:each|every|one)|a|each|لكل|عن كل|للـ?)\s*(?:person|people|participant|trainee|student|employee|delegate|attendee|guest|traveller|traveler|visitor|member|candidate|head|pax|متدرب|مشارك|طالب|موظف|شخص|ضيف|مسافر|مرشح|عضو|فرد)(?!\p{L})/u;
const pricesForOne = (docs) => new Set(docs.flatMap((d) => d.facts.filter((f) => f.type === 'money' && !f.limit && f.value > 0 && FOR_ONE.test(low(passageOf(d, f.at).text.slice(f.e, f.e + 50)))).map((f) => f.value)));
const forOne = (docs) => { const p = pricesForOne(docs); return (doc) => itemsOf(doc).filter((x) => x.qty && !x.cancelled && !NOT_EACH.test(low(x.desc)) && !ROOMNIGHT.test(low(x.desc)) && ((x.price && p.has(x.price.value)) || EACH.test(low(`${x.line?.qtyLabel ?? ''} ${x.line?.unit ?? ''}`)))); };
const rowsOf = (docs) => { const more = forOne(docs); return (doc) => { const l = personRows(doc); return [...l, ...more(doc).filter((x) => !l.some((y) => y.at === x.at))]; }; };
export const personRows = (doc) => itemsOf(doc).filter((x) => x.qty && !x.cancelled && EACH.test(low(x.desc)) && !NOT_EACH.test(low(x.desc)) && !ROOMNIGHT.test(low(x.desc)));
export function hasEach(docs) {
  const { sizes, said } = groupOf(docs);
  const rows = rowsOf(docs);
  return (sizes.length > 0 || said.length > 0) && docs.some((d) => ['invoice', 'quote', 'order', 'contract', 'purchase_order'].includes(d.type) && (rows(d).length || itemsOf(d).some((x) => x.qty && ROOMNIGHT.test(low(x.desc)))));
}

export function compareEach(docs) {
  const { sizes, said } = groupOf(docs);
  const findings = [];
  const good = [];
  const counts = new Set([...sizes.flatMap((x) => [x.n, x.all]), ...said.map((x) => x.f.value)]);
  // The numbers of different groups in one paper ("40 students and 3 teachers") can be added.
  const sums = new Set([...counts].flatMap((a) => [...counts].map((b) => a + b)));
  const from = sizes[0] ? { d: sizes[0].d, n: sizes[0].n, e: evidence(sizes[0].d, sizes[0].at.at, sizes[0].at.s ?? 0, sizes[0].at.e ?? null, { value: sizes[0].n }) } : said[0] ? { d: said[0].d, n: said[0].f.value, e: evidence(said[0].d, said[0].f.at, said[0].f.s, said[0].f.e, { value: said[0].f.value }) } : null;
  const { stays } = tripPapers(docs);
  const rows = rowsOf(docs);
  for (const d of docs) {
    if (!from || !['invoice', 'quote', 'order', 'contract', 'purchase_order'].includes(d.type)) continue;
    for (const x of rows(d)) {
      const q = x.qty.value;
      const e = [evidence(d, x.qty.at, 0, null, { value: q, item: short(x.desc, 80) }), from.e];
      if (counts.has(q) || sums.has(q) || [...counts].some((n) => q === 2 * n)) { good.push(...e); continue; }
      const n = [...counts].sort((a, b) => Math.abs(a - q) - Math.abs(b - q))[0];
      // Tickets for five of forty people can be right. One more or one fewer than the group is a mistake that nobody sees.
      // One ticket for the one of three teachers who pays is right too.
      if (Math.abs(q - n) > Math.max(Math.min(3, Math.floor(n / 2)), n * 0.25)) continue;
      findings.push({ key: `each:${d.file}:${x.qty.at}`, kind: 'quantity', status: S.disagrees, title: `"${short(x.desc)}": ${sayNumber(q)} in the ${titleOf(d)}, and there are ${sayNumber(n)} people`, detail: `The number of people stands in ${list([...new Set([...sizes.filter((y) => y.n === n || y.all === n).map((y) => `"${y.d.file}"`), ...said.filter((y) => y.f.value === n).map((y) => `"${y.d.file}"`)])].slice(0, 3))}.`, calc: `${sayNumber(q)} - ${sayNumber(n)} = ${sayNumber(q - n)}`, evidence: e, data: { a: from.d.file, b: d.file, item: x.desc, qa: n, qb: q } });
    }
    // "Hotel, room nights: 55" with 11 rooms for 5 nights
    const s = stays.length === 1 ? stays[0] : null;
    if (s) for (const x of itemsOf(d).filter((y) => y.qty && !y.cancelled && ROOMNIGHT.test(low(y.desc)))) {
      const q = x.qty.value;
      const n = [...new Set([dayDiff(s.s.iso, s.e.iso), ...(s.nights ? [s.nights.value] : [])])];
      const rooms = roomsIn(s.doc);
      const e = evidence(d, x.qty.at, 0, null, { value: q, item: short(x.desc, 80) });
      if (n.some((k) => q === k || (rooms ? q === k * rooms.value : q % k === 0))) { good.push(e, evidence(s.doc, s.e.at, s.e.s, s.e.e)); continue; }
      if (!rooms) continue;
      findings.push({ key: `rooms:${d.file}:${x.qty.at}`, kind: 'quantity', status: S.disagrees, title: `"${short(x.desc)}": ${sayNumber(q)} in the ${titleOf(d)}. ${plural(rooms.value, 'room')} for ${plural(n[0], 'night')} make ${sayNumber(rooms.value * n[0])}`, detail: `The rooms and the nights stand in "${s.doc.file}".`, calc: `${sayNumber(rooms.value)} x ${sayNumber(n[0])} = ${sayNumber(rooms.value * n[0])}`, evidence: [e, evidence(s.doc, rooms.at, rooms.s, rooms.e)], data: { a: s.doc.file, b: d.file, item: x.desc, qa: rooms.value * n[0], qb: q } });
    }
  }
  if (good.length) findings.push({ key: 'each-ok', kind: 'quantity', status: S.agrees, title: `${plural(good.length / 2, 'row')} for each person or night ${good.length === 2 ? 'fits' : 'fit'} the group`, detail: '', evidence: good.slice(0, 8), data: {} });
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'No row of a bill is paid for each person.', findings, none: !findings.length };
}
function roomsIn(doc) {
  const l = doc.facts.filter((f) => ['number', 'count'].includes(f.type) && f.value > 0 && !f.inGrid && (() => { const g = passageOf(doc, f.at); const label = low(doc.pairs?.find((p) => p.at === f.at)?.label ?? ''); return /^\s*\)?\s*(?:\p{L}+[- ]){0,2}rooms?\b|^\s*\)?\s*(?:غرف|غرفه)(?!\p{L})/u.test(low(g.text.slice(f.core?.[1] ?? f.e, (f.core?.[1] ?? f.e) + 60))) || (/^(?:number of )?rooms$|^(?:عدد )?(?:ال)?غرف$/.test(label) && cellNumber(g)); })() && !/^\s*one\b/.test(low(passageOf(doc, f.at).text.slice(f.s, f.s + 20))));
  const v = l.filter((f) => f.value > 1 || l.length === 1);
  return new Set(v.map((f) => f.value)).size === 1 ? v[0] : null;
}
