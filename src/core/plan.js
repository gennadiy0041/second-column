// Which checks does this folder need for this goal? The plan is a list of tasks with weights: the heaviest goes next.
// react() reads a result and adds or drops tasks.

import { low } from './normal.js';
import { totalsOf } from './facts.js';
import { titleOf, itemsOf, sameSupplier, hasTerms, STATUS } from './checks.js';
import { list, plural } from './say.js';

// ---------- Goal ----------

export const GOALS = {
  sign: { text: 'Ready to sign?', says: 'Every fact that stands in more than one document must agree, and the policy must allow the deal.' },
  pay: { text: 'Ready to pay?', says: 'The invoice must agree with the contract, with the changes to it and with what was delivered.' },
  languages: { text: 'Do both languages say the same?', says: 'Every clause must stand in both languages with the same amounts, dates and periods.' },
};
const GOAL_WORDS = [
  ['languages', /language|translat|bilingual|both texts|arabic (?:and|version|text)|english and arabic|say the same|لغت|ترجم/],
  ['pay', /\bpay\b|payment|paid|invoice|\bbill\b|دفع|سداد|فاتور/],
  ['sign', /sign|approve|contract|agreement|order|توقيع|وقع|عقد/],
];

export function readGoal(goal) {
  if (typeof goal === 'object' && goal?.preset in GOALS) return { preset: goal.preset, text: goal.text || GOALS[goal.preset].text, how: 'preset' };
  const text = String(goal ?? '').trim();
  if (text in GOALS) return { preset: text, text: GOALS[text].text, how: 'preset' };
  if (!text) return { preset: 'sign', text: GOALS.sign.text, how: 'default' };
  const t = low(text);
  for (const [p, re] of GOAL_WORDS) if (re.test(t)) return { preset: p, text, how: 'words', word: re.exec(t)[0] };
  return { preset: 'sign', text, how: 'default' };
}

// ---------- Which document is the base ----------

const BASE = ['contract', 'purchase_order', 'order', 'quote', 'price_schedule'];
const langOfDoc = (d) => { const n = { en: 0, ar: 0 }; for (const g of d.passages) if (n[g.lang] !== undefined) n[g.lang] += g.text.length; return n.ar > n.en * 3 ? 'ar' : n.en > n.ar * 3 ? 'en' : 'both'; };

export function translationPairs(docs) {
  const out = [];
  for (const a of docs) for (const b of docs) {
    if (a === b || a.type !== b.type || a.type === 'unknown' || langOfDoc(a) !== 'en' || langOfDoc(b) !== 'ar') continue;
    if (a.number && b.number && a.number.code !== b.number.code) continue;
    if (!out.some(([x, y]) => x === a || y === b)) out.push([a, b]);
  }
  return out;
}

export function mainDoc(docs, test = () => true) {
  for (const type of BASE) {
    const l = docs.filter((d) => d.type === type && test(d));
    if (l.length === 1) return l[0];
    if (l.length) {
      // The one that the other documents name most often; the English one before its translation.
      const named = (d) => docs.filter((x) => x !== d && d.number && x.refs.some((r) => r.code === d.number.code)).length;
      return l.sort((a, b) => named(b) - named(a) || (langOfDoc(a) === 'ar') - (langOfDoc(b) === 'ar'))[0];
    }
  }
  return null;
}

// ---------- Tasks ----------

const WEIGHT = {
  sign: { words: 100, languages: 96, own: 92, totals: 88, policy: 84, table: 80, terms: 76, parts: 78, quantities: 74, textqty: 73, headcount: 72, names: 70, parties: 60, dates: 56, references: 52, amendment: 50, blanks: 46, meaning: 20 },
  pay: { totals: 100, quantities: 96, table: 92, words: 88, references: 84, dates: 80, parties: 76, terms: 74, amendment: 72, own: 70, parts: 66, languages: 62, policy: 58, textqty: 54, headcount: 50, names: 46, blanks: 40, meaning: 10 },
  languages: { languages: 100, words: 90, meaning: 80 },
};

const hasQty = (d) => itemsOf(d).some((x) => x.qty || x.price);
const HIDE_BLANKS = ['quote', 'policy'];
const PAIRED = ['price_schedule', 'purchase_order', 'order', 'quote', 'invoice', 'payment_table', 'contract'];

