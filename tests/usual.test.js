// Usual ways in which offices write one and the same fact. Each folder stands here twice: as it should be, and with one mistake.
// The clean one must be ready, the other one must ask.
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D, T } from './desk.js';

function batch(cases) {
  for (const [name, files, bad = 0, goal = 'sign'] of cases) test(`usual papers: ${name}`, async () => {
    const r = await go(files, goal);
    if (!bad) assert.deepEqual(r.open, [], r.open.join('; '));
    else { assert.ok(r.open.length > 0, `${r.text}: ${r.not.join('; ')}`); assert.doesNotMatch(r.text, /^Ready/); }
  });
}

{
const C = {};
// 1. key-value contract sheet (one table with labels) + e-mail thread with bullets
C.kv = (del = '15 May 2027', w = '24 months') => [D('Agreement summary.docx', { b: 'SUPPLY AGREEMENT' }, [['Agreement ref.', 'SA-501'],
  ['Effective date', '3 February 2027'],
  ['Purchaser', 'Horizon Clinics LLC'],
  ['Vendor', 'Medline Gulf FZE'],
  ['Goods', '6 patient monitors'],
  ['Contract value (excl. VAT)', 'AED 54,000.00'],
  ['Delivery date', '15 May 2027'],
  ['Warranty', '24 months'],
  ['Payment', '30 days from invoice']], 'Purchaser ____________   Vendor ____________'),
  T('RE_ monitors.txt', `From: sales@medline.example\nTo: purchasing@horizon.example\nDate: 1 February 2027\nSubject: RE: monitors, SA-501\n\nHi Reem,\n\nas agreed on the phone:\n- 6 patient monitors, AED 54,000 without VAT\n- delivery by ${del}\n- warranty ${w}\n- payment 30 days from invoice\n\nRegards,\nTariq`)];
// 2. discount line + rounding, invoice with "Rate" and "Net amount", quantity "2 no."
C.inv = (rate = '1,250.00', net = '2,500.00', tot = '5,100.00') => [D('LPO 7731.docx', { b: 'LOCAL PURCHASE ORDER' }, 'LPO No: 7731', 'Date: 11 March 2027', 'Supplier: Delta Signs LLC', 'Buyer: Horizon Clinics LLC', [['Sr', 'Particulars', 'Unit', 'Qty', 'Rate (AED)', 'Net amount (AED)'],
  ['1', 'Lightbox sign 2 m', 'no.', '2', '1,250.00', '2,500.00'],
  ['2', 'Door plate', 'no.', '40', '65.00', '2,600.00'],
  ['', 'Gross total', '', '', '', '5,100.00'],
  ['', 'VAT @ 5%', '', '', '', '255.00'],
  ['', 'Net payable', '', '', '', '5,355.00']]),
  D('Tax invoice 889.docx', { b: 'TAX INVOICE' }, 'Invoice #: 889', 'Date: 2 April 2027', 'LPO ref: 7731', [['Particulars', 'Qty', 'Rate', 'Taxable value', 'VAT', 'Total'],
  ['Lightbox sign 2 m', '2', rate, net, (Number(net.replace(',', '')) * .05).toFixed(2), (Number(net.replace(',', '')) * 1.05).toFixed(2)],
  ['Door plate', '40', '65.00', '2,600.00', '130.00', '2,730.00'],
  ['Total', '', '', tot, (Number(tot.replace(',', '')) * .05).toFixed(2), (Number(tot.replace(',', '')) * 1.05).toFixed(2)]])];
// 3. penalty and guarantee words: "performance bond", "liquidated damages" against tender letter
C.bond = (b = '10%', ld = '0.5%') => [D('Contract.docx', { b: 'CONTRACT NO. W-77/2027' }, 'This Contract is made on 9 April 2027 between Horizon Clinics LLC ("Employer") and Rawabi Build LLC ("Contractor").', '1. Contract Price: AED 410,000 excluding VAT.', '2. The Contractor shall furnish a performance bond of 10% of the Contract Price.', '3. Liquidated damages are 0.5% of the Contract Price per week of delay, capped at 10%.', '4. Time for completion: 120 days from the commencement date.', '5. Defects liability period: 12 months.'),
  D('Letter of award.docx', { b: 'LETTER OF AWARD' }, '2 April 2027', 'To: Rawabi Build LLC', 'We are pleased to award you the works for the sum of AED 410,000 excluding VAT.', `You are to provide a performance bond of ${b} of the contract price within 14 days.`, `Liquidated damages: ${ld} per week.`, 'The time for completion is 120 days. The defects liability period is 12 months.')];
// 4. Employment: yearly salary against monthly
C.job = (m = '12,000') => [D('Employment agreement.docx', { b: 'EMPLOYMENT AGREEMENT' }, 'Date: 20 May 2027', 'Company: Horizon Clinics LLC', 'Employee: Ms. Rania Aboud', 'Position: Senior nurse', `Gross salary: AED ${m} per month`, 'Joining date: 1 July 2027', 'Annual leave: 30 days', 'Notice period: 60 days'), D('Offer.docx', { b: 'JOB OFFER' }, '5 May 2027', 'Dear Ms. Aboud,', 'We offer you the role of Senior nurse with a gross salary of AED 144,000 per annum, starting 1 July 2027.', 'You get 30 days of annual leave. Notice is two months.')];
// 5. Arabic: committee decision against the contract, delivery period in weeks/days
C.arc = (d = '45 يوماً', g = '5%') => [D('عقد.docx', { b: 'عقد توريد وتركيب' }, 'رقم العقد: 2027/88', 'حرر بتاريخ 14 مارس 2027', 'الطرف الأول: عيادات الأفق ذ.م.م', 'الطرف الثاني: شركة الروابي للتجهيزات', 'البند الأول: يلتزم الطرف الثاني بتوريد وتركيب 12 سريراً طبياً.', 'البند الثاني: قيمة العقد 96,000 درهم غير شاملة ضريبة القيمة المضافة.', `البند الثالث: مدة التنفيذ ${d} من تاريخ التوقيع.`, `البند الرابع: ضمان حسن التنفيذ ${g} من قيمة العقد.`), D('محضر.docx', { b: 'محضر اجتماع لجنة المشتريات' }, 'التاريخ: 10 مارس 2027', 'قررت اللجنة ترسية توريد 12 سريراً طبياً على شركة الروابي للتجهيزات بمبلغ 96,000 درهم غير شاملة الضريبة.', 'على أن تكون مدة التنفيذ 45 يوماً، وضمان حسن التنفيذ 5%.')];
// 6. Rent: cheques listed by date
C.rent = (last = '27,500') => [D('Tenancy.docx', { b: 'TENANCY AGREEMENT' }, 'Date: 1 August 2027', 'Landlord: Al Waha Properties LLC', 'Tenant: Horizon Clinics LLC', 'Annual rent: AED 110,000', 'Tenancy period: 1 September 2027 to 31 August 2028', 'Mode of payment: 4 post-dated cheques', 'Security deposit: AED 5,500'), D('Cheques.xlsx.docx', { b: 'LIST OF CHEQUES' }, [['Cheque no.', 'Date', 'Amount AED'],
  ['000101', '01/09/2027', '27,500'],
  ['000102', '01/12/2027', '27,500'],
  ['000103', '01/03/2028', '27,500'],
  ['000104', '01/06/2028', last]])];
// 7. Timesheet hours against consultant invoice
C.hours = (h = '42') => [D('Consultancy agreement.docx', { b: 'CONSULTANCY AGREEMENT No. CA-9' }, 'Date: 4 January 2027', 'Client: Horizon Clinics LLC', 'Consultant: Bright Path Consulting', 'The hourly rate is AED 350. Hours are billed monthly against signed timesheets.', 'Invoices are paid within 15 days.'), D('Timesheet Feb.docx', { b: 'TIMESHEET - FEBRUARY 2027' }, [['Date', 'Task', 'Hours'],
  ['3 Feb 2027', 'Workshop', '8'],
  ['10 Feb 2027', 'Report', '14'],
  ['17 Feb 2027', 'Interviews', '12'],
  ['24 Feb 2027', 'Final report', '8'],
  ['Total hours', '', '42']]), D('Invoice.docx', { b: 'INVOICE 2027-02' }, 'Date: 1 March 2027', 'Agreement CA-9', [['Description', 'Hours', 'Rate', 'Amount'],
  ['Consulting services, February 2027', h, '350', (Number(h) * 350).toLocaleString('en-US')]], `Amount due: AED ${(Number(h) * 350).toLocaleString('en-US')}`, 'Due date: 16 March 2027')];
// 8. Course: list of trainees with attendance, certificate count, price per trainee in Arabic
C.course = (n = '9') => [D('أمر تدريب.docx', { b: 'أمر تدريب رقم 61' }, 'التاريخ: 6 فبراير 2027', 'يلتحق تسعة موظفين بدورة السلامة لدى معهد المستقبل.', 'رسوم الدورة 700 درهم لكل متدرب.'), D('كشف المتدربين.docx', { b: 'كشف المتدربين' }, [['م', 'الاسم', 'القسم'], ...['سعاد علي', 'محمد حسن', 'ليلى عمر', 'خالد سالم', 'نورة فهد', 'أحمد زايد', 'هند راشد', 'يوسف ماجد', 'مها جابر'].map((x, i) => [String(i + 1), x, 'التمريض'])]), D('فاتورة.docx', { b: 'فاتورة ضريبية رقم 1190' }, 'التاريخ: 1 مارس 2027', 'أمر تدريب رقم 61', [['البيان', 'العدد', 'سعر الوحدة', 'الإجمالي'],
  ['رسوم دورة السلامة', n, '700', String(Number(n) * 700)],
  ['الإجمالي', '', '', String(Number(n) * 700)]])];
// 9. Goods received note with rejected
C.grn = (rej = '0') => [D('PO 44.docx', { b: 'PURCHASE ORDER No. 44' }, 'Date: 1 March 2027', 'Vendor: Delta Signs LLC', [['Item', 'Qty', 'Unit price', 'Total'],
  ['Office chair', '20', '300.00', '6,000.00'],
  ['Footrest', '20', '80.00', '1,600.00'],
  ['Total', '', '', '7,600.00']]), D('GRN 12.docx', { b: 'GOODS RECEIVED NOTE 12' }, 'Date: 20 March 2027', 'PO 44', [['Item', 'Ordered', 'Received', 'Rejected', 'Accepted'],
  ['Office chair', '20', '20', rej, String(20 - Number(rej))],
  ['Footrest', '20', '20', '0', '20']]), D('Invoice 5.docx', { b: 'INVOICE No. 5' }, 'Date: 25 March 2027', 'PO 44', [['Item', 'Qty', 'Unit price', 'Total'],
  ['Office chair', '20', '300.00', '6,000.00'],
  ['Footrest', '20', '80.00', '1,600.00'],
  ['Total', '', '', '7,600.00']])];
// 10. Insurance / subscription renewal: period by "for one year from", seats, dollar
C.sub = (seats = '35', p = '1 June 2027 to 31 May 2028') => [D('Order form.docx', { b: 'SUBSCRIPTION ORDER FORM' }, 'Customer: Horizon Clinics LLC', 'Provider: Cloudnest Inc.', 'Subscription term: 12 months, 1 June 2027 to 31 May 2028', [['Plan', 'Users', 'Price per user per year', 'Annual fee'],
  ['Business', '35', 'USD 120', 'USD 4,200']], 'Billing: annually in advance, net 30'), T('Approval.txt', `From: IT Manager\nTo: Finance\nDate: 12 May 2027\nSubject: Cloudnest renewal\n\nApproved. ${seats} users, business plan, USD 4,200 for the year, ${p}.\nBudget code 4410.`)];
const cases = [['kv clean', C.kv()],
  ['kv delivery', C.kv('25 May 2027'), 1],
  ['kv warranty', C.kv('15 May 2027', '12 months'), 1],
  ['inv clean', C.inv(), 0, 'pay'],
  ['inv rate', C.inv('1,350.00', '2,700.00', '5,300.00'), 1, 'pay'],
  ['bond clean', C.bond()],
  ['bond 5%', C.bond('5%'), 1],
  ['LD 1%', C.bond('10%', '1%'), 1],
  ['job clean', C.job()],
  ['job salary', C.job('12,500'), 1],
  ['ar clean', C.arc()],
  ['ar period', C.arc('60 يوماً'), 1],
  ['ar guarantee', C.arc('45 يوماً', '10%'), 1],
  ['rent clean', C.rent()],
  ['rent cheque', C.rent('25,700'), 1],
  ['hours clean', C.hours(), 0, 'pay'],
  ['hours 46', C.hours('46'), 1, 'pay'],
  ['course clean', C.course(), 0, 'pay'],
  ['course 11', C.course('11'), 1, 'pay'],
  ['grn clean', C.grn(), 0, 'pay'],
  ['grn rejected', C.grn('3'), 1, 'pay'],
  ['sub clean', C.sub()],
  ['sub seats', C.sub('30'), 1],
  ['sub period', C.sub('35', '1 June 2027 to 30 April 2028'), 1]];
batch(cases);
}

