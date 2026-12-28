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

{
const C = {};

// 1. Laundry service: kilos by day in a log with a sum, price per kilo in Arabic contract, monthly bill
C.kilo = (q = '1,240', t = '4,340') => [D('عقد غسيل.docx', { b: 'عقد خدمات غسيل' }, 'رقم العقد: غ-12', 'التاريخ: 3 يناير 2027', 'الطرف الأول: فندق المرسى', 'الطرف الثاني: مغسلة النقاء', 'سعر الكيلو 3.5 درهم دون ضريبة.', 'تصدر الفاتورة في نهاية كل شهر.'), D('سجل فبراير.docx', { b: 'سجل الغسيل - فبراير 2027' }, [['الأسبوع', 'الوزن (كغ)'],
  ['الأول', '310'],
  ['الثاني', '295'],
  ['الثالث', '330'],
  ['الرابع', '305'],
  ['المجموع', '1,240']]), D('فاتورة فبراير.docx', { b: 'فاتورة رقم 209' }, 'التاريخ: 28 فبراير 2027', 'العقد غ-12', [['الخدمة', 'الكمية (كغ)', 'السعر', 'المبلغ'],
  ['غسيل وكي - فبراير', q, '3.5', t],
  ['المجموع', '', '', t]])];
// 2. Hotel group booking against rooming list
C.rooming = (r = '4', a = '9,600') => [D('Hotel agreement.docx', { b: 'HOTEL GROUP AGREEMENT' }, 'Date: 2 February 2027', 'Hotel: Coral Bay Hotel', 'Client: Palm Clinic LLC', 'Check-in: 10 March 2027. Check-out: 14 March 2027.', '6 double rooms at AED 400 per room per night.', 'Total: AED 9,600.'), D('Rooming list.docx', { b: 'ROOMING LIST' }, 'Check-in: 10 March 2027', 'Check-out: 14 March 2027', [['Room', 'Guest 1', 'Guest 2'],
  ['1', 'Rana Said', 'Mona Aziz'],
  ['2', 'Ali Nur', 'Karim Fathi'],
  ['3', 'Lina Omar', 'Sara Hill'],
  ['4', 'Tom Reed', 'Ian Cole'],
  ['5', 'Huda Zaki', 'Noor Adel'],
  ['6', 'Samir Taha', 'Omar Fayed']]), D('Invoice hotel.docx', { b: 'INVOICE 7781' }, 'Date: 14 March 2027', 'Coral Bay Hotel', [['Description', 'Rooms', 'Nights', 'Rate', 'Amount'],
  ['Double room', '6', r, '400.00', a],
  ['Total', '', '', '', a]])];
// 3. Milestones by dates in contract and in the project plan (table)
C.plan = (d = '15 April 2027') => [D('Contract.docx', { b: 'CONSULTING CONTRACT K-7' }, 'Date: 1 February 2027', 'Client: Palm Clinic LLC', 'Consultant: Bright Path Consulting', [['Stage', 'Result', 'Due date', 'Payment, AED'],
  ['1', 'Survey', '1 March 2027', '20,000'],
  ['2', 'Draft report', '15 April 2027', '30,000'],
  ['3', 'Final report', '30 May 2027', '30,000'],
  ['', 'Total', '', '80,000']]), D('Project plan.docx', { b: 'PROJECT PLAN' }, 'Contract K-7', [['Result', 'Ready on'],
  ['Survey', '1 March 2027'],
  ['Draft report', d],
  ['Final report', '30 May 2027']])];
// 4. Donation / grant: budget lines against total
C.grant = (x = '25,000', t = '75,000') => [D('Grant agreement.docx', { b: 'GRANT AGREEMENT G-3' }, 'Date: 5 March 2027', 'Donor: Horizon Fund', 'Recipient: Youth Science Fair Association', 'The grant is AED 75,000.', 'The money is spent as in Annex 1.'), D('Annex 1 budget.docx', { b: 'ANNEX 1. BUDGET' }, 'to Grant Agreement G-3', [['Line', 'AED'],
  ['Equipment', '40,000'],
  ['Travel', x],
  ['Printing', '10,000'],
  ['Total', t]])];
// 5. Utilities: meter readings
C.meter = (u = '1,850', t = '703.00') => [D('Lease.docx', { b: 'LEASE AGREEMENT L-90' }, 'Date: 1 January 2027', 'Landlord: Al Waha Properties LLC', 'Tenant: Palm Clinic LLC', 'Electricity is billed at AED 0.38 per kWh by the meter.'), D('Electricity bill.docx', { b: 'INVOICE E-0227' }, 'Date: 1 March 2027', 'Lease L-90', 'Previous reading: 48,200', 'Current reading: 50,050', [['Item', 'kWh', 'Price', 'Amount'],
  ['Electricity, February', u, '0.38', t],
  ['Total', '', '', t]])];
// 6. Security deposit and commission in a letter of the agent
C.agent = (c = '5%', d = '6,000') => [D('Tenancy contract.docx', { b: 'TENANCY CONTRACT' }, 'Date: 10 June 2027', 'Landlord: Al Waha Properties LLC', 'Tenant: Palm Clinic LLC', 'The annual rent is AED 120,000.', 'The security deposit is AED 6,000.', 'The commission of the agent is 5% of the annual rent.', 'The contract starts on 1 July 2027 and ends on 30 June 2028.'), T('agent.txt', `From: Key Homes\nTo: Palm Clinic LLC\nDate: 5 June 2027\nSubject: Office 1204\n\nThe landlord agreed: rent AED 120,000 a year, deposit AED ${d}, commission ${c}. The contract starts on 1 July 2027.`)];
// 7. Arabic price list against the order
C.list = (p = '75') => [D('قائمة الأسعار.docx', { b: 'قائمة أسعار 2027' }, 'مؤسسة الواحة للقرطاسية', [['الصنف', 'السعر للوحدة (درهم)'],
  ['حبر طابعة أسود', '75'],
  ['ورق A4 (علبة)', '14'],
  ['ملف بلاستيك', '2']]), D('طلب شراء.docx', { b: 'أمر شراء رقم 310' }, 'التاريخ: 8 مارس 2027', 'المورد: مؤسسة الواحة للقرطاسية', [['الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'],
  ['حبر طابعة أسود', '10', p, String(10 * Number(p))],
  ['ورق A4 (علبة)', '50', '14', '700'],
  ['المجموع', '', '', String(700 + 10 * Number(p))]])];
// 8. NDA term and jurisdiction in summary e-mail; number words
C.nda = (y = 'three') => [D('NDA.docx', { b: 'NON-DISCLOSURE AGREEMENT' }, 'Date: 6 May 2027', 'between Palm Clinic LLC and Bitworks LLC', '1. The parties keep the information secret for three (3) years after the end of the project.', '2. A party that breaks this agreement pays AED 50,000.', '3. Notice of termination: 30 days.'), T('summary.txt', `From: legal@palm.example\nTo: director@palm.example\nDate: 7 May 2027\nSubject: NDA with Bitworks\n\nShort summary:\n- secrecy for ${y} years after the project\n- penalty AED 50,000\n- notice 30 days`)];
// 9. Work order: address and unit counts per floor
C.floors = (n = '14') => [D('Work order.docx', { b: 'WORK ORDER 55' }, 'Date: 4 July 2027', 'Contractor: Cool Air LLC', 'Clean 32 air conditioners in the building:', [['Floor', 'Air conditioners'],
  ['Ground', '10'],
  ['First', '14'],
  ['Second', '8'],
  ['Total', '32']], 'Price for one: AED 90'), D('Job report.docx', { b: 'SERVICE REPORT' }, 'Work order 55', 'Date: 9 July 2027', [['Floor', 'Air conditioners cleaned'],
  ['Ground', '10'],
  ['First', n],
  ['Second', '8']]), D('Invoice.docx', { b: 'INVOICE CA-81' }, 'Date: 10 July 2027', 'Work order 55', [['Service', 'Qty', 'Price', 'Amount'],
  ['Cleaning of air conditioners', '32', '90.00', '2,880.00'],
  ['Total', '', '', '2,880.00']])];
// 10. Credit terms and account: due date against terms
C.due = (d = '14 May 2027') => [D('Supply agreement.docx', { b: 'SUPPLY AGREEMENT 2-27' }, 'Date: 1 March 2027', 'Supplier: Delta Medical LLC', 'Buyer: Palm Clinic LLC', 'Price: AED 12,000 plus 5% VAT.', 'The Buyer pays 30 days after the date of the invoice.'), D('Invoice 40.docx', { b: 'TAX INVOICE 40' }, 'Invoice date: 14 April 2027', 'Agreement 2-27', [['Description', 'Amount AED'],
  ['Medical gloves, one lot', '12,000.00'],
  ['VAT 5%', '600.00'],
  ['Total', '12,600.00']], `Please pay by ${d}`)];
const cases = [['kilo clean', C.kilo(), 0, 'pay'],
  ['kilo 1340', C.kilo('1,340', '4,690'), 1, 'pay'],
  ['rooming clean', C.rooming(), 0, 'pay'],
  ['rooming 5', C.rooming('5', '12,000'), 1, 'pay'],
  ['plan clean', C.plan()],
  ['plan date', C.plan('30 April 2027'), 1],
  ['grant clean', C.grant()],
  ['grant sum', C.grant('35,000', '85,000'), 1],
  ['meter clean', C.meter(), 0, 'pay'],
  ['meter units', C.meter('1,950', '741.00'), 1, 'pay'],
  ['agent clean', C.agent()],
  ['agent 2%', C.agent('2%'), 1],
  ['agent deposit', C.agent('5%', '10,000'), 1],
  ['list clean', C.list()],
  ['list 85', C.list('85'), 1],
  ['nda clean', C.nda()],
  ['nda five', C.nda('five'), 1],
  ['floors clean', C.floors(), 0, 'pay'],
  ['floors 12', C.floors('12'), 1, 'pay'],
  ['due clean', C.due(), 0, 'pay'],
  ['due early', C.due('29 April 2027'), 1, 'pay']];
batch(cases);
}

