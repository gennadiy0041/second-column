// Repairs after a stranger tried the page with own papers. Small folders with other offices, words and shapes than the ones that he used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D as DD, T as TT } from './desk.js';
import { readFile } from '../src/core/index.js';
import { D, T, X, folder, make } from './pairs.js';

const lease = (...more) => D('Shop lease.docx', { b: 'LEASE CONTRACT No. SL-19' }, 'Date: 3 March 2028', 'Landlord: Pearl Gate Properties LLC', 'Tenant: Blue Fig Books LLC', '1. The Tenant rents shop 7 for one year, from 1 April 2028 to 31 March 2029.', ...more, 'Landlord: ____________   Tenant: ____________');

// ---------- Cheques, instalments and the deposit ----------
const rent = lease('2. The rent for the year is AED 96,000. The Tenant pays it with 4 equal cheques of AED 24,000.', '3. The security deposit is AED 4,800. The Landlord returns it at the end of the lease.');
folder('a cheque schedule with a deposit row', 'sign', [rent,
  D('Post-dated cheques.docx', { b: 'Cheque Schedule, lease SL-19' }, 'Tenant: Blue Fig Books LLC', [['Cheque', 'Bank', 'Date', 'Amount (AED)'], ['000411', 'Coral Bank', '1 April 2028', '24,000'], ['000412', 'Coral Bank', '1 July 2028', '24,000'], ['000413', 'Coral Bank', '1 October 2028', '24,000'], ['000414', 'Coral Bank', '1 January 2029', '24,000'], ['000415, security deposit', 'Coral Bank', '1 April 2028', '4,800']]),
], [[1, '1 October 2028', '1 October 2029', /dated 1 October 2029.*ends on 31 March 2029/], [1, '4,800', '8,400', /deposit is AED 4,800\.00.*AED 8,400\.00/], [0, '4 equal', '5 equal', /gives AED 19,200/]]);
folder('one cheque of the schedule is wrong', 'sign', [rent,
  X('Schedule of rent.xlsx', { Cheques: [['Blue Fig Books LLC, lease SL-19'], ['Rent schedule'], [''], ['Cheque no', 'Due', 'Amount AED'], ['411', '1 April 2028', '24000'], ['412', '1 July 2028', '24000 '], ['413', '1 October 2028', '24000'], ['414', '1 January 2029', '24000']] }),
], [[1, '24000 ', '42000', /one row .* has AED 42,000\.00/]]);
folder('cheques, two in each year', 'sign', [lease('2. The rent for the year is AED 96,000, payable in two cheques of AED 48,000 each year.')]);

// ---------- What stands under a total ----------
const bill = (...rows) => D('Tax invoice 771.docx', { b: 'TAX INVOICE No. 771' }, 'Date: 5 March 2028', 'Seller: Sand Dune Paper LLC', 'Buyer: Blue Fig Books LLC', 'Purchase order: PO 58', [['Code', 'Description', 'Qty', 'Unit price (AED)', 'Amount (AED)'], ['A4', 'Paper A4, box', '20', '85.00', '1,700.00'], ['INK', 'Ink, black', '4', '120.00', '480.00'], ['', 'Subtotal', '', '', '2,180.00'], ['', 'VAT 5%', '', '', '109.00'], ['', 'Total', '', '', '2,289.00'], ...rows]);
const order58 = D('PO 58.docx', { b: 'PURCHASE ORDER No. PO 58' }, 'Date: 1 March 2028', 'Seller: Sand Dune Paper LLC', 'Buyer: Blue Fig Books LLC', [['Code', 'Description', 'Qty', 'Unit price (AED)', 'Amount (AED)'], ['A4', 'Paper A4, box', '20', '85.00', '1,700.00'], ['INK', 'Ink, black', '4', '120.00', '480.00'], ['', 'Subtotal', '', '', '2,180.00'], ['', 'VAT 5%', '', '', '109.00'], ['', 'Total', '', '', '2,289.00']]);
const note58 = D('Delivery note 58-1.docx', { b: 'DELIVERY NOTE 58-1' }, 'Date: 4 March 2028', 'Purchase order: PO 58', [['Code', 'Description', 'Qty delivered'], ['A4', 'Paper A4, box', '20'], ['INK', 'Ink, black', '4']], 'Received by: Omar Said');
folder('a bank line under the total', 'pay', [bill(['Bank', 'Coral Bank, IBAN AE46 0330 0000 1234 5678 901', '', '', '']), order58, note58], [[2, '20', '18', /20 in the invoice 771, 18 delivered/]]);
folder('a payment line and a beneficiary under the total', 'pay', [bill(['Payment', 'Bank transfer within 30 days', '', '', ''], ['Beneficiary', 'Sand Dune Paper LLC', '', '', '']), order58, note58]);

