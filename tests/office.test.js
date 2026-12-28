// Whole folders of an office, longer than the other tests: the correct folder must be "ready", and one changed value must stop it.
// Every company, person and number is invented.

import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D as D0, T as T0 } from './desk.js';

let change = null; // { file, from, to }: one value of one file is replaced
let done = 0;
const swap = (x, name) => {
  if (typeof x === 'string') { if (!change || done || (change.file && change.file !== name) || !x.includes(change.from)) return x; done++; return x.replace(change.from, change.to); }
  if (Array.isArray(x)) return x.map((y) => swap(y, name));
  return x && typeof x === 'object' ? { ...x, b: swap(x.b, name) } : x;
};
const D = (name, ...blocks) => D0(name, ...blocks.map((b) => swap(b, name)));
const T = (name, text) => T0(name, swap(text, name));

const F = {};
F.catering = () => [
  D('Catering agreement.docx', { b: 'CATERING AGREEMENT' }, 'Ref. CA/2027/018', 'This agreement is made on 11 January 2027 between Bright Path School (the "Customer") and Olive Table Catering LLC (the "Caterer").', { b: '1. Services' }, 'The Caterer serves lunch to 140 pupils on every school day from 1 February 2027 to 24 June 2027.', { b: '2. Price' }, 'The price of one lunch is AED 18.50. Prices are exclusive of VAT at 5%.', { b: '3. Invoices' }, 'The Caterer sends one invoice at the end of each month. The Customer pays within 14 days after it receives the invoice.', { b: '4. Hygiene' }, 'No food may be kept for more than four hours. Neither party may use a subcontractor unless the other party agrees in writing.', { b: '5. Termination' }, 'Either party may end this agreement with 30 days written notice. The Customer may end it at once if meals come more than one hour late on three days in one month.', 'Signed for the Customer: ____________________   Signed for the Caterer: ____________________'),
  D('Invoice February.docx', { b: 'TAX INVOICE' }, 'Invoice no. 0207', 'Invoice date: 28 February 2027', 'Agreement ref. CA/2027/018', 'From: Olive Table Catering LLC', 'To: Bright Path School', [['Description', 'Days', 'Meals per day', 'Meals', 'Price per meal', 'Amount AED'], ['Lunches, 1 to 26 February', '20', '140', '2,800', '18.50', '51,800.00'], ['Subtotal', '', '', '', '', '51,800.00'], ['VAT 5%', '', '', '', '', '2,590.00'], ['Total due', '', '', '', '', '54,390.00']], 'Please pay by 14 March 2027.'),
];
F.lease = () => [
  D('Lease.docx', { b: 'LEASE CONTRACT / عقد إيجار' }, [['Contract No. LS-77 dated 3 January 2027', 'العقد رقم LS-77 بتاريخ 3 يناير 2027'], ['1. The Landlord lets office 1204 to the Tenant for two years from 1 February 2027.', '1. يؤجر المؤجر المكتب رقم 1204 للمستأجر لمدة سنتين اعتباراً من 1 فبراير 2027.'], ['2. The annual rent is AED 96,000. The Tenant pays it in four equal cheques of AED 24,000 each.', '2. الإيجار السنوي 96,000 درهم، ويسدده المستأجر بأربعة شيكات متساوية قيمة كل منها 24,000 درهم.'], ['3. The Tenant pays a refundable deposit of AED 5,000.', '3. يدفع المستأجر تأميناً قابلاً للاسترداد بقيمة 5,000 درهم.'], ['4. The Tenant must not sublet the office without written consent of the Landlord.', '4. لا يجوز للمستأجر تأجير المكتب من الباطن دون موافقة خطية من المؤجر.'], ['5. Either party may cancel with 90 days notice.', '5. يجوز لأي من الطرفين إنهاء العقد بإشعار مدته 90 يوماً.'], ['Landlord: ______________', 'المؤجر: ______________'], ['Tenant: ______________', 'المستأجر: ______________']]),
  D('Payment plan.docx', { b: 'Payment plan for lease LS-77' }, [['Cheque', 'Date', 'Amount'], ['1', '1 February 2027', '24,000.00'], ['2', '1 May 2027', '24,000.00'], ['3', '1 August 2027', '24,000.00'], ['4', '1 November 2027', '24,000.00'], ['Total for the first year', '', '96,000.00']]),
];
F.fitout = () => [
  D('Contract.docx', { b: 'CONSTRUCTION CONTRACT No. FO-12/27' }, 'Dubai, 17 January 2027', 'Employer: Cedar Clinic LLC. Contractor: Kite Interiors LLC.', '1. The Contractor fits out the clinic on the second floor according to Annex A (Bill of quantities).', '2. The contract sum is AED 184,300.00 without VAT.', '3. The Employer pays 20% (AED 36,860.00) in advance, 70% (AED 129,010.00) as the work goes on and 10% (AED 18,430.00) at the end of the defects period.', '4. The work takes 75 calendar days from the day when the Contractor gets the site.', '5. For each day of delay the Contractor pays 0.1% of the contract sum, but not more than 10%.', '6. The defects period is 12 months.'),
  D('Annex A.docx', { b: 'Annex A to Contract No. FO-12/27' }, { b: 'Bill of quantities' }, [['No.', 'Work', 'Unit', 'Quantity', 'Rate, AED', 'Total, AED'], ['1', 'Demolition', '', '', '', ''], ['1.1', 'Removal of old partitions', 'm2', '120', '35.00', '4,200.00'], ['1.2', 'Removal of floor tiles', 'm2', '260', '22.50', '5,850.00'], ['', 'Total for section 1', '', '', '', '10,050.00'], ['2', 'New works', '', '', '', ''], ['2.1', 'Gypsum partitions', 'm2', '310', '145.00', '44,950.00'], ['2.2', 'Vinyl floor', 'm2', '260', '185.00', '48,100.00'], ['2.3', 'Doors with frames', 'pcs', '14', '1,800.00', '25,200.00'], ['2.4', 'Electrical works', 'lump sum', '1', '56,000.00', '56,000.00'], ['', 'Total for section 2', '', '', '', '174,250.00'], ['', 'TOTAL', '', '', '', '184,300.00']]),
  D('Minutes.docx', { b: 'MINUTES OF SITE HANDOVER' }, 'to Contract No. FO-12/27', 'Date: 25 January 2027', 'The Employer gave the site to the Contractor today. Keys: 3 sets. Water and power work.', 'Employer: ____________   Contractor: ____________'),
];
F.laptops = () => [
  D('Purchase order.docx', { b: 'Purchase Order' }, [['PO number', '4500-1187'], ['PO date', '4 March 2027'], ['Vendor', 'Falcon IT Trading LLC'], ['Your quotation', 'FQ-3391 of 26 February 2027'], ['Deliver to', 'Harbour Bank, Gate 3']], [['Line', 'Material', 'Description', 'Qty', 'UoM', 'Net price', 'Net value'], ['10', 'NB-14', 'Notebook 14 inch', '40', 'EA', '3,150.00', '126,000.00'], ['20', 'DK-02', 'Docking station', '40', 'EA', '420.00', '16,800.00'], ['30', 'BG-01', 'Carry bag', '40', 'EA', '65.00', '2,600.00']], 'Net total AED 145,400.00', 'VAT 5% AED 7,270.00', 'Gross total AED 152,670.00', 'Payment terms: 45 days net.'),
  D('Quotation.docx', { b: 'Quotation FQ-3391' }, 'Falcon IT Trading LLC, 26 February 2027', 'To: Harbour Bank', [['Item', 'Q-ty', 'Unit price AED', 'Total AED'], ['Notebook 14", 16 GB', '40', '3,150.00', '126,000.00'], ['Docking station', '40', '420.00', '16,800.00'], ['Carry bag', '40', '65.00', '2,600.00'], ['Option: extended warranty 3 years', '40', '210.00', '8,400.00'], ['Total without option', '', '', '145,400.00']], 'VAT is added. Delivery: 2 to 3 weeks. Payment 45 days. Offer valid 30 days.'),
  D('Delivery note.docx', { b: 'DELIVERY NOTE DN-90215' }, 'PO 4500-1187', 'Date: 22 March 2027', [['Line', 'Description', 'Ordered', 'Delivered', 'Open'], ['10', 'Notebook 14 inch', '40', '40', '0'], ['20', 'Docking station', '40', '40', '0'], ['30', 'Carry bag', '40', '40', '0']], 'Received by: ____________'),
  D('Invoice.docx', { b: 'TAX INVOICE FI-77820' }, 'Date: 24 March 2027', 'PO 4500-1187, delivery note DN-90215', [['Description', 'Qty', 'Unit price', 'Net', 'VAT', 'Gross'], ['Notebook 14 inch', '40', '3,150.00', '126,000.00', '6,300.00', '132,300.00'], ['Docking station', '40', '420.00', '16,800.00', '840.00', '17,640.00'], ['Carry bag', '40', '65.00', '2,600.00', '130.00', '2,730.00'], ['Total', '', '', '145,400.00', '7,270.00', '152,670.00']], 'Payment within 45 days.'),
];
F.training = () => [
  D('Order.docx', { b: 'ORDER No. 41' }, 'on the training of employees', '9 February 2027', '1. Send 6 employees to the course "Fire safety" from 1 March 2027 to 3 March 2027 (list attached).', '2. The accountant pays the course fee of AED 750 for each person, AED 4,500 in total.', '3. The HR manager checks the attendance.', 'Director: ____________ M. Aziz'),
  D('List.docx', { b: 'List of employees for the course "Fire safety"' }, 'Attachment to Order No. 41 of 9 February 2027', [['No.', 'Name', 'Position', 'ID'], ['1', 'Omar Haddad', 'Electrician', '4471'], ['2', 'Lina Farah', 'Receptionist', '4482'], ['3', 'Karim Aslan', 'Driver', '4495'], ['4', 'Maya Toubia', 'Nurse', '4501'], ['5', 'Ziad Hamdan', 'Guard', '4517'], ['6', 'Sara Mansour', 'Cook', '4533']]),
  D('Attendance.docx', { b: 'ATTENDANCE SHEET' }, 'Course "Fire safety", 1 to 3 March 2027, Order No. 41', [['Name', '1 March', '2 March', '3 March'], ['Omar Haddad', '+', '+', '+'], ['Lina Farah', '+', '+', '+'], ['Karim Aslan', '+', '+', '+'], ['Maya Toubia', '+', '+', '+'], ['Ziad Hamdan', '+', '+', '+'], ['Sara Mansour', '+', '+', '+']]),
];
F.arMaintenance = () => [
  D('العقد.docx', { b: 'عقد صيانة مصاعد' }, 'رقم العقد: ص-2027/55', 'أبرم هذا العقد في 12 يناير 2027 بين شركة برج السحاب العقارية (الطرف الأول) وشركة الرافعة للمصاعد (الطرف الثاني).', 'البند الأول: يلتزم الطرف الثاني بصيانة 4 مصاعد في مبنى الطرف الأول مرة كل شهر.', 'البند الثاني: قيمة العقد السنوية 48,000 درهم (ثمانية وأربعون ألف درهم) غير شاملة ضريبة القيمة المضافة، تدفع على أربع دفعات متساوية قيمة كل دفعة 12,000 درهم.', 'البند الثالث: مدة العقد سنة واحدة تبدأ من 1 فبراير 2027.', 'البند الرابع: يحضر الفني خلال ساعتين من البلاغ عند توقف المصعد.', 'البند الخامس: لا يحق لأي من الطرفين التنازل عن العقد دون موافقة خطية من الطرف الآخر.', 'الطرف الأول: ______________      الطرف الثاني: ______________'),
  D('فاتورة.docx', { b: 'فاتورة ضريبية رقم 3021' }, 'التاريخ: 2 مايو 2027', 'عقد رقم ص-2027/55', 'من: شركة الرافعة للمصاعد', 'إلى: شركة برج السحاب العقارية', [['الوصف', 'المبلغ'], ['الدفعة الثانية من قيمة عقد الصيانة', '12,000.00'], ['ضريبة القيمة المضافة 5%', '600.00'], ['الإجمالي المستحق', '12,600.00']]),
  D('محضر.docx', { b: 'محضر زيارة صيانة' }, 'بموجب العقد رقم ص-2027/55', 'التاريخ: 20 أبريل 2027', 'تم فحص 4 مصاعد وهي تعمل بشكل سليم.', 'فني الشركة: ______________   ممثل المبنى: ______________'),
];
F.tender = () => [
  D('Evaluation.docx', { b: 'TENDER EVALUATION REPORT' }, 'Tender T-08/27, supply of school desks', 'Date: 19 February 2027', 'Four bidders sent offers by 12 February 2027. One offer came late and was not opened.', [['Bidder', 'Offer no.', 'Price, AED', 'Delivery, weeks', 'Points', 'Rank'], ['Oakline Furniture LLC', 'OF-218', '66,000.00', '4', '91', '1'], ['Desk World LLC', 'DW/31', '68,400.00', '3', '88', '2'], ['Star School Supply LLC', '2027-104', '71,250.00', '6', '74', '3']], 'The committee recommends the offer OF-218 of Oakline Furniture LLC.'),
  D('Contract.docx', { b: 'SUPPLY CONTRACT T-08/27' }, 'Date: 1 March 2027', 'Buyer: Bright Path School. Supplier: Oakline Furniture LLC.', '1. The Supplier delivers 120 school desks at AED 550 each, in total AED 66,000 (sixty-six thousand dirhams), VAT not included, as in its offer OF-218.', '2. Delivery: within 4 weeks after signature.', '3. The Buyer pays within 30 days after delivery.', '4. Warranty: 36 months.'),
  D('Offer.docx', { b: 'OFFER OF-218' }, 'Oakline Furniture LLC', '10 February 2027', 'School desk, 120 pieces x AED 550.00 = AED 66,000.00 net of VAT.', 'Delivery time: 4 weeks. Payment: 30 days after delivery. Warranty: 36 months. The offer is valid until 31 March 2027.'),
];
F.consult = () => [
  D('Agreement.docx', { b: 'CONSULTANCY AGREEMENT' }, 'No. 2027-C-9, 5 February 2027', 'Client: Harbour Bank PJSC', 'Consultant: Rima Khoury', '1. The Consultant writes a report on staff training. The work starts on 8 February 2027 and ends on 30 April 2027.', '2. The fee is AED 1,200 per day, for not more than 25 days. The maximum fee is AED 30,000.', '3. Travel costs are paid against receipts up to AED 2,000.', '4. Nothing in this agreement makes the Consultant an employee of the Client.', '5. The Consultant shall keep all information confidential for 3 years after the end of the agreement.'),
  D('Timesheet.docx', { b: 'TIMESHEET, February and March 2027' }, 'Agreement No. 2027-C-9', [['Month', 'Days', 'Rate', 'Fee'], ['February', '8', '1,200.00', '9,600.00'], ['March', '10', '1,200.00', '12,000.00'], ['Total', '18', '', '21,600.00']]),
  D('Invoice.docx', { b: 'INVOICE 3' }, 'Rima Khoury', 'Date: 2 April 2027', 'Agreement No. 2027-C-9', [['Description', 'Amount, AED'], ['Fee for 18 days', '21,600.00'], ['Travel costs (receipts attached)', '640.00'], ['Total', '22,240.00']]),
];
F.amended = () => [
  D('Contract.docx', { b: 'CLEANING SERVICES CONTRACT No. CS-303' }, '4 January 2027', 'Client: Cedar Clinic LLC. Contractor: Bright Floors LLC.', '1. Monthly fee: AED 7,500 without VAT.', '2. Term: from 1 February 2027 to 31 January 2028.', '3. Payment within 20 days after the invoice.'),
  D('Amendment 1.docx', { b: 'Amendment No. 1' }, 'to Cleaning Services Contract No. CS-303', '28 April 2027', '1. From 1 May 2027 the monthly fee is AED 8,100 instead of AED 7,500, because the Contractor also cleans the second floor.', '2. All other terms stay the same.', 'Client: ________   Contractor: ________'),
  D('Invoice May.docx', { b: 'TAX INVOICE 558' }, '31 May 2027', 'Contract No. CS-303', [['Service', 'Amount'], ['Cleaning, May 2027', '8,100.00'], ['VAT 5%', '405.00'], ['Total', '8,505.00']], 'Pay within 20 days.'),
];
F.payroll = () => [
  D('Order.docx', { b: 'ORDER No. 88-K' }, '15 June 2027', 'On bonuses for the second quarter', '1. Pay bonuses to 5 employees of the sales team (table below).', '2. The total amount is AED 11,400.', [['Employee', 'Bonus, AED'], ['Omar Haddad', '2,500.00'], ['Lina Farah', '2,500.00'], ['Karim Aslan', '2,200.00'], ['Maya Toubia', '2,200.00'], ['Ziad Hamdan', '2,000.00'], ['Total', '11,400.00']]),
  T('payments.csv', 'No,Employee,IBAN end,Amount\n1,Omar Haddad,4471,2500.00\n2,Lina Farah,1182,2500.00\n3,Karim Aslan,3395,2200.00\n4,Maya Toubia,5501,2200.00\n5,Ziad Hamdan,9017,2000.00\nTotal,,,11400.00\n'),
];
F.request = () => [
  D('Policy.docx', { b: 'PROCUREMENT POLICY' }, '1. Scope. This policy applies to all purchases of the school.', '2. Approval', [['Value of the purchase (without VAT)', 'Approved by', 'Quotations'], ['up to AED 3,000', 'Head of department', '1'], ['AED 3,001 to AED 25,000', 'Vice principal', '2'], ['above AED 25,000', 'Principal', '3']], '3. Splitting one purchase into parts is not allowed.', '4. Payment terms must not be shorter than 30 days.'),
  D('Request.docx', { b: 'Purchase request PR-19' }, 'Date: 6 April 2027', 'Department: Science', 'What: 8 microscopes for the laboratory.', 'Quotations: Lab Line LLC, AED 14,800.00; Optic House LLC, AED 15,920.00.', 'Chosen: Lab Line LLC, AED 14,800.00 without VAT, payment 30 days.', 'Requested by: Hana Aziz, teacher', 'Approved by: Yusuf Karam, Vice principal'),
  D('Quotation.docx', { b: 'QUOTATION 771' }, 'Lab Line LLC', '1 April 2027', 'Microscope LM-40: 8 pcs x 1,850.00 = 14,800.00 AED', 'VAT 5%: 740.00', 'Total with VAT: 15,540.00', 'Payment: 30 days from delivery'),
];
F.credit = () => [
  D('Invoice.docx', { b: 'TAX INVOICE No. A-551' }, 'Date: 3 May 2027', 'Seller: Paper Lane LLC', 'Buyer: Harbour Bank PJSC', [['Goods', 'Boxes', 'Price', 'Amount'], ['Copy paper A4', '60', '78.00', '4,680.00'], ['Copy paper A3', '10', '150.00', '1,500.00'], ['Total net', '', '', '6,180.00'], ['VAT 5%', '', '', '309.00'], ['Total', '', '', '6,489.00']]),
  D('Order.docx', { b: 'PURCHASE ORDER 7-118' }, 'Date: 27 April 2027', 'Supplier: Paper Lane LLC', '60 boxes of copy paper A4 at AED 78.00 and 10 boxes of copy paper A3 at AED 150.00.', 'Order value AED 6,180.00 plus VAT.'),
  D('Note.docx', { b: 'GOODS RECEIVED NOTE' }, 'Order 7-118', '2 May 2027', [['Goods', 'Boxes received', 'Condition'], ['Copy paper A4', '60', 'good'], ['Copy paper A3', '10', 'good']]),
];
F.arPurchase = () => [
  D('أمر الشراء.docx', { b: 'أمر شراء' }, [['رقم الأمر', '2027/214'], ['التاريخ', '7 مارس 2027'], ['المورد', 'مؤسسة النخيل للأثاث'], ['الموعد النهائي للتسليم', '28 مارس 2027']], [['م', 'البيان', 'الوحدة', 'العدد', 'سعر الوحدة', 'الإجمالي'], ['1', 'مكتب خشبي', 'قطعة', '15', '620.00', '9,300.00'], ['2', 'كرسي دوار', 'قطعة', '15', '280.00', '4,200.00'], ['', 'الإجمالي بدون الضريبة', '', '', '', '13,500.00'], ['', 'الضريبة 5%', '', '', '', '675.00'], ['', 'الإجمالي شامل الضريبة', '', '', '', '14,175.00']], 'فقط أربعة عشر ألفاً ومائة وخمسة وسبعون درهماً لا غير.', 'يتم الدفع خلال 30 يوماً من تاريخ التسليم.'),
  D('سند التسليم.docx', { b: 'سند تسليم رقم 8841' }, 'أمر الشراء رقم 2027/214', 'التاريخ: 25 مارس 2027', [['البيان', 'الكمية المسلمة'], ['مكتب خشبي', '15'], ['كرسي دوار', '15']], 'المستلم: ______________'),
  D('الفاتورة.docx', { b: 'فاتورة ضريبية رقم 6120' }, 'التاريخ: 26 مارس 2027', 'أمر الشراء رقم 2027/214، سند التسليم رقم 8841', [['البيان', 'العدد', 'السعر', 'المبلغ'], ['مكتب خشبي', '15', '620.00', '9,300.00'], ['كرسي دوار', '15', '280.00', '4,200.00'], ['المجموع', '', '', '13,500.00'], ['الضريبة 5%', '', '', '675.00'], ['المبلغ الإجمالي', '', '', '14,175.00']], 'الدفع خلال 30 يوماً.'),
];
F.software = () => [
  D('Licence.docx', { b: 'SOFTWARE LICENCE AGREEMENT' }, 'Agreement No. SL-2027-6', 'Effective date: 1 March 2027', '1. Licence. The Vendor gives the Customer a licence for 50 users.', '2. Fees. The yearly licence fee is USD 12,000 (twelve thousand US dollars). Support costs USD 2,400 per year and is included in the fee.', '3. Support. The Vendor answers urgent calls within 4 hours and other calls within 2 working days.', '4. Term. 36 months from the effective date. None of the parties may end the agreement in the first 12 months.', '5. Liability. The liability of each party is limited to the fees of the last 12 months.'),
  D('Order form.docx', { b: 'ORDER FORM' }, 'under Software Licence Agreement No. SL-2027-6', [['Product', 'Users', 'Price per user per year, USD', 'Yearly fee, USD'], ['Desk Suite', '50', '240.00', '12,000.00']], 'Start: 1 March 2027. Term: 36 months.'),
  D('Invoice.docx', { b: 'INVOICE V-0091' }, '1 March 2027', 'Agreement No. SL-2027-6', 'Yearly licence fee, 1 March 2027 to 29 February 2028: USD 12,000.00', 'Total: USD 12,000.00', 'Due: 31 March 2027'),
];

