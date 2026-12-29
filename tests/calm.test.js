// False alarms: folders that are right, and one wrong value in each of them that must still be found.
import { D, T, X, folder } from './pairs.js';

const deal = (...l) => D('Contract.docx', { b: 'CONTRACT No. HL-71' }, 'Date: 3 May 2028', 'between Tall Palm Trading LLC (the "Client") and Clear Day LLC (the "Contractor")', ...l);
const عقد = (...l) => D('عقد.docx', { b: 'عقد رقم HL-71' }, 'التاريخ: 3 مايو 2028', 'بين شركة النخلة العالية للتجارة ذ.م.م (العميل) وشركة اليوم الصافي ذ.م.م (المقاول)', ...l);

// 1. A percent of the work that is done, and not of the whole price
folder('a certificate for a part of the work', 'pay', [
  deal('2. The price is AED 300,000.00 without VAT.', '3. From each certificate 10% is kept as retention. 20% of the work done is taken to recover the advance.'),
  T('Certificate 1.txt', 'PAYMENT CERTIFICATE No. 1, contract HL-71', '30 June 2028', 'work done until now         60,000.00', 'retention 10%              -6,000.00', 'recovery of advance 20%   -12,000.00', 'to pay now                 42,000.00  + VAT'),
], [[1, '-6,000.00', '-6,900.00', /6,900/]]);
folder('a certificate as a table', 'pay', [
  deal('2. The price is AED 300,000.00 without VAT.', '3. From each certificate 5% is kept as retention.'),
  D('Certificate.docx', { b: 'PAYMENT CERTIFICATE No. 2' }, 'Contract HL-71, 31 July 2028', [['Value of the work done', 'AED 80,000.00'], ['Retention 5%', 'AED 4,000.00'], ['To pay', 'AED 76,000.00']]),
], []);
folder('a certificate in Arabic', 'pay', [
  عقد('2. الثمن 300,000.00 درهم دون ضريبة القيمة المضافة.', '3. يُحتجز 10% من كل مستخلص.'),
  D('مستخلص.docx', { b: 'مستخلص رقم 1' }, 'العقد HL-71، 30 يونيو 2028', 'قيمة الأعمال المنجزة 60,000.00 درهم.', 'المحتجز 10% أي 6,000.00 درهم.'),
], []);

// 2. An amendment has changed the number
folder('more workers after an amendment', 'sign', [
  deal('1. The Contractor sends five cleaners every day.', '2. The price for one cleaner is AED 2,000.00 a month, that is AED 10,000.00 a month, without VAT.'),
  D('Amendment 1.docx', { b: 'AMENDMENT No. 1 to contract HL-71' }, 'Date: 1 June 2028', '1. The number of cleaners is now seven instead of five.', '2. The price is AED 14,000.00 a month without VAT.'),
  T('July list.csv', 'No,Name,Card', ...['Ana Pinto', 'Omar Shaker', 'Lars Holt', 'Mei Tan', 'Ivan Dobrev', 'Rosa Klein', 'Hugo Marsh'].map((n, i) => `${i + 1},${n},C-${310 + i * 7}`)),
], []);
folder('more workers after an amendment, Arabic', 'sign', [
  عقد('1. يوفر المقاول أربعة حراس يومياً.', '2. الثمن 12,000 درهم شهرياً دون ضريبة القيمة المضافة.'),
  D('ملحق.docx', { b: 'ملحق رقم 1 للعقد HL-71' }, 'التاريخ: 1 يونيو 2028', '1- يصبح عدد الحراس ستة بدلاً من أربعة.', '2- يصبح الثمن 18,000 درهم شهرياً دون ضريبة القيمة المضافة.'),
  T('كشف الحراس.csv', 'م,الاسم,رقم البطاقة', '1,راجيش كومار,G-11', '2,أنور حسين,G-19', '3,ديفيد أوكيلو,G-23', '4,سونيل ثابا,G-31', '5,كمال أودين,G-38', '6,بيجوي داس,G-44'),
], []);
folder('more lamps after an amendment', 'sign', [
  deal('1. The Contractor puts up 40 lamps in the hall.', '2. The price is AED 20,000.00 without VAT.'),
  D('Amendment 1.docx', { b: 'AMENDMENT No. 1 to contract HL-71' }, 'Date: 1 June 2028', '1. The number of lamps goes up from 40 to 52.', '2. The price goes up from AED 20,000.00 to AED 26,000.00 without VAT.'),
  D('Price schedule rev B.docx', { b: 'PRICE SCHEDULE to contract HL-71, revision B' }, [['Item', 'Qty', 'Unit price', 'Amount'], ['Lamp 60 W', '52', '500.00', '26,000.00'], ['Total', '', '', '26,000.00']]),
], [[2, '52', '57', /5[27]/]]);