{
const C = {};

// 1. Cleaning contract: monthly fee, 12 months, invoice for March; Arabic invoice
C.clean = (fee = '6,300', vat = '315', tot = '6,615') => [D('عقد النظافة.docx', { b: 'عقد خدمات نظافة' }, 'رقم العقد: ن-31/2027', 'تاريخ العقد: 5 يناير 2027', 'الفريق الأول: مدارس الريان', 'الفريق الثاني: شركة بريق للنظافة', '1. مدة العقد سنة ميلادية تبدأ في 1 فبراير 2027.', '2. الأجر الشهري 6,300 درهم، ويضاف إليه ضريبة القيمة المضافة 5%.', '3. تسدد الفاتورة خلال ثلاثين يوماً من استلامها.'), D('فاتورة مارس.docx', { b: 'فاتورة ضريبية' }, 'رقم الفاتورة: 2027-0318', 'التاريخ: 31 مارس 2027', 'المورد: شركة بريق للنظافة', 'العميل: مدارس الريان', 'رقم العقد: ن-31/2027', [['البيان', 'المبلغ (درهم)'],
  ['خدمات النظافة لشهر مارس 2027', fee],
  ['ضريبة القيمة المضافة 5%', vat],
  ['المجموع المستحق', tot]])];
// 2. Freight quote vs booking confirmation: transit time, container count
C.freight = (n = '2 x 40\' HC', price = 'USD 3,900') => [D('Shipping agreement.docx', { b: 'FREIGHT ORDER FO-218' }, 'Date: 2 June 2027', 'Shipper: Horizon Clinics LLC', 'Carrier: Blue Lane Shipping', 'Equipment: 2 x 40\' HC containers', 'Freight, all in: USD 3,900', 'Port of loading: Hamburg', 'Port of discharge: Jebel Ali', 'ETD: 14 June 2027', 'Transit time: 26 days'), T('booking.txt', `From: bookings@bluelane.example\nTo: logistics@horizon.example\nDate: 3 June 2027\nSubject: Booking confirmation FO-218\n\nDear customer,\nwe confirm your booking FO-218:\nEquipment: ${n}\nETD Hamburg: 14 June 2027\nTransit time: 26 days\nAll-in freight: ${price}\n\nBest regards`)];
// 3. Sponsorship: sum in words in the letter, instalments by date in the agreement
C.spons = (second = '40,000') => [D('Sponsorship.docx', { b: 'SPONSORSHIP AGREEMENT' }, 'This agreement is dated 18 February 2027.', 'Sponsor: Emirates Tools LLC. Organiser: Youth Science Fair Association.', 'The Sponsor supports the fair with AED 100,000 (one hundred thousand dirhams).', `The money is paid in two transfers: AED 60,000 on 1 March 2027 and AED ${second} on 1 May 2027.`, 'The fair takes place on 12 June 2027.'), D('Letter.docx', '10 February 2027', 'Dear organisers,', 'We are happy to sponsor the Youth Science Fair on 12 June 2027 with one hundred thousand dirhams (AED 100,000).', 'Sincerely, Emirates Tools LLC')];
// 4. Change order: extra work, revised contract sum
C.change = (rev = '262,500.00') => [D('Contract C-15.docx', { b: 'CONSTRUCTION CONTRACT C-15' }, 'Dated 3 March 2027', 'Employer: Horizon Clinics LLC', 'Contractor: Rawabi Build LLC', 'The Contract Sum is AED 250,000.00 exclusive of VAT.'), D('Change order 1.docx', { b: 'CHANGE ORDER No. 1' }, 'Contract: C-15', 'Date: 7 May 2027', 'Original contract sum: AED 250,000.00', 'Additional works (two doors): AED 12,500.00', `Revised contract sum: AED ${rev}`, 'All other terms stay the same.')];
// 5. Loan of equipment: list with serial numbers in handover and contract
C.serial = (s = 'SN-88213') => [D('Loan agreement.docx', { b: 'EQUIPMENT LOAN AGREEMENT' }, 'Date: 4 April 2027', 'Lender: Medline Gulf FZE', 'Borrower: Horizon Clinics LLC', [['Equipment', 'Serial number', 'Qty'],
  ['Ultrasound scanner', 'SN-88213', '1'],
  ['Printer', 'SN-10445', '1']], 'The loan ends on 4 July 2027.'), D('Handover.docx', { b: 'HANDOVER NOTE' }, 'Date: 5 April 2027', 'Loan agreement of 4 April 2027', [['Equipment', 'Serial number', 'Qty'],
  ['Ultrasound scanner', s, '1'],
  ['Printer', 'SN-10445', '1']], 'To be returned by 4 July 2027.')];
// 6. Discount before VAT in Arabic order and invoice
C.disc = (d = '1,000', net = '9,000', v = '450', t = '9,450') => [D('أمر شراء.docx', { b: 'أمر شراء رقم 5520' }, 'التاريخ: 12 أبريل 2027', 'المورد: مكتبة المنارة', [['الصنف', 'الكمية', 'السعر', 'المجموع'],
  ['كتاب العلوم', '100', '60', '6,000'],
  ['كتاب اللغة', '80', '50', '4,000'],
  ['المجموع قبل الخصم', '', '', '10,000'],
  ['خصم 10%', '', '', '1,000'],
  ['الصافي', '', '', '9,000'],
  ['ضريبة 5%', '', '', '450'],
  ['الإجمالي', '', '', '9,450']]), D('فاتورة المنارة.docx', { b: 'فاتورة ضريبية رقم 77' }, 'التاريخ: 2 مايو 2027', 'أمر الشراء: 5520', [['الصنف', 'الكمية', 'السعر', 'المجموع'],
  ['كتاب العلوم', '100', '60', '6,000'],
  ['كتاب اللغة', '80', '50', '4,000'],
  ['المجموع', '', '', '10,000'],
  ['الخصم', '', '', d],
  ['الصافي', '', '', net],
  ['ضريبة القيمة المضافة 5%', '', '', v],
  ['المبلغ المستحق', '', '', t]])];
// 7. NDA / services: party name and term in both languages in one cell
C.cell = (ar = '60') => [D('Service agreement AR-EN.docx', { b: 'Service Agreement / اتفاقية خدمات' }, [['Item / البند', 'Details / التفاصيل'],
  ['Client / العميل', 'Horizon Clinics LLC / عيادات الأفق ذ.م.م'],
  ['Provider / مقدم الخدمة', 'Bright Path Consulting / برايت باث للاستشارات'],
  ['Fee / الأتعاب', 'AED 45,000 / 45,000 درهم'],
  ['Notice / الإشعار', `60 days / ${ar} يوماً`],
  ['Start / البدء', '1 March 2027 / 1 مارس 2027']])];
// 8. Request for approval with a limit written in thousands
C.limit = (who = 'Deputy Director') => [D('Purchase order 81.docx', { b: 'PURCHASE ORDER No. 81' }, 'Date: 9 June 2027', 'Supplier: Medline Gulf FZE', [['Item', 'Qty', 'Unit price', 'Amount'],
  ['ECG device', '4', '21,000.00', '84,000.00'],
  ['Total', '', '', '84,000.00']], `Approved by: ${who}`), D('Authority matrix.docx', { b: 'APPROVAL AUTHORITY' }, [['Position', 'Limit, AED thousand'],
  ['Head of department', 'up to 20'],
  ['Deputy Director', 'up to 100'],
  ['Director', 'above 100']])];
// 9. Workshop agenda: hours and day against contract text
C.event = (d = 'Tuesday, 21 September 2027', n = '45') => [D('Event contract.docx', { b: 'EVENT SERVICES CONTRACT' }, 'Date: 1 August 2027', 'Client: Horizon Clinics LLC', 'Venue: Marina Hall', 'The event is on Tuesday, 21 September 2027, from 09:00 to 16:00.', 'The hall is set for 45 guests. The price is AED 13,500 including lunch.'), D('Agenda.docx', { b: 'AGENDA' }, `${d}, Marina Hall`, [['Time', 'Session'],
  ['09:00', 'Opening'],
  ['12:30', 'Lunch'],
  ['16:00', 'Close']], `Expected guests: ${n}`)];
// 10. Statement of account: opening, invoices, paid, balance
C.stmt = (bal = '8,400.00') => [D('Statement.docx', { b: 'STATEMENT OF ACCOUNT' }, 'As of 30 June 2027', 'Customer: Horizon Clinics LLC', [['Date', 'Document', 'Debit', 'Credit', 'Balance'],
  ['02/06/2027', 'Invoice 301', '5,250.00', '', '5,250.00'],
  ['14/06/2027', 'Payment', '', '5,250.00', '0.00'],
  ['20/06/2027', 'Invoice 318', '8,400.00', '', bal]], `Balance due: AED ${bal}`), D('Invoice 318.docx', { b: 'TAX INVOICE 318' }, 'Date: 20 June 2027', 'Bill to: Horizon Clinics LLC', [['Item', 'Qty', 'Price', 'Total'],
  ['Gloves, box', '400', '20.00', '8,000.00'],
  ['VAT 5%', '', '', '400.00'],
  ['Total due', '', '', '8,400.00']])];
const cases = [['clean clean', C.clean(), 0, 'pay'],
  ['clean fee', C.clean('6,800', '340', '7,140'), 1, 'pay'],
  ['clean vat', C.clean('6,300', '630', '6,930'), 1, 'pay'],
  ['freight clean', C.freight()],
  ['freight 3', C.freight("3 x 40' HC"), 1],
  ['freight price', C.freight(undefined, 'USD 4,300'), 1],
  ['spons clean', C.spons()],
  ['spons 30', C.spons('30,000'), 1],
  ['change clean', C.change()],
  ['change sum', C.change('265,500.00'), 1],
  ['serial clean', C.serial()],
  ['serial other', C.serial('SN-88231'), 1],
  ['disc clean', C.disc(), 0, 'pay'],
  ['disc less', C.disc('500', '9,500', '475', '9,975'), 1, 'pay'],
  ['cell clean', C.cell()],
  ['cell 30', C.cell('30'), 1],
  ['limit clean', C.limit()],
  ['limit head', C.limit('Head of department'), 1],
  ['event clean', C.event()],
  ['event day', C.event('Wednesday, 22 September 2027'), 1],
  ['event guests', C.event(undefined, '54'), 1],
];
batch(cases);
}