{
const C = {};

// 1. Two-column bilingual contract with letter in English
C.two = (d = '15 September 2027') => [D('Training contract.docx', { b: 'TRAINING CONTRACT / عقد تدريب' }, [['1. The Trainer gives a course of 20 hours for 15 employees.', '1. يقدم المدرب دورة مدتها 20 ساعة لعدد 15 موظفاً.'],
  ['2. The course starts on 15 September 2027.', '2. تبدأ الدورة في 15 سبتمبر 2027.'],
  ['3. The fee is AED 18,000 without VAT.', '3. الأتعاب 18,000 درهم دون ضريبة.']], 'Date: 1 August 2027'), T('mail trainer.txt', `From: Skill House\nTo: Palm Clinic LLC\nDate: 25 July 2027\nSubject: Course\n\nDear Ms. Said,\n\nwe confirm the course of 20 hours for 15 employees. We start on ${d}. The fee is AED 18,000 without VAT.\n\nKind regards`)];
// 2. Handover list of keys: counts per item in lease and handover
C.keys = (n = '3') => [D('Lease.docx', { b: 'LEASE AGREEMENT' }, 'Date: 1 May 2027', 'Landlord: Al Waha Properties LLC', 'Tenant: Palm Clinic LLC', 'Rent: AED 8,000 per month.', 'The Landlord gives the Tenant 3 keys, 2 access cards and 1 remote control.'), D('Handover protocol.docx', { b: 'HANDOVER PROTOCOL' }, 'Date: 1 June 2027', 'The Tenant received:', `- ${n} keys`, '- 2 access cards', '- 1 remote control')];
// 3. Purchase with delivery in parts: schedule in contract, two delivery dates
C.parts = (q = '60') => [D('Contract.docx', { b: 'SUPPLY CONTRACT 77-27' }, 'Date: 2 February 2027', 'Supplier: Delta Medical LLC', 'Buyer: Palm Clinic LLC', 'The Supplier delivers 100 wheelchairs at AED 450 each, in total AED 45,000 excluding VAT.', 'First delivery: 40 wheelchairs on 1 March 2027. Second delivery: 60 wheelchairs on 1 April 2027.'), D('DN 1.docx', { b: 'DELIVERY NOTE 1' }, 'Date: 1 March 2027', 'Contract 77-27', [['Item', 'Qty'],
  ['Wheelchair', '40']]), D('DN 2.docx', { b: 'DELIVERY NOTE 2' }, 'Date: 1 April 2027', 'Contract 77-27', [['Item', 'Qty'],
  ['Wheelchair', q]]), D('Invoice.docx', { b: 'TAX INVOICE 900' }, 'Date: 2 April 2027', 'Contract 77-27', [['Item', 'Qty', 'Unit price', 'Amount'],
  ['Wheelchair', '100', '450.00', '45,000.00'],
  ['VAT 5%', '', '', '2,250.00'],
  ['Total', '', '', '47,250.00']])];
// 4. Arabic order letter in words
C.words = (w = 'خمسة وأربعون ألف درهم') => [D('خطاب ترسية.docx', { b: 'خطاب ترسية' }, 'التاريخ: 3 مايو 2027', 'السادة شركة الروابي للتجهيزات', 'يسرنا إبلاغكم بقبول عرضكم لتوريد أثاث مكتبي بمبلغ 45,000 درهم غير شامل الضريبة، على أن يتم التوريد خلال 30 يوماً.'), D('عقد توريد.docx', { b: 'عقد توريد أثاث' }, 'رقم العقد: 19/2027', 'التاريخ: 10 مايو 2027', 'المشتري: عيادة النخيل', 'المورد: شركة الروابي للتجهيزات', `قيمة العقد 45,000 درهم (${w}) غير شاملة الضريبة.`, 'مدة التوريد 30 يوماً من تاريخ التوقيع.')];
// 5. Subcontract: percentage of retention and period in e-mail
C.ret = (r = '5%', m = '12 months') => [D('Subcontract.docx', { b: 'SUBCONTRACT SC-4' }, 'Date: 6 March 2027', 'Main contractor: Rawabi Build LLC', 'Subcontractor: Cool Air LLC', 'The price is AED 220,000 excluding VAT.', 'Retention: 5% of every payment. It is paid back 12 months after completion.', 'Penalty for a delay: AED 500 per day.'), T('email.txt', `From: contracts@rawabi.example\nTo: info@coolair.example\nDate: 3 March 2027\nSubject: Subcontract SC-4\n\nDear all,\n\nto sum up our call: price AED 220,000 excluding VAT, retention ${r}, released ${m} after completion, penalty AED 500 per day of delay.\n\nPlease sign the attached subcontract.`)];
// 6. Penalty per day differs
C.pen = (p = '500') => { const f = C.ret(); return [f[0], T('email.txt', `From: contracts@rawabi.example\nTo: info@coolair.example\nDate: 3 March 2027\nSubject: Subcontract SC-4\n\nDear all,\n\nwe agreed: price AED 220,000 excluding VAT, retention 5%, penalty AED ${p} per day of delay.`)]; };
// 7. Event order: menu price per guest and total in the letter of the hotel
C.menu = (n = '120', t = '21,600') => [D('Banquet order.docx', { b: 'BANQUET EVENT ORDER 332' }, 'Date: 3 October 2027', 'Hotel: Coral Bay Hotel', 'Client: Palm Clinic LLC', 'Event date: 20 November 2027', `Guests: ${n}`, 'Menu price per guest: AED 180', `Total: AED ${t}`), T('client.txt', 'From: Palm Clinic LLC\nTo: Coral Bay Hotel\nDate: 1 October 2027\nSubject: Dinner on 20 November 2027\n\nHello,\n\nplease prepare the order for our dinner on 20 November 2027: 120 guests, the menu for AED 180 per guest.\n\nThank you')];
// 8. Vehicle: plate and mileage in contract and the check-out sheet
C.plate = (p = 'D 48213', k = '32,400') => [D('Car rental.docx', { b: 'CAR RENTAL AGREEMENT 6610' }, 'Date: 5 May 2027', 'Lessor: Fast Wheels LLC', 'Lessee: Palm Clinic LLC', 'Car: Toyota Hiace', 'Plate number: D 48213', 'Mileage at the start: 32,400 km', 'Daily rate: AED 260'), D('Check-out sheet.docx', { b: 'VEHICLE CHECK-OUT SHEET' }, 'Date: 5 May 2027', 'Agreement 6610', [['Plate number', p],
  ['Mileage at the start', `${k} km`],
  ['Fuel', 'full']])];
// 9. Bank details: IBAN in contract and invoice
C.iban = (i = 'AE07 0331 2345 6789 0123 456') => [D('Contract.docx', { b: 'SERVICE CONTRACT 14/27' }, 'Date: 2 March 2027', 'Client: Palm Clinic LLC', 'Provider: Bitworks LLC', 'The price is AED 30,000 excluding VAT.', 'Payment to the account of the Provider: IBAN AE07 0331 2345 6789 0123 456.'), D('Invoice.docx', { b: 'TAX INVOICE 51' }, 'Date: 2 April 2027', 'Contract 14/27', [['Service', 'Amount AED'],
  ['Software support', '30,000.00'],
  ['VAT 5%', '1,500.00'],
  ['Total', '31,500.00']], `IBAN: ${i}`)];
// 10. Opening hours / weekly hours in job contract Arabic
C.week = (h = '40') => [D('عقد عمل.docx', { b: 'عقد عمل' }, 'التاريخ: 4 أبريل 2027', 'صاحب العمل: مدارس الريان', 'الموظفة: هدى سالم', 'الراتب الشهري 9,000 درهم.', 'ساعات العمل: 40 ساعة في الأسبوع.', 'الإجازة السنوية: 45 يوماً.'), D('عرض.docx', { b: 'خطاب عرض وظيفي' }, 'التاريخ: 20 مارس 2027', 'السيدة هدى سالم', 'الراتب الشهري: 9,000 درهم', `ساعات العمل: ${h} ساعة في الأسبوع`, 'الإجازة السنوية: 45 يوماً')];
const cases = [['two clean', C.two()],
  ['two date', C.two('19 September 2027'), 1],
  ['keys clean', C.keys()],
  ['keys 2', C.keys('2'), 1],
  ['parts clean', C.parts(), 0, 'pay'],
  ['parts 50', C.parts('50'), 1, 'pay'],
  ['words clean', C.words()],
  ['words other', C.words('أربعة وخمسون ألف درهم'), 1],
  ['ret clean', C.ret()],
  ['ret 10%', C.ret('10%'), 1],
  ['ret months', C.ret('5%', '6 months'), 1],
  ['pen clean', C.pen()],
  ['pen 1000', C.pen('1,000'), 1],
  ['menu clean', C.menu()],
  ['menu 130', C.menu('130', '23,400'), 1],
  ['plate clean', C.plate()],
  ['plate other', C.plate('D 48231'), 1],
  ['plate km', C.plate('D 48213', '34,200'), 1],
  ['iban clean', C.iban(), 0, 'pay'],
  ['iban other', C.iban('AE07 0331 2345 6789 0123 465'), 1, 'pay'],
  ['week clean', C.week()],
  ['week 48', C.week('48'), 1]];
batch(cases);
}

