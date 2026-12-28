// The second repair: a program that cries wolf on a correct folder is not used. Every cause has clean folders that must
// be ready and folders with one mistake that must stay open. All folders are invented for this file, no folder of a
// measured set was copied. Notes are allowed on a clean folder, open points are not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { xlsx, esc } from './helpers.js';
import { go, contract, invoice, policy, two, D, T } from './desk.js';

const clean = (r) => { assert.deepEqual(r.open, []); assert.equal(r.verdict, 'ready'); };
const sheet = async (name, rows) => ({ name, bytes: await xlsx(rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => (v === '' ? '' : `<c r="${String.fromCharCode(65 + c)}${i + 1}" ${typeof v === 'number' ? `><v>${v}</v>` : `t="inlineStr"><is><t>${esc(v)}</t></is>`}</c>`)).join('')}</row>`).join('')) });
// [name, folder, null | what must be open, goal]
const run = (cause, list) => test(cause, async (t) => {
  for (const [name, files, bad = null, goal = 'sign'] of list) await t.test(name, async () => {
    const r = await go(await Promise.all(files()), goal);
    if (!bad) return clean(r);
    assert.equal(r.verdict, 'not ready');
    assert.ok(bad instanceof RegExp ? r.has(bad) : r.kinds.includes(bad), `not open: ${bad}\n${r.open.join('\n') || 'no open point'}`);
  });
});

// ---------- 1. A list, a record or a payment sheet is not a second version ----------

const camp = (n = 'three (3)', more = []) => D('Order 58.docx', { b: 'ORDER No. 58/C' }, 'Date: 4 March 2027', `1. To send ${n} employees to the safety camp from 10 May 2027 to 12 May 2027.`, '2. The allowance is AED 1,200 in total.', ...more);
const campers = [['No', 'Name', 'Days', 'Per day, AED', 'AED'], ['1', 'Dana Murad', '2', '200', '400'], ['2', 'Sami Qasem', '2', '200', '400'], ['3', 'Huda Nasser', '2', '200', '400'], ['Total', '', '', '', '1,200']];
const service = (o = {}) => D('Contract.docx', { b: 'SERVICE CONTRACT No. GS-90' }, 'Date: 3 February 2027', 'Client: Lamar Trading LLC', 'Contractor: Nadd Tools LLC', '1. The Contractor services 6 lifts.', `2. The contract price is ${o.price ?? 'AED 30,000'}, excluding VAT.`, '3. The work is completed by 30 April 2027.');
const amer = (n = 'ثلاثة (3)') => D('قرار.docx', { b: 'قرار إداري رقم 58/ج' }, 'التاريخ: 4 مارس 2027', `1. إيفاد ${n} موظفين إلى الدورة التدريبية من 10 مايو 2027 إلى 12 مايو 2027.`, '2. قيمة البدل الإجمالية 1,200 درهم.');
const amerList = [['م', 'الاسم', 'الوظيفة'], ['1', 'دانة مراد', 'محاسبة'], ['2', 'سامي قاسم', 'فني'], ['3', 'هدى ناصر', 'مهندسة']];
run('papers that name the number of the order', [
  ['a payment sheet under the order', () => [camp(), D('Pay.docx', { b: 'Allowances under Order No. 58/C' }, campers)]],
  ['a list to the order as a table file', () => [camp(), T('list.csv', 'Travel list;May 2027\nOrder;58/C\nNo;Name;Room\n1;Dana Murad;12\n2;Sami Qasem;14\n3;Huda Nasser;15')]],
  ['a record of work under a contract', () => [service(), D('Record.docx', { b: 'Work completion report' }, 'Contract No. GS-90', 'Date: 28 April 2027', 'The Contractor serviced 6 lifts. The Client has no remarks.')]],
  ['Arabic list with "attached to the order"', () => [amer(), D('كشف.docx', { b: 'كشف المشاركين، مرفق بالقرار رقم 58/ج' }, amerList)]],
  ['Arabic record of work', () => [D('عقد.docx', { b: 'عقد صيانة رقم GS-90' }, 'التاريخ: 3 فبراير 2027', 'العميل: شركة لمار للتجارة', 'المقاول: شركة ند للأدوات', '1. قيمة العقد 30,000 درهم دون ضريبة القيمة المضافة.'), D('محضر.docx', { b: 'محضر أعمال' }, 'العقد رقم GS-90', 'التاريخ: 28 أبريل 2027', 'أنجز المقاول الأعمال ولا توجد ملاحظات.')]],
  ['the list has one name less', () => [camp('four (4)'), D('Pay.docx', { b: 'Allowances under Order No. 58/C' }, campers)], 'headcount'],
  ['the Arabic list has one name less', () => [amer('أربعة (4)'), D('كشف.docx', { b: 'كشف المشاركين، مرفق بالقرار رقم 58/ج' }, amerList)], 'headcount'],
  ['the record names another contract', () => [service(), D('Record.docx', { b: 'Work completion report' }, 'Contract No. GS-09', 'Date: 28 April 2027', 'The Contractor serviced 6 lifts.')], 'reference'],
  ['two real versions with two prices', () => [service(), service({ price: 'AED 33,000' }).then((x) => ({ ...x, name: 'Contract v2.docx' }))], 'versions'],
]);

test('a payment sheet, a list and a record get their own type', async () => {
  const r = await go([camp(), D('Pay.docx', { b: 'Allowances under Order No. 58/C' }, campers), D('Report.docx', { b: 'Site inspection report' }, 'Order No. 58/C', 'All is well.')]);
  assert.deepEqual(r.s.docs.map((d) => [d.type, d.number?.code ?? null]), [['order', '58/C'], ['payment_table', null], ['record', null]]);
});

// ---------- 2. Negation at the start of the sentence ----------

const clause = (en, ar) => () => [two([`2.1 ${en}`, `٢-١ ${ar}`])];
run('negation in English and in Arabic', [
  ['No ... may', clause('No equipment may leave the site without a permit.', 'لا يجوز إخراج أي معدات من الموقع دون تصريح.')],
  ['Neither party may', clause('Neither party may assign this contract.', 'لا يجوز لأي من الطرفين التنازل عن هذا العقد.')],
  ['Nothing ... shall', clause('Nothing in this clause shall limit the warranty.', 'لا يجوز أن يحد هذا البند من الضمان.')],
  ['may only and must not except', clause('The Buyer may use the drawings only for repairs.', 'لا يجوز للمشتري استخدام الرسومات إلا لأعمال الإصلاح.')],
  ['a condition with "no" is not a negation', clause('If no objection comes, the Buyer may accept the goods.', 'إذا لم يرد اعتراض، يجوز للمشتري قبول البضاعة.')],
  ['quarterly and every three months', clause('The Supplier sends a report quarterly.', 'يرسل المورد تقريراً كل ثلاثة أشهر.')],
  ['the Arabic allows what the English forbids', clause('No equipment may leave the site without a permit.', 'يجوز إخراج المعدات من الموقع دون تصريح.'), 'language-wording'],
  ['the English allows what the Arabic forbids', clause('Either party may assign this contract.', 'لا يجوز لأي من الطرفين التنازل عن هذا العقد.'), 'language-wording'],
  ['nobody may against may', clause('Nobody may change the seals.', 'يجوز للمشتري تغيير الأختام.'), 'language-wording'],
]);

// ---------- 3. Changes agreed in a letter, an amendment or the order itself ----------

const HEAD = ['Item', 'Pieces', 'Rate', 'Sum'];
const n = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2 });
const table = (rows, { head = HEAD, total = 'Total without VAT', vat = null } = {}) => { const sum = rows.reduce((a, r) => a + r[1] * r[2], 0); return [head, ...rows.map(([d, q, p]) => [d, String(q), n(p), n(q * p)]), [total, '', '', n(sum)], ...(vat ? [['VAT 5%', '', '', n(sum * 0.05)], [vat, '', '', n(sum * 1.05)]] : [])]; };
const po = (rows, ...more) => D('Order.docx', { b: 'PURCHASE ORDER No. LT-204' }, 'Date: 8 February 2027', 'Buyer: Lamar Trading LLC', 'Supplier: Nadd Tools LLC', table(rows), 'Prices do not include VAT.', ...more);
const bill = (rows) => D('Invoice.docx', { b: 'TAX INVOICE No. 3307' }, 'Date: 2 March 2027', 'Purchase order No. LT-204', 'Supplier: Nadd Tools LLC', 'Buyer: Lamar Trading LLC', table(rows, { vat: 'Amount due' }));
const mail = (...lines) => T('mail.txt', ['From: Nora Saleh', 'To: Hamad Rashid', 'Date: 12 February 2027', 'Subject: order LT-204', '', ...lines].join('\n'));
const base = [['Angle grinder', 12, 340], ['Work lamp', 30, 95]];
const arPo = (...more) => D('أمر.docx', { b: 'أمر شراء رقم LT-204' }, 'التاريخ: 8 فبراير 2027', 'المشتري: شركة لمار للتجارة', 'المورد: شركة ند للأدوات', [['الصنف', 'الكمية', 'سعر الوحدة', 'المبلغ'], ['جلاخة زاوية', '12', '340.00', '4,080.00'], ['مصباح عمل', '30', '95.00', '2,850.00'], ['المجموع دون الضريبة', '', '', '6,930.00']], ...more);
const arBill = (rows, sum) => D('فاتورة.docx', { b: 'فاتورة ضريبية رقم 3307' }, 'التاريخ: 2 مارس 2027', 'أمر الشراء رقم LT-204', 'المورد: شركة ند للأدوات', 'المشتري: شركة لمار للتجارة', [['الصنف', 'الكمية', 'سعر الوحدة', 'المبلغ'], ...rows, ['المجموع دون الضريبة', '', '', n(sum)], ['ضريبة القيمة المضافة 5%', '', '', n(sum * 0.05)], ['المبلغ المستحق', '', '', n(sum * 1.05)]]);
run('changes that the two sides agreed', [
  ['a new price in a confirmed e-mail', () => [po(base), bill([['Angle grinder', 12, 325], base[1]]), mail('We confirm your order. The angle grinder now costs AED 325 a piece, not AED 340.')]],
  ['a lower price, "drops"', () => [po(base), bill([base[0], ['Work lamp', 30, 90]]), mail('Hello Hamad,', 'as agreed today the unit price of the work lamp drops to AED 90.00.')]],
  ['transport on the bill, agreed by mail', () => [po(base), bill([...base, ['Transport to site', 1, 450]]), mail('Order accepted.', 'As agreed, transport to your site costs AED 450.')]],
  ['the order itself speaks of the delivery charge', () => [po(base, 'Delivery to the site is charged at AED 300 for the whole order.'), bill([...base, ['Delivery', 1, 300]])]],
  ['an amendment adds goods in a sentence', () => [po(base), bill([...base, ['Safety visor', 25, 28]]), D('Amendment.docx', { b: 'AMENDMENT No. 1 to Purchase order No. LT-204' }, 'Date: 15 February 2027', '1. The Supplier also delivers 25 safety visors at AED 28 each.', '2. All other terms stay the same.')]],
  ['an amendment raises a quantity', () => [po(base), bill([['Angle grinder', 15, 340], base[1]]), D('Amendment.docx', { b: 'AMENDMENT No. 1 to Purchase order No. LT-204' }, 'Date: 15 February 2027', 'The parties increase the number of angle grinders from 12 to 15 at the same price.')]],
  ['Arabic e-mail with a new price', () => [arPo(), arBill([['جلاخة زاوية', '12', '340.00', '4,080.00'], ['مصباح عمل', '30', '88.00', '2,640.00']], 6720), T('بريد.txt', 'من: نورة صالح\nإلى: حمد راشد\nالتاريخ: 12 فبراير 2027\nالموضوع: أمر الشراء LT-204\n\nنؤكد أمركم، وكما اتفقنا يصبح سعر مصباح العمل 88 درهماً بدلاً من 95 درهماً.')]],
  ['Arabic amendment adds goods', () => [arPo(), arBill([['جلاخة زاوية', '12', '340.00', '4,080.00'], ['مصباح عمل', '30', '95.00', '2,850.00'], ['قناع واق', '25', '28.00', '700.00']], 7630), D('ملحق.docx', { b: 'ملحق رقم 1 لأمر الشراء رقم LT-204' }, 'التاريخ: 15 فبراير 2027', '1. يضاف إلى الأمر 25 قناع واق بسعر 28 درهماً للقطعة.')]],
  ['a discount row in the order', () => [D('Offer.docx', { b: 'QUOTATION No. NT-66' }, 'Nadd Tools LLC', 'Date: 1 February 2027', table(base)), D('Order.docx', { b: 'PURCHASE ORDER No. LT-204' }, 'Date: 8 February 2027', 'Supplier: Nadd Tools LLC', 'Your quotation No. NT-66', [HEAD, ['Angle grinder', '12', '340.00', '4,080.00'], ['Work lamp', '30', '95.00', '2,850.00'], ['Special discount 3%', '', '', '-207.90'], ['Total without VAT', '', '', '6,722.10']])]],
  ['the e-mail names another price than the bill', () => [po(base), bill([['Angle grinder', 12, 335], base[1]]), mail('We confirm your order. The angle grinder now costs AED 325 a piece, not AED 340.')], 'price'],
  ['only a request, nobody accepts', () => [po(base), bill([['Angle grinder', 12, 365], base[1]]), mail('Prices of steel went up. We propose AED 365 for each angle grinder. Please confirm.')], 'price'],
  ['the amendment adds 25, the bill has 35', () => [po(base), bill([...base, ['Safety visor', 35, 28]]), D('Amendment.docx', { b: 'AMENDMENT No. 1 to Purchase order No. LT-204' }, 'Date: 15 February 2027', '1. The Supplier also delivers 25 safety visors at AED 28 each.')], 'quantity'],
  ['the transport costs more than agreed', () => [po(base), bill([...base, ['Transport to site', 1, 650]]), mail('Order accepted.', 'As agreed, transport to your site costs AED 450.')], /./],
  ['Arabic price that nobody agreed', () => [arPo(), arBill([['جلاخة زاوية', '12', '340.00', '4,080.00'], ['مصباح عمل', '30', '99.00', '2,970.00']], 7050), T('بريد.txt', 'من: نورة صالح\nالتاريخ: 12 فبراير 2027\nالموضوع: أمر الشراء LT-204\n\nنؤكد أمركم، وكما اتفقنا يصبح سعر مصباح العمل 88 درهماً بدلاً من 95 درهماً.')], 'price'],
]);

// ---------- 4 and 9. Rows that are not goods, tables in parts ----------

const priced = (rows, name = 'Prices.docx') => D(name, { b: 'PRICE SCHEDULE to Contract No. QR-31' }, rows);
const drill = contract({ price: 'AED 25,000' });
run('rows and parts of tables', [
  ['offer number, rank and delivery time under a comparison', () => [D('Comparison.docx', { b: 'Comparison of three offers' }, [['Goods', 'Nadd Tools LLC', 'Hosn Supply LLC', 'Rawd Trading LLC'], ['Bench drill, 10 pcs', '25,000.00', '26,100.00', '27,400.00'], ['Total', '25,000.00', '26,100.00', '27,400.00'], ['Offer No.', 'N-7', 'H-19', '556'], ['Place', '1', '2', '3'], ['Delivery time, days', '10', '14', '21'], ['Warranty, months', '12', '12', '6']]), drill]],
  ['"For payment" and "Number of positions" under the goods', () => [contract(), D('Bill.docx', { b: 'INVOICE No. 71' }, 'Date: 5 March 2027', 'Contract No. QR-31', 'Supplier: Nadd Tools LLC', [['Goods', 'Pcs', 'Price', 'Sum'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Number of positions', '1', '', ''], ['Net', '', '', '25,000.00'], ['Tax 5%', '', '', '1,250.00'], ['For payment', '', '', '26,250.00']])]],
  ['two groups with their own subtotals', () => [drill, priced([['Item', 'Qty', 'Price', 'Amount'], ['A. Machines', '', '', ''], ['Drill, small', '6', '2,000.00', '12,000.00'], ['Drill, large', '4', '2,500.00', '10,000.00'], ['Subtotal A', '', '', '22,000.00'], ['B. Services', '', '', ''], ['Set-up on site', '1', '1,800.00', '1,800.00'], ['Training day', '1', '1,200.00', '1,200.00'], ['Subtotal B', '', '', '3,000.00'], ['Total A + B', '', '', '25,000.00']])]],
  ['groups without letters', () => [drill, priced([['Item', 'Qty', 'Price', 'Amount'], ['Ground floor', '', '', ''], ['Drill', '4', '2,500.00', '10,000.00'], ['Total for the ground floor', '', '', '10,000.00'], ['First floor', '', '', ''], ['Drill', '6', '2,500.00', '15,000.00'], ['Total for the first floor', '', '', '15,000.00'], ['Total', '', '', '25,000.00']])]],
  ['an optional row outside the total', () => [drill, priced([['Item', 'Qty', 'Price', 'Amount'], ['Drill', '10', '2,500.00', '25,000.00'], ['Option: spare motor (not in the total)', '1', '700.00', '700.00'], ['Total', '', '', '25,000.00']])]],
  ['Arabic groups', () => [D('عقد.docx', { b: 'عقد توريد رقم QR-31' }, 'التاريخ: 5 يناير 2027', 'المشتري: شركة لمار للتجارة', 'المورد: شركة ند للأدوات', '1. قيمة العقد 25,000 درهم دون ضريبة القيمة المضافة.', [['البند', 'الكمية', 'السعر', 'المبلغ'], ['أولاً: الأجهزة', '', '', ''], ['مثقاب صغير', '6', '2,000.00', '12,000.00'], ['مثقاب كبير', '4', '2,500.00', '10,000.00'], ['مجموع الأجهزة', '', '', '22,000.00'], ['ثانياً: الخدمات', '', '', ''], ['التركيب', '1', '3,000.00', '3,000.00'], ['مجموع الخدمات', '', '', '3,000.00'], ['الإجمالي', '', '', '25,000.00']])]],
  ['a comparison with a wrong sum', () => [D('Comparison.docx', { b: 'Comparison of offers' }, [['Goods', 'Nadd Tools LLC', 'Hosn Supply LLC'], ['Bench drill, 6 pcs', '15,000.00', '15,600.00'], ['Vice, 4 pcs', '4,000.00', '4,400.00'], ['Total', '19,000.00', '20,900.00'], ['Offer No.', 'N-7', 'H-19']]), D('Order.docx', { b: 'PURCHASE ORDER No. 8' }, 'Date: 5 January 2027', 'Supplier: Nadd Tools LLC', 'Total: AED 19,000')], 'arithmetic'],
  ['a wrong subtotal of a group', () => [drill, priced([['Item', 'Qty', 'Price', 'Amount'], ['A. Machines', '', '', ''], ['Drill, small', '6', '2,000.00', '12,000.00'], ['Drill, large', '4', '2,500.00', '10,000.00'], ['Subtotal A', '', '', '20,200.00'], ['B. Services', '', '', ''], ['Set-up on site', '1', '3,000.00', '3,000.00'], ['Subtotal B', '', '', '3,000.00'], ['Total A + B', '', '', '25,000.00']])], 'arithmetic'],
  ['a wrong total over right groups', () => [contract({ price: 'AED 26,000' }), priced([['Item', 'Qty', 'Price', 'Amount'], ['A. Machines', '', '', ''], ['Drill, small', '6', '2,000.00', '12,000.00'], ['Drill, large', '4', '2,500.00', '10,000.00'], ['Subtotal A', '', '', '22,000.00'], ['B. Services', '', '', ''], ['Set-up on site', '1', '3,000.00', '3,000.00'], ['Subtotal B', '', '', '3,000.00'], ['Total A + B', '', '', '26,000.00']])], 'arithmetic'],
]);

// ---------- 5. With and without VAT ----------

run('the price with VAT against a schedule without VAT', [
  ['two total columns', () => [D('Contract.docx', { b: 'SUPPLY CONTRACT No. QR-31' }, 'Date: 5 January 2027', 'between Lamar Trading LLC (the "Buyer") and Nadd Tools LLC (the "Supplier")', '1. The Supplier sells 10 drills to the Buyer.', '2. The total contract price is AED 26,250, including VAT.'), priced([['Item', 'Qty', 'Unit price', 'Net amount', 'VAT 5%', 'Amount with VAT'], ['Drill', '10', '2,500.00', '25,000.00', '1,250.00', '26,250.00'], ['Total', '', '', '25,000.00', '1,250.00', '26,250.00']])]],
  ['VAT and gross as rows', () => [D('Contract.docx', { b: 'SUPPLY CONTRACT No. QR-31' }, 'Date: 5 January 2027', '1. The Supplier sells 10 drills to the Buyer.', '2. The Buyer pays AED 26,250.00 in total. VAT is included in this price.'), priced([['Item', 'Qty', 'Unit price', 'Amount'], ['Drill', '10', '2,500.00', '25,000.00'], ['Sum before tax', '', '', '25,000.00'], ['VAT 5%', '', '', '1,250.00'], ['Sum with tax', '', '', '26,250.00']])]],
  ['Arabic', () => [D('عقد.docx', { b: 'عقد توريد رقم QR-31' }, 'التاريخ: 5 يناير 2027', '1. قيمة العقد الإجمالية 26,250 درهم شاملة ضريبة القيمة المضافة.'), D('جدول الأسعار.docx', { b: 'جدول الأسعار، ملحق بالعقد رقم QR-31' }, [['الصنف', 'الكمية', 'سعر الوحدة', 'المبلغ'], ['مثقاب', '10', '2,500.00', '25,000.00'], ['المجموع قبل الضريبة', '', '', '25,000.00'], ['الضريبة 5%', '', '', '1,250.00'], ['المجموع مع الضريبة', '', '', '26,250.00']])]],
  ['the price with VAT is another one', () => [D('Contract.docx', { b: 'SUPPLY CONTRACT No. QR-31' }, 'Date: 5 January 2027', '1. The Supplier sells 10 drills to the Buyer.', '2. The Buyer pays AED 26,520.00 in total. VAT is included in this price.'), priced([['Item', 'Qty', 'Unit price', 'Amount'], ['Drill', '10', '2,500.00', '25,000.00'], ['Sum before tax', '', '', '25,000.00'], ['VAT 5%', '', '', '1,250.00'], ['Sum with tax', '', '', '26,250.00']])], 'total'],
  ['Arabic, another price', () => [D('عقد.docx', { b: 'عقد توريد رقم QR-31' }, 'التاريخ: 5 يناير 2027', '1. قيمة العقد الإجمالية 26,520 درهم شاملة ضريبة القيمة المضافة.'), D('جدول الأسعار.docx', { b: 'جدول الأسعار، ملحق بالعقد رقم QR-31' }, [['الصنف', 'الكمية', 'سعر الوحدة', 'المبلغ'], ['مثقاب', '10', '2,500.00', '25,000.00'], ['المجموع قبل الضريبة', '', '', '25,000.00'], ['الضريبة 5%', '', '', '1,250.00'], ['المجموع مع الضريبة', '', '', '26,250.00']])], 'total'],
]);
