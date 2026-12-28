// What was compared with nothing, counts from a log, days of a trip, one load in many papers, the wish in the text of the goal,
// and letters without quotes from the papers of the house. All texts are invented for this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, contract, invoice, policy, two, D, T } from './desk.js';
import { readGoal, openDesk, createMemory } from '../src/core/index.js';
import { signSheet } from '../src/core/sheet.js';

const clean = (r) => { assert.deepEqual(r.open, []); assert.equal(r.verdict, 'ready', r.s.sheet.summary); };
const says = (...res) => (r) => { for (const re of res) assert.ok(r.not.some((x) => re.test(x)), `${re} is not under "not checked"\n${r.not.join('\n')}`); };
const silent = (...res) => (r) => { for (const re of res) assert.ok(!r.not.some((x) => re.test(x)), `${re} is under "not checked"\n${r.not.join('\n')}`); };
// [name, folder, null | what must be open, goal, a check of more]
const run = (cause, list) => test(cause, async (t) => {
  for (const [name, files, bad = null, goal = 'sign', more = null] of list) await t.test(name, async () => {
    const r = await go(await Promise.all(files()), goal);
    if (!bad) clean(r);
    else {
      assert.equal(r.verdict, 'not ready', 'the mistake was not seen');
      assert.ok(r.has(bad), `not open: ${bad}\n${r.open.join('\n') || 'no open point'}`);
    }
    more?.(r);
  });
});

// ---------- A log that counts the things of the bill ----------

const service = () => D('Contract.docx', { b: 'SERVICE CONTRACT No. QR-31' }, 'Date: 5 January 2027', 'Buyer: Lamar Trading LLC', 'Supplier: Nadd Tools LLC', [['Service', 'Price for one visit, AED'], ['Pool cleaning', '100.00'], ['Garden care', '200.00']], 'The Buyer pays within 30 days after the invoice.');
const visits = (a, b, price = 100) => invoice('81', { rows: [['Service', 'Visits', 'Price per visit', 'Amount'], ['Pool cleaning', String(a), price.toFixed(2), (a * price).toFixed(2)], ['Garden care', String(b), '200.00', (b * 200).toFixed(2)], ['Total', '', '', (a * price + b * 200).toFixed(2)]] });
const days = (n) => [...Array(n).keys()].map((i) => `${i + 1} March 2027`);
const LOGS = {
  'one column for each thing': [['Week', 'Pool cleaning', 'Garden care'], ['1', '3', '1'], ['2', '2', '1'], ['3', '3', '2'], ['Total', '8', '4']],
  'the same without a total': [['Week', 'Pool cleaning', 'Garden care'], ['1', '3', '1'], ['2', '2', '1'], ['3', '3', '2']],
  'one row for each thing, weeks across': [['Service', 'Week 1', 'Week 2', 'Week 3', 'Total'], ['Pool cleaning', '3', '2', '3', '8'], ['Garden care', '1', '1', '2', '4']],
  'weeks across, no total': [['Service', 'Week 1', 'Week 2', 'Week 3'], ['Pool cleaning', '3', '2', '3'], ['Garden care', '1', '1', '2']],
  'one row for each visit': [['Date', 'Service', 'Worker'], ...days(12).map((d, i) => [d, i < 8 ? 'Pool cleaning' : 'Garden care', 'Omar Saleh'])],
};
const log = (rows) => D('Visits.docx', { b: 'VISITS IN MARCH' }, rows);
run('a log is added up and compared with the bill', Object.entries(LOGS).flatMap(([k, rows]) => [
  [k, () => [service(), visits(8, 4), log(rows)], null, 'pay'],
  [`${k}, one visit too many`, () => [service(), visits(9, 4), log(rows)], /"Pool cleaning": 9 .*8/, 'pay'],
]));
run('a log in Arabic', [
  ['clean', () => [arabService(), arabBill(31), arabLog()], null, 'pay'],
  ['more tests than in the log', () => [arabService(), arabBill(36), arabLog()], /36 .*31/, 'pay'],
]);
function arabService() { return D('عقد.docx', { b: 'عقد خدمات رقم خ-12' }, 'التاريخ: 5 يناير 2027', 'العميل: مدرسة النخيل', 'مقدم الخدمة: مختبر الواحة ذ.م.م', [['الخدمة', 'سعر الخدمة الواحدة بالدرهم'], ['فحص المياه', '60'], ['فحص الهواء', '90']], 'يدفع العميل خلال 30 يوما من تاريخ الفاتورة.'); }
function arabBill(n) { return D('فاتورة.docx', { b: 'فاتورة رقم 55' }, 'التاريخ: 5 مارس 2027', 'عقد رقم خ-12', [['الخدمة', 'العدد', 'سعر الوحدة', 'المبلغ'], ['فحص المياه', String(n), '60', String(n * 60)], ['فحص الهواء', '10', '90', '900'], ['المجموع', '', '', String(n * 60 + 900)]]); }
function arabLog() { return D('سجل الفحوص.docx', { b: 'سجل الفحوص لشهر فبراير' }, [['الأسبوع', 'فحص المياه', 'فحص الهواء'], ['1', '12', '3'], ['2', '9', '4'], ['3', '10', '3'], ['المجموع', '31', '10']]); }