{
const C = {};

// 1. Delivery in two parts in one Arabic sentence, minutes give the whole quantity; account number in Arabic invoice
C.tons = (acc = '0123 4567 8901', q = '40') => [D('عقد.docx', { b: 'عقد توريد إسمنت' }, 'رقم العقد: 61/2027', 'التاريخ: 4 مارس 2027', 'المشتري: مؤسسة البناء الحديث', 'المورد: شركة الجبل للإسمنت', 'يورد المورد 40 طناً من الإسمنت بسعر 300 درهم للطن، والإجمالي 12,000 درهم دون ضريبة.', 'يسلم المورد 20 طناً في 10 مارس 2027 و20 طناً في 20 مارس 2027.', 'يحول المبلغ إلى حساب رقم 0123 4567 8901.'), D('محضر.docx', { b: 'محضر اجتماع لجنة المشتريات' }, 'التاريخ: 1 مارس 2027', `قررت اللجنة شراء ${q} طناً من الإسمنت من شركة الجبل للإسمنت.`), D('فاتورة.docx', { b: 'فاتورة رقم 18' }, 'التاريخ: 21 مارس 2027', 'العقد 61/2027', [['الصنف', 'الكمية (طن)', 'السعر', 'المبلغ'],
  ['إسمنت', '40', '300', '12,000'],
  ['المجموع', '', '', '12,000']], `رقم الحساب: ${acc}`)];
// 2. Man-days in an attendance sheet against the bill
C.mandays = (q = '14', t = '4,200.00') => [D('Service order.docx', { b: 'SERVICE ORDER 81' }, 'Date: 2 May 2027', 'Contractor: Cool Air LLC', 'The Contractor sends technicians for AED 300 per man-day.'), D('Attendance.docx', { b: 'ATTENDANCE SHEET' }, 'Order 81, May 2027', [['Technician', 'Days present'],
  ['Ravi Kumar', '5'],
  ['Omar Fayed', '4'],
  ['Tom Reed', '5']]), D('Invoice.docx', { b: 'INVOICE 402' }, 'Date: 31 May 2027', 'Order 81', [['Description', 'Man-days', 'Rate', 'Amount'],
  ['Technicians, May', q, '300.00', t],
  ['Total', '', '', t]])];
// 3. Amendment changes the price, the invoice uses the old one
C.amend = (p = '9,500.00', v = '475.00', t = '9,975.00') => [D('Contract.docx', { b: 'CLEANING CONTRACT C-15' }, 'Date: 3 January 2027', 'Client: Palm Clinic LLC', 'Contractor: Bright Hands LLC', 'The monthly fee is AED 9,000 excluding VAT.'), D('Amendment 1.docx', { b: 'AMENDMENT No. 1 to Contract C-15' }, 'Date: 1 June 2027', 'From 1 July 2027 the monthly fee is AED 9,500 excluding VAT.'), D('Invoice July.docx', { b: 'TAX INVOICE 77' }, 'Date: 31 July 2027', 'Contract C-15', [['Service', 'Amount AED'],
  ['Cleaning, July 2027', p],
  ['VAT 5%', v],
  ['Total', t]])];
// 4. Arabic and English contract in two files
C.twofiles = (d = '30 يوماً', a = '75,000') => [D('Contract EN.docx', { b: 'MAINTENANCE CONTRACT' }, 'Contract No. M-3/27', 'Date: 5 April 2027', 'The yearly fee is AED 75,000.', 'Either party may end the contract with 30 days notice.', 'The contract starts on 1 May 2027.'), D('Contract AR.docx', { b: 'عقد صيانة' }, 'رقم العقد: M-3/27', 'التاريخ: 5 أبريل 2027', `الأجر السنوي ${a} درهم.`, `يجوز لأي من الطرفين إنهاء العقد بإشعار مدته ${d}.`, 'يبدأ العقد في 1 مايو 2027.')];
// 5. Payment request and invoice
C.payreq = (s = '18,900', n = '5521') => [D('Order.docx', { b: 'PURCHASE ORDER 600' }, 'Date: 2 June 2027', 'Supplier: Delta Signs LLC', [['Item', 'Qty', 'Unit price', 'Amount'],
  ['Sign', '6', '3,000.00', '18,000.00'],
  ['VAT 5%', '', '', '900.00'],
  ['Total', '', '', '18,900.00']]), D('Invoice.docx', { b: 'TAX INVOICE 5521' }, 'Date: 20 June 2027', 'PO 600', [['Item', 'Qty', 'Unit price', 'Amount'],
  ['Sign', '6', '3,000.00', '18,000.00'],
  ['VAT 5%', '', '', '900.00'],
  ['Total', '', '', '18,900.00']]), D('Payment request.docx', { b: 'PAYMENT REQUEST' }, 'Date: 22 June 2027', 'Payee: Delta Signs LLC', `Invoice: ${n}`, `Amount to pay: AED ${s}`)];
// 6. Passport numbers in a travel list and in the booking
C.pass = (p = 'P4482917') => [D('Travel order.docx', { b: 'TRAVEL ORDER 12' }, 'Date: 3 May 2027', [['Name', 'Passport'],
  ['Rana Said', 'P4482917'],
  ['Karim Fathi', 'N7710345']]), D('Booking.docx', { b: 'BOOKING CONFIRMATION' }, 'Date: 5 May 2027', [['Passenger', 'Passport No.', 'Seat'],
  ['Rana Said', p, '12A'],
  ['Karim Fathi', 'N7710345', '12B']])];
// 7. Warranty in years, letter in months; delivery in weeks
C.units = (w = '24 months', d = '21 days') => [D('Purchase contract.docx', { b: 'PURCHASE CONTRACT P-19' }, 'Date: 9 May 2027', 'Seller: Delta Medical LLC', 'Buyer: Palm Clinic LLC', 'The Seller delivers one X-ray unit for AED 210,000 excluding VAT.', 'Delivery: within 3 weeks after signature.', 'Warranty: 2 years.'), T('offer mail.txt', `From: sales@delta.example\nTo: info@palm.example\nDate: 4 May 2027\nSubject: X-ray unit\n\nDear Mr. Aziz,\n\nwe confirm: delivery within ${d} after signature, warranty ${w}, price AED 210,000 excluding VAT.`)];
// 8. Catering for days: people x days x price in Arabic
C.camp = (n = '60', t = '27,000') => [D('عقد تموين.docx', { b: 'عقد تموين' }, 'التاريخ: 1 يونيو 2027', 'المتعهد: مطبخ الضيافة', 'يقدم المتعهد 3 وجبات يومياً لعدد 60 مشاركاً لمدة 10 أيام.', 'سعر الوجبة 15 درهماً.', `الإجمالي ${t} درهم دون ضريبة.`), D('خطاب.docx', 'التاريخ: 25 مايو 2027', 'السادة مطبخ الضيافة', 'الموضوع: تموين المخيم', `نؤكد أن عدد المشاركين ${n} مشاركاً ومدة المخيم 10 أيام.`)];
// 9. Lot table of a tender, winner in minutes
C.lots = (p = '88,000', s = 'Rawabi Build LLC') => [D('Contract.docx', { b: 'CONTRACT 9/27' }, 'Date: 20 May 2027', 'Client: Palm Clinic LLC', 'Contractor: Rawabi Build LLC', 'Subject: painting of the clinic.', 'The price is AED 88,000 excluding VAT.'), D('Minutes.docx', { b: 'MINUTES OF THE TENDER COMMITTEE' }, 'Date: 12 May 2027', [['Bidder', 'Price AED', 'Rank'],
  ['Rawabi Build LLC', p, '1'],
  ['Cool Air LLC', '94,500', '2'],
  ['Delta Signs LLC', '97,000', '3']], `The committee recommends ${s}.`)];
// 10. Copy count and pages in a print order against the proof approval
C.print = (c = '2,000', pg = '48') => [D('Print order.docx', { b: 'ORDER 71' }, 'Date: 7 May 2027', 'Printer: Ink House LLC', 'We order 2,000 copies of the catalogue, 48 pages, format A4.', 'Price per copy: AED 6.50. Total: AED 13,000.', 'Delivery on 30 May 2027.'), T('proof ok.txt', `From: Ink House\nTo: Palm Clinic LLC\nDate: 6 May 2027\nSubject: catalogue\n\nHello,\n\nwe confirm ${c} copies of the catalogue with ${pg} pages, format A4, AED 6.50 per copy. Delivery on 30 May 2027.`)];
const cases = [['tons clean', C.tons(), 0, 'pay'],
  ['tons account', C.tons('0123 4567 8910'), 1, 'pay'],
  ['tons minutes', C.tons('0123 4567 8901', '30'), 1],
  ['mandays clean', C.mandays(), 0, 'pay'],
  ['mandays 16', C.mandays('16', '4,800.00'), 1, 'pay'],
  ['amend clean', C.amend(), 0, 'pay'],
  ['amend old', C.amend('9,000.00', '450.00', '9,450.00'), 1, 'pay'],
  ['files clean', C.twofiles()],
  ['files notice', C.twofiles('60 يوماً'), 1],
  ['files fee', C.twofiles('30 يوماً', '57,000'), 1],
  ['payreq clean', C.payreq(), 0, 'pay'],
  ['payreq sum', C.payreq('19,800'), 1, 'pay'],
  ['payreq no', C.payreq('18,900', '5512'), 1, 'pay'],
  ['pass clean', C.pass()],
  ['pass other', C.pass('P4482971'), 1],
  ['units clean', C.units()],
  ['units 18', C.units('18 months'), 1],
  ['units 28', C.units('24 months', '28 days'), 1],
  ['camp clean', C.camp()],
  ['camp 50', C.camp('50'), 1],
  ['camp total', C.camp('60', '37,000'), 1],
  ['lots clean', C.lots()],
  ['lots price', C.lots('86,000'), 1],
  ['lots other', C.lots('88,000', 'Cool Air LLC'), 1],
  ['print clean', C.print()],
  ['print 3000', C.print('3,000'), 1],
  ['print pages', C.print('2,000', '64'), 1]];
batch(cases);
}