// ---------- Events ----------
const names8 = ['Adam Reed', 'Aisha Noor', 'Ben Cole', 'Carla Diaz', 'Dana Aziz', 'Elif Kaya', 'Farid Omar', 'Grace Lim'];
const menu = ['Fish', 'Vegetarian', 'Fish', 'Chicken', 'Vegetarian', 'Chicken', 'Fish', 'Vegetarian'];
folder('a form for an event, a list with menus and a running order', 'sign', [
  D('Banquet order.docx', 'CREEK HOTEL', { b: 'BANQUET ORDER No. BO-77' }, [['Client', 'Blue Fig Books LLC'], ['Function', 'Award lunch'], ['Date', 'Saturday, 13 May 2028'], ['Hours', '12:00 to 15:00'], ['Venue', 'Garden Room'], ['Number of guests', '8']], [['Item', 'Qty', 'Price (AED)', 'Amount (AED)'], ['Lunch, per person', '8', '150.00', '1,200.00'], ['Total', '', '', '1,200.00']], '3 guests get the vegetarian menu. The menus can be changed until 6 May 2028.', 'For the client: ____________'),
  X('Guests.xlsx', { Guests: [['Award lunch, 13 May 2028'], ['No.', 'Name', 'Menu'], ...names8.map((n, i) => [String(i + 1), n, menu[i]])] }),
  D('Running order.docx', { b: 'Running order' }, 'Blue Fig Books LLC, Saturday 13 May 2028, Garden Room', [['Time', 'What'], ['12:00', 'Welcome'], ['12:30', 'Lunch'], ['14:00', 'Awards']]),
], [[0, '3 guests', '4 guests', /says 4, "Vegetarian" stands 3 times/], [2, 'Saturday 13 May', 'Saturday 20 May', /13 May 2028 .* 20 May 2028/], [1, '13 May 2028', '14 May 2028', /13 May 2028 .* 14 May 2028/]]);

// ---------- One thing with two names ----------
const van = (...more) => D('Van sale.docx', { b: 'SALE AGREEMENT No. V-12' }, 'Date: 8 May 2028', 'Seller: Quick Wheels LLC', 'Buyer: Blue Fig Books LLC', [['Make and model', 'Tarek Cargo 300'], ['Model year', '2025'], ['Colour', 'silver'], ['Chassis number', 'TRK300C5500127841'], ['Mileage', '61,200 km']], ...more, 'Seller: ____________   Buyer: ____________');
folder('a used van and its papers', 'sign', [
  van('1. The Seller sells the van above to the Buyer for AED 74,000.', '2. The Seller hands over the van and two keys on 12 May 2028.'),
  D('Test report.docx', { b: 'VEHICLE TEST REPORT 9921' }, 'Date of test: 6 May 2028', [['Vehicle', 'Tarek Cargo 300, silver'], ['Year of manufacture', '2025'], ['Chassis No.', 'TRK300C5500127841'], ['Odometer reading', '61,204 km']], 'Result: passed.'),
  T('Reservation.txt', 'Quick Wheels LLC', 'RECEIPT 610', '7 May 2028', 'Received from Blue Fig Books LLC: AED 2,000', 'Reservation of Tarek Cargo 300, price AED 74,000'),
], [[1, '61,204', '16,204', /mileage is 61,200.*16,204/], [1, 'Tarek Cargo 300, silver', 'Tarek Cargo 300, red', /colour is silver.*red/], [1, '2025', '2023', /year .* 2025 .*2023/], [2, '74,000', '47,000', /price is AED 74,000\.00.*47,000\.00/], [1, '27841', '27814', /TRK300C5500127814/]]);

const care = D('Lift maintenance.docx', { b: 'MAINTENANCE AGREEMENT No. LM-5' }, 'Date: 2 May 2028', 'Customer: Blue Fig Books LLC', 'Company: Upward Lifts LLC', '1. The agreement starts on 1 June 2028 and runs for 12 months.', '2. Office hours', 'The hotline is open from Sunday to Thursday, 09:00 to 17:00.', '3. When a lift stops with people inside, the Company arrives within 45 minutes. For a normal repair a technician arrives within 2 days.', '4. The price is AED 1,500 per month.');
folder('service levels and technicians', 'sign', [care,
  X('Service sheet.xlsx', { Levels: [['Annex to LM-5'], ['Case', 'Arrival within'], ['People inside', '45 minutes'], ['Normal repair', '2 days']], Contact: [['Hotline', 'Sunday to Thursday, 09:00 to 17:00']], Technicians: [['Name', 'Safety certificate valid until'], ['Adam Reed', '30 June 2029'], ['Farid Omar', '15 August 2028']] }),
], [[1, '45 minutes', '4 hours', /45 minutes .* 4 hours/], [1, '2 days', '5 days', /2 days .* 5 days/], [1, '09:00 to 17:00', '09:00 to 15:00', /09:00 to 17:00 .* 09:00 to 15:00/], [1, '15 August 2028', '15 May 2028', /"Farid Omar" is 15 May 2028.* starts on 1 June 2028/]]);

// ---------- Works ----------
const works = D('Works contract.docx', { b: 'CONTRACT No. W-31' }, 'Date: 10 April 2028', 'Client: Blue Fig Books LLC', 'Contractor: Fine Shelf Works LLC', '1. The Contractor builds the shelves for AED 48,000 without VAT.', '2. The work starts on 1 May 2028 and takes 6 weeks. The handover is on 11 June 2028.');
const plan1 = X('Programme.xlsx', { Plan: [['Shelves, work programme'], ['Step', 'Start', 'End', 'Weeks'], ['Measure and cut', '1 May 2028', '14 May 2028', '2'], ['Build', '15 May 2028', '4 June 2028', '3'], ['Paint', '5 June 2028', '11 June 2028', '1']] });
const boq = D('Bill of quantities.docx', { b: 'BILL OF QUANTITIES' }, 'Contract W-31', [['Work', 'Unit', 'Quantity', 'Rate AED', 'Amount AED'], ['Shelves, oak', 'm', '60', '700.00', '42,000.00'], ['Painting', 'm2', '120', '50.00', '6,000.00'], ['Total', '', '', '', '48,000.00']]);
folder('the time of the work, the programme and the handover', 'sign', [works, plan1, boq], [[0, '11 June', '1 July', /6 weeks from 1 May 2028 end on 11 June 2028, the handover is on 1 July 2028/], [0, '6 weeks', '9 weeks', /9 weeks from 1 May 2028/], [1, "11 June 2028", '25 June 2028', /last work .* ends on 25 June 2028, after the handover/]]);

