// A price in a sentence against the rows of a bill: "AED 1,600 per interpreter per day" and a row "Interpreters | 6 | 1,600".
// The words of the sentence say which row it is about.

import { daysCharged } from './trips.js';
import { compareReturns, compareTakenOff } from './returns.js';
import { STATUS as S, itemsOf, titleOf, same } from './checks.js';
import { evidence, PER, totalsOf } from './facts.js';
import { asksPayment } from './doctype.js';
import { round2 } from './values.js';
import { sayDate, MONTH_LISTS, monthPattern } from './dates.js';
import { passageOf } from './read.js';
import { low, fold } from './normal.js';
import { moreFor, agreed } from './changes.js';
import { list, plural, sayMoney, sayNumber, sayPct, short } from './say.js';

const SMALL = new Set('the and for with without per each every one price rate cost costs charge charges fee aed usd eur sar dhs dirham dirhams vat not from into that this are was will shall must pay pays paid agreed total amount sum net day days hour hours week weeks month months year years unit units piece pieces item items number working our your its their all any more than over under after before between service services work works supply contract order invoice offer quotation supplier buyer customer client التي الذي من الي علي في عن مع هذا هذه كل لكل سعر السعر درهم درهما دراهم ضريبه القيمه المضافه بدون دون شامل يوم ايام ساعه ساعات شهر اشهر سنه اسبوع واحد واحده الواحد الواحده وحده الوحده قطعه عقد العقد خدمه الخدمه عمل العمل مبلغ المبلغ اجر رسوم يدفع بسعر'.split(' ').map((w) => fold(w)));
const TIME = [['hour', /^(?:hours?|hourly|hrs?|ساع(?:ه|ات)|للساعه|بالساعه)$/], ['day', /^(?:days?|daily|يوم|ايام|يوميا|لليوم|اليوم)$/], ['night', /^(?:nights?|ليله|ليالي)$/], ['week', /^(?:weeks?|weekly|اسبوع|اسابيع|اسبوعيا)$/], ['month', /^(?:months?|monthly|شهر|اشهر|شهور|شهريا|الشهر)$/], ['trip', /^(?:trips?|رحله|رحلات)$/], ['visit', /^(?:visits?|زياره|زيارات)$/], ['page', /^(?:pages?|صفحه|صفحات)$/], ['km', /^(?:kms?|kilomet(?:re|er)s?|كم|كيلومتر\S*)$/]];
export const stemOf = (w) => (/^[\u0621-\u064A]/.test(w) ? w.replace(/^(?:و|ف)?(?:ال|لل|بال)(?=\p{L}{3})/u, '').replace(/(?:ات|ون|ين|ان|ه|ا)$/u, (m, i) => (i >= 3 ? '' : m)) : w.replace(/ies$/, 'y').replace(/(?<=s|x|z|ch|sh)es$/, '').replace(/(?<![siu])s$/, '').replace(/ing$/, ''));
const wordsOf = (t) => [...new Set(fold(t).split(' ').filter((w) => w.length > 2 && !/\d/.test(w) && !SMALL.has(w)).map(stemOf).filter((w) => w.length > 2))];
const timesOf = (t) => new Set(fold(t).split(' ').map((w) => TIME.find(([, re]) => re.test(w.replace(/^لل(?=\p{L}{3})/u, '')))?.[0]).filter(Boolean));

// The prices for one in the sentences of a paper, with the words that belong to each
export function spokenRates(doc) {
  const out = [];
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.inGrid || f.limit || f.bare || !(f.value > 0) || ['part', 'penalty', 'guarantee', 'prepayment', 'retention', 'discount', 'vat', 'old_total', 'limit'].includes(f.role)) continue;
    const g = passageOf(doc, f.at);
    const from = Math.max(0, ...[...g.text.slice(0, f.s).matchAll(/[.;؛\n](?=\s|$)/g)].map((m) => m.index + 1));
    const cut = g.text.slice(f.e).search(/[.;؛\n](?=\s|$)/);
    const to = cut < 0 ? g.text.length : f.e + cut;
    // "An hour costs AED 40 and a night costs AED 300": each amount has its own half of the sentence.
    const mine = doc.facts.filter((x) => x.type === 'money' && x.at === f.at && x.s >= from && x.e <= to && x !== f);
    const before = mine.filter((x) => x.e <= f.s).sort((a, b) => b.e - a.e)[0];
    const after = mine.filter((x) => x.s >= f.e).sort((a, b) => a.s - b.s)[0];
    const a = before ? before.e + Math.max(0, g.text.slice(before.e, f.s).search(/,|،|\band\b|\sو(?=\p{L})/u)) : from;
    const b = after ? f.e + ((i) => (i < 0 ? after.s - f.e : i))(g.text.slice(f.e, after.s).search(/,|،|\band\b|\sو(?=\p{L})/u)) : to;
    const lead = low(g.text.slice(a, f.s));
    const tail = low(g.text.slice(f.e, b)).replace(/^\s*\/\s*-/, '');
    const one = PER.test(tail) || f.role === 'unit_price' || /\b(?:one|each|every|an?|per) (?:[a-z-]+ ){1,5}(?:costs?|is|at|for)\s*$|(?:كل|الواحده?|واحده?)\s*(?:هو|هي|:)?\s*$/.test(lead);
    if (!one || /\b(?:late|delay|penalt|fine|damages|deposit|insur)|غرامه|تاخير|تامين/.test(`${lead} ${tail}`)) continue;
    out.push({ f, words: wordsOf(`${lead} ${tail}`), times: timesOf(tail.slice(0, 60)), back: BACK.test(lead) });
  }
  return out;
}