{
const C = {};

// Payment requests: the whole bill, an advance, a part
C.adv = (s = '5,400', t = 'The Client pays 30% in advance and 70% after delivery.') => [D('Contract.docx', { b: 'SUPPLY CONTRACT 8/27' }, 'Date: 2 May 2027', 'Client: Palm Clinic LLC', 'Supplier: Delta Signs LLC', 'The price is AED 18,000 without VAT.', t), D('Request.docx', { b: 'REQUEST FOR PAYMENT' }, 'Date: 5 May 2027', 'Contract 8/27', 'Payee: Delta Signs LLC', 'Reason: advance payment', `Amount to pay: AED ${s}`)];
C.arpay = (s = '6,300') => [D('عقد.docx', { b: 'عقد صيانة مصاعد' }, 'رقم العقد: 5/2027', 'التاريخ: 4 يناير 2027', 'العميل: مدارس الريان', 'المقاول: شركة الرافعة', 'قيمة العقد 6,000 درهم دون ضريبة.'), D('فاتورة.docx', { b: 'فاتورة ضريبية رقم 88' }, 'التاريخ: 3 مايو 2027', [['البيان', 'المبلغ (درهم)'],
  ['صيانة المصاعد', '6,000'],
  ['ضريبة القيمة المضافة 5%', '300'],
  ['الإجمالي', '6,300']]), D('طلب صرف.docx', { b: 'طلب صرف' }, 'التاريخ: 6 مايو 2027', 'المستفيد: شركة الرافعة', 'الفاتورة رقم 88', `المبلغ المطلوب صرفه: ${s} درهم`)];
// The choice of the committee in Arabic, and a letter that turns a firm down
C.arlots = (n = 'شركة الأفق للمقاولات') => [D('عقد.docx', { b: 'عقد مقاولة' }, 'رقم العقد: 14/2027', 'التاريخ: 20 مايو 2027', 'صاحب العمل: مدارس الريان', 'المقاول: شركة الأفق للمقاولات', 'قيمة العقد 210,000 درهم دون ضريبة.'), D('محضر.docx', { b: 'محضر لجنة فتح العروض' }, 'التاريخ: 12 مايو 2027', [['الشركة', 'السعر (درهم)'],
  ['شركة الأفق للمقاولات', '210,000'],
  ['شركة النور للبناء', '224,000']], `توصي اللجنة بالتعاقد مع ${n}.`)];
C.second = () => [D('Contract.docx', { b: 'CONTRACT 9/27' }, 'Date: 20 May 2027', 'Client: Palm Clinic LLC', 'Contractor: Rawabi Build LLC', 'The price is AED 88,000 excluding VAT.'), D('Minutes.docx', { b: 'MINUTES' }, 'Date: 12 May 2027', 'Offers: Rawabi Build LLC, AED 88,000; Cool Air LLC, AED 94,500.', 'The offer of Cool Air LLC was not selected because of the price.', 'The committee awards the contract to Rawabi Build LLC.')];
// The order gives pages, the invoice gives copies; a manual with another number of pages in another paper of the deal
C.daily = (t = 'AED 9,000') => [D('Order.docx', { b: 'CATERING ORDER 5' }, 'Date: 1 June 2027', 'Supplier: Green Table LLC', 'The Supplier brings 2 meals a day for 30 guests for 6 days.', `The price is AED 25 per meal, ${t} in total, without VAT.`)];
C.bank = (i = 'AE07 0331 2345 6789 0123 456') => [D('Contract.docx', { b: 'SERVICE CONTRACT 14/27' }, 'Date: 2 March 2027', 'Client: Palm Clinic LLC', 'Provider: Bitworks LLC', 'The price is AED 30,000 excluding VAT.', [['Bank', 'Gulf Bank'],
  ['IBAN', 'AE07 0331 2345 6789 0123 456']]), T('mail.txt', `From: billing@bitworks.example\nTo: info@palm.example\nDate: 1 April 2027\nSubject: Contract 14/27\n\nDear all,\n\nour bank details have changed. Please pay to IBAN ${i}.`)];
const cases = [['adv clean', C.adv(), 0, 'pay'],
  ['adv more', C.adv('6,400'), 1, 'pay'],
  ['adv sum', C.adv('5,400', 'The Client pays AED 5,400 in advance and AED 12,600 after delivery.'), 0, 'pay'],
  ['arpay clean', C.arpay(), 0, 'pay'],
  ['arpay more', C.arpay('6,800'), 1, 'pay'],
  ['arpay less', C.arpay('3,600'), 1, 'pay'],
  ['arlots clean', C.arlots()],
  ['arlots other', C.arlots('شركة النور للبناء'), 1],
  ['second clean', C.second()],
  ['daily clean', C.daily()],
  ['daily total', C.daily('AED 9,900'), 1],
  ['bank clean', C.bank()],
  ['bank other', C.bank('AE55 0260 0010 1234 5678 901'), 1]];
batch(cases);
}