// 3. A new version that takes the place of the old one
const quote = (rev, more, qty, sum) => D(`Quote 77 rev ${rev}.docx`, { b: `QUOTATION Q-77, revision ${rev}` }, 'Clear Day LLC, 20 April 2028', 'To: Tall Palm Trading LLC', ...more, [['Item', 'Qty', 'Unit price', 'Amount'], ['Garden bench', String(qty), '400.00', sum], ['Total without VAT', '', '', sum]]);
const order = (rev) => D('Order.docx', { b: 'PURCHASE ORDER PO-19' }, 'Date: 3 May 2028', 'Buyer: Tall Palm Trading LLC', 'Supplier: Clear Day LLC', `We order as in your quotation Q-77, revision ${rev}.`, [['Item', 'Qty', 'Unit price', 'Amount'], ['Garden bench', '12', '400.00', '4,800.00'], ['Total without VAT', '', '', '4,800.00']]);
folder('the new version says that it replaces the old one', 'sign', [quote(1, [], 20, '8,000.00'), quote(2, ['It takes the place of revision 1.'], 12, '4,800.00'), order(2)], [[2, '12', '15', /15|12/]]);
folder('the order names the new version', 'sign', [quote(1, [], 20, '8,000.00'), quote(2, [], 12, '4,800.00'), order(2)], []);
folder('the new version cancels the old one, Arabic', 'sign', [
  D('عرض 77 نسخة 1.docx', { b: 'عرض سعر رقم Q-77 النسخة 1' }, 'شركة اليوم الصافي ذ.م.م، 20 أبريل 2028', 'السادة شركة النخلة العالية للتجارة ذ.م.م', [['الصنف', 'الكمية', 'سعر الوحدة', 'المبلغ'], ['مقعد حديقة', '20', '400.00', '8,000.00'], ['المجموع دون ضريبة', '', '', '8,000.00']]),
  D('عرض 77 نسخة 2.docx', { b: 'عرض سعر رقم Q-77 النسخة 2' }, 'شركة اليوم الصافي ذ.م.م، 25 أبريل 2028', 'السادة شركة النخلة العالية للتجارة ذ.م.م', 'هذه النسخة تلغي النسخة 1 وتحل محلها.', [['الصنف', 'الكمية', 'سعر الوحدة', 'المبلغ'], ['مقعد حديقة', '12', '400.00', '4,800.00'], ['المجموع دون ضريبة', '', '', '4,800.00']]),
  D('أمر شراء.docx', { b: 'أمر شراء رقم PO-19' }, 'التاريخ: 3 مايو 2028', 'المشتري: شركة النخلة العالية للتجارة ذ.م.م', 'المورد: شركة اليوم الصافي ذ.م.م', 'حسب عرضكم Q-77.', [['الصنف', 'الكمية', 'سعر الوحدة', 'المبلغ'], ['مقعد حديقة', '12', '400.00', '4,800.00'], ['المجموع دون ضريبة', '', '', '4,800.00']]),
], []);