const rowsOf = (bill) => bill.sections.filter((s) => s.kind === 'items' && s.at.price >= 0).flatMap((s) => s.lines.filter((l) => l.price && !l.cancelled && !l.optional && l.price.value > 0).map((l) => ({ l, words: wordsOf(`${l.desc ?? ''} ${l.about ?? ''}`), times: timesOf(`${l.unit ?? ''} ${l.qty?.at ? passageOf(bill, l.qty.at).text : ''} ${l.desc ?? ''} ${s.cols[s.at.price]?.label ?? ''} ${s.at.qty >= 0 ? s.cols[s.at.qty]?.label ?? '' : ''}`) })));
// "credits AED 15 for each empty tub": money that comes back. It is the price of a row below zero.
const BACK = /\b(?:credits?|credited|refunds?|refunded|gives? back|pays? back|discount|rebate)\b|(?:^|\s)(?:و)?(?:خصم|حسم|(?:ت|ي)?(?:رد|عيد|سترد))/u;
export const hasRates = (deal, bill, changes = []) => !itemsOf(deal).some((x) => x.price) && rowsOf(bill).length > 0 && [deal, ...changes].some((d) => spokenRates(d).length > 0);

// "You chose 52 pictures" in a mail, "for not more than 60 pictures" in the order, and the row "Editing of pictures | 52"
const CAP = /(?:(?:no|not) more than|up to|at most|max(?:imum)?\.?(?: of)?|not exceed(?:ing)?|(?:لا|الا) (?:ي|ت)(?:زيد|تجاوز)(?: \p{L}+){0,2}(?: (?:عن|علي))?|بحد اقصي)\s*$/u;
const OPEN = /\b(?:if|extra|additional|another|remaining|rest|first|second|third|last year|per|each|every|about|around|almost|at least)\b|\bmore\b(?! than)|\?|؟|اذا|اضافي|اخري|الباقي|المتبقي|لكل|حوالي|نحو/;
// "From 80 bags on the price is AED 21": the number where another price begins
const FROM_N = /(?:^|\s)(?:from|starting (?:at|from|with)|(?:a )?minimum(?: of)?|ابتداء من|بدءا من|(?:بلغ|تجاوز|زاد)\S*(?: \p{L}+){0,2}|عند (?:طلب|شراء))\s*$/u;
const SMALL_WORD = /^(?:and|for|per|the|with|from|each|every|per|aed|usd|eur|sar|dirhams?|percent|times|more|less|than|درهم\p{L}*|من|في|علي|لكل|كل)$/u;
const MONTH = /^(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر)$/;
function countsFor(doc, row) {
  const out = [];
  for (const g of doc.passages) {
    if (g.part && g.part !== 'body') continue;
    const t = low(g.text);
    if (t.length !== g.text.length || (g.table && t.length < 30)) continue;
    for (const m of t.matchAll(/(?<![\d.,/-])(\d[\d,]*)\s+(\p{L}{3,})(?:[ \t]+(\p{L}{3,}))?/gu)) {
      // "9 fuel cards": the thing can be the second word
      if (!row.words.includes(stemOf(m[2])) && m[3] && !SMALL_WORD.test(m[2]) && !TIME.some(([, re]) => re.test(m[2]))) m[2] = m[3];
      if (!row.words.includes(stemOf(m[2])) || MONTH.test(m[2]) || TIME.some(([, re]) => re.test(m[2]))) continue;
      const from = Math.max(0, ...[...t.slice(0, m.index).matchAll(/[.;؛\n](?=\s|$)/g)].map((x) => x.index + 1));
      const cut = t.slice(m.index).search(/[.;؛\n](?=\s|$)|,\s+one\s+(?:for|per)\s+(?:each|every)\b/);
      const cap = CAP.test(t.slice(from, m.index));
      out.push({ value: Number(m[1].replace(/,/g, '')), cap, open: !cap && (FROM_N.test(t.slice(from, m.index)) || OPEN.test(t.slice(from, cut < 0 ? t.length : m.index + cut))), at: g.id, s: m.index, e: m.index + m[1].length, noun: m[2] });
    }
  }
  return out;
}
export function saidCounts(deal, bill, others = []) {
  const all = rowsOf(bill);
  const findings = [];
  for (const row of all) {
    const q = row.l.qty;
    if (!(q?.value > 1) || !q.at || row.times.size && !row.words.length) continue;
    const mine = evidence(bill, q.at, 0, null, { value: q.value, item: short(row.l.desc ?? '', 80) });
    const own = (d) => countsFor(d, row).filter((x) => all.filter((y) => y.words.includes(stemOf(x.noun))).length === 1);
    const cap = own(deal).filter((x) => x.cap);
    if (cap.length && new Set(cap.map((x) => x.value)).size === 1 && q.value > cap[0].value && !others.some((d) => d.type === 'amendment' && own(d).length)) {
      findings.push({ key: `cap:${deal.file}|${bill.file}:${row.l.r}`, kind: 'quantity', status: S.disagrees, title: `"${short(row.l.desc ?? '', 60)}": ${sayNumber(q.value)} in the ${titleOf(bill)}, the ${titleOf(deal)} allows not more than ${sayNumber(cap[0].value)}`, detail: 'The bill goes over the limit.', evidence: [evidence(deal, cap[0].at, cap[0].s, cap[0].e, { value: cap[0].value }), mine], data: { a: deal.file, b: bill.file, item: row.l.desc } });
      continue;
    }
    // "The Customer gets 9 fuel cards", and the bill has a fee for 11 cards
    const has = own(deal).filter((x) => !x.cap && !x.open);
    if (has.length && new Set(has.map((x) => x.value)).size === 1 && q.value > has[0].value && q.value < has[0].value * 3 && q.value % has[0].value && !own(deal).some((x) => same(x.value, q.value)) && !others.some((d) => own(d).some((x) => same(x.value, q.value)))) {
      findings.push({ key: `cap:${deal.file}|${bill.file}:${row.l.r}`, kind: 'quantity', status: S.disagrees, title: `"${short(row.l.desc ?? '', 60)}": ${sayNumber(has[0].value)} in the ${titleOf(deal)}, ${sayNumber(q.value)} in the ${titleOf(bill)}`, detail: 'The bill has more than the contract.', evidence: [evidence(deal, has[0].at, has[0].s, has[0].e, { value: has[0].value }), mine], data: { a: deal.file, b: bill.file, item: row.l.desc } });
      continue;
    }
    const L = others.filter((d) => ['letter', 'record'].includes(d.type) && !itemsOf(d).some((x) => x.qty) && !(d.issued?.iso && bill.issued?.iso && d.issued.iso > bill.issued.iso)).map((d) => ({ d, l: own(d).filter((x) => !x.open && !x.cap) })).filter((x) => x.l.length && new Set(x.l.map((y) => y.value)).size === 1).sort((a, b) => (a.d.issued?.iso ?? '').localeCompare(b.d.issued?.iso ?? ''));
    const last = L.pop();
    if (!last || same(last.l[0].value, q.value) || [deal, ...others].some((d) => own(d).some((x) => same(x.value, q.value))) || Math.max(last.l[0].value, q.value) > 3 * Math.min(last.l[0].value, q.value)) continue;
    const x = last.l[0];
    findings.push({ key: `said-count:${last.d.file}|${bill.file}:${row.l.r}`, kind: 'quantity', status: S.disagrees, title: `"${short(row.l.desc ?? '', 60)}": ${sayNumber(q.value)} in the ${titleOf(bill)}, ${sayNumber(x.value)} in ${last.d.type === 'letter' ? `"${last.d.file}"` : `the ${titleOf(last.d)}`}`, detail: 'No other paper gives the number of the bill.', evidence: [evidence(last.d, x.at, x.s, x.e, { value: x.value }), mine], data: { a: last.d.file, b: bill.file, item: row.l.desc } });
  }
  return findings;
}