// [folder, file, right value, wrong value]
const FAULTS = [
  ['catering', 'Invoice February.docx', '18.50', '19.50'],
  ['catering', 'Invoice February.docx', '2,590.00', '2,950.00'],
  ['catering', 'Invoice February.docx', 'CA/2027/018', 'CA/2027/081'],
  ['catering', 'Invoice February.docx', '14 March 2027', '7 March 2027'],
  ['lease', null, 'العقد رقم LS-77 بتاريخ 3 يناير 2027', 'العقد رقم LS-77 بتاريخ 8 يناير 2027'],
  ['lease', null, 'AED 24,000 each', 'AED 42,000 each'],
  ['lease', null, '5. Either party may cancel with 90 days notice.', '5. Either party may cancel with 60 days notice.'],
  ['lease', null, '4. لا يجوز للمستأجر', '4. يجوز للمستأجر'],
  ['lease', 'Payment plan.docx', '96,000.00', '98,000.00'],
  ['lease', null, 'office 1204', 'office 1240'],
  ['fitout', 'Contract.docx', 'AED 184,300.00', 'AED 184,800.00'],
  ['fitout', 'Contract.docx', 'AED 129,010.00', 'AED 120,910.00'],
  ['fitout', 'Annex A.docx', '48,100.00', '48,700.00'],
  ['fitout', 'Annex A.docx', '10,050.00', '10,500.00'],
  ['fitout', 'Minutes.docx', 'FO-12/27', 'FO-21/27'],
  ['laptops', 'Invoice.docx', 'PO 4500-1187', 'PO 4500-1178'],
  ['laptops', 'Invoice.docx', 'DN-90215', 'DN-90251'],
  ['laptops', 'Quotation.docx', '3,150.00', '3,105.00'],
  ['laptops', 'Invoice.docx', 'Payment within 45 days.', 'Payment within 30 days.'],
  ['laptops', 'Purchase order.docx', '152,670.00', '152,760.00'],
  ['training', 'Order.docx', '6 employees', '7 employees'],
  ['training', 'Order.docx', 'AED 4,500', 'AED 5,400'],
  ['training', 'Attendance.docx', 'Karim Aslan', 'Karem Aslan'],
  ['training', 'List.docx', 'of 9 February 2027', 'of 19 February 2027'],
  ['training', 'Attendance.docx', 'Order No. 41', 'Order No. 14'],
  ['arMaintenance', 'العقد.docx', 'ثمانية وأربعون ألف درهم', 'ثمانية وثلاثون ألف درهم'],
  ['arMaintenance', 'فاتورة.docx', 'ص-2027/55', 'ص-2027/65'],
  ['arMaintenance', 'فاتورة.docx', '600.00', '660.00'],
  ['arMaintenance', 'العقد.docx', 'قيمة كل دفعة 12,000', 'قيمة كل دفعة 21,000'],
  ['tender', 'Contract.docx', 'AED 550 each', 'AED 560 each'],
  ['tender', 'Contract.docx', 'sixty-six thousand', 'sixty-eight thousand'],
  ['tender', 'Contract.docx', 'offer OF-218', 'offer OF-281'],
  ['tender', 'Contract.docx', 'Warranty: 36 months', 'Warranty: 24 months'],
  ['tender', 'Contract.docx', 'Delivery: within 4 weeks', 'Delivery: within 6 weeks'],
  ['tender', 'Evaluation.docx', '66,000.00', '60,600.00'],
  ['consult', 'Timesheet.docx', '21,600.00', '26,100.00'],
  ['consult', 'Invoice.docx', '22,240.00', '22,420.00'],
  ['consult', 'Timesheet.docx', '10', '12'],
  ['consult', 'Invoice.docx', '2027-C-9', '2027-C-6'],
  ['amended', 'Invoice May.docx', '8,100.00', '7,500.00'],
  ['amended', 'Amendment 1.docx', 'CS-303', 'CS-330'],
  ['amended', 'Amendment 1.docx', 'instead of AED 7,500', 'instead of AED 7,900'],
  ['amended', 'Invoice May.docx', 'within 20 days', 'within 10 days'],
  ['payroll', 'Order.docx', 'to 5 employees', 'to 6 employees'],
  ['payroll', 'payments.csv', 'Maya Toubia,5501,2200', 'Maya Toubia,5501,2500'],
  ['payroll', 'payments.csv', 'Karim Aslan', 'Karim Arslan'],
  ['payroll', 'Order.docx', 'AED 11,400', 'AED 14,100'],
  ['request', 'Request.docx', 'Vice principal', 'Head of department'],
  ['request', 'Request.docx', 'payment 30 days', 'payment 15 days'],
  ['request', 'Quotation.docx', '15,540.00', '15,450.00'],
  ['request', 'Request.docx', 'Optic House LLC, AED 15,920.00.', 'none.'],
  ['credit', 'Invoice.docx', '78.00', '87.00'],
  ['credit', 'Order.docx', 'AED 6,180.00', 'AED 6,810.00'],
  ['arPurchase', 'سند التسليم.docx', '15', '13'],
  ['arPurchase', 'الفاتورة.docx', '620.00', '630.00'],
  ['arPurchase', 'أمر الشراء.docx', 'وخمسة وسبعون', 'وخمسة وتسعون'],
  ['arPurchase', 'الفاتورة.docx', '8841', '8814'],
  ['software', 'Order form.docx', '12,000.00', '12,500.00'],
  ['software', 'Licence.docx', 'twelve thousand', 'twenty thousand'],
  ['software', 'Order form.docx', 'Term: 36 months', 'Term: 24 months'],
  ['software', 'Invoice.docx', 'SL-2027-6', 'SL-2027-9'],
];

test('correct folders of an office are ready', async (t) => {
  for (const [name, files] of Object.entries(F)) await t.test(name, async () => {
    const r = await go(files(), 'sign');
    assert.deepEqual(r.open.map((f) => f.title), []);
    assert.equal(r.verdict, 'ready');
  });
});

test('one wrong value stops the signature', async (t) => {
  for (const [name, file, from, to] of FAULTS) await t.test(`${name}: ${to}`, async () => {
    change = { file, from, to };
    done = 0;
    const files = F[name]();
    const r = await go(files, 'sign');
    change = null;
    assert.equal(done, 1, 'the value was replaced');
    assert.equal(r.verdict, 'not ready');
  });
});
