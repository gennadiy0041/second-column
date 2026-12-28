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

// ---------- 6. Places for a signature and fields that somebody forgot ----------

const deal = (...more) => D('Contract.docx', { b: 'SERVICE CONTRACT No. GS-90' }, 'Date: 3 February 2027', 'between Lamar Trading LLC (the "Client") and Nadd Tools LLC (the "Contractor")', '1. The Contractor cleans the hall once a week.', '2. The contract price is AED 30,000, excluding VAT.', ...more);
run('signature lines and empty fields', [
  ['two names in one line in the middle', () => [deal('Landlord: ______________    Tenant: ______________', 'Annex: rules of the house', '1. Nobody smokes in the hall. The doors are closed at 22:00 on every working day of the week.')]],
  ['the parties by their names', () => [deal('Lamar Trading LLC ____________   Nadd Tools LLC ____________', 'Annex: rules of the house', '1. Nobody smokes in the hall. The doors are closed at 22:00 on every working day of the week.')]],
  ['Arabic, the owner and the tenant', () => [D('عقد.docx', { b: 'عقد خدمات رقم GS-90' }, 'التاريخ: 3 فبراير 2027', '1. ينظف المقاول القاعة مرة كل أسبوع مقابل 30,000 درهم.', 'المالك: ______________    المستأجر: ______________', 'ملحق: تعليمات استخدام القاعة', '1. يمنع التدخين في القاعة، وتغلق الأبواب في الساعة 22:00 من كل يوم عمل خلال الأسبوع.')]],
  ['a table for signatures', () => [deal([['For the Client', 'For the Contractor'], ['Name: ____________', 'Name: ____________'], ['Signature: ____________', 'Signature: ____________'], ['Date: ____________', 'Date: ____________']])]],
  ['the name of the guard is missing', () => [deal('3. The work is checked by Mr ____________ on the first day of each month.')], 'blank'],
  ['the date is missing in dots', () => [deal('3. The work starts on ..../..../2027.')], 'blank'],
  ['a field with a name', () => [deal('Site manager: ______________', '3. The site manager opens the hall for the Contractor every Monday morning before eight.')], 'blank'],
  ['Arabic, the start date is missing', () => [D('عقد.docx', { b: 'عقد خدمات رقم GS-90' }, 'التاريخ: 3 فبراير 2027', '1. ينظف المقاول القاعة مرة كل أسبوع مقابل 30,000 درهم.', '2. يبدأ العمل في ____/____/2027 ويستمر سنة واحدة.')], 'blank'],
]);

// ---------- 7. Numbers of other offers ----------