// ---------- Papers that are named and are not there, one paper alone, and a goal that nobody understood ----------
const hire = (line, ...more) => D('Hire agreement.docx', { b: 'HIRE AGREEMENT No. H-40' }, 'Date: 2 May 2028', 'Owner: Bright Stage LLC', 'Hirer: Blue Fig Books LLC', '1. The Owner gives a stage and lamps for the book fair from 20 May 2028 to 22 May 2028.', '2. The price is AED 9,000 without VAT.', line, ...more, 'Owner: ____________   Hirer: ____________');
const mail = T('Mail.txt', 'From: owner@stage.example', 'To: books@fig.example', 'Subject: stage', 'Hello, we give you the stage and the lamps for AED 9,000 without VAT. Regards, Lina');
const LIST = D('List of things.docx', { b: 'Annex 2. List of things' }, [['Thing', 'Number'], ['Stage part', '12'], ['Lamp', '8']]);
folder('an annex that is in the folder', 'sign', [hire('3. The list of things is in Annex 2.'), mail, LIST], [[2, 'Annex 2. List', 'Annex 3. List', /names "Annex 2", and it is not in the folder/]]);
folder('an annex that stands in the contract', 'sign', [hire('3. The House Rules (Annex B) are a part of this agreement.', { b: 'Annex B' }, 'No smoking. No food near the lamps.'), mail]);
folder('an annex under its own name', 'sign', [hire('3. The dates are in the Delivery Timetable (Schedule 1).'), mail, D('Delivery timetable.docx', { b: 'Delivery timetable' }, 'The truck comes on 20 May 2028 and leaves on 22 May 2028.')]);
const state = async (files, goal = 'sign') => (await go(files, goal)).s;
test('an annex that is missing is asked for, and the person can say that it was read', async () => {
  const r = await go([DD('Hire agreement.docx', ...hire('3. The House Rules (Annex B) are a part of this agreement.').p), TT('Mail.txt', mail.l.join('\n'))]);
  assert.ok(r.has(/names "House Rules \(Annex B\)", and it is not in the folder/), r.open.join('\n'));
  const q = r.s.questions.find((x) => /House Rules/.test(x.text));
  assert.deepEqual(q.options.map((o) => o.id), ['accept', 'letter', 'self']);
});
test('one paper alone is not a plain "Ready to sign"', async () => {
  const x = (await state([DD('Hire agreement.docx', ...hire('3. The Hirer pays on 20 May 2028.').p)])).sheet;
  assert.equal(x.verdict, 'ready');
  assert.match(x.verdictText, /Only one paper was read/);
  assert.ok(x.notChecked.some((y) => /No price, name or date was compared with another paper/.test(y.why)));
  const two = (await state([DD('Hire agreement.docx', ...hire('3. The Hirer pays on 20 May 2028.').p), TT('Mail.txt', mail.l.join('\n'))])).sheet;
  assert.doesNotMatch(two.verdictText, /Only one paper/);
});
test('a question that the agent does not understand is not answered with "Ready to sign"', async () => {
  const files = [DD('Hire agreement.docx', ...hire('3. The Hirer pays on 20 May 2028.').p), TT('Mail.txt', mail.l.join('\n'))];
  assert.match((await state(files, 'How old is the stage?')).sheet.verdictText, /Your own question was not answered/);
  assert.match((await state(files, 'Make me a sandwich')).sheet.verdictText, /Your own goal was not understood/);
  for (const g of ['sign', 'Get this folder ready to sign', 'Check my papers', '']) assert.doesNotMatch((await state(files, g)).sheet.verdictText, /Your own/);
});

// ---------- Two values that can mean one thing, and big tables ----------
test('two lone values of one kind stand in the first line of the sheet', async () => {
  const paper = (line) => make([D('Fair order.docx', { b: 'ORDER FOR A FAIR STAND No. FS-12' }, 'Date: 3 May 2028', 'Client: Blue Fig Books LLC', 'Supplier: Bright Stage LLC', '1. The Supplier builds a stand for AED 14,000 without VAT.', '2. The hall key costs AED 150 when it is lost.', 'Client: ____________   Supplier: ____________'),
    T('Mail.txt', 'From: owner@stage.example', 'To: books@fig.example', 'Date: 1 May 2028', 'Subject: stand', `Hello, the stand costs AED 14,000 without VAT. ${line}. Regards, Lina`)]);
  const x = (await state(paper('A lost hall key costs AED 510'))).sheet;
  assert.match(x.verdictText, /^No open points, but not everything was compared\. 1 value to compare yourself/);
  assert.equal(x.partly, true);
  assert.ok(x.notChecked.some((y) => y.title === 'AED 150.00 and AED 510.00'), x.notChecked.map((y) => y.title).join('\n'));
  // Both values with their places, so that a person can compare them at once.
  const both = x.notChecked.find((y) => y.title === 'AED 150.00 and AED 510.00').evidence;
  assert.deepEqual(both.map((e) => [e.file, e.mark]), [['Fair order.docx', 'AED 150'], ['Mail.txt', 'AED 510']]);
  assert.ok(both.every((e) => e.quote.includes('key') && e.label));
  for (const line of ['A lost hall key costs AED 150', 'We can meet on 5 May 2028']) assert.doesNotMatch((await state(paper(line))).sheet.verdictText, /compare yourself/);
});
test('a price list with 3,000 rows is read in good time', async () => {
  const rows = [['Code', 'Article', 'Unit price AED'], ...[...Array(3000).keys()].map((i) => [`P-${1000 + i}`, `Pump part number ${1000 + i}`, `${(i % 90) + 10}.50`])];
  const t = Date.now();
  const x = await state(make([hire('3. The Hirer pays on 20 May 2028.'), X('Price list.xlsx', { Prices: rows })]));
  assert.ok(x.done || x.phase === 'stop');
  assert.ok(Date.now() - t < 60000, `${Date.now() - t} ms`);
});

