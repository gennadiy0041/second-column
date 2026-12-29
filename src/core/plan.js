// Which checks does this folder need for this goal? The plan is a list of tasks with weights: the heaviest goes next.
// react() reads a result and adds or drops tasks.

import { low } from './normal.js';
import { totalsOf } from './facts.js';
import { codeKey, titleOf, itemsOf, sameSupplier, supplierLink, hasTerms, findText, ratesIn, bareTable, shareTables, twinLines, namesInProse, titledNames, namesHere, STATUS } from './checks.js';
import { hasShares as hasShares_ } from './shares.js';
import { sameDocument } from './versions.js';
import { billNames, isLetter } from './letters.js';
import { hasNamed as hasNamed_, hasFinal as hasFinal_, finalCount } from './named.js';
import { explainRow, turned } from './changes.js';
import { agreedPrice as agreedPrice_, hasSaid as hasSaid_, isPaper } from './said.js';
import { isLoose as isLoose_ } from './loose.js';
import { hasAlike as hasAlike_ } from './alike.js';
import { hasCloseNumbers as hasClose_ } from './typo.js';
import { hasConditions as hasConditions_ } from './conditions.js';
import { hasPersons as hasPersons_ } from './persons.js';
import { missingPapers } from './annexes.js';
import { exceptionFits } from './policy.js';
import { whereOf } from './memory.js';
import { columnSums as columnSums_, plainSums as plainSums_ } from './tables.js';
import { textSums as textSums_ } from './sums.js';
import { chosenBy, isComparison, listsOffers } from './offers.js';
import { hasPayments as hasPayments_ } from './payments.js';
import { hasRates as hasRates_ } from './rates.js';
import { hasCounts as hasCounts_ } from './counts.js';
import { worksPair as worksPair_ } from './works.js';
import { hasLog as hasLog_ } from './logs.js';
import { hasTrip as hasTrip_, hasEach as hasEach_ } from './trips.js';
import { hasInsurance as hasInsurance_ } from './insurance.js';
import { hasProgress } from './progress.js';
import { hasMandate as hasMandate_ } from './mandate.js';
import { hasLabels as hasLabels_, hasAccounts as hasAccounts_, hasEventDay as hasEventDay_, hasSerials as hasSerials_, hasWeek as hasWeek_, hasBreaks as hasBreaks_, hasMinutes as hasMinutes_ } from './labels.js';
import { hasLoads as hasLoads_ } from './loads.js';
import { asksPayment, isInternal, nameOf } from './doctype.js';
import { list, plural } from './say.js';

// A look at the papers must not stop the plan. When it fails, the check goes into the plan, and the check itself says that it could not be made.
const sure = (f, or = true) => (...a) => { try { return f(...a); } catch { return or; } };
const [hasShares, hasNamed, hasFinal, hasSaid, isLoose, hasAlike, hasPayments, hasRates, hasCounts, hasLog, hasTrip, hasEach, hasInsurance, hasMandate, hasLabels, hasAccounts, hasEventDay, hasSerials, hasWeek, hasBreaks, hasMinutes, hasLoads, agreedPrice] = [hasShares_, hasNamed_, hasFinal_, hasSaid_, isLoose_, hasAlike_, hasPayments_, hasRates_, hasCounts_, hasLog_, hasTrip_, hasEach_, hasInsurance_, hasMandate_, hasLabels_, hasAccounts_, hasEventDay_, hasSerials_, hasWeek_, hasBreaks_, hasMinutes_, hasLoads_, agreedPrice_].map((f) => sure(f));
const [textSums, columnSums, plainSums] = [textSums_, columnSums_, plainSums_].map((f) => sure(f, [true]));
const worksPair = sure(worksPair_, null);
const papersGone = sure(missingPapers, []);
const hasClose = sure(hasClose_);
const hasConditions = sure(hasConditions_);
const hasPersons = sure(hasPersons_);

// ---------- Goal ----------