// 4. The number of a clause is not a quantity
folder('clause numbers in front of a heading', 'pay', [
  deal('1 Goods. Boxes with toys of the Client.', '2 Transport. AED 30.00 for each box.', '3 Storage. AED 12.00 for each box and month, without VAT.', '4 Payment. 30 days from the date of the bill.'),
  D('Bill.docx', { b: 'INVOICE No. 5521' }, 'Date: 2 July 2028', 'Contract No. HL-71', 'Supplier: Clear Day LLC', 'Buyer: Tall Palm Trading LLC', [['Service', 'Qty', 'Rate', 'Amount'], ['Storage', '150', '12.00', '1,800.00'], ['Transport', '40', '30.00', '1,200.00'], ['Total without VAT', '', '', '3,000.00']]),
], [[1, '1,200.00', '1,250.00', /1,2[05]0/]]);

// 5. Cheques whose days can be read in two ways
folder('four cheques', 'sign', [
  D('Lease.docx', { b: 'LEASE CONTRACT No. HL-71' }, 'Date: 20 January 2028', 'Landlord: Tall Palm Trading LLC', 'Tenant: Clear Day LLC', '2. The lease begins on 1 March 2028 and ends on 28 February 2029.', '4. The rent of AED 84,000 for the year is paid with four cheques of AED 21,000 each.'),
  X('Cheques.xlsx', { Cheques: [['Cheque', 'Day', 'Amount', 'For'], ['771', '1/3/2028', '21000', 'rent'], ['772', '1/6/2028', '21000', 'rent'], ['773', '15/9/2028', '21000', 'rent'], ['774', '1/12/2028', '21000', 'rent']] }),
], [[1, ['774', '1/12/2028', '21000', 'rent'], ['', '', '', ''], /cheques/]]);

// 6. A list of other people
folder('pupils in the contract, drivers in the list', 'sign', [
  deal('1. The Contractor drives 64 pupils to school with four buses.', '2. The price is AED 30,000 a month without VAT.'),
  X('Licences of the drivers.xlsx', { Drivers: [['Name', 'Licence', 'Valid until'], ['Rafiq Miah', '771043', '14/11/2030'], ['Samir Bishara', '558120', '22/09/2030'], ['Yasir Halabi', '904417', '21/01/2031'], ['Lars Holt', '330916', '30/06/2031']] }),
], []);
folder('waiters in the offer, hosts of the tables in the list', 'sign', [
  D('Offer.docx', { b: 'QUOTATION Q-77' }, 'Clear Day LLC, 20 April 2028', 'To: Tall Palm Trading LLC', [['Item', 'Number', 'Price', 'Amount'], ['Dinner', '80 guests', '150.00', '12,000.00'], ['Service staff', '6 people', '300.00', '1,800.00'], ['', '', 'before VAT', '13,800.00']], 'Accepted by the client on 2 May 2028.'),
  T('Seats.csv', 'Table,Host,Seats', '1,A. Pinto,10', '2,O. Shaker,10', '3,L. Holt,10', '4,M. Tan,10', '5,I. Dobrev,10', '6,R. Klein,10', '7,H. Marsh,10', '8,N. Farouk,10'),
], []);

// 7. The last row of a column
const pallets = (word, out = '45') => X('Pallets June.xlsx', { June: [['Day', 'In', 'Out', 'In store'], ['1 June, start', '', '', '90'], ['8 June', '25', '', '115'], ['15 June', '', '30', '85'], ['22 June', '12', '', '97'], ['27 June', '', '15', '82'], [word, '37', out, '82']] });
const bill = D('Bill.docx', { b: 'INVOICE No. 5521' }, 'Date: 2 July 2028', 'Contract No. HL-71', 'Supplier: Clear Day LLC', 'Buyer: Tall Palm Trading LLC', [['Service', 'Qty', 'Rate', 'Amount'], ['Pallets in', '37', '14.00', '518.00'], ['Pallets out', '45', '16.00', '720.00'], ['Total without VAT', '', '', '1,238.00']]);
const store = deal('1. The Contractor stores pallets of the Client.', '2. The price is AED 14.00 for each pallet in and AED 16.00 for each pallet out, without VAT.');
for (const w of ['30 June, closing', 'End of June', 'Together']) folder(`a last row with the sum: ${w}`, 'pay', [store, pallets(w), bill], []);