// ---------- The person who signs, a size, and a letter about a bank account ----------
const supply = (firm = 'Tall Palm Consulting LLC') => D('Supply agreement.docx', { b: 'SUPPLY AGREEMENT No. SA-9' }, 'Date: 3 May 2028', 'Supplier: Ink and Paper LLC', `Buyer: ${firm}`, '1. The Supplier sells 40 desk lamps for AED 90 each, AED 3,600 in total, without VAT.', '2. The Buyer pays 30 days after delivery to IBAN AE07 0331 2345 6789 0123 456.', 'Supplier: Omar Rashed', 'Buyer: Lina Haddad');
const lampBill = D('Invoice.docx', { b: 'INVOICE No. 771' }, 'Date: 20 May 2028', 'Supplier: Ink and Paper LLC', 'Bill to: Tall Palm Consulting LLC', 'Agreement: SA-9', [['Article', 'Quantity', 'Unit price AED', 'Amount AED'], ['Desk lamp', '40', '90.00', '3,600.00']], 'Total without VAT: AED 3,600.00', 'IBAN: AE07 0331 2345 6789 0123 456');
test('the person in the signature line is not the company', async () => {
  const r = await go(make([supply(), lampBill], [1, 'Tall Palm Consulting LLC', 'Tall Palm Contracting LLC']));
  assert.ok(r.has(/"Tall Palm Consulting LLC" and "Tall Palm Contracting LLC"/), r.open.join('\n'));
  assert.ok(!r.has(/Lina Haddad/));
});
test('a letter about a changed bank account warns the person who sends it', async () => {
  const r = await go(make([supply(), lampBill], [1, 'AE07 0331 2345 6789 0123 456', 'AE59 0331 9999 6789 0123 111']), 'sign', { pick: (q) => q.options.find((o) => o.effect.type === 'letter')?.id ?? 'self' });
  const letters = r.s.outputs.filter((o) => o.kind === 'letter');
  assert.ok(letters.length, 'no letter');
  const text = (await readFile(r.desk.output(letters[0].id))).passages.map((g) => g.text).join('\n');
  assert.match(text, /Call a number that you already know first/);
});
folder('a size with "in total" is not a price', 'sign', [D('Cleaning agreement.docx', { b: 'CLEANING AGREEMENT No. CA-3' }, 'Date: 3 May 2028', 'Client: Tall Palm Consulting LLC', 'Contractor: Clear Day LLC', '1. The Contractor cleans two halls, 1,240 square metres in total.', '2. The price is AED 8,400 for the whole work, without VAT.'), D('Quotation.docx', { b: 'QUOTATION' }, 'From: Clear Day LLC', 'To: Tall Palm Consulting LLC', 'Date: 1 May 2028', 'We clean two halls, 1,240 square metres in total. Total price: AED 8,400 without VAT.')], [[1, 'AED 8,400', 'AED 4,800', /8,400/]], { never: /AED 1,240/ });

// ---------- Four offices: a gym, a boat, a photo studio, a web page ----------
const lone = (name, files, wrong) => { for (const [i, a, b, say] of wrong) test(`${name}: ${a} -> ${b} changes the first line of the sheet`, async () => {
  const x = (await state(make(files, [i, a, b]))).sheet;
  assert.match(x.verdictText, /1 value to compare yourself/);
  assert.ok(x.notChecked.some((y) => y.title === say), x.notChecked.map((y) => y.title).join('\n'));
}); };
const GYM = [D('Membership contract.docx', { b: 'CORPORATE MEMBERSHIP CONTRACT CM-204' }, 'Date: 6 March 2028', 'Club: Iron Date Fitness LLC', 'Client: Marina Print House LLC', '1. The Club gives access to 35 employees of the Client from 1 April 2028 to 31 March 2029.', '2. The fee is AED 180 for each employee a month, AED 75,600 for the year, without VAT.', '3. The Client pays in 4 equal instalments of AED 18,900 as in the instalment plan.', '4. The club is open every day from 06:00 to 23:00.', '5. Either side can end the contract with 60 days notice.'),
  X('Instalment plan.xlsx', { Plan: [['Instalment plan, contract CM-204'], [], ['No.', 'Due date', 'Amount AED'], ['1', '1 April 2028', '18,900'], ['2', '1 July 2028', '18,900'], ['3', '1 October 2028', '18,900'], ['4', '1 January 2029', '18,900'], ['Total', '', '75,600']] }),
  T('Mail from the club.txt', 'From: sales@irondate.example', 'To: hr@marinaprint.example', 'Date: 1 March 2028', 'Subject: membership', 'Hello Rania,', 'the fee is AED 180 per employee a month for 35 employees. The club opens at 06:00 and closes at 23:00. The year starts on 1 April 2028. You can leave with 60 days notice.', 'Kind regards,', 'Peter Novak')];