{
const C = {};
// 1. surcharge for a kind of work
C.express = (p = '78.00', a = '312.00', t = '1,037.00') => [D('Courier agreement.docx', { b: 'COURIER AGREEMENT CR-61' }, 'Date: 4 January 2027', 'Client: Blue Dune Trading LLC', 'Courier: Jet Parcel FZE', '1. A parcel inside the UAE costs AED 29 without VAT.', '2. A parcel to another GCC state costs AED 60. Express parcels cost 30% extra.', '3. The Client pays within 15 days.'),
  D('Bill 88.docx', 'Jet Parcel FZE', { b: 'INVOICE 88' }, 'Date: 31 January 2027', 'Agreement CR-61', [['Service', 'Number', 'Rate', 'Amount'],
  ['Parcel UAE', '25', '29.00', '725.00'],
  ['Express parcel GCC', '4', p, a],
  ['Total without VAT', '', '', t]], 'VAT is not charged.')];
C.arUrgent = (p = '60', a = '1,200') => [D('اتفاقية الترجمة.docx', { b: 'اتفاقية خدمات ترجمة رقم ت-14' }, 'التاريخ: 3 يناير 2027', 'العميل: مكتب النخيل للمحاماة', 'مقدم الخدمة: دار اللسان للترجمة', '1. سعر ترجمة الصفحة الواحدة 40 درهماً.', '2. تزيد أجرة الصفحة المستعجلة 50% عن السعر العادي.', '3. يدفع العميل خلال 15 يوماً من تاريخ الفاتورة.'),
  D('فاتورة 71.docx', 'دار اللسان للترجمة', { b: 'فاتورة رقم 71' }, 'التاريخ: 30 يناير 2027', 'اتفاقية رقم ت-14', [['البيان', 'عدد الصفحات', 'سعر الصفحة', 'المبلغ'],
  ['صفحة مستعجلة، عقد إيجار', '20', p, a],
  ['المجموع', '', '', a]])];
// 2. discount from a price list named in the contract
C.list = (p = '27.00', a = '540.00', t = '540.00') => [D('Frame contract.docx', { b: 'FRAMEWORK CONTRACT FC-9' }, 'Date: 10 January 2027', 'Buyer: Coral Bay School', 'Seller: Paper House LLC', '1. The Seller supplies stationery at the prices of its price list, less 10%.', '2. Payment 30 days after the invoice.'),
  D('Price list 2027.docx', { b: 'Paper House: price list 2027' }, [['Article', 'Price, AED'],
  ['Copy paper A4, 5 reams', '80.00'],
  ['Whiteboard marker, set', '30.00']]),
  D('Invoice 301.docx', 'Paper House LLC', { b: 'INVOICE 301' }, 'Date: 2 March 2027', 'Contract FC-9', [['Article', 'Qty', 'Unit price', 'Amount'],
  ['Whiteboard marker, set', '20', p, a],
  ['Total', '', '', t]])];
// 3. the yearly fee in a sentence
C.seats = (y = 'AED 43,200') => [D('SaaS order.docx', { b: 'SOFTWARE SUBSCRIPTION AGREEMENT SA-12' }, 'Date: 1 March 2027', 'Customer: Palm Clinics LLC', 'Provider: Medisoft FZ-LLC', '1. The Provider gives the Customer 30 user licences of MediDesk.', '2. The price is AED 120 per licence per month.', `3. The Customer pays ${y} per year in advance.`, '4. The subscription starts on 1 April 2027 and ends on 31 March 2028.')];
C.arBuses = (t = '180,000') => [D('عقد نقل.docx', { b: 'عقد نقل طلاب رقم ن-8' }, 'التاريخ: 20 أغسطس 2027', 'الطرف الأول: مدرسة الأمل الخاصة', 'الطرف الثاني: شركة الدرب للنقل', '1. يوفر الطرف الثاني 3 حافلات لنقل الطلاب.', `2. الأجرة 6,000 درهم للحافلة في الشهر لمدة 10 أشهر، أي ${t} درهم للعام الدراسي.`, '3. يبدأ العمل في 1 سبتمبر 2027.')];
// 4. a sum with VAT in a sentence under a table
C.withVat = (v = '18,900') => [D('Cleaning contract.docx', { b: 'CLEANING CONTRACT CC-5' }, 'Date: 2 February 2027', 'Client: Harbour Offices LLC', 'Contractor: Shine Services LLC', [['Work', 'People', 'Price per person', 'Per month'],
  ['Cleaner, day shift', '6', '2,200', '13,200'],
  ['Supervisor', '1', '4,800', '4,800'],
  ['Total', '', '', '18,000']], `With VAT of 5% the monthly amount is AED ${v}.`, 'The contract starts on 1 March 2027 and ends on 29 February 2028.')];
// 5. terms and rates in a letter or a decision
C.rateMail = (r = 'AED 75') => [D('Contract.docx', { b: 'CATERING CONTRACT K-31' }, 'Date: 6 April 2027', 'Client: Sand & Sea Events LLC', 'Caterer: Olive Kitchen LLC', '1. The Caterer serves lunch on 20 May 2027.', '2. The price is AED 75 per guest without VAT.', '3. The Client gives the number of guests by 10 May 2027.'),
  T('Re lunch.txt', `From: chef@olive.example\nTo: ops@sandsea.example\nDate: 2 April 2027\nSubject: Re: lunch 20 May\n\nDear Lina,\nwe confirm ${r} per guest without VAT for the lunch.\nRegards, Samir`)];
C.lease = (n = 'two years') => [D('Lease.docx', { b: 'LEASE AGREEMENT L-77' }, 'Date: 5 May 2027', 'Landlord: Creek Properties LLC', 'Tenant: Nova Design Studio', '1. The Landlord leases Office 1204 in Creek Tower to the Tenant.', '2. The lease runs for 24 months, from 1 June 2027 to 31 May 2029.', '3. The yearly rent is AED 96,000.'),
  D('Resolution.docx', { b: 'RESOLUTION OF THE PARTNERS' }, 'Date: 28 April 2027', `The partners of Nova Design Studio approve the lease of Office 1204 for ${n}.`, 'Ms. Irene Falk signs the lease.')];
C.arSub = (n = '12 شهراً') => [D('عقد الاشتراك.docx', { b: 'عقد اشتراك في برنامج رقم ش-20' }, 'التاريخ: 9 مارس 2027', 'المشترك: عيادة الشفاء', 'مزود الخدمة: شركة نظم الطب', [['البرنامج', 'سجل المرضى'],
  ['مدة الاشتراك', '12 شهراً'],
  ['من', '1 أبريل 2027'],
  ['إلى', '31 مارس 2028'],
  ['الرسوم السنوية', '18,000 درهم']]),
  D('محضر.docx', { b: 'محضر اجتماع الإدارة' }, 'التاريخ: 1 مارس 2027', `وافقت الإدارة على الاشتراك في البرنامج لمدة ${n}.`)];
// 6. the list with a last row
C.pupils = (n = '52', t = '52') => [D('Swim contract.docx', { b: 'CONTRACT FOR SWIMMING LESSONS SW-3' }, 'Date: 11 January 2027', 'School: Green Hills School', 'Club: Aqua Club LLC', `1. The Club teaches ${n} pupils. The list is in Annex 1.`, '2. The price is AED 300 per pupil for the term.'),
  D('Annex 1.docx', { b: 'Annex 1 to contract SW-3' }, [['Class', 'Pupils'],
  ['3A', '18'],
  ['3B', '17'],
  ['4A', '17'],
  ['Total', t]])];
C.lifts = (n = '4 lifts') => [D('Lift contract.docx', { b: 'MAINTENANCE CONTRACT ML-8' }, 'Date: 3 May 2027', 'Client: Marina Heights LLC', 'Contractor: Upward Elevators LLC', `1. The Contractor maintains ${n}. They are listed in Annex 1.`, '2. The fee is AED 24,000 a year.'),
  D('Annex 1.docx', { b: 'Annex 1 to contract ML-8' }, 'List of lifts', [['No.', 'Lift', 'Place'],
  ['1', 'L-01', 'Tower A'],
  ['2', 'L-02', 'Tower A'],
  ['3', 'L-03', 'Tower B'],
  ['4', 'L-04', 'Tower B']])];
// 7. cheques
C.cheques = (n = 'six', d = '1 November 2027') => [D('Tenancy contract.docx', { b: 'TENANCY CONTRACT 5/2027' }, 'Date: 20 December 2026', 'Landlord: Ibrahim Al Hashmi', 'Tenant: Kite Media FZ-LLC', '1. The Landlord rents Shop 7 to the Tenant from 1 January 2027 to 31 December 2027.', `2. The rent is AED 72,000 a year, paid by ${n} cheques.`),
  D('Cheques.docx', { b: 'Cheques for contract 5/2027' }, [['Cheque no.', 'Date', 'Amount, AED'],
  ['300411', '1 January 2027', '12,000'],
  ['300412', '1 March 2027', '12,000'],
  ['300413', '1 May 2027', '12,000'],
  ['300414', '1 July 2027', '12,000'],
  ['300415', '1 September 2027', '12,000'],
  ['300416', d, '12,000'],
  ['Total', '', '72,000']])];
// 8. the day in the title of a programme
C.day = (d = '14 October 2027') => [D('Hall contract.docx', { b: 'CONTRACT FOR A CONFERENCE HALL H-19' }, 'Date: 1 September 2027', 'Client: Gulf Dental Society', 'Hotel: Lagoon Hotel LLC', '1. The Hotel gives the hall for the conference on 14 October 2027.', '2. The price is AED 9,500.'),
  D('Programme.docx', { b: `Dental conference, ${d}` }, [['Time', 'Subject'],
  ['09:00', 'Registration'],
  ['09:30', 'Opening'],
  ['10:00', 'Lectures']])];
// 9. number of things in words
C.words = (n = 'three') => [D('Van hire.docx', { b: 'HIRE CONTRACT VH-40' }, 'Date: 2 June 2027', 'Customer: Oasis Foods LLC', 'Company: Swift Vans LLC', '1. The Company hires out 3 vans to the Customer from 1 July 2027 to 30 September 2027.', '2. The price is AED 2,900 per van per month.'),
  D('Minutes.docx', { b: 'Minutes of the management meeting' }, '26 May 2027', `The management agrees to hire ${n} vans from Swift Vans for the summer.`)];
// 10. a quarter fee with calls and parts
C.quarter = (f = '3,000.00', t = '3,540.00') => [D('Service agreement.docx', { b: 'SERVICE AGREEMENT SV-2' }, 'Date: 8 January 2027', 'Client: City Library', 'Provider: Cool Air Services LLC', '1. The Provider services the air conditioning.', '2. The Client pays AED 3,000 per quarter. An extra visit costs AED 270.'),
  D('Invoice 12.docx', 'Cool Air Services LLC', { b: 'INVOICE 12' }, 'Date: 1 April 2027', 'Agreement SV-2', [['Description', 'Qty', 'Unit price', 'Amount'],
  ['Service, first quarter 2027', '1', f, f],
  ['Extra visit', '2', '270.00', '540.00'],
  ['Total', '', '', t]])];
const cases = [
  ['express clean', C.express(), 0, 'pay'],
  ['express bad', C.express('90.00', '360.00', '1,085.00'), 1, 'pay'],
  ['express too low percent', C.express('72.00', '288.00', '1,013.00'), 1, 'pay'],
  ['arUrgent clean', C.arUrgent(), 0, 'pay'],
  ['arUrgent bad', C.arUrgent('70', '1,400'), 1, 'pay'],
  ['list clean', C.list(), 0, 'pay'],
  ['list full price', C.list('30.00', '600.00', '600.00'), 1, 'pay'],
  ['list other price', C.list('28.50', '570.00', '570.00'), 1, 'pay'],
  ['seats clean', C.seats()],
  ['seats bad', C.seats('AED 42,300'), 1],
  ['arBuses clean', C.arBuses()],
  ['arBuses bad', C.arBuses('190,000'), 1],
  ['withVat clean', C.withVat()],
  ['withVat bad', C.withVat('19,800'), 1],
  ['rateMail clean', C.rateMail()],
  ['rateMail bad', C.rateMail('AED 70'), 1],
  ['lease clean', C.lease()],
  ['lease bad', C.lease('three years'), 1],
  ['arSub clean', C.arSub()],
  ['arSub bad', C.arSub('24 شهراً'), 1],
  ['pupils clean', C.pupils()],
  ['pupils bad number', C.pupils('62'), 1],
  ['pupils bad total', C.pupils('52', '54'), 1],
  ['lifts clean', C.lifts()],
  ['lifts bad', C.lifts('5 lifts'), 1],
  ['cheques clean', C.cheques()],
  ['cheques bad number', C.cheques('four'), 1],
  ['cheques bad day', C.cheques('six', '1 November 2028'), 1],
  ['day clean', C.day()],
  ['day bad', C.day('15 October 2027'), 1],
  ['words clean', C.words()],
  ['words bad', C.words('five'), 1],
  ['quarter clean', C.quarter(), 0, 'pay'],
  ['quarter bad', C.quarter('3,300.00', '3,840.00'), 1, 'pay'],
];
batch(cases);
}

