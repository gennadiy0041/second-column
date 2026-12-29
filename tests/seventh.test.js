// A second look at the checks: small folders in other trades. Each one is right as it stands, and each wrong value must be found.
import test from 'node:test';
import assert from 'node:assert/strict';
import { D, T, folder, make } from './pairs.js';
import { go } from './desk.js';

const deal = (...l) => D('Contract.docx', { b: 'CONTRACT No. SL-44' }, 'Date: 11 January 2027', 'between Orbit Language School LLC (the "Client") and Coral Gate Works LLC (the "Contractor")', ...l);
const عقد = (...l) => D('عقد.docx', { b: 'عقد رقم SL-44' }, 'التاريخ: 11 يناير 2027', 'بين شركة أفق النخيل ذ.م.م (العميل) وشركة الحركة السليمة ذ.م.م (المقاول)', ...l);
const two = (...rows) => D('Contract.docx', { b: 'CONTRACT SL-45 / عقد SL-45' }, [['English', 'العربية'], ...rows]);
const letter = (...l) => T('Letter.txt', 'Coral Gate Works LLC', '12 January 2027', 'To: Orbit Language School LLC', '', ...l);
const خطاب = (...l) => T('رسالة.txt', 'شركة الحركة السليمة ذ.م.م', '12 يناير 2027', 'السادة شركة أفق النخيل ذ.م.م', ...l);

// 1. A number plate in a list of trips is no amount
folder('plates in a list of trips', 'pay', [
  D('Contract.docx', { b: 'CONTRACT No. TR-7' }, 'Date: 1 December 2026', 'Client: Tall Pines School LLC', 'Contractor: Royal Wheels LLC', '1. The price is AED 220.00 for each trip without VAT.'),
  T('Trips.csv', 'Day,Car,From,To', '3 December 2026,48213,School,Museum', '8 December 2026,48213,School,Port', '15 December 2026,48231,School,Farm', '17 December 2026,48213,School,Museum'),
  D('Invoice.docx', { b: 'INVOICE No. 90' }, 'Date: 31 December 2026', 'Contract No. TR-7', 'Supplier: Royal Wheels LLC', 'Buyer: Tall Pines School LLC', [['Service', 'Qty', 'Price', 'Amount'], ['Trips in December', '4', '220.00', '880.00'], ['VAT 5%', '', '', '44.00'], ['Total', '', '', 'AED 924.00']]),
], [[2, '880.00', '980.00', /./]]);

// 2. A wish of the other side is no term
test('"We would also like 5 days" is a question', async () => {
  const r = await go(make([deal('1. The Contractor trims 300 palm trees.', '2. The price is AED 21,000.00 without VAT.', '3. The Contractor repairs a mistake within 3 days.'), letter('We would also like 5 days for the repair of a mistake.')]));
  assert.deepEqual(r.open, []);
});

// 3. "authorises Mr. X to sign" with the dot of the title
folder('a power of attorney', 'sign', [
  D('Contract.docx', { b: 'CONTRACT No. FA-9' }, 'Date: 11 January 2027', 'Client: High Dune Falcons LLC', 'Contractor: Feather Clinic LLC', '1. The Contractor looks after 14 falcons.', '2. The price is AED 700.00 for each falcon and month.', 'Signed for the Client: Mr. Salem Rashid'),
  D('Power of attorney.docx', { b: 'POWER OF ATTORNEY' }, '5 January 2027', 'High Dune Falcons LLC authorises Mr. Salem Rashid to sign contracts for the care of the falcons.', 'Valid until 31 December 2027.'),
], [[1, 'Mr. Salem Rashid', 'Mr. Hamad Jaber', /Salem|Hamad/]]);

