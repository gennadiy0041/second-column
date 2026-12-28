import test from 'node:test';
import assert from 'node:assert/strict';
import { openDesk } from '../src/core/index.js';
import { openZip, repackZip } from '../src/core/zip.js';
import { FOLDERS } from './folders.js';

const NOW = '2027-01-03T10:00:00Z';
const NOT_CLEAN = ['faulty_mix', 'empty_folder_kinds'];
// A person who changes nothing: every point stays as it is.
const leave = (s, d) => (s.waiting.type === 'fix' ? d.approve(s, s.waiting.id, false) : d.answer(s, s.waiting.id, 'self'));
const check = async (goal, files) => { const d = openDesk({ files, now: NOW }); return d.run(d.start(goal), { decide: leave }); };
const load = async (name) => { const [goal, files] = FOLDERS[name]; return [goal, await Promise.all(files)]; };
const say = (l) => l.map((x) => `${x.kind} [${x.status}] ${x.title}`).join('\n');

test('folders without a mistake have no open point', async (t) => {
  for (const name of Object.keys(FOLDERS).filter((k) => !NOT_CLEAN.includes(k))) await t.test(name, async () => {
    const s = await check(...await load(name));
    assert.equal(say(s.sheet.open), '');
    assert.equal(s.sheet.verdict, 'ready');
    assert.ok(s.sheet.checked.length >= 1, 'the sheet names what was checked');
  });
});

test('a folder with four planted mistakes shows these four', async () => {
  const s = await check(...await load('faulty_mix'));
  assert.deepEqual(s.sheet.open.map((x) => x.kind).sort(), ['blank', 'date', 'reference', 'words']);
});

test('a folder without a contract is not ready', async () => {
  const s = await check(...await load('empty_folder_kinds'));
  assert.equal(s.sheet.verdict, 'not ready');
  assert.deepEqual(s.sheet.open.map((x) => x.status), ['not found']);
});

