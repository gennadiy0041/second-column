// Two digits that changed their places, or one other digit, in a number that two papers have for one thing.
// And numbers that only look alike: they must stay quiet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { D, T, X, make } from './pairs.js';
import { go } from './desk.js';
import { slip } from '../src/core/typo.js';

test('what a typing mistake in a number is', () => {
  assert.equal(slip('48215', '48251'), 'swap');
  assert.equal(slip('48215', '18245'), 'swap', 'also two digits that do not stand side by side');
  assert.equal(slip('48215', '48275'), 'digit');
  for (const [a, b] of [['48215', '48215'], ['48215', '4821'], ['48215', '48152'], ['K48215', 'M48215']]) assert.equal(slip(a, b), null);
});

const deal = (...l) => D('Contract.docx', { b: 'CONTRACT No. TR-12' }, 'Date: 3 May 2028', 'between Tall Palm Trading LLC (the "Buyer") and Ink and Paper LLC (the "Seller")', ...l, 'The price is AED 25,000 without VAT.');
const عقد = (...l) => D('عقد.docx', { b: 'عقد رقم TR-12' }, 'التاريخ: 3 مايو 2028', 'بين شركة النخلة العالية للتجارة ذ.م.م (المشتري) وشركة الحبر والورق ذ.م.م (البائع)', ...l, 'الثمن 25,000 درهم دون ضريبة القيمة المضافة.');
// [name, files, number of the file, right, wrong]: quiet with the right number, a mistake with the wrong one
const WRONG = [
  ['the number of meals', [deal('1. The Seller brings 260 lunch boxes on every school day.'), T('Offer.txt', 'OFFER 71', 'Ink and Paper LLC', 'We bring 260 lunch boxes a day.')], 1, '260', '206'],
  ['the number of meals, Arabic', [عقد('1. يورد البائع 260 وجبة غداء كل يوم دراسي.'), T('ملاحظة.txt', 'ملاحظة من المطبخ', 'نجهز 260 وجبة كل صباح.')], 1, '260', '620'],
  ['how much an aquarium holds', [deal('1. The Seller cleans three tanks of 900 litres, 1,400 litres and 350 litres.'), T('Offer.txt', 'OFFER 71', 'Ink and Paper LLC', 'Three tanks: 900 litres, 1,400 litres and 350 litres.')], 1, '350', '530'],
  ['how much an aquarium holds, in short', [deal('1. The Seller cleans three tanks of 900 litres, 1,400 litres and 350 litres.'), T('Offer.txt', 'OFFER 71', 'Ink and Paper LLC', 'Three tanks: 900 l, 1,400 l and 350 l.')], 1, '350', '530'],
  ['solar panels, with a thousands comma', [deal('1. The Seller washes 1,240 panels on the roof.'), T('Offer.txt', 'OFFER 71', 'Ink and Paper LLC', 'We wash 1240 panels.')], 1, '1240', '1420'],
  ['the frame of a car', [deal('1. The Seller sells one used van, chassis number WDB9634031L774512.'), T('Inspection.txt', 'INSPECTION REPORT', 'Van, chassis WDB9634031L774512', 'Brakes: good', 'Tyres: good')], 1, 'L774512', 'L774152'],
  ['a plate with a letter', [deal('1. The Seller sells the delivery van with the plate Sharjah 3 48231.'), T('Service book.txt', 'SERVICE BOOK', 'Van, plate Sharjah 3 48231', 'Last service: 2 April 2028')], 1, '48231', '48213'],
  ['the chip of a horse, Arabic', [عقد('1. يبيع البائع حصاناً عمره أربع سنوات، رقم الشريحة 784010002219.'), T('شهادة.txt', 'شهادة بيطرية', 'الحصان سليم وخالٍ من الأمراض.', 'رقم الشريحة: 784010002219')], 1, '2219', '2291'],
  ['a container', [deal('1. The Seller ships 900 boxes of paper in the container MSKU 7719204.'), T('Mail from the port.txt', 'From: gate@port.example', 'To: office@palm.example', 'Date: 9 May 2028', 'Subject: arrival', 'The container MSKU 7719204 is at gate 4.')], 1, '7719204', '7712904'],
  ['a passport in a list', [D('Order.docx', { b: 'TRAVEL ORDER No. TO-5' }, 'Date: 3 May 2028', 'Agency: Blue Fig Travel LLC', 'Client: Tall Palm Trading LLC', 'The guest is Mr Omar Haddad, passport N4471902.', 'Price: AED 4,000'), X('Guests.xlsx', { Guests: [['Name', 'Passport number', 'Room'], ['Omar Haddad', 'N4471902', '12'], ['Lina Saab', 'K8820117', '14']] })], 1, 'N4471902', 'N4471920'],
  ['a meter, Arabic', [عقد('1. يبيع البائع المحل رقم 4 مع عداد الكهرباء رقم 55100923.'), T('فاتورة الكهرباء.txt', 'كشف الكهرباء', 'رقم العداد: 55100923', 'القراءة: 1204')], 1, '55100923', '55100932'],
  ['a plot', [deal('1. The Seller sells the plot 6120448 in Al Barsha South.'), T('Plan.txt', 'SITE PLAN', 'Plot 6120448', 'Area: 1,200 square metres')], 1, '6120448', '6120484'],
  ['one other digit in a serial number', [deal('1. The Seller sells a printing press, serial number 88214067.'), T('Test report.txt', 'TEST REPORT', 'Printing press, serial number 88214067', 'All tests were good.')], 1, '88214067', '88314067'],
  ['one machine of a list has another number', [D('Contract.docx', { b: 'RENTAL CONTRACT No. TR-12' }, 'Date: 3 May 2028', 'between Tall Palm Trading LLC (the "Client") and Clear Day LLC (the "Company")', [['Machine', 'Serial number'], ['Sweeper', 'SW 40718'], ['Polisher', 'PL 55290'], ['Lift', 'SW 61025']], 'The price is AED 900 a month.'), T('Handover.txt', 'HANDOVER RECORD', 'Sweeper, serial number SW 40718', 'Polisher, serial number PL 55290', 'Lift, serial number SW 61025')], 1, 'SW 61025', 'SW 61052'],
  ['a lift of a list, in a mail', [D('Contract.docx', { b: 'SERVICE CONTRACT No. TR-12' }, 'Date: 3 May 2028', 'between Tall Palm Trading LLC (the "Client") and Clear Day LLC (the "Company")', '1. The Company checks the lifts EL-6120, EL-6135 and EL-6148 every month.', 'The price is AED 900 a month.'), T('Mail.txt', 'From: house@palm.example', 'To: office@clearday.example', 'Date: 1 May 2028', 'Subject: lifts', 'The lift EL-6135 makes a noise. Please look at it on your visit.')], 1, 'EL-6135', 'EL-6153'],
  ['a deposit', [deal('1. The Buyer pays a deposit of AED 13,840 for the glass roof when he signs.'), T('Deposit note.txt', 'DEPOSIT NOTE', 'Deposit for the glass roof: AED 13,840', 'Bank: Union Bank')], 1, '13,840', '13,480'],
  ['a deposit, Arabic', [عقد('1. يدفع المشتري عربوناً قدره 13,840 درهماً عن السقف الزجاجي عند التوقيع.'), T('إيصال.txt', 'إيصال عربون', 'عربون السقف الزجاجي: 13,840 درهماً')], 1, '13,840', '13,480'],
  ['a lift that the contract does not have', [deal('1. The Seller checks the lifts EL-6120, EL-6135 and EL-6148 every month.'), X('Visits.xlsx', { Log: [['Day', 'Lift', 'Work'], ['3 June 2028', 'EL-6120', 'oil'], ['3 June 2028', 'EL-6135', 'oil'], ['3 June 2028', 'EL-6148', 'lamp'], ['4 July 2028', 'EL-6120', 'brakes'], ['4 July 2028', 'EL-6135', 'brakes'], ['4 July 2028', 'EL-6148 ', 'brakes']] })], 1, 'EL-6148 ', 'EL-6184'],
  ['a share of a sum in a bill', [deal('1. The Buyer pays 35% of the price in advance.'), T('Bill for the first payment.txt', 'Bill 2028-77', 'Ink and Paper LLC, 4 May 2028', 'First payment 35% of AED 25,960.00', 'To pay now: AED 9,086.00')], 1, '9,086.00', '9,806.00'],
  ['a share of a sum in a bill, Arabic', [عقد('1. يدفع المشتري 35% من الثمن مقدماً.'), T('مطالبة.txt', 'مطالبة بالدفعة الأولى', 'الدفعة الأولى 35% من 25,960 درهماً', 'المطلوب الآن: 9,086 درهماً')], 1, '9,086', '9,806'],
];
const slips = (r) => r.s.findings.filter((f) => f.open && f.key.startsWith('slip:'));
for (const [name, files, i, a, b] of WRONG) test(`${name}: ${a} -> ${b}`, async () => {
  const good = await go(make(files));
  assert.deepEqual(slips(good).map((f) => f.title), []);
  const r = await go(make(files, [i, a, b]));
  assert.equal(r.verdict, 'not ready');
  const digits = (t) => t.replace(/[^\dA-Z]/g, '');
  assert.ok(r.open.some((t) => digits(t).includes(digits(b))), r.open.join('\n') || 'no open point');
});