// 4. Temperatures
folder('two limits of temperature', 'sign', [
  deal('1. The Contractor stores the honey at not more than 25 °C and the wax at not more than 15 °C.', '2. The price is AED 9,000.00 without VAT.'),
  letter('We store your honey at not more than 25 °C.'),
], [[1, '25 °C', '35 °C', /25 °C.*35 °C/]]);
folder('a short note for the driver', 'sign', [
  deal('1. The ice must arrive at not more than -2 °C. The truck must be at -10 °C.', '2. The price is AED 9,000.00 without VAT.'),
  T('Driver.txt', 'Coral Gate Works LLC', 'Contract SL-44', 'Truck: -10 °C. Ice when it arrives: not more than -2 °C.'),
], [[1, 'Truck: -10', 'Truck: -1', /-10 °C.*-1 °C/]]);
folder('readings of a day are no limits', 'sign', [
  deal('1. The flowers are kept at 4 °C. In the shop they stand at up to 18 °C.', '2. The price is AED 640.00 for each tour without VAT.'),
  T('Test drive.txt', 'Coral Gate Works LLC', 'Test drive on 12 January 2027', 'Start: 5 °C', 'After one hour: 4 °C', 'Outside: 31 °C', 'Shop 3: 17 °C'),
]);
folder('work stops in the heat', 'sign', [
  deal('1. The Contractor washes the windows. The work stops when the temperature is above 45 °C.', '2. The price is AED 9,000.00 without VAT.'),
  letter('We stop when it is above 45 °C.'),
], [[1, 'above 45', 'above 54', /45 °C.*54 °C/]]);

// 5. The words of a clause in two languages
folder('liable unless', 'sign', [two(
  ['1. The Landlord is not liable for damage to cars unless he caused it.', '1. لا يتحمل المؤجر مسؤولية الأضرار التي تلحق بالسيارات ما لم يكن هو من سببها.'],
  ['2. The Tenant pays AED 900 each month.', '2. يدفع المستأجر 900 درهم كل شهر.'],
)], [[0, 'لا يتحمل المؤجر', 'يتحمل المؤجر', /liable/]]);
folder('he pays', 'sign', [two(
  ['1. The Contractor has the flight permit. He pays the fee for it.', '1. لدى المقاول تصريح الطيران، وهو من يدفع رسومه.'],
  ['2. The Client pays AED 900 each month.', '2. يدفع العميل 900 درهم كل شهر.'],
)], [[0, 'وهو من يدفع رسومه', 'ويدفع العميل رسومه', /contractor pays.*client pays/]]);
folder('allowed and forbidden, how often, free of charge', 'sign', [two(
  ['1. Only soft brushes are allowed. Soap is forbidden.', '1. يُسمح فقط بالفرش الناعمة، ويُحظر استخدام الصابون.'],
  ['2. The Contractor comes three times a year.', '2. يحضر المقاول ثلاث مرات في السنة.'],
  ['3. Copies with faults are printed again free of charge.', '3. تعاد طباعة النسخ المعيبة مجاناً.'],
  ['4. Prices are raised only once a year.', '4. ترفع الأسعار مرة واحدة فقط في السنة.'],
)], [
  [0, 'ويُحظر استخدام', 'ويُسمح باستخدام', /forbidden/],
  [0, 'ثلاث مرات', 'مرتين', /three times/],
  [0, 'المعيبة مجاناً', 'المعيبة على نفقة الناشر', /free of charge/],
]);

// 6. An amendment moves a day and the price
folder('an amendment with a new day', 'sign', [
  D('Contract.docx', { b: 'CONTRACT No. AP-3' }, 'Date: 15 November 2026', 'Client: Quick Queue LLC', 'Developer: Nine Bytes FZE', '1. The Developer builds an application.', '2. The price is AED 96,000.00 without VAT.', '3. The Client pays 25% at the start, 50% in the middle and 25% after the launch.', '4. The launch is on 1 April 2027.'),
  D('Amendment.docx', { b: 'AMENDMENT No. 1 to contract AP-3' }, 'Date: 4 January 2027', 'Client: Quick Queue LLC', 'Developer: Nine Bytes FZE', '1. The price goes up from AED 96,000.00 to AED 114,000.00 without VAT.', '2. The launch is on 3 May 2027 instead of 1 April 2027.'),
  T('Plan.txt', 'Nine Bytes FZE', 'Plan for contract AP-3', 'Launch: 3 May 2027', 'First payment 25% of AED 114,000.00: AED 28,500.00'),
], [[2, '3 May 2027', '13 May 2027', /13 May/], [1, 'to AED 114,000.00', 'to AED 111,000.00', /111,000/], [2, '25% of AED 114,000.00: AED 28,500.00', '25% of AED 96,000.00: AED 24,000.00', /96,000/]]);