// -> { tasks: [{ tool, key, title, why, files, args, weight }], outside: [{ title, why }], missing: [{ key, title, detail }] }
export function makePlan(docs, preset, { encoder = false } = {}) {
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
  const main = mainDoc(docs);
  const deal = mainDoc(docs.filter((d) => !copies.includes(d)));

  for (const d of docs) {
    if (d.type === 'policy') continue;
    const n = titleOf(d);
    if (d.facts.some((f) => f.form === 'both' || (f.form === 'words' && f.inWords && f.type === 'money'))) add('words', [d], `Compare figures and words in the ${n}`, 'An amount written in figures and in words must be one amount.', {}, d === main ? 0 : 1);
    if (d.bilingual) add('languages', [d], `Compare both languages of the ${n}`, 'The document stands in English and in Arabic. Often one language is updated and the other is not.');
    if (d.sections.some((s) => ['items', 'people'].includes(s.kind) && (s.lines.some((l) => l.amount) || s.sums.some((x) => x.qtyAt)))) add('table', [d], `Calculate the table of the ${n} again`, 'A total typed by hand can differ from its lines.', {}, d.type === 'quote' ? 2 : 0);
    if (d.facts.some((f) => f.type === 'money' && f.role === 'part' && f.pct && f.partOf !== 'penalty')) add('parts', [d], `Calculate the parts of the price in the ${n}`, 'A part of the price is given as a percent and as an amount.', { base: main && main !== d ? main.file : null });
    if (totalsOf(d).length > 1 && ['contract', 'purchase_order', 'order', 'quote', 'invoice'].includes(d.type)) add('own', [d], `Compare the totals inside the ${n}`, 'The total stands in more than one place of this document.');
  }
  for (const [a, b] of pairs) add('languages', [a, b], `Compare the English ${titleOf(a)} with the Arabic file`, 'The two files look like one document in two languages.');

  const base = mainDoc(docs.filter((d) => !copies.includes(d)), (d) => totalsOf(d).length > 0);
  if (base) {
    for (const d of of(...PAIRED)) {
      if (d === base || copies.includes(d) || d.type === base.type) continue;
      if (d.type === 'quote' && !sameSupplier(base, d)) { outside.push({ title: `The price in "${d.file}"`, why: 'This quotation is from another supplier, so its price does not have to agree with the contract.' }); continue; }
      if (!totalsOf(d).length && !d.sections.some((s) => s.kind === 'items' && s.lines.some((l) => l.amount))) { if (d.type !== 'price_schedule' || !hasQty(d)) outside.push({ title: `The total of the ${titleOf(d)}`, why: 'No total was found in this document.' }); continue; }
      add('totals', [base, d], `Compare the total of the ${titleOf(d)} with the ${titleOf(base)}`, d.type === 'invoice' ? 'The invoice must not ask for more than the deal says.' : 'Both documents give a price for one deal.', {}, { invoice: 0, price_schedule: 1, purchase_order: 2 }[d.type] ?? 3);
    }
  } else if (docs.some((d) => totalsOf(d).length) && docs.length > 1 && preset !== 'languages') outside.push({ title: 'The total price', why: 'No contract, order or quotation with a total was found.' });

  if (deal) for (const d of of(...PAIRED)) if (d !== deal && !copies.includes(d) && d.type !== deal.type && !(d.type === 'quote' && !sameSupplier(deal, d)) && hasTerms(deal, d)) add('terms', [deal, d], `Compare the terms of the ${titleOf(d)} with the ${titleOf(deal)}`, 'The VAT rate, the payment term and the warranty must be the same.', {}, d.type === 'invoice' ? 0 : 1);

  // Quantities: goods against goods, and the invoice against the delivery
  const goods = docs.filter((d) => hasQty(d) && !copies.includes(d) && ![...'policy amendment'.split(' ')].includes(d.type) && !(d.type === 'quote' && base && !sameSupplier(base, d)));
  const gBase = mainDoc(goods);
  const notes = of('delivery_note');
  const bills = goods.filter((d) => d.type === 'invoice');
  if (gBase) for (const d of goods) {
    if (d === gBase || d.type === 'delivery_note' || d.type === gBase.type) continue;
    add('quantities', [gBase, d], `Compare the goods in the ${titleOf(d)} with the ${titleOf(gBase)}`, 'The same goods must have the same quantity and price.', { mode: d.type === 'invoice' ? 'within' : 'equal' }, 2);
  }
  const [n1, ...rest] = notes;
  if (rest.length && (bills.length || gBase)) for (const d of bills.length ? bills : [gBase]) add('quantities', [d, n1, ...rest], `Compare the ${titleOf(d)} with ${notes.length} delivery notes`, 'The units of all delivery notes are added up.', { notes: true });
  else for (const n of notes) {
    const other = bills.length ? bills : gBase ? [gBase] : [];
    for (const d of other) add('quantities', [d, n], `Compare the ${titleOf(d)} with what was delivered`, d.type === 'invoice' ? 'Pay for the units that came.' : 'The delivery must match the deal.');
    if (!other.length) outside.push({ title: `The quantities in the ${titleOf(n)}`, why: 'No other document has a list of these goods.' });
  }
  if (preset === 'pay' && bills.length && !notes.length) outside.push({ title: 'What was delivered', why: 'There is no delivery note in the folder.' });
  for (const d of of('contract', 'order', 'purchase_order')) if (!hasQty(d) && !copies.includes(d)) { const t = goods.find((x) => ['price_schedule', 'purchase_order'].includes(x.type)) ?? goods[0]; if (t && t !== d && t.type !== 'delivery_note') add('textqty', [d, t], `Compare the quantities in the text of the ${titleOf(d)} with the table`, 'A quantity in a sentence can differ from the table.'); }

  const counted = docs.filter((d) => d.facts.some((f) => f.role === 'headcount' && f.strong && f.value > 1 && !f.inGrid));
  const lists = docs.filter((d) => d.list.length);
  if (counted.length && lists.length) add('headcount', [...new Set([...counted, ...lists])], 'Compare the number of people with the list', 'The text gives a number of people, and the folder has a list of names.');
  else if (counted.length && preset !== 'languages') outside.push({ title: 'The number of people', why: 'There is no list of names in the folder.' });
  if (lists.length) add('names', lists, lists.length > 1 ? 'Compare the names in the lists' : 'Look for a name that stands twice', lists.length > 1 ? 'The same people must stand in every list, with one spelling.' : 'One person must stand in the list one time.');

  if (main && docs.length > 1 && main.parties.length) add('parties', [main, ...docs.filter((d) => d !== main && d.type !== 'policy')], 'Compare the names of the parties', 'A wrong company name makes a document useless.');
  if (docs.some((d) => d.facts.some((f) => f.type === 'date'))) add('dates', docs.filter((d) => d.type !== 'policy' && d.facts.some((f) => f.type === 'date' || f.type === 'duration')), 'Check the dates', 'The start, the end, the delivery and the due date must fit together.');
  if (docs.some((d) => d.refs.some((r) => r.strong)) && docs.filter((d) => d.number).length) add('references', docs.filter((d) => d.refs.length), 'Compare the document numbers', 'Every document must name the right contract or order.');
  for (const p of of('policy')) if (deal) add('policy', [p, deal, ...of('quote')].filter((d, i, l) => l.indexOf(d) === i), `Check the ${titleOf(deal)} against "${p.file}"`, 'The folder has a policy with limits.'); else outside.push({ title: `The rules in "${p.file}"`, why: 'There is no contract or order to check.' });
  for (const a of of('amendment')) if (base) add('amendment', [base, a], `Check that the amendment "${a.file}" fits the ${titleOf(base)}`, 'A change must start from the price in the contract.');
  const plain = docs.filter((d) => !HIDE_BLANKS.includes(d.type));
  if (plain.length) add('blanks', plain, 'Look for blank places', 'A blank can be filled in after the signature.');
  const two = [...docs.filter((d) => d.bilingual).map((d) => [d]), ...pairs];
  for (const p of two) add('meaning', p, `Compare the meaning of the clauses in the ${titleOf(p[0])}`, encoder ? 'Numbers can agree while the sentences say different things.' : 'The sentence model is not loaded, so this will be noted as not checked.');

  if (preset === 'languages' && !two.length) missing.push({ key: 'need:languages', title: 'No document in two languages was found', detail: 'The goal needs a document in English and Arabic, or two files of one document.' });
  if (preset === 'pay' && !of('invoice').length) missing.push({ key: 'need:invoice', title: 'No invoice was found in the folder', detail: 'The goal needs an invoice.' });
  if (preset === 'pay' && of('invoice').length && !of('contract', 'purchase_order', 'order', 'quote').length) missing.push({ key: 'need:deal', title: 'No contract or order was found in the folder', detail: 'The invoice could not be compared with the deal.' });
  if (preset === 'sign' && docs.length && !of('contract', 'purchase_order', 'order', 'amendment', 'quote', 'letter').length) missing.push({ key: 'need:contract', title: 'No contract or order was found in the folder', detail: 'The agent did not find the document to sign.' });
  for (const d of of('unknown')) outside.push({ title: `What "${d.file}" is`, why: d.typeReason || 'Its title and its structure do not say what it is.' });
  if (preset === 'languages') outside.push({ title: 'Totals, dates and names between the documents', why: 'The goal is about the two languages. Choose "Ready to sign?" to check the whole folder.' });
  return { tasks: tasks.filter((t, i) => tasks.findIndex((x) => x.key === t.key) === i).sort((a, b) => b.weight - a.weight), outside, missing };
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
  if (task.tool === 'totals' && res.lower) {
    const bills = docs.filter((d) => d.type === 'invoice');
    if (bills.length > 1) { why.push(`There are ${bills.length} invoices, and each one is lower than the contract. Together they can be the price.`); push({ tool: 'invoice-sum', key: `invoice-sum:${task.files[0]}`, title: `Add up the ${bills.length} invoices`, why: 'The price can be paid in parts.', files: [task.files[0], ...bills.map((d) => d.file)], args: {}, weight: 199 }); }
  }
  if (task.tool === 'quantities' && res.higher && amendments.length && !task.args.amended && !task.files.some((f) => get(f)?.type === 'delivery_note')) {
    why.push('A quantity is higher than in the contract. An amendment can explain this.');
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