test('a worker in many rows of a register is not a name that stands twice', async () => {
  const r = await go(await Promise.all([service(), visits(8, 4), log(LOGS['one row for each visit'])]), 'pay');
  assert.ok(!r.s.findings.some((f) => f.kind === 'name-twice'));
  const two = await go(await Promise.all([contract(), D('List.docx', { b: 'LIST OF PARTICIPANTS' }, [['No.', 'Name'], ['1', 'Omar Saleh'], ['2', 'Lina Farah'], ['3', 'Huda Aziz'], ['4', 'Omar Saleh'], ['5', 'Sami Rizk']])]));
  assert.ok(two.has(/"Omar Saleh" stands twice/));
});

run('a price list with two columns', [
  ['words and prices', () => [service(), visits(8, 4)], null, 'pay'],
  ['another price in the bill', () => [service(), visits(8, 4, 120)], /unit price is AED 100\.00 .* 120\.00/, 'pay'],
]);

// ---------- What was compared with nothing ----------

const bench = (head = 'Unit price') => D('Contract.docx', { b: 'SUPPLY CONTRACT No. QR-31' }, 'Date: 5 January 2027', 'Buyer: Lamar Trading LLC', 'Supplier: Nadd Tools LLC', 'The total contract price is AED 25,000, excluding VAT.', 'The Buyer pays within 30 days after the delivery.');
run('the sheet names what met nothing', [
  ['quantities and prices of a bill', () => [bench(), invoice('71')], null, 'pay', says(/The quantities and unit prices in "Invoice 71\.docx".*compared with nothing/)],
  ['they are not named when another list has them', () => [service(), visits(8, 4), log(LOGS['the same without a total'])], null, 'pay', silent(/The quantities|unit prices in/)],
  ['a paper without a common fact', () => [contract(), T('Parking.txt', 'Parking plan\nGate 3 is closed from 7 June 2027.\nThe fine is AED 350.')], null, 'sign', says(/What stands in "Parking\.txt".*AED 350\.00.*7 June 2027|What stands in "Parking\.txt".*AED 350\.00 and 7 June 2027/)],
  ['a column that nobody understands', () => [contract(), D('Tools.docx', { b: 'PRICE SCHEDULE to Contract No. QR-31' }, [['Description', 'Qty', 'Unit price', 'Amount', 'Noise level'], ['Bench drill', '10', '2,500.00', '25,000.00', '74'], ['Total', '', '', '25,000.00', '']]), D('Noise.docx', [['Tool', 'Noise level', 'Power use'], ['Drill A', '74', '750'], ['Drill B', '71', '620'], ['Drill C', '78', '900']])], null, 'sign', says(/"Noise level"|What stands in "Noise\.docx"/)],
  ['a value that only the letter has', () => [contract({ more: ['5. The warranty is 12 months.'] }), T('Letter.txt', 'Nadd Tools LLC\n2 January 2027\n\nDear Ms. Rahal,\n\nthe warranty is 12 months. We keep spare parts for 7 years.\n\nYours sincerely,\nBasil Qadri')], null, 'sign', says(/One value in "Letter\.txt".*7 years/)],
  ['a value that both papers have is not named', () => [contract({ more: ['5. The warranty is 12 months.'] }), T('Letter.txt', 'Nadd Tools LLC\n2 January 2027\n\nDear Ms. Rahal,\n\nthe warranty is 12 months.\n\nYours sincerely,\nBasil Qadri')], null, 'sign', silent(/value.? in "Letter\.txt"/)],
  ['in Arabic', () => [contract(), T('ملاحظة.txt', 'ملاحظة\nيغلق المستودع من 7 يونيو 2027.\nالغرامة 350 درهما.')], null, 'sign', says(/What stands in "ملاحظة\.txt".*350/)],
  ['one paper alone has no such line', () => [contract()], null, 'sign', silent(/compared with nothing/)],
]);

