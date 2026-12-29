// Two papers of one deal that name one thing with other words: "Mileage" and "Odometer", "answers a critical fault within 1 hour" and
// a table with "Critical | 4 hours", the colour of a car in a form and in a line of a report, the hours of the support, the last day
// of a licence and the first day of the work. Other checks need the same label or a known kind of term. Here the subject is compared.

import { evidence, sentenceAt, totalsOf, vatRate } from './facts.js';
import { fold, low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf, itemsOf } from './checks.js';
import { orgKey } from './names.js';
import { cellNumber } from './tables.js';
import { sayDate } from './dates.js';
import { plural, sayMoney, sayNumber, short } from './say.js';

const body = (d) => d.passages.filter((g) => (!g.part || g.part === 'body') && g.text.trim());
const named = (d) => (['letter', 'unknown', 'other', 'annex', 'people_list'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`);

// ---------- "Label | value" in a form, "Label: value" in a line ----------
function forms(d) {
  const out = [];
  for (const t of d.tables) for (const row of t.rows) {
    const cells = row.filter(Boolean).map((id) => passageOf(d, id)).filter((g) => g?.text.trim());
    if (cells.length === 2 || cells.length === 4) for (let i = 0; i < cells.length; i += 2) if (cells[i].text.length < 50) out.push({ label: fold(cells[i].text), at: cells[i + 1].id, s: 0, e: cells[i + 1].text.length, text: cells[i + 1].text });
  }
  for (const g of body(d)) if (!g.table) for (const m of g.text.matchAll(/^[ \t]*(?:\d{1,2}[.)][ \t]*)?(\p{L}[^:\n\d]{2,40}?)[ \t]*:[ \t]*(\S[^\n]*)$/gmu)) { const s = m.index + m[0].length - m[2].length; out.push({ label: fold(m[1]), at: g.id, s, e: s + m[2].length, text: m[2] }); }
  return out;
}

const COLOURS = [['white', 'ابيض', 'بيضاء'], ['black', 'اسود', 'سوداء'], ['silver', 'فضي'], ['grey', 'gray', 'رمادي'], ['red', 'احمر', 'حمراء'], ['blue', 'ازرق', 'زرقاء'], ['green', 'اخضر', 'خضراء'], ['yellow', 'اصفر', 'صفراء'], ['brown', 'بني'], ['beige', 'بيج'], ['gold', 'golden', 'ذهبي'], ['orange', 'برتقالي'], ['purple', 'بنفسجي'], ['pink', 'وردي']];
const coloursIn = (text) => { const w = new Set(fold(text).split(' ').flatMap((x) => [x, x.replace(/^ال/, '').replace(/ه$/, '')])); return COLOURS.map((l, i) => (l.some((x) => w.has(fold(x))) ? i : -1)).filter((i) => i >= 0); };
const MODEL = /^(?:(?:make|brand|model|vehicle|car|type|make model|make and model|vehicle make|vehicle model|(?:ال)?(?:نوع|طراز|موديل|سياره|مركبه|ماركه)).{0,20})$/;
const words = (t) => fold(t).split(' ').filter((w) => w.length > 2 && !/^\d+$/.test(w));

const NUMBERS = [
  ['mileage', /^(?:(?:current |total |vehicle )?(?:mileage|odometer|milage)(?: reading| km| in km)?|(?:km|kilomet(?:er|re)s?)(?: reading| driven| run)?|(?:ال)?(?:مسافه المقطوعه|عداد(?: الكيلومترات| السياره)?|كيلومترات|ممشي))$/, (a, b) => Math.abs(a - b) <= Math.max(300, a * 0.03)],

];
const numberIn = (text) => { const m = /\d[\d,. ]*\d|\d/.exec(text); if (!m || (text.match(/\d[\d,.]*/g) ?? []).length > 1) return null; const v = Number(m[0].replace(/[, ]/g, '')); return Number.isFinite(v) ? v : null; };

function attributes(deal, d) {
  const out = [];
  const [A, B] = [forms(deal), forms(d)];
  for (const [what, re, same] of NUMBERS) {
    const [x, y] = [A, B].map((l) => { const m = l.filter((r) => re.test(r.label)).map((r) => ({ ...r, v: numberIn(r.text) })).filter((r) => r.v !== null); return new Set(m.map((r) => r.v)).size === 1 ? m[0] : null; });
    if (x && y) out.push({ what, x: { d: deal, ...x }, y: { d, ...y }, same: same(x.v, y.v), kind: 'term' });
  }
  // "Colour | pearl white" and "Car | Marid Cruiser GX, 2024, black"
  const paint = A.filter((r) => /^(?:(?:body |exterior |outside |car |vehicle )?colou?r|(?:ال)?لون(?: (?:ال)?(?:سياره|مركبه|خارجي))?)$/.test(r.label));
  if (paint.length === 1 && coloursIn(paint[0].text).length) {
    const own = words(A.filter((r) => MODEL.test(r.label)).map((r) => r.text).join(' '));
    const lines = d.tables.flatMap((t) => t.rows.map((r) => r.filter(Boolean).map((id) => passageOf(d, id)).filter((g) => g?.text.trim()))).flatMap((r) => r.map((g) => ({ g, s: 0, e: g.text.length, line: r.map((z) => z.text).join(' ') })))
      .concat(body(d).filter((g) => !g.table).flatMap((g) => [...g.text.matchAll(/[^\n]+/g)].map((m) => ({ g, s: m.index, e: m.index + m[0].length, line: m[0] }))));
    const hits = lines.filter((l) => coloursIn(l.g.text.slice(l.s, l.e)).length && (/^(?:(?:body |exterior |car |vehicle )?colou?r|(?:ال)?لون)\b/.test(fold(l.line)) || (own.length && own.filter((w) => fold(l.line).split(' ').includes(w)).length >= Math.min(2, own.length))));
    const theirs = new Set(hits.flatMap((l) => coloursIn(l.g.text.slice(l.s, l.e))));
    const mine = coloursIn(paint[0].text);
    if (hits.length && theirs.size <= 2) out.push({ what: 'colour', x: { d: deal, ...paint[0], say: paint[0].text.trim() }, y: { d, at: hits[0].g.id, s: hits[0].s, e: hits[0].e, say: [...theirs].map((i) => COLOURS[i][0]).join(' and ') }, same: mine.some((c) => theirs.has(c)), kind: 'term' });
  }
  return out;
}

// ---------- The price of the deal in a receipt or a report ----------
const PRICE_IS = /\b(?:full|total|agreed|sale|purchase|selling|whole|contract)?\s*price\s*(?:is|was|of|:|=|,)?\s*(?:[a-z]{3}\s*)?$|(?:^|\s)(?:ال)?(?:سعر|ثمن)(?: (?:ال)?(?:بيع|شراء|اجمالي|متفق عليه))?\s*(?:هو|:)?\s*$/;
function price(deal, d) {
  if (!['other', 'unknown', 'record'].includes(d.type) || itemsOf(d).length || !(d.parties?.length || body(d).length < 40)) return [];
  const T = totalsOf(deal);
  if (!T.length || new Set(T.map((t) => t.value)).size > 2) return [];
  const text = fold(d.passages.map((g) => g.text).join(' '));
  const us = (deal.parties ?? []).filter((p) => { const k = orgKey(p.name); return k.length > 4 && text.includes(k); });
  if (!us.length) return [];
  const own = d.facts.filter((f) => f.type === 'money' && !f.limit && f.form !== 'words' && f.value >= 10 && ['total', 'contract_total', 'grand'].includes(f.role) && PRICE_IS.test(low(passageOf(d, f.at).text.slice(Math.max(0, f.s - 60), f.s))));
  if (new Set(own.map((f) => f.value)).size !== 1) return [];
  const k = 1 + (vatRate(deal) ?? 5) / 100;
  const near = (a, b) => Math.abs(a - b) < 0.02 * Math.max(1, b / 1000);
  const all = deal.facts.filter((f) => f.type === 'money').map((f) => f.value);
  const v = own[0].value;
  return [{ what: 'price', x: { d: deal, at: T[0].at, s: T[0].s, e: T[0].e, v: T[0].value, say: sayMoney(T[0].value, T[0].currency ?? deal.currency) }, y: { d, at: own[0].at, s: own[0].s, e: own[0].e, v, say: sayMoney(v, own[0].currency ?? d.currency) }, same: [...all, ...T.map((t) => t.value)].some((t) => [t, t * k, t / k].some((z) => near(z, v))), kind: 'price' }];
}

// ---------- The hours of a service ----------
const HOURS = /(?<![\d.:])(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|صباحا|مساء)?\s*(?:to|until|till|-|–|الي|حتي)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|صباحا|مساء)?(?![\d:%]|[.]\d)/gu;
const clock = (h, m, z) => { let v = Number(h); if (/^p|مساء/.test(z ?? '') && v < 12) v += 12; if (/^a|صباحا/.test(z ?? '') && v === 12) v = 0; return v * 60 + Number(m ?? 0); };
const hour = (v) => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
const PLAIN = /^(?:hours?|times?|daily|every|each|days?|from|between|open|available|monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|weekdays?|working|with|will|this|that|they|their|provider|supplier|client|customer|company|contractor|services?|agreement|contract|start|starts|ends?|date|gives?|works?|event|programme|note|notes|ساعات|ساعه|يوميا|كل|من|يوم|ايام|الاثنين|الثلاثاء|الاربعاء|الخميس|الجمعه|السبت|الاحد|مقدم|الخدمه|عميل|العميل|الشركه)$/;
const bone = (w) => w.replace(/^ال/, '').replace(/(?:ing|ed|es|s)$/, '');
const topics = (t) => new Set(fold(t).split(' ').filter((w) => w.length > 3 && !/\d/.test(w) && !PLAIN.test(w)).map(bone));
function hoursIn(d) {
  const out = [];
  const L = body(d);
  L.forEach((g, i) => {
    const t = low(g.text);
    if (t.length !== g.text.length || g.text.length > 400) return;
    for (const m of t.matchAll(HOURS)) {
      if (!(m[2] || m[3] || m[6]) || !(m[5] || m[6]) || Number(m[1]) > 24 || Number(m[4]) > 24 || Number(m[2] ?? 0) > 59 || Number(m[5] ?? 0) > 59) continue;
      const v = [clock(m[1], m[2], m[3] ?? (m[2] ? undefined : m[6])), clock(m[4], m[5], m[6])];
      const row = g.table ? d.tables.find((x) => x.id === g.table)?.rows.find((r) => r.includes(g.id)) : null;
      const first = row ? passageOf(d, row.find(Boolean)) : null;
      const [a, b] = sentenceAt(g.text, m.index, m.index + m[0].length);
      const up = !g.table && L[i - 1] && !L[i - 1].table && L[i - 1].text.length < 45 && !/[.;]\s*$/.test(L[i - 1].text) ? L[i - 1].text : '';
      out.push({ at: g.id, s: m.index, e: m.index + m[0].trimEnd().length, v, table: !!g.table, about: topics(row ? (first && first !== g ? first.text : g.text.slice(0, m.index)) : `${up} ${g.text.slice(a, b)}`), days: new Set((low(row ? row.filter(Boolean).map((id) => passageOf(d, id).text).join(' ') : g.text.slice(a, b)).match(/\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|(?:ال)?(?:اثنين|ثلاثاء|اربعاء|خميس|جمعه|سبت|احد)(?!\p{L})/gu) ?? [])) });
    }
  });
  return out;
}
function hours(deal, d) {
  // The hours in a list of people belong to one person.
  const people = new Set(d.tables.filter((t) => (d.list ?? []).some((l) => l.rows.some((p) => t.rows.some((r) => r.includes(p.at))))).flatMap((t) => t.rows.flat()));
  const [A, B] = [hoursIn(deal), hoursIn(d).filter((x) => !people.has(x.at))];
  const out = [];
  for (const y of B) {
    if (!y.about.size || y.about.size > 5) continue;
    const mine = A.filter((x) => [...y.about].every((w) => x.about.has(w)) && (!x.days.size || !y.days.size || [...x.days].join() === [...y.days].join()));
    if (mine.length !== 1 || B.filter((z) => [...y.about].every((w) => z.about.has(w))).length !== 1) continue;
    const x = mine[0];
    // "Work from 07:00 to 15:00" in the order, "07:15 to 14:40" in the report: this is how long it took on that day.
    if (y.v[0] > x.v[0] && y.v[1] < x.v[1]) continue;
    out.push({ what: `hours: ${[...y.about].join(' ')}`, name: 'time', x: { d: deal, ...x, say: x.v.map(hour).join(' to ') }, y: { d, ...y, say: y.v.map(hour).join(' to ') }, same: x.v.join() === y.v.join(), kind: 'term' });
  }
  return out;
}

// ---------- "answers a critical fault within 1 hour" and the row "Critical | ... | 4 hours" ----------
const MIN = { minute: 1, hour: 60, day: 1440, week: 10080, month: 43200, year: 525600 };
const ACT = [/\b(?:answer|respon[ds]|react|reply|replies|call back)|(?:ال)?(?:استجابه|رد)(?!\p{L})|(?:ي|ت)ستجيب|(?:ي|ت)رد(?!\p{L})/u, /\b(?:repair|fix|resol[uv]|solv|restor)|(?:ال)?(?:اصلاح|حل)(?!\p{L})|(?:ي|ت)صلح/u, /\b(?:arriv|on site|on-site|visit)|(?:ال)?وصول|(?:ي|ت)صل/, /\b(?:deliver|dispatch|ship)|(?:ال)?(?:تسليم|توريد)/, /\b(?:replac|exchang)|(?:ال)?استبدال/];
const acts = (t) => ACT.map((re, i) => (re.test(low(t)) ? i : -1)).filter((i) => i >= 0);
// The periods of a paper. The facts have no minutes: "within 45 minutes"
const times = (d) => d.facts.filter((f) => f.type === 'duration' && MIN[f.unit]).concat(d.passages.flatMap((g) => (low(g.text).length === g.text.length ? [...low(g.text).matchAll(/(?<![\d.,:])(\d{1,3})\s*(?:-\s*)?(?:minutes?|mins?|دقيقه|دقايق)(?!\p{L})/gu)] : []).map((m) => ({ type: 'duration', at: g.id, s: m.index, e: m.index + m[0].length, value: Number(m[1]), unit: 'minute' }))));
function levels(deal, d) {
  const out = [];
  const [T1, T2] = [times(deal), times(d)];
  const D1 = T1.filter((f) => !f.inGrid && !passageOf(deal, f.at).table).map((f) => { const t = passageOf(deal, f.at).text; const [a, b] = sentenceAt(t, f.s, f.e); return { f, a, text: t.slice(a, b) }; });
  if (!D1.length) return out;
  for (const t of d.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(d, t.rows[r][c]) : null);
    const rows = t.rows.map((row, r) => {
      const l = row.map((id, c) => ({ c, f: id ? T2.filter((f) => f.at === id) : [] })).filter((x) => x.f.length);
      const first = row.map((id) => (id ? passageOf(d, id) : null)).find((g) => g?.text.trim());
      if (l.length !== 1 || l[0].f.length !== 1 || !first || first.text.length > 40 || first.id === l[0].f[0].at) return null;
      const w = fold(first.text).split(' ').filter((x) => x.length > 3 && !/\d/.test(x) && !/^(?:fault|faults|call|calls|level|priority|case|cases|error|errors|problem|problems|service|time|عطل|اعطال|حاله|مستوي)$/.test(x)).map(bone);
      const head = [...Array(r).keys()].map((k) => cell(k, l[0].c)?.text ?? '').join(' ');
      return w.length && w.length < 4 ? { f: l[0].f[0], w, head } : null;
    }).filter(Boolean);
    const pairs = rows.map((y) => {
      const hits = D1.filter((x) => { const said = new Set(fold(x.text).split(' ').map(bone)); return y.w.every((w) => said.has(w)); });
      if (hits.length !== 1 || D1.filter((x) => x.f.at === hits[0].f.at && x.a === hits[0].a).length !== 1) return null;
      const [p, q] = [acts(hits[0].text), acts(`${y.head} ${t.sheet ?? ''}`)];
      return { x: hits[0], y, act: q.length ? q.some((i) => p.includes(i)) : null, same: hits[0].f.value * MIN[hits[0].f.unit] === y.f.value * MIN[y.f.unit] };
    }).filter((x) => x && x.act !== false);
    for (const { x, y, act, same } of pairs) if (act || pairs.some((z) => z.y !== y && z.same)) out.push({ what: `time: ${y.w.join(' ')}`, name: `time for "${y.w.join(' ')}"`, x: { d: deal, at: x.f.at, s: x.f.s, e: x.f.e, v: x.f.value, say: plural(x.f.value, x.f.unit) }, y: { d, at: y.f.at, s: y.f.s, e: y.f.e, v: y.f.value, say: plural(y.f.value, y.f.unit) }, same, kind: 'term' });
  }
  return out;
}

// ---------- A licence that ends before the work starts ----------
const PERMIT = /\b(?:licen[cs]e|permit|certificate|visa|passport|insurance|emirates id|health card|card|badge|training|medical)s?\b|(?:ال)?(?:رخصه|ترخيص|تصريح|شهاده|تاشيره|جواز|تامين|بطاقه|هويه)/;
const ENDS = /\bvalid(?:ity)?\b|\bexpir|\buntil\b|\bends?\b|صلاحي|انتهاء|حتي|ساري/;
function permits(deal, d) {
  const S1 = deal.facts.filter((f) => f.type === 'date' && f.role === 'start' && f.strong && f.iso && !f.partial && !f.ambiguous && !f.inGrid);
  if (new Set(S1.map((f) => f.iso)).size !== 1) return [];
  const out = [];
  for (const t of d.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(d, t.rows[r][c]) : null);
    const wide = Math.max(0, ...t.rows.map((r) => r.length));
    for (let c = 0; c < wide; c++) {
      const h = t.rows.findIndex((_, r) => { const x = low(cell(r, c)?.text ?? ''); return r < 8 && x.length < 60 && PERMIT.test(x) && ENDS.test(x); });
      if (h < 0) continue;
      const days = t.rows.slice(h + 1).map((r) => ({ r, f: d.facts.find((f) => f.type === 'date' && f.at === r[c] && f.iso && !f.partial && !f.ambiguous) })).filter((x) => x.f);
      if (!days.length) continue;
      const early = days.filter((x) => x.f.iso < S1[0].iso);
      const who = (r) => { const g = r.map((id) => (id ? passageOf(d, id) : null)).find((x) => x && /\p{L}{2}/u.test(x.text) && !x.date); return g ? short(g.text.trim(), 40) : 'one row'; };
      const head = cell(h, c).text.trim();
      const Y = (early[0] ?? days[0]);
      out.push({ what: `last day: ${fold(head)}`, permit: early.length ? { who: who(early[0].r), more: early.length - 1, head: short(head, 40) } : null, x: { d: deal, at: S1[0].at, s: S1[0].s, e: S1[0].e, say: sayDate(S1[0].iso), v: S1[0].iso }, y: { d, at: Y.f.at, s: Y.f.s, e: Y.f.e, say: sayDate(Y.f.iso), v: Y.f.iso }, same: !early.length, kind: 'date' });
    }
  }
  return out;
}

// ---------- The last work of the programme and the handover ----------
const HANDOVER = /\b(?:hand-?\s?over|completion)\b(?: date| day| of (?:the )?[a-z]+)?\s*(?:(?:is|takes place|will be|planned)\s*)*(?:on|by|:)?\s*(?:the )?$|(?:^|\s)(?:ال)?(?:تسليم|انجاز)(?: (?:ال)?(?:نهايي|اعمال|مشروع))?\s*(?:يكون |هو |يتم )?(?:في|يوم|بتاريخ|:)?\s*$/;
function programme(deal, d) {
  const H = deal.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.inGrid && HANDOVER.test(low(passageOf(deal, f.at).text.slice(Math.max(0, f.s - 60), f.s))));
  if (new Set(H.map((f) => f.iso)).size !== 1 || !/\b(?:program(?:me)?|schedule|plan|timetable|gantt)\b|برنامج|جدول|خطه/.test(low(`${d.file.replace(/[_.-]+/g, ' ')} ${d.passages.slice(0, 3).map((g) => g.text.slice(0, 80)).join(' ')}`))) return [];
  for (const t of d.tables) {
    const heads = t.rows.findIndex((r, i) => i < 6 && r.some((id) => id && /^(?:start|from|begin)/.test(low(passageOf(d, id).text).trim())) && r.some((id) => id && /^(?:end|finish|until|to\b|ready)/.test(low(passageOf(d, id).text).trim())));
    if (heads < 0) continue;
    const days = d.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && t.rows.slice(heads + 1).some((r) => r.includes(f.at))).sort((a, b) => a.iso.localeCompare(b.iso));
    if (days.length < 3) continue;
    const last = days[days.length - 1];
    return [{ what: 'handover', x: { d: deal, at: H[0].at, s: H[0].s, e: H[0].e, v: H[0].iso, say: sayDate(H[0].iso) }, y: { d, at: last.at, s: last.s, e: last.e, v: last.iso, say: sayDate(last.iso) }, same: last.iso <= H[0].iso, late: last.iso > H[0].iso, kind: 'date' }];
  }
  return [];
}

const pairsOf = (deal, d) => [...attributes(deal, d), ...price(deal, d), ...hours(deal, d), ...levels(deal, d), ...permits(deal, d), ...programme(deal, d)];
export const hasAlike = (deal, papers) => papers.some((d) => pairsOf(deal, d).length > 0);

export function compareAlike(deal, papers, { findings: before = [], amendments = [] } = {}) {
  const findings = [];
  const good = [];
  const live = before.filter((f) => !f.gone && f.status !== S.agrees && f.status !== S.unchecked && f.status !== S.missing);
  // A value that another check has already put into a question is not asked about again.
  const asked = (z) => live.some((f) => (f.evidence ?? []).some((e) => e.file === z.d.file && e.at === z.at && (e.s === undefined || e.s === null || (e.s < z.e && z.s < (e.e ?? 1e9)))));
  for (const d of papers) for (const p of pairsOf(deal, d)) {
    const E2 = [p.x, p.y].map((z) => evidence(z.d, z.at, z.s, z.e, z.v !== undefined && !Array.isArray(z.v) ? { value: z.v } : {}));
    if (p.same) { good.push(...E2); continue; }
    if (asked(p.x) && asked(p.y)) continue;
    if (amendments.length && ['price', 'time'].includes(p.name ?? p.what)) continue;
    const [a, b] = [p.x.say ?? (typeof p.x.v === 'number' ? sayNumber(p.x.v) : p.x.text.trim()), p.y.say ?? (typeof p.y.v === 'number' ? sayNumber(p.y.v) : p.y.text.trim())];
    const key = `alike:${deal.file}|${d.file}:${p.what}`;
    const data = { a: deal.file, b: d.file, what: p.name ?? p.what, va: a, vb: b };
    if (p.permit) findings.push({ key, kind: 'date', status: S.disagrees, title: `"${p.permit.head}" of "${p.permit.who}" is ${b}, the ${titleOf(deal)} starts on ${a}`, detail: `${p.permit.more ? `${plural(p.permit.more, 'more row')} in "${d.file}" ${p.permit.more === 1 ? 'has' : 'have'} a day before the start. ` : ''}The paper has ended when the work starts.`, evidence: [E2[1], E2[0]], data });
    else if (p.what === 'handover') findings.push({ key, kind: 'date', status: S.disagrees, title: `The last work in "${d.file}" ends on ${b}, after the handover in the ${titleOf(deal)} on ${a}`, detail: 'The work must be ready at the handover.', evidence: E2, data });
    else findings.push({ key, kind: p.kind, status: S.disagrees, title: `The ${p.name ?? p.what} is ${a} in the ${titleOf(deal)} and ${b} in ${named(d)}`, detail: 'Both papers speak of one thing.', evidence: E2, data });
  }
  if (good.length) findings.push({ key: `alike-ok:${deal.file}`, kind: 'term', status: S.agrees, title: `${plural(good.length / 2, 'value')} with other words ${good.length === 2 ? 'is' : 'are'} the same in the ${titleOf(deal)} and in the other papers`, detail: '', evidence: good.slice(0, 12), data: { a: deal.file } });
  const wrong = findings.filter((f) => f.status !== S.agrees);
  return { result: wrong.length ? `${wrong.map((f) => f.title).join('; ')}.` : good.length ? 'The values agree.' : 'No other value speaks of the same thing.', findings, none: !findings.length };
}