{
const C = {};
// 1. work within a number of days or weeks, until a day
C.within = (d = '30 September 2027') => [D('Contract.docx', { b: 'PAINTING CONTRACT PC-12' }, 'Date: 20 August 2027', 'Client: Orchid Clinic LLC', 'Contractor: Bright Walls LLC', '1. The price is AED 26,000.', `2. The Contractor starts on 1 September 2027 and finishes the work in 30 days, by ${d}.`)];
C.arWithin = (d = '13 أكتوبر 2027') => [D('عقد.docx', { b: 'عقد أعمال دهان رقم د-7' }, 'التاريخ: 20 أغسطس 2027', 'العميل: عيادة السدرة', 'المقاول: شركة الألوان', '1. قيمة العقد 26,000 درهم.', `2. يبدأ العمل في 1 سبتمبر 2027 وينجز خلال 6 أسابيع، أي في موعد أقصاه ${d}.`)];
// 2. a limit in minutes
C.maxTerm = (w = '30 days') => [D('Contract.docx', { b: 'SUPPLY CONTRACT S-90' }, 'Date: 3 May 2027', 'Buyer: Harbour School', 'Supplier: Lab World LLC', '1. The Supplier delivers 20 microscopes for AED 18,000.', '2. The Buyer pays 30% in advance and the rest after the delivery.', `3. The notice period is ${w}.`),
  D('Minutes.docx', { b: 'Minutes of the finance meeting' }, '25 April 2027', 'The offer of Lab World LLC is accepted.', 'The advance payment must not exceed 30%, and the notice period must be at least 30 days.')];
C.arMax = (p = '20%') => [D('عقد.docx', { b: 'عقد توريد رقم ت-31' }, 'التاريخ: 3 مايو 2027', 'المشتري: مدرسة المنار', 'المورد: شركة المختبر', '1. قيمة العقد 18,000 درهم.', `2. يدفع المشتري ${p} دفعة مقدمة عند التوقيع والباقي بعد التسليم.`),
  D('قرار.docx', { b: 'قرار مدير المدرسة' }, 'التاريخ: 25 أبريل 2027', 'تقرر التعاقد مع شركة المختبر، على ألا تتجاوز الدفعة المقدمة 25% من قيمة العقد.')];
// 3. the firm of the contract and its price in minutes
C.award = (p = 'AED 73,500') => [D('Contract.docx', { b: 'CONTRACT FOR FENCE WORKS F-4' }, 'Date: 14 June 2027', 'Client: Date Palm Farm LLC', 'Contractor: Iron Gate Works LLC', '1. The Contractor builds 300 m of fence.', '2. The price is AED 73,500 without VAT.'),
  D('Minutes.docx', { b: 'Minutes of the tender committee' }, '7 June 2027', `The committee awards the fence works to Iron Gate Works LLC for ${p} without VAT.`)];
C.arAward = (p = '73,500') => [D('عقد.docx', { b: 'عقد أعمال سياج رقم س-4' }, 'التاريخ: 14 يونيو 2027', 'صاحب العمل: مزرعة النخيل', 'المقاول: شركة البوابة الحديدية', '1. ينفذ المقاول سياجاً بطول 300 متر.', '2. قيمة العقد 73,500 درهم دون ضريبة.'),
  D('محضر.docx', { b: 'محضر لجنة المناقصات' }, 'التاريخ: 7 يونيو 2027', `قررت اللجنة ترسية الأعمال على شركة البوابة الحديدية بمبلغ ${p} درهم دون ضريبة.`)];
// 4. work contract for a person
C.staff = (pr = 'three months', lv = '24 working days') => [D('Contract of employment.docx', { b: 'CONTRACT OF EMPLOYMENT' }, 'Date: 2 May 2027', 'Employer: Lighthouse Nursery LLC', 'Employee: Ms. Greta Olsen', '1. The Employee works as a nursery teacher from 1 June 2027. The first three months are a trial period.'.replace('The first three months are a trial period', `The probation period lasts ${pr}`), '2. The salary is AED 9,200 a month.', `3. The Employee gets ${lv} of annual leave.`, '4. The notice period is one month.'),
  T('Offer.txt', 'From: office@lighthouse.example\nTo: greta.olsen@mail.example\nDate: 20 April 2027\nSubject: Your new job\n\nDear Greta,\n\nwe offer you the job of nursery teacher from 1 June 2027. The salary is AED 9,200 a month. The probation period is 3 months. Your annual leave is 24 working days. The notice period is one month.\n\nBest regards,\nLucy Hart')];
C.arStaff = (pr = 'ثلاثة أشهر') => [D('عقد عمل.docx', { b: 'عقد عمل' }, 'التاريخ: 2 مايو 2027', 'صاحب العمل: حضانة المنارة', 'الموظف: السيد وائل درويش', '1. يعمل الموظف محاسباً اعتباراً من 1 يونيو 2027.', `2. مدة فترة التجربة ${pr}.`, '3. الراتب 8,000 درهم شهرياً.', '4. للموظف إجازة سنوية مدتها 30 يوماً.'),
  D('خطاب العرض.docx', { b: 'خطاب عرض وظيفي' }, 'التاريخ: 20 أبريل 2027', 'السيد وائل درويش المحترم', 'يسرنا أن نعرض عليكم وظيفة محاسب اعتباراً من 1 يونيو 2027 براتب 8,000 درهم شهرياً. فترة التجربة ثلاثة أشهر، والإجازة السنوية 30 يوماً.')];
// 5. right to sign
C.power = (m = 'AED 100,000', to = '31 December 2027') => [D('Contract.docx', { b: 'MARKETING AGREEMENT MA-3' }, 'Date: 10 March 2027', 'Client: Seven Dunes Hotel LLC', 'Agency: Loud Media FZ-LLC', '1. The Agency runs a campaign from 1 April 2027 to 30 June 2027.', '2. The price is AED 84,000 without VAT.'),
  D('POA.docx', { b: 'POWER OF ATTORNEY' }, 'Seven Dunes Hotel LLC authorises Ms. Dina Farouk to sign agreements with suppliers. The value of one agreement must not exceed ' + m + '.', `This power of attorney is valid until ${to}.`)];
C.arPower = (m = '100,000') => [D('عقد.docx', { b: 'اتفاقية تسويق رقم ت-3' }, 'التاريخ: 10 مارس 2027', 'العميل: فندق الكثبان', 'الوكالة: شركة الصدى', '1. قيمة الاتفاقية 84,000 درهم دون ضريبة.'),
  D('تفويض.docx', { b: 'تفويض بالتوقيع' }, 'يفوض فندق الكثبان السيدة دينا فاروق بتوقيع العقود التي لا تتجاوز قيمتها ' + m + ' درهم.', 'يسري هذا التفويض من 1 يناير 2027 إلى 31 ديسمبر 2027.')];
// 6. days of stages in a sentence and in a plan
C.stages = (d = '20 July 2027') => [D('Contract.docx', { b: 'WEBSITE CONTRACT W-15' }, 'Date: 1 June 2027', 'Client: Pearl Dental LLC', 'Developer: Pixel Yard LLC', '1. The price is AED 32,000.', '2. The Developer shows the design on 1 July 2027, the test version on 20 July 2027 and the final version on 10 August 2027.'),
  D('Project plan.docx', { b: 'Project plan, website' }, [['Stage', 'Ready'],
  ['Design', '1 July 2027'],
  ['Test version', d],
  ['Final version', '10 August 2027']])];
C.arStages = (d = '10 يوليو 2027') => [D('عقد.docx', { b: 'عقد تصميم رقم ص-5' }, 'التاريخ: 1 يونيو 2027', 'العميل: عيادة اللؤلؤة', 'المصمم: مكتب الخط', '1. قيمة العقد 15,000 درهم.', '2. يسلم المصمم الفكرة الأولى في 20 يونيو 2027، والرسومات في 10 يوليو 2027، والملفات النهائية في 25 يوليو 2027.'),
  D('جدول العمل.docx', { b: 'جدول العمل' }, [['المرحلة', 'الموعد'],
  ['الفكرة الأولى', '20 يونيو 2027'],
  ['الرسومات', d],
  ['الملفات النهائية', '25 يوليو 2027']])];
// 7. the number of the agreement without a word
C.ref = (r = 'HX-2027-416') => [D('Agreement.docx', { b: 'HIRE AGREEMENT' }, 'Agreement No. HX-2027-416', 'Date: 5 April 2027', 'Client: Oasis Events LLC', 'Company: Tent House LLC', 'The price is AED 7,500 without VAT.'),
  D('Bill.docx', 'Tent House LLC', { b: 'INVOICE 902' }, 'Date: 30 April 2027', `Our reference: ${r}`, [['Description', 'Amount'],
  ['Hire of tents', '7,500.00'],
  ['VAT 5%', '375.00'],
  ['Total', '7,875.00']])];
// 8. a parcel of rooms and nights
C.rooms = (q = '40', a = '14,000.00') => [D('Hotel contract.docx', { b: 'ROOM AGREEMENT RA-6' }, 'Date: 4 January 2027', 'Hotel: Coral Inn LLC', 'Client: Marathon Club', '1. The Hotel keeps 20 double rooms from 5 February 2027 to 7 February 2027.', '2. The price is AED 350 per room per night. A room that is cancelled after 20 January is charged for one night.'),
  D('Invoice.docx', 'Coral Inn LLC', { b: 'INVOICE 77' }, 'Date: 7 February 2027', 'Agreement RA-6', [['Description', 'Quantity', 'Rate', 'Amount'],
  ['Double room, 20 rooms x 2 nights', q, '350.00', a],
  ['Total', '', '', a]])];
// 9. weights
C.weight = (w = '3,150') => [D('Order.docx', 'Fresh Valley Trading LLC', { b: 'SHIPPING ORDER 88' }, 'Date: 9 May 2027', 'Carrier: Blue Wave Cargo LLC', 'Goods: 150 cartons of dates, 3,150 kg gross.', 'Price: AED 4,400.'),
  D('AWB.docx', { b: 'AIR WAYBILL 607-1188' }, 'Shipper: Fresh Valley Trading LLC', [['Packages', 'Goods', 'Gross weight kg'],
  ['150 cartons', 'Dates', w]])];
// 10. a penalty that stands before the sum
C.fine = (p = 'AED 250') => [D('Contract.docx', { b: 'SECURITY CONTRACT SC-2' }, 'Date: 11 January 2027', 'Client: Metro Mall LLC', 'Company: Safe Hands LLC', '1. The price is AED 90,000 for the year.', `2. For every day without a guard the Client takes a penalty of ${p}.`),
  D('Offer.docx', 'Safe Hands LLC', { b: 'OFFER 12' }, 'Date: 20 December 2026', 'We offer guards for Metro Mall for AED 90,000 for the year. Penalty: AED 250 per day without a guard.')];
const cases = [
  ['within clean', C.within()],
  ['within bad', C.within('30 October 2027'), 1],
  ['arWithin clean', C.arWithin()],
  ['arWithin bad', C.arWithin('30 أكتوبر 2027'), 1],
  ['maxTerm clean', C.maxTerm()],
  ['maxTerm bad', C.maxTerm('14 days'), 1],
  ['arMax clean', C.arMax()],
  ['arMax bad', C.arMax('30%'), 1],
  ['award clean', C.award()],
  ['award bad', C.award('AED 75,300'), 1],
  ['arAward clean', C.arAward()],
  ['arAward bad', C.arAward('75,300'), 1],
  ['staff clean', C.staff()],
  ['staff bad trial', C.staff('six months'), 1],
  ['staff bad leave', C.staff('three months', '20 working days'), 1],
  ['arStaff clean', C.arStaff()],
  ['arStaff bad', C.arStaff('ستة أشهر'), 1],
  ['power clean', C.power()],
  ['power low', C.power('AED 50,000'), 1],
  ['power old', C.power('AED 100,000', '31 January 2027'), 1],
  ['arPower clean', C.arPower()],
  ['arPower low', C.arPower('80,000'), 1],
  ['stages clean', C.stages()],
  ['stages bad', C.stages('27 July 2027'), 1],
  ['arStages clean', C.arStages()],
  ['arStages bad', C.arStages('20 يوليو 2027'), 1],
  ['ref clean', C.ref(), 0, 'pay'],
  ['ref bad', C.ref('HX-2027-461'), 1, 'pay'],
  ['rooms clean', C.rooms(), 0, 'pay'],
  ['rooms bad', C.rooms('60', '21,000.00'), 1, 'pay'],
  ['weight clean', C.weight()],
  ['weight bad', C.weight('3,510'), 1],
  ['fine clean', C.fine()],
  ['fine bad', C.fine('AED 520'), 1],
];
batch(cases);
}