// others: letters and amendments of the folder, where a new price can stand. done: prices of the bill that another check has seen.
export function compareRowRates(deal, bill, others = [], done = []) {
  // A new row or a new price stands in the amendment.
  const R = [...others.filter((d) => d.type === 'amendment').flatMap((d) => spokenRates(d).map((r) => ({ ...r, d }))), ...spokenRates(deal).map((r) => ({ ...r, d: deal }))].filter((r) => !r.back);
  const good = [];
  const findings = [];
  const c0 = (f, l) => l.price.currency ?? f.currency ?? bill.currency ?? deal.currency;
  let met = 0;
  const all = rowsOf(bill);
  // "Fee: AED 2,800 per day", and only one row of the bill counts days
  const alone = (r, row) => !r.words.length || r.times.size === 0 ? !r.words.length && r.times.size > 0 && [...r.times].every((t) => row.times.has(t) && all.filter((x) => x.times.has(t)).length === 1 && new Set(R.filter((x) => x.times.has(t) && !x.words.length).map((x) => x.f.value)).size === 1) : false;
  for (const row of all) {
    const { l } = row;
    if (done.some((v) => same(v, l.price.value))) continue;
    const score = (r) => r.words.filter((w) => row.words.includes(w)).length + (r.times.size && [...r.times].some((t) => row.times.has(t)) ? 0.5 : 0) + (alone(r, row) ? 1 : 0);
    const S1 = R.map((r) => ({ r, n: score(r) })).filter((x) => x.n >= 1).sort((a, b) => b.n - a.n);
    if (!S1.length) continue;
    const top = S1.filter((x) => x.n === S1[0].n);
    const vals = new Set(top.map((x) => x.r.f.value));
    const hit = S1.find((x) => same(x.r.f.value, l.price.value) || (l.amount && same(x.r.f.value, l.amount.value)));
    const E = (f, d = deal) => evidence(d, f.at, f.s, f.e, { value: f.value });
    const mine = evidence(bill, l.price.at, 0, null, { value: l.price.value, item: short(l.desc ?? '', 80) });
    if (hit) { met++; good.push(E(hit.r.f, hit.r.d), mine); continue; }
    if (vals.size > 1 && new Set(top.filter((x) => x.r.d === top[0].r.d).map((x) => x.r.f.value)).size > 1) continue;
    const { f, d: src } = top[0].r;
    if (moreFor(src, f.value, l.price.value, l.desc ?? '')) { met++; good.push(E(f, src), mine); continue; }
    if (f.currency && l.price.currency && f.currency !== l.price.currency) continue;
    // "Interpreter, 2 days | 3 | 3,200": the price of one row can hold two or three units.
    const k = l.price.value / f.value;
    if (Number.isInteger(k) && k > 1 && new RegExp(`(?<!\\d)${k}(?!\\d)`).test(fold(`${l.desc ?? ''} ${l.about ?? ''}`))) { met++; good.push(E(f, src), mine); continue; }
    // "New button panel in the second lift: AED 940" in an approval speaks of this row better than the price of the contract.
    const own = others.filter((d) => !['quote', 'invoice', 'contract'].includes(d.type) && agreed(d)).flatMap((d) => d.facts.filter((x) => x.type === 'money' && !x.inGrid && !x.limit && same(x.value, l.price.value)).map((x) => ({ d, x, n: wordsOf(passageOf(d, x.at).text).filter((w) => row.words.includes(w)).length }))).sort((a, b) => b.n - a.n)[0];
    if (own && own.n > 1 && own.n > S1[0].n) { met++; good.push(E(own.x, own.d), mine); continue; }
    // The contract has this amount for something else.
    if (deal.facts.some((x) => x.type === 'money' && same(x.value, l.price.value))) continue;
    met++;
    const by = others.flatMap((d) => d.facts.filter((x) => x.type === 'money' && same(x.value, l.price.value) && ['new_total', 'unit_price', 'total', null].includes(x.role)).map((x) => ({ d, x }))).find(({ d, x }) => wordsOf(passageOf(d, x.at).text).some((w) => row.words.includes(w)));
    const base = { key: `price:${deal.file}|${bill.file}:row:${l.r}:${fold(l.desc ?? '').slice(0, 40)}`, kind: 'price', data: { a: deal.file, b: bill.file, item: l.desc, pa: f.value, pb: l.price.value, effect: l.qty ? Math.round(l.qty.value * (l.price.value - f.value) * 100) / 100 : null } };
    const title = `"${short(l.desc ?? '', 60)}": the price for one is ${sayMoney(f.value, c0(f, l))} in the ${titleOf(src)} and ${sayMoney(l.price.value, c0(f, l))} in the ${titleOf(bill)}`;
    if (by && by.d.type === 'amendment') findings.push({ ...base, status: S.explained, title, detail: `Explained by "${by.d.file}".`, explainedBy: [by.d.file], evidence: [E(f, src), E(by.x, by.d), mine] });
    else findings.push({ ...base, status: S.disagrees, title, detail: by ? `"${by.d.file}" has the price of the ${titleOf(bill)}, too.` : 'The two prices must be the same.', calc: `${sayNumber(l.price.value, 2)} - ${sayNumber(f.value, 2)} = ${sayNumber(Math.round((l.price.value - f.value) * 100) / 100, 2)}`, evidence: [E(f, src), ...(by ? [E(by.x, by.d)] : []), mine] });
  }
  if (good.length) findings.push({ key: `price:${deal.file}|${bill.file}:rows-ok`, kind: 'price', status: S.agrees, title: `${plural(good.length / 2, 'unit price')} ${good.length === 2 ? 'is' : 'are'} the same in the ${titleOf(deal)} and the ${titleOf(bill)}`, detail: '', evidence: good.slice(0, 6), data: { a: deal.file, b: bill.file } });
  findings.push(...saidCounts(deal, bill, others));
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? `${list(bad.map((f) => f.title))}.` : met ? `${plural(met, 'price')} for one compared. They agree.` : 'No row of the bill has the words of a price in the text.', findings, none: !findings.length };
}