// 8. A wage for a month and a contract for two years; a total that has more lines than two
folder('a wage for a month', 'sign', [
  D('Employment contract.docx', { b: 'EMPLOYMENT CONTRACT' }, 'Date: 3 May 2028', 'Employer: Tall Palm Trading LLC', 'Employee: Ms. Rosa Klein', '2. Work begins on 1 June 2028. The contract is for two years.', '4. Monthly wage: basic salary AED 6,000.00, housing allowance AED 2,500.00, transport allowance AED 700.00, total AED 9,200.00.'),
  T('Offer letter.txt', 'Tall Palm Trading LLC', '24 April 2028', 'Dear Ms. Rosa Klein,', 'we offer you AED 9,200 a month: basic salary 6,000, housing 2,500 and transport 700.', 'You begin on 1 June 2028.'),
], []);
folder('a statement with two taxes', 'sign', [
  deal('2. The fee is AED 9,000.00 for the season, plus VAT 5%. Power is AED 0.50 for each kWh, plus VAT.'),
  X('Statement.xlsx', { Statement: [['Clear Day LLC, final statement, contract HL-71'], ['Fee for the season', '9000'], ['VAT 5% on the fee', '450'], ['Power 800 kWh at 0.50', '400'], ['VAT 5% on power', '20'], ['Charges in total', '9870'], ['Paid on 3 May 2028', '9450'], ['Still owed', '420']] }),
], [[1, ['Charges in total', '9870'], ['Charges in total', '9970'], /9,[89]70/]]);

// 9. The person who signs for the caterer is not another caterer
folder('a name in the line for the signature', 'sign', [
  D('Quotation.docx', { b: 'QUOTATION Q-77' }, 'Clear Day Catering', '20 April 2028', 'To: Tall Palm Trading LLC', 'Dinner for 80 guests: AED 12,000.00 without VAT.'),
  D('Event order.docx', { b: 'EVENT ORDER EO-15' }, 'This order turns our quotation Q-77 into a contract.', 'Date: 3 May 2028', [['Client', 'Tall Palm Trading LLC'], ['Guests', '80']], 'Price: AED 12,000.00 without VAT.', 'Client: ______________      Caterer: Rosa Klein, events'),
], [[1, 'AED 12,000.00', 'AED 21,000.00', /[12][12],000/]]);

// 10. A firm whose name begins with a word for a number: "Swift", "Mobile"
folder('a firm with the name SwiftBox', 'sign', [
  D('Moving contract.docx', { b: 'Moving contract - عقد نقل' }, 'SwiftBox moves the office of Tall Palm Trading LLC on 19 June 2028.', 'تنقل سويفت بوكس مكتب شركة النخلة العالية للتجارة يوم 19 يونيو 2028.', 'The price is AED 4,000.00 without VAT.', 'السعر 4,000.00 درهم دون ضريبة القيمة المضافة.', 'SwiftBox pays for damage up to AED 30,000. The client reports damage within three days.', 'تعوض سويفت بوكس عن الأضرار حتى 30,000 درهم، ويبلغ العميل عن الضرر خلال ثلاثة أيام.'),
], [[0, 'حتى 30,000', 'حتى 20,000', /[23]0,000/]]);

// 11. "2% more or less pieces" is not a part of the payment
folder('a small difference in the number of copies', 'sign', [
  D('Order.docx', { b: 'PURCHASE ORDER PO-19' }, 'Date: 3 May 2028', 'Buyer: Tall Palm Trading LLC', 'Supplier: Clear Day LLC', '4,000 copies of the guide for AED 8,000.00 without VAT.', 'Payment: 50% on signing, 50% after the delivery. The number of copies can be 2% more or less.'),
], []);
folder('a small difference in the number of copies, Arabic', 'sign', [
  D('أمر شراء.docx', { b: 'أمر شراء رقم PO-19' }, 'التاريخ: 3 مايو 2028', 'المشتري: شركة النخلة العالية للتجارة ذ.م.م', 'المورد: شركة اليوم الصافي ذ.م.م', '4,000 نسخة من الدليل بمبلغ 8,000.00 درهم دون ضريبة القيمة المضافة.', 'يُدفع نصف المبلغ مقدماً والنصف الآخر بعد التسليم. قد تزيد الكمية أو تنقص بنسبة 2%.'),
], []);

