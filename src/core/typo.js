// A typing mistake in a number that two papers have for one thing: two digits that changed their places, or one other digit.
// A chip, a plate, a serial number, a passport, an amount. Numbers that only look alike are the rule in business papers: invoice 211
// and invoice 212, three lifts in one list. So a number counts here only when no paper has both, and when the other numbers of
// this kind have their pair.

import { evidence } from './facts.js';
import { fold, low, normal } from './normal.js';
import { passageOf } from './read.js';
import { cellNumber } from './tables.js';
import { STATUS as S, titleOf } from './checks.js';
import { sayMoney, sayPct } from './say.js';

// What the number names. The words stand before it, in the head of its column or in the first cell of its row.
const KINDS = [
  ['chassis number', /chassis|\bvin\b|\bframe (?:no|number)|هيكل|شاسيه|شاصي/], ['plate', /\bplates?\b|registration (?:no|number) of the (?:car|vehicle)|لوح(?:ه|ات)/], ['chip number', /\b(?:micro)?chip|شريح/],
  ['serial number', /\bserial|\bs\/n\b|تسلسل/], ['passport number', /passport|جواز/], ['Emirates ID', /emirates id|\bid (?:card|no|number)|هويه/], ['licence number', /licen[cs]e|رخص/],
  ['policy number', /\bpolicy (?:no|number)|وثيقه (?:ال)?تامين|بوليص/], ['container number', /container|حاوي/], ['seal number', /\bseal|ختم (?:ال)?حاوي/], ['tax number', /\btrn\b|tax (?:registration|number)|(?:تسجيل|رقم) (?:ال)?ضريبي/], ['meter number', /\bmeter (?:no|number)|\bmeters?\b(?= )|عداد/],
  ['plot number', /\bplot|\bparcel|قطعه (?:ال)?(?:ارض)?/], ['batch number', /\bbatch|\blot (?:no|number)|تشغيل/], ['engine number', /engine (?:no|number)|محرك/], ['booking number', /booking|reservation|حجز/], ['account number', /account|iban|حساب|ايبان/], ['lift number', /\blifts?\b|elevator|مصعد|مصاعد/],
  ['approval number', /approval|permit|موافقه|تصريح/], ['registration number', /registration|تسجيل|قيد/],
];
const PHONE = /(?:tel|phone|mobile|fax|call|whatsapp|هاتف|جوال|موبايل|فاكس|واتس)[\s.:]*(?:no\.?)?[\s:+(\d-]*$/;
const MONEY = /^(?:AED|USD|EUR|SAR|KZT|QAR|OMR|KWD|BHD|EGP|GBP|DHS|DH|CHF|INR|ISO|EN|DIN|BOX|PO|TEL|NO|NR|VAT|IP|KG|KW|HP)$/;
// "K 48231", "EL-7731", "MSKU 7719204", "784010002291", "784-1990-1234567-1", "WDB9634031L774512"
const TOKENS = /(?:(?<![\p{L}\d.,:/])|(?<=(?<!\p{L})[وبل]))(?:(?=[A-Z\d]*\d[A-Z\d]*\d[A-Z\d]*\d)(?=[A-Z\d]*[A-Z])[A-Z\d]{8,20}|(?:(?:[A-Z]{1,5}|[\u0621-\u064A]{1,2})[ -]?)?\d{4,20}(?:[ -]\d{2,}){0,6}(?:-\d)?|\d{2,4}(?:[ -]\d{2,}){1,6}(?:-\d)?)(?![\p{L}\d]|[.,:/]\d|%)/gu;

export function codesIn(doc) {
  const out = [];
  // The number of a paper is no number of a thing. The check of the references looks at these.
  const key = (c) => fold(c).replace(/ /g, '');
  const refs = new Set((doc.refs ?? []).map((r) => r.code).filter(Boolean).map(key));
  for (const g of doc.passages) {
    if ((g.part && g.part !== 'body') || g.date) continue;
    const x = normal(g.text);
    for (const m of x.n.matchAll(TOKENS)) {
      const letters = m[0].replace(/[^\p{L}]/gu, '');
      const digits = m[0].replace(/\D/g, '');
      if (digits.length < (letters ? 4 : 6) || MONEY.test(letters) || digits.length > 24) continue;
      const [s, e] = x.span(m.index, m.index + m[0].length);
      if (doc.number?.code && key(doc.number.code) === key(m[0])) continue;
      if (doc.facts.some((f) => f.at === g.id && f.s < e && s < f.e && ['date', 'money', 'percent', 'duration'].includes(f.type) && (f.type !== 'money' || f.currency || !letters))) continue;
      const head = low(x.n.slice(0, m.index));
      if (PHONE.test(head.slice(-40)) || /\+\s?$|\b0(?=5\d)$/.test(head) || (!letters && /^(?:05\d{8}|(?:00)?9715?\d{8})$/.test(digits))) continue;
      const near = head.slice(Math.max(0, head.search(/[^.;\n]*$/), head.length - 60));
      let words = near;
      if (g.table) { const t = doc.tables.find((y) => y.id === g.table); const r = t?.rows.findIndex((y) => y.includes(g.id)) ?? -1; const c = r >= 0 ? t.rows[r].indexOf(g.id) : -1; const say = (id) => (id && id !== g.id ? low(passageOf(doc, id).text) : ''); if (r >= 0) words = [near, say(t.rows[r][c - 1] ?? null), ...t.rows.slice(0, Math.min(r, 6)).map((y) => (y.filter(Boolean).length > 1 ? say(y[c]) : ''))].filter((w) => w && !/\d{4}/.test(w)).join(' | '); }
      const kind = nearest(words);
      if (!kind && refs.has(key(m[0]))) continue;
      out.push({ d: doc, at: g.id, s, e, say: g.text.slice(s, e).trim(), shape: m[0].replace(/\d/g, '0').replace(/[ -]/g, ''), key: m[0].replace(/[ -]/g, ''), kind, grid: g.table ? `${g.table}|${g.c}` : null });
    }
  }
  return out;
}
function nearest(t) {
  let best = null;
  for (const [name, re] of KINDS) for (const m of t.matchAll(new RegExp(re.source, 'gu'))) if (!best || m.index + m[0].length > best.at) best = { name, at: m.index + m[0].length };
  return best?.name ?? null;
}
// 'swap': two digits changed their places. 'digit': one digit is another one. A step of one at the end is how papers are numbered.
export function slip(a, b) {
  if (a.length !== b.length || a === b) return null;
  const d = [...a].map((c, i) => i).filter((i) => a[i] !== b[i]);
  if (d.some((i) => !/\d/.test(a[i]) || !/\d/.test(b[i]))) return null;
  if (d.length === 2 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]) return 'swap';
  return d.length === 1 ? 'digit' : null;
}
const digitsOf = (k) => k.replace(/\D/g, '').length;