folder('a membership with an instalment plan', 'sign', GYM, [[1, '1 October 2028', '1 October 2029', /not in order: 1 October 2029 stands before 1 January 2029/], [2, '60 days', '90 days', /60 days .* 90 days/], [2, '35 employees', '53 employees', /35 .* 53/]]);
lone('a membership', GYM, [[2, '23:00', '22:00', '06:00 to 23:00 and 06:00 to 22:00']]);
const BOAT = [D('Boat sale.docx', { b: 'SALE AGREEMENT FOR A BOAT' }, 'Date: 10 May 2028', 'Seller: Faisal Al Mansoori', 'Buyer: Dhow Trips LLC', '1. The Seller sells the motor boat "Sea Lark", hull number AE-SLK77120D818, built in 2019, white, engine hours 640.', '2. The price for the boat described above is AED 96,000. The Buyer pays AED 20,000 on signing and AED 76,000 on delivery.', '3. The Seller gives the boat to the Buyer on 24 May 2028 at Dubai Creek Marina.'),
  D('Survey report.docx', { b: 'SURVEY REPORT' }, 'Date of the survey: 3 May 2028', [['Boat', 'Sea Lark'], ['Hull number', 'AE-SLK77120D818'], ['Year', '2019'], ['Colour', 'White'], ['Engine hours', '640'], ['Condition', 'Good, small scratches on the left side']], 'Surveyor: Mark Oduya'),
  T('Chat with the seller.txt', 'Date: 5 May 2028', 'Dhow Trips: Is AED 96,000 the last price?', 'Faisal: Yes, AED 96,000 with the trailer. You pay 20,000 now and the rest on delivery.', 'Dhow Trips: Ok. We take it on 24 May 2028 at the marina.')];
folder('a boat and its survey', 'sign', BOAT, [[1, 'White', 'Blue', /colour is white .* Blue/], [1, '640', '1,640', /engine hours are 640 .* 1,640/i], [1, 'AE-SLK77120D818', 'AE-SLK77210D818', /AE-SLK77210D818/]]);
lone('a boat', BOAT, [[2, 'You pay 20,000 now', 'You pay 25,000 now', 'AED 20,000.00 and AED 25,000.00'], [2, '24 May 2028', '27 May 2028', '24 May 2028 and 27 May 2028']]);
const PHOTO = [D('Photo order.docx', { b: 'ORDER FOR EVENT PHOTOGRAPHY No. PH-61' }, [['Client', 'Olive Branch School'], ['Photographer', 'Light Room Studio'], ['Event', 'Graduation evening'], ['Date of the event', '15 June 2028'], ['Place', 'Main hall'], ['Hours', '17:00 to 21:00'], ['Guests', '220'], ['Fee', 'AED 3,200 without VAT']], '1. The studio sends 150 edited photos within 14 days after the event.', '2. The school pays half on signing and half after the photos.', 'Date of the order: 20 April 2028'),
  T('Offer of the studio.txt', 'From: studio@lightroom.example', 'Date: 12 April 2028', 'Subject: graduation evening', 'Dear Ms. Karam,', 'we can take the photos on 15 June 2028 from 17:00 to 21:00 for AED 3,200 without VAT. You get 150 edited photos in 14 days.', 'Kind regards,', 'Dana Haidar'),
  X('Programme.xlsx', { Evening: [['Graduation evening, 15 June 2028'], [], ['Time', 'What'], ['17:00', 'Guests arrive'], ['17:45', 'Speech of the director'], ['18:30', 'Diplomas'], ['20:00', 'Dinner'], ['21:00', 'End']] })];
folder('photos of an evening', 'sign', PHOTO, [[2, '15 June 2028', '16 June 2028', /day of the event is 15 June 2028 .* 16 June 2028/], [1, '15 June 2028', '5 June 2028', /day of the event is 15 June 2028 .* 5 June 2028/], [1, '150 edited', '120 edited', /150 .* 120/], [1, 'AED 3,200', 'AED 3,600', /3,200.* 3,600/]]);
lone('photos of an evening', PHOTO, [[1, '21:00', '20:00', '17:00 to 21:00 and 17:00 to 20:00'], [1, '14 days', '21 days', '14 days and 21 days']]);
const HOST = [D('Hosting agreement.docx', { b: 'HOSTING AGREEMENT No. HA-2028-19' }, 'Date: 2 February 2028', 'Provider: Cloud Falcon FZE', 'Client: Palm Clinic LLC', '1. The Provider keeps the web page of the Client on its servers for 24 months from 1 March 2028.', '2. The price is AED 420 a month without VAT.', '3. The Provider makes a backup every day and keeps it for 30 days.', '4. The page is available 99.9% of each month.', '5. The disk has 200 GB.', '6. Annex A lists the servers.'),
  X('Annex A Servers.xlsx', { Servers: [['Annex A to agreement HA-2028-19'], [], ['Server', 'Disk', 'Backup kept', 'Available'], ['web-1', '200 GB', '30 days', '99.9%']] }),
  D('Quotation CF-88.docx', { b: 'QUOTATION CF-88' }, 'Date: 20 January 2028', 'From: Cloud Falcon FZE', 'To: Palm Clinic LLC', 'Hosting for 24 months: AED 420 a month without VAT. Disk 200 GB. Backup every day, kept for 30 days.', 'Valid until 20 February 2028.')];
folder('a web page and its servers', 'sign', HOST, [[2, 'AED 420', 'AED 460', /420.* 460/]]);
lone('a web page', HOST, [[1, '200 GB', '100 GB', '200 GB and 100 GB'], [1, '30 days', '7 days', '30 days and 7 days'], [1, '99.9%', '99.5%', '99.90% and 99.50%'], [2, '24 months', '12 months', '24 months and 12 months'], [2, 'Disk 200 GB', 'Disk 250 GB', '200 GB and 250 GB']]);

