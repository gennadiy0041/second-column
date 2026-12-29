// A paper that lists the offers with their prices (a comparison table, a request, minutes) against the offers themselves.

import { evidence, totalsOf, vatRate } from './facts.js';
import { passageOf } from './read.js';
import { fold, low } from './normal.js';
import { findValues } from './values.js';
import { cellNumber, currencyIn } from './tables.js';
import { STATUS as S, codeKey, titleOf } from './checks.js';
import { compareOrgs } from './names.js';
import { plural, sayMoney, sayPct } from './say.js';
import { agreed } from './changes.js';

const FIRM = /(?:\p{Lu}[\p{L}&'’.-]*\s+){1,5}(?:LLC|L\.L\.C\.?|FZE|FZCO|FZC|Ltd\.?|Limited|Inc\.?|Est\.?|GmbH|Company|Co\.?)(?![\p{L}])|(?:شركة|مؤسسة)(?:\s+\p{L}+){1,4}/gu;
const LEGAL = /^(?:llc|l|c|fze|fzco|fzc|ltd|limited|inc|est|gmbh|company|co|the|شركه|موسسه|ذ|م|للتجاره|التجاريه)$/;
const PRICE = /price|amount|total|\bcost\b|\bsum\b|\bvalue\b|offer(?:ed)?$|\bbid\b|aed|usd|سعر|اسعار|مبلغ|قيمه|اجمالي|تكلفه|درهم/;
const OTHER = /\bno\b|number|ref|score|points?\b|rank|place|days|weeks|months|delivery|warranty|valid|رقم|نقاط|ترتيب|ايام|مده|ضمان|تسليم/;
const near = (a, b) => Math.abs(a - b) <= 0.02;
const OFF = /discount|rebate|reduc|\blower|خصم|تخفيض|حسم/;
const NOT_OFF = /\b(?:cannot|can't|unable|refus\w*|reject\w*|declin\w*)\b[^.]{0,40}(?:discount|reduc)|رفض\S* [^.]{0,30}(?:خصم|تخفيض)|\b(?:no|without|asked for|instead of)\b[^.]{0,30}(?:discount|reduc)|(?:دون|بدون|بلا) (?:اي )?(?:خصم|تخفيض)/;
// "مؤسسة المدى بمبلغ": the name ends before the words of the sentence
const firmName = (m0) => { const m = firmCut(m0); return m && m.replace(/\s+(?:لمدة|لمده|مدة|خلال|لتقديم|لتنفيذ|لتركيب|للقيام|لمشروع|بعد|قبل|حتى|عن|مع|لأنه|كمورد|كمقاول)(?!\p{L}).*$/u, ''); };
const firmCut = (m) => (m && /^(?:شركة|مؤسسة)/.test(m) ? m.split(/\s+(?=(?:ب(?:مبلغ|سعر|قيمة|قيمه|إجمالي|اجمالي)|في|على|علي|من|إلى|الى|هو|هي|رقم|قدمت|عرضت|وشركة|ومؤسسة|و|بتاريخ|لتوريد|لأن|لأنها|التي|عن)(?!\p{L}))/u)[0] : m);
const A_TIME = /^\s*(?:\/\s*|(?:a|an|per|each|every|for (?:one|each|every)) )(?:\p{L}+ )?(?:hour|day|week|month|quarter|year|unit|piece|person|guest|head|visit|page|word|trip|night|km|kg|ton|m2)\b|^\s*(?:monthly|weekly|daily|hourly|yearly|annually|p\.?m\.?\b)|^\s*(?:شهري|سنوي|يومي|اسبوعي|(?:في|عن|لكل|كل) (?:كل )?(?:ال)?(?:ساعه|يوم|اسبوع|شهر|سنه|قطعه|شخص|زياره|صفحه))/u;
export const firmKey = (name) => fold(name).split(' ').filter((w) => !LEGAL.test(w)).slice(0, 2).join(' ');

// "Quotations: Lab Line LLC, AED 14,800; Optic House LLC, AED 15,920": each firm with its price
// "The first price of X LLC, AED 34,000, was not accepted": this is not the price of the offer any more.
const GONE = /\b(?:first|old|earlier|previous|former|initial|original) (?:price|offer|sum|amount|quotation)\b|\b(?:not|never|n't) (?:be )?(?:accept|agree|approv|tak|confirm)|\b(?:rejected|refused|declined|withdrawn|withdrew)\b|(?:السعر|العرض|المبلغ) (?:الاول|القديم|السابق)|(?:لم|لا|لن) (?:ي|ت|ن)(?:قبل|وافق|عتمد)|رفض/;
export function firmPrices(doc, every = null) {
  const out = new Map();
  for (const g of doc.passages) {
    if (g.table) continue;
    const M = [...g.text.matchAll(FIRM)];
    M.forEach((m, i) => {
      const name = firmName(m[0]);
      const from = m.index + name.length;
      // "X LLC: AED 9,800 a month": the price of a month is not the price of the offer.
      const said = g.text.slice(from, Math.min(M[i + 1]?.index ?? g.text.length, from + 60)).split(/\n|[.;؛](?=\s|$)/)[0];
      const v = findValues(said).find((x) => x.type === 'money' && x.value >= 10 && !/(?:discount|rebate|reduction|deduction|penalty|deposit|خصم|تخفيض|حسم)[^.;\d]{0,40}$/.test(low(said.slice(0, x.s))) && !/^[^.;\d]{0,12}(?:discount|rebate|less\b|خصم)/.test(low(said.slice(x.e))) && !A_TIME.test(low(g.text.slice(from + x.e, from + x.e + 30))));
      const key = firmKey(name);
      if (!v || !key) return;
      const line = low(g.text.slice(Math.max(g.text.lastIndexOf('. ', m.index), g.text.lastIndexOf('\n', m.index)) + 1, m.index)) + low(g.text.slice(m.index).split(/\n|[.;؛](?=\s|$)/)[0]);
      if (GONE.test(line)) return;
      const x = { key, name, value: v.value, at: g.id, s: from + v.s, e: from + v.e };
      // "X LLC for AED 38,500", "X LLC (AED 38,500)": surely the price of the offer, not a discount or a fee
      if (every && /^[\s,(:–—-]*(?:\(?\s*)(?:(?:for|at|with|offers?|offered|asks?|a|an|the|total|price|amount|sum|of|is|costs?|بمبلغ|بسعر|بقيمه|باجمالي|اجمالي|قدره|عرضت|قدمت)\s*:?\s*)*\(?\s*$/.test(low(g.text.slice(from, from + v.s)))) every.push(x);
      if (!out.has(key)) out.set(key, x);
    });
  }
  return [...out.values()];
}

export const firmsIn = (doc) => new Set(doc.passages.flatMap((g) => [...g.text.matchAll(FIRM)].map((m) => firmKey(firmName(m[0])))).filter(Boolean));
export const ownerOf = (q) => q.parties.find((p) => p.role === 'supplier')?.name ?? q.passages.filter((g) => g.part !== 'footer').slice(0, 5).map((g) => firmName(g.text.match(FIRM)?.[0])).find(Boolean) ?? headName(q) ?? null;

// "Bright Hall Trading" as the first line above the title of the offer: a firm without LLC in its name
function headName(q) {
  const g = q.passages.find((x) => x.part === 'body' && x.text.trim());
  const t = g && !g.table && !g.text.trim().includes('\n') ? g.text.trim() : '';
  return t.length > 4 && t.length < 45 && !/[\d:;.,]/.test(t) && /^(?:\p{Lu}[\p{L}&'’-]*|and|of|[\u0621-\u064A]{2,})(?:\s+(?:\p{Lu}[\p{L}&'’-]*|and|of|&|[\u0621-\u064A]{2,})){1,5}$/u.test(t) && !/quot|offer|price|invoice|order|estimate|proposal|عرض|سعر|فاتوره|طلب/.test(low(t)) ? t : null;
}

// "We suggest to buy from Office Point LLC": the paper chooses this offer.
const CHOOSE = /\bbuy|purchas|suggest|recommend|propos|\bchoos|\bchose|select|award|accept|approv|contract with|in favou?r of|نوصي|توصي|اوصت|نقترح|التعاقد|ترسيه|ارساء|اختيار|اعتماد|شراء من|المقترح|المختار|الموصي به|^\s*(?:the )?(?:supplier|vendor|seller)\s*:|^\s*(?:ال)?(?:مورد|بايع)\s*:/;
export function chosenBy(doc, quote) {
  const key = ownerOf(quote) ? firmKey(ownerOf(quote)) : null;
  if (!key || key.length < 4) return false;
  return doc.passages.some((g) => !g.table && g.text.split(/(?<=[.;؛])\s+|\n/).some((x) => CHOOSE.test(low(x)) && (x.match(FIRM) ?? []).length <= 1 && ` ${fold(x)} `.includes(` ${key} `)));
}

// "The committee recommends Cool Air LLC", and the contract is with another firm.
const PICK = /\brecommend|\baward(?:s|ed)?\b|\bselect(?:s|ed)?\b|\bchoos|\bchose|\bwinner\b|\bappoint(?:s|ed)?\b|(?:^|\s)(?:ن|ت|او)وصي|اوصت|(?:ال)?توصيه|ترسيه|ارساء|رسا |اختيار|اختارت|(?:ال)?فايز/;
const NOT_PICK = /\bnot\b|\breject|\bexclu|\bexcept|\bsecond|\breserve|لم |لا |رفض|استبعاد|احتياط/;
export function choice(doc) {
  const names = new Map();
  for (const t of doc.tables) for (const row of t.rows) {
    const g = row.map((id) => (id ? passageOf(doc, id) : null)).filter(Boolean);
    const n = g.find((x) => /\p{L}{3}/u.test(x.text) && x.text.length < 60 && !cellNumber(x));
    if (n && g.some((x) => cellNumber(x)) && /[\p{Lu}\u0621-\u064A]/u.test(n.text) && firmKey(n.text).length >= 4) names.set(firmKey(n.text), n.text.trim());
  }
  for (const g of doc.passages) for (const m of g.text.matchAll(FIRM)) { const n = firmName(m[0]); if (firmKey(n).length >= 4) names.set(firmKey(n), n); }
  // "Green Hands Gardens AED 26,500, Oasis Care AED 28,900": names with their prices
  for (const g of doc.passages) { const l = [...g.text.matchAll(/((?:\p{Lu}[\p{L}&'’-]+\s+){1,4}\p{Lu}?[\p{L}&'’-]*?)\s*[:,(-]?\s*(?:AED|USD|EUR|SAR|Dhs)\s*\d/gu)].map((m) => m[1].trim()).filter((n) => firmKey(n).length >= 4); if (l.length > 1) for (const n of l) if (!names.has(firmKey(n))) names.set(firmKey(n), n); }
  const out = [];
  for (const g of doc.passages) {
    if (g.table) continue;
    for (const m of g.text.matchAll(/[^\n.;؛]+(?:\.(?=\S)[^\n.;؛]*)*/gu)) {
      if (!PICK.test(low(m[0])) || NOT_PICK.test(low(m[0]))) continue;
      const here = [...names].filter(([k]) => ` ${fold(m[0])} `.includes(` ${k} `));
      if (here.length === 1) out.push({ name: here[0][1], at: g.id, s: m.index, e: m.index + m[0].length });
    }
  }
  return new Set(out.map((x) => firmKey(x.name))).size === 1 ? out[0] : null;
}

// The prices that a paper gives for one offer: [{ value, at, s, e }]. Only cells that are surely a price.
function pricesFor(doc, q) {
  const key = ownerOf(q) ? firmKey(ownerOf(q)) : null;
  const code = q.number ? codeKey(q.number.code) : null;
  // "شركة البريق لخدمات التنظيف" on the offer and "شركة البريق" in the minutes: the words with "for" say what the firm does
  const bare = key && /^\p{Script=Arabic}{4,} ل\p{L}{3,}$/u.test(key) ? key.split(' ')[0] : null;
  const short1 = (text) => { const w = fold(text).split(' ').filter((x) => !LEGAL.test(x)); const i = w.indexOf(bare); return i >= 0 && !/^ل\p{L}{3,}$/u.test(w[i + 1] ?? ''); };
  const is = (text) => (key && key.length >= 4 && ` ${fold(text)} `.includes(` ${key} `)) || (bare && short1(text)) || (code && code.length >= 3 && codeKey(text) === code);
  const out = [];
  for (const t of doc.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const text = (r, c) => cell(r, c)?.text ?? '';
    const wide = Math.max(...t.rows.map((x) => x.length));
    const hits = t.rows.flatMap((_, r) => [...Array(wide).keys()].filter((c) => text(r, c).length < 80 && is(text(r, c))).map((c) => [r, c]));
    const rows = new Set(hits.map(([r]) => r));
    // One column for each offer: the firm in the first row and its number below
    if (rows.size !== 1 && new Set(hits.map(([, c]) => c)).size !== 1) continue;
    const [r, c] = hits[0];
    const head = t.rows.findIndex((_, i) => i < r && [...Array(wide).keys()].filter((k) => PRICE.test(low(text(i, k))) && !cellNumber(cell(i, k))).length);
    if (head >= 0) {
      // One line for each offer
      const cols = [...Array(wide).keys()].filter((k) => PRICE.test(low(text(head, k))) && !OTHER.test(low(text(head, k))) && cellNumber(cell(r, k)) && !cellNumber(cell(r, k)).percent);
      out.push(...cols.map((k) => ({ value: cellNumber(cell(r, k)).value, currency: currencyIn(text(r, k)) ?? currencyIn(text(head, k)), at: cell(r, k).id, s: 0, e: null, cols: cols.length })));
    } else {
      // One column for each offer: the line with the total
      const lines = t.rows.map((_, i) => i).filter((i) => i > r && cellNumber(cell(i, c)) && !cellNumber(cell(i, c)).percent);
      const line = lines.find((i) => /^(?:grand |sub)?total|^total|اجمالي|المجموع/.test(low(text(i, 0)))) ?? lines.find((i) => PRICE.test(low(text(i, 0))) && !OTHER.test(low(text(i, 0)))) ?? -1;
      if (line >= 0) out.push({ value: cellNumber(cell(line, c)).value, at: cell(line, c).id, s: 0, e: null, cols: 1 });
    }
  }
  if (key) out.push(...firmPrices(doc).filter((x) => x.key === key).map((x) => ({ ...x, cols: 1 })));
  return out;
}

// "Comparison of offers", "Quote evaluation", "مقارنة العروض": a table of the offers of several firms
const COMPARES = /\b(?:compar\w+|evaluation|tabulation|analysis)\b[^\n]{0,40}\b(?:offers?|quot\w+|bids?|prices?|suppliers?|vendors?)\b|\b(?:offers?|quot\w+|bids?|prices?|suppliers?|vendors?) (?:comparison|evaluation|tabulation|analysis)\b|(?:مقارنه|تقييم|تحليل|مفاضله)[^\n]{0,30}(?:عروض|اسعار|موردين)/;
export const isComparison = (d) => ['other', 'unknown'].includes(d.type) && COMPARES.test(low(d.passages.filter((g) => g.text.trim()).slice(0, 4).map((g) => g.text).join('\n')));
// The number of the offer of one firm in such a table, against the number that the order names
function numberOf(doc, q) {
  const refs = (q.refs ?? []).filter((r) => r.type === 'quote' && r.strong);
  const key = ownerOf(q) ? firmKey(ownerOf(q)) : '';
  if (new Set(refs.map((r) => codeKey(r.code))).size !== 1 || key.length < 4) return null;
  for (const t of doc.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const c = (t.rows[0] ?? []).findIndex((id) => id && /(?:offer|quot\w*|bid)\s*(?:no\b|number|ref)|(?:رقم|مرجع) (?:ال)?عرض/.test(low(passageOf(doc, id).text)));
    const rows = c < 0 ? [] : t.rows.map((_, r) => r).filter((r) => r && t.rows[r].some((id) => id && ` ${fold(passageOf(doc, id).text)} `.includes(` ${key} `)));
    const g = rows.length === 1 ? cell(rows[0], c) : null;
    if (g && /\d/.test(g.text) && g.text.length < 30) return { ref: refs[0], g, ok: codeKey(g.text) === codeKey(refs[0].code) };
  }
  return null;
}

export const listsOffers = (doc, quotes) => !['quote', 'invoice', 'delivery_note', 'policy'].includes(doc.type) && quotes.some((q) => totalsOf(q).length && pricesFor(doc, q).length);

// "Offers in US dollars are changed at 3.6725": the rate that a paper of the folder gives between two currencies
const RATE_WORD = /\brate\b|\bexchange|\bconvert|\bchanged? (?:in|to|at)\b|(?:ي|ت|ن)?حول|تحويل|صرف|بسعر/;
function rateBetween(docs, a, b) {
  for (const d of docs) for (const g of d.passages) for (const m of low(g.text).matchAll(/(?<![\d.,])(\d{1,3}\.\d{2,6})(?![\d%]|[.,]\d)/g)) {
    const [from, to] = [Math.max(0, m.index - 140), m.index + m[0].length + 60];
    const t = low(g.text).slice(from, to);
    const has = (c) => currencyIn(t.replace(c === 'AED' ? /\$/ : /$^/, ' ')) === c || CUR[c]?.test(t);
    if (RATE_WORD.test(t) && has(a) && (has(b) || b === 'AED')) return { value: Number(m[1]), doc: d, at: g.id };
  }
  return null;
}
const CUR = { AED: /\baed\b|\bdhs?\b|dirham|درهم|دراهم/, USD: /\busd\b|dollar|\$|دولار/, EUR: /\beur\b|euro|€|يورو/, GBP: /\bgbp\b|pound|£|استرليني/, SAR: /\bsar\b|riyal|ريال/, KZT: /\bkzt\b|tenge|₸|تنغ/ };
export function compareOffers(doc, quotes, docs = [doc, ...quotes]) {
  const findings = [];
  const good = [];
  for (const q of quotes) {
    const no = ['contract', 'purchase_order', 'order'].includes(q.type) ? numberOf(doc, q) : null;
    if (no && !no.ok) {
      const E2 = [evidence(q, no.ref.at, no.ref.s, no.ref.e), evidence(doc, no.g.id, 0, null)];
      findings.push({ key: `offer-no:${doc.file}|${q.file}`, kind: 'reference', status: S.disagrees, title: `The ${titleOf(q)} names the offer ${no.ref.code}, and "${doc.file}" gives the number ${no.g.text.trim()} for "${ownerOf(q)}"`, detail: 'Both speak of one supplier.', evidence: E2, data: { a: q.file, b: doc.file } });
    }
    const T = totalsOf(q);
    const P = T.length ? pricesFor(doc, q) : [];
    if (!P.length) continue;
    const k = 1 + (vatRate(q) ?? vatRate(doc) ?? 5) / 100;
    const fits = (v) => T.find((t) => near(t.value, v) || near(t.value * k, v) || near(t.value, v * k) || (t.alts ?? []).some((a) => near(a, v)));
    const hit = P.find((p) => fits(p.value));
    // The price is right in the table and another one in a sentence: "we recommend X LLC for AED 38,000".
    const every = [];
    firmPrices(doc, every);
    const own = ownerOf(q) ? firmKey(ownerOf(q)) : null;
    const odd = hit && every.find((x) => x.key === own && !fits(x.value) && x.value > T[0].value / 3);
    if (odd) {
      findings.push({ key: `offer:${q.file}|${doc.file}`, kind: 'total', status: S.disagrees, title: `The ${titleOf(q)} says ${sayMoney(fits(hit.value).value, q.currency)}, "${doc.file}" gives ${sayMoney(odd.value, q.currency)} for this offer`, detail: 'The price of an offer must be copied without a change.', evidence: [evidence(q, fits(hit.value).at, fits(hit.value).s, fits(hit.value).e, { value: fits(hit.value).value }), evidence(doc, odd.at, odd.s, odd.e, { value: odd.value }), evidence(doc, hit.at, hit.s, hit.e, { value: hit.value })], data: { a: q.file, b: doc.file, va: fits(hit.value).value, vb: odd.value, currency: q.currency } });
      continue;
    }
    if (hit) { good.push([hit, fits(hit.value), q]); continue; }
    // The offer is in dollars and the table is in dirhams: the sum is changed at the rate that the papers give.
    const other = P.find((p) => p.currency && (T[0].currency ?? q.currency) && p.currency !== (T[0].currency ?? q.currency));
    if (other) {
      const cur = T[0].currency ?? q.currency;
      const rate = rateBetween([...docs.filter((d) => d.type === 'policy'), ...docs], cur, other.currency);
      const key = `offer:${q.file}|${doc.file}`;
      const E2 = (t) => [evidence(q, t.at, t.s, t.e, { value: t.value }), evidence(doc, other.at, other.s, other.e, { value: other.value })];
      const fit = rate && T.find((t) => [1, k, 1 / k].some((f) => Math.abs(t.value * f * rate.value - other.value) <= 0.51));
      if (!rate) findings.push({ key, kind: 'total', status: S.unchecked, title: `The price of the ${titleOf(q)} was not compared with "${doc.file}"`, detail: `One is in ${cur}, the other in ${other.currency}, and no paper gives the rate.`, evidence: E2(T[0]), data: { a: q.file, b: doc.file } });
      else if (fit) good.push([other, fit, q]);
      else findings.push({ key, kind: 'total', status: S.disagrees, title: `The ${titleOf(q)} says ${sayMoney(T[0].value, cur)}, "${doc.file}" gives ${sayMoney(other.value, other.currency)} for this offer`, detail: `At the rate of ${rate.value} in "${rate.doc.file}" it is ${sayMoney(Math.round(T[0].value * rate.value * 100) / 100, other.currency)}.`, calc: `${sayMoney(T[0].value)} x ${rate.value} = ${sayMoney(Math.round(T[0].value * rate.value * 100) / 100)}`, evidence: [...E2(T[0]), evidence(rate.doc, rate.at)], data: { a: q.file, b: doc.file, va: T[0].value, vb: other.value, currency: other.currency } });
      continue;
    }
    const p = P[0];
    const t = T.find((x) => x.exact) ?? T[0];
    // "The firm agreed to a discount of 2.5%, so the price is 140,400": the same paper explains the new price.
    const said = doc.passages.flatMap((g) => (g.table || !OFF.test(low(g.text)) ? [] : findValues(g.text).filter((v) => !NOT_OFF.test(low(g.text.slice(Math.max(0, v.s - 40), v.s)))).map((v) => ({ ...v, at: g.id }))));
    const why = said.find((v) => T.some((x) => (v.type === 'percent' ? near(Math.round(x.value * (100 - v.value)) / 100, p.value) : ['money', 'number'].includes(v.type) && near(x.value - v.value, p.value))));
    if (why && agreed(doc)) {
      findings.push({
        key: `offer:${q.file}|${doc.file}`, kind: 'total', status: S.explained, title: `The ${titleOf(q)} says ${sayMoney(t.value, t.currency ?? q.currency)}, "${doc.file}" gives ${sayMoney(p.value, t.currency ?? q.currency)} for this offer`, detail: `Explained by the discount in "${doc.file}".`, explainedBy: [doc.file],
        calc: why.type === 'percent' ? `${sayMoney(t.value)} - ${sayPct(why.value)} = ${sayMoney(p.value)}` : `${sayMoney(t.value)} - ${sayMoney(why.value)} = ${sayMoney(p.value)}`,
        evidence: [evidence(q, t.at, t.s, t.e, { value: t.value }), evidence(doc, why.at, why.s, why.e, { value: why.value }), evidence(doc, p.at, p.s, p.e, { value: p.value })], data: { a: q.file, b: doc.file, va: t.value, vb: p.value, currency: t.currency ?? q.currency },
      });
      continue;
    }
    const sure = P.every((x) => x.cols === 1);
    findings.push({
      key: `offer:${q.file}|${doc.file}`, kind: 'total', status: sure ? S.disagrees : S.look, title: `The ${titleOf(q)} says ${sayMoney(t.value, t.currency ?? q.currency)}, "${doc.file}" gives ${sayMoney(p.value, t.currency ?? q.currency)} for this offer`, detail: 'The price of an offer must be copied without a change.', calc: null,
      evidence: [evidence(q, t.at, t.s, t.e, { value: t.value }), evidence(doc, p.at, p.s, p.e, { value: p.value })], data: { a: q.file, b: doc.file, va: t.value, vb: p.value, currency: t.currency ?? q.currency },
    });
  }
  // "Office Paint LLC" in the request, "Office Point LLC" on the offer
  const owners = [...new Set(quotes.map(ownerOf).filter(Boolean))];
  const named = new Map();
  for (const g of doc.passages) for (const m of g.text.matchAll(FIRM)) if (!named.has(firmName(m[0]))) named.set(firmName(m[0]), { at: g.id, s: m.index, e: m.index + firmName(m[0]).length });
  for (const [name, x] of named) {
    if (owners.some((o) => compareOrgs(o, name) !== 'different' && compareOrgs(o, name) !== 'spelling')) continue;
    const o = owners.find((y) => compareOrgs(y, name) === 'spelling');
    const q = o && quotes.find((y) => ownerOf(y) === o);
    if (!q) continue;
    const g = q.passages.find((y) => y.text.includes(o));
    findings.push({ key: `offer-name:${q.file}|${doc.file}:${name}`, kind: 'party', status: S.disagrees, title: `"${o}" on the offer is "${name}" in "${doc.file}"`, detail: 'It can be one firm that is spelled in two ways, or another firm.', evidence: [evidence(q, g.id, g.text.indexOf(o), g.text.indexOf(o) + o.length), evidence(doc, x.at, x.s, x.e)], data: { a: o, b: name, docs: [q.file, doc.file] } });
  }
  if (good.length) findings.push({ key: `offer-ok:${doc.file}`, kind: 'total', status: S.agrees, title: `The price of ${plural(good.length, 'offer')} is the same in "${doc.file}"`, detail: '', evidence: good.slice(0, 3).flatMap(([p, t, q]) => [evidence(q, t.at, t.s, t.e, { value: t.value }), evidence(doc, p.at, p.s, p.e, { value: p.value })]), data: { doc: doc.file } });
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : 'The prices of the offers are the same.', findings, none: !findings.length };
}