const x = (a) => `<w:t xml:space="preserve">${a}</w:t>`;
// [folder, file, text, text with a mistake, kind of the finding]
const MISTAKES = [
  ['clean_service', 'Service agreement', '222,000.00', '220,000.00', /total|words/],
  ['clean_service', 'Service agreement', 'eighteen thousand five hundred', 'eighteen thousand fifty', /words/],
  ['clean_service', 'Service agreement', '31 January 2028', '31 January 2027', /date/],
  ['clean_service', 'Quote', '11,100.00', '11,000.00', /arithmetic/],
  ['clean_service', 'Service agreement', 'Bright Lane Cleaning Services LLC', 'Bright Line Cleaning Services LLC', /party/],
  ['clean_invoice_stage', 'Invoice 2', '77-B', '77-D', /reference/],
  ['clean_invoice_stage', 'Invoice 2', '625,000.00', '652,000.00', /total|arithmetic/],
  ['clean_invoice_stage', 'Contract', 'USD 312,500', 'USD 321,500', /part/],
  ['clean_invoice_stage', 'Invoice 2', '13 January 2027', '31 January 2027', /due/],
  ['clean_invoice_stage', 'Contract', 'One Million Two Hundred Fifty Thousand', 'One Million Two Hundred Fifteen Thousand', /words/],
  ['clean_euro', 'Delivery', '<w:t xml:space="preserve">15</w:t>', '<w:t xml:space="preserve">13</w:t>', /delivery/],
  ['clean_euro', 'Rechnung', '32,90', '39,20', /price|arithmetic/],
  ['clean_euro', 'Rechnung', '4500123', '4500132', /reference/],
  ['clean_euro', 'Rechnung', 'Alder Pumps Oy', 'Alder Pump Oy', /party/],
  ['two_invoices', 'Inv2', 'No. T-19', 'No. T-91', /reference/],
  ['two_invoices', 'Inv2', '7,500.00', '7,050.00', /arithmetic/],
  ['two_invoices', 'Inv2', '50,000.00', '55,000.00', /total|arithmetic/],
  ['names_clean', 'Order', '5 (five)', '6 (six)', /headcount/],
  ['names_clean', 'Order', '5 (five)', '5 (six)', /words/],
  ['headcount_cancelled', 'Order', 'eight employees', 'nine employees', /headcount/],
  ['arabic_only', 'عقد', 'خمسة وسبعون', 'سبعة وخمسون', /words/],
  ['arabic_only', 'عقد', '١٥٬٠٠٠', '١٧٬٠٠٠', /part|total/],
  ['arabic_only', 'فاتورة', '12/2027', '21/2027', /reference/],
  ['arabic_only', 'فاتورة', 'النخيل', 'النخل', /party/],
  ['thousands', 'Agreement', '1.2 million', '1.3 million', /total/],
  ['discount_ship', 'Tax invoice', '18 March 2027', '18 April 2027', /due|date/],
  ['discount_ship', 'PO', 'Ninety Only', 'Nineteen Only', /words/],
  ['discount_ship', 'Tax invoice', '<w:t xml:space="preserve">12</w:t>', '<w:t xml:space="preserve">14</w:t>', /quantity|delivery/],
  ['discount_ship', 'GRN', '<w:t xml:space="preserve">40</w:t></w:r></w:p></w:tc></w:tr>', '<w:t xml:space="preserve">38</w:t></w:r></w:p></w:tc></w:tr>', /delivery/],
  ['two_files', 'Contract AR', '14 مصعد', '41 مصعد', /language/],
  ['two_files', 'Contract AR', '4 ساعات', '6 ساعات', /language/],
  ['two_files', 'Contract AR', '31 مارس 2028', '31 مايو 2028', /language/],
  ['two_files', 'Contract AR', 'أربعة وثمانون', 'ثمانية وأربعون', /words|language/],
  ['two_files', 'Contract EN', '</w:p><w:sectPr/>', '</w:p><w:p><w:r><w:t>6. The Client pays a penalty of 2% for a late payment of the yearly price.</w:t></w:r></w:p><w:sectPr/>', /clause/],
  ['lease', 'Lease', 'Sixty Thousand', 'Sixteen Thousand', /words/],
  ['lease', 'Lease', '31/01/2028', '31/01/2027', /date/],
  ['groups', 'Приказ', 'Send 12 students', 'Send 13 students', /headcount/],
  ['kzt', 'Contract', '8 750 000', '8 570 000', /part/],
  ['kzt', 'Estimate', '12 500 000', '12 050 000', /arithmetic|total/],
  ['incl_excl', 'Price schedule', '60,000', '66,000', /arithmetic/],
  ['incl_excl', 'Agreement', '210,000', '201,000', /total/],
  ['incl_excl', 'Agreement', '10 August 2027', '10 April 2027', /date/],
  ['milestones', 'Contract', '144,000', '114,000', /arithmetic|total/],
  ['milestones', 'Quote 3', 'QUOTATION', 'LETTER', /policy/],
  ['milestones', 'Contract', 'AED 480,000 plus', 'AED 408,000 plus', /total/],
  ['retention_inv', 'Progress', '14 January 2027', '30 December 2026', /due/],
  ['retention_inv', 'Progress', '(30,000.00)', '(3,000.00)', /arithmetic/],
  ['extend', 'Addendum', 'LA-4', 'LA-14', /reference/],
  ['alternate', 'Order', 'ستة طلاب', 'سبعة طلاب', /language/],
  ['alternate', 'Order', '2,500 درهم', '2,050 درهم', /language/],
  ['supervisors', 'Order 77', '9 (nine) students', '8 (eight) students', /headcount/],
  ['supervisors', 'Order 77', '9 (nine)', '9 (eight)', /words/],
  ['supervisors', 'Invitation', '14 March', '4 March', /date/],
  ['translit', 'Order', x('Yousef Haddad'), x('Youssef Hadad'), /name/],
  ['translit', 'Insurance', 'S-1003', 'S-1008', /name-id/],
  ['translit', 'Order', 'three students', 'four students', /headcount/],
  ['amend_chain', 'Purchase order', '105,000.00</w:t></w:r></w:p></w:tc></w:tr></w:tbl>', '115,000.00</w:t></w:r></w:p></w:tc></w:tr></w:tbl>', /total|arith/],
  ['amend_chain', 'Purchase order', '15 April 2027', '25 April 2027', /date/],
  ['amend_chain', 'Purchase order', 'SA-200', 'SA-220', /reference/],
  ['amend_chain', 'Contract', 'ninety thousand', 'nineteen thousand', /words/],
  ['amend_chain', 'Purchase order', x('700'), x('600'), /quantity|arith/],
  ['two_deliveries', 'DN-2', x('8'), x('6'), /delivery/],
  ['two_deliveries', 'DN-1', x('20'), x('18'), /delivery/],
  ['two_deliveries', 'Invoice', '350.00', '380.00', /price|arith/],
  ['two_deliveries', 'Invoice', '57,750.00', '57,570.00', /arith|total/],
  ['bilingual_table', 'Agreement', '10 أسابيع', '12 أسبوعاً', /language/],
  ['bilingual_table', 'Agreement', 'خمسة وسبعون ألف', 'خمسة وستون ألف', /words|language/],
  ['bilingual_table', 'Agreement', '3 تقارير', '4 تقارير', /language/],
  ['bilingual_table', 'Agreement', 'ثلاثون (30) يوماً', 'ستون (60) يوماً', /language/],
  ['phones', 'Contract', '31 January 2028', '31 January 2027', /date/],
  ['phones', 'Annex 1', '2027/18', '2027/81', /reference/],
  ['phones', 'Annex 1', x('24'), x('26'), /quantity|arith/],
  ['quote_other_currency', 'Contract', '40% in advance (EUR 25,600)', '40% in advance (EUR 26,500)', /part/],
  ['quote_other_currency', 'Policy', '50%', '30%', /policy/],
  ['quote_other_currency', 'Offer', '64 000,00', '66 000,00', /arith|total/],
  ['quote_other_currency', 'Policy', 'EUR 100,000', 'EUR 50,000', /policy/],
  ['ar_invoice_table', 'فاتورة', x('150'), x('170'), /quantity|delivery|arith/],
  ['ar_invoice_table', 'فاتورة', '3,517.50', '3,571.50', /arith|total/],
  ['ar_invoice_table', 'إذن', x('200'), x('180'), /delivery/],
  ['ar_invoice_table', 'أمر شراء', 'وسبعة عشر', 'وسبعة وعشرون', /words/],
  ['ar_invoice_table', 'فاتورة', '5-2027', '6-2027', /reference/],
  ['monthly', 'Offer', '324,000', '342,000', /total/],
  ['monthly', 'Contract', '30 April 2028', '30 April 2029', /date/],
  ['monthly', 'Contract', 'AED 324,000', 'AED 342,000', /total|part|arith/],
  ['warranty_terms', 'Quotation', '2 years', '1 year', /term/],
  ['warranty_terms', 'Quotation', 'AED 156,000', 'AED 165,000', /total|own/],
  ['warranty_terms', 'Contract', 'two forklifts', 'three forklifts', /quantity/],
  ['warranty_terms', 'Contract', 'fifty-six', 'sixty-five', /words/],
  ['advance_deducted', 'Final invoice', '60 480.00', '64 080.00', /arith/],
  ['advance_deducted', 'Packing', x('1200'), x('1190'), /delivery|arith/],
  ['approvals', 'Contract', '30% (AED 18,750)', '35% (AED 21,875)', /policy/],
  ['approvals', 'Quotation', '62,500.00', '65,200.00', /total|arith/],
  ['arabic_amend', 'PO', '132,000', '135,000', /total|arith/],
  ['arabic_amend', 'العقد', 'مائة وعشرون', 'مائة وثلاثون', /words/],
  ['arabic_amend', 'العقد', '30,000 درهم', '36,000 درهم', /part/],
  ['event', 'Contract', 'AED 27,000', 'AED 72,000', /part/],
  ['event', 'Menu', '45,000', '54,000', /total|arith/],
  ['options', 'Contract', '40 panels', '44 panels', /quantity/],
  ['options', 'Contract', 'NS-300: 40', 'NS-330: 40', /reference/],
  ['options', 'Contract', 'forty-two', 'twenty-four', /words/],
];

test('one mistake put into a clean folder is found', async (t) => {
  for (const [name, file, from, to, want] of MISTAKES) await t.test(`${name}: ${from.replace(/<[^>]+>/g, '')} -> ${to.replace(/<[^>]+>/g, '').slice(0, 60)}`, async () => {
    const [goal, files] = await load(name);
    const i = files.findIndex((f) => f.name.startsWith(file));
    const z = await openZip(files[i].bytes);
    const xml = await z.text('word/document.xml');
    assert.ok(xml.includes(from), 'the text is in the file');
    files[i] = { name: files[i].name, bytes: await repackZip(z, { 'word/document.xml': xml.replace(from, to) }) };
    const s = await check(goal, files);
    assert.equal(s.sheet.verdict, 'not ready');
    assert.ok(s.sheet.open.some((f) => want.test(f.kind)), say(s.sheet.open) || 'no open point');
    for (const f of s.sheet.open) if (f.kind !== 'document') assert.ok(f.evidence.length && f.evidence.every((e) => e.quote), `a finding without a quote: ${f.title}`);
  });
});