// ---------- Lunches with a food licence, and a van with its handover sheet ----------
const LUNCH = [D('Catering agreement.docx', { b: 'CATERING AGREEMENT No. CT-512' }, 'Date: 7 September 2028', 'Caterer: Saffron Table LLC', 'Client: Blue Gulf Insurance PSC', '1. The Caterer serves lunch for 85 employees on each working day from 1 October 2028 to 30 September 2029.', '2. The price is AED 24 for each lunch, without VAT.', '3. At least 20 lunches a day are vegetarian.', '4. The food arrives at 12:15 at the latest.', '5. The Client pays within 21 days after the monthly invoice.', '6. The Caterer keeps the food licence FL-88213 valid.'),
  D('Proposal.docx', { b: 'PROPOSAL' }, 'Date: 25 August 2028', 'From: Saffron Table LLC', 'To: Blue Gulf Insurance PSC', 'Lunch for 85 employees on working days, AED 24 for each lunch without VAT.', '20 vegetarian lunches a day.', 'Delivery before 12:15.', 'Payment within 21 days.', 'The proposal is valid until 30 September 2028.'),
  T('Copy of licence.txt', 'FOOD LICENCE FL-88213', 'Holder: Saffron Table LLC', 'Valid from 1 February 2027 to 31 January 2030')];
folder('lunches and a food licence', 'sign', LUNCH, [[2, 'FL-88213', 'FL-88231', /says FL-88213, .* says FL-88231/], [2, '31 January 2030', '31 January 2028', /ends on 31 January 2028, .* starts on 1 October 2028/], [1, 'AED 24', 'AED 27', /24.* 27/]]);
lone('lunches', LUNCH, [[1, '12:15', '12:45', '12:15 and 12:45']]);
const VAN = [D('Van hire contract.docx', { b: 'VAN HIRE CONTRACT' }, [['Contract no.', 'VH-7741'], ['Date', '11 January 2028'], ['Owner', 'Sand Road Rentals LLC'], ['Hirer', 'Green Basket Trading LLC'], ['Vehicle', 'Refrigerated van, plate Dubai K 48215'], ['Hire period', '15 January 2028 to 14 July 2028'], ['Monthly rent', 'AED 3,400 without VAT'], ['Deposit', 'AED 5,000'], ['Kilometres a month', '4,000']], '1. Each extra kilometre costs AED 0.45.', '2. The Hirer returns the van with a full tank.', '3. The deposit is paid back within 30 days after the return.'),
  T('Mail.txt', 'From: bookings@sandroad.example', 'To: logistics@greenbasket.example', 'Date: 9 January 2028', 'Subject: refrigerated van', 'Dear Samir,', 'the van with the plate K 48215 is free from 15 January 2028 for six months. The rent is AED 3,400 a month without VAT, the deposit is AED 5,000.', '4,000 kilometres a month are included, each extra kilometre costs AED 0.45.', 'Regards,', 'Leila'),
  D('Handover sheet.docx', { b: 'HANDOVER SHEET' }, [['Vehicle', 'Refrigerated van'], ['Plate', 'Dubai K 48215'], ['Date', '15 January 2028'], ['Mileage', '61,220 km'], ['Fuel', 'full'], ['Driver', 'Samir Haddad']])];
folder('a van and its handover sheet', 'sign', VAN, [[1, '4,000 kilometres', '3,000 kilometres', /kilometres a month are 4,000 .* 3,000/i], [2, 'Dubai K 48215', 'Dubai K 48251', /plate is Dubai K 48215 .* 48251/], [1, 'AED 0.45', 'AED 0.75', /0\.45.* 0\.75/]]);

// ---------- A dinner with a day for decoration, two cars, a loan without the word "contract", a flat ----------
folder('a dinner with a day for decoration', 'sign', [D('Hall order.docx', { b: 'ORDER FOR A HALL No. HL-308' }, [['Client', 'Rana Odeh'], ['Hall', 'Pearl Hall, Lagoon Hotel LLC'], ['Event', 'Wedding dinner'], ['Date of the event', '9 November 2028'], ['Hours', '18:00 to 01:00'], ['Guests', '140'], ['Total price', 'AED 42,000 without VAT']], '1. The hotel opens the hall for decoration on 8 November 2028 at 14:00.', '2. The Client pays AED 12,000 on signing and AED 30,000 on 1 November 2028.', 'Date of the order: 4 July 2028'),
  T('Mail of the hotel.txt', 'From: events@lagoonhotel.example', 'Date: 1 July 2028', 'Subject: wedding dinner', 'Dear Rana,', 'we keep Pearl Hall for you on 9 November 2028 from 18:00 to 01:00 for 140 guests. The price is AED 42,000 without VAT.', 'You can decorate the hall on 8 November 2028. Last month we did a dinner for 200 guests for AED 60,000.', 'Kind regards,', 'Tarek'),
  X('Guests.xlsx', { Tables: [['Wedding dinner, 9 November 2028'], [], ['Table', 'Guests'], ['1', '70'], ['2', '70'], ['Total', '140']] })], [[1, 'on 9 November 2028', 'on 10 November 2028', /day of the event is 9 November 2028 .* 10 November 2028/], [2, '9 November 2028', '19 November 2028', /9 November 2028 .* 19 November 2028/], [1, '140 guests', '160 guests', /140 .* 160/]]);
const CARS = [D('Service contract.docx', { b: 'SERVICE CONTRACT FOR TWO CARS SC-66' }, 'Date: 3 April 2028', 'Garage: Quick Wheel LLC', 'Client: Oasis Pharmacy LLC', '1. The Garage services a white van, plate Sharjah 2 33871, and a blue pickup, plate Sharjah 2 33872.', '2. The price is AED 350 for each service, and each car gets 4 services a year.', '3. The work is ready within 24 hours.', '4. The contract runs from 1 May 2028 to 30 April 2029.', '5. The warranty on parts is 12 months.'),
  X('Car list.xlsx', { Cars: [['Car', 'Plate', 'Colour', 'Mileage'], ['Van', 'Sharjah 2 33871', 'White', '88,400'], ['Pickup', 'Sharjah 2 33872', 'Blue', '41,150']] }),
  D('Quotation QW-19.docx', { b: 'QUOTATION QW-19' }, 'Date: 28 March 2028', 'From: Quick Wheel LLC', 'To: Oasis Pharmacy LLC', 'Service of two cars, 4 services a year for each car: AED 350 for each service.', 'Ready within 24 hours. Warranty on parts 12 months.', 'Valid for 30 days.')];
