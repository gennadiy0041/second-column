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
test('two lone values with the same words around them stand in the first line of the sheet', async () => {
  const paper = (line) => make([D('Fair order.docx', { b: 'ORDER FOR A FAIR STAND No. FS-12' }, 'Date: 3 May 2028', 'Client: Blue Fig Books LLC', 'Supplier: Bright Stage LLC', '1. The Supplier builds a stand for AED 14,000 without VAT.', '2. The hall key costs AED 150 when it is lost.', 'Client: ____________   Supplier: ____________'),
    T('Mail.txt', 'From: owner@stage.example', 'To: books@fig.example', 'Date: 1 May 2028', 'Subject: stand', `Hello, the stand costs AED 14,000 without VAT. ${line}. Regards, Lina`)]);
  const x = (await state(paper('A lost hall key costs AED 510'))).sheet;
  assert.match(x.verdictText, /^Ready to sign\. 1 value to compare yourself/);
  assert.ok(x.notChecked.some((y) => y.title === 'AED 150.00 and AED 510.00'), x.notChecked.map((y) => y.title).join('\n'));
  for (const line of ['A lost hall key costs AED 150', 'A dinner costs AED 180']) assert.doesNotMatch((await state(paper(line))).sheet.verdictText, /compare yourself/);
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