function closePairs(docs) {
  const all = docs.map((d) => codesIn(d));
  const holds = new Map(); // number -> the papers that have it
  for (const l of all) for (const x of l) holds.set(x.key, (holds.get(x.key) ?? new Set()).add(x.d));
  const out = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const kin = (l, x) => [...new Set(l.filter((y) => y.shape === x.shape && (!x.kind || !y.kind || y.kind === x.kind)).map((y) => y.key))];
    for (const x of all[i]) for (const y of all[j]) {
      const how = slip(x.key, y.key);
      if (!how) continue;
      // The contract names three lifts. The list of the visits has all three, and once a number that no paper knows.
      const strange = (l, k, p) => how === 'swap' && holds.get(k.key).size === 1 && !holds.get(k.key).has(p.d) && kin(l, k).filter((z) => holds.get(z).has(p.d)).length > 1 && l.filter((z) => z.key === k.key).length === 1;
      if (holds.get(x.key).has(y.d) || holds.get(y.key).has(x.d)) { if (strange(all[i], x, y) || strange(all[j], y, x)) out.push({ x, y, how, kind: x.kind ?? y.kind ?? 'number' }); continue; }
      // Somebody has both numbers, so they are two things.
      if ([...holds.get(x.key)].some((d) => holds.get(y.key).has(d))) continue;
      const [A, B] = [kin(all[i], x), kin(all[j], y)];
      const [a, b] = [A.filter((k) => !B.includes(k)), B.filter((k) => !A.includes(k))];
      const same = x.kind && x.kind === y.kind;
      const step = Math.abs(Number(x.key.replace(/\D/g, '').slice(-9)) - Number(y.key.replace(/\D/g, '').slice(-9)));
      const n = digitsOf(x.key);
      // One number of this kind in each paper, or all the others have their pair
      const alone = (A.length === 1 && B.length === 1) || (a.length === 1 && b.length === 1);
      // One paper speaks of one of the things in the list of the other paper.
      const oneOf = !alone && Math.min(A.length, B.length) === 1 && how === 'swap' && [...(A.length > 1 ? A : B)].filter((k) => slip(k, A.length > 1 ? y.key : x.key) === 'swap').length === 1;
      if (!alone && !oneOf) continue;
      if (how === 'digit' && (!same || step < 10 || n < 5)) continue;
      if (how === 'swap' && !(same || (n >= 5 && !(x.kind && y.kind)) || (/\p{L}/u.test(x.key) && !(x.kind && y.kind)))) continue;
      if (how === 'swap' && !same && step < 10 && n < 7) continue;
      out.push({ x, y, how, kind: x.kind ?? y.kind ?? 'number' });
    }
  }
  return out;
}