test('one of four equal payments has two digits in another order', async () => {
  const plan = (v) => [deal('1. The Buyer pays the price in four equal payments.'), X('Payments.xlsx', { Plan: [['No.', 'Day', 'Amount AED'], ['1', '1 June 2028', '18450'], ['2', '1 July 2028', '18450'], ['3', '1 August 2028', v], ['4', '1 September 2028', '18450']] })];
  assert.deepEqual(slips(await go(make(plan('18450')))), []);
  assert.match(slips(await go(make(plan('18540'))))[0].title, /^One amount in .* is AED 18,540\.00, 3 others are AED 18,450\.00$/);
  assert.deepEqual(slips(await go(make(plan('18400')))), [], 'the last payment can be smaller');
});

const QUIET = [
  ['two numbers of boxes in one paper', [deal('1. The Seller brings 260 boxes in May and 206 boxes in June.'), T('Plan.txt', 'PLAN FOR JUNE', 'Ink and Paper LLC', '206 boxes')]],
  ['other things with the same digits', [deal('1. The Seller brings 260 boxes.'), T('Plan.txt', 'ROOM', 'Ink and Paper LLC', 'The store has 206 shelves and 620 lamps.')]],
  ['a year and a number', [deal('1. The Seller brings 2,082 boxes in May 2028.'), T('Plan.txt', 'PLAN', 'Ink and Paper LLC', 'The boxes come in 2028 boxes trucks. 2,082 boxes are ordered.')]],
  ['far from each other', [deal('1. The Seller brings 260 boxes.'), T('Plan.txt', 'STORE', 'Ink and Paper LLC', 'The store has room for 900 boxes.')]],
  ['two invoices one after the other', [deal('1. The Seller sells paper. He sends invoices.'), T('Invoice 20410.txt', 'INVOICE No. 20410', 'Date: 5 May 2028', 'Contract TR-12'), T('Invoice 20401.txt', 'INVOICE No. 20401', 'Date: 2 May 2028', 'Contract TR-12')]],
  ['two machines that both papers have', [deal('1. The Seller sells two presses, serial numbers 88214067 and 88214076.'), T('Test report.txt', 'TEST REPORT', 'Press 1, serial number 88214067', 'Press 2, serial number 88214076')]],
  ['one of two machines in a mail', [deal('1. The Seller sells two presses, serial numbers 88214067 and 88214076.'), T('Mail.txt', 'From: a@b.example', 'To: c@d.example', 'Date: 1 May 2028', 'Subject: press', 'The press with the serial number 88214076 is ready.')]],
  ['the passports of a couple', [D('Order.docx', { b: 'TRAVEL ORDER No. TO-5' }, 'Date: 3 May 2028', 'Agency: Blue Fig Travel LLC', 'Client: Tall Palm Trading LLC', 'The first guest is Mr Omar Haddad, passport N4471902.', 'Price: AED 4,000'), T('Wife.txt', 'Rana Haddad', 'Passport N4471903')]],
  ['two phones', [deal('1. The Buyer calls the office, phone 04 555 0172, one day before.'), T('Mail.txt', 'From: a@b.example', 'To: c@d.example', 'Date: 1 May 2028', 'Subject: hello', 'Our driver has the phone 04 555 0127.')]],
  ['a phone and a mobile, Arabic', [عقد('1. هاتف البائع 0501234765.'), T('رسالة.txt', 'من: a@b.example', 'إلى: c@d.example', 'هاتف السائق 0501234756.')]],
  ['a plate and a parking card', [deal('1. The Seller sells the van with the plate Dubai K 48231.'), T('Parking.txt', 'PARKING PERMIT', 'Permit No. 48213', 'Valid until 31 December 2028')]],
  ['two amounts for two things', [deal('1. The crane costs AED 2,150 a day.'), T('Mail.txt', 'From: a@b.example', 'To: c@d.example', 'Date: 1 May 2028', 'Subject: hotel', 'The hotel for the team costs AED 1,250.')]],
  ['two rows with prices that look alike', [deal('1. The Buyer orders desks for AED 1,450 and lamps for AED 1,540.'), T('Mail.txt', 'From: a@b.example', 'To: c@d.example', 'Date: 1 May 2028', 'Subject: lamps', 'The lamps for AED 1,540 are ready.')]],
  ['a list with one more lift', [deal('1. The Seller checks the lifts EL-6120, EL-6135 and EL-6148 every month.'), X('Visits.xlsx', { Log: [['Day', 'Lift', 'Work'], ['3 June 2028', 'EL-6120', 'oil'], ['3 June 2028', 'EL-6135', 'oil'], ['3 June 2028', 'EL-6148', 'lamp'], ['4 July 2028', 'EL-6149', 'brakes']] })]],
  ['a share of a sum and another sum', [deal('1. The Buyer pays 35% of the price in advance.'), T('Bill.txt', 'Bill 2028-77', 'First payment 35% of AED 25,960.00', 'Your last bill was AED 9,860.00 and it is paid.', 'To pay now: AED 9,086.00')]],
  ['numbers of other papers', [deal('1. The Seller follows his offer PQ-41235.'), T('Delivery.txt', 'DELIVERY NOTE DN-41253', 'Date: 9 May 2028', '900 boxes')]],
  ['two licences of two firms, Arabic', [عقد('1. رخصة البائع التجارية رقم 774512.'), T('رخصة المشتري.txt', 'رخصة تجارية رقم 903341', 'شركة النخلة العالية للتجارة ذ.م.م')]],
  ['dates and hours', [deal('1. The hall is open from 08:15 to 18:50 on 12.05.2028.'), T('Mail.txt', 'From: a@b.example', 'To: c@d.example', 'Date: 1 May 2028', 'Subject: hall', 'We come at 08:51 on 21.05.2028.')]],
];
for (const [name, files] of QUIET) test(`quiet: ${name}`, async () => assert.deepEqual(slips(await go(make(files))).map((f) => f.title), []));