test('every value under "stands in no other file" really stands in no other file', async () => {
  const r = await go(await Promise.all([contract({ more: ['5. The warranty is 24 months. The penalty is 2% for each week.'] }), T('Letter.txt', 'Nadd Tools LLC\n2 January 2027\n\nDear Ms. Rahal,\n\nthe warranty is two years, the training takes 3 days and costs AED 900.\n\nYours sincerely,\nBasil Qadri')]));
  const line = r.not.find((x) => /in "Letter\.txt"/.test(x));
  assert.ok(line, r.not.join('\n'));
  assert.match(line, /AED 900\.00/);
  assert.doesNotMatch(line, /24 months|2 years/);
});

test('the lines about two languages name their file and come once', async () => {
  const approval = D('Approval.docx', { b: 'BUDGET APPROVAL / اعتماد الميزانية' }, 'The board approves the purchase of the bench drills for the workshop in this year.', 'يعتمد المجلس شراء المثاقب للورشة خلال هذا العام وفق الخطة المعتمدة.', 'The money comes from the budget of the workshop for new machines.', 'يصرف المبلغ من ميزانية الورشة المخصصة للآلات الجديدة في هذا العام.');
  const r = await go(await Promise.all([two(['1.2 The Buyer pays within 30 days.', '١-٢ يدفع المشتري خلال 30 يوما.']), approval]));
  const about = r.s.sheet.notChecked.filter((x) => /languages|meaning/.test(x.title));
  assert.ok(about.every((x) => /"[^"]+\.docx"/.test(x.title)), about.map((x) => x.title).join('\n'));
  assert.equal(new Set(about.map((x) => x.title)).size, about.length);
  assert.ok(about.filter((x) => /Approval/.test(x.title)).length <= 1);
});

test('a date with an open point is not on the line "no conflict"', async () => {
  const r = await go(await Promise.all([contract({ more: ['5. The term is 12 months, from 1 February 2027 to 31 January 2029.'] }), D('Order.docx', { b: 'ORDER No. 12' }, 'Date: 4 January 2027', 'Contract QR-31 runs from 1 February 2027 to 31 January 2028.')]));
  assert.ok(r.open.length);
  for (const x of r.s.sheet.checked.filter((y) => /no conflict/.test(y.title))) assert.ok(!x.evidence.some((e) => /2029/.test(e.mark)), x.evidence.map((e) => e.mark).join());
  assert.equal(r.open.filter((x) => /31 January 2029/.test(x)).length, 1, 'one wrong date is one point');
});

// ---------- A trip ----------

const order = (o = {}) => D('Travel order.docx', { b: 'TRAVEL ORDER No. 40' }, 'Date: 1 March 2027', `1. Send ${o.n ?? 'four'} employees to a fair in Muscat.`, `2. They leave on ${o.from ?? '10 April 2027'} and return on ${o.to ?? '14 April 2027'}.`, ...(o.nights === null ? [] : [`3. The hotel is booked for ${o.nights ?? '4 nights'}.`]));
const hotel = (o = {}) => D('Hotel.docx', { b: 'HOTEL BOOKING CONFIRMATION' }, 'Guest group: Lamar Trading LLC', [['Check-in', o.in ?? '10 April 2027'], ['Check-out', o.out ?? '14 April 2027'], ...(o.nights ? [['Nights', o.nights]] : []), ['Rooms', '4']]);
const team = (n = 4) => D('Team.docx', { b: 'LIST OF TRAVELLERS' }, [['No.', 'Name'], ...['Omar Saleh', 'Lina Farah', 'Huda Aziz', 'Sami Rizk', 'Dana Bitar'].slice(0, n).map((x, i) => [String(i + 1), x])]);
const tickets = (n, o = {}) => D('Invoice 9.docx', { b: 'INVOICE No. 9' }, 'Date: 5 March 2027', 'Travel order No. 40', [['Service', 'Quantity', 'Price', 'Amount'], [o.what ?? 'Air ticket Dubai to Muscat and back', String(n), '500.00', (n * 500).toFixed(2)], ['Hotel, room nights', String(o.rn ?? 16), '300.00', ((o.rn ?? 16) * 300).toFixed(2)], ['Total', '', '', (n * 500 + (o.rn ?? 16) * 300).toFixed(2)]]);
run('the days and the nights of a trip', [
  ['all papers fit', () => [order(), hotel(), team()]],
  ['the hotel ends one day too early', () => [order(), hotel({ out: '13 April 2027' }), team()], /4 nights from 10 April 2027 end on 14 April 2027/],
  ['the number of nights in the booking is wrong', () => [order({ nights: null }), hotel({ nights: '5' }), team()], /5 nights/],
  ['a booking in a sentence', () => [order({ nights: null }), T('Hotel.txt', 'Hotel confirmation\nWe booked 4 rooms. Arrival on 10 April 2027, departure on 14 April 2027, 4 nights.'), team()]],
  ['a booking in a sentence, wrong nights', () => [order({ nights: null }), T('Hotel.txt', 'Hotel confirmation\nWe booked 4 rooms. Arrival on 10 April 2027, departure on 14 April 2027, 3 nights.'), team()], /3 nights/],
  ['the hotel ends after the people are back', () => [order({ nights: null }), hotel({ out: '16 April 2027' }), team()], /hotel ends on 16 April 2027/],
  ['in Arabic', () => [D('أمر سفر.docx', { b: 'أمر سفر رقم 40' }, 'التاريخ: 1 مارس 2027', 'يسافر أربعة موظفين إلى مسقط لمدة 4 ليال.', 'تاريخ المغادرة: 10 أبريل 2027، تاريخ العودة: 14 أبريل 2027.'), D('حجز.docx', { b: 'تأكيد حجز الفندق' }, [['تاريخ الوصول', '10 أبريل 2027'], ['تاريخ المغادرة', '14 أبريل 2027'], ['عدد الليالي', '4']])]],
  ['in Arabic, wrong nights', () => [D('أمر سفر.docx', { b: 'أمر سفر رقم 40' }, 'التاريخ: 1 مارس 2027', 'يسافر أربعة موظفين إلى مسقط.', 'تاريخ المغادرة: 10 أبريل 2027، تاريخ العودة: 14 أبريل 2027.'), D('حجز.docx', { b: 'تأكيد حجز الفندق' }, [['تاريخ الوصول', '10 أبريل 2027'], ['تاريخ المغادرة', '14 أبريل 2027'], ['عدد الليالي', '6']])], /6 nights/],
]);
run('one ticket for each person', [
  ['as many tickets as people', () => [order(), team(), hotel(), tickets(4)], null, 'pay'],
  ['one ticket too many', () => [order(), team(), hotel(), tickets(5)], /5 in the invoice 9, and there are 4 people/, 'pay'],
  ['one visa too few', () => [order(), team(), hotel(), tickets(3, { what: 'Visa for Oman' })], /3 in the invoice 9, and there are 4 people/, 'pay'],
  ['a ticket there and a ticket back', () => [order(), team(), hotel(), tickets(8, { what: 'Bus ticket' })], null, 'pay'],
  ['a transfer is for the group', () => [order(), team(), hotel(), tickets(2, { what: 'Airport transfer' })], null, 'pay'],
  ['one room night too many', () => [order(), team(), hotel(), tickets(4, { rn: 17 })], /4 rooms for 4 nights make 16/, 'pay'],
]);

// ---------- One load ----------

const packing = (c = '960') => D('Packing list.docx', { b: 'PACKING LIST to invoice 18' }, [['Goods', 'Pallets', 'Cartons', 'Gross weight kg'], ['Plates', '14', '560', '11,200'], ['Mugs', '10', '400', '8,060'], ['Total', '24', c, '19,260']]);
const lading = (o = {}) => D('Draft bill of lading.docx', { b: 'BILL OF LADING (DRAFT)' }, 'Shipper: Nadd Ceramics LLC', [['Packages', 'Description of goods', 'Gross weight'], [`${o.p ?? 24} pallets`, `Tableware, ${o.c ?? 960} cartons`, `${o.w ?? '19,260'} kg`]]);
const freight = () => D('Invoice 18.docx', { b: 'COMMERCIAL INVOICE No. 18' }, 'Date: 1 February 2027', [['Goods', 'Cartons', 'USD per carton', 'USD'], ['Plates', '560', '10.00', '5,600.00'], ['Mugs', '400', '8.00', '3,200.00'], ['Total', '960', '', '8,800.00']], 'Gross weight 19,260 kg.');
const approve = 'Check the draft bill of lading against the other papers. I want to approve it.';
run('one load in all papers of a shipment', [
  ['all papers fit', () => [lading(), packing(), freight()], null, approve],
  ['other cartons', () => [lading({ c: 906 }), packing(), freight()], /960 cartons.*906/, approve],
  ['other pallets', () => [lading({ p: 26 }), packing(), freight()], /24 pallets.*26/, approve],
  ['another weight', () => [lading({ w: '19,620' }), packing(), freight()], /19,260 kg gross weight.*19,620/, approve],
]);

// ---------- The goal ----------

test('the wish in the text of the goal', async (t) => {
  for (const [text, preset, also = null] of [
    ['Compare both languages and tell me if I can sign the agreement.', 'sign', 'languages'], ['Do both texts say the same, and can we sign?', 'sign', 'languages'], ['Do the English and Arabic texts say the same?', 'languages'],
    ['قارن اللغتين وأخبرني هل يمكنني توقيع العقد', 'sign', 'languages'], ['Check the papers before I approve the invoice.', 'pay'], ['Please approve the payment', 'pay'], ['نريد اعتماد الفاتورة', 'pay'],
    ['I want to approve the bill of lading', 'sign'], ['Approve the contract', 'sign'], ['Can we pay this bill?', 'pay'], ['Do not check the languages. Can I sign?', 'sign'],
  ]) await t.test(text, () => { const g = readGoal(text); assert.equal(g.preset, preset); assert.equal(g.also ?? null, also); });
});
test('both wishes are checked', async () => {
  const files = [two(['1.2 The Buyer pays within 30 days.', '١-٢ يدفع المشتري خلال 45 يوما.']), D('Order.docx', { b: 'SERVICE ORDER No. 3' }, 'Date: 8 January 2027', 'This order belongs to Contract No. QR-13.')];
  const r = await go(await Promise.all(files), 'Compare both languages and tell me if I can sign.');
  assert.ok(r.has(/30 days/) && r.has(/QR-13/), r.open.join('\n'));
  const one = await go([contract()], 'Compare both languages and tell me if I can sign.');
  assert.equal(one.verdict, 'not ready');
  assert.ok(one.has(/two languages/), one.open.join());
});
test('the paper that the goal names is the paper to sign', async () => {
  const alone = await go(await Promise.all([lading(), T('Parking.txt', 'Parking plan\nGate 3 is closed from 7 June 2027.')]), approve, { pick: () => 'accept' });
  assert.equal(alone.verdict, 'not ready', 'nothing in the named paper was compared');
  const none = openDesk({ files: await Promise.all([packing()]), memory: createMemory() });
  let s = none.start('sign');
  while (!s.waiting && !s.done) s = (await none.next(s)).state;
  assert.match(s.questions[0].options.find((o) => o.id === 'accept').label, /not ready/);
});

// ---------- Letters ----------

test('a letter to the other side has no quote from a paper of the house', async () => {
  const files = await Promise.all([contract(), policy('1. The supplier must give a warranty of at least 12 months.'), D('Minutes.docx', { b: 'MINUTES OF THE PURCHASE COMMITTEE' }, 'Date: 3 January 2027', 'The committee decided to buy 10 bench drills from Nadd Tools LLC for AED 25,000.'),
    D('Quotation.docx', { b: 'QUOTATION No. Q-8' }, 'Nadd Tools LLC', '20 December 2026', [['Description', 'Qty', 'Unit price', 'Amount'], ['Bench drill', '10', '2,600.00', '26,000.00'], ['Total', '', '', '26,000.00']], 'Prices are without VAT.')]);
  const r = await go(files, 'sign', { pick: (q) => q.options.find((o) => o.effect?.type === 'letter')?.id ?? 'self' });
  const letters = r.s.fixes.filter((x) => x.type === 'letter');
  assert.ok(letters.length, 'a letter was written');
  for (const l of letters) for (const p of l.letter.points) assert.ok(!p.evidence.some((e) => ['Minutes.docx', 'Policy.docx'].includes(e.file)), JSON.stringify(p.evidence.map((e) => e.file)));
  const hidden = letters.flatMap((l) => l.letter.hidden);
  if (hidden.length) assert.match(letters[0].letter.note, /own papers/);
});

// ---------- One mistake, one point ----------

test('a wrong row and the total that follows from it are one point', async () => {
  const rows = [['Description', 'Qty', 'Unit price', 'Amount'], ['Bench drill', '10', '2,000.00', '20,000.00'], ['Vice', '10', '500.00', '5,900.00'], ['Total', '', '', '25,000.00']];
  const r = await go(await Promise.all([contract(), D('Prices.docx', { b: 'PRICE SCHEDULE to Contract No. QR-31' }, rows)]));
  assert.equal(r.open.filter((x) => /5,900|25,900/.test(x)).length, 1, r.open.join('\n'));
  const both = await go(await Promise.all([contract(), D('Prices.docx', { b: 'PRICE SCHEDULE to Contract No. QR-31' }, [...rows.slice(0, 3), ['Total', '', '', '25,400.00']])]));
  assert.ok(both.open.length >= 2, both.open.join('\n'));
});
test('one amount in two languages is counted once', async () => {
  const r = await go([two(['1.2 The deposit is AED 5,000 (five thousand dirhams).', '١-٢ مبلغ التأمين 5,000 درهم (خمسة آلاف درهم).'])]);
  assert.ok(r.s.sheet.checked.some((x) => /^1 amount in figures and in words agrees/.test(x.title)), r.s.sheet.checked.map((x) => x.title).join('\n'));
});

test('the page can ask for the sheet at every step', async () => {
  const desk = openDesk({ files: await Promise.all([contract(), invoice('71')]), memory: createMemory() });
  let s = desk.start('pay');
  while (!s.done && !s.waiting) { s = (await desk.next(s)).state; assert.ok(signSheet(s).verdictText); }
});