folder('a contract for two cars', 'sign', CARS, [[1, 'Sharjah 2 33872', 'Sharjah 2 33827', /33872 .* 33827/], [2, 'AED 350', 'AED 390', /350.* 390/]]);
lone('two cars', CARS, [[2, 'within 24 hours', 'within 48 hours', '24 hours and 48 hours']]);
const LOAN = [D('Equipment loan.docx', { b: 'LOAN OF EQUIPMENT EL-14' }, 'Date: 2 October 2028', 'Lender: City Science Museum', 'Borrower: Green Valley School', '1. The Museum lends 6 microscopes and 2 projectors from 10 October 2028 to 24 October 2028.', '2. The value of the equipment is AED 31,500.', '3. The School pays AED 500 for the transport.', '4. The equipment stays in the science room at 18 to 26 degrees.'),
  X('Equipment list.xlsx', { List: [['Equipment list EL-14'], [], ['Item', 'Number', 'Value each AED', 'Value AED'], ['Microscope', '6', '3,250', '19,500'], ['Projector', '2', '6,000', '12,000'], ['Total', '8', '', '31,500']] }),
  T('Mail from the museum.txt', 'From: loans@citymuseum.example', 'Date: 28 September 2028', 'Subject: loan of microscopes', 'Hello Mr. Darwish,', 'we can lend you 6 microscopes and 2 projectors from 10 October 2028 to 24 October 2028. The transport costs AED 500.', 'Best regards,', 'Ivana Petrova')];
folder('a loan with two sides and numbered clauses is a contract', 'sign', LOAN, [[2, '6 microscopes', '8 microscopes', /6 microscopes, .* 8 microscopes/], [2, '24 October 2028', '27 October 2028', /24 October 2028 .* 27 October 2028/]], { never: /No contract, order or quotation/ });
folder('a flat, its cheques and the advert', 'sign', [D('Flat lease.docx', { b: 'TENANCY CONTRACT' }, [['Landlord', 'Yousef Al Hammadi'], ['Tenant', 'Elena Markova'], ['Flat', '1204, Lake Tower'], ['Size', '78 square metres'], ['Period', '1 August 2028 to 31 July 2029'], ['Rent a year', 'AED 96,000'], ['Cheques', '4'], ['Deposit', 'AED 4,800']], '1. The Tenant pays for water and electricity.', '2. Two months notice before the end of the contract.', '3. One parking place, number B2-117, belongs to the flat.', 'Date: 10 July 2028'),
  X('Cheques.xlsx', { Cheques: [['Cheques for flat 1204'], [], ['Cheque no.', 'Date', 'Amount AED'], ['000451', '1 August 2028', '24,000'], ['000452', '1 November 2028', '24,000'], ['000453', '1 February 2029', '24,000'], ['000454', '1 May 2029', '24,000'], ['Total', '', '96,000']] }),
  T('Advert.txt', 'FLAT FOR RENT', 'Lake Tower, flat 1204, 78 square metres, one parking place (B2-117).', 'AED 96,000 a year in 4 cheques. Deposit AED 4,800.', 'Free from 1 August 2028.')], [[1, '1 February 2029', '1 February 2028', /1 February 2028/], [2, 'AED 96,000', 'AED 92,000', /rent for a year is AED 96,000.* 92,000/], [2, '78 square', '87 square', /78 .* 87/]]);

// ---------- A bus for two classes, a licence for a program, painted walls, a store with an Arabic lease ----------
folder('a bus for two classes', 'sign', [D('Bus order.docx', { b: 'ORDER FOR A BUS No. 77-B' }, 'Date: 1 March 2028', 'Client: Green Valley School', 'Supplier: Desert Line Buses LLC', '1. One bus with 50 seats drives 44 pupils and 4 teachers to the Science Museum on 22 March 2028.', '2. The bus starts at the school at 08:15 and leaves the museum at 13:30.', '3. The price is AED 1,150 without VAT.', '4. Each extra hour costs AED 150.'),
  X('Pupils.xlsx', { List: [['Trip to the Science Museum, 22 March 2028'], [], ['Class', 'Pupils', 'Teacher'], ['5A', '22', 'Ms. Karim'], ['5B', '22', 'Mr. Osei'], ['Total', '44', '']] }),
  T('Offer.txt', 'QUOTATION 1809', 'Date: 25 February 2028', 'From: Desert Line Buses LLC', 'To: Green Valley School', 'Bus with 50 seats, 22 March 2028, 08:15 to 13:30.', 'Price: AED 1,150 without VAT. Extra hour: AED 150.', 'Driver on duty at 07:45.', 'Offer valid until 10 March 2028.')], [[1, '44', '46', /44/]], { good: /44 pupils, and the table .* adds up to the same number/ });