// Did any money of the bill meet another paper of the deal? "Ready to pay" must not be said over prices that nobody looked at.
// -> { bill, rows: [text of a row that met nothing], none: true when no money at all met another paper }
export function unpriced(bill, docs, findings) {
  const file = new Map(docs.map((d) => [d.file, d]));
  const outside = (n) => { const d = file.get(n); return d && d !== bill && !['invoice', 'credit_note'].includes(d.type) && !asksPayment(d); };
  const met = findings.filter((f) => !f.gone && [S.agrees, S.disagrees, S.explained, S.look].includes(f.status) && !['party', 'reference', 'blank', 'date'].includes(f.kind) && (f.evidence ?? []).some((e) => outside(e.file)))
    .flatMap((f) => f.evidence.filter((e) => e.file === bill.file));
  // The same amount in another paper of the deal is an answer, too.
  const known = new Set(docs.filter((d) => outside(d.file)).flatMap((d) => [...d.facts.filter((f) => f.type === 'money').map((f) => f.value), ...itemsOf(d).flatMap((x) => [x.price?.value, x.amount?.value, ...(x.line?.prices ?? []).map((p) => p.value)]), ...d.sections.flatMap((s) => s.sums.map((x) => x.amount?.value ?? x.value))].filter((v) => typeof v === 'number').map((v) => Math.round(v * 100))));
  const hit = (m) => m && (known.has(Math.round(m.value * 100)) || met.some((e) => e.at === m.at && (e.value === undefined || e.value === null || typeof e.value !== 'number' || same(e.value, m.value))));
  const L = itemsOf(bill).filter((x) => !x.cancelled && !x.optional && (x.price ?? x.amount)?.value > 0);
  const total = totalsOf(bill).some(hit);
  const paid = new Set(L.filter((x) => hit(x.price) || hit(x.amount)).map((x) => x.price?.value).filter((v) => v));
  const rows = L.filter((x) => !hit(x.price) && !hit(x.amount) && !paid.has(x.price?.value));
  const text = bill.facts.filter((f) => f.type === 'money' && !f.inGrid).some(hit);
  return { bill, total, rows, none: !total && !text && rows.length === L.length };
}
const MONTH_NAMES = MONTH_LISTS;
const MONTH_YEAR = new RegExp(`(?<!\\p{L})(${MONTH_NAMES.flat().map(monthPattern).join('|')})\\s+(20\\d\\d)(?!\\d)`, 'gu');
const monthNo = (w) => MONTH_NAMES.findIndex((l) => l.includes(w.replace(/\s+/g, ' '))) + 1;
const sayMonth = (m) => sayDate(`${m}-01`).replace(/^1 /, '');
export function comparePriced(bills, docs, findings) {
  const out = [];
  for (const bill of bills) {
    const all = unpriced(bill, docs, findings).total && findings.some((f) => !f.gone && f.kind === 'total' && [S.agrees, S.explained].includes(f.status) && (f.evidence ?? []).some((e) => e.file === bill.file));
    out.push(...compareReturns(bill, docs), ...compareTakenOff(bill, docs), ...daysCharged(bill, docs), ...hoursAllowed(bill, docs), ...listedSlips(bill, docs));
    // The whole sum is the agreed one: then the charges in it are agreed, too.
    out.push(...compareExtras(bill, docs).filter((f) => !all || f.status !== S.look));
    out.push(...namedRows(bill, docs, unpriced(bill, docs, findings).rows));
    const u = unpriced(bill, docs, [...findings, ...out]);
    if (u.total) continue;
    // No paper of the deal has an amount, or the bill is for a part of the price and the contract does not say how much: a person must know it, and there is nothing to decide.
    const empty = !docs.some((d) => d !== bill && ['contract', 'purchase_order', 'order', 'quote', 'price_schedule', 'amendment'].includes(d.type) && (d.facts.some((f) => f.type === 'money' && f.value > 0) || itemsOf(d).some((x) => x.price || x.amount)));
    const part = findings.some((f) => !f.gone && f.kind === 'total' && f.status === S.unchecked && [f.data?.a, f.data?.b].includes(bill.file));
    if (u.none && (empty || part)) { const n = Math.max(1, u.rows.length); out.push({ key: `unpriced:${bill.file}`, kind: 'term', status: S.unchecked, title: `${plural(n, 'price')} in the ${titleOf(bill)} ${n === 1 ? 'was' : 'were'} not compared`, detail: empty ? 'No contract, order or offer in the folder gives an amount.' : 'The contract gives no amount for this bill.', evidence: [], data: { doc: bill.file, prices: n } }); continue; }
    if (u.none) out.push({ key: `unpriced:${bill.file}`, kind: 'term', status: S.look, title: `No price in the ${titleOf(bill)} was compared with the contract`, detail: 'The agent found no price in the other papers that belongs to a row of this invoice. Compare the prices yourself.', evidence: [...u.rows.slice(0, 2).map((x) => evidence(bill, (x.price ?? x.amount).at, 0, null, { value: (x.price ?? x.amount).value })), ...totalsOf(bill).slice(0, 1).map((t) => evidence(bill, t.at, t.s ?? 0, t.e ?? null, { value: t.value }))].slice(0, 2), data: { doc: bill.file } });
    else if (u.rows.length) out.push({ key: `unpriced:${bill.file}`, kind: 'term', status: S.unchecked, title: `${plural(u.rows.length, 'price')} in the ${titleOf(bill)} ${u.rows.length === 1 ? 'was' : 'were'} not compared`, detail: `The agent found no price for ${list(u.rows.slice(0, 5).map((x) => `"${short(x.desc ?? '', 40)}"`))}${u.rows.length > 5 ? ` and ${u.rows.length - 5} more` : ''} in the other papers. Compare ${u.rows.length === 1 ? 'it' : 'them'} yourself.`, evidence: [evidence(bill, (u.rows[0].price ?? u.rows[0].amount).at, 0, null, { value: (u.rows[0].price ?? u.rows[0].amount).value })], data: { doc: bill.file, prices: u.rows.length } });
  }
  return { result: out.length ? `${list(out.map((f) => f.title))}.` : 'The prices of the bill met the prices of the deal.', findings: out };
}