// 7. Calculations in a sentence
folder('twice a year', 'sign', [deal('1. The Contractor tunes 14 pianos twice a year.', '2. The price is AED 350.00 for each piano, AED 9,800.00 a year, VAT included.')], [[0, '9,800.00', '8,900.00', /8,900/]]);
folder('a day before is no paid day', 'sign', [
  deal('1. The Contractor takes 18 guests to the reef on Friday, 5 March and on Saturday, 6 March 2027.', '2. The price is AED 260.00 for each guest and day, AED 9,360.00 in total, VAT included.', '3. The Client can cancel without a fee until 10 days before the first trip.'),
  letter('we dive on Friday, 5 March and Saturday, 6 March 2027.'),
], [[0, '9,360.00', '9,630.00', /9,630/], [1, 'Friday, 5 March', 'Friday, 12 March', /5 March.*12 March/]]);
folder('chairs less 10%', 'sign', [deal('1. The price is AED 27,000.00 without VAT.', '2. It holds a tent for AED 24,570.00 and 450 chairs x AED 6.00 = AED 2,700.00, less 10% = AED 2,430.00.')], [[0, '= AED 2,430.00', '= AED 2,340.00', /2,340/]]);
folder('two sums in one sentence', 'sign', [deal('1. The Client orders 45 cups at AED 62.00 each, that is AED 2,790.00, and 300 medals at AED 4.50 each, that is AED 1,350.00.', '2. Total: AED 4,140.00 without VAT.')], [[0, 'AED 2,790.00', 'AED 2,970.00', /2,970/], [0, 'AED 1,350.00', 'AED 1,530.00', /1,530/]]);
folder('a sum in an Arabic sentence', 'sign', [عقد('1- يورد المقاول 120 خيمة بسعر 480 درهماً للخيمة، أي 57,600 درهم.')], [[0, '57,600', '56,700', /56,700/]]);

// 8. "Swift pays 40%": the name of a firm is no bank code
folder('a firm with the name Swift', 'sign', [
  D('Order.docx', { b: 'PURCHASE ORDER No. 6120' }, 'Date: 11 January 2027', 'Buyer: Swift Parcel LLC', 'Supplier: Blue Thread LLC', [['Item', 'Qty', 'Unit price', 'Amount'], ['Jacket', '95', '110.00', '10,450.00'], ['Total without VAT', '', '', '10,450.00']], 'Swift pays 40% with the order and 60% after the delivery.'),
  D('Quotation.docx', { b: 'QUOTATION No. 511' }, 'Date: 5 January 2027', 'Blue Thread LLC', 'To: Swift Parcel LLC', [['Item', 'Qty', 'Unit price', 'Amount'], ['Jacket', '95', '110.00', '10,450.00'], ['Total without VAT', '', '', '10,450.00']], 'Payment: 40% with the order, 60% after the delivery.'),
], [[0, '40% with the order and 60%', '60% with the order and 40%', /60%/]]);