export const GOALS = {
  sign: { text: 'Ready to sign?', says: 'Every fact that stands in more than one document must agree, and the policy must allow the deal.' },
  pay: { text: 'Ready to pay?', says: 'The invoice must agree with the contract, with the changes to it and with what was delivered.' },
  languages: { text: 'Do both languages say the same?', says: 'Every clause must stand in both languages with the same amounts, dates and periods.' },
};
// [goal, words that name it, points]
const GOAL_WORDS = [
  ['languages', /say the same|(?:both|two|the) languages|both texts|translat\w*|bilingual|english and arabic|arabic and english|اللغتين|لغتين|ترجم\S*/g, 3], ['languages', /\blanguages?\b|\barabic\b|لغ[هت]\S*/g, 2],
  ['pay', /ready to pay|\bpay\b(?! (?:term|day))|\bbill\b(?! of (?:lading|quantit|material|entry|sale))|ادفع|ندفع|جاهز\S* للدفع/g, 3], ['pay', /\binvoices?\b|فاتور\S*|فواتير/g, 2], ['pay', /\bpayments?\b|\bpaid\b|دفع|سداد/g, 1],
  // To approve an invoice means to pay it.
  ['pay', /\bapprov\w*\s+(?:\w+\s+){0,4}?(?:invoices?|payments?|bills?)\b(?! of (?:lading|quantit|material|entry|sale))|\b(?:invoice|bill|payment)s? (?:\w+ ){0,3}?(?:be |for )?approv\w*|(?:نعتمد|اعتماد|اعتمد|الموافقه علي)\s+(?:\S+\s+){0,2}?(?:ال)?(?:فاتوره|فواتير|دفعه|مستخلص)/g, 4],
  ['sign', /ready to sign|\bsign(?:ed|s|ing|ature)?\b|\bapprov(?:e|al|ed|ing)\b|توقيع|(?:ا|ن)وقع|(?:ن|ا)عتمد|اعتماد/g, 3], ['sign', /\bcontracts?\b|\bagreements?\b|\border\b|عقد|اتفاقيه/g, 1],
];
// Parts of the check that a person can ask for or leave out in the text of the goal
const PARTS = {
  languages: { say: 'both languages', re: /language|translat|arabic|english|لغ|ترجم/, tools: ['languages', 'meaning'] },
  amounts: { say: 'the amounts', re: /amount|price|total|\bsums?\b|money|figures|مبلغ|مبالغ|سعر|اسعار/, tools: ['payments', 'words', 'own', 'totals', 'rates', 'priced', 'table', 'parts', 'shares', 'amendment', 'invoice-sum', 'sums', 'offers', 'works', 'named', 'insurance', 'price', 'progress', 'typo'] },
  dates: { say: 'the dates', re: /\bdates?\b|deadline|تاريخ|تواريخ/, tools: ['dates', 'said', 'trip', 'labels', 'conditions'] },
  goods: { say: 'the quantities', re: /quantit|goods|deliver|كمي|بضاع|تسليم/, tools: ['quantities', 'textqty', 'counts', 'log', 'each', 'loads', 'labels'] },
  names: { say: 'the names', re: /\bnames?\b|people|list of|اسم|اسماء/, tools: ['names', 'parties', 'headcount', 'persons'] },
  policy: { say: 'the policy', re: /policy|policies|سياسه|لايحه/, tools: ['policy', 'mandate'] },
  blanks: { say: 'the blank places', re: /blank|empty|فراغ/, tools: ['blanks'] },
};
const NOT = /\b(?:do not|don['’]?t|never|no need|skip|ignore|without|except|leave out|not)\b|(?:^|\s)(?:لا|بدون|دون|تجاهل|ما عدا)\s/;

export function readGoal(goal) {
  if (typeof goal === 'object' && goal?.preset in GOALS) return { preset: goal.preset, text: goal.text || GOALS[goal.preset].text, how: 'preset' };
  const text = String(goal ?? '').trim();
  if (text in GOALS) return { preset: text, text: GOALS[text].text, how: 'preset' };
  if (!text) return { preset: 'sign', text: GOALS.sign.text, how: 'default' };
  // "Do not check the languages, only the amounts": every part of the sentence is read on its own.
  const parts = low(text).split(/[.,;:!?؟،؛\n]+|\bbut\b|(?=\b(?:only|just)\b)|(?=\bdo not\b|\bdon['’]?t\b)|لكن|(?=فقط)/).filter((x) => x?.trim());
  const points = { languages: 0, pay: 0, sign: 0 };
  const word = {};
  const only = [];
  const avoid = [];
  for (const p of parts) {
    const no = NOT.test(p);
    const topics = Object.keys(PARTS).filter((k) => PARTS[k].re.test(p));
    if (no) { avoid.push(...topics); continue; }
    if (/\b(?:only|just)\b|فقط/.test(p)) only.push(...topics);
    for (const [k, re, n] of GOAL_WORDS) for (const m of p.matchAll(re)) { points[k] += n; if (!word[k] || n > word[k].n) word[k] = { n, text: m[0] }; }
  }
  // "Compare both languages and tell me if I can sign": two wishes. The whole folder is checked, and the languages are a must.
  const both = points.languages >= 2 && Math.max(points.sign, points.pay) >= 3 && !only.length;
  if (both) points.languages = 0;
  const best = ['sign', 'pay', 'languages'].sort((a, b) => points[b] - points[a])[0];
  const out = points[best] ? { preset: best, text, how: 'words', word: word[best].text } : { preset: 'sign', text, how: 'default' };
  if (both) out.also = 'languages';
  if (out.preset !== 'languages') {
    const o = [...new Set(only)].filter((k) => !avoid.includes(k));
    if (o.length) out.only = o;
    if (avoid.length) out.avoid = [...new Set(avoid)];
  }
  return out;
}
export const goalLimits = (g) => [g.also && 'Both languages must say the same too.', g.only && `Only ${list(g.only.map((k) => PARTS[k].say))} will be checked.`, g.avoid && `Left out, as you asked: ${list(g.avoid.map((k) => PARTS[k].say))}.`].filter(Boolean).join(' ');

// The paper that the text of the goal names, by its kind or by the words of its file name
export function paperOf(docs, text) {
  const t = ` ${low(text ?? '').replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  const has = (w) => t.includes(` ${w} `) || t.includes(` ال${w} `);
  const kind = docs.filter((d) => d.type !== 'policy' && !['unknown'].includes(d.type) && nameOf(d) !== 'paper' && has(low(nameOf(d))));
  if (kind.length === 1) return kind[0];
  const words = (d) => low(d.file.replace(/\.[^.]+$/, '')).split(/[^\p{L}]+/u).filter((w) => w.length > 3 && !/^(?:draft|copy|final|signed|version|with|from|the|corrected|مسوده|نسخه|نهايي)$/.test(w));
  const hit = docs.map((d) => ({ d, w: words(d) })).filter((x) => x.w.length && x.w.every(has)).sort((a, b) => b.w.length - a.w.length);
  return hit.length && (hit.length === 1 || hit[0].w.length > hit[1].w.length) ? hit[0].d : null;
}

// ---------- Which document is the base ----------

const BASE = ['contract', 'purchase_order', 'order', 'quote', 'purchase_request', 'price_schedule'];
const langOfDoc = (d) => { const n = { en: 0, ar: 0 }; for (const g of d.passages) if (n[g.lang] !== undefined) n[g.lang] += g.text.length; return n.ar > n.en * 3 ? 'ar' : n.en > n.ar * 3 ? 'en' : 'both'; };

// "Lease_EN.docx" and "Lease_AR.docx" -> "lease"
const stem = (d) => { const n = low(d.file.replace(/\.[^.]+$/, '')); const s = n.replace(/[\s_.(\[-]+(?:en|eng|english|ar|ara|arabic|عربي|العربيه|بالعربيه|انجليزي|الانجليزيه|بالانجليزيه)[)\]]?\s*$/, ''); return s !== n && s.length > 1 ? s : null; };
export function translationPairs(docs) {
  const out = [];
  for (const a of docs) for (const b of docs) {
    if (a === b || a.type !== b.type || a.type === 'unknown' || langOfDoc(a) !== 'en' || langOfDoc(b) !== 'ar') continue;
    const one = stem(a) !== null && stem(a) === stem(b);
    if (!one && a.number && b.number && a.number.code !== b.number.code) continue;
    // Two offers or two letters are two papers, when nothing else says that they are one.
    if (!one && ['quote', 'invoice', 'letter', 'delivery_note', 'other', 'record'].includes(a.type) && !(a.number && b.number)) continue;
    if (!out.some(([x, y]) => x === a || y === b)) out.push([a, b]);
  }
  return out;
}

export function mainDoc(docs, test = () => true, prefer = null) {
  for (const type of prefer ? [prefer, ...BASE.filter((t) => t !== prefer)] : BASE) {
    const l = docs.filter((d) => d.type === type && test(d));
    if (l.length === 1) return l[0];
    if (l.length) {
      // The one that the other documents name most often; the English one before its translation.
      const named = (d) => docs.filter((x) => x !== d && d.number && x.refs.some((r) => r.code === d.number.code)).length;
      // Several offers: the chosen one is the one whose price stands in the text of the request or the order.
      const papers = docs.filter((x) => !['quote', 'policy', 'invoice'].includes(x.type));
      const chosen = (d) => (type === 'quote' && papers.some((x) => x.facts.some((f) => f.type === 'money' && !f.inGrid && totalsOf(d).some((t) => Math.abs(t.value - f.value) < 0.011))) ? 1 : 0);
      const wanted = (d) => (type === 'quote' && papers.some((x) => chosenBy(x, d)) ? 1 : 0);
      return l.sort((a, b) => wanted(b) - wanted(a) || chosen(b) - chosen(a) || named(b) - named(a) || (langOfDoc(a) === 'ar') - (langOfDoc(b) === 'ar'))[0];
    }
  }
  return null;
}

// ---------- Tasks ----------

const WEIGHT = {
  sign: { annexes: 51.5, alike: 0.7, loose: 0.6, persons: 0.58, conditions: 0.57, typo: 0.55, versions: 110, rates: 73.8, shares: 79, 'invoice-sum': 89, words: 100, languages: 96, own: 92, totals: 88, policy: 84, table: 80, sums: 79, offers: 77, named: 74, payments: 75, works: 75, terms: 76, said: 75.5, parts: 78, quantities: 74, textqty: 73, counts: 73, log: 73.5, loads: 72.5, each: 71, trip: 57, price: 76.5, progress: 87, mandate: 83, insurance: 58, labels: 51, headcount: 72, names: 70, parties: 60, dates: 56, references: 52, amendment: 50, blanks: 46, meaning: 20 },
  pay: { annexes: 39, alike: 0.7, loose: 0.6, persons: 0.58, conditions: 0.57, typo: 0.55, priced: 0.5, versions: 110, rates: 95, 'invoice-sum': 101, shares: 65, totals: 100, quantities: 96, table: 92, sums: 90, offers: 60, named: 62, payments: 93, works: 94, words: 88, references: 84, dates: 80, parties: 76, terms: 74, said: 73, amendment: 72, own: 70, parts: 66, languages: 62, policy: 58, textqty: 54, counts: 91, log: 95, loads: 91.5, each: 92.5, trip: 82, price: 73.5, progress: 99, mandate: 57, insurance: 44, labels: 45, headcount: 50, names: 46, blanks: 40, meaning: 10 },
  languages: { versions: 110, languages: 100, words: 90, meaning: 80 },
};

const hasQty = (d) => itemsOf(d).some((x) => x.qty || x.price);
const HIDE_BLANKS = ['quote', 'policy'];
const MONEY_ANNEX = /budget|pric|\bcosts?\b|payment|\bfees?\b|ميزاني|موازن|اسعار|تكاليف|تكلفه|دفعات/;
const OFF_LIST = /discount|\boff\b|rebate|\bless\b|خصم|تخفيض/;
const PAIRED = ['price_schedule', 'purchase_order', 'order', 'quote', 'invoice', 'payment_table', 'contract', 'purchase_request'];

// -> { tasks: [{ tool, key, title, why, files, args, weight, rules }], outside: [{ title, why }], missing: [{ key, title, detail }], used: [{ id, text, how }] }
// rules: the saved rules. Only the ones that fit this folder are used. goal: { only, avoid } from the text of the goal.
export function makePlan(docs, preset, { encoder = false, rules = [], goal = {} } = {}) {
  const W = WEIGHT[preset];
  const tasks = [];
  const outside = [];
  const missing = [];
  const add = (tool, files, title, why, args = {}, less = 0) => {
    if (!W[tool]) return;
    tasks.push({ tool, key: `${tool}:${files.map((d) => d.file).join('|')}`, title, why, files: files.map((d) => d.file), args, weight: W[tool] - less });
  };
  const of = (...types) => docs.filter((d) => types.includes(d.type));
  const pairs = translationPairs(docs);
  const copies = pairs.map((p) => p[1]);
  // A saved rule can say which document is the source for the total: then the others are compared with it.
  const source = rules.find((r) => r.kind === 'source' && r.data.topic === 'total' && BASE.includes(r.data.prefer) && docs.some((d) => d.type === r.data.prefer && totalsOf(d).length));
  const main = mainDoc(docs);
  const deal = mainDoc(docs.filter((d) => !copies.includes(d)));

  for (const d of docs) {
    if (d.type === 'policy') continue;
    const n = titleOf(d);
    if (d.facts.some((f) => f.form === 'both' || (f.form === 'words' && f.inWords && f.type === 'money'))) add('words', [d], `Compare figures and words in the ${n}`, 'An amount written in figures and in words must be one amount.', {}, d === main ? 0 : 1);
    if (d.bilingual || twinLines(d).length) add('languages', [d], `Compare both languages of the ${n}`, 'The document stands in English and in Arabic. Often one language is updated and the other is not.');
    if (d.sections.some((s) => ['items', 'people'].includes(s.kind) && (s.lines.some((l) => l.amount) || s.sums.some((x) => x.qtyAt))) || columnSums(d).length || plainSums(d).length) add('table', [d], `Calculate the table of the ${n} again`, 'A total typed by hand can differ from its lines.', {}, d.type === 'quote' ? 2 : 0);
    if (d.facts.some((f) => f.type === 'money' && f.role === 'part' && f.pct && f.partOf !== 'penalty') || shareTables(d).length) add('parts', [d], `Calculate the parts of the price in the ${n}`, 'A part of the price is given as a percent and as an amount.', { base: main && main !== d ? main.file : null });
    if (textSums(d).length) add('sums', [d], `Calculate the sums in the text of the ${n}`, 'A sentence can hold a quantity, a price and a total.', {}, 1);
    if ((totalsOf(d).length > 1 || (totalsOf(d).length && bareTable(d))) && ['contract', 'purchase_order', 'order', 'quote', 'invoice'].includes(d.type)) add('own', [d], `Compare the totals inside the ${n}`, 'The total stands in more than one place of this document.');
  }
  for (const d of of('contract', 'purchase_order', 'order', 'quote', 'amendment')) if (hasShares(d)) add('shares', [d], `Add up the payment parts in the ${titleOf(d)}`, 'The parts of the payment must make the whole price.', {}, d.type === 'quote' ? 1 : 0);
  // The same document in two files: only one of them can be right.
  const twins = [];
  docs.forEach((a, i) => { for (const b of docs.slice(i + 1)) if (a.type !== 'invoice' && sameDocument(a, b) && !pairs.some((p) => p.includes(a) && p.includes(b))) { twins.push([a, b]); add('versions', [a, b], `Compare the two files of the ${titleOf(a)}`, 'Two files have one number. Only one of them can be signed.'); } });
  for (const [a, b] of pairs) add('languages', [a, b], `Compare the English ${titleOf(a)} with the Arabic file`, 'The two files look like one document in two languages.');

  const priced = (d) => totalsOf(d).length > 0 || d.facts.some((f) => f.type === 'money' && f.per) || (d.type === 'contract' && ratesIn(d).length > 0);
  const plain0 = mainDoc(docs.filter((d) => !copies.includes(d)), priced);
  const base = source ? mainDoc(docs.filter((d) => !copies.includes(d)), priced, source.data.prefer) : plain0;
  const twinOf = (d) => twins.some((p) => p.includes(d));
  // An order inside the firm names no supplier. With one offer in the folder and one amount in the order, both speak of one price.
  const onlyOffer = (b, d) => b.type === 'order' && of('quote').length === 1 && !b.parties.some((p) => ['supplier', 'party2'].includes(p.role)) && new Set(b.facts.filter((f) => f.type === 'money').map((f) => f.value)).size === 1 && !of('price_schedule', 'payment_table', 'invoice', 'contract').length && totalsOf(d).length > 0;
  // One offer, and the contract does not say who sells: both speak of one deal until something says the opposite.
  const others = of('quote').filter((q) => !copies.includes(q));
  const otherFirm = (b, q) => { const l = supplierLink(b, q); return l === 'other' || (l === 'unknown' && others.length > 1); };
  const bills1 = of('invoice').filter((i) => totalsOf(i).length && !copies.includes(i));
  const billOf = (d) => (bills1.length === 1 ? bills1[0] : bills1.find((x) => x.number && d.refs.some((r) => r.code && codeKey(r.code) === codeKey(x.number.code))) ?? null);
  if (base) {
    const budget = of('annex').filter((d) => totalsOf(d).length && MONEY_ANNEX.test(low(`${d.file}\n${d.passages.slice(0, 3).map((g) => g.text.slice(0, 90)).join('\n')}`)));
    for (const d of [...of(...PAIRED), ...budget]) {
      if (d === base || copies.includes(d) || (asksPayment(d) && totalsOf(d).length && billOf(d))) continue;
      if (d.type === base.type) { if (!twinOf(d)) outside.push({ title: `${d.type === 'quote' ? 'The price in' : 'What stands in'} "${d.file}"`, why: d.type === 'quote' ? `It is another quotation. The other files were compared with "${base.file}".` : `It is a second ${titleOf({ ...d, number: null })}${d.number ? ` with the number ${d.number.code}` : ''}. The other files were compared with "${base.file}".` }); continue; }
      if (d.type === 'quote' && otherFirm(base, d) && !onlyOffer(base, d)) { const unknown = supplierLink(base, d) === 'unknown'; outside.push({ title: `The price in "${d.file}"`, why: unknown ? `It was not found out if this quotation is from the supplier of the ${titleOf(base)}. Its price was not compared.` : `This quotation is from another supplier, so its price does not have to agree with the ${titleOf(base)}.` }); continue; }
      if (!totalsOf(d).length && !d.sections.some((s) => s.kind === 'items' && s.lines.some((l) => l.amount))) { if (d.type !== 'price_schedule' || !hasQty(d)) outside.push({ title: `The total of the ${titleOf(d)}`, why: 'No total was found in this document.' }); continue; }
      add('totals', [base, d], `Compare the total of the ${titleOf(d)} with the ${titleOf(base)}`, d.type === 'invoice' ? 'The invoice must not ask for more than the deal says.' : 'Both documents give a price for one deal.', {}, { invoice: 0, price_schedule: 1, purchase_order: 2 }[d.type] ?? 3);
    }
  } else if (docs.some((d) => totalsOf(d).length) && docs.length > 1 && preset !== 'languages') outside.push({ title: 'The total price', why: 'No contract, order or quotation with a total was found.' });

  // The money that is asked for must be the money of the bill.
  const asked = docs.filter((d) => asksPayment(d) && totalsOf(d).length && !copies.includes(d));
  for (const d of asked) { const i = billOf(d); if (i) add('totals', [i, d], `Compare the amount in the ${titleOf(d)} with the ${titleOf(i)}`, 'The request must ask for the amount of the bill.', {}, 0); }

  // An offer and a request for its payment: there is no contract, and both speak of one deal.
  const hub = deal ?? base;
  if (hub) for (const d of of(...PAIRED)) if (d !== hub && !copies.includes(d) && d.type !== hub.type && !(d.type === 'quote' && otherFirm(hub, d)) && hasTerms(hub, d)) add('terms', [hub, d], `Compare the terms of the ${titleOf(d)} with the ${titleOf(hub)}`, 'The VAT rate, the payment term and the warranty must be the same.', {}, d.type === 'invoice' ? 0 : 1);

  // A bill or a delivery note for this order: the order is in force, and a newer letter can change it.
  const inForce = preset === 'pay' || (!!deal?.number && docs.some((d) => ['invoice', 'delivery_note'].includes(d.type) && d.refs.some((r) => codeKey(r.code) === codeKey(deal.number.code))));
  // Letters, minutes, requests: what they say about a date, a period or a percent must be what the contract says.
  const talk = deal && ['contract', 'purchase_order', 'order'].includes(deal.type) ? docs.filter((d) => d !== deal && !copies.includes(d) && (isPaper(d) || (d.type === 'order' && deal.type === 'contract' && isInternal(d)) || (d.type === 'quote' && !otherFirm(deal, d))) && hasSaid(deal, d, docs.some((x) => x.list.length))) : [];
  if (talk.length) add('said', [deal, ...talk], `Compare what ${talk.length === 1 ? `"${talk[0].file}" says` : `${talk.length} letters and notes say`} with the terms of the ${titleOf(deal)}`, 'A date, a period or a percent that was agreed must be the one in the contract.', { signed: inForce, lists: docs.some((x) => x.list.length) });

  if (deal) for (const d of docs) if (!copies.includes(d) && hasMandate(deal, d)) add('mandate', [deal, d], `Compare the right to sign in "${d.file}" with the ${titleOf(deal)}`, 'The person who signs must be allowed to sign this sum on this day.');
  if (deal) for (const d of docs) if (!copies.includes(d) && ['invoice', 'payment_table', 'purchase_request'].includes(d.type) && hasProgress(deal, d)) add('progress', [deal, d, ...docs.filter((x) => x !== deal && x !== d && !copies.includes(x))], `Compare the finished work in "${d.file}" with the ${titleOf(deal)}`, 'Only the finished share of the price is paid.');
  if (deal) for (const d of docs) if (!copies.includes(d) && hasInsurance(deal, d)) add('insurance', [deal, d], `Compare the insurance in "${d.file}" with the ${titleOf(deal)}`, 'The insured sum must be high enough, and the insurance must last to the end.');
  // At the end: a value that no check has met, against the value of the contract with the same meaning
  const like = deal && ['contract', 'purchase_order', 'order', 'quote'].includes(deal.type) ? docs.filter((d) => d !== deal && !copies.includes(d) && !['policy', 'amendment', 'quote', 'contract'].includes(d.type) && hasAlike(deal, [d])) : [];
  if (like.length) add('alike', [deal, ...like], `Compare the values that ${like.length === 1 ? `"${like[0].file}" names` : `${like.length} papers name`} with other words than the ${titleOf(deal)}`, 'The mileage of a car can stand under "Odometer", and the time for an answer can stand in a table.');
  const rest1 = deal && (['contract', 'purchase_order', 'order'].includes(deal.type) || (deal.type === 'quote' && preset === 'pay')) ? docs.filter((d) => d !== deal && !copies.includes(d) && isLoose(deal, d) && !(d.type === 'quote' && otherFirm(deal, d))) : [];
  if (rest1.length) add('loose', [deal, ...rest1], `Look at the values that no other step has compared with the ${titleOf(deal)}`, 'Two papers can say one thing with other words.', { signed: inForce });
  // Two digits that changed their places in a number that stands in two papers
  if (hasClose(docs)) add('typo', docs, 'Look for numbers that are almost the same in two papers', 'A number that is typed by hand can have two digits in the wrong order.');
  const talks = docs.filter((d) => !copies.includes(d) && !(d.type === 'quote' && deal && otherFirm(deal, d)) && !(d.type === 'contract' && deal && d !== deal));
  if (hasPersons(docs.filter((d) => !copies.includes(d)))) add('persons', docs.filter((d) => !copies.includes(d)), 'Compare the people in the papers', 'Two names can be close and not the same.');
  if (hasConditions(talks)) add('conditions', talks, 'Compare the conditions in the text of the papers', 'A letter or an offer can give another number of hours, another limit or another end than the contract.');
  // One label in two papers of the deal: "Transit time: 26 days"
  const near2 = hub ? docs.filter((d) => d !== hub && !copies.includes(d) && (!['policy', 'amendment', 'credit_note', 'people_list'].includes(d.type) || (d.type === 'people_list' && hub.facts.some((f) => f.event) && hasEventDay(hub, d))) && !(d.type === 'quote' && otherFirm(hub, d)) && (hasLabels(hub, d) || hasEventDay(hub, d) || hasSerials(hub, d) || hasAccounts(hub, d) || hasWeek(hub, d) || hasBreaks(hub, d) || hasMinutes(hub, d))) : [];
  if (near2.length) add('labels', [hub, ...near2], `Compare the values with the same name in the ${titleOf(hub)} and in ${near2.length === 1 ? `"${near2[0].file}"` : `${near2.length} other papers`}`, 'One name in two papers of one deal must have one value.');

  const mails = deal ? docs.filter((d) => d !== deal && !copies.includes(d)) : [];
  if (deal && ['contract', 'purchase_order', 'order'].includes(deal.type) && agreedPrice(deal, mails)) add('price', [deal, ...mails.filter((d) => ['letter', 'record'].includes(d.type))], `Compare the price in the ${titleOf(deal)} with the last word in the letters`, 'The price that was agreed last must be the one in the contract.', { signed: inForce });

  // "The committee decided to buy from X LLC for AED 138,600" against the contract with X LLC, when the offer itself is not in the folder
  if (deal && ['contract', 'purchase_order'].includes(deal.type)) for (const d of docs.filter((x) => ['record', 'purchase_request'].includes(x.type) || isComparison(x))) if (!of('quote').some((q) => sameSupplier(deal, q)) && listsOffers(d, [deal])) add('offers', [d, deal], `Compare the price in "${d.file}" with the ${titleOf(deal)}`, 'The contract must have the price that was decided.', {}, 1);
  if (deal) for (const d of of('letter', 'unknown', 'other', 'annex', 'quote', 'record', 'order', 'purchase_request')) if (d !== deal && !copies.includes(d) && hasNamed(deal, d)) add('named', [deal, d], `Compare the amounts with one name in the ${titleOf(deal)} and the ${titleOf(d)}`, 'The salary, the rent, the deposit or a payment must be the same.');
  for (const i of of('invoice')) for (const d of of('letter', 'unknown', 'other')) if (hasFinal(d, i)) add('named', [i, d], `Compare the final number in the ${titleOf(d)} with the ${titleOf(i)}`, 'The bill must be for the final number.');
  for (const d of docs) if (listsOffers(d, of('quote'))) add('offers', [d, ...of('quote')], `Compare the prices of the offers in "${d.file}" with the offers`, 'A price can be copied with a mistake.', {}, 1);

  if (deal) for (const d of of('payment_table')) if (d !== deal && hasPayments(deal, d)) add('payments', [deal, d], `Add up the payments in "${d.file}"`, 'All payments together must make the price of the contract.');

  const works = worksPair(docs);
  if (works) add('works', works, `Compare the ${titleOf(works[0])} with the accepted work in "${works[1].file}"`, 'The invoice must have the amount of the work that was accepted.');

  const invoices = of('invoice').filter((d) => !copies.includes(d));
  if (invoices.length > 1) add('invoice-sum', [...(base && base.type !== 'invoice' ? [base] : []), ...invoices], `Add up the ${invoices.length} invoices`, 'One bill can come twice, and all bills together must not be higher than the price.', { alone: !(base && base.type !== 'invoice') });

  // Quantities: goods against goods, and the invoice against the delivery
  const goods = docs.filter((d) => hasQty(d) && !copies.includes(d) && ![...'policy amendment'.split(' ')].includes(d.type) && d.type !== 'credit_note' && !(d.type === 'quote' && base && d !== base && otherFirm(base, d)));
  const gBase = mainDoc(goods);
  const notes = of('delivery_note');
  const bills = goods.filter((d) => d.type === 'invoice');
  if (gBase) for (const d of goods) {
    if (d === gBase || d.type === 'delivery_note' || d.type === gBase.type) continue;
    add('quantities', [gBase, d], `Compare the goods in the ${titleOf(d)} with the ${titleOf(gBase)}`, 'The same goods must have the same quantity and price.', { mode: d.type === 'invoice' ? 'within' : 'equal' }, 2);
  }
  // A price list has prices and no quantities. The bill must use these prices.
  const priceLists = of('price_schedule').filter((d) => !copies.includes(d) && d !== gBase && itemsOf(d).some((x) => x.price) && !itemsOf(d).some((x) => x.qty));
  for (const l of priceLists) for (const d of [...bills, ...of('purchase_order', 'order')]) if (d !== l && !tasks.some((t) => t.tool === 'quantities' && t.files.length === 2 && t.files.includes(l.file) && t.files.includes(d.file)) && itemsOf(d).some((x) => x.price)) add('quantities', [l, d], `Compare the prices of the ${titleOf(d)} with the ${titleOf(l)}`, 'The bill must use the agreed prices.', { mode: 'within' }, 1);
  // "AED 1,600 per interpreter per day" in the text of the order, and a row "Interpreters" on the bill
  if (deal && deal.type !== 'invoice') for (const d of of('invoice')) if (!copies.includes(d) && hasRates(deal, d, of('amendment'))) add('rates', [deal, d, ...docs.filter((x) => x !== deal && ['amendment', 'letter', 'record', 'purchase_request', 'order'].includes(x.type) && !copies.includes(x))], `Compare the prices in the text of the ${titleOf(deal)} with the ${titleOf(d)}`, 'A price for one unit in a sentence must be the price on the bill.');
  // The last step before the money goes out: did the prices of the bill meet the prices of the deal?
  if (preset === 'pay' && of('contract', 'purchase_order', 'order', 'quote', 'price_schedule').length) { const b = of('invoice').filter((d) => !copies.includes(d)); if (b.length) add('priced', b, `Look for prices ${b.length === 1 ? `in the ${titleOf(b[0])}` : 'in the invoices'} that met nothing`, 'A price that was compared with nothing must be read by a person.'); }
  // A credit note gives money back for goods of one invoice: the same price, and not more units.
  for (const d of of('credit_note')) { const to = bills.find((b) => b.number && d.refs.some((r) => r.code === b.number.code)) ?? (bills.length === 1 ? bills[0] : gBase); if (to && hasQty(d)) add('quantities', [to, d], `Compare the ${titleOf(d)} with the ${titleOf(to)}`, 'Money comes back for goods that stand in the invoice, at the same price.', { mode: 'credit' }, 3); }
  const [n1, ...rest] = notes;
  if (rest.length && (bills.length || gBase)) for (const d of bills.length ? bills : [gBase]) add('quantities', [d, n1, ...rest], `Compare the ${titleOf(d)} with ${notes.length} delivery notes`, 'The units of all delivery notes are added up.', { notes: true });
  else for (const n of notes) {
    const other = bills.length ? bills : gBase ? [gBase] : [];
    // "Date | Rice | Oil": the articles stand across, and the rows are added up like a log.
    const readable = itemsOf(n, (l) => l.kept ?? l.qtyDelivered ?? l.qty).some((x) => x.qty);
    for (const d of other) if (readable || !hasLog(d, n, docs)) add('quantities', [d, n], `Compare the ${titleOf(d)} with what was delivered`, d.type === 'invoice' ? 'Pay for the units that came.' : 'The delivery must match the deal.');
    if (!other.length) outside.push({ title: `The quantities in the ${titleOf(n)}`, why: 'No list of goods was read in the other documents, so there was nothing to compare with.' });
  }
  // A log that counts the things of the bill: tests for each week, visits for each building
  for (const l of docs) if (!copies.includes(l) && ['unknown', 'other', 'record', 'annex', 'delivery_note', 'people_list', 'letter', 'purchase_request', 'order'].includes(l.type)) for (const d of bills.length ? bills : gBase ? [gBase] : []) if (d !== l && hasLog(d, l, docs)) add('log', [d, l], `Compare the quantities in the ${titleOf(d)} with "${l.file}"`, 'The list counts the same things, so the numbers must be the same.');
  if (preset === 'pay' && bills.length && !notes.length && !tasks.some((t) => ['log', 'works'].includes(t.tool))) outside.push({ title: 'What was delivered', why: 'No delivery note was found in the folder.' });
  // "1,500 copies" in the text of the contract, of the bill and of the one delivery note
  if (notes.length === 1 && !copies.includes(notes[0])) for (const d of of('contract', 'purchase_order', 'order', 'invoice')) if (!copies.includes(d) && !(hasQty(d) && hasQty(notes[0])) && hasCounts(d, notes[0])) add('counts', [d, notes[0]], `Compare the number of units in the ${titleOf(d)} with the ${titleOf(notes[0])}`, 'The delivery must match the deal.', {}, 1);
  // "Received: 1 telescope, 6 microscopes" in a record: against the list of goods
  for (const d of of('record', 'delivery_note')) if (!hasQty(d) && !copies.includes(d)) { const t = goods.find((x) => x !== d && ['price_schedule', 'purchase_order', 'order', 'contract'].includes(x.type)) ?? (d.type === 'record' && bills.length === 1 && bills[0].sections.some((s) => s.kind === 'items' && s.at.qty >= 0) ? bills[0] : null) ?? (of('quote').length === 1 ? goods.find((x) => x !== d && x.type === 'quote') : null); if (t) add('textqty', [d, t], `Compare the quantities in the text of the ${titleOf(d)} with the table`, 'The number of units stands in a sentence and in a table.', {}, 1); }
  for (const d of of('contract', 'order', 'purchase_order')) if (!hasQty(d) && !copies.includes(d)) { const t = goods.find((x) => ['price_schedule', 'purchase_order'].includes(x.type)) ?? goods[0]; if (t && t !== d && t.type !== 'delivery_note') add('textqty', [d, t], `Compare the quantities in the text of the ${titleOf(d)} with the table`, 'A quantity in a sentence can differ from the table.'); }
  // "We will pick up the four speakers" in a letter about the order
  for (const d of of('letter')) { const t = goods.find((x) => ['price_schedule', 'purchase_order', 'order', 'contract'].includes(x.type)); if (t && !hasQty(d)) add('textqty', [d, t], `Compare the quantities in the ${titleOf(d)} with the table`, 'A letter can speak of another number of units.', {}, 2); }
  for (const d of of('contract', 'order', 'purchase_order')) if (itemsOf(d).some((x) => x.qty) && !copies.includes(d)) add('textqty', [d, d], `Compare the quantities in the text of the ${titleOf(d)} with its own table`, 'A quantity in a sentence can differ from the table.', {}, 1);

  const counted = docs.filter((d) => d.facts.some((f) => f.role === 'headcount' && (f.strong || (f.group && namesHere(d, f))) && f.value > 1 && !f.inGrid));
  const lists = docs.filter((d) => d.list.length);
  if (counted.length && lists.length) add('headcount', [...new Set([...counted, ...lists])], 'Compare the number of people with the list', 'The text gives a number of people, and the folder has a list of names.');
  else if (counted.length && preset !== 'languages') outside.push({ title: 'The number of people', why: 'The agent found no list of names that it could count.' });
  else if (lists.length && docs.some((d) => d.facts.some((f) => f.role === 'maybe_people'))) add('headcount', docs.filter((d) => d.list.length || d.facts.some((f) => f.role === 'maybe_people')), 'Compare the number of people with the list', 'The text gives a number that can mean people, and the folder has a list of names.');
  else if (lists.length && of('order', 'contract', 'purchase_order').length && preset !== 'languages') outside.push({ title: 'The number of people in the list', why: 'The other documents give no number of people that the agent could read.' });
  // Tickets, visas and rooms are paid for each person and each night.
  const own = docs.filter((d) => d.type !== 'policy' && !copies.includes(d));
  if (hasEach(own)) add('each', own.filter((d) => d.list.length || itemsOf(d).some((x) => x.qty) || d.facts.some((f) => f.role === 'headcount') || finalCount(d) || /hotel|فندق/i.test(d.passages.map((g) => g.text).join(' '))), 'Compare the rows for each person with the number of people', 'A ticket, a visa or a place in a course is paid for each person.');
  if (hasLoads(own)) add('loads', own, 'Compare the cartons, pallets and weights', 'All papers of one shipment must speak of one load.');
  if (hasTrip(own)) add('trip', own.filter((d) => d.facts.some((f) => f.type === 'date')), 'Compare the days of the trip with the nights of the hotel', 'The hotel, the tickets and the order speak of one trip.');
  const prose = lists.length ? docs.filter((d) => !lists.includes(d) && !copies.includes(d) && namesInProse(d, lists.flatMap((l) => l.list.flatMap((x) => x.rows))).length) : [];
  if (lists.length) add('names', [...lists, ...prose], lists.length > 1 || prose.length ? 'Compare the names in the lists' : 'Look for a name that stands twice', lists.length > 1 ? 'The same people must stand in every list, with one spelling.' : 'One person must stand in the list one time.');

  if (main && docs.length > 1 && (main.parties.length || titledNames(main).length)) add('parties', [main, ...docs.filter((d) => d !== main && d.type !== 'policy')], 'Compare the names of the parties', 'A wrong company name makes a document useless.');
  if (docs.some((d) => d.facts.some((f) => f.type === 'date'))) add('dates', docs.filter((d) => d.type !== 'policy' && d.facts.some((f) => f.type === 'date' || f.type === 'duration')), 'Check the dates', 'The start, the end, the delivery and the due date must fit together.');
  if (preset === 'sign' && papersGone(main, docs).length) add('annexes', [main, ...docs.filter((d) => d !== main)], `Look for the papers that the ${titleOf(main)} names`, 'An annex belongs to the contract. The person signs it, too.');
  if (docs.some((d) => d.refs.some((r) => r.strong)) && docs.filter((d) => d.number).length) add('references', docs.filter((d) => d.refs.length), 'Compare the document numbers', 'Every document must name the right contract or order.');
  for (const p of of('policy')) if (deal) add('policy', [p, deal, ...of('quote')].filter((d, i, l) => l.indexOf(d) === i), `Check the ${titleOf(deal)} against "${p.file}"`, 'The folder has a policy with limits.'); else outside.push({ title: `The rules in "${p.file}"`, why: 'There is no contract or order to check.' });
  for (const a of of('amendment')) if (base) add('amendment', [base, a], `Check that the amendment "${a.file}" fits the ${titleOf(base)}`, 'A change must start from the price in the contract.');
  const plain = docs.filter((d) => !HIDE_BLANKS.includes(d.type));
  if (plain.length) add('blanks', plain, 'Look for blank places', 'A blank can be filled in after the signature.');
  const two = [...docs.filter((d) => d.bilingual).map((d) => [d]), ...pairs];
  // The pairs come first: then the next step knows which values belong together. Without a model it is only a line for the sheet.
  for (const p of two) if (encoder) add('meaning', p, `Find the Arabic text for each clause of the ${titleOf(p[0])}`, 'A clause can move, get another number or be left out in one language. A small AI model on this computer pairs the clauses by their subject. Code compares the amounts in the next step.', {}, (W.meaning ?? 0) - (W.languages ?? 0) - 0.5);
  else add('meaning', p, `Compare the meaning of the clauses in the ${titleOf(p[0])}`, 'The agent compares amounts, dates and some key words, not the meaning. The sign sheet will say so.');

  // "Check the draft bill of lading. I want to approve it.": the goal says which paper it is about.
  const paper = preset === 'sign' && !of('contract', 'purchase_order', 'order').length ? paperOf(docs, goal.text) : null;
  if ((preset === 'languages' || goal.also === 'languages') && !two.length) missing.push({ key: 'need:languages', title: 'No document in two languages was found', detail: 'The goal needs a document in English and Arabic, or two files of one document.' });
  if (preset === 'pay' && !of('invoice').length && !asked.length && !of('payment_table').some((d) => d.label === 'payment certificate')) missing.push({ key: 'need:invoice', title: 'No invoice was found in the folder', detail: 'The goal needs an invoice.' });
  if (preset === 'pay' && of('invoice').length && !of('contract', 'purchase_order', 'order', 'quote').length) missing.push({ key: 'need:deal', title: 'No contract or order was found in the folder', detail: 'The invoice could not be compared with the deal.' });
  if (preset === 'sign' && docs.length && !of('contract', 'purchase_order', 'order', 'amendment', 'quote', 'letter', 'purchase_request').length && !paper) missing.push({ key: 'need:contract', title: 'No contract or order was found in the folder', detail: 'The agent did not find the document to sign.' });
  for (const d of of('unknown')) outside.push({ title: `What "${d.file}" is`, why: d.typeReason || 'Its title and its structure do not say what it is.' });
  if (preset === 'languages') outside.push({ title: 'Totals, dates and names between the documents', why: 'The goal is about the two languages. Choose "Ready to sign?" to check the whole folder.' });
  for (const d of docs) if (d.unread?.length) outside.push({ title: `${plural(d.unread.length, 'number')} in "${d.file}"`, why: 'A number with more than 15 digits is not compared.' });

  // What the text of the goal asks for
  const topic = (t) => Object.keys(PARTS).find((k) => PARTS[k].tools.includes(t.tool));
  const wanted = (t) => { const k = topic(t); return !(goal.avoid ?? []).includes(k) && (!goal.only?.length || goal.only.includes(k)); };
  const left = tasks.filter((t) => !wanted(t));
  if (left.length) outside.unshift({ title: `${plural(left.length, 'check')} of other parts`, why: `You asked for a part of the check. Left out: ${list([...new Set(left.map((t) => t.title[0].toLowerCase() + t.title.slice(1)))].slice(0, 6))}${left.length > 6 ? ' and more' : ''}.` });
  const kept = tasks.filter(wanted);

  // Saved rules that fit this folder. The step that a rule belongs to says so.
  const used = [];
  const use = (r, tools, how, short = 'is used here') => {
    const mine = kept.filter((t) => tools.includes(t.tool));
    if (!mine.length) return;
    used.push({ id: r.id, text: r.text, how });
    for (const t of mine) if (!t.rules?.includes(r.id)) { (t.rules ||= []).push(r.id); t.why += ` Your rule ${r.id} ${short}.`; }
  };
  const says = (name) => docs.some((d) => findText(d, name) || d.people.some((p) => p.name === name) || d.list.some((l) => l.rows.some((x) => x.name === name)));
  for (const r of rules) {
    const d = r.data;
    if (r === source) use(r, ['totals', 'invoice-sum'], base !== plain0 ? `the other documents are compared with the ${titleOf(base)}` : 'it answers when two totals differ', 'answers when two totals differ');
    else if (r.kind === 'source' && d.topic === 'amount') use(r, ['words', 'languages', 'own'], 'it answers when two amounts differ', 'answers when two amounts differ');
    else if (r.kind === 'date-order' && docs.some((x) => x.facts.some((f) => f.type === 'date' && f.ambiguous))) use(r, ['dates', 'languages'], `dates are read with the ${d.order === 'dmy' ? 'day' : 'month'} first`);
    else if (r.kind === 'same-name' && (says(d.a) || says(d.b))) use(r, ['names', 'parties'], 'the two spellings are taken as one name');
    else if (r.kind === 'policy-exception' && deal && exceptionFits(r, { rule: d.rule, a: d.value, supplier: deal.parties.find((p) => p.role === 'supplier' && p.lang !== 'ar')?.name ?? deal.parties.find((p) => p.role === 'supplier')?.name ?? null, where: deal.number?.code ?? deal.file })) use(r, ['policy'], 'the exception is known');
    else if (r.kind === 'dismiss' && d.where && docs.some((x) => d.where.split('|').includes(whereOf(x)))) used.push({ id: r.id, text: r.text, how: 'this point is not asked again' });
  }
  return { paper: paper?.file ?? null, tasks: kept.filter((t, i) => kept.findIndex((x) => x.key === t.key) === i).sort((a, b) => b.weight - a.weight), outside, missing, used };
}

// ---------- Re-plan ----------

// result -> { why, add: [task], drop: [{ key, why }] } or null
export function react(task, res, docs, plan) {
  const get = (n) => docs.find((d) => d.file === n);
  const add = [];
  const drop = [];
  const why = [];
  const amendments = docs.filter((d) => d.type === 'amendment');
  const has = (key) => plan.some((t) => t.key === key && t.state !== 'dropped') || add.some((t) => t.key === key);
  const push = (t) => { if (!has(t.key)) add.push(t); };
  const bad = res.findings.filter((f) => [STATUS.disagrees, STATUS.look].includes(f.status));

  if (task.tool === 'totals' && bad.length && res.data?.diff) {
    const [a, b] = task.files.map(get);
    if (amendments.length || (b.type === 'invoice' && res.higher)) {
      why.push(`The ${titleOf(b)} is ${res.higher ? 'higher' : 'lower'} than the ${titleOf(a)}. An amendment can explain this.`);
      push({ tool: 'find-amendment', key: `find-amendment:${a.file}|${b.file}`, title: 'Look for an amendment that explains the difference', why: 'The price can be changed by a later document.', files: [a.file, b.file, ...amendments.map((d) => d.file)], args: { parent: bad[0].key }, weight: 200 });
    }
  }
  // A letter or a note in the folder can explain a difference.
  // "with a 10% discount from the price list" stands in the contract itself.
  const listed = task.tool === 'quantities' && task.files.map(get).some((d) => d?.type === 'price_schedule');
  const letters = docs.filter((d) => !task.files.includes(d.file) && (isLetter(d) || docs.some((b) => billNames(b, d)) || (listed && ['contract', 'order', 'purchase_order'].includes(d.type) && d.facts.some((f) => f.type === 'percent') && OFF_LIST.test(low(d.passages.map((g) => g.text).join('\n'))))));
  // No amendment was found: the difference of the totals is still open, and a letter can explain it.
  const open = task.tool === 'find-amendment' && !res.findings.length && task.args.parent ? [{ key: task.args.parent, kind: 'total' }] : bad.filter((f) => ['price', 'quantity', 'total', 'date', 'term'].includes(f.kind));
  const rows = bad.filter((f) => ['price', 'quantity'].includes(f.kind));
  // The amendment is read first, the letters answer what is left.
  const child = task.tool === 'quantities' && rows.length && amendments.length && !task.args.amended && !task.files.some((f) => get(f)?.type === 'delivery_note');
  // "Delivery is charged at AED 500": the text of the order itself can explain a row.
  const own = task.tool === 'quantities' && rows.length ? task.files.map(get).filter((d) => d && !['invoice', 'delivery_note', 'amendment'].includes(d.type) && rows.some((f) => explainRow(f, [d], [], turned(f, docs))?.explainedBy)) : [];
  if (['totals', 'quantities', 'dates', 'terms', 'offers', 'find-amendment'].includes(task.tool) && (letters.length || own.length) && open.length && !child && !add.some((t) => t.tool === 'find-amendment')) {
    why.push(`${open.length === 1 ? 'One difference is' : `${open.length} differences are`} not explained yet. ${!letters.length ? `The text of "${own[0].file}" speaks` : letters.length === 1 ? `"${letters[0].file}" speaks` : `${letters.length} other files speak`} of a change.`);
    push({ tool: 'find-letter', key: `find-letter:${task.key}`, title: `Look in ${!letters.length ? `the text of "${own[0].file}"` : letters.length === 1 ? `"${letters[0].file}"` : `${letters.length} letters and notes`} for the new value`, why: 'A price, a quantity or a date can be changed by a letter.', files: [...task.files.slice(0, 2), ...letters.map((d) => d.file)], args: { parents: open.map((f) => f.key), letters: letters.map((d) => d.file) }, weight: 201 });
  }
  if (task.tool === 'languages' && task.files.length === 2 && res.findings.some((f) => f.status === STATUS.unchecked)) {
    const [a, b] = task.files.map(get);
    if (a && b && hasSaid(a, b)) {
      why.push('The clauses could not be put side by side, so the dates, the periods and the percents are compared by their meaning.');
      push({ tool: 'said', key: `said:${a.file}|${b.file}`, title: `Compare the terms in "${a.file}" and "${b.file}"`, why: 'The two files are one document in two languages.', files: [a.file, b.file], args: { pair: true }, weight: 199 });
    }
  }
  if (task.tool === 'headcount' && bad.length) for (const f of bad) {
    if (typeof f.data.count !== 'number' || docs.length < 3) continue;
    why.push('The text and the list give two numbers of people. Another document can show which one was meant.');
    push({ tool: 'support', key: `support:${f.key}`, title: 'Look for the number of people in a third place', why: 'If one of the two numbers stands in other documents too, it is easier to decide.', files: docs.filter((d) => d.type !== 'policy').map((d) => d.file), args: { parent: f.key, values: [f.data.names, f.data.count] }, weight: 197 });
  }
  if (child) {
    why.push('The goods are not the ones of the contract. An amendment can explain this.');
    push({ tool: 'quantities', key: `${task.key}+amendment`, title: `${task.title}, with the amendment`, why: 'The amendment can change the quantities.', files: [...task.files, ...amendments.map((d) => d.file)], args: { ...task.args, amended: true, child: true }, weight: 198 });
  }
  // Two values, and nothing says which one is right: look for a third place.
  for (const f of bad) {
    const total = f.kind === 'total' && res.data && (task.tool === 'find-amendment' || (task.tool === 'totals' && res.data.diff && !add.some((t) => t.tool === 'find-amendment')));
    if (!total && !['words', 'language-amount', 'own-total'].includes(f.kind)) continue;
    const [x, y] = f.kind === 'total' ? [f.data.amended ?? f.data.va, f.data.vb] : [f.data.a, f.data.b];
    if (typeof x !== 'number' || typeof y !== 'number') continue;
    const same = plan.concat(add).find((t) => t.tool === 'support' && t.state !== 'dropped' && t.args.values?.slice().sort().join() === [x, y].sort().join());
    if (same) { if (!same.args.also?.includes(f.key) && same.args.parent !== f.key) (same.args.also ||= []).push(f.key); continue; }
    why.push('Two values do not agree, and nothing says yet which one is right.');
    push({ tool: 'support', key: `support:${f.key}`, title: 'Look for the same amount in a third place', why: 'If one of the two values stands in other documents too, it is easier to decide.', files: docs.filter((d) => !['policy'].includes(d.type)).map((d) => d.file), args: { parent: f.key, values: [x, y] }, weight: 197 });
  }
  if (task.tool === 'languages' && task.files.length === 2 && res.findings.some((f) => f.key.startsWith('lang-pairs'))) {
    const [a, b] = task.files.map(get);
    if (totalsOf(a).length && totalsOf(b).length) { why.push('The clauses of the two files could not be paired. The totals can still be compared.'); push({ tool: 'totals', key: `totals:${a.file}|${b.file}`, title: 'Compare the totals of the two language files', why: 'The price must be one price in both languages.', files: [a.file, b.file], args: {}, weight: 196 }); }
  }
  if (task.tool === 'find-amendment' && res.data?.found && res.data.changes === false) {
    for (const t of plan) if (t.tool === 'find-amendment' && t.state === 'waiting') drop.push({ key: t.key, why: 'The amendment does not change the price.' });
    if (drop.length) why.push('The amendment does not change the price, so there is no need to look at it again.');
  }
  // The invoices were added up together: the question about each single one is answered.
  if (task.tool === 'invoice-sum' && res.agree) for (const t of plan) if (t.tool === 'totals' && t.state === 'waiting' && get(t.files[1])?.type === 'invoice') { drop.push({ key: t.key, why: 'This invoice is a part of the sum that agrees.' }); why.push('All invoices together are the price of the contract.'); }
  if (!add.length && !drop.length) return null;
  return { why: [...new Set(why)].join(' '), add, drop };
}

export const planText = (tasks, outside) => `${plural(tasks.length, 'check is', 'checks are')} planned.${outside.length ? ` Left out: ${list(outside.slice(0, 3).map((x) => x.title.replace(/^The /, 'the ')))}.` : ''}`;