// ---------- Amounts ----------
const STOP = new Set('the and for with from this that aed usd eur sar dirham dirhams vat tax without excluding including total amount sum price pay pays paid payment payable now due date invoice contract agreement order number each every per one two are was will shall must has have not our your their its all any day days month months year years cost costs charge price prices dirhams درهم تكلفه سعر ضريبه مبلغ اجمالي مجموع دفع يدفع عقد فاتوره رقم تاريخ من الي في علي عن هذا هذه كل'.split(' '));
const ROLE = /^(?:deposit|advance|balance|rent|salary|guarantee|retention|installment|instalment|commission|penalty|discount|insurance|freight|عربون|تامين|مقدم|مقدمه|دفعه|ايجار|اجره|راتب|ضمان|قسط|عموله|غرامه|خصم|رصيد)$/;
const words = (t) => new Set(fold(t).split(' ').map((w) => w.replace(/^(?:و|ب|ل)?ال(?=\p{L}{3})/u, '').replace(/(?<=[a-z]{3})s$/, '')).filter((w) => w.length > 3 && !STOP.has(w)));
const about = (d, f) => {
  const g = passageOf(d, f.at);
  if (g.table && g.text.length < 40) { const t = d.tables.find((x) => x.id === g.table); const r = t.rows.find((x) => x.includes(g.id)); return words(r.filter((id) => id && id !== g.id).map((id) => passageOf(d, id).text).join(' ')); }
  const t = g.text; const a = Math.max(t.lastIndexOf('. ', f.s), t.lastIndexOf('\n', f.s), -1) + 1; const z = t.slice(f.e).search(/\.\s|\n|$/);
  return words(t.slice(a, f.e + z));
};
const titled = (d) => words(d.passages.filter((g) => g.part === 'body' || !g.part).slice(0, 2).map((g) => g.text).filter((t) => t.length < 90).join(' '));
const amountSlip = (a, b) => { const [x, y] = [a, b].map((v) => v.toFixed(2)); return x.length === y.length && a >= 1000 && slip(x, y) === 'swap' && new Set(x.replace(/[^\d]/g, '').replace(/0+$/, '')).size >= 3; };
function amounts(docs) {
  const M = docs.map((d) => d.facts.filter((f) => f.type === 'money' && f.form !== 'words' && f.value >= 1000 && f.part !== 'footer'));
  const cells = docs.map((d) => new Set(d.passages.filter((g) => g.table).map((g) => cellNumber(g)?.value).filter(Number.isFinite)));
  const holds = (i, v) => M[i].some((f) => Math.abs(f.value - v) < 0.005) || cells[i].has(v);
  const out = [];
  for (let i = 0; i < docs.length; i++) for (let j = 0; j < docs.length; j++) {
    if (i === j) continue;
    for (const f of M[i]) for (const h of j > i ? M[j] : []) {
      if (!amountSlip(f.value, h.value) || docs.some((_, k) => holds(k, f.value) && holds(k, h.value)) || (f.currency && h.currency && f.currency !== h.currency)) continue;
      const [a, b] = [about(docs[i], f), about(docs[j], h)];
      const both = [...a].filter((w) => b.has(w));
      const title = [...a].filter((w) => titled(docs[j]).has(w)).concat([...b].filter((w) => titled(docs[i]).has(w)));
      if (both.length > 1 || both.some((w) => ROLE.test(w)) || title.length) out.push({ f, h, d: docs[i], o: docs[j] });
    }
  }
  return out;
}
// ---------- How many ----------
// "260 lunch boxes" and "206 lunch boxes": the same digits in another order, and the same word behind them
const THING = /(?<![\p{L}\d.,:/-])(\d{1,3}(?:,\d{3})+|\d{3,7})\s+(\p{L}{3,}|l|kg|km|pcs)(?!\p{L})/gu;
const UNIT = { l: 'litre', liter: 'litre', لتر: 'litre', kg: 'kilogram', kilo: 'kilogram', kilogramme: 'kilogram', km: 'kilometre', kilometer: 'kilometre', pcs: 'piece' };
const NO_THING = /^(?:and|the|for|per|from|with|are|was|aed|usd|eur|sar|kzt|dirhams?|dollars?|درهم\p{L}*|دولار\p{L}*|ريال\p{L}*|jan\p{L}*|feb\p{L}*|mar|march|apr\p{L}*|may|june?|july?|aug\p{L}*|sep\p{L}*|oct\p{L}*|nov\p{L}*|dec\p{L}*|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|في|من|الي|علي|عن|او)$/u;
function countsIn(doc) {
  const out = [];
  for (const g of doc.passages) {
    if ((g.part && g.part !== 'body') || g.date) continue;
    const x = normal(g.text);
    for (const m of low(x.n).matchAll(THING)) {
      const word = m[2].replace(/(?<=[a-z]{3})s$/, '').replace(/(?<=\p{L}{3})(?:ا|ه)$/u, '');
      const v = Number(m[1].replace(/,/g, ''));
      if (NO_THING.test(m[2]) || v < 100) continue;
      const [s, e] = x.span(m.index, m.index + m[1].length);
      if (doc.facts.some((f) => f.at === g.id && f.s < e && s < f.e && ['date', 'money', 'percent'].includes(f.type))) continue;
      out.push({ at: g.id, s, e: x.span(m.index, m.index + m[0].length)[1], v, word: UNIT[word] ?? word });
    }
  }
  return out;
}
function counts(docs) {
  const N = docs.map((d) => countsIn(d));
  const all = docs.map((d) => new Set(d.passages.flatMap((g) => [...normal(g.text).n.matchAll(/(?<![\d.,])\d{1,3}(?:,\d{3})+(?![\d])|(?<![\d.,])\d{3,7}(?![\d])/g)].map((m) => Number(m[0].replace(/,/g, ''))))));
  const out = [];
  for (let i = 0; i < docs.length; i++) for (let j = i + 1; j < docs.length; j++) for (const f of N[i]) for (const h of N[j]) {
    if (f.word !== h.word || slip(String(f.v), String(h.v)) !== 'swap') continue;
    // Somebody has both numbers, so they are two things.
    if (all.some((l) => l.has(f.v) && l.has(h.v))) continue;
    out.push({ f, h, d: docs[i], o: docs[j] });
  }
  return out;
}
// "First payment 35% of AED 25,960.00" and in the next line "To pay now: AED 9,806.00"
function sharesOf(docs) {
  const out = [];
  for (const d of docs) for (const p of d.facts.filter((f) => f.type === 'percent')) {
    const of = d.facts.filter((f) => f.type === 'money' && f.at === p.at && f.s >= p.e && /^\s*(?:of|من)\s[^.;]{0,30}$/.test(low(passageOf(d, p.at).text.slice(p.e, f.s))));
    if (of.length !== 1 || p.value <= 0 || p.value >= 100) continue;
    const v = Math.round(of[0].value * p.value) / 100;
    const M = d.facts.filter((f) => f.type === 'money' && f.form !== 'words');
    const bad = M.filter((f) => amountSlip(f.value, v));
    if (bad.length === 1 && !M.some((f) => Math.abs(f.value - v) < 0.02)) out.push({ d, p, base: of[0], f: bad[0], v });
  }
  return out;
}
// "37,200 | 37,200 | 32,700 | 37,200": equal payments, and one of them has two digits in another order.
// The plates of the cars in a list of trips are no payments: the head of the column or the way of writing must say that it is money.
const MONEY_HEAD = /\b(?:amounts?|price|total|sum|rent|pay(?:ments?|able)?|value|salary|wage|fees?|cost|instal?ments?|due|aed|usd|eur|sar|dhs?)\b|مبلغ|مبالغ|قيمه|سعر|اجمالي|مجموع|ايجار|دفع|قسط|اقساط|راتب|اجر(?:ه)?(?!\p{L})|رسوم|درهم/u;
function columns(docs) {
  const out = [];
  for (const d of docs) for (const t of d.tables) {
    const wide = Math.max(0, ...t.rows.map((r) => r.length));
    for (let c = 0; c < wide; c++) {
      const l = t.rows.map((r) => r[c]).filter(Boolean).map((id) => ({ g: passageOf(d, id), n: cellNumber(passageOf(d, id)) })).filter((x) => x.n && Number.isFinite(x.n.value) && !x.n.percent && !x.g.date);
      if (!l.some((x) => x.n.currency || /\d,\d{3}(?!\d)|\d\.\d{2}$/.test(normal(x.g.text).n.trim())) && !t.rows.slice(0, 3).some((r) => r[c] && !cellNumber(passageOf(d, r[c])) && MONEY_HEAD.test(low(passageOf(d, r[c]).text)))) continue;
      const n = new Map();
      for (const x of l) n.set(x.n.value, (n.get(x.n.value) ?? 0) + 1);
      const most = [...n].sort((a, b) => b[1] - a[1])[0];
      if (!most || most[1] < 2 || most[0] < 1000) continue;
      const bad = l.filter((x) => x.n.value !== most[0] && amountSlip(x.n.value, most[0]));
      if (bad.length === 1 && most[1] >= (l.length - 1) / 2) out.push({ d, g: bad[0].g, v: bad[0].n.value, w: most[0], good: l.find((x) => x.n.value === most[0]).g, times: most[1] });
    }
  }
  return out;
}