// 9. The same thing in the letter: hours, minutes, days of the week, quantities, the price of the order
folder('the hour of a show', 'sign', [
  deal('1. The Contractor plays two shows, on Tuesday, 9 February and on Thursday, 11 February 2027.', '2. Each show starts at 10:15 and takes 40 minutes.', '3. The price is AED 2,700.00, VAT included.'),
  T('Parents.txt', 'Orbit Language School LLC', '15 January 2027', 'Dear parents,', 'a puppet theatre comes to us on Tuesday, 9 February and on Thursday, 11 February.', 'Each show starts at 10:15 and takes 40 minutes.', 'The door of the hall opens at 9:50.'),
], [[1, 'starts at 10:15', 'starts at 10:45', /10:15.*10:45/], [1, 'takes 40 minutes', 'takes 70 minutes', /70/], [1, 'Thursday, 11 February', 'Thursday, 18 February', /18 February/]]);
folder('a bus before 7:20', 'sign', [
  عقد('1- تصل الحافلات إلى المدرسة قبل الساعة 7:20 صباحاً.', '2- السعر 84,000 درهم.'),
  خطاب('تصل الحافلات إلى المدرسة قبل الساعة 7:20 صباحاً.'),
], [[1, '7:20', '7:50', /7:20.*7:50/]]);
folder('an earlier hour fits', 'sign', [deal('1. The buses arrive at the school before 7:20.', '2. The price is AED 84,000.00.'), letter('The buses arrive at the school at 7:05.')]);
folder('two times for help', 'sign', [
  deal('1. When people are in the lift, help comes within 30 minutes. For other faults help comes within 6 hours.', '2. The price is AED 8,000.00 without VAT.'),
  T('Lift notice.txt', 'Orbit Language School LLC', '16 January 2027', 'If the lift stops, press the red button. Help comes within 30 minutes.', 'For other faults help comes within 6 hours.', 'The old lift had a warranty of 1 year.'),
], [[1, 'within 30 minutes', 'within 50 minutes', /30 minutes.*50 minutes/], [1, 'within 6 hours', 'within 9 hours', /9 hours/]]);
folder('days of the week', 'sign', [
  deal('1. The Contractor brings fresh towels every Monday, Wednesday and Friday.', '2. The price is AED 1.10 for each towel, without VAT.'),
  T('Info.txt', 'Orbit Language School LLC', 'Fresh towels come on Monday, Wednesday and Friday.'),
], [[1, 'Wednesday', 'Thursday', /Wednesday.*Thursday/]]);
folder('days of the week of another thing', 'sign', [
  deal('1. The Contractor brings fresh towels every Monday, Wednesday and Friday.', '2. The price is AED 1.10 for each towel, without VAT.'),
  T('Info.txt', 'Orbit Language School LLC', 'The library opens on Monday, Tuesday and Friday.'),
]);
folder('a letter about an order', 'sign', [
  D('Order.docx', { b: 'PURCHASE ORDER No. 811' }, 'Date: 11 January 2027', 'Buyer: Coral Villas LLC', 'Supplier: Tile House LLC', [['Item', 'Qty', 'Unit price', 'Amount'], ['Blue tile', '900', '14.00', '12,600.00'], ['White tile', '300', '12.50', '3,750.00'], ['Total without VAT', '', '', '16,350.00']], 'Delivery within 12 days after the order.'),
  T('كتاب المورد.txt', 'شركة بيت البلاط ذ.م.م', '15 يناير 2027', 'نؤكد استلام أمر الشراء رقم 811 بمبلغ 16,350.00 درهماً دون الضريبة.', 'نسلم 900 بلاطة زرقاء و300 بلاطة بيضاء خلال 12 يوماً من تاريخ الأمر.'),
], [[1, '16,350.00', '16,530.00', /16,350.*16,530/], [1, '900 بلاطة', '800 بلاطة', /900.*800/]]);
folder('a part of the goods', 'sign', [
  D('Order.docx', { b: 'PURCHASE ORDER No. 61' }, 'Date: 11 January 2027', 'Buyer: Marina View Hotel LLC', 'Supplier: Molten Light Studio FZE', '1. We order 3 lamps for the lobby, together AED 54,000.00 without VAT.'),
  T('Mail.txt', 'Molten Light Studio FZE', '18 January 2027', 'Two lamps are ready on 10 April, the third one on 20 April 2027.'),
]);

// 10. Not a term and not a price
folder('three months before the end', 'sign', [
  عقد('1- تبدأ مدة الإيجار في 1 فبراير 2027 وتنتهي في 31 يناير 2029.', '2- الإيجار السنوي 84,000 درهم.', '3- لا يتجدد العقد تلقائياً.'),
  خطاب('لا يتجدد العقد تلقائياً، لذلك نرجو التواصل معنا قبل نهاية المدة بثلاثة أشهر.'),
], [[1, 'لا يتجدد العقد', 'يتجدد العقد', /renew/]]);
folder('the cover of an insurance', 'sign', [
  D('Contract.docx', { b: 'BERTH CONTRACT No. BB-3' }, 'Date: 13 January 2027', 'Owner: Pelican Marina LLC', 'Client: Sea Breeze Tours LLC', '1. The Client keeps two boats in the marina.', '2. The price is AED 900.00 a month for each boat.', '3. The boats must have an insurance of at least AED 500,000.'),
  T('Insurance certificate.txt', 'Harbour Insurance LLC', 'Insured: Sea Breeze Tours LLC', 'Cover: AED 1,000,000 for each boat', 'Valid from 1 January 2027 to 31 December 2027'),
], [[1, 'AED 1,000,000', 'AED 100,000', /100,000/]]);