// "Slips: 4411, 4437, 4460" in the bill, and a list of the slips with their numbers and quantities
const SLIP = /slips?|delivery notes?|tickets?|waybills?|vouchers?|job (?:cards?|sheets?)|trips?|dockets?|receipts?|سند(?:ات)?|وصل|وصولات|ايصال(?:ات)?|تذكره|تذاكر|بوالص|بوليصه|رحلات?|رحله/;
function listedSlips(bill, docs) {
  const out = [];
  const lists = docs.filter((d) => d !== bill && !['contract', 'invoice', 'policy', 'quote'].includes(d.type));
  const cellsOf = (d, t, c) => t.rows.slice(1).map((r) => (r[c] ? passageOf(d, r[c]) : null));
  // "slips 6001 to 6004": every number between the two
  const range = (t) => { const m = new RegExp(`(?<!\\p{L})(?:ال)?(?:${SLIP.source})\\s*(?:nos?\\.?|numbers?|ارقام|رقم|من)?\\s*:?\\s*(\\d{2,})\\s*(?:to|-|–|الي|حتي)\\s*(\\d{2,})(?!\\d)`, 'u').exec(t); const [p, q] = m ? [Number(m[1]), Number(m[2])] : []; return m && q > p && q - p < 60 && m[1].length === m[2].length ? { index: m.index, 0: m[0], codes: Array.from({ length: q - p + 1 }, (_, i) => String(p + i)) } : null; };
  for (const g of bill.passages) {
    const m = range(low(g.text)) ?? new RegExp(`(?<!\\p{L})(?:ال)?(?:${SLIP.source})\\s*(?:nos?\\.?|numbers?|ارقام|رقم)?\\s*:?\\s*((?:[a-z]{0,4}[-/]?\\d{2,}(?:\\s*(?:,|،|;|and|&|و)\\s*)?){2,})`, 'u').exec(low(g.text));
    if (!m) continue;
    const codes = m.codes ?? m[1].match(/[a-z]{0,4}[-/]?\d{2,}/g);
    for (const d of lists) for (const t of d.tables ?? []) {
      const heads = (t.rows[0] ?? []).map((id) => (id ? low(passageOf(d, id).text) : ''));
      const c = heads.findIndex((h) => SLIP.test(h));
      if (c < 0) continue;
      const have = cellsOf(d, t, c).map((x) => low(x?.text ?? '').trim()).filter(Boolean);
      const miss = codes.filter((x) => !have.includes(x));
      // "June 2027, slips 6001 to 6004", and one of the slips is of May
      const day = heads.findIndex((h) => /\bdate\b|\bday\b|تاريخ/.test(h));
      const month = [...new Set(bill.passages.filter((y) => !y.table && y.text.length < 120).flatMap((y) => [...low(y.text).matchAll(MONTH_YEAR)].filter((z) => !/\d\s*$/.test(low(y.text).slice(0, z.index))).map((z) => `${z[2]}-${String(monthNo(z[1])).padStart(2, '0')}`)))];
      if (day >= 0 && month.length === 1) for (const r of t.rows.slice(1)) {
        const f = r[c] && r[day] && codes.includes(low(passageOf(d, r[c]).text).trim()) ? d.facts.find((y) => y.type === 'date' && y.at === r[day] && y.iso && !y.partial && !y.ambiguous) : null;
        if (f && f.iso.slice(0, 7) !== month[0]) out.push({ key: `slip-day:${bill.file}|${d.file}:${r[c]}`, kind: 'date', status: S.disagrees, title: `The ${titleOf(bill)} is for ${sayMonth(month[0])}, and number ${passageOf(d, r[c]).text.trim()} in "${d.file}" is of ${sayDate(f.iso)}`, detail: 'It belongs to another month.', evidence: [evidence(bill, g.id, m.index, m.index + m[0].length), evidence(d, r[day], 0, null, { value: f.iso })], data: { a: d.file, b: bill.file } });
      }
      const E = [evidence(bill, g.id, m.index, m.index + m[0].length), ...(t.rows[0][c] ? [evidence(d, t.rows[0][c])] : [])];
      if (!miss.length) { out.push({ key: `slips:${bill.file}|${d.file}`, kind: 'reference', status: S.agrees, title: `${plural(codes.length, 'number')} in the ${titleOf(bill)} ${codes.length === 1 ? 'stands' : 'stand'} in "${d.file}"`, detail: '', evidence: E, data: { a: d.file, b: bill.file } }); continue; }
      if (miss.length * 2 > codes.length) continue;
      out.push({ key: `slips:${bill.file}|${d.file}`, kind: 'reference', status: S.disagrees, title: `The ${titleOf(bill)} names ${list(miss)}, and "${d.file}" does not have ${miss.length === 1 ? 'this number' : 'these numbers'}`, detail: `The list has ${short(have.join(', '), 80)}.`, evidence: E, data: { a: d.file, b: bill.file } });
    }
  }
  // "Water 19 l | Bottles | 104" and a list of the deliveries with a column "Full bottles"
  const rows = itemsOf(bill).filter((x) => !x.cancelled && x.qty?.value > 1);
  const used = new Set();
  for (const x of rows) {
    const cell = passageOf(bill, x.qty.at);
    const head = bill.passages.find((y) => y.table === cell?.table && y.c === cell.c && y.r < cell.r)?.text ?? '';
    const words = wordsOf(rows.length === 1 ? `${head} ${x.desc ?? ''}` : (x.desc ?? '').split(/[,،;(]/)[0]).filter((w) => !/^(?:quantity|qty|number|amount|total|unit|price|item|كميه|عدد|سعر|وحده)$/.test(w));
    for (const d of lists) for (const t of d.tables ?? []) {
      if (t.rows.length < 3) continue;
      const heads = (t.rows[0] ?? []).map((id) => (id ? low(passageOf(d, id).text) : ''));
      if (!heads.some((h) => /\bdate\b|\bday\b|تاريخ|يوم/.test(h))) continue;
      const cols = heads.map((h, c) => ({ h, c })).filter(({ h }) => wordsOf(h).some((w) => words.includes(w)) && !/empty|back|return|reject|broken|damag|order|price|amount|فارغ|مرتجع|معاد|تالف|مرفوض|مطلوب|سعر|مبلغ/.test(h)).map(({ h, c }) => {
        const cells = t.rows.slice(1).filter((r) => !r.some((id) => id && /\btotals?\b|\btogether\b|\bclosing\b|\bend of\b|مجموع|اجمالي|الختامي|نهايه الشهر/.test(low(passageOf(d, id).text)))).map((r) => (r[c] ? passageOf(d, r[c]) : null)).filter((y) => y?.text.trim());
        const nums = cells.map((y) => Number(low(y.text).replace(/,/g, '').trim()));
        // The last number is the sum of the others: a total without the word "total"
        if (nums.length > 2 && same(nums.slice(0, -1).reduce((p, v) => p + v, 0), nums[nums.length - 1])) { nums.pop(); cells.pop(); }
        return { h, c, cells, nums, sum: nums.reduce((p, v) => p + v, 0) };
      }).filter((y) => y.nums.length > 1 && y.nums.every((v) => Number.isInteger(v)));
      if (cols.length !== 1 || (rows.length > 1 && (used.has(`${t.id}:${cols[0].c}`) || rows.filter((y) => wordsOf((y.desc ?? '').split(/[,،;(]/)[0]).some((w) => wordsOf(cols[0].h).includes(w))).length !== 1))) continue;
      const k = cols[0];
      used.add(`${t.id}:${k.c}`);
      const E = [evidence(bill, x.qty.at, 0, null, { value: x.qty.value }), ...k.cells.slice(0, 3).map((y) => evidence(d, y.id))];
      const ok = same(k.sum, x.qty.value);
      if (!ok && (x.qty.value > k.sum * 2 || k.sum > x.qty.value * 2)) continue;
      const calc = `${k.nums.slice(0, 8).map((v) => sayNumber(v)).join(' + ')}${k.nums.length > 8 ? ' + ...' : ''} = ${sayNumber(k.sum)}`;
      out.push({ key: `slip-sum:${bill.file}|${d.file}${rows.length > 1 ? `:${k.c}` : ''}`, kind: 'quantity', status: ok ? S.agrees : S.disagrees, title: ok ? `The ${titleOf(bill)} has the sum of "${passageOf(d, t.rows[0][k.c]).text.trim()}" in "${d.file}": ${sayNumber(k.sum)}` : `The ${titleOf(bill)} has ${sayNumber(x.qty.value)}, the column "${passageOf(d, t.rows[0][k.c]).text.trim()}" in "${d.file}" gives ${sayNumber(k.sum)}`, detail: '', calc, evidence: E, data: { a: d.file, b: bill.file, item: x.desc } });
    }
  }
  return out;
}

// "yes, please do the extra editing, 4 hours at most": the bill cannot have more hours than the letter allows.
function hoursAllowed(bill, docs) {
  const out = [];
  const papers = docs.filter((d) => ['letter', 'record', 'order', 'purchase_request', 'unknown'].includes(d.type));
  for (const x of itemsOf(bill).filter((y) => !y.cancelled)) {
    const words = wordsOf((x.desc ?? '').split(/[,،;(]/)[0]);
    if (x.qty?.value > 1 && /hour|\bhrs?\b|ساع/.test(low(`${x.desc ?? ''} ${x.unit ?? ''}`))) for (const d of papers) for (const f of d.facts) {
      if (f.type !== 'duration' || f.unit !== 'hour' || out.some((o) => o.key === `hours:${bill.file}:${x.qty.at}`)) continue;
      const t = passageOf(d, f.at).text;
      const have = wordsOf(t.slice(Math.max(0, f.s - 90), f.e + 40));
      const w = words.filter((y) => !/^(?:hours?|hrs?|ساع\S*)$/.test(y));
      const most = f.limit === 'max' || /^\s*(?:at (?:the )?most|maximum|max\b|or less|and not more|كحد اقصي|علي الاكثر)/.test(low(t.slice(f.e, f.e + 30)));
      if (!most || !w.length || !w.every((y) => have.includes(y)) || x.qty.value <= f.value) continue;
      out.push({ key: `hours:${bill.file}:${x.qty.at}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(bill)} has ${sayNumber(x.qty.value)} hours for "${short(x.desc, 50)}", and "${d.file}" allows not more than ${sayNumber(f.value)}`, detail: '', evidence: [evidence(bill, x.qty.at, 0, null, { value: x.qty.value }), evidence(d, f.at, f.s, f.e, { value: f.value })], data: { a: d.file, b: bill.file, item: x.desc } });
    }
  }
  return out;
}

// "New pump seal, approval of 12 January | 420.00" in the bill, "We approve the new pump seal for AED 240" in a letter:
// a row that no price of the contract has met, and a sentence of another paper that names the same thing with an amount.
function namedRows(bill, docs, rows) {
  const out = [];
  const papers = docs.filter((d) => d !== bill && !['invoice', 'credit_note', 'policy', 'delivery_note'].includes(d.type) && !asksPayment(d));
  for (const x of rows) {
    const words = wordsOf((x.desc ?? '').split(/[,،;(]/)[0]);
    if (words.length < 2) continue;
    const hits = [];
    for (const d of papers) for (const g of d.passages) {
      if (g.table && g.text.length < 60) continue;
      for (const m of g.text.matchAll(/[^.;؛\n]+(?:[.;](?!\s|$)[^.;؛\n]*)*/g)) {
        const have = wordsOf(m[0]);
        const n = words.filter((w) => have.includes(w)).length;
        if (n < 2 || n < words.length * 0.75) continue;
        const f = d.facts.filter((y) => y.type === 'money' && y.at === g.id && y.s >= m.index && y.e <= m.index + m[0].length && !y.limit && y.role !== 'vat');
        if (f.length === 1) hits.push({ d, f: f[0] });
      }
    }
    const vals = [x.price?.value, x.amount?.value].filter((v) => v);
    // "Parts cost the purchase price plus 10%", and the report gives the purchase price
    const plus = docs.filter((d) => ['contract', 'order', 'purchase_order', 'quote'].includes(d.type)).flatMap((d) => d.facts.filter((y) => y.type === 'percent' && y.role !== 'vat' && /\bplus|\badd|mark-?up|\bon top|surcharge|اضافه|زياده|زايد/.test(low(passageOf(d, y.at).text.slice(Math.max(0, y.s - 50), y.e + 30)))).map((y) => 1 + y.value / 100));
    if (hits.length && vals.some((v) => plus.some((k) => same(v, round2(hits[0].f.value * k))))) {
      const c = x.price ?? x.amount;
      out.push({ key: `price:named:${bill.file}:${c.at}`, kind: 'price', status: S.agrees, title: `"${short(x.desc ?? '', 60)}" is the price in "${hits[0].d.file}" with the percent of the ${titleOf(docs.find((d) => ['contract', 'order', 'purchase_order', 'quote'].includes(d.type)))}`, detail: '', evidence: [evidence(bill, c.at, 0, null, { value: c.value }), evidence(hits[0].d, hits[0].f.at, hits[0].f.s, hits[0].f.e, { value: hits[0].f.value })], data: { a: hits[0].d.file, b: bill.file, item: x.desc } });
      continue;
    }
    if (!hits.length || new Set(hits.map((h) => h.f.value)).size !== 1 || vals.some((v) => same(v, hits[0].f.value)) || Math.max(...vals) > 5 * hits[0].f.value || hits[0].f.value > 5 * Math.max(...vals)) continue;
    const c = x.price ?? x.amount;
    out.push({ key: `price:named:${bill.file}:${c.at}`, kind: 'price', status: S.disagrees, title: `"${short(x.desc ?? '', 60)}" is ${sayMoney(c.value, c.currency ?? bill.currency)} in the ${titleOf(bill)} and ${sayMoney(hits[0].f.value, hits[0].f.currency ?? bill.currency)} in "${hits[0].d.file}"`, detail: 'The bill must have the price that was agreed.', evidence: [evidence(bill, c.at, 0, null, { value: c.value }), evidence(hits[0].d, hits[0].f.at, hits[0].f.s, hits[0].f.e, { value: hits[0].f.value })], data: { a: hits[0].d.file, b: bill.file, item: x.desc } });
  }
  return out;
}

// "Fuel surcharge 6%", "Delivery 200": a charge under the rows of the bill. The contract or a later letter must know it.
const FREE = /\bfree\b|no (?:extra |additional )?(?:charge|cost|fee)|\bincluded?\b|\bincludes\b|without (?:extra |additional )?(?:charge|cost)|at (?:the |his |its )?(?:supplier|seller|contractor|own)\S* (?:own )?(?:cost|expense)|مجان|بلا مقابل|دون مقابل|مشمول|(?:ي|ت)شمل|علي نفقه|علي حساب/;
export function compareExtras(bill, docs) {
  const out = [];
  const deals = docs.filter((d) => d !== bill && !['invoice', 'credit_note', 'policy', 'delivery_note'].includes(d.type) && !asksPayment(d));
  if (!deals.some((d) => ['contract', 'purchase_order', 'order', 'quote', 'price_schedule'].includes(d.type))) return out;
  const when = (d) => d.issued?.iso ?? '';
  for (const x of bill.sections.filter((s) => s.kind === 'items').flatMap((s) => s.sums.filter((y) => y.kind === 'extra' && y.value > 0.5 && !y.cancelled && !/round|تقريب/.test(low(y.label))))) {
    const words = wordsOf(x.label.split(' / ')[0].replace(/\([^)]*\)/g, ' ').replace(/\b(?:at cost|(?:no|without|excl\w*|plus|with|incl\w*) (?:vat|tax))\b|(?:بال|ب)تكلفه|(?:بدون|دون) (?:ال)?ضريبه/gi, ' '));
    if (!words.length) continue;
    // "Freight Jebel Ali to Riyadh" is the freight of the order.
    const main = words.filter((w) => /^(?:freight|deliver|transport|shipp|install|insur|pack|handl|customs|شحن|نقل|توصيل|تركيب|تامين|تغليف|جمرك)/.test(w));
    const name = short(x.label.split(' / ')[0].trim(), 50);
    const mine = evidence(bill, x.at, 0, null, { value: x.value });
    const base = { kind: 'price', data: { a: null, b: bill.file, item: x.label } };
    const said = [];
    for (const d of deals) for (const g of d.passages) {
      if (g.part === 'footer') continue;
      const spans = g.table ? [[0, g.text.length]] : [...g.text.matchAll(/[^.;؛\n]+(?:[.;](?!\s|$)[^.;؛\n]*)*/g)].map((m) => [m.index, m.index + m[0].length]);
      for (const [a, b] of spans) {
        const have = wordsOf(g.text.slice(a, b));
        if (!words.every((w) => have.includes(w)) && !main.some((w) => have.includes(w))) continue;
        const row = g.table ? d.passages.filter((y) => y.table === g.table && y.r === g.r).map((y) => y.id) : [g.id];
        const f = d.facts.filter((y) => row.includes(y.at) && (y.at !== g.id || (y.s >= a && y.e <= b)));
        said.push({ d, g, a, b, pct: f.filter((y) => y.type === 'percent'), money: f.filter((y) => y.type === 'money'), free: FREE.test(low(g.text.slice(a, b))) });
      }
    }
    // "Boat hire is charged at cost, not above 600 for a trip": the bill may ask less.
    const MOST = /(?:not (?:above|over|more than|higher than|to exceed)|(?:up to|at most|maximum(?: of)?|max\.?|no more than|not exceed\w*)|(?:لا (?:ي|ت)(?:زيد|تجاوز)\S*(?: (?:عن|علي))?|بحد اقصي|حتي|كحد اقصي))\s*(?:[a-z]{3}\s*)?$/;
    const top = (s) => s.money.find((m) => m.limit === 'max' || MOST.test(low(s.g.text.slice(s.a, m.s))));
    const E = (s, f) => (f ? evidence(s.d, f.at, f.s, f.e, { value: f.value }) : evidence(s.d, s.g.id, s.a, s.b));
    const rate = x.rate ? Number(x.rate) : null;
    const fits = (s) => (rate !== null ? s.pct.find((p) => same(p.value, rate)) : null) ?? s.money.find((m) => same(m.value, x.value));
    const yes = said.filter(fits).sort((p, q) => when(q.d).localeCompare(when(p.d)))[0];
    const capped = yes ? null : said.filter((s) => rate === null && top(s)).sort((p, q) => when(q.d).localeCompare(when(p.d)))[0];
    const deal = said.filter((s) => ['contract', 'purchase_order', 'order', 'quote', 'price_schedule'].includes(s.d.type));
    const other = deal.find((s) => !fits(s) && (rate !== null ? s.pct.length : s.money.length));
    const key = `price:extra:${bill.file}:${x.at}`;
    if (capped) {
      const f = top(capped);
      const ok = x.value <= f.value + 0.005;
      out.push({ ...base, key, status: ok ? S.agrees : S.disagrees, title: `"${name}" is ${sayMoney(x.value, x.currency ?? bill.currency)} in the ${titleOf(bill)}. The ${titleOf(capped.d)} allows not more than ${sayMoney(f.value, f.currency ?? x.currency ?? bill.currency)}`, detail: '', evidence: [E(capped, f), mine] });
    } else if (yes) {
      const changed = other && other.d !== yes.d && !deal.some(fits);
      out.push({ ...base, key, status: changed ? S.explained : S.agrees, title: changed ? `"${name}" is ${rate !== null ? sayPct(other.pct[0].value) : sayMoney(other.money[0].value, bill.currency)} in the ${titleOf(other.d)}, and "${yes.d.file}" changes it to ${rate !== null ? sayPct(rate) : sayMoney(x.value, bill.currency)}` : `"${name}" is the same in the ${titleOf(yes.d)} and the ${titleOf(bill)}`, detail: changed ? `Explained by "${yes.d.file}".` : '', ...(changed ? { explainedBy: [yes.d.file] } : {}), evidence: [...(changed ? [E(other, rate !== null ? other.pct[0] : other.money[0])] : []), E(yes, fits(yes)), mine] });
    } else if (other) {
      const f = rate !== null ? other.pct[0] : other.money[0];
      out.push({ ...base, key, status: S.disagrees, title: `"${name}" is ${rate !== null ? sayPct(f.value) : sayMoney(f.value, bill.currency)} in the ${titleOf(other.d)} and ${rate !== null ? sayPct(rate) : sayMoney(x.value, bill.currency)} in the ${titleOf(bill)}`, detail: 'The charge on the bill must be the one that was agreed.', evidence: [E(other, f), mine] });
    } else if (deal.some((s) => s.free)) {
      const s = deal.find((y) => y.free);
      out.push({ ...base, key, status: S.look, title: `The ${titleOf(bill)} asks ${sayMoney(x.value, x.currency ?? bill.currency)} for "${name}"`, detail: `Read what the ${titleOf(s.d)} says about it.`, evidence: [E(s), mine] });
    } else if (said.length) out.push({ ...base, key, kind: 'term', status: S.unchecked, title: `"${name}" in the ${titleOf(bill)} was not compared`, detail: `"${said[0].d.file}" speaks of it and gives no amount for it. Check the ${sayMoney(x.value, x.currency ?? bill.currency)} yourself.`, evidence: [E(said[0]), mine], data: { doc: bill.file, prices: 1 } });
    else out.push({ ...base, key, status: S.look, title: `"${name}" is in the ${titleOf(bill)} and was not found in the ${titleOf(deals.find((d) => ['contract', 'purchase_order', 'order', 'quote', 'price_schedule'].includes(d.type)))}`, detail: `The bill asks ${sayMoney(x.value, x.currency ?? bill.currency)} for it.`, evidence: [mine] });
  }
  return out;
}