// 12. The tenant gets the shop before the year begins
folder('keys before the start of a lease', 'sign', [
  D('Lease.docx', { b: 'LEASE CONTRACT No. HL-71' }, 'Date: 20 January 2028', 'Landlord: Tall Palm Trading LLC', 'Tenant: Clear Day LLC', '2. The lease begins on 1 April 2028 and ends on 31 March 2029.', '3. The shop is handed over to the tenant on 15 February 2028, so that he can prepare it. For this time he pays no rent.', '4. The rent for the year is AED 84,000.'),
], []);

// 13. A discount on a sum, and the discount next to it
folder('a discount on the sum of the lines', 'pay', [
  D('Order.docx', { b: 'PURCHASE ORDER PO-19' }, 'Date: 3 May 2028', 'Buyer: Tall Palm Trading LLC', 'Supplier: Clear Day LLC', [['Item', 'Qty', 'Unit price', 'Amount'], ['Work trousers', '200', '50.00', '10,000.00'], ['Work jacket', '100', '80.00', '8,000.00'], ['Total before the discount', '', '', '18,000.00']], 'We get 5% off for this order.'),
  D('Invoice.docx', { b: 'INVOICE No. 5521' }, 'Date: 2 July 2028', 'Order PO-19', 'Supplier: Clear Day LLC', 'Buyer: Tall Palm Trading LLC', [['Item', 'Qty', 'Unit price', 'Amount'], ['Work trousers', '200', '50.00', '10,000.00'], ['Work jacket', '100', '80.00', '8,000.00'], ['5% discount on 18,000.00', '', '', '-900.00'], ['', '', 'Net', '17,100.00'], ['', '', 'VAT 5%', '855.00'], ['', '', 'Total AED', '17,955.00']]),
], [[1, '-900.00', '-990.00', /9[09]0|17,/]]);

// 14. A number for each day is not the sum of the month
const days = (head, word, n) => T('Log July.csv', head, ...Array.from({ length: 20 }, (_, i) => `${String(i + 1).padStart(2, '0')}/07/2028,${n},team ${i % 2 ? 'B' : 'A'}`), `${word},${n * 20},`);
folder('eight rooms every day, and the sum of the month in the log', 'pay', [
  deal('1. The Contractor cleans eight rooms every day.', '2. The price is AED 15.00 for each room that was cleaned, without VAT.'),
  days('Date,Rooms cleaned,Team', 'Total', 8),
  D('Bill.docx', { b: 'INVOICE No. 5521' }, 'Date: 31 July 2028', 'Contract No. HL-71', 'Supplier: Clear Day LLC', 'Buyer: Tall Palm Trading LLC', [['Service', 'Qty', 'Rate', 'Amount'], ['Rooms cleaned in July', '160', '15.00', '2,400.00'], ['Total without VAT', '', '', '2,400.00']]),
], [[2, ['Rooms cleaned in July', '160', '15.00', '2,400.00'], ['Rooms cleaned in July', '170', '15.00', '2,550.00'], /1[67]0/]]);