const offer = (no, firm, sum, name) => D(name, { b: `QUOTATION No. ${no}` }, firm, 'Date: 2 March 2027', [['Item', 'Qty', 'Price', 'Amount'], ['Plate compactor', '2', n(sum / 2), n(sum)], ['Total', '', '', n(sum)]]);
const ask = (no, more = []) => D('Request.docx', { b: 'PURCHASE REQUEST No. 17' }, 'Date: 9 March 2027', 'We received three quotations:', [['Supplier', 'Quotation', 'Price'], ['Nadd Tools LLC', 'NT-4410', '9,000.00'], ['Hosn Supply LLC', 'H/27-88', '9,600.00'], ['Rawd Trading LLC', '6120', '9,900.00']], `Please approve the quotation No. ${no} of Nadd Tools LLC, AED 9,000.00.`, ...more);
run('numbers of the other bidders', [
  ['only the chosen quotation is in the folder', () => [offer('NT-4410', 'Nadd Tools LLC', 9000, 'Nadd.docx'), ask('NT-4410')]],
  ['another offer came by mail', () => [offer('NT-4410', 'Nadd Tools LLC', 9000, 'Nadd.docx'), ask('NT-4410'), T('Hosn.txt', 'From: Lina, Hosn Supply LLC\nTo: Hamad Rashid\nDate: 3 March 2027\nSubject: our quotation H/27-88\n\nTwo plate compactors, total AED 9,600.00.\nValid for 60 days.')]],
  ['three quotations in the folder', () => [offer('NT-4410', 'Nadd Tools LLC', 9000, 'Nadd.docx'), offer('H/27-88', 'Hosn Supply LLC', 9600, 'Hosn.docx'), offer('6120', 'Rawd Trading LLC', 9900, 'Rawd.docx'), ask('NT-4410')]],
  ['Arabic comparison with other numbers', () => [D('عرض.docx', { b: 'عرض سعر رقم NT-4410' }, 'شركة ند للأدوات', 'التاريخ: 2 مارس 2027', 'إجمالي العرض 9,000 درهم.'), D('طلب.docx', { b: 'طلب شراء رقم 17' }, 'التاريخ: 9 مارس 2027', [['المورد', 'رقم العرض', 'السعر'], ['شركة ند للأدوات', 'NT-4410', '9,000.00'], ['شركة حصن للتوريد', 'H/27-88', '9,600.00']], 'نرجو الموافقة على العرض رقم NT-4410 بقيمة 9,000 درهم.')]],
  ['two figures changed places', () => [offer('NT-4410', 'Nadd Tools LLC', 9000, 'Nadd.docx'), offer('H/27-88', 'Hosn Supply LLC', 9600, 'Hosn.docx'), ask('NT-4140')], 'reference'],
  ['Arabic, a wrong figure', () => [D('عرض.docx', { b: 'عرض سعر رقم NT-4410' }, 'شركة ند للأدوات', 'التاريخ: 2 مارس 2027', 'إجمالي العرض 9,000 درهم.'), D('طلب.docx', { b: 'طلب شراء رقم 17' }, 'التاريخ: 9 مارس 2027', 'نرجو الموافقة على العرض رقم NT-4419 بقيمة 9,000 درهم.')], 'reference'],
  ['the invoice names a wrong delivery note in a cell of its own', () => [contract(), D('Note.docx', { b: 'DELIVERY NOTE No. 7315' }, 'Contract No. QR-31', [['Item', 'Delivered'], ['Bench drill', '10']]), D('Bill.docx', { b: 'INVOICE No. 71' }, 'Date: 5 March 2027', 'Supplier: Nadd Tools LLC', [['Contract', 'QR-31'], ['Delivery note', '7351']], [['Item', 'Qty', 'Unit price', 'Amount'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Total', '', '', '25,000.00']])], 'reference'],
]);

// ---------- 8. Periods that speak of different things ----------

const quoteOf = (...more) => D('Quotation.docx', { b: 'QUOTATION No. NT-66' }, 'Nadd Tools LLC', 'Date: 2 January 2027', 'Total price AED 25,000, excluding VAT.', ...more);
run('periods with different meanings', [
  ['late by 20 days and delivery in 10 days', () => [contract({ delivery: null, more: ['4. The Buyer can end the contract when the goods come more than 20 days late.'] }), quoteOf('Delivery within 10 days after the order.')]],
  ['a claim within 5 days after the delivery', () => [contract({ delivery: null, more: ['4. The Buyer writes to the Supplier within 5 days after delivery if goods are broken.'] }), quoteOf('Delivery time: 3 weeks.')]],
  ['repair within 48 hours in the warranty', () => [contract({ more: ['5. The warranty period is 24 months. During the warranty the Supplier comes within 2 days.'] }), quoteOf('Warranty: 24 months.')]],
  ['Arabic, delay and delivery', () => [D('عقد.docx', { b: 'عقد توريد رقم QR-31' }, 'التاريخ: 5 يناير 2027', '1. قيمة العقد 25,000 درهم.', '2. يحق للمشتري فسخ العقد إذا تأخر التسليم أكثر من 20 يوماً.'), D('عرض.docx', { b: 'عرض سعر رقم NT-66' }, 'التاريخ: 2 يناير 2027', 'إجمالي العرض 25,000 درهم.', 'مدة التسليم: 10 أيام من تاريخ الأمر.')]],
  ['two warranties', () => [contract({ more: ['5. The warranty period is 12 months.'] }), quoteOf('Warranty: 24 months.')], 'term'],
  ['two payment terms', () => [contract({ pay: ['3. The Buyer pays within 60 days after the invoice date.'] }), invoice('INV-5').then((x) => x), D('Bill 2.docx', { b: 'INVOICE No. 6' }, 'Date: 6 March 2027', 'Contract No. QR-31', 'Payment within 30 days after the invoice date.', 'Total AED 25,000.00 without VAT.')], /./],
]);

// ---------- 10. Who approves, and how many offers ----------

const rules = (...x) => T('Rules.txt', ['PURCHASING RULES', ...x].join('\n'));
const three = ['3) For purchases over AED 5,000 three written quotations are collected.'];
const want = (who, sum = 9000, more = []) => D('Request.docx', { b: 'PURCHASE REQUEST No. 17' }, 'Date: 9 March 2027', 'We ask for two plate compactors from Nadd Tools LLC.', `Order value: AED ${n(sum)}, VAT not included.`, ...more, who);
const listed = [['Supplier', 'Price without VAT'], ['Nadd Tools LLC', '9,000.00'], ['Hosn Supply LLC', '9,600.00'], ['Rawd Trading LLC', '9,900.00']];
const LIMITS = ['1) Up to AED 10,000: the department head signs.', '2) From AED 10,000 to AED 60,000: signed by the Purchasing Manager.', '3) Over AED 60,000: signed by the Finance Director.'];
const arRules = D('لائحة.docx', { b: 'لائحة الصلاحيات المالية' }, [['الوظيفة', 'الحد الأعلى'], ['رئيس القسم', '10,000 درهم'], ['مدير المشتريات', '60,000 درهم'], ['المدير المالي', 'بلا حد']]);
const arWant = (who, sum) => D('طلب.docx', { b: 'طلب موافقة على شراء رقم 17' }, 'التاريخ: 9 مارس 2027', 'المورد: شركة ند للأدوات', `قيمة الشراء: ${n(sum)} درهم دون الضريبة.`, who);
run('the person who approves', [
  ['head of a named unit', () => [rules(...LIMITS), want('Approved by: Huda Nasser, Head of Logistics')]],
  ['Procurement Manager and Purchasing Manager are one post', () => [rules(...LIMITS), want('For approval: Sami Qasem, Procurement Manager', 24000)]],
  ['a person with a higher limit signs', () => [rules(...LIMITS), want('Approved: Dana Murad, Finance Director', 24000)]],
  ['Arabic table of powers, a woman signs', () => [arRules, arWant('الاعتماد: هدى ناصر، مديرة المشتريات', 24000)]],
  ['Arabic, head of the section', () => [arRules, arWant('يعتمد: سامي قاسم، رئيس قسم الصيانة', 8000)]],
  ['Arabic lines instead of a table', () => [T('ضوابط.txt', 'ضوابط الشراء\n1. حتى 10,000 درهم: يوقعه رئيس القسم.\n2. فوق 10,000 درهم: يوقعه المدير المالي.'), arWant('الموافقة: دانة مراد، المديرة المالية', 24000)]],
  ['three offers in the table of the request', () => [rules(...LIMITS, ...three), want('Approved by: Huda Nasser, Head of Logistics', 9000, [listed])]],
  ['one supplier with a reason', () => [rules(...LIMITS, '4) Over AED 5,000 at least three offers are needed. A sole source needs a written reason.'), want('Approved by: Huda Nasser, Head of Logistics'), D('Reason.docx', { b: 'Sole source: reason' }, 'Only Nadd Tools LLC sells spare parts for our compactors, because it is the exclusive dealer in the country.')]],
  ['the price in dollars, the limit in dirhams', () => [rules(...LIMITS), D('Request.docx', { b: 'PURCHASE REQUEST No. 17' }, 'Date: 9 March 2027', 'Order value: USD 2,000.00, equivalent to AED 7,345.00.', 'Approved by: Huda Nasser, Head of Logistics')]],
  ['the amount is exactly the limit', () => [rules(...LIMITS), want('Approved by: Huda Nasser, Head of Logistics', 10000)]],
  ['a head signs above the limit', () => [rules(...LIMITS), want('Approved by: Huda Nasser, Head of Logistics', 24000)], 'policy'],
  ['Arabic, a manager signs above the limit', () => [arRules, arWant('الاعتماد: هدى ناصر، مديرة المشتريات', 90000)], 'policy'],
  ['Arabic lines, a head signs above the limit', () => [T('ضوابط.txt', 'ضوابط الشراء\n1. حتى 10,000 درهم: يوقعه رئيس القسم.\n2. فوق 10,000 درهم: يوقعه المدير المالي.'), arWant('الموافقة: سامي قاسم، رئيس قسم الصيانة', 24000)], 'policy'],
  ['the price in dollars is above the limit in dirhams', () => [rules(...LIMITS), D('Request.docx', { b: 'PURCHASE REQUEST No. 17' }, 'Date: 9 March 2027', 'Order value: USD 9,000.00, equivalent to AED 33,052.50.', 'Approved by: Huda Nasser, Head of Logistics')], 'policy'],
  ['one offer and no reason', () => [rules(...LIMITS, ...three), want('Approved by: Huda Nasser, Head of Logistics'), offer('NT-4410', 'Nadd Tools LLC', 9000, 'Nadd.docx')], 'policy'],
  ['"below" does not include the sum', () => [rules('1) Below AED 10,000: signed by the department head.', '2) AED 10,000 and above: signed by the Finance Director.'), want('Approved by: Huda Nasser, Head of Logistics', 10000)], 'policy'],
]);

// ---------- Clauses and names ----------

const pair = (...rows) => D('Contract.docx', { b: 'CONTRACT No. QR-31 / عقد رقم QR-31' }, rows);
const AB = [['The total contract price is AED 25,000.', 'القيمة الإجمالية للعقد هي 25,000 درهم.'], ['The goods are delivered by 1 March 2027.', 'تسلم البضاعة بحلول 1 مارس 2027.'], ['The Buyer pays within 30 days after the invoice date.', 'يدفع المشتري خلال 30 يوماً من تاريخ الفاتورة.']];
run('an empty cell in the other language', [
  ['every cell has its pair', () => [pair(...AB)]],
  ['the last clause has no Arabic text', () => [pair(...AB, ['The Supplier insures the goods until they are unloaded at the site.', ''])], 'clause-alone'],
  ['a clause in the middle has no English text', () => [pair(AB[0], ['', 'يتحمل المورد تكاليف التأمين على البضاعة حتى تفريغها في الموقع.'], AB[1], AB[2])], 'clause-alone'],
  ['a numbered clause about the same topic as another clause', () => [pair(['1. Price: AED 25,000.', '١. الثمن: 25,000 درهم.'], ['2. The Supplier gives a bank guarantee of AED 5,000.', '٢. يقدم المورد ضماناً بنكياً بقيمة 5,000 درهم.'], ['3. The warranty on the goods is 24 months.', ''], ['4. The goods are delivered by 1 March 2027.', '٤. تسلم البضاعة بحلول 1 مارس 2027.'])], 'clause-alone'],
]);

run('a price for one unit in the text', [
  ['the same rate', () => [D('Contract.docx', { b: 'SERVICE CONTRACT No. GS-90' }, 'Date: 3 February 2027', '1. The Contractor sends guards. The Client pays AED 45 per hour for each guard on duty.'), D('Bill.docx', { b: 'INVOICE No. 12' }, 'Date: 1 April 2027', 'Contract No. GS-90', [['Service', 'Number of hours', 'Rate per hour', 'Amount'], ['Night guard, March', '200', '45.00', '9,000.00'], ['Total', '', '', '9,000.00']])]],
  ['another rate', () => [D('Contract.docx', { b: 'SERVICE CONTRACT No. GS-90' }, 'Date: 3 February 2027', '1. The Contractor sends guards. The Client pays AED 45 per hour for each guard on duty.'), D('Bill.docx', { b: 'INVOICE No. 12' }, 'Date: 1 April 2027', 'Contract No. GS-90', [['Service', 'Number of hours', 'Rate per hour', 'Amount'], ['Night guard, March', '200', '48.00', '9,600.00'], ['Total', '', '', '9,600.00']])], 'price'],
  ['Arabic, the price of one visit', () => [D('عقد.docx', { b: 'عقد صيانة رقم GS-90' }, 'التاريخ: 3 فبراير 2027', '1. يدفع العميل 700 درهم عن كل زيارة.'), D('فاتورة.docx', { b: 'فاتورة رقم 12' }, 'التاريخ: 1 أبريل 2027', 'العقد رقم GS-90', [['الخدمة', 'عدد الزيارات', 'سعر الزيارة', 'المبلغ'], ['صيانة المكيفات، مارس', '4', '750.00', '3,000.00'], ['المجموع', '', '', '3,000.00']])], 'price'],
]);

// ---------- A size in the text is not a quantity ----------

const lampOrder = (line, rows, h = ['Goods', 'Pieces', 'Price, AED', 'Amount, AED']) => [
  D('Contract.docx', { b: 'SUPPLY CONTRACT No. LM-41' }, 'Date: 2 March 2027', 'Buyer: Noor Hall LLC', 'Seller: Zahra Light LLC', line, '2. The total price is AED 5,300 without VAT.'),
  D('Invoice.docx', { b: 'INVOICE No. 733' }, 'Date: 20 March 2027', 'Seller: Zahra Light LLC', 'Buyer: Noor Hall LLC', 'Contract No. LM-41', [h, ...rows, ['Total without VAT', '', '', '5,300.00'], ['VAT 5%', '', '', '265.00'], ['Total to pay', '', '', '5,565.00']]),
];
const lampRows = [['Ceiling panel lamp 30 x 120', '20', '190.00', '3,800.00'], ['Garden lamp 40 watt', '10', '150.00', '1,500.00']];
const lampAr = [['مصباح سقفي 30 × 120', '20', '190.00', '3,800.00'], ['مصباح حديقة 40 واط', '10', '150.00', '1,500.00']];
run('a size in the text is not a quantity', [
  ['centimetres', () => lampOrder('1. The Seller delivers 20 ceiling panel lamps, size 30 x 120 cm panel lamp, and 10 garden lamps.', lampRows)],
  ['watt', () => lampOrder('1. The Seller delivers 20 ceiling panel lamps and 10 garden lamps, 40 watt garden lamp type.', lampRows)],
  ['Arabic, with the sign for "times"', () => lampOrder('1. يورد البائع 20 مصباحاً سقفياً، مقاس 30 × 120، و10 مصابيح حديقة بقدرة 40 واط.', lampAr)],
  ['another number of ceiling lamps', () => lampOrder('1. The Seller delivers 25 ceiling panel lamps, size 30 x 120 cm, and 10 garden lamps.', lampRows), 'quantity'],
  ['another number of garden lamps', () => lampOrder('1. The Seller delivers 20 ceiling panel lamps and 16 garden lamps, 40 watt.', lampRows), 'quantity'],
]);

// ---------- Counted things in the text, and lines that make one calculation ----------

const printing = (n = '2,400') => D('Contract.docx', { b: 'CONTRACT No. PR-72' }, 'Date: 5 April 2027', 'Customer: Reef Museum LLC', 'Printer: Dune Press LLC', `1. The Printer prints ${n} leaflets on thick paper.`, '2. One leaflet costs AED 1.50. The total is AED 3,600 without VAT.', '3. The Customer pays within 20 days after the delivery.');
const slip = (text) => D('Delivery note.docx', { b: 'Delivery note DP-19' }, '20 April 2027', 'Contract PR-72', text, 'Received: Alya Nasser');
run('things counted in the text of two papers', [
  ['the same number', () => [printing(), slip('2,400 leaflets, 24 boxes of 100 leaflets')]],
  ['a first part of the goods', () => [printing(), slip('First part of the goods: 1,000 leaflets')]],
  ['Arabic, the same number', () => [D('عقد.docx', { b: 'عقد رقم م-72' }, 'التاريخ: 5 أبريل 2027', 'العميل: متحف الشاطئ', 'المورد: مطبعة الكثبان', '1. يطبع المورد 900 كتيب للعميل.', '2. القيمة 4,500 درهم دون الضريبة.'), D('سند.docx', { b: 'سند تسليم رقم 19' }, 'التاريخ: 20 أبريل 2027', 'العقد رقم م-72', '900 كتيب في 9 صناديق', 'المستلم: علياء ناصر')]],
  ['fewer leaflets came', () => [printing(), slip('2,300 leaflets in 23 boxes')], 'quantity'],
  ['Arabic, fewer booklets came', () => [D('عقد.docx', { b: 'عقد رقم م-72' }, 'التاريخ: 5 أبريل 2027', 'العميل: متحف الشاطئ', 'المورد: مطبعة الكثبان', '1. يطبع المورد 900 كتيب للعميل.', '2. القيمة 4,500 درهم دون الضريبة.'), D('سند.docx', { b: 'سند تسليم رقم 19' }, 'التاريخ: 20 أبريل 2027', 'العقد رقم م-72', '800 كتيب في 8 صناديق', 'المستلم: علياء ناصر')], 'quantity'],
  ['another number of leaflets in the contract', () => [printing('2,700')], 'arithmetic'],
]);

const hire = (price) => D('Contract.docx', { b: 'CONTRACT No. H-512' }, 'Date: 3 April 2027', 'Client: Reef Museum LLC', 'Contractor: Dune Press LLC', '1. The Contractor gives the Client the hall for an exhibition.', `2. ${price}`);
const plainBill = (price, ...lines) => [hire(price), D('Invoice.docx', 'Dune Press LLC', { b: 'INVOICE 5120' }, 'Date: 2 May 2027', 'To: Reef Museum LLC', 'Contract No. H-512', ...lines)];
const hireAr = (...lines) => [D('عقد.docx', { b: 'عقد رقم H-512' }, 'التاريخ: 3 أبريل 2027', 'العميل: متحف الشاطئ', 'المورد: مطبعة الكثبان', '1. يقدم المورد القاعة للعميل.', '2. القيمة الإجمالية 9,450 درهم شاملة الضريبة، ويدفع العميل دفعة مقدمة قدرها 2,000 درهم.'), D('فاتورة.docx', { b: 'فاتورة رقم 5121' }, 'التاريخ: 2 مايو 2027', 'إلى: متحف الشاطئ', 'العقد رقم H-512', ...lines)];
const withAdvance = 'The price is AED 9,450 including VAT. The Client pays AED 2,000 in advance.';
run('lines with one amount each', [
  ['the paid advance is taken off', () => plainBill(withAdvance, 'Total: AED 9,450.00', 'Advance received: AED 2,000.00', 'Balance to pay: AED 7,450.00')],
  ['a deposit is added', () => plainBill('The rent of the hall is AED 6,000. The Client pays a deposit of AED 1,500.', 'Rent of the hall: AED 6,000.00', 'Deposit: AED 1,500.00', 'Total to pay: AED 7,500.00')],
  ['the tax is only shown', () => plainBill('The price is AED 5,250 including VAT.', 'Total: AED 5,250.00', 'VAT 5%: AED 250.00', 'To be paid: AED 5,250.00')],
  ['Arabic lines', () => hireAr('المجموع: 9,450 درهم', 'الدفعة المقدمة: 2,000 درهم', 'المتبقي: 7,450 درهم')],
  ['a wrong balance', () => plainBill(withAdvance, 'Total: AED 9,450.00', 'Advance received: AED 2,000.00', 'Balance to pay: AED 7,540.00'), 'arithmetic'],
  ['a wrong Arabic balance', () => hireAr('المجموع: 9,450 درهم', 'الدفعة المقدمة: 2,000 درهم', 'المتبقي: 7,540 درهم'), 'arithmetic'],
  ['a wrong sum after the tax', () => plainBill('The price is AED 5,000 without VAT.', 'Net: AED 5,000.00', 'VAT 5%: AED 250.00', 'To be paid: AED 5,520.00'), 'arithmetic'],
]);

const lesson = (days) => [D('Contract.docx', { b: 'TRAINING CONTRACT No. TC-8' }, 'Date: 1 March 2027', 'Client: Reef Museum LLC', 'Trainer: Skill Yard LLC', `1. The course takes place ${days}.`, '2. The price is AED 8,000 without VAT.')];
run('a period that goes back', [
  ['days in order', () => lesson('from 6 to 9 April 2027')],
  ['two months', () => lesson('from 28 April to 2 May 2027')],
  ['days that go back', () => lesson('from 16 to 9 April 2027'), 'date'],
  ['with "between"', () => lesson('between 16 and 9 April 2027'), 'date'],
  ['Arabic', () => [D('قرار.docx', { b: 'قرار إداري رقم 81' }, 'التاريخ: 1 مارس 2027', '1. تقام الدورة من 16 إلى 9 أبريل 2027.')], 'date'],
]);

// ---------- A bill that is much lower than the contract is a bill for a part: a note, no question ----------

const oneBill = (total, title = 'INVOICE 5130') => [hire('The price is AED 40,000 without VAT.'), D('Invoice.docx', 'Dune Press LLC', { b: title }, 'Date: 2 May 2027', 'To: Reef Museum LLC', 'Contract No. H-512', `Total without VAT: AED ${total}`)];
test('a much lower bill is a note, a bill near the price is a question', async () => {
  const part = await go(oneBill('9,000'));
  assert.equal(part.verdict, 'ready');
  assert.ok(part.s.findings.some((f) => f.note && f.kind === 'total' && /9,000/.test(f.title)), 'the note stands on the sheet');
  for (const files of [oneBill('38,000'), oneBill('9,000', 'FINAL INVOICE 5130')]) assert.equal((await go(files)).verdict, 'not ready');
  assert.equal((await go(oneBill('44,000'))).verdict, 'not ready');
});
