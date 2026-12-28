// General causes of misses and false alarms that the first measurement of version 1388086 named.
// The folders are new. No folder of the measured set was opened to write them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { xlsx, esc } from './helpers.js';
import { go, contract, invoice, D, T } from './desk.js';

const clean = (r) => { assert.deepEqual(r.open, []); assert.equal(r.verdict, 'ready'); };
const sheet = async (name, rows) => ({ name, bytes: await xlsx(rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => (v === '' ? '' : `<c r="${String.fromCharCode(65 + c)}${i + 1}" ${typeof v === 'number' ? `><v>${v}</v>` : `t="inlineStr"><is><t>${esc(v)}</t></is>`}</c>`)).join('')}</row>`).join('')) });
// Each case: [name, folder without a mistake, folder with one, the kind of the mistake or a pattern, goal]
const cases = (list) => list.forEach(([name, good, bad, what, goal = 'sign']) => test(name, async (t) => {
  if (good) await t.test('clean', async () => clean(await go(good(), goal)));
  if (bad) await t.test('with a mistake', async () => { const r = await go(bad(), goal); assert.ok(what instanceof RegExp ? r.has(what) : r.kinds.includes(what), r.open.join('\n') || 'no open point'); });
}));

const offer = (price = 'AED 18,000') => D('Offer.docx', 'Nadd Tools LLC', { b: 'QUOTATION No. NT-61' }, 'Date: 3 January 2027', 'To: Lamar Trading LLC', `We offer six workshop heaters for ${price} in total, delivery included.`);
const form = (who) => D('Form.docx', { b: 'APPROVAL FORM' }, 'Date: 6 January 2027', 'Purchase: six workshop heaters', 'Quotation: NT-61', `Approved by: ${who}`);
const order = (rows, o = {}) => D('Order.docx', { b: `PURCHASE ORDER No. ${o.no ?? 'PO-88'}` }, 'Date: 4 January 2027', 'Supplier: Nadd Tools LLC', 'Buyer: Lamar Trading LLC', ...(o.more ?? []), rows);
const goods = [['Description', 'Qty', 'Unit price', 'Amount'], ['Heater H-2', '6', '3,000.00', '18,000.00'], ['Total', '', '', 'AED 18,000.00']];

cases([
  ['approval limits in lines of text', () => [offer('AED 9,000'), form('Rana Aziz, head of department'), D('Rules.docx', { b: 'APPROVAL RULES' }, 'Up to AED 10,000: the head of department', 'Up to AED 50,000: the finance director', 'Above AED 50,000: the general manager')],
    () => [offer(), form('Rana Aziz, head of department'), D('Rules.docx', { b: 'APPROVAL RULES' }, 'Up to AED 10,000: the head of department', 'Up to AED 50,000: the finance director', 'Above AED 50,000: the general manager')], 'policy'],
  ['approval limits in Arabic', () => [offer('AED 9,000'), form('رنا عزيز، رئيس القسم'), D('Rules.docx', { b: 'لائحة المشتريات' }, 'حتى 10,000 درهم: رئيس القسم', 'حتى 50,000 درهم: المدير المالي', 'أكثر من 50,000 درهم: المدير العام')],
    () => [offer(), form('رنا عزيز، رئيس القسم'), D('Rules.docx', { b: 'لائحة المشتريات' }, 'حتى 10,000 درهم: رئيس القسم', 'حتى 50,000 درهم: المدير المالي', 'أكثر من 50,000 درهم: المدير العام')], 'policy'],
  ['approval limits in a spreadsheet', () => [offer('AED 9,000'), form('Rana Aziz, head of department'), sheet('Limits.xlsx', [['Purchase limits'], ['Who may approve', 'Purchase up to (AED)'], ['Head of department', 10000], ['Finance director', 50000]])],
    () => [offer(), form('Rana Aziz, head of department'), sheet('Limits.xlsx', [['Purchase limits'], ['Who may approve', 'Purchase up to (AED)'], ['Head of department', 10000], ['Finance director', 50000]])], 'policy'],
  ['the number of a purchase request', () => [D('Request.docx', { b: 'PURCHASE REQUEST No. PR-204' }, 'Date: 2 January 2027', 'Items: 6 heaters'), order(goods, { more: ['Purchase request No. PR-204'] })],
    () => [D('Request.docx', { b: 'PURCHASE REQUEST No. PR-204' }, 'Date: 2 January 2027', 'Items: 6 heaters'), order(goods, { more: ['Purchase request No. PR-240'] })], 'reference'],
  ['the delivery note number in a cell of the invoice', ...['DN-317', 'DN-371'].map((n) => () => [order(goods), T('delivery.csv', 'Delivery note;DN-317\nDate;20 January 2027\nOrder;PO-88\nDescription;Qty\nHeater H-2;6'),
    D('Invoice.docx', { b: 'INVOICE No. 5140' }, [['Invoice date', '22 January 2027'], ['Purchase order', 'PO-88'], ['Delivery note', n]], 'Supplier: Nadd Tools LLC', goods)]), 'reference', 'pay'],
  ['names in the sentences of a memo', ...['four (4)', 'five (5)'].map((n) => () => [D('Order.docx', { b: 'ORDER No. 45' }, `1. To send ${n} employees to the training.`), D('Memo.docx', { b: 'MEMO' }, 'To Order No. 45', 'The following employees go to the training: Omar Haddad, Lina Saab, Karim Nasser and Dana Rizk.')]), 'headcount'],
  ['a list of people with hours and money', ...['four (4)', 'three (3)'].map((n) => () => [D('Order.docx', { b: 'ORDER No. 45' }, `1. To pay ${n} teachers for extra hours.`), D('List.docx', { b: 'Annex 1 to Order No. 45' }, [['No', 'Name', 'Hours', 'Rate', 'Amount'], ['1', 'Omar Haddad', '10', '80.00', '800.00'], ['2', 'Lina Saab', '5', '80.00', '400.00'], ['3', 'Karim Nasser', '10', '80.00', '800.00'], ['4', 'Dana Rizk', '10', '80.00', '800.00'], ['', 'Total', '35', '', '2,800.00']])]), 'headcount'],
  ['goods that are needed before the date of the form', ...['20 January 2027', '2 January 2027'].map((d) => () => [D('Request.docx', { b: 'PURCHASE REQUEST No. PR-204' }, 'Date: 5 January 2027', `Goods needed by: ${d}`, 'Items: 6 heaters'), order(goods, { more: ['Purchase request No. PR-204'] })]), 'date'],
  ['a wrong quotation number, with two quotations in the folder', ...['NT-61', 'NT-16'].map((n) => () => [offer(), D('Offer 2.docx', 'Sarab Heating LLC', { b: 'QUOTATION No. SH-9' }, 'Date: 3 January 2027', 'To: Lamar Trading LLC', 'We offer six workshop heaters for AED 19,500 in total.'), order(goods, { more: [`Quotation No. ${n}`] })]), 'reference'],
  ['a due date against the payment term of the contract', ...['4 April 2027', '14 March 2027'].map((d) => () => [contract(), D('Invoice.docx', { b: 'INVOICE No. 700' }, 'Invoice date: 5 March 2027', `Due date: ${d}`, 'Contract No. QR-31', 'Supplier: Nadd Tools LLC', 'Payment is due 30 days after the invoice date.', [['Description', 'Qty', 'Unit price', 'Amount'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Total', '', '', 'AED 25,000.00']])]), 'due', 'pay'],
]);

test('two languages in two files: only one side numbers the parts of a clause', async () => {
  const en = D('Contract EN.docx', { b: 'CONTRACT No. QR-31' }, '1. Price', '1.1 The total contract price is AED 25,000.', '1.2 The price includes the delivery.', '2. Payment', '2.1 The Buyer pays within 30 days after the delivery.', '2.2 The invoice names the contract number.', '3. Warranty', '3.1 The warranty is 24 months.');
  const ar = (days) => D('Contract AR.docx', { b: 'عقد رقم QR-31' }, '1. الثمن', 'القيمة الإجمالية للعقد هي 25,000 درهم.', 'يشمل الثمن التسليم.', '2. الدفع', `يدفع المشتري خلال ${days} يوماً من التسليم.`, 'تذكر الفاتورة رقم العقد.', '3. الضمان', 'مدة الضمان 24 شهراً.');
  clean(await go([en, ar(30)], 'languages'));
  assert.ok((await go([en, ar(60)], 'languages')).has(/30 days.*60 days/));
});

test('a clause that one language lost', async (t) => {
  const rows = (cut) => [['English', 'العربية'], ['1. The total contract price is AED 25,000.', '١. القيمة الإجمالية للعقد هي 25,000 درهم.'], ['2. The Buyer pays within 30 days after the delivery.', '٢. يدفع المشتري خلال 30 يوماً من التسليم.'], ...cut, ['4. The warranty is 24 months.', '٤. مدة الضمان 24 شهراً.']];
  await t.test('an empty Arabic cell', async () => assert.ok((await go([D('Contract.docx', { b: 'CONTRACT No. QR-31 / عقد رقم QR-31' }, rows([['The Supplier pays a penalty of 0.5% for each week of delay.', '']]))])).kinds.includes('clause-alone')));
  await t.test('the later clauses have other numbers', async () => {
    const en = D('EN.docx', { b: 'CONTRACT No. QR-31' }, '1. The total contract price is AED 25,000.', '2. The Buyer pays within 30 days after the delivery.', '3. The Supplier pays a penalty of 0.5% for each week of delay.', '4. The warranty is 24 months.', '5. The goods are delivered by 1 March 2027.');
    const ar = D('AR.docx', { b: 'عقد رقم QR-31' }, '1. القيمة الإجمالية للعقد هي 25,000 درهم.', '2. يدفع المشتري خلال 30 يوماً من التسليم.', '3. مدة الضمان 24 شهراً.', '4. يتم تسليم البضاعة في موعد أقصاه 1 مارس 2027م.');
    const r = await go([en, ar], 'languages');
    assert.equal(r.open.length, 1, r.open.join('\n'));
    assert.ok(r.has(/penalty/));
  });
});

const bill = (rows, o = {}) => invoice('700', { ...o, rows });
cases([
  ['the numbers of a second bidder and of a second delivery', () => [offer(), T('Letter.txt', 'From: Sarab Heating LLC\nTo: Lamar Trading LLC\nDate: 4 January 2027\nSubject: Our quotation No. SH-9\n\nThank you for your request. We cannot offer the heaters this month.'), order(goods, { more: ['Quotation No. NT-61'] })], null, null],
  ['a contract and its annex', () => [contract({ no: '31' }), D('Letter.docx', { b: 'خطاب' }, 'التاريخ: 6 يناير 2027', 'نشير إلى العقد رقم 31 وملحقه رقم 1.')], null, null],
  ['two deliveries, one of them in a text file', ...[2, 1].map((n) => () => [order(goods), D('Note 1.docx', { b: 'DELIVERY NOTE No. 11' }, 'Order No. PO-88', 'Date: 20 January 2027', [['Description', 'Qty'], ['Heater H-2', '4']]), T('note 2.txt', `DELIVERY NOTE No. 12\nOrder No. PO-88\nDate: 24 January 2027\nHeater H-2: ${n} pcs`),
    D('Invoice.docx', { b: 'INVOICE No. 5140' }, 'Date: 26 January 2027', 'Purchase order No. PO-88', 'Supplier: Nadd Tools LLC', goods)]), 'delivery', 'pay'],
  ['rows "Net" and "Gross" are sums, not goods', ...['1,250.00', '1,520.00'].map((v) => () => [contract(), bill([['Description', 'Qty', 'Unit price', 'Amount'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Net', '', '', '25,000.00'], ['VAT 5%', '', '', v], ['Gross', '', '', v === '1,250.00' ? 'AED 26,250.00' : 'AED 26,520.00']])]), 'arithmetic', 'pay'],
  ['an optional row is not a part of the total', () => [D('Offer.docx', 'Nadd Tools LLC', { b: 'QUOTATION No. NT-61' }, 'To: Lamar Trading LLC', [['Description', 'Qty', 'Unit price', 'Amount'], ['Heater H-2', '6', '3,000.00', '18,000.00'], ['Stand (optional, not included in the total)', '6', '200.00', '1,200.00'], ['Total', '', '', 'AED 18,000.00']])], null, null],
  ['people who are not counted', ...['three (3)', 'four (4)'].map((n) => () => [D('Order.docx', { b: 'ORDER No. 45' }, `1. To send ${n} students to the summer school.`), D('List.docx', { b: 'Annex 1 to Order No. 45' }, [['No', 'Name', 'Note'], ['1', 'Omar Haddad', ''], ['2', 'Lina Saab', ''], ['3', 'Karim Nasser', ''], ['', 'Accompanying staff', ''], ['1', 'Dana Rizk', 'supervisor']])]), 'headcount'],
  ['a list in two tables', ...['five (5)', 'three (3)'].map((n) => () => [D('Order.docx', { b: 'ORDER No. 45' }, `1. To send ${n} students to the summer school.`), D('List.docx', { b: 'Annex 1 to Order No. 45' }, 'Group A', [['No', 'Name'], ['1', 'Omar Haddad'], ['2', 'Lina Saab'], ['3', 'Karim Nasser']], 'Group B', [['No', 'Name'], ['4', 'Dana Rizk'], ['5', 'Paul Green']])]), 'headcount'],
  ['a monthly price and an invoice for three months', ...[['12,000.00', '3'], ['15,000.00', '3']].map(([v, m]) => () => [D('Contract.docx', { b: 'SERVICE CONTRACT No. QR-31' }, 'Date: 5 January 2027', 'Supplier: Nadd Tools LLC', 'Buyer: Lamar Trading LLC', '1. The Supplier cleans the workshop.', '2. The price is AED 4,000 per month.'),
    D('Invoice.docx', { b: 'INVOICE No. 700' }, 'Date: 5 May 2027', 'Contract No. QR-31', 'Supplier: Nadd Tools LLC', [['Description', 'Amount'], [`Cleaning, ${m} months, February to April 2027`, v], ['Total', `AED ${v}`]])]), 'total', 'pay'],
  ['a discount that the order gives', ...['17,640.00', '17,460.00'].map((v) => () => [order(goods, { more: ['A discount of 2% is taken off the total for payment in 10 days.'] }), D('Invoice.docx', { b: 'INVOICE No. 700' }, 'Date: 26 January 2027', 'Purchase order No. PO-88', 'Supplier: Nadd Tools LLC', [['Description', 'Qty', 'Unit price', 'Amount'], ['Heater H-2', '6', '3,000.00', '18,000.00'], ['Discount 2%', '', '', v === '17,640.00' ? '-360.00' : '-540.00'], ['Total', '', '', `AED ${v}`]])]), /./, 'pay'],
  ['words that give the sum with VAT', ...['twenty-six thousand two hundred and fifty', 'twenty-six thousand five hundred and twenty'].map((w) => () => [contract({ price: `AED 25,000 plus VAT 5% (AED 1,250), in total AED 26,250 (${w} dirhams)` })]), /./],
]);