// 15. Seats are not people, and the days for the return of a deposit are not the days that are paid
folder('five vans with nine seats, and five drivers', 'sign', [
  D('Hire.docx', { b: 'HIRE CONTRACT No. HL-71' }, 'Date: 3 May 2028', 'Owner: Clear Day LLC', 'Client: Tall Palm Trading LLC', '1. The Owner gives the Client five vans with a capacity of 9 passengers from 5 June to 16 June 2028.', '2. The price is AED 250 for each van per day, that is AED 15,000 for the whole time, without VAT.', '3. The deposit of AED 3,000 is paid back within 10 days after the return of the vans.'),
  T('Vans.csv', 'Plate,Driver', 'D 44120,Rafiq Miah', 'D 44121,Samir Bishara', 'D 44137,Yasir Halabi', 'D 44150,Lars Holt', 'D 44162,Hugo Marsh'),
], []);
folder('five vans with nine seats, and five drivers, Arabic', 'sign', [
  D('عقد.docx', { b: 'عقد إيجار مركبات رقم HL-71' }, 'التاريخ: 3 مايو 2028', 'المؤجر: شركة اليوم الصافي ذ.م.م', 'المستأجر: شركة النخلة العالية للتجارة ذ.م.م', '1. يؤجر المؤجر للمستأجر خمس مركبات سعة 9 ركاب من 5 يونيو إلى 16 يونيو 2028.', '2. الإيجار 250 درهماً للمركبة في اليوم، أي 15,000 درهم للمدة كلها دون الضريبة.', '3. يُرد التأمين وقدره 3,000 درهم خلال عشرة أيام من إعادة المركبات.'),
  D('جدول.docx', { b: 'جدول المركبات' }, [['رقم اللوحة', 'السائق'], ['D 44120', 'رفيق مياه'], ['D 44121', 'سمير بشارة'], ['D 44137', 'ياسر حلبي'], ['D 44150', 'ماجد عيسى'], ['D 44162', 'جمال ناصر']]),
], []);

// 16. The new version names the old one by its day
const flyers = (v, day, more, qty, price) => D(`Order ${v}.docx`, { b: `ORDER 512${v > 1 ? `, version ${v}` : ''}` }, `Date: ${day}`, 'Buyer: Tall Palm Trading LLC', 'Supplier: Clear Day LLC', ...more, `${qty} flyers for AED ${price} without VAT.`, 'Delivery: 25 June 2028.');
folder('the new order replaces the order of a day', 'sign', [
  flyers(1, '2 May 2028', [], '3,000', '900.00'), flyers(2, '9 May 2028', ['This version replaces the order of 2 May 2028.'], '5,000', '1,300.00'),
  T('Mail.txt', 'From: sales@clearday.example', 'To: office@tallpalm.example', 'Date: 10 May 2028', 'Subject: order 512', 'We print 5,000 flyers for AED 1,300.00 and bring them on 25 June 2028.'),
], [[2, '25 June 2028', '29 June 2028', /2[59] June/]]);

// 17. What a firm offers that was not chosen
const rows = [['Offer', 'Model', 'Pieces', 'Price each', 'Total'], ['Clear Day LLC', 'Kite 4', '6', '700.00', '4,200.00'], ['Blue Fern Trading LLC', 'Swan S', '6', '650.00', '3,900.00'], ['Old Mill LLC', 'Rook 2', '6', '810.00', '4,860.00']];
folder('the guarantee of another firm in the comparison', 'sign', [
  deal('1. The Contractor delivers six fans of the type Kite 4.', '2. The price is AED 700.00 for each fan, AED 4,200.00 in total, without VAT.', '3. The guarantee is 24 months.'),
  D('Comparison.docx', { b: 'COMPARISON OF OFFERS: fans' }, 'Date: 20 April 2028', rows, 'We choose Clear Day LLC. Blue Fern is cheaper, but it gives a guarantee of only 12 months.'),
], []);
folder('the guarantee of the chosen firm in the comparison', 'sign', [
  deal('1. The Contractor delivers six fans of the type Kite 4.', '2. The price is AED 700.00 for each fan, AED 4,200.00 in total, without VAT.', '3. The guarantee is 24 months.'),
  D('Comparison.docx', { b: 'COMPARISON OF OFFERS: fans' }, 'Date: 20 April 2028', rows, 'We choose Clear Day. Clear Day gives a guarantee of 24 months.'),
], [[1, 'guarantee of 24 months', 'guarantee of 12 months', /12 months/]]);