export function compareNumbers(docs, { findings: before = [] } = {}) {
  const live = before.filter((f) => !f.gone && ![S.agrees, S.unchecked, S.missing].includes(f.status));
  const asked = (file, z) => live.some((f) => (f.evidence ?? []).some((e) => e.file === file && e.at === z.at && (e.s === undefined || e.s === null || (e.s < z.e && z.s < (e.e ?? 1e9)))));
  const findings = [];
  const named = (d) => (['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`);
  const WHY = { swap: 'Two digits have changed their places.', digit: 'One digit is not the same.' };
  const said = new Set();
  for (const p of closePairs(docs)) {
    const id = [p.x.key, p.y.key].sort().join('|');
    if (said.has(id) || asked(p.x.d.file, p.x) || asked(p.y.d.file, p.y)) continue;
    said.add(id);
    findings.push({ key: `slip:${p.x.d.file}|${p.y.d.file}:${p.x.key}`, kind: 'reference', status: S.disagrees, title: `The ${p.kind} is ${p.x.say} in ${named(p.x.d)} and ${p.y.say} in ${named(p.y.d)}`, detail: `${WHY[p.how]} Look at the thing itself or at its first paper to see which number is right.`, evidence: [p.x, p.y].map((z) => evidence(z.d, z.at, z.s, z.e)), data: { a: p.x.d.file, b: p.y.d.file, slip: p.how } });
  }
  for (const p of amounts(docs)) {
    const id = [p.f.value, p.h.value].sort().join('|');
    if (said.has(id) || asked(p.d.file, p.f) || asked(p.o.file, p.h)) continue;
    said.add(id);
    findings.push({ key: `slip:${p.d.file}|${p.o.file}:${p.f.value}`, kind: 'price', status: S.disagrees, title: `${sayMoney(p.f.value, p.f.currency ?? p.d.currency)} in ${named(p.d)}, ${sayMoney(p.h.value, p.h.currency ?? p.o.currency)} in ${named(p.o)}`, detail: WHY.swap, evidence: [evidence(p.d, p.f.at, p.f.s, p.f.e, { value: p.f.value }), evidence(p.o, p.h.at, p.h.s, p.h.e, { value: p.h.value })], data: { a: p.d.file, b: p.o.file, pa: p.f.value, pb: p.h.value } });
  }
  for (const p of counts(docs)) {
    const id = [p.f.v, p.h.v].sort().join('|');
    if (said.has(id) || asked(p.d.file, p.f) || asked(p.o.file, p.h)) continue;
    said.add(id);
    findings.push({ key: `slip:${p.d.file}|${p.o.file}:${p.f.v}`, kind: 'quantity', status: S.disagrees, title: `"${passageOf(p.d, p.f.at).text.slice(p.f.s, p.f.e)}" in ${named(p.d)}, "${passageOf(p.o, p.h.at).text.slice(p.h.s, p.h.e)}" in ${named(p.o)}`, detail: WHY.swap, evidence: [evidence(p.d, p.f.at, p.f.s, p.f.e, { value: p.f.v }), evidence(p.o, p.h.at, p.h.s, p.h.e, { value: p.h.v })], data: { a: p.d.file, b: p.o.file } });
  }
  for (const p of sharesOf(docs)) {
    if (asked(p.d.file, p.f)) continue;
    findings.push({ key: `slip:${p.d.file}:${p.f.at}:${p.f.s}`, kind: 'arithmetic', status: S.disagrees, title: `${sayPct(p.p.value)} of ${sayMoney(p.base.value, p.base.currency ?? p.d.currency)} is ${sayMoney(p.v, p.d.currency)}, and ${named(p.d)} says ${sayMoney(p.f.value, p.f.currency ?? p.d.currency)}`, detail: WHY.swap, evidence: [evidence(p.d, p.f.at, p.f.s, p.f.e, { value: p.f.value }), evidence(p.d, p.p.at, p.p.s, p.base.e)], data: { a: p.d.file, b: p.d.file, was: p.f.value, want: p.v } });
  }
  for (const p of columns(docs)) {
    if (asked(p.d.file, { at: p.g.id, s: 0, e: p.g.text.length })) continue;
    findings.push({ key: `slip:${p.d.file}:${p.g.id}`, kind: 'arithmetic', status: S.disagrees, title: `One amount in ${named(p.d)} is ${sayMoney(p.v, p.d.currency)}, ${p.times} others are ${sayMoney(p.w, p.d.currency)}`, detail: WHY.swap, evidence: [evidence(p.d, p.g.id, 0, null, { value: p.v }), evidence(p.d, p.good.id, 0, null, { value: p.w })], data: { a: p.d.file, b: p.d.file, was: p.v, want: p.w } });
  }
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'No two numbers look like a typing mistake.', findings, none: !findings.length };
}
export const hasCloseNumbers = (docs) => docs.length > 0 && (closePairs(docs).length > 0 || amounts(docs).length > 0 || counts(docs).length > 0 || sharesOf(docs).length > 0 || columns(docs).length > 0);
