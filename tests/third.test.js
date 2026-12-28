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

// ---------- Letters, minutes, requests and approvals against the contract ----------

const letter = (text, o = {}) => T(o.name ?? 'Letter.txt', `Nadd Tools LLC\n${o.date ?? '2 January 2027'}\n\nDear Ms. Rahal,\n\n${text}\n\nYours sincerely,\nBasil Qadri`);
const minutes = (text, o = {}) => D(o.name ?? 'Minutes.docx', { b: `Minutes of the meeting of ${o.date ?? '2 January 2027'}` }, 'Present: Hala Rahal, Basil Qadri', text);
const rahal = (text, o = {}) => T(o.name ?? 'رسالة.txt', `من: مؤسسة ند للأدوات\nإلى: شركة لمار للتجارة\nالتاريخ: ${o.date ?? '2 يناير 2027'}\n\n${text}\n\nمع التحية`);
const arab = (...lines) => D('عقد.docx', { b: 'عقد توريد رقم م-31' }, 'التاريخ: 5 يناير 2027', 'المشتري: شركة لمار للتجارة ذ.م.م', 'المورد: مؤسسة ند للأدوات', 'يورد المورد 10 مثاقب للمشتري.', 'السعر الإجمالي للعقد 25,000 درهم دون ضريبة القيمة المضافة.', ...lines);
// [name, the words of the contract, the same in another paper, another value in the paper, what must be open]
const TERMS = [
  ['delivery', '5. All drills are handed over by 1 March 2027.', ['We will deliver the drills by 1 March 2027.', 'Delivery date: 1 March 2027', 'The drills will arrive at your workshop on 1 March 2027.'], ['We will deliver the drills by 21 February 2027.', 'The drills will be in your warehouse on 21 February 2027.', 'We agreed on 21 February 2027 instead of 1 March 2027 for the delivery.', 'The delivery moves from 1 March 2027 to 21 February 2027.'], /delivery date is 1 March 2027 .* 21 February 2027/],
  ['guarantee', '5. The Supplier gives a performance guarantee of 5% of the contract price.', ['The performance bond is 5%.'], ['The guarantee is 10% of the price.', 'The Supplier must give a bank guarantee for 10%.', 'A performance bond of 10% is needed.'], /guarantee is 5% .* 10%/],
  ['warranty', '5. The warranty is 12 months.', ['We give a warranty of one year.', 'Warranty: 12 months'], ['The warranty is 24 months.', 'Guarantee period: two years.', 'You get 24 months of warranty on every drill.'], /warranty is 12 months/],
  ['payment', '5. The Buyer pays each invoice within 45 days.', ['Your invoices are paid within 45 days.'], ['We pay your invoices within 30 days.', 'Payment terms: 30 days', 'The invoice is due in 30 days.'], /payment term is/],
  ['notice', '5. Each party can end this contract with a notice of 90 days.', ['The notice period is 90 days.', 'The notice is three months.'], ['The notice period is 60 days.', 'Both sides can end the contract with 60 days notice.'], /notice period is 90 days/],
  ['retention', '5. The Buyer keeps a retention of 5% until the end of the warranty.', ['The retention is 5%.'], ['The retention is 10%.', 'We keep 10% until the end of the warranty.'], /retention is 5% .* 10%/],
  ['advance', '5. The Buyer pays an advance of 20% on signature.', ['We agreed on an advance of 20%.'], ['We agreed on an advance of 30%.', 'Advance payment: 30%'], /advance payment is 20% .* 30%/],
  ['units', '5. The Supplier trains the staff of the Buyer.', ['Please send us 10 drills.', 'We confirm the order of 10 bench drills.'], ['We confirm the order of 8 bench drills.', 'The price for 8 bench drills is fine for us.'], /number of units is 10 .* 8/],
  ['start', '5. The contract starts on 1 February 2027.', ['The contract starts on 1 February 2027.'], ['The contract starts on 15 February 2027.'], /start date is 1 February 2027/],
];
test('a letter or minutes say what the contract says, or something else', async (t) => {
  for (const [name, clause, right, wrong, re] of TERMS) for (const [k, make] of [['letter', letter], ['minutes', minutes]]) {
    const deal = () => contract({ delivery: null, pay: name === 'payment' ? [] : ['3. The Buyer pays within 30 days after the delivery.'], more: [clause] });
    for (const s of right) await t.test(`${k}: ${s}`, async () => { const r = await go([deal(), make(s)]); clean(r); });
    for (const s of wrong) await t.test(`${k}: ${s}`, async () => { const r = await go([deal(), make(s)]); assert.ok(r.has(re), `not seen\n${r.open.join('\n') || r.verdict}`); assert.equal(r.open.length, 1, r.open.join('\n')); });
  }
});
test('the same in Arabic', async (t) => {
  for (const [name, clause, right, wrong, re] of [
    ['delivery', 'يسلم المورد المثاقب في موعد أقصاه 1 مارس 2027.', 'نسلم المثاقب يوم 1 مارس 2027.', ['نسلم المثاقب في موعد أقصاه 21 فبراير 2027.', 'موعد التوريد: 21 فبراير 2027', 'اتفقنا على 21 فبراير 2027 بدلا من 1 مارس 2027 للتسليم.'], /delivery date/],
    ['guarantee', 'يقدم المورد ضمان حسن تنفيذ بنسبة 5% من قيمة العقد.', 'ضمان حسن التنفيذ 5%.', ['ضمان حسن التنفيذ 10% من قيمة العقد.', 'يقدم المورد ضمانا بنكيا بنسبة 10%.', 'الكفالة البنكية 10%.'], /guarantee/],
    ['warranty', 'مدة الضمان 12 شهرا.', 'مدة الضمان سنة واحدة.', ['مدة الضمان 24 شهرا.', 'نقدم ضمانا لمدة سنتين على المثاقب.'], /warranty/],
    ['payment', 'يسدد المشتري كل فاتورة خلال 45 يوما.', 'تسدد الفواتير خلال 45 يوما.', ['يسدد المشتري الفاتورة خلال 30 يوما.', 'مدة السداد: 30 يوما'], /payment term/],
    ['notice', 'يجوز لكل طرف إنهاء العقد بإشعار مدته 90 يوما.', 'مهلة الإشعار 90 يوما.', ['مهلة الإشعار 60 يوما.', 'يمكن إنهاء العقد بإخطار قبل 60 يوما.'], /notice period/],
    ['advance', 'يدفع المشتري دفعة مقدمة بنسبة 20%.', 'الدفعة المقدمة 20%.', ['الدفعة المقدمة 30%.', 'اتفقنا على دفعة مقدمة قدرها 30%.'], /advance payment/],
  ]) {
    await t.test(`${name}: the same`, async () => clean(await go([arab(clause), rahal(right)])));
    for (const s of wrong) await t.test(s, async () => { const r = await go([arab(clause), rahal(s)]); assert.ok(r.has(re), `not seen\n${r.open.join('\n') || r.verdict}`); });
  }
});
run('which word is the last one', [
  ['the first letter had another date, the second letter has the date of the contract', () => [contract(), letter('We can deliver on 20 March 2027.', { name: 'First letter.txt', date: '10 December 2026' }), letter('We found a faster ship. We deliver on 1 March 2027.', { name: 'Second letter.txt', date: '20 December 2026' })], null, 'sign', explained],
  ['the contract has the date of the first letter', () => [contract(), letter('We deliver on 1 March 2027.', { name: 'First letter.txt', date: '10 December 2026' }), letter('We found a faster ship. We deliver on 20 February 2027.', { name: 'Second letter.txt', date: '20 December 2026' })], /1 March 2027 in the contract QR-31 and 20 February 2027 in "Second letter/],
  ['a question that nobody answered is only a note', () => [contract(), letter('Can you deliver by 20 February 2027?')], null, 'sign', (r) => assert.ok(r.s.sheet.verdictText.includes('note'), r.text)],
  ['a question and the answer yes', () => [contract(), T('Mails.txt', 'From: Hala Rahal, Lamar Trading LLC\nTo: Nadd Tools LLC\nDate: 20 December 2026\n\nCan you deliver by 20 February 2027?\n\nFrom: Basil Qadri, Nadd Tools LLC\nTo: Hala Rahal\nDate: 21 December 2026\n\nYes, that works for us.')], /20 February 2027/],
  ['the first of two deliveries', () => [contract(), letter('The first delivery comes on 10 February 2027. All drills are with you by 1 March 2027.')]],
  ['a letter about a part of the goods', () => [contract(), letter('Two of the drills are red. The other drills are blue.')]],
  ['the letter changes a signed contract, and the bill is paid', () => [contract(), letter('The delivery moves from 1 March 2027 to 4 March 2027.', { date: '20 February 2027' }), invoice('75')], null, 'pay'],
  ['a condition is no promise', () => [contract(), letter('If you order after 10 January 2027, we deliver by 20 March 2027.')]],
]);

// ---------- Who sells ----------

const offer = (rows, o = {}) => D(o.name ?? 'Quotation.docx', o.head ?? 'Nadd Tools LLC', { b: 'QUOTATION No. Q-8' }, '20 December 2026', [['Description', 'Qty', 'Unit price', 'Amount'], ...rows], 'Prices are without VAT.');
const sides = (...lines) => (price, n = '10') => D('Contract.docx', { b: 'SERVICE CONTRACT QR-31' }, 'Date: 5 January 2027', ...lines, `1. The price of the contract is AED ${price} without VAT.`, `2. The price is for ${n} bench drills.`);
const WHO = [
  ['reseller and customer', 'Reseller: Nadd Tools LLC', 'Customer: Lamar Trading LLC'],
  ['the Company in brackets', 'Parties: Lamar Trading LLC (the Owner) and Nadd Tools LLC (the Company).'],
  ['a clinic and a workshop', 'This contract is between Lamar Clinic LLC (the "Clinic") and Nadd Tools LLC (the "Workshop").'],
  ['hereinafter', 'between Lamar Trading LLC, hereinafter called "the Client", and Nadd Tools LLC, hereinafter called "the Installer"'],
  ['a line for the signature with both words', 'Printer: Nadd Tools LLC', 'Client: Lamar Trading LLC', 'The Client: ____________     The Printer: ____________'],
];
test('the supplier is found under any word, and its offer is compared', async (t) => {
  for (const [name, ...lines] of WHO) await t.test(name, async () => {
    const good = await go([sides(...lines)('25,000'), offer([['Bench drill', '10', '2,500.00', '25,000.00']])]);
    clean(good);
    assert.ok(good.s.findings.some((f) => f.kind === 'total' && f.status === 'agrees'), 'the prices were not compared');
    const bad = await go([sides(...lines)('26,000'), offer([['Bench drill', '10', '2,500.00', '25,000.00']])]);
    assert.ok(bad.kinds.includes('total'), bad.open.join('\n') || bad.verdict);
    assert.ok(!bad.not.some((x) => /another supplier/.test(x)));
  });
  await t.test('Arabic words', async () => {
    const deal = (price) => D('عقد.docx', { b: 'عقد صيانة رقم ص-12' }, 'التاريخ: 5 يناير 2027', 'أبرم هذا العقد بين:', 'فندق الواحة ذ.م.م، ويشار إليه فيما يلي بـ "الفندق"،', 'ومؤسسة ند للأدوات، ويشار إليها فيما يلي بـ "المؤسسة".', `قيمة العقد ${price} درهم دون ضريبة القيمة المضافة.`);
    const q = () => D('عرض.docx', 'مؤسسة ند للأدوات', { b: 'عرض سعر رقم 8' }, 'التاريخ: 20 ديسمبر 2026', [['البيان', 'الكمية', 'سعر الوحدة', 'المبلغ'], ['مثقاب', '10', '2,500.00', '25,000.00']], 'الأسعار دون ضريبة القيمة المضافة.');
    clean(await go([deal('25,000'), q()]));
    assert.ok((await go([deal('26,000'), q()])).kinds.includes('total'));
  });
  await t.test('the offer of another firm is not compared', async () => {
    const r = await go([sides('Reseller: Nadd Tools LLC', 'Customer: Lamar Trading LLC')('25,000'), offer([['Bench drill', '10', '2,700.00', '27,000.00']], { head: 'Orchid Machines LLC' })]);
    clean(r);
    assert.ok(r.not.some((x) => /another supplier/.test(x)), r.not.join('\n'));
  });
  await t.test('nobody knows whose offer it is', async () => {
    const plain = D('Contract.docx', { b: 'SERVICE CONTRACT QR-31' }, 'Date: 5 January 2027', '1. The price of the contract is AED 25,000 without VAT.');
    const r = await go([plain, offer([['Bench drill', '10', '2,500.00', '25,000.00']], { name: 'Offer A.docx' }), offer([['Bench drill', '10', '2,700.00', '27,000.00']], { name: 'Offer B.docx', head: 'Orchid Machines LLC' })]);
    assert.ok(!r.not.some((x) => /is from another supplier/.test(x)), r.not.join('\n'));
  });
});
run('rows of one product and columns without a known name', [
  ['70 and 15 in the order, 85 in the offer', () => [D('Order.docx', { b: 'ORDER FORM OF-3' }, 'Date: 5 January 2027', 'Reseller: Nadd Tools LLC', 'Customer: Lamar Trading LLC', [['Product', 'Seats', 'Months', 'AED per seat and month', 'AED'], ['Plan Pro', '70', '10', '9.00', '6,300.00'], ['Plan Pro, new seats', '15', '10', '9.00', '1,350.00'], ['Total', '', '', '', '7,650.00']]), D('Quotation.docx', 'Nadd Tools LLC', { b: 'QUOTATION No. Q-8' }, '20 December 2026', [['Item', 'Seats', 'Months', 'Price per seat and month', 'Total'], ['Plan Pro', '85', '10', '9.00', '7,650.00']], 'Prices are without VAT.')]],
  ['the last column has no known name', () => [sides('Reseller: Nadd Tools LLC', 'Customer: Lamar Trading LLC')('9,660', '46'), D('Quotation.docx', 'Nadd Tools LLC', { b: 'QUOTATION No. Q-8' }, '20 December 2026', [['Service', 'Units', 'AED per unit and year', 'AED per year'], ['Bench drills', '46', '210', '9,660']], 'Prices are without VAT.')]],
  ['the last column has no known name, and the contract has another sum', () => [sides('Reseller: Nadd Tools LLC', 'Customer: Lamar Trading LLC')('10,080', '46'), D('Quotation.docx', 'Nadd Tools LLC', { b: 'QUOTATION No. Q-8' }, '20 December 2026', [['Service', 'Units', 'AED per unit and year', 'AED per year'], ['Bench drills', '46', '210', '9,660']], 'Prices are without VAT.')], 'total'],
]);

// ---------- Papers that explain a difference ----------

const drills = (price, sum, o = {}) => D('Contract.docx', { b: 'SUPPLY CONTRACT No. QR-31' }, `Date: ${o.date ?? '5 January 2027'}`, 'Buyer: Lamar Trading LLC', 'Supplier: Nadd Tools LLC', [['Goods', 'Qty', 'Unit price', 'Amount'], ...(o.rows ?? [['Bench drill, 16 mm', '10', price, sum]]), ['Total without VAT', '', '', o.total ?? sum]], ...(o.more ?? []));
const quoteOf = (...rows) => D('Quotation.docx', 'Nadd Tools LLC', { b: 'QUOTATION No. Q-8' }, '20 December 2026', [['Description', 'Qty', 'Unit price', 'Amount'], ...rows], 'Prices are without VAT.');
const Q = () => quoteOf(['Bench drill, 16 mm', '10', '2,500.00', '25,000.00']);
const explains = (r) => { clean(r); assert.ok(r.s.findings.some((f) => f.status === 'explained'), 'nothing is marked as explained'); };
run('a letter or minutes explain the new price', [
  ['a discount in the minutes', () => [drills('2,425.00', '24,250.00'), Q(), minutes('Nadd Tools LLC agreed to a discount of 3% on its offer, so the price is now AED 24,250 without VAT, that is AED 2,425 for each drill. The committee accepts the offer.')], null, 'sign', explains],
  ['a discount in a letter of the supplier', () => [drills('2,425.00', '24,250.00'), Q(), letter('We are happy to give you a discount of 3% on our offer. The new total is AED 24,250.')], null, 'sign', explains],
  ['an Arabic letter with the discount', () => [drills('2,425.00', '24,250.00'), Q(), rahal('نوافق على خصم 3% من عرضنا، ليصبح السعر 24,250 درهما دون ضريبة القيمة المضافة.')], null, 'sign', explains],
  ['the old and the new price of a thing with a short name', () => [drills('2,400.00', '24,000.00'), Q(), letter('We agree: the price of one drill is AED 2,400 instead of AED 2,500.')], null, 'sign', explains],
  ['an old machine is taken back', () => [drills('', '', { rows: [['Bench drill, 16 mm', '10', '2,500.00', '25,000.00'], ['Old press, taken back by the Supplier', '1', '-1,500.00', '-1,500.00']], total: '23,500.00' }), Q(), letter('We agree to one change: we take your old press back and pay AED 1,500 for it.')], null, 'sign', explains],
  ['more people at the same price', () => [D('Contract.docx', { b: 'SERVICE CONTRACT No. QR-31' }, 'Date: 5 January 2027', 'Client: Lamar Trading LLC', 'Contractor: Nadd Guards LLC', 'Eight guards work at the gates. The price for one guard is AED 3,000 per month.', [['Service', 'AED per month'], ['8 guards', '24,000.00'], ['VAT 5%', '1,200.00'], ['Total per month', '25,200.00']]), D('Quotation.docx', 'Nadd Guards LLC', { b: 'QUOTATION No. Q-8' }, '20 December 2026', [['Gate', 'Guards', 'Price per guard and month', 'Amount per month'], ['North', '4', '3,000', '12,000'], ['South', '2', '3,000', '6,000'], ['Total', '6', '', '18,000']], 'Prices are without VAT.'), T('Mail.txt', 'From: Hala Rahal, Lamar Trading LLC\nTo: Nadd Guards LLC\nDate: 28 December 2026\n\nWe need two more guards at the south gate, so 8 guards instead of 6. We accept your price of AED 3,000 for one guard per month.')], null, 'sign', explains],
  ['the letter speaks of another discount', () => [drills('2,300.00', '23,000.00'), Q(), letter('We are happy to give you a discount of 3% on our offer. The new total is AED 24,250.')], /23,000/],
  ['the committee was refused the discount', () => [drills('2,425.00', '24,250.00'), Q(), letter('We are sorry. We cannot give you a discount of 3%. The price stays at AED 25,000.')], /24,250/],
  ['the letter says what the offer says, and the contract is wrong', () => [drills('2,600.00', '26,000.00'), Q(), letter('We confirm the order of 10 drills for AED 25,000 without VAT.')], /26,000/],
  ['another machine is taken back', () => [drills('', '', { rows: [['Bench drill, 16 mm', '10', '2,500.00', '25,000.00'], ['Old press, taken back by the Supplier', '1', '-1,500.00', '-1,500.00']], total: '23,500.00' }), Q(), letter('We agree to one change: we take your old press back and pay AED 1,800 for it.')], 'quantity'],
]);

// ---------- Calculations with more than one measure, and sums with parts ----------

const buses = (rate, total, term = '6 months') => D('Agreement.docx', { b: 'TRANSPORT AGREEMENT No. NT-7' }, 'Date: 5 January 2027', 'Client: Lamar Trading LLC', 'Carrier: Nadd Buses LLC', '1. The Carrier provides 4 buses.', `2. The price is ${rate}.`, `3. The total contract price is ${total}, excluding VAT.`, `4. The term is ${term}, from 1 February 2027 to 31 July 2027.`);
for (const say of ['AED 9,000 for one bus for one month', 'AED 9,000 per month for each bus', 'AED 9,000 a month per bus', 'AED 9,000 per bus per month', 'AED 9,000 for each bus in every month']) run(`the price of the whole term: ${say}`, [
  ['right', () => [buses(say, 'AED 216,000')]],
  ['a wrong total', () => [buses(say, 'AED 261,000')], /216,000/],
]);
run('the same in Arabic', ['للحافلة الواحدة عن الشهر الواحد', 'للحافلة في الشهر', 'شهريا للحافلة الواحدة', 'عن كل حافلة في الشهر'].flatMap((say) => [['216,000', null], ['261,000', /216,000/]].map(([sum, open]) => [`${say} ${sum}`, () => [D('اتفاقية.docx', { b: 'اتفاقية نقل رقم ن-7' }, 'التاريخ: 5 يناير 2027', 'العميل: شركة لمار للتجارة', 'الناقل: مؤسسة ند للنقل', 'يوفر الناقل 4 حافلات.', `السعر 9,000 درهم ${say}.`, `السعر الإجمالي للاتفاقية ${sum} درهم دون ضريبة القيمة المضافة.`, 'المدة 6 أشهر.')], open])));
const memo = (text) => D('Order.docx', { b: 'TRAVEL ORDER No. 34' }, 'Date: 5 January 2027', 'Four employees travel to Muscat.', text);
run('a total and what it is made of', [
  ['of which', () => [memo('The total cost is AED 16,400, of which AED 11,700 are for the allowance and AED 4,700 for the tickets.')]],
  ['made up of', () => [memo('The total is AED 16,400, made up of AED 11,700 for the allowance and AED 4,700 for the tickets.')]],
  ['one part only', () => [memo('The total cost is AED 16,400, of which AED 11,700 are for the allowance.')]],
  ['Arabic', () => [D('قرار.docx', { b: 'قرار إيفاد رقم 34' }, 'التاريخ: 5 يناير 2027', 'المبلغ الإجمالي 16,400 درهم، منه 11,700 درهم بدل سفر و4,700 درهم للتذاكر.')]],
  ['the parts are more than the total', () => [memo('The total cost is AED 16,400, of which AED 11,700 are for the allowance and AED 7,400 for the tickets.')], 'arithmetic'],
  ['Arabic, the parts are more than the total', () => [D('قرار.docx', { b: 'قرار إيفاد رقم 34' }, 'التاريخ: 5 يناير 2027', 'المبلغ الإجمالي 16,400 درهم، منه 11,700 درهم بدل سفر و7,400 درهم للتذاكر.')], 'arithmetic'],
]);
test('two currencies in one sentence are two amounts', async () => clean(await go([D('Order.docx', { b: 'ORDER FORM No. OF-3' }, 'Date: 5 January 2027', 'Reseller: Nadd Tools LLC', 'Customer: Lamar Trading LLC', [['Product', 'Seats', 'USD per seat', 'USD'], ['Plan Pro', '40', '50.00', '2,000.00'], ['Total', '', '', '2,000.00']], 'The Customer pays in dirhams at the rate of 3.6725 for one US dollar: AED 7,345.00.')])));
test('words in another currency are still a mistake', async () => { const r = await go([contract({ price: 'AED 25,000 (twenty-five thousand US dollars)' })]); assert.ok(r.kinds.includes('words'), r.verdict); });

// ---------- What the agent offers when a calculation does not fit ----------

test('a value that also stands in words or in another paper is not corrected by default', async () => {
  let q = null;
  const wrong = () => buses('AED 9,000 for one bus for one month', 'AED 216,000 (two hundred sixteen thousand dirhams)', '5 months');
  await go([wrong()], 'sign', { pick: (x) => { if (/calculation/.test(x.text)) q ??= x; return 'self'; } });
  assert.ok(q, 'no question');
  assert.equal(q.suggest ?? null, null);
  assert.match(q.options[0].label, /216,000\.00 is right\. It also stands in words/);
});
test('the corrected copy changes figures and words together', async () => {
  const r = await go([buses('AED 9,000 for one bus for one month', 'AED 261,000 (two hundred sixty-one thousand dirhams)')], 'sign', { pick: () => 'a' });
  assert.ok(r.copy.some((x) => x.includes('AED 216,000 (two hundred sixteen thousand dirhams), excluding VAT.')), r.copy?.join('\n'));
});

// ---------- Replacements in a list of people ----------

const PEOPLE = ['Faisal Rahman', 'Sunil Kumar', 'Mohammed Ayub', 'Ramesh Bahadur', 'Joseph Antony', 'Karim Sheikh', 'Imran Ali'];
const roster = (n, spare) => D('Staff list.docx', { b: 'LIST OF THE CLEANERS' }, [['No.', 'Name', 'Shift', 'Remark'], ...PEOPLE.slice(0, n).map((x, i) => [String(i + 1), x, 'morning', '']), ...(spare ? [[String(n + 1), 'Youssef Ndaye', '', spare]] : [])]);
const cleaners = (n) => contract({ goods: 'cleaning services', delivery: null, more: [`4. ${n} cleaners work in the building of the Buyer.`] });
run('a person who only replaces the others', [
  ['six and a replacement', () => [cleaners(6), roster(6, 'replacement for holidays')]],
  ['six and a stand-by', () => [cleaners(6), roster(6, 'stand-by')]],
  ['seven with the replacement', () => [cleaners(7), roster(6, 'reserve')]],
  ['one more without a remark', () => [cleaners(5), roster(6)], 'headcount'],
  ['two missing', () => [cleaners(7), roster(5, 'replacement')], 'headcount'],
]);
test('the person can say that both numbers are right', async () => {
  const r = await go([cleaners(5), roster(6)], 'sign', { pick: () => 'accept' });
  assert.equal(r.verdict, 'ready', r.open.join('\n'));
});
