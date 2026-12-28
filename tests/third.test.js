// The third repair, after a second set of folders that the program had not seen. For every cause: clean folders that must be
// ready, and the same folders with one mistake that must stay open. All texts are invented for this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, contract, invoice, policy, two, D, T } from './desk.js';

const clean = (r) => { assert.deepEqual(r.open, []); assert.equal(r.verdict, 'ready'); };
// [name, folder, null | what must be open, goal, a check of more]
const run = (cause, list) => test(cause, async (t) => {
  for (const [name, files, bad = null, goal = 'sign', more = null] of list) await t.test(name, async () => {
    const r = await go(await Promise.all(files()), goal);
    if (!bad) clean(r);
    else {
      assert.equal(r.verdict, 'not ready', 'the mistake was not seen');
      assert.ok(bad instanceof RegExp ? r.has(bad) : r.kinds.includes(bad), `not open: ${bad}\n${r.open.join('\n') || 'no open point'}`);
    }
    more?.(r);
  });
});
const explained = (r) => assert.ok(r.s.findings.some((f) => !f.gone && f.status === 'explained'), 'nothing is marked as explained');

// ---------- Parts of the payment ----------

const pays = (...pay) => () => [contract({ pay })];
run('the parts of the payment', [
  ['an advance that is taken back is no second part', pays('3. The Buyer pays an advance of 15%. It takes the advance back with 15% of each bill.')],
  ['the same with "recovers"', pays('3. An advance of 20% is paid on signature.', 'The Buyer recovers 20% from every invoice until the advance is paid back.')],
  ['the same in Arabic', () => [D('عقد.docx', { b: 'عقد توريد رقم م-31' }, 'التاريخ: 5 يناير 2027', 'المشتري: شركة لمار ذ.م.م', 'المورد: مؤسسة ند للأدوات', 'السعر الإجمالي للعقد 25,000 درهم.', 'يدفع المشتري دفعة مقدمة بنسبة 15%.', 'ويسترد المشتري الدفعة المقدمة بخصم 15% من كل فاتورة.')]],
  ['three parts with their own events', pays('3. The Buyer pays the price in three parts: AED 7,500 after the signature, AED 12,500 after the approval of the drawings, AED 5,000 after the opening.')],
  ['three parts, one is wrong', pays('3. The Buyer pays the price in three parts: AED 7,500 after the signature, AED 13,500 after the approval of the drawings, AED 5,000 after the opening.'), 'shares'],
  ['an event that nobody expects', pays('3. The Buyer pays AED 10,000 on signature, AED 9,000 when the crane leaves the yard and AED 6,000 on delivery.')],
  ['an event that nobody expects, and a wrong amount', pays('3. The Buyer pays AED 10,000 on signature, AED 9,900 when the crane leaves the yard and AED 6,000 on delivery.'), 'shares'],
  ['three parts in Arabic', () => [D('عقد.docx', { b: 'عقد توريد رقم م-31' }, 'التاريخ: 5 يناير 2027', 'المشتري: شركة لمار ذ.م.م', 'المورد: مؤسسة ند للأدوات', 'السعر الإجمالي للعقد 25,000 درهم.', 'يدفع المشتري السعر على ثلاث دفعات: 7,500 درهم بعد التوقيع، و12,500 درهم بعد اعتماد الرسومات، و5,000 درهم بعد الافتتاح.')]],
  ['one mistake in both languages is one point', () => [two(['1.2 The Buyer pays AED 10,000 on signature, AED 9,000 on delivery and AED 9,000 after the installation.', '١-٢ يدفع المشتري 10,000 درهم عند التوقيع و9,000 درهم عند التسليم و9,000 درهم بعد التركيب.'])], 'shares', 'sign', (r) => assert.equal(r.open.filter((x) => /payments add up/.test(x)).length, 1)],
]);

// ---------- Tables: the last sum with tax, costs without tax, several amounts in one row, names of the price column ----------

const bill = (...rows) => () => [contract(), invoice('71', { rows: [['Description', 'Qty', 'Unit price', 'Amount'], ['Bench drill', '10', '2,500.00', '25,000.00'], ...rows] })];
const last = (label, vat = '1,250.00') => bill(['VAT 5%', '', '', vat], [label, '', '', 'AED 26,250.00']);
run('the last sum of a table with tax has many names', [
  ...['With VAT', 'Amount with VAT', 'Price including tax', 'Incl. VAT', 'Net price', 'Value after VAT', 'المبلغ مع الضريبة', 'القيمة شاملة الضريبة', 'السعر بعد الضريبة'].map((l) => [l, last(l), null, 'pay']),
  ['the tax itself is wrong', last('Amount with VAT', '1,520.00'), /VAT is 1,250\.00/, 'pay'],
  ['the last sum is wrong', bill(['VAT 5%', '', '', '1,250.00'], ['With VAT', '', '', '26,520.00']), 'arithmetic', 'pay'],
]);