{
const C = {};

// 1. Terms sheet with "vs" units: warranty in years against months, delivery in weeks against days
C.units = (w = '2 years', d = '6 weeks') => [D('Purchase agreement.docx', { b: 'PURCHASE AGREEMENT' }, 'No. PA-33 of 2 February 2027', 'Seller: Delta Medical LLC', 'Buyer: Palm Clinic LLC', 'The Seller sells one X-ray unit for AED 310,000 excluding VAT.', 'Delivery: 42 days after signature.', 'Warranty: 24 months from installation.'), D('Offer.docx', { b: 'OFFER' }, 'Delta Medical LLC', 'Date: 20 January 2027', 'To: Palm Clinic LLC', 'One X-ray unit, AED 310,000 excluding VAT', `Delivery: ${d} after signature`, `Warranty: ${w}`, 'Valid for 30 days')];
// 2. Invoice in USD with the rate
C.rate = (t = '36,725.00') => [D('Order.docx', { b: 'PURCHASE ORDER 615' }, 'Date: 3 March 2027', 'Vendor: Nordic Labs Inc.', [['Item', 'Qty', 'Price USD', 'Total USD'],
  ['Reagent kit', '10', '1,000.00', '10,000.00'],
  ['Total', '', '', '10,000.00']], 'Payment in AED at the rate of 3.6725 AED for 1 USD.'), D('Invoice.docx', { b: 'COMMERCIAL INVOICE NL-20' }, 'Date: 20 March 2027', 'PO 615', [['Item', 'Qty', 'Price USD', 'Total USD'],
  ['Reagent kit', '10', '1,000.00', '10,000.00'],
  ['Total', '', '', '10,000.00']], `To pay: AED ${t} (rate 3.6725)`)];
// 3. Two e-mails: price first refused, then agreed
C.thread = (p = '18,500') => [D('Agreement.docx', { b: 'DESIGN AGREEMENT' }, 'Date: 12 May 2027', 'Client: Palm Clinic LLC', 'Designer: Studio Nine FZE', `The fee is AED ${p} excluding VAT.`, 'The work is finished within 4 weeks.'), T('mail.txt', 'From: hello@studionine.example\nTo: office@palm.example\nDate: 3 May 2027\nSubject: Design work\n\nOur price is AED 20,000 without VAT.\n\nFrom: office@palm.example\nTo: hello@studionine.example\nDate: 5 May 2027\nSubject: RE: Design work\n\nThis is above our budget. Can you do it for AED 18,500?\n\nFrom: hello@studionine.example\nTo: office@palm.example\nDate: 6 May 2027\nSubject: RE: RE: Design work\n\nYes, agreed: AED 18,500 without VAT, ready in 4 weeks.')];
// 4. Arabic rental of a car: days x rate, deposit
C.car = (n = '10', t = '1,800') => [D('عقد ايجار سيارة.docx', { b: 'عقد إيجار سيارة' }, 'رقم العقد 774', 'المؤجر: شركة الدرب لتأجير السيارات', 'المستأجر: عيادة النخيل', 'مدة الإيجار: من 5 مايو 2027 إلى 15 مايو 2027 (10 أيام)', 'الأجرة اليومية: 180 درهماً', 'إجمالي الأجرة: 1,800 درهم', 'مبلغ التأمين: 1,000 درهم'), D('فاتورة.docx', { b: 'فاتورة رقم 5561' }, 'التاريخ: 16 مايو 2027', 'عقد رقم 774', [['البيان', 'الأيام', 'سعر اليوم', 'المبلغ'],
  ['إيجار سيارة', n, '180', t],
  ['المجموع', '', '', t]])];
// 5. Minutes with an action table: who, what, until when
C.actions = (d = '30 June 2027') => [D('Contract.docx', { b: 'SOFTWARE CONTRACT SW-5' }, 'Date: 1 April 2027', 'Client: Palm Clinic LLC', 'Contractor: Bitworks LLC', 'The price is AED 92,000 excluding VAT.', 'The system goes live on 30 June 2027.', 'Support: 12 months after go-live.'), D('Minutes.docx', { b: 'MINUTES OF THE KICK-OFF MEETING' }, 'Date: 28 March 2027', 'Project: contract SW-5', [['Topic', 'Decision'],
  ['Price', 'AED 92,000 without VAT'],
  ['Go-live', d],
  ['Support', '12 months']])];
// 6. Job offer in Arabic with allowances: total
C.pay = (h = '3,000', t = '11,000') => [D('عقد عمل.docx', { b: 'عقد عمل' }, 'التاريخ: 1 يونيو 2027', 'صاحب العمل: عيادة النخيل', 'الموظف: سامر الحلبي', [['البند', 'المبلغ الشهري (درهم)'],
  ['الراتب الأساسي', '7,000'],
  ['بدل السكن', h],
  ['بدل النقل', '1,000'],
  ['المجموع', t]], 'فترة التجربة: 3 أشهر', 'الإجازة السنوية: 30 يوماً'), D('عرض عمل.docx', { b: 'عرض عمل' }, 'التاريخ: 20 مايو 2027', 'السيد سامر الحلبي', 'نعرض عليكم وظيفة محاسب براتب إجمالي 11,000 درهم شهرياً: أساسي 7,000 درهم، سكن 3,000 درهم، نقل 1,000 درهم.', 'فترة التجربة 3 أشهر، والإجازة السنوية 30 يوماً.')];
// 7. Insurance policy: insured sum and period against the contract that asks for it
C.ins = (s = '1,000,000', e = '31 December 2027') => [D('Works contract.docx', { b: 'WORKS CONTRACT 12/2027' }, 'Date: 2 January 2027', 'Client: Palm Clinic LLC', 'Contractor: Rawabi Build LLC', 'Price: AED 640,000 excluding VAT.', 'The works start on 1 February 2027 and end on 30 November 2027.', 'The Contractor keeps a third-party insurance of at least AED 1,000,000 for the whole time of the works.'), D('Insurance certificate.docx', { b: 'CERTIFICATE OF INSURANCE' }, 'Insured: Rawabi Build LLC', 'Cover: third-party liability', `Sum insured: AED ${s}`, `Period: 1 January 2027 to ${e}`)];
// 8. School trip: price per child, number of children in a letter
C.trip = (n = '38', t = '3,420') => [D('Offer museum.docx', { b: 'OFFER 88' }, 'Date: 4 October 2027', 'Science Museum', 'Entry and guide: AED 90 per child', 'Group: 38 children'), D('Request.docx', { b: 'REQUEST FOR PAYMENT' }, 'Date: 10 October 2027', 'School trip to the Science Museum, offer 88', `Children: ${n}`, 'Price for one child: AED 90', `Total: AED ${t}`)];
// 9. Warranty card / installation record: model names
C.model = (m = 'AC-240') => [D('Supply contract.docx', { b: 'SUPPLY CONTRACT 8-27' }, 'Date: 6 June 2027', 'Supplier: Cool Air LLC', 'Buyer: Palm Clinic LLC', [['Item', 'Model', 'Qty', 'Price', 'Total'],
  ['Split air conditioner', 'AC-240', '6', '2,400.00', '14,400.00'],
  ['Total', '', '', '', '14,400.00']]), D('Quotation.docx', { b: 'QUOTATION 551' }, 'Cool Air LLC', 'Date: 1 June 2027', [['Item', 'Model', 'Qty', 'Price', 'Total'],
  ['Split air conditioner', m, '6', '2,400.00', '14,400.00'],
  ['Total', '', '', '', '14,400.00']])];
// 10. Percent split of payment in the offer vs contract
C.split = (a = '40', b = '60') => [D('Contract.docx', { b: 'PRINTING CONTRACT P-19' }, 'Date: 9 September 2027', 'Customer: Palm Clinic LLC', 'Printer: Ink House LLC', '5,000 brochures for AED 7,500 excluding VAT.', 'Payment: 40% in advance and 60% after delivery.', 'Delivery on 30 September 2027.'), T('order confirmation.txt', `From: Ink House LLC\nTo: Palm Clinic LLC\nDate: 7 September 2027\nSubject: Confirmation\n\nWe confirm your order: 5,000 brochures, AED 7,500 excluding VAT.\nTerms: ${a}% advance, ${b}% after delivery.\nDelivery date 30 September 2027.`)];
const cases = [['units clean', C.units()],
  ['units warranty', C.units('1 year'), 1],
  ['units delivery', C.units('2 years', '8 weeks'), 1],
  ['rate clean', C.rate(), 0, 'pay'],
  ['rate wrong', C.rate('37,625.00'), 1, 'pay'],
  ['thread clean', C.thread()],
  ['thread 20', C.thread('20,000'), 1],
  ['car clean', C.car(), 0, 'pay'],
  ['car 12', C.car('12', '2,160'), 1, 'pay'],
  ['actions clean', C.actions()],
  ['actions date', C.actions('31 July 2027'), 1],
  ['pay clean', C.pay()],
  ['pay housing', C.pay('2,500', '10,500'), 1],
  ['ins clean', C.ins()],
  ['ins sum', C.ins('500,000'), 1],
  ['ins ends', C.ins(undefined, '30 September 2027'), 1],
  ['trip clean', C.trip()],
  ['trip 41', C.trip('41', '3,690'), 1],
  ['model clean', C.model()],
  ['model other', C.model('AC-180'), 1],
  ['split clean', C.split()],
  ['split 50', C.split('50', '50'), 1]];
batch(cases);
}