// 11. A sentence on the sheet must be true: the value stands in another clause
test('two files with another order of the clauses', async () => {
  const files = [
    D('Survey EN.docx', { b: 'SURVEY CONTRACT No. DS-5' }, 'Date: 7 January 2027', 'Client: Red Dune Quarries LLC. Contractor: Sky Lens Surveys LLC.', '1. The Contractor flies over the quarry with a drone and makes a map.', '2. The Client gets the map 12 days after the last flight.', '3. The price is AED 22,000 without VAT.'),
    D('Survey AR.docx', { b: 'عقد مسح رقم DS-5' }, 'التاريخ: 7 يناير 2027', 'العميل: شركة الكثيب الأحمر للمحاجر ذ.م.م. المقاول: شركة عدسة السماء للمسح ذ.م.م.', '1. يحلق المقاول بطائرة مسيّرة فوق المحجر ويعد خريطة له.', '2. السعر 22,000 درهم دون ضريبة القيمة المضافة.', '3. يستلم العميل الخريطة بعد 12 يوماً من آخر رحلة.'),
  ];
  const r = await go(make(files));
  assert.deepEqual(r.open, []);
  const said = r.s.findings.map((f) => f.title).join('\n');
  assert.doesNotMatch(said, /not in the (?:English|Arabic) text/);
  const bad = await go(make(files, [1, '22,000 درهم', '23,000 درهم']));
  assert.equal(bad.verdict, 'not ready');
});

// 12. From one day to another day
folder('a time with one wrong end', 'sign', [
  deal('1. The Contractor puts 32 hives on the field from 1 February to 15 April 2027.', '2. The price is AED 95.00 for each hive and month.'),
  T('Message.txt', 'Orbit Language School LLC', '20 January 2027', 'From 1 February to 15 April there are 32 hives on the field.'),
], [[1, '15 April', '25 April', /15 April.*25 April/]]);
folder('a time of another thing', 'sign', [
  deal('1. The Contractor puts 32 hives on the field from 1 February to 15 April 2027.', '2. The price is AED 95.00 for each hive and month.'),
  T('Message.txt', 'Orbit Language School LLC', '20 January 2027', 'From 1 February to 5 February the school has a holiday.'),
]);
folder('an order and a letter with the quantities', 'sign', [
  D('Contract.docx', { b: 'CONTRACT No. BT-410' }, 'Date: 14 January 2027', 'Client: Willow Tree Company LLC', 'Contractor: Red Dune Tours LLC', '1. The Contractor takes 24 people to the old town on 3 March 2027 and 18 people to the mountains on 5 March 2027.', '2. The price is AED 5,160.00, VAT included.'),
  D('Offer.docx', { b: 'QUOTATION No. 410' }, '8 January 2027', 'Red Dune Tours LLC', 'To: Willow Tree Company LLC', [['Tour', 'People', 'Price for one person', 'Amount'], ['Old town', '24', '95.00', '2,280.00'], ['Mountains', '18', '160.00', '2,880.00'], ['Total, VAT included', '', '', '5,160.00']]),
], [[0, '18 people', '16 people', /18.*16|16.*18/]]);

// 13. "From 21:00 to 6:00" with one wrong end
folder('working hours with one wrong end', 'sign', [
  deal('1. The Contractor sends one guard every night from 21:00 to 6:00.', '2. The price is AED 480.00 for each night.', '3. Cleaning is free of charge.'),
  T('House rules.txt', 'Orbit Language School LLC', '20 January 2027', 'The night guard works from 21:00 to 6:00.', 'Dinner is at 18:30. Visitors leave by 20:00.'),
], [[1, '21:00 to 6:00', '22:00 to 6:00', /21:00.*22:00/]]);
folder('other hours on a Friday and of another thing', 'sign', [
  deal('1. The sports hall is open for the children from 6:00 to 22:00.', '2. The price is AED 480.00 for each day.'),
  T('Notice.txt', 'Orbit Language School LLC', '20 January 2027', 'On Friday the sports hall is open for the children from 6:00 to 12:00.', 'The cafe in the hall is open from 7:00 to 22:00.', 'A bus for the teachers starts at 6:15.'),
]);
folder('hours in Arabic', 'sign', [
  D('عقد.docx', { b: 'عقد حراسة رقم ح-12' }, 'التاريخ: 14 يناير 2027', 'العميل: مدرسة المدار ذ.م.م', 'المقاول: شركة العين الساهرة ذ.م.م', '1- يعمل حارس واحد كل ليلة من الساعة 21:00 إلى الساعة 6:00.', '2- السعر 480 درهماً عن كل ليلة.'),
  T('تعليمات.txt', 'مدرسة المدار ذ.م.م', '20 يناير 2027', 'يعمل حارس الليل من الساعة 21:00 إلى الساعة 6:00.'),
]);