const costs = (vat, total, label = 'Courier at cost, no VAT') => () => [contract({ price: 'AED 25,000', more: ['5. The Buyer pays the courier at cost. No VAT is added to this cost.'] }), invoice('72', { rows: [['Description', 'Qty', 'Unit price', 'Amount'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Goods without VAT', '', '', '25,000.00'], ['VAT 5%', '', '', vat], [label, '', '', '340.00'], ['Total to pay', '', '', total]] })];
const vatOf = (r) => assert.ok(!r.open.some((x) => /VAT is|total is/i.test(x)), r.open.join('\n'));
test('a cost without tax under the tax row', async (t) => {
  for (const label of ['Courier at cost, no VAT', 'Customs duty paid for you (VAT exempt)', 'Stamps, outside the scope of VAT', 'رسوم البريد دون ضريبة']) await t.test(label, async () => vatOf(await go(costs('1,250.00', '26,590.00', label)(), 'pay')));
  await t.test('the tax was taken on the cost too', async () => { const r = await go(costs('1,267.00', '26,607.00')(), 'pay'); assert.ok(r.has(/VAT is 1,250\.00/), r.open.join('\n')); });
  await t.test('the last sum forgets the cost', async () => { const r = await go(costs('1,250.00', '26,250.00')(), 'pay'); assert.ok(r.kinds.includes('arithmetic'), r.open.join('\n')); });
});

const trip = (rows, head = ['Name', 'Days', 'Daily rate', 'Allowance', 'Ticket', 'Total']) => () => [contract(), D('Cost of the trip.docx', { b: 'TRAVEL COSTS OF THE TEAM' }, [head, ...rows])];
run('several amounts in one row', [
  ['allowance, ticket and total', trip([['Omar Saleh', '4', '300', '1,200', '900', '2,100'], ['Lina Farah', '3', '300', '900', '850', '1,750'], ['Total', '', '', '2,100', '1,750', '3,850']])],
  ['the same in Arabic', trip([['عمر صالح', '4', '300', '1,200', '900', '2,100'], ['لينا فرح', '3', '300', '900', '850', '1,750']], ['الاسم', 'عدد الأيام', 'بدل اليوم', 'مجموع البدل', 'سعر التذكرة', 'المجموع'])],
  ['the allowance is wrong', trip([['Omar Saleh', '4', '300', '1,200', '900', '2,100'], ['Lina Farah', '3', '300', '960', '850', '1,810'], ['Huda Aziz', '2', '300', '600', '850', '1,450']]), /3 x 300 is 900\.00, not 960\.00/],
  ['the sum of the row is wrong', trip([['Omar Saleh', '4', '300', '1,200', '900', '2,100'], ['Lina Farah', '3', '300', '900', '850', '1,570'], ['Huda Aziz', '2', '300', '600', '850', '1,450']]), /1,750\.00, not 1,570\.00/],
]);

test('names of the price column in a list of prices', async (t) => {
  const list = (h, price) => D('Price list.docx', { b: 'PRICE LIST' }, [['Item', 'Unit', h], ['Bench drill', 'piece', price], ['Hand saw', 'piece', '45.00']]);
  for (const h of ['Each', 'Each, AED', 'Price in dirhams', 'AED', 'Agreed price', 'AED per piece', 'Tariff', 'السعر بالدرهم', 'سعر القطعة بالدرهم', 'سعر القطعة الواحدة', 'التعرفة']) await t.test(h, async () => {
    clean(await go([contract(), invoice('73'), list(h, '2,500.00')], 'pay'));
    const r = await go([contract(), invoice('73'), list(h, '2,050.00')], 'pay');
    assert.ok(r.kinds.includes('price'), `the other price was not seen\n${r.open.join('\n')}`);
  });
});

const packed = (head, rows, unit = 'Boxes', name = 'Packing list.docx') => () => [contract({ goods: '10 bench drills and 30 hand saws', price: 'AED 26,350' }), invoice('74', { rows: [['Description', unit, 'Unit price', 'Amount'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Hand saw', '30', '45.00', '1,350.00'], ['Subtotal', '', '', '26,350.00'], ['VAT 5%', '', '', '1,317.50'], ['Total', '', '', '27,667.50']] }), D(name, { b: 'PACKING LIST to invoice 74' }, [head, ...rows])];
run('a packing list with several numbers for one row', [
  ['pallets and boxes', packed(['Goods', 'Pallets', 'Boxes', 'Net weight kg', 'Gross weight kg'], [['Bench drill', '2', '10', '610', '640'], ['Hand saw', '1', '30', '45', '52'], ['Total', '3', '40', '655', '692']]), null, 'pay'],
  ['the unit is not named in the bill', packed(['Goods', 'Pallets', 'Cartons', 'Gross weight'], [['Bench drill', '2', '10', '640'], ['Hand saw', '1', '30', '52']], 'Qty'), null, 'pay'],
  ['the same in Arabic', packed(['الصنف', 'المنصات', 'الصناديق', 'الوزن القائم'], [['Bench drill', '2', '10', '640'], ['Hand saw', '1', '30', '52']], 'الصناديق'), null, 'pay'],
  ['one row has fewer boxes', packed(['Goods', 'Pallets', 'Boxes', 'Gross weight kg'], [['Bench drill', '2', '10', '640'], ['Hand saw', '1', '28', '52']]), /30 in the invoice 74, 28 delivered/, 'pay'],
  ['fewer boxes, and the unit is not named in the bill', packed(['Goods', 'Pallets', 'Cartons'], [['Bench drill', '2', '10'], ['Hand saw', '1', '28']], 'Qty'), /30 in the invoice 74, 28 delivered/, 'pay'],
]);