test('a table with the number of pupils in each class is added up', async () => {
  const f = [D('Bus order.docx', { b: 'ORDER FOR A BUS No. 77-B' }, 'Date: 1 March 2028', 'Client: Green Valley School', 'Supplier: Desert Line Buses LLC', '1. One bus with 50 seats drives 44 pupils and 4 teachers to the Science Museum on 22 March 2028.', '2. The bus starts at the school at 08:15 and leaves the museum at 13:30.', '3. The price is AED 1,150 without VAT.', '4. Each extra hour costs AED 150.'),
  X('Pupils.xlsx', { List: [['Trip to the Science Museum, 22 March 2028'], [], ['Class', 'Pupils', 'Teacher'], ['5A', '22', 'Ms. Karim'], ['5B', '22', 'Mr. Osei'], ['Total', '44', '']] }),
  T('Offer.txt', 'QUOTATION 1809', 'Date: 25 February 2028', 'From: Desert Line Buses LLC', 'To: Green Valley School', 'Bus with 50 seats, 22 March 2028, 08:15 to 13:30.', 'Price: AED 1,150 without VAT. Extra hour: AED 150.', 'Driver on duty at 07:45.', 'Offer valid until 10 March 2028.')];
  const x = make(f); const r = await go([x[0], make([X('Pupils.xlsx', { List: [['Trip to the Science Museum, 22 March 2028'], [], ['Class', 'Pupils', 'Teacher'], ['5A', '22', 'Ms. Karim'], ['5B', '24', 'Mr. Osei'], ['Total', '46', '']] })])[0], x[2]]);
  assert.ok(r.has(/says 44 pupils, the table .* adds up to 46/), r.open.join('\n'));
});
folder('a licence for a program', 'sign', [D('Licence.docx', { b: 'SOFTWARE LICENCE AGREEMENT SL-390' }, 'Date: 9 August 2028', 'Licensor: Bright Ledger FZE', 'Licensee: Harbour Dental Clinic LLC', '1. The Licensor gives 12 users the right to use the program from 1 September 2028 for 12 months.', '2. The fee is AED 95 for each user a month, AED 13,680 for the year, without VAT.', '3. The support answers within 4 hours on working days from 09:00 to 18:00.', '4. The Licensor keeps the data 90 days after the end.', '5. The fee can rise by 5% a year at most.'),
  D('Order form.docx', { b: 'ORDER FORM' }, [['Product', 'Bright Ledger Clinic'], ['Users', '12'], ['Price per user a month', 'AED 95'], ['Price a year', 'AED 13,680'], ['Start', '1 September 2028'], ['Support hours', '09:00 to 18:00'], ['Storage', '50 GB']]),
  T('Mail.txt', 'From: sales@brightledger.example', 'Date: 2 August 2028', 'Subject: your question', 'Dear Dr. Lang,', 'yes, 50 GB of storage are included. The price for 12 users stays AED 95 for each user a month. We gave 10% discount to another clinic with 40 users.', 'Our office is closed on 15 August 2028.', 'Kind regards,', 'Nora Bishop')]);
folder('painted walls', 'pay', [D('Invoice.docx', { b: 'TAX INVOICE 0457' }, 'Date: 18 October 2028', 'Supplier: Even Coat Painting LLC', 'Bill to: Lake Tower Owners', 'Contract: EC-12', [['Work', 'Area m2', 'Price per m2 AED', 'Amount AED'], ['Walls, white', '640', '14.00', '8,960.00'], ['Doors, grey', '45', '32.00', '1,440.00']], 'Total without VAT: 10,400.00', 'VAT 5%: 520.00', 'Total: AED 10,920.00', 'Bank: Creek Bank', 'IBAN: AE51 0460 0000 9876 5432 100', 'Account name: Even Coat Painting LLC'),
  D('Contract EC-12.docx', { b: 'PAINTING CONTRACT EC-12' }, 'Date: 20 September 2028', 'Client: Lake Tower Owners', 'Contractor: Even Coat Painting LLC', '1. The Contractor paints 640 m2 of walls for AED 14 per m2 and 45 m2 of doors for AED 32 per m2.', '2. The price is AED 10,400 without VAT.', '3. The work starts on 1 October 2028 and takes 2 weeks.', '4. The Client pays 30 days after the invoice.', '5. The walls are white, the doors are grey.'),
  T('Report.txt', 'WORK REPORT', 'Date: 14 October 2028', 'Contract: EC-12', 'Walls 640 m2 and doors 45 m2 are painted. The painters worked from 1 October to 14 October 2028, 07:30 to 16:00.', 'Signed: Ewa Lind')]);
folder('a store with an Arabic lease', 'sign', [D('عقد ايجار مستودع.docx', { b: 'عقد إيجار مستودع رقم 19/2028' }, 'التاريخ: 3 مايو 2028', 'المؤجر: شركة الواحة العقارية', 'المستأجر: مؤسسة النور للتجارة', '1. يؤجر المؤجر المستودع رقم 6 للمستأجر من 1 يونيو 2028 إلى 31 مايو 2029.', '2. الإيجار السنوي 84,000 درهم ويدفع على 4 شيكات قيمة كل منها 21,000 درهم.', '3. مبلغ التأمين 7,000 درهم.', '4. مساحة المستودع 310 متر مربع.', '5. مدة الإشعار 90 يوما قبل نهاية العقد.'),
  X('جدول الشيكات.xlsx', { شيكات: [['جدول الشيكات'], [], ['رقم الشيك', 'التاريخ', 'المبلغ'], ['1', '1 يونيو 2028', '21,000'], ['2', '1 سبتمبر 2028', '21,000'], ['3', '1 ديسمبر 2028', '21,000'], ['4', '1 مارس 2029', '21,000'], ['المجموع', '', '84,000']] }),
  T('رسالة المؤجر.txt', 'من: شركة الواحة العقارية', 'التاريخ: 25 أبريل 2028', 'الموضوع: المستودع رقم 6', 'السادة مؤسسة النور،', 'الإيجار السنوي 84,000 درهم على 4 شيكات، ومبلغ التأمين 7,000 درهم. المساحة 310 متر مربع. تستلمون المفاتيح يوم 1 يونيو 2028.', 'مع التحية')], [[2, '84,000', '88,000', /rent for a year is AED 84,000.* 88,000/]]);
