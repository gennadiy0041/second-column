// Whole folders of an office, longer than the other tests: the correct folder must be "ready", and one changed value must stop it.
// Every company, person and number is invented.

import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D as D0, T as T0 } from './desk.js';
import { xlsx, esc } from './helpers.js';

let change = null; // { file, from, to }: one value of one file is replaced
let done = 0;
const swap = (x, name) => {
  if (typeof x === 'string') { if (!change || done || (change.file && change.file !== name) || !x.includes(change.from)) return x; done++; return x.replace(change.from, change.to); }
  if (typeof x === 'number') { if (!change || done || (change.file && change.file !== name) || String(x) !== change.from) return x; done++; return Number(change.to); }
  if (Array.isArray(x)) return x.map((y) => swap(y, name));
  return x && typeof x === 'object' ? { ...x, b: swap(x.b, name) } : x;
};
const D = (name, ...blocks) => D0(name, ...blocks.map((b) => swap(b, name)));
const T = (name, text) => T0(name, swap(text, name));
// A sheet of Excel: rows of texts and numbers
const S = async (name, rows0) => { const rows = swap(rows0, name); return { name, bytes: await xlsx(rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => (v === '' ? '' : `<c r="${String.fromCharCode(65 + c)}${i + 1}" ${typeof v === 'number' ? '' : 't="inlineStr"'}>${typeof v === 'number' ? `<v>${v}</v>` : `<is><t>${esc(v)}</t></is>`}</c>`)).join('')}</row>`).join('')) }; };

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
F.cars = () => [
  D('Rental agreement.docx', { b: 'VEHICLE RENTAL AGREEMENT' }, [['Agreement number', 'VR-5506'], ['Date', '15 February 2027'], ['Lessor', 'Dune Wheels Rent a Car LLC'], ['Lessee', 'Harbour Bank PJSC']], 'Article 1. The Lessor rents three cars (Toyota Corolla) to the Lessee from 1 March 2027 to 31 May 2027.', 'Article 2. The rent for one car is AED 2,400 per month. The rent for three cars is AED 7,200 per month.', 'Article 3. The Lessee pays every month within 10 days after the invoice.', 'Article 4. Free distance: 4,000 km per month for each car. Each further kilometre costs AED 0.40.', 'Article 5. The Lessee pays a deposit of AED 3,000. The Lessor returns it within 14 days after the cars come back.'),
  D('Invoice.docx', { b: 'INVOICE' }, [['Invoice number', 'DW-0318'], ['Date', '31 March 2027'], ['Agreement', 'VR-5506']], 'Dune Wheels Rent a Car LLC to Harbour Bank PJSC', [['Description', 'Cars', 'Monthly rent', 'Amount'], ['Toyota Corolla, March 2027', '3', '2,400.00', '7,200.00'], ['Total without VAT', '', '', '7,200.00'], ['VAT (5%)', '', '', '360.00'], ['Total with VAT', '', '', '7,560.00']]),
];
F.stages = () => [
  D('Contract.docx', { b: 'CONTRACT FOR WEB DESIGN' }, 'Contract No. WD-14/2027 of 11 January 2027', 'Customer: Bright Path School', 'Designer: Pixel Pier FZE', '1. The Designer makes a new website for the Customer.', '2. The price of the contract is AED 42,000 (forty-two thousand dirhams). VAT is not included.', '3. The Customer pays in three stages:', [['Stage', 'Work', 'Share', 'Amount, AED', 'Date'], ['1', 'Design', '30%', '12,600', '15 February 2027'], ['2', 'Programming', '50%', '21,000', '30 March 2027'], ['3', 'Launch and training', '20%', '8,400', '20 April 2027'], ['', 'Total', '100%', '42,000', '']], '4. If a stage is late, the Designer pays 1% of the price of this stage for each week, but not more than 5%.'),
  D('Act.docx', { b: 'WORK ACCEPTANCE CERTIFICATE' }, 'Stage 2 of Contract No. WD-14/2027', 'Date: 29 March 2027', 'The Customer accepts the programming of the website. There are no remarks.', 'Customer: _______________ Designer: _______________'),
  D('Invoice.docx', { b: 'TAX INVOICE 2027-031' }, 'Pixel Pier FZE', 'Date: 31 March 2027', 'Contract No. WD-14/2027', [['No', 'Service', 'Amount'], ['1', 'Stage 2, programming', '21,000.00'], ['', 'VAT 5%', '1,050.00'], ['', 'To pay', '22,050.00']]),
];
F.twoNotes = () => [
  D('Order.docx', { b: 'PURCHASE ORDER PO-6620' }, '1 June 2027', 'To: Clear Spring Water LLC', [['Product', 'Quantity ordered', 'Price per bottle', 'Total'], ['Water 5 gallon', '300', '9.00', '2,700.00'], ['Water 0.5 l, box of 24', '80', '14.50', '1,160.00'], ['Total', '', '', '3,860.00']], 'Prices without VAT. We need the goods before 25 June 2027.'),
  D('DN 1.docx', { b: 'Delivery Note 1101' }, 'Order PO-6620', '10 June 2027', [['Product', 'Delivered'], ['Water 5 gallon', '200'], ['Water 0.5 l, box of 24', '80']]),
  D('DN 2.docx', { b: 'Delivery Note 1144' }, 'Order PO-6620', '21 June 2027', [['Product', 'Delivered'], ['Water 5 gallon', '100']]),
  D('Invoice.docx', { b: 'Tax Invoice CS-2290' }, '22 June 2027', 'Order PO-6620, delivery notes 1101 and 1144', [['Product', 'Qty', 'Price', 'Amount'], ['Water 5 gallon', '300', '9.00', '2,700.00'], ['Water 0.5 l, box of 24', '80', '14.50', '1,160.00'], ['Net amount', '', '', '3,860.00'], ['VAT 5%', '', '', '193.00'], ['Amount payable', '', '', '4,053.00']]),
];
F.extended = () => [
  D('Contract.docx', { b: 'CONTRACT No. PK-77' }, 'on the care of the garden', '10 January 2027', 'Client: Cedar Clinic LLC', 'Gardener: Green Leaf Est.', '1. The Gardener takes care of the garden from 15 January 2027 to 14 July 2027.', '2. The Client pays AED 1,900 every month.', '3. Any change of this contract is made in writing.'),
  D('Addendum.docx', { b: 'ADDENDUM No. 1 TO CONTRACT No. PK-77' }, '1 July 2027', '1. The parties extend the contract until 14 January 2028.', '2. The monthly price does not change.'),
  D('Invoice.docx', { b: 'INVOICE 88' }, '14 September 2027', 'Contract No. PK-77', 'Garden care from 15 August 2027 to 14 September 2027: AED 1,900.00', 'VAT 5%: AED 95.00', 'Total: AED 1,995.00'),
];
F.arGrant = () => [
  D('قرار.docx', { b: 'قرار رقم 318' }, 'بتاريخ 14 مارس 2027', 'بشأن صرف مكافآت لطلبة كلية العلوم', 'المادة 1: تصرف مكافأة شهرية لعدد 5 طلاب وفق الجدول المرفق.', 'المادة 2: المبلغ الإجمالي 9,500 درهم.', 'المادة 3: يتم الصرف قبل 30 مارس 2027.', 'العميد: ______________'),
  D('الجدول.docx', { b: 'جدول المكافآت' }, 'مرفق بالقرار رقم 318 بتاريخ 14 مارس 2027', [['م', 'اسم الطالب', 'الرقم الجامعي', 'المبلغ بالدرهم'], ['1', 'سالم راشد المزروعي', '202301', '2,000'], ['2', 'نورة خالد الشامسي', '202315', '2,000'], ['3', 'عمر يوسف الحمادي', '202322', '1,800'], ['4', 'ليلى حسن المهيري', '202340', '1,800'], ['5', 'ماجد علي الكعبي', '202351', '1,900'], ['', 'المجموع', '', '9,500']]),
];
F.arCommittee = () => [
  D('محضر.docx', { b: 'محضر اجتماع لجنة المشتريات' }, 'التاريخ: 5 أبريل 2027', 'الموضوع: شراء 20 جهاز عرض للقاعات الدراسية', 'استلمت اللجنة ثلاثة عروض:', [['المورد', 'السعر بالدرهم دون الضريبة', 'مدة التسليم'], ['شركة البيان للإلكترونيات', '58,000.00', '14 يوماً'], ['مؤسسة الضوء التجارية', '61,400.00', '10 أيام'], ['شركة الشاشة الذكية', '63,250.00', '21 يوماً']], 'أوصت اللجنة بقبول عرض شركة البيان للإلكترونيات لأنه الأقل سعراً.', 'رئيس اللجنة: د. حمد السويدي', 'الموافقة: د. مريم الزعابي، نائب المدير للشؤون المالية'),
  D('عرض البيان.docx', { b: 'عرض سعر رقم ب-552' }, 'شركة البيان للإلكترونيات', '1 أبريل 2027', '20 جهاز عرض بسعر 2,900 درهم للجهاز الواحد.', 'الإجمالي: 58,000 درهم دون ضريبة القيمة المضافة.', 'مدة التسليم 14 يوماً. الضمان سنتان.'),
  D('الصلاحيات.docx', { b: 'جدول الصلاحيات المالية للمشتريات' }, [['قيمة الشراء', 'صاحب الصلاحية', 'عدد العروض المطلوبة'], ['حتى 20,000 درهم', 'مدير الإدارة', '1'], ['من 20,001 إلى 100,000 درهم', 'نائب المدير للشؤون المالية', '3'], ['أكثر من 100,000 درهم', 'المدير العام', '3']]),
];
F.trip = () => [
  D('Order.docx', { b: 'ORDER No. 204' }, '3 May 2027', 'About a business trip', '1. Send the following employees to the Food Expo in Riyadh from 16 May 2027 to 19 May 2027: Hana Aziz, Yusuf Karam and Dana Murad.', '2. Pay a daily allowance of SAR 300 to each employee for 4 days, SAR 3,600 in total.', '3. The travel office buys the tickets.'),
  D('Tickets.docx', { b: 'Passenger list' }, 'Order No. 204', [['Passenger', 'Passport', 'Out', 'Back'], ['Hana Aziz', 'N4410072', '16 May 2027', '19 May 2027'], ['Yusuf Karam', 'N5120933', '16 May 2027', '19 May 2027'], ['Dana Murad', 'N3308851', '16 May 2027', '19 May 2027']]),
];
F.insurance = () => [
  D('Policy.docx', { b: 'INSURANCE POLICY No. IP-70031' }, 'Insurer: Safe Harbour Insurance PSC', 'Insured: Cedar Clinic LLC', 'Period of insurance: from 1 April 2027 to 31 March 2028', 'Sum insured: AED 2,000,000', 'Premium: AED 8,400 without VAT', 'The insurer pays each claim within 30 days after it receives all documents.'),
  D('Invoice.docx', { b: 'PREMIUM INVOICE 4471' }, '25 March 2027', 'Policy No. IP-70031', 'Premium for the period 1 April 2027 to 31 March 2028: AED 8,400.00', 'VAT 5%: AED 420.00', 'Total: AED 8,820.00'),
];
F.nda = () => [
  D('NDA.docx', { b: 'NON-DISCLOSURE AGREEMENT | اتفاقية عدم إفصاح' }, [['English', 'العربية'], ['This agreement is signed on 6 March 2027 between Harbour Bank PJSC and Pixel Pier FZE.', 'وقعت هذه الاتفاقية في 6 مارس 2027 بين بنك الميناء ش.م.ع وشركة بكسل بير م.م.ح.'], ['1. Neither party may show confidential information to a third person.', '1. لا يجوز لأي من الطرفين إطلاع الغير على المعلومات السرية.'], ['2. The duty of secrecy lasts for five years after the end of the project.', '2. يستمر واجب السرية لمدة خمس سنوات بعد انتهاء المشروع.'], ['3. A party that breaks this agreement pays AED 50,000.', '3. يدفع الطرف المخل بهذه الاتفاقية مبلغ 50,000 درهم.'], ['4. Only employees who need the information for their work may see it.', '4. لا يطلع على المعلومات إلا الموظفون الذين يحتاجون إليها في عملهم.'], ['5. Disputes are decided by the courts of Dubai.', '5. تختص محاكم دبي بالفصل في المنازعات.']]),
];
F.kilos = () => [
  T('order.txt', 'PURCHASE ORDER No. 7081\nDate: 12.04.2027\nBuyer: Olive Table Catering LLC\nSupplier: Farm Gate Foods LLC\n\nTomatoes, 120 kg at AED 4.75 per kg\nOnions, 200 kg at AED 2.10 per kg\nTotal: AED 990.00 without VAT\nDelivery: 14.04.2027 before 6:00'),
  D('Invoice.docx', { b: 'TAX INVOICE No. FG/1902' }, 'Date: 14.04.2027', 'Order No. 7081', 'Supplier: Farm Gate Foods LLC', 'Buyer: Olive Table Catering LLC', [['Goods', 'Kg', 'AED per kg', 'AED'], ['Tomatoes', '120', '4.75', '570.00'], ['Onions', '200', '2.10', '420.00'], ['Total', '', '', '990.00'], ['VAT 5%', '', '', '49.50'], ['Total with VAT', '', '', '1,039.50']]),
];
F.requestMemo = () => [
  D('Rules.docx', { b: 'Rules for purchases' }, 'Rule 1. A manager of a department may approve purchases up to AED 15,000.', 'Rule 2. The Chief Financial Officer approves purchases above AED 15,000 and up to AED 150,000.', 'Rule 3. The Board approves purchases above AED 150,000.', 'Rule 4. If the price is above AED 10,000, the buyer compares at least three offers.', 'Rule 5. An advance payment must not be more than 30%.'),
  D('Memo.docx', { b: 'MEMO: request for approval of a purchase' }, 'Date: 18 May 2027', 'From: Omar Haddad, Facilities', 'To: Lina Farah, Chief Financial Officer', 'We need a new cooling unit for the server room. We compared the offers of Polar Air LLC (AED 38,500), Cool Point LLC (AED 41,000) and North Wind Trading LLC (AED 44,750). The prices do not include VAT.', 'Please approve the offer of Polar Air LLC for AED 38,500. The advance payment is 25%.', 'Approved: ____________ Lina Farah, Chief Financial Officer'),
  D('Offer Polar.docx', { b: 'OFFER' }, 'Polar Air LLC', 'Date: 14 May 2027', 'Cooling unit PA-9: 1 pc, AED 38,500.00 excl. VAT', 'Payment: 25% in advance, 75% after the installation.', 'Delivery: 3 weeks. Warranty: 24 months.'),
];
F.creditTerms = () => [
  D('Framework.docx', { b: 'FRAMEWORK AGREEMENT FA-2027-02' }, '20 January 2027', 'Buyer: Harbour Bank PJSC', 'Seller: Paper Lane LLC', '1. The Seller delivers paper when the Buyer orders it.', '2. The prices stand in Annex 1 and stay the same until 31 December 2027.', '3. The Buyer pays 45 days after the date of the invoice.', '4. The Seller delivers within 3 working days after each order.'),
  D('Annex 1.docx', { b: 'Annex 1 to Framework Agreement FA-2027-02: Prices' }, [['Code', 'Article', 'Unit', 'Price, AED'], ['P-80', 'Copy paper 80 g', 'box', '76.00'], ['P-160', 'Card 160 g', 'pack', '31.50'], ['E-12', 'Envelope C5', '100 pcs', '18.00']]),
  D('Order 5.docx', { b: 'ORDER No. 5' }, 'under Framework Agreement FA-2027-02', '9 March 2027', [['Code', 'Article', 'Quantity'], ['P-80', 'Copy paper 80 g', '40'], ['E-12', 'Envelope C5', '10']]),
  D('Invoice.docx', { b: 'TAX INVOICE PL-6619' }, '12 March 2027', 'Framework Agreement FA-2027-02, Order No. 5', [['Code', 'Article', 'Quantity', 'Price', 'Sum'], ['P-80', 'Copy paper 80 g', '40', '76.00', '3,040.00'], ['E-12', 'Envelope C5', '10', '18.00', '180.00'], ['Subtotal', '', '', '', '3,220.00'], ['VAT 5%', '', '', '', '161.00'], ['Total', '', '', '', '3,381.00']], 'Payment: 45 days after the invoice date.'),
];
F.hall = () => [
  D('Offer.docx', { b: 'Proposal for your event' }, 'Palm Court Hotel', 'Proposal no. EV-912, 2 February 2027', [['What', 'How many', 'Price', 'Sum'], ['Hall for one day', '2', '4,500.00', '9,000.00'], ['Lunch', '85', '95.00', '8,075.00'], ['Coffee break', '170', '28.00', '4,760.00'], ['Sum', '', '', '21,835.00'], ['Discount', '', '', '-1,835.00'], ['To pay', '', '', '20,000.00']], 'All prices include VAT and service.'),
  D('Contract.docx', { b: 'EVENT CONTRACT' }, 'No. EV-912/C, 16 February 2027', 'Hotel: Palm Court Hotel', 'Client: Harbour Bank PJSC', '1. The Client rents the hall on 12 and 13 April 2027 for 85 guests.', '2. The price is AED 20,000, VAT included, as in the proposal EV-912.', '3. The Client pays 50% (AED 10,000) before 15 March 2027 and the rest within 7 days after the event.', '4. The Client can cancel free of charge until 20 March 2027. After this day the Hotel keeps the first payment.'),
];
F.arRent = () => [
  D('عقد الإيجار.docx', { b: 'عقد إيجار معدات' }, 'رقم العقد: م-88/2027', 'التاريخ: 2 فبراير 2027', 'المؤجر: شركة الرافعات الحديثة', 'المستأجر: شركة برج السحاب العقارية', '1. يؤجر المؤجر رافعة شوكية واحدة لمدة 6 أشهر تبدأ من 10 فبراير 2027 وتنتهي في 9 أغسطس 2027.', '2. الأجرة الشهرية 3,500 درهم، وإجمالي الأجرة عن المدة كلها 21,000 درهم دون الضريبة.', '3. يسدد المستأجر الأجرة خلال 15 يوماً من تاريخ الفاتورة.', '4. لا يجوز للمستأجر نقل الرافعة إلى موقع آخر إلا بموافقة خطية.', 'المؤجر: ____________    المستأجر: ____________'),
  D('فاتورة.docx', { b: 'فاتورة رقم 417' }, 'التاريخ: 10 مارس 2027', 'العقد رقم م-88/2027', 'أجرة رافعة شوكية من 10 فبراير 2027 إلى 9 مارس 2027: 3,500.00 درهم', 'ضريبة 5%: 175.00 درهم', 'الإجمالي: 3,675.00 درهم', 'الدفع خلال 15 يوماً.'),
];
F.security = () => [
  D('Agreement.docx', { b: 'SECURITY SERVICES AGREEMENT' }, 'Reference: SEC/2027/114', 'Signed on 3 January 2027', 'BETWEEN: Lagoon Mall Management LLC (the "Client") AND Falcon Watch Guarding LLC (the "Company")', '1. The Company provides six (6) guards, 24 hours a day, 7 days a week.', '2. The Agreement starts on 1 February 2027 and ends on 31 January 2028.', '3. The Client pays a fixed monthly fee of AED 42,000 (forty-two thousand dirhams) plus VAT of 5%.', '4. The Company sends its invoice on the last day of the month. The invoice is paid in 30 days.', '5. Either Party can end the Agreement with 60 days written notice.', '6. If a guard is absent, the Company sends another guard within 2 hours.'),
  D('Invoice Feb.docx', 'Falcon Watch Guarding LLC', { b: 'TAX INVOICE' }, [['Invoice number', 'FW-0217'], ['Invoice date', '28 February 2027'], ['Bill to', 'Lagoon Mall Management LLC'], ['Agreement', 'SEC/2027/114'], ['Period', '1 to 28 February 2027']], [['Service', 'Amount (AED)'], ['Guarding, 6 guards', '42,000.00'], ['VAT 5%', '2,100.00'], ['Amount due', '44,100.00']], 'Please pay by 30 March 2027.'),
  D('Attendance.docx', { b: 'Record of guards on duty, February 2027' }, 'Agreement SEC/2027/114', [['Guard', 'Shifts'], ['Bilal Omar', '24'], ['Samir Hadi', '24'], ['Peter Okoye', '23'], ['Ahmed Lotfy', '24'], ['Ravi Menon', '25'], ['Joseph Tan', '24']]),
];
F.print = () => [
  T('Email.txt', 'From: Nadia Rahal <nadia@bluedune.example>\nTo: orders@inkhouse.example\nDate: 6 April 2027\nSubject: Order for brochures\n\nHello,\nWe order 2,000 brochures as in your quotation Q-3381. As agreed on the phone, the price for one brochure is AED 3.10 and not AED 3.40. Please deliver before 20 April 2027.\nNadia Rahal\nBlue Dune Travel LLC\n'),
  T('Reply.txt', 'From: orders@inkhouse.example\nTo: Nadia Rahal <nadia@bluedune.example>\nDate: 6 April 2027\nSubject: RE: Order for brochures\n\nDear Nadia,\nWe confirm: 2,000 brochures at AED 3.10 each. Delivery on 18 April 2027.\nInk House Printing LLC\n'),
  D('Quotation.docx', { b: 'QUOTATION Q-3381' }, 'Ink House Printing LLC', '1 April 2027', 'For: Blue Dune Travel LLC', [['Item', 'Quantity', 'Price per piece', 'Total'], ['Brochure, 12 pages', '2,000', '3.40', '6,800.00']], 'VAT 5% is added.', 'Payment within 14 days.'),
  D('Invoice.docx', { b: 'INVOICE IH-9014' }, 'Ink House Printing LLC', 'Date: 19 April 2027', 'Customer: Blue Dune Travel LLC', 'Your order of 6 April 2027, quotation Q-3381', [['Item', 'Quantity', 'Price per piece', 'Total'], ['Brochure, 12 pages', '2,000', '3.10', '6,200.00'], ['VAT 5%', '', '', '310.00'], ['Total to pay', '', '', '6,510.00']], 'Payment within 14 days.'),
];
F.arBilingual = () => [
  D('Contract.docx', { b: 'MAINTENANCE CONTRACT / عقد صيانة' }, 'No. MC-88 / رقم MC-88', [['English', 'العربية'],
    ['1. Subject. The Contractor maintains 14 air conditioners in the building of the Owner.', '١. الموضوع. يقوم المقاول بصيانة ١٤ جهاز تكييف في مبنى المالك.'],
    ['2. Price. The yearly price is SAR 25,200 (twenty-five thousand two hundred riyals).', '٢. السعر. السعر السنوي 25,200 ريال سعودي (خمسة وعشرون ألفاً ومائتا ريال).'],
    ['3. Payment. The Owner pays in four equal parts of SAR 6,300, each at the end of a quarter.', '٣. الدفع. يدفع المالك على أربع دفعات متساوية قيمة كل منها 6,300 ريال في نهاية كل ربع سنة.'],
    ['4. Visits. The Contractor visits the building every month. Between two visits there are not more than 35 days.', '٤. الزيارات. يزور المقاول المبنى كل شهر، ولا تزيد المدة بين زيارتين على 35 يوماً.'],
    ['5. Repairs. A fault must be repaired within 48 hours after the call.', '٥. الإصلاح. يجب إصلاح العطل خلال 48 ساعة من الاتصال.'],
    ['6. Neither Party may give the contract to another company.', '٦. لا يجوز لأي من الطرفين التنازل عن العقد لشركة أخرى.'],
    ['7. The contract is valid from 1 March 2027 to 29 February 2028.', '٧. يسري العقد من 1 مارس 2027 إلى 29 فبراير 2028.']],
    'Owner: Al Manar Towers Company        Contractor: Cold Breeze Est.', 'Signature: ______________        Signature: ______________'),
];
F.internship = () => [
  D('Order.docx', { b: 'ORDER' }, 'No. 212-P', 'of 11 January 2027', 'About the practice of students', '1. Send the students of the group CS-31 to practice at the company Delta Soft LLC from 1 February 2027 to 26 March 2027. The list is in the Annex.', '2. Appoint senior teacher Laila Noman as the head of the practice.', '3. The students give their reports before 2 April 2027.', 'Dean                 ____________   Prof. Karim Saleh'),
  D('Annex.docx', 'Annex to Order No. 212-P of 11 January 2027', { b: 'List of students' }, [['No.', 'Full name', 'Group', 'Place'], ['1', 'Amira Fouad', 'CS-31', 'Delta Soft LLC'], ['2', 'Yousef Najjar', 'CS-31', 'Delta Soft LLC'], ['3', 'Li Wei', 'CS-31', 'Delta Soft LLC'], ['4', 'Sara Mansour', 'CS-31', 'Delta Soft LLC']]),
  D('Agreement with company.docx', { b: 'AGREEMENT ON PRACTICE No. 7' }, '8 January 2027', 'University of the Bay and Delta Soft LLC agree:', '1. Delta Soft LLC takes 4 students of the group CS-31 for practice from 1 February 2027 to 26 March 2027.', '2. The head of the practice from the university is Laila Noman.', '3. The practice is free of charge for both sides.'),
];
F.construct = () => [
  D('Contract.docx', { b: 'BUILDING CONTRACT BC-19' }, 'Date: 14 September 2026', 'Employer: Harmony Schools LLC', 'Contractor: Red Brick Contracting LLC', '1. The contract price is AED 480,000 without VAT.', '2. The advance is 10% of the price. It is taken back from each invoice in the same share.', '3. The Employer holds 5% of each invoice as retention.', '4. The works end on or before 30 April 2027.', '5. For each day of delay the Contractor pays 0.1% of the price, not more than 10% of the price in total.'),
  D('Progress invoice 2.docx', 'Red Brick Contracting LLC', { b: 'INVOICE No. RB-2 for works in January 2027' }, 'Contract BC-19', '31 January 2027', 'To: Harmony Schools LLC', [['', 'AED'], ['Works done in this period', '120,000.00'], ['Less advance 10%', '-12,000.00'], ['Less retention 5%', '-6,000.00'], ['Net', '102,000.00'], ['VAT 5%', '5,100.00'], ['To pay', '107,100.00']]),
  D('Certificate.docx', { b: 'CERTIFICATE OF WORKS No. 2' }, 'Contract BC-19', 'The Engineer confirms that the Contractor finished works for AED 120,000.00 without VAT between 1 and 31 January 2027.', 'Works finished since the start: AED 200,000.00. It is 41.67% of the contract price.', 'Engineer: Maya Stone, 31 January 2027'),
];
F.arTender = () => [
  D('محضر.docx', { b: 'محضر فتح ودراسة العروض' }, 'رقم المحضر: 15/2027', 'التاريخ: 9 مايو 2027', 'اجتمعت اللجنة لدراسة عروض توريد 40 حاسوباً مكتبياً لمدارس البلدية.', [['م', 'الشركة', 'رقم العرض', 'السعر الإجمالي بالدرهم'], ['1', 'شركة الرؤية للتقنية', 'ر-71', '132,000'], ['2', 'مؤسسة المدى', 'م-205', '128,000'], ['3', 'شركة نبض الحاسوب', 'ن-18', '139,500']], 'أقل الأسعار: 128,000 درهم من مؤسسة المدى.', 'توصي اللجنة بالتعاقد مع مؤسسة المدى بمبلغ 128,000 درهم.', 'رئيس اللجنة: ____________ أعضاء اللجنة: ____________'),
  D('عرض المدى.docx', { b: 'عرض سعر رقم م-205' }, 'مؤسسة المدى', 'التاريخ: 2 مايو 2027', [['الصنف', 'العدد', 'سعر الوحدة', 'الإجمالي'], ['حاسوب مكتبي', '40', '3,200', '128,000']], 'الضمان: سنتان. التسليم: 21 يوماً.'),
  D('العقد.docx', { b: 'عقد توريد رقم ت/33/2027' }, 'التاريخ: 20 مايو 2027', 'المشتري: بلدية الواحة', 'المورد: مؤسسة المدى', '1. يورد المورد 40 حاسوباً مكتبياً حسب عرضه رقم م-205.', '2. قيمة العقد 128,000 درهم (مائة وثمانية وعشرون ألف درهم).', '3. مدة التسليم 21 يوماً من تاريخ العقد.', '4. مدة الضمان سنتان.'),
];
F.addendum = () => [
  D('Service contract.docx', { b: 'IT SUPPORT CONTRACT ITS-40' }, '1 July 2026', 'Client: Olive Clinic LLC', 'Provider: NetCare Systems LLC', '1. The Provider supports 30 computers of the Client.', '2. The Client pays SAR 9,000 each quarter, VAT not included.', '3. The Contract is valid until 30 June 2027.'),
  D('Addendum 1.docx', { b: 'ADDENDUM No. 1 to Contract ITS-40' }, '15 December 2026', 'The Client and the Provider agree:', '1. From 1 January 2027 the Provider supports 40 computers instead of 30.', '2. From 1 January 2027 the Client pays SAR 12,000 each quarter instead of SAR 9,000.', '3. All other terms stay the same.'),
  D('Invoice Q1.docx', { b: 'TAX INVOICE NC-1140' }, 'NetCare Systems LLC', '31 March 2027', 'To: Olive Clinic LLC. Contract ITS-40, Addendum No. 1', [['What', 'Sum, SAR'], ['Support of 40 computers, January to March 2027', '12,000.00'], ['VAT 15%', '1,800.00'], ['Total', '13,800.00']]),
];
F.catalog = () => [
  D('Purchase order.docx', { b: 'Purchase Order' }, [['PO no.', 'LB-7720', 'Date', '3 May 2027'], ['Vendor', 'Page & Co Books FZE', 'Buyer', 'City Library']], [['ISBN', 'Title', 'Copies', 'Price', 'Discount', 'Amount'], ['978-0-11-0001', 'Atlas of the Gulf', '10', '120.00', '10%', '1,080.00'], ['978-0-11-0002', 'Birds of the Coast', '15', '80.00', '10%', '1,080.00'], ['978-0-11-0003', 'First Steps in Arabic', '40', '45.00', '10%', '1,620.00']], 'Total for books: AED 3,780.00. Books have no VAT.', 'Deliver to: City Library, Gate 2, before 31 May 2027.'),
  D('Delivery.docx', 'Page & Co Books FZE', { b: 'Delivery Note 5519' }, 'PO: LB-7720', 'Date: 24 May 2027', [['ISBN', 'Title', 'Copies'], ['978-0-11-0003', 'First Steps in Arabic', '40'], ['978-0-11-0001', 'Atlas of the Gulf', '10'], ['978-0-11-0002', 'Birds of the Coast', '15']], 'Boxes: 4', 'Received: Hind Salem, 24 May 2027'),
  D('Invoice.docx', 'Page & Co Books FZE', { b: 'Invoice' }, 'No. PC-3007, 25 May 2027', 'PO LB-7720, delivery note 5519', [['Title', 'Copies', 'Price after discount', 'Amount'], ['Atlas of the Gulf', '10', '108.00', '1,080.00'], ['Birds of the Coast', '15', '72.00', '1,080.00'], ['First Steps in Arabic', '40', '40.50', '1,620.00'], ['Total AED', '', '', '3,780.00']]),
];
F.loan = () => [
  D('Loan agreement.docx', { b: 'EQUIPMENT LOAN AGREEMENT' }, 'No. EL-3 of 9 February 2027', 'Lender: Science Centre of the Bay', 'Borrower: Green Hill School', '1. The Lender gives the equipment in Annex A to the Borrower for the science week.', '2. The Borrower returns the equipment by 5 March 2027.', '3. The value of the equipment is AED 27,500 in total. The Borrower pays for lost items.', '4. The loan is free of charge.'),
  D('Annex A.docx', { b: 'Annex A to Agreement EL-3' }, [['Item', 'Serial number', 'Pieces', 'Value of one, AED', 'Value, AED'], ['Telescope', 'TS-1180', '1', '9,500', '9,500'], ['Microscope', 'MC-3301 to MC-3306', '6', '2,000', '12,000'], ['3D printer', 'PR-77', '2', '3,000', '6,000'], ['', '', '9', '', '27,500']]),
  D('Handover.docx', { b: 'HANDOVER RECORD' }, 'Agreement EL-3', '15 February 2027', 'The Borrower received: 1 telescope, 6 microscopes, 2 3D printers. All items work.', 'Gave: Tom Reed. Received: Aisha Karim.'),
];
F.arHr = () => [
  D('قرار إداري.docx', { b: 'قرار إداري رقم 77 لسنة 2027' }, 'بشأن منح مكافآت', 'بتاريخ 4 مارس 2027', 'قررنا ما يلي:', 'أولاً: صرف مكافأة لعدد 4 موظفين حسب الكشف المرفق.', 'ثانياً: إجمالي المكافآت 14,000 درهم.', 'ثالثاً: تصرف المكافآت مع راتب شهر مارس 2027.', 'المدير العام: ____________ سالم الحربي'),
  D('كشف.docx', 'مرفق القرار رقم 77 لسنة 2027', [['م', 'اسم الموظف', 'الإدارة', 'المكافأة (درهم)'], ['1', 'منى العلي', 'المالية', '5,000'], ['2', 'خالد يوسف', 'الصيانة', '3,000'], ['3', 'ريم سعيد', 'المشتريات', '3,000'], ['4', 'عمر حسن', 'الأمن', '3,000'], ['المجموع', '', '', '14,000']]),
];
F.mediaPlan = () => [
  D('Contract.docx', { b: 'ADVERTISING CONTRACT' }, 'Contract No.: AD-615', 'Date: 22 February 2027', 'Advertiser: Pearl Juice Factory LLC', 'Agency: Loud & Clear Media FZ-LLC', '1. The Agency places the advertising of the Advertiser from 1 April 2027 until 30 June 2027 as in the media plan (Annex 1).', '2. The budget is USD 60,000. The fee of the Agency is 8% of the budget, USD 4,800.', '3. The Advertiser pays USD 64,800 in three equal payments of USD 21,600 on 1 April, 1 May and 1 June 2027.'),
  D('Media plan.docx', { b: 'Annex 1 to Contract AD-615. MEDIA PLAN' }, [['Channel', 'April', 'May', 'June', 'Total, USD'], ['Radio', '6,000', '6,000', '6,000', '18,000'], ['Outdoor', '10,000', '10,000', '4,000', '24,000'], ['Online', '5,000', '6,000', '7,000', '18,000'], ['Total', '21,000', '22,000', '17,000', '60,000']]),
];
F.freelance = () => [
  T('Agreement.txt', 'FREELANCE AGREEMENT\n\nDate: 10 March 2027\nClient: Oasis Apps LLC\nFreelancer: Dina Zaki\n\n1. The Freelancer translates 48 pages from English into Arabic.\n2. The rate is AED 55 per page.\n3. The Client pays AED 2,640 within 10 days after the last page.\n4. The work is ready by 31 March 2027.\n'),
  T('Invoice.txt', 'INVOICE No. 3\nDate: 1 April 2027\nFrom: Dina Zaki\nTo: Oasis Apps LLC\n\nTranslation, 48 pages x AED 55 = AED 2,640\nNo VAT: the freelancer is not registered.\nPay within 10 days.\n'),
];
F.policyLease = () => [
  D('Procurement manual.docx', { b: 'Procurement manual (extract)' }, '4.1 Limits of authority', [['Position', 'May sign contracts up to'], ['Section head', 'AED 25,000'], ['Department director', 'AED 100,000'], ['Chief executive', 'no limit']], '4.2 Three quotations are needed when the value is more than AED 25,000.', '4.3 The supplier gives a warranty of at least 12 months for equipment.', '4.4 Payment is made not earlier than 30 days after the invoice.'),
  D('Contract draft.docx', { b: 'CONTRACT FOR THE SUPPLY OF A FORKLIFT' }, 'No. LG-55, draft of 7 June 2027', 'Purchaser: Star Logistics LLC, represented by Huda Amin, Department Director', 'Supplier: Lift Masters LLC', '1. The Supplier delivers one electric forklift EL-20 for AED 87,000 without VAT.', '2. Delivery is within 6 weeks after the signature.', '3. The Purchaser pays 45 days after the invoice.', '4. The warranty is 24 months.', 'For the Purchaser: ______________ Huda Amin, Department Director', 'For the Supplier: ______________ Victor Lang, Sales Director'),
  D('Offer 1.docx', { b: 'Offer LM-10' }, 'Lift Masters LLC', '20 May 2027', 'Electric forklift EL-20: AED 87,000 excluding VAT. Warranty 24 months. Delivery 6 weeks.'),
  D('Offer 2.docx', { b: 'Quotation 2027/77' }, 'Forklift Trade Est.', '21 May 2027', 'Forklift FT-2000: AED 91,500 excluding VAT. Warranty 12 months. Delivery 4 weeks.'),
  D('Offer 3.docx', { b: 'Quotation' }, 'Gulf Handling LLC, ref. GH-881', '24 May 2027', 'Forklift H20E: AED 94,000 excluding VAT. Warranty 18 months. Delivery 8 weeks.'),
];
F.refund = () => [
  D('Order form.docx', { b: 'ORDER FORM No. 6640' }, 'Customer: Reef Hotel LLC', 'Seller: Linen World LLC', 'Date: 2 March 2027', [['Code', 'Goods', 'Pieces', 'Price', 'Sum'], ['T-1', 'Bath towel', '300', '22.00', '6,600.00'], ['T-2', 'Hand towel', '300', '9.00', '2,700.00'], ['S-4', 'Bed sheet', '150', '48.00', '7,200.00']], 'Sum without VAT: 16,500.00', 'VAT 5%: 825.00', 'Sum with VAT: 17,325.00'),
  D('Delivery.docx', { b: 'GOODS RECEIVED NOTE' }, 'Order form 6640', '16 March 2027', [['Code', 'Goods', 'Ordered', 'Received', 'Damaged'], ['T-1', 'Bath towel', '300', '300', '0'], ['T-2', 'Hand towel', '300', '300', '0'], ['S-4', 'Bed sheet', '150', '150', '10']], 'The 10 damaged bed sheets went back to the Seller.'),
  D('Credit note.docx', { b: 'CREDIT NOTE CN-41' }, 'Linen World LLC', '20 March 2027', 'For invoice LW-2203', [['Goods', 'Pieces', 'Price', 'Sum'], ['Bed sheet, damaged', '10', '48.00', '480.00'], ['VAT 5%', '', '', '24.00'], ['Total', '', '', '504.00']]),
  D('Invoice.docx', { b: 'TAX INVOICE LW-2203' }, 'Linen World LLC', '17 March 2027', 'Reef Hotel LLC, order form 6640', [['Code', 'Goods', 'Pieces', 'Price', 'Sum'], ['T-1', 'Bath towel', '300', '22.00', '6,600.00'], ['T-2', 'Hand towel', '300', '9.00', '2,700.00'], ['S-4', 'Bed sheet', '150', '48.00', '7,200.00'], ['Without VAT', '', '', '', '16,500.00'], ['VAT 5%', '', '', '', '825.00'], ['Total', '', '', '', '17,325.00']]),
];
F.solar = () => [
  D('01 Contract.docx', { b: 'CONTRACT FOR SOLAR PANELS' }, 'Contract number SP-27/08 dated 12 January 2027', 'made between Meadow Farms LLC (hereinafter "the Buyer") and Sunline Energy Trading LLC (hereinafter "the Seller").', '1. The Seller sells and the Buyer buys the goods below:', [['Pos.', 'Goods', 'Q-ty', 'Unit price (AED)', 'Line total (AED)'], ['1', 'Solar panel 450 W', '60', '620.00', '37,200.00'], ['2', 'Inverter 10 kW', '3', '5,400.00', '16,200.00'], ['3', 'Cable set', '3', '900.00', '2,700.00'], ['', 'Contract price without VAT', '', '', '56,100.00']], '2. VAT of 5% is added to the price.', '3. The Seller delivers within 30 days from the date of the contract.', '4. Payment is due 21 days after the date of the invoice.', '5. The Seller gives a warranty of 5 years for the panels.'),
  D('02 Amendment.docx', { b: 'AMENDMENT No. 1' }, 'to Contract SP-27/08, dated 25 January 2027', '1. The Buyer takes 72 solar panels instead of 60. The unit price stays the same.', '2. The contract price without VAT is now AED 63,540.00.', '3. The rest of the contract does not change.'),
  D('03 Delivery.docx', { b: 'DELIVERY NOTE' }, 'No. SL-0415', 'Date: 9 February 2027', 'Contract: SP-27/08', [['Goods', 'Delivered', 'Remarks'], ['Solar panel 450 W', '72', ''], ['Inverter 10 kW', '3', ''], ['Cable set', '3', 'in one box']], 'Received in good condition: Hassan Idris'),
  D('04 Invoice.docx', 'Sunline Energy Trading LLC', { b: 'TAX INVOICE' }, 'Invoice no.: 2027-0088', 'Invoice date: 10 February 2027', 'Due date: 3 March 2027', 'Customer: Meadow Farms LLC', 'Contract SP-27/08 with Amendment No. 1', [['Pos.', 'Goods', 'Q-ty', 'Unit price (AED)', 'Line total (AED)'], ['1', 'Solar panel 450 W', '72', '620.00', '44,640.00'], ['2', 'Inverter 10 kW', '3', '5,400.00', '16,200.00'], ['3', 'Cable set', '3', '900.00', '2,700.00'], ['', 'Net', '', '', '63,540.00'], ['', 'VAT 5%', '', '', '3,177.00'], ['', 'Amount payable', '', '', '66,717.00']]),
];
F.arFurn = () => [
  D('العقد.docx', { b: 'عقد توريد أثاث مدرسي' }, 'رقم العقد: 61/ت/2027', 'التاريخ: 7 فبراير 2027', 'الطرف الأول: مدرسة النور الأهلية (المشتري)', 'الطرف الثاني: مصنع الخشب الحديث (المورد)', 'المادة 1: يورد الطرف الثاني الأصناف التالية:', [['م', 'الصنف', 'الكمية', 'السعر', 'المجموع'], ['1', 'طاولة طالب', '90', '180', '16,200'], ['2', 'كرسي طالب', '180', '95', '17,100'], ['3', 'سبورة', '6', '450', '2,700'], ['الإجمالي قبل الضريبة', '', '', '', '36,000']], 'المادة 2: تضاف ضريبة القيمة المضافة بنسبة 5%.', 'المادة 3: يتم التوريد خلال 45 يوماً من تاريخ العقد.', 'المادة 4: يدفع الطرف الأول قيمة الفاتورة خلال 30 يوماً من تاريخها.', 'المادة 5: مدة الضمان سنة واحدة.'),
  D('سند التسليم.docx', { b: 'سند تسليم بضاعة' }, 'رقم السند: 3308', 'التاريخ: 10 مارس 2027', 'رقم العقد: 61/ت/2027', [['الصنف', 'الكمية المسلمة'], ['طاولة طالب', '90'], ['كرسي طالب', '180'], ['سبورة', '6']], 'اسم المستلم: هدى سالم'),
  D('الفاتورة.docx', 'مصنع الخشب الحديث', { b: 'فاتورة ضريبية' }, 'رقم الفاتورة: 7719', 'تاريخ الفاتورة: 11 مارس 2027', 'تاريخ الاستحقاق: 10 أبريل 2027', 'العميل: مدرسة النور الأهلية', 'مرجع العقد: 61/ت/2027', [['م', 'الصنف', 'الكمية', 'السعر', 'المجموع'], ['1', 'طاولة طالب', '90', '180', '16,200'], ['2', 'كرسي طالب', '180', '95', '17,100'], ['3', 'سبورة', '6', '450', '2,700'], ['المجموع', '', '', '', '36,000'], ['ضريبة القيمة المضافة 5%', '', '', '', '1,800'], ['المبلغ المستحق', '', '', '', '37,800']]),
];
F.twoDeliveries = () => [
  D('Order.docx', { b: 'PURCHASE ORDER 90-1127' }, '5 April 2027', 'From: Creek Hospital', 'To: MedSupply Direct FZE', [['SKU', 'Item', 'Packs', 'USD per pack', 'USD total'], ['GLV-M', 'Gloves, size M', '400', '6.20', '2,480.00'], ['MSK-3', 'Masks, 3 layers', '250', '4.80', '1,200.00'], ['GWN-1', 'Gowns', '120', '11.50', '1,380.00'], ['TOTAL', '', '', '', '5,060.00']], 'No VAT (export). Payment: 60 days. Delivery in two parts, the last one not later than 15 May 2027.'),
  D('DN A.docx', { b: 'Delivery note 7001' }, 'PO 90-1127', '20 April 2027', [['SKU', 'Item', 'Packs'], ['GLV-M', 'Gloves, size M', '250'], ['MSK-3', 'Masks, 3 layers', '250']]),
  D('DN B.docx', { b: 'Delivery note 7016' }, 'PO 90-1127', '11 May 2027', [['SKU', 'Item', 'Packs'], ['GLV-M', 'Gloves, size M', '150'], ['GWN-1', 'Gowns', '120']]),
  D('Invoice.docx', { b: 'Commercial Invoice MSD-5620' }, 'MedSupply Direct FZE', '12 May 2027', 'Creek Hospital, PO 90-1127, delivery notes 7001 and 7016', [['SKU', 'Item', 'Packs', 'USD per pack', 'USD total'], ['GLV-M', 'Gloves, size M', '400', '6.20', '2,480.00'], ['MSK-3', 'Masks, 3 layers', '250', '4.80', '1,200.00'], ['GWN-1', 'Gowns', '120', '11.50', '1,380.00'], ['TOTAL', '', '', '', '5,060.00']], 'Terms: 60 days from the invoice date, that is 11 July 2027.'),
];
F.bilSchedule = () => [
  D('Agreement.docx', { b: 'اتفاقية تقديم خدمات التدريب   Training Services Agreement' }, 'No. TR-505 رقم', [['العربية', 'English'],
    ['أبرمت هذه الاتفاقية بتاريخ 2 مايو 2027 بين شركة مرسى للخدمات البحرية ("العميل") ومركز كفاءة للتدريب ("المدرب").', 'This Agreement is made on 2 May 2027 between Marsa Marine Services Company ("the Client") and Kafaa Training Centre ("the Trainer").'],
    ['1- يقدم المدرب 12 يوماً تدريبياً لموظفي العميل.', '1- The Trainer gives 12 training days to the staff of the Client.'],
    ['2- قيمة الاتفاقية 54,000 درهم (أربعة وخمسون ألف درهم) غير شاملة ضريبة القيمة المضافة.', '2- The value of the Agreement is AED 54,000 (fifty-four thousand dirhams), excluding VAT.'],
    ['3- يدفع العميل 25% مقدماً عند التوقيع والباقي بعد انتهاء التدريب بثلاثين يوماً.', '3- The Client pays 25% in advance at the signature and the rest thirty days after the end of the training.'],
    ['4- يجوز للعميل تأجيل التدريب مرة واحدة بإشعار قبل 10 أيام.', '4- The Client may postpone the training one time with a notice of 10 days.'],
    ['5- لا يحق للمدرب نشر أي معلومات عن العميل دون موافقة خطية.', '5- The Trainer may not publish any information about the Client without written consent.'],
    ['6- تنتهي الاتفاقية في 30 نوفمبر 2027.', '6- The Agreement ends on 30 November 2027.']],
    'عن العميل / For the Client: ____________        عن المدرب / For the Trainer: ____________'),
  D('Price schedule.docx', { b: 'Annex 1. Schedule of prices' }, 'to Agreement TR-505', [['Course', 'Days', 'Price per day', 'Sum'], ['Safety at sea', '6', '4,500', '27,000'], ['First aid', '4', '4,000', '16,000'], ['Port rules', '2', '5,500', '11,000'], ['Sum without VAT', '12', '', '54,000'], ['VAT 5%', '', '', '2,700'], ['Sum with VAT', '', '', '56,700']]),
];
F.bilLines = () => [
  D('Lease.docx', { b: 'WAREHOUSE LEASE CONTRACT' }, { b: 'عقد إيجار مستودع' }, 'Contract No. WH-31 / عقد رقم WH-31', 'Landlord: Port Side Properties LLC. Tenant: Amber Foods Trading LLC.', 'المؤجر: بورت سايد العقارية ذ.م.م. المستأجر: عنبر لتجارة الأغذية ذ.م.م.', '1. The area of the warehouse is 850 square metres.', '1. مساحة المستودع 850 متراً مربعاً.', '2. The lease starts on 1 June 2027 and ends on 31 May 2029.', '2. يبدأ الإيجار في 1 يونيو 2027 وينتهي في 31 مايو 2029.', '3. The yearly rent is AED 212,500, payable in two cheques of AED 106,250 each year.', '3. الإيجار السنوي 212,500 درهم، يدفع بشيكين قيمة كل منهما 106,250 درهماً كل سنة.', '4. The Tenant pays a deposit of AED 20,000. The Landlord returns it within 30 days after the end of the lease.', '4. يدفع المستأجر تأميناً قدره 20,000 درهم. يعيده المؤجر خلال 30 يوماً من نهاية الإيجار.', '5. The Tenant must not store dangerous goods.', '5. يجب على المستأجر عدم تخزين مواد خطرة.'),
  T('Payment plan.csv', 'Payment plan for Contract WH-31,,\nCheque,Date,Amount AED\n1,1 June 2027,"106,250"\n2,1 December 2027,"106,250"\n3,1 June 2028,"106,250"\n4,1 December 2028,"106,250"\nTotal,,"425,000"\n'),
];
F.grants = () => [
  D('Order.docx', 'Ministry College of Arts', { b: 'ORDER' }, '15 September 2027          No. 318-S', 'On the scholarships of the autumn term', 'On the basis of the decision of the commission of 13 September 2027 I ORDER:', '1. To give scholarships to 7 (seven) students for the period from 1 September 2027 to 31 December 2027 (Annex 1).', '2. The accounting office pays KZT 1,372,000 in total from the budget of the college.', '3. The head of the accounting office controls the order.', 'Rector    D. Akhmetov'),
  D('Annex 1.docx', 'Annex 1 to Order No. 318-S of 15 September 2027', [['No.', 'Student', 'Course', 'Monthly amount, KZT', 'Months', 'Total, KZT'], ['Excellent results', '', '', '', '', ''], ['1', 'Aliya Bekova', '2', '55,000', '4', '220,000'], ['2', 'Timur Saparov', '3', '55,000', '4', '220,000'], ['3', 'Elena Kim', '4', '55,000', '4', '220,000'], ['Good results', '', '', '', '', ''], ['4', 'Marat Iskakov', '2', '44,500', '4', '178,000'], ['5', 'Dina Omarova', '2', '44,500', '4', '178,000'], ['6', 'Pavel Orlov', '3', '44,500', '4', '178,000'], ['7', 'Saule Zhunus', '4', '44,500', '4', '178,000'], ['Total', '', '', '', '', '1,372,000']]),
  T('Bank list.csv', 'No;Full name;Account;Amount\n1;Bekova Aliya;KZ11 0001;220000\n2;Iskakov Marat;KZ11 0002;178000\n3;Kim Elena;KZ11 0003;220000\n4;Omarova Dina;KZ11 0004;178000\n5;Orlov Pavel;KZ11 0005;178000\n6;Saparov Timur;KZ11 0006;220000\n7;Zhunus Saule;KZ11 0007;178000\n;Total;;1372000\n'),
];
F.arTrip = () => [
  D('قرار.docx', 'كلية المجتمع', { b: 'قرار رقم (92) لسنة 2027' }, 'صدر بتاريخ 18 أكتوبر 2027', 'بشأن مشاركة طلبة الكلية في معرض الابتكار', 'المادة الأولى: يشارك ستة طلاب في معرض الابتكار من 7 نوفمبر 2027 إلى 10 نوفمبر 2027، وأسماؤهم في الكشف المرفق.', 'المادة الثانية: تتحمل الكلية تكاليف السفر بمبلغ 2,150 ريالاً لكل طالب، بإجمالي 12,900 ريال.', 'المادة الثالثة: يشرف على الوفد الدكتور ماجد العتيبي.', 'عميد الكلية'),
  D('الكشف.docx', { b: 'كشف أسماء الطلبة' }, 'مرفق بالقرار رقم (92) لسنة 2027', [['الرقم', 'اسم الطالب', 'الرقم الجامعي', 'القسم'], ['1', 'سلمان الدوسري', '441001', 'الحاسب'], ['2', 'نورة القحطاني', '441017', 'الحاسب'], ['3', 'فهد الشمري', '441020', 'الإلكترونيات'], ['4', 'لطيفة المطيري', '441033', 'الإلكترونيات'], ['5', 'بدر الغامدي', '441041', 'الحاسب'], ['6', 'هند الزهراني', '441058', 'التصميم']]),
];
F.assets = () => [
  D('Order.docx', { b: 'Order No. 14/AD' }, 'Date: 21 June 2027', 'Subject: moving of equipment', '1. The equipment in the table goes from the central store to the departments on 28 June 2027.', [['Equipment', 'Physics', 'Chemistry', 'Library', 'All'], ['Computer', '12', '8', '10', '30'], ['Printer', '2', '1', '1', '4'], ['Desk', '14', '9', '15', '38']], '2. The store keeper Adel Farouk gives out 30 computers, 4 printers and 38 desks.', '3. The heads of the departments sign the receipt.', 'Director of Administration: ______________ Mona Rizk'),
  D('Receipt.docx', { b: 'Handover record' }, 'to Order No. 14/AD', '28 June 2027', [['Equipment', 'Quantity', 'Condition'], ['Computer', '30', 'good'], ['Printer', '4', 'good'], ['Desk', '38', 'good']], 'Gave: Adel Farouk'),
];
F.lab = () => [
  D('Purchasing policy.docx', { b: 'Purchasing policy' }, '1. Limits of approval', [['From (AED)', 'To (AED)', 'Approved by'], ['0', '30,000', 'Unit manager'], ['30,001', '150,000', 'Operations Director'], ['150,001', 'and more', 'Managing Director']], '2. The unit collects three offers for a purchase of more than AED 20,000.', '3. Advance payments over 20% are not allowed.', '4. The warranty for devices must be 24 months or more.'),
  D('Quote BioTech.docx', { b: 'Quotation BT-1190' }, 'BioTech Instruments LLC', 'To: Delta Water Labs', '2 March 2027', [['Device', 'Units', 'Price', 'Amount'], ['Spectrometer S200', '1', '96,000', '96,000'], ['Cuvette set', '4', '350', '1,400'], ['Total, VAT not included', '', '', '97,400']], 'Advance 20%, the rest in 30 days. Warranty 24 months.'),
  D('Quote Analytica.docx', { b: 'OFFER' }, 'Analytica Gulf FZE, offer no. AG-77', '4 March 2027', 'For: Delta Water Labs', 'Spectrometer SP-5: AED 101,300 without VAT. Warranty 12 months. Advance 50%.'),
  D('Quote Labora.docx', { b: 'Price offer 2027-019' }, 'Labora Est.', '5 March 2027', 'Spectrometer L-90 with cuvettes: AED 104,850, VAT excluded. Warranty 36 months.'),
  D('Purchase request.docx', { b: 'PURCHASE REQUEST PR-064' }, 'Date: 9 March 2027', 'Unit: Water analysis', 'We ask to buy a spectrometer from BioTech Instruments LLC, quotation BT-1190.', 'Amount: AED 97,400 without VAT.', 'Offers received: BioTech Instruments LLC AED 97,400; Analytica Gulf FZE AED 101,300; Labora Est. AED 104,850.', 'Requested by: Salma Nabil, Unit manager', 'Approved by: Tarek Aziz, Operations Director'),
];
F.sole = () => [
  T('Rules.txt', 'RULES FOR BUYING\n\n- Up to USD 5,000: the team leader decides.\n- From USD 5,001 to USD 40,000: the Head of Finance decides.\n- Above USD 40,000: the Chief Executive Officer decides.\n- At least 3 quotations above USD 10,000. With one supplier only, a written reason is needed.\n- Advance payment: not more than 50%.\n'),
  D('Order.docx', { b: 'PURCHASE ORDER' }, 'PO-2027-31', '14 April 2027', 'Buyer: Atlas Robotics LLC', 'Supplier: Motion Parts Inc.', [['Part', 'Qty', 'Price USD', 'Sum USD'], ['Servo motor MP-40', '24', '780', '18,720'], ['Controller MC-2', '6', '1,150', '6,900'], ['Total', '', '', '25,620']], 'Terms: 50% in advance, 50% before shipping. Delivery: 8 weeks.', 'Approved: Yara Haddad, Head of Finance'),
  D('Quotation.docx', { b: 'QUOTATION MP-8804' }, 'Motion Parts Inc.', '6 April 2027', [['Part', 'Qty', 'Price USD', 'Sum USD'], ['Servo motor MP-40', '24', '780', '18,720'], ['Controller MC-2', '6', '1,150', '6,900'], ['Total', '', '', '25,620']], 'Terms: 50% in advance, 50% before shipping. Delivery: 8 weeks.'),
  D('Memo.docx', { b: 'Reason for one supplier' }, '8 April 2027', 'Only one supplier was asked. Motion Parts Inc. is the only maker of motors that fit our robot arm, and other motors need a new design of the arm.', 'Yara Haddad, Head of Finance'),
];
F.arPolicy = () => [
  D('لائحة المشتريات.docx', { b: 'لائحة المشتريات' }, 'مادة 1: يعتمد رئيس القسم المشتريات حتى 10,000 ريال.', 'مادة 2: يعتمد المدير المالي المشتريات من 10,001 إلى 75,000 ريال.', 'مادة 3: يعتمد الرئيس التنفيذي ما زاد على 75,000 ريال.', 'مادة 4: يجب الحصول على ثلاثة عروض أسعار للمشتريات التي تزيد على 15,000 ريال.', 'مادة 5: لا تتجاوز الدفعة المقدمة 30% من قيمة العقد.'),
  D('عرض 1.docx', { b: 'عرض سعر رقم 510' }, 'مؤسسة الضوء للكهرباء', '3 يونيو 2027', 'توريد وتركيب 60 مصباحاً بمبلغ إجمالي 42,000 ريال غير شامل الضريبة.'),
  D('عرض 2.docx', { b: 'عرض سعر رقم 88-ن' }, 'شركة نور المدينة', '4 يونيو 2027', 'السعر الإجمالي: 45,500 ريال غير شامل الضريبة.'),
  D('عرض 3.docx', { b: 'عرض سعر رقم ك/12' }, 'شركة كهرباء الخليج', '5 يونيو 2027', 'السعر الإجمالي: 47,200 ريال غير شامل الضريبة.'),
  D('أمر الشراء.docx', { b: 'أمر شراء رقم 204' }, '10 يونيو 2027', 'المورد: مؤسسة الضوء للكهرباء', 'بناء على عرض السعر رقم 510 نطلب توريد وتركيب 60 مصباحاً.', 'المبلغ الإجمالي: 42,000 ريال غير شامل الضريبة.', 'الدفع: 30% مقدماً والباقي بعد التركيب.', 'المدير المالي: ياسر الشهري'),
];
F.fleet = () => [
  D('Policy.docx', { b: 'CONTRACT POLICY' }, 'a) Contracts worth more than USD 100,000 need the signature of the Board of Directors.', 'b) Contracts between USD 20,000 and USD 100,000 are signed by the General Manager.', 'c) Smaller contracts are signed by the department manager.', 'd) A penalty for late delivery must be in each contract, at least 0.1% for a day.', 'e) The payment term is 30 days or longer.', 'f) Retention: 5% at least for building works.'),
  D('Contract.docx', { b: 'VEHICLE MAINTENANCE CONTRACT VM-9' }, 'Date: 1 October 2027', 'Customer: Quick Parcel LLC', 'Contractor: Motor Care Garage LLC', '1. The Contractor services 32 vans for one year.', '2. The price is USD 1,250 for one van, USD 40,000 in total for the year.', '3. The Customer pays in four equal parts of USD 10,000, each 30 days after the invoice.', '4. If the service of a van is late, the Contractor pays a penalty of 0.2% of the price of this service for each day.', 'For the Customer: ____________ Rami Saleh, General Manager', 'For the Contractor: ____________ Lina Costa, Owner'),
  D('Vans.docx', { b: 'Annex 1 to Contract VM-9: vans' }, [['Depot', 'Number of vans', 'Price per van, USD', 'Sum, USD'], ['North', '14', '1,250', '17,500'], ['South', '10', '1,250', '12,500'], ['Airport', '8', '1,250', '10,000'], ['Total', '32', '', '40,000']]),
];
F.pumps = () => [
  D('Supply contract.docx', { b: 'SUPPLY CONTRACT' }, 'Ref. HW-0193', 'Dubai, 3 May 2027', 'Harbour Water LLC, represented by its General Manager Nadim Sayegh (the "Purchaser"), and Alpine Pumps FZCO, represented by its Sales Director Ivana Petrova (the "Vendor"), agree as follows.', { b: '1. Goods' }, '1.1 The Vendor supplies the goods in the table.', [['#', 'Description', 'Unit', 'Qty', 'Rate', 'Amount'], ['1', 'Booster pump BP-75', 'pc', '6', '8,450.00', '50,700.00'], ['2', 'Control panel', 'pc', '3', '3,900.00', '11,700.00'], ['3', 'Valve DN80', 'pc', '24', '215.00', '5,160.00'], ['4', 'Site commissioning', 'lump sum', '1', '4,500.00', '4,500.00'], ['', 'Total excl. VAT', '', '', '', '72,060.00']], { b: '2. Price and payment' }, '2.1 All prices are in UAE dirhams. VAT at 5% is charged on top.', '2.2 Invoices are paid in 45 days.', '2.3 The Purchaser keeps 10% of each invoice until the final acceptance.', { b: '3. Delivery' }, '3.1 Delivery in one lot by 30 June 2027.', '3.2 If the delivery is late by more than 20 days, the Purchaser may cancel the contract.', { b: '4. Warranty' }, '4.1 18 months after delivery.', 'Purchaser: ______________   Vendor: ______________'),
  D('Variation 1.docx', { b: 'Variation order no. 1' }, 'Contract HW-0193', '28 May 2027', 'The parties agree to the changes below.', [['Item', 'Contract qty', 'New qty', 'Rate', 'Difference'], ['Valve DN80', '24', '30', '215.00', '1,290.00'], ['Control panel', '3', '4', '3,900.00', '3,900.00']], 'Value of the variation: AED 5,190.00 without VAT.', 'Revised contract value: AED 77,250.00 without VAT.', 'For the Purchaser: Nadim Sayegh      For the Vendor: Ivana Petrova'),
  D('Goods received.docx', { b: 'GOODS RECEIVED NOTE' }, 'GRN 5512', '24 June 2027', 'Our contract HW-0193, vendor Alpine Pumps FZCO', [['Description', 'Ordered', 'Received', 'Rejected'], ['Booster pump BP-75', '6', '6', '0'], ['Control panel', '4', '4', '0'], ['Valve DN80', '30', '30', '0']], 'Checked by: Omar Lutfi, store'),
  D('Tax invoice.docx', 'Alpine Pumps FZCO', 'Jebel Ali Free Zone, TRN 100298765400003', { b: 'TAX INVOICE' }, [['Invoice no.', 'AP-2027-311'], ['Date', '29/06/2027'], ['Due', '13/08/2027'], ['Your ref.', 'HW-0193, variation 1']], 'To: Harbour Water LLC', [['Description', 'Qty', 'Rate', 'Amount AED'], ['Booster pump BP-75', '6', '8,450.00', '50,700.00'], ['Control panel', '4', '3,900.00', '15,600.00'], ['Valve DN80', '30', '215.00', '6,450.00'], ['Site commissioning', '1', '4,500.00', '4,500.00'], ['Subtotal', '', '', '77,250.00'], ['VAT 5%', '', '', '3,862.50'], ['Total', '', '', '81,112.50'], ['Less 10% retention', '', '', '-7,725.00'], ['Payable now', '', '', '73,387.50']], 'Bank: Gulf Bank, IBAN AE12 0340 0000 1234 5678 901'),
];
F.cloudService = () => [
  T('agreement.txt', 'SERVICE AGREEMENT SA/2027/07\nDate: 1 February 2027\n\nClient: Palm Clinics Group LLC\nProvider: Nimbus Hosting DMCC\n\n1. The Provider hosts the booking system of the Client from 1 March 2027 to 29 February 2028.\n2. The fee is USD 2,150 a month. Setup is charged once: USD 3,000.\n3. The Provider sends an invoice at the end of each quarter. The Client pays within 14 days.\n4. If the system is down for more than 4 hours in a month, the Client gets 10% of the monthly fee back.\n5. Either party may end the agreement with 60 days notice.\n'),
  T('invoice Q1.txt', 'Nimbus Hosting DMCC\nINVOICE NH-1187\nDate: 31 May 2027\nPayment due: 14 June 2027\n\nBill to: Palm Clinics Group LLC\nAgreement: SA/2027/07\n\nHosting, March to May 2027: 3 months x USD 2,150 = USD 6,450\nSetup, one time: USD 3,000\nTotal: USD 9,450\n'),
];
F.arMaint = () => [
  D('عقد الصيانة.docx', { b: 'عقد صيانة مصاعد' }, 'رقم: ص-118/2027', 'أبرم هذا العقد يوم 4 يناير 2027 بين:', 'شركة أبراج الواحة العقارية، ويشار إليها بـ "المالك"', 'وشركة المصعد الآمن للصيانة، ويشار إليها بـ "المقاول"', 'أولاً: يقوم المقاول بصيانة 8 مصاعد في برج الواحة لمدة سنة تبدأ في 15 يناير 2027 وتنتهي في 14 يناير 2028.', 'ثانياً: أجرة صيانة المصعد الواحد 650 درهماً في الشهر، أي 5,200 درهم شهرياً لجميع المصاعد.', 'ثالثاً: تضاف ضريبة القيمة المضافة 5% على كل فاتورة.', 'رابعاً: يدفع المالك خلال 20 يوماً من تاريخ الفاتورة.', 'خامساً: لا يجوز للمقاول التنازل عن العقد للغير دون موافقة المالك الخطية.', 'توقيع المالك: ....................    توقيع المقاول: ....................'),
  D('فاتورة فبراير.docx', 'شركة المصعد الآمن للصيانة', { b: 'فاتورة ضريبية رقم 2071' }, 'التاريخ: 28 فبراير 2027', 'تستحق في: 20 مارس 2027', 'إلى: شركة أبراج الواحة العقارية', 'العقد رقم ص-118/2027', [['البيان', 'العدد', 'سعر الشهر', 'الإجمالي'], ['صيانة مصعد عن شهر فبراير', '8', '650', '5,200'], ['المجموع', '', '', '5,200'], ['الضريبة 5%', '', '', '260'], ['الإجمالي المستحق', '', '', '5,460']]),
];
F.partBill = () => [
  D('Contract.docx', { b: 'Contract for interior works' }, 'Contract no. IW-40', 'dated 8 March 2027', 'Client: Olive Bistro LLC', 'Contractor: Form and Light Interiors LLC', '1. The Contractor builds the interior of the restaurant for a lump sum of AED 186,000 (one hundred and eighty-six thousand dirhams) plus 5% VAT.', '2. Payment plan:', [['Stage', 'When', 'Share', 'Amount, AED'], ['1', 'Signing of the contract', '30%', '55,800'], ['2', 'Walls and floor are ready', '40%', '74,400'], ['3', 'Handover', '25%', '46,500'], ['4', 'One year after the handover', '5%', '9,300']], '3. The Contractor hands over the restaurant not later than 15 July 2027.', '4. Penalty for each week of delay: 1% of the price, but not more than 5%.', '5. Warranty: 12 months from the handover.'),
  D('Record of work.docx', { b: 'Record of completed work' }, 'Stage 2, contract IW-40', '20 May 2027', 'The walls and the floor are ready. The Client accepts the work of stage 2 without remarks.', 'The work of stage 1 was accepted on 2 April 2027.', 'Client: Mira Santos       Contractor: Fadi Khoury'),
  D('Invoice.docx', { b: 'INVOICE' }, 'Form and Light Interiors LLC', 'No. 0231 of 21 May 2027', 'Client: Olive Bistro LLC', 'For: stage 2 of contract IW-40, 40% of the price', [['Work', 'Amount'], ['Stage 2: walls and floor', '74,400.00'], ['VAT 5%', '3,720.00'], ['To pay', '78,120.00']]),
];
F.bilNda = () => [
  D('Contract EN-AR.docx', { b: 'Consultancy contract' }, { b: 'عقد استشارات' }, [['English', 'العربية'],
    ['Contract No. CN-88 dated 10 June 2027 between Cedar Schools LLC (the Client) and Dr. Hala Mansour (the Consultant).', 'العقد رقم CN-88 المؤرخ 10 يونيو 2027 بين شركة مدارس الأرز ذ.م.م (العميل) والدكتورة هالة منصور (المستشار).'],
    ['1. The Consultant prepares a study plan for three schools.', '1. يعد المستشار خطة دراسية لثلاث مدارس.'],
    ['2. The fee is AED 48,000 (forty-eight thousand). It is paid in three equal parts of AED 16,000.', '2. الأتعاب 48,000 درهم (ثمانية وأربعون ألفاً)، وتدفع على ثلاث دفعات متساوية قيمة كل منها 16,000 درهم.'],
    ['3. Neither party may give the documents to other persons without written consent.', '3. لا يحق لأي من الطرفين إعطاء المستندات لأشخاص آخرين دون موافقة خطية.'],
    ['4. The Consultant delivers the plan by 1 September 2027.', '4. يسلم المستشار الخطة في موعد أقصاه 1 سبتمبر 2027.'],
    ['5. The Client can end the contract at any time with two weeks notice.', '5. للعميل الحق في إنهاء العقد في أي وقت بإشعار مدته أسبوعان.'],
    ['6. In case of a dispute the English text prevails.', '6. في حال النزاع يعتمد النص الإنجليزي.']],
    'Client / العميل: ____________', 'Consultant / المستشار: ____________'),
  D('Payment schedule.docx', { b: 'Payment schedule' }, 'Annex A to contract CN-88', [['Part', 'Date', 'AED'], ['First', '15 June 2027', '16,000'], ['Second', '1 August 2027', '16,000'], ['Third', '10 September 2027', '16,000'], ['', 'Total', '48,000']]),
];
F.bilSupply = () => [
  D('Bilingual.docx', { b: 'SALE CONTRACT / عقد بيع' }, 'No. S-2027/61 رقم', 'Article 1 - Subject', 'The Seller sells 40 air conditioners to the Buyer.', 'المادة 1 - الموضوع', 'يبيع البائع للمشتري 40 مكيف هواء.', 'Article 2 - Price', 'The total price is SAR 92,000. The price includes VAT and delivery.', 'المادة 2 - السعر', 'السعر الإجمالي 92,000 ريال. السعر شامل ضريبة القيمة المضافة والتوصيل.', 'Article 3 - Payment', 'The Buyer pays 40% when he signs and 60% within 7 days after delivery.', 'المادة 3 - الدفع', 'يدفع المشتري 40% عند التوقيع و60% خلال 7 أيام بعد التسليم.', 'Article 4 - Delivery', 'The goods are delivered to the warehouse of the Buyer before 5 April 2027.', 'المادة 4 - التسليم', 'تسلم البضاعة في مستودع المشتري قبل 5 أبريل 2027.', 'Article 5 - Warranty', 'The Seller repairs defects free of charge for 2 years.', 'المادة 5 - الضمان', 'يصلح البائع العيوب مجاناً لمدة سنتين.', 'Article 6', 'Nothing in this contract may be changed by word of mouth.', 'المادة 6', 'لا يجوز تعديل أي شيء في هذا العقد شفوياً.'),
  D('Price list.docx', { b: 'جدول الأسعار / Price table' }, 'العقد S-2027/61', [['الصنف Item', 'العدد Qty', 'سعر الوحدة Unit price', 'المجموع Total'], ['مكيف 1.5 طن / Air conditioner 1.5 t', '25', '2,000', '50,000'], ['مكيف 2 طن / Air conditioner 2 t', '15', '2,800', '42,000'], ['الإجمالي شامل الضريبة / Total incl. VAT', '40', '', '92,000']]),
];
F.camp = () => [
  D('Decree.docx', 'GREEN VALLEY SCHOOL', { b: 'Decree of the principal' }, 'No. 57 / 2027', '12 April 2027', 'Summer language camp', { b: 'I decide:' }, '1) The school runs a language camp in Ras Al Khaimah between 4 and 10 July 2027.', '2) Fourteen pupils of grades 8 and 9 go to the camp. The list is in the annex.', '3) Teachers Lena Fischer and Adam Reyes go with the group.', '4) The school pays AED 1,250 for each pupil, AED 17,500 altogether. The parents pay for the insurance.', '5) Ms Fischer reports about the camp before 20 July 2027.', 'Principal: Sofia Marin'),
  D('Annex list.docx', { b: 'Annex to decree No. 57 / 2027' }, 'Pupils who go to the camp', [['Grade 8', '', ''], ['1', 'Aya Haddad', '8A'], ['2', 'Ben Carter', '8A'], ['3', 'Chen Li', '8B'], ['4', 'Daria Novak', '8B'], ['5', 'Emil Berg', '8B'], ['6', 'Farah Aziz', '8C'], ['Grade 9', '', ''], ['7', 'Gita Rao', '9A'], ['8', 'Hugo Lind', '9A'], ['9', 'Iman Saleh', '9A'], ['10', 'Jana Weiss', '9B'], ['11', 'Karim Nour', '9B'], ['12', 'Lucy Hart', '9B'], ['13', 'Mona Diab', '9C'], ['14', 'Noah Stein', '9C']]),
  T('insurance.csv', 'No,Surname,First name,Class,Policy\n1,Haddad,Aya,8A,P-501\n2,Carter,Ben,8A,P-502\n3,Li,Chen,8B,P-503\n4,Novak,Daria,8B,P-504\n5,Berg,Emil,8B,P-505\n6,Aziz,Farah,8C,P-506\n7,Rao,Gita,9A,P-507\n8,Lind,Hugo,9A,P-508\n9,Saleh,Iman,9A,P-509\n10,Weiss,Jana,9B,P-510\n11,Nour,Karim,9B,P-511\n12,Hart,Lucy,9B,P-512\n13,Diab,Mona,9C,P-513\n14,Stein,Noah,9C,P-514\n'),
];
F.arBonus = () => [
  D('قرار مكافآت.docx', 'شركة الساحل للتجزئة', { b: 'قرار إداري رقم 73' }, 'التاريخ: 5 ديسمبر 2027', 'الموضوع: مكافآت نهاية العام', 'بناءً على تقييم الأداء السنوي تقرر ما يلي:', '1. منح تسعة موظفين مكافأة نهاية العام وفق الجدول.', [['م', 'الاسم', 'القسم', 'المكافأة (درهم)'], ['1', 'خالد المنصوري', 'المبيعات', '4,000'], ['2', 'سارة الكعبي', 'المبيعات', '4,000'], ['3', 'راشد النعيمي', 'المبيعات', '3,500'], ['4', 'أمل الشامسي', 'المخازن', '3,000'], ['5', 'حسن البلوشي', 'المخازن', '3,000'], ['6', 'ليلى المهيري', 'المخازن', '2,500'], ['7', 'يوسف الظاهري', 'المحاسبة', '3,500'], ['8', 'نوف السويدي', 'المحاسبة', '3,500'], ['9', 'ماجد الحمادي', 'المحاسبة', '3,000'], ['', 'المجموع', '', '30,000']], '2. تصرف المكافآت مع راتب شهر ديسمبر بمبلغ إجمالي 30,000 درهم.', '3. على إدارة الموارد البشرية تنفيذ هذا القرار.', 'المدير العام: طارق الفلاسي'),
];
F.shifts = () => [
  D('Order.docx', { b: 'ORDER' }, 'No. 9-K', 'of 2 August 2027', 'about work on public holidays', '1. 6 technicians work on 15 and 16 August 2027 (list below).', '2. They get double pay: AED 90 an hour, 8 hours a day.', '3. The total amount is AED 8,640.', [['Technician', 'Days', 'Hours', 'Rate', 'Pay'], ['Ahmed Zaki', '2', '16', '90', '1,440'], ['Bilal Omar', '2', '16', '90', '1,440'], ['Carlo Rossi', '2', '16', '90', '1,440'], ['Deepak Nair', '2', '16', '90', '1,440'], ['Elias Haber', '2', '16', '90', '1,440'], ['Fuad Amin', '2', '16', '90', '1,440'], ['Total', '12', '96', '', '8,640']], 'Head of Operations                         Greta Olsen'),
];
F.printer = () => [
  D('Procurement rules.docx', { b: 'Procurement rules of the Foundation' }, { b: 'Who approves' }, 'Purchases up to AED 15,000 are approved by the head of the programme.', 'Purchases over AED 15,000 and up to AED 90,000 are approved by the Finance Director.', 'Everything above AED 90,000 goes to the Board of Trustees.', { b: 'Offers' }, 'For purchases over AED 10,000 the buyer asks for not less than three offers and takes the cheapest one, or explains another choice.', { b: 'Payments' }, 'The Foundation does not pay more than 40% in advance.', 'The Foundation pays invoices within 30 days.'),
  D('Memo.docx', { b: 'MEMO' }, 'To: Finance Director', 'From: Programme "Books for All"', 'Date: 17 February 2027', 'Subject: request to buy 6 printers', 'We need six printers for the libraries. We received these offers:', [['Company', 'Offer', 'Price without VAT', 'Warranty', 'Delivery'], ['Office Point LLC', 'OP-771', 'AED 23,400', '24 months', '10 days'], ['Print House Est.', '2027/36', 'AED 24,900', '12 months', '5 days'], ['Digital Corner FZE', 'DC-05-19', 'AED 26,100', '36 months', '14 days']], 'We suggest to buy from Office Point LLC. It is the cheapest offer.', 'Prepared by: Noor Jaber', 'Approved: Victor Hale, Finance Director'),
  D('Offer OP-771.docx', 'Office Point LLC', { b: 'OFFER OP-771' }, '11 February 2027', [['Printer LX-300', '6 pcs', 'AED 3,900', 'AED 23,400']], 'Without VAT. Delivery in 10 days. Warranty 24 months. Payment 30% in advance, the rest in 30 days.'),
  D('Offer Print House.docx', 'Print House Est.', 'Offer 2027/36', 'Date: 12 February 2027', '6 printers M-52 at AED 4,150 each: AED 24,900 without VAT.', 'Delivery: 5 days. Warranty: 12 months.'),
  D('Offer Digital Corner.docx', 'Digital Corner FZE', 'Our offer DC-05-19 of 13 February 2027', '6 printers Pro-9, price per unit AED 4,350, total AED 26,100, VAT is not included', 'Warranty 36 months, delivery in 14 days'),
];
F.arBuses = () => [
  D('ضوابط الشراء.docx', { b: 'ضوابط الشراء والتعاقد' }, [['قيمة الشراء', 'صاحب الصلاحية', 'عدد العروض'], ['حتى 25,000 درهم', 'مدير الإدارة', '1'], ['أكثر من 25,000 حتى 120,000 درهم', 'نائب الرئيس للشؤون المالية', '3'], ['أكثر من 120,000 درهم', 'رئيس مجلس الإدارة', '5']], 'لا تزيد الدفعة المقدمة على 25% من قيمة العقد.', 'يجب ألا تقل غرامة التأخير عن 0.5% عن كل أسبوع.'),
  D('عقد النقل.docx', { b: 'عقد نقل موظفين' }, 'رقم العقد: ن/204', 'التاريخ: 19 أبريل 2027', 'الطرف الأول: شركة البناء المتين', 'الطرف الثاني: شركة الطريق السريع للنقل', '1. يوفر الطرف الثاني 4 حافلات لنقل الموظفين لمدة 6 أشهر.', '2. القيمة الإجمالية للعقد 96,000 درهم بواقع 4,000 درهم للحافلة في الشهر.', '3. يدفع الطرف الأول 20% مقدماً والباقي على دفعات شهرية متساوية.', '4. غرامة التأخير 1% من القيمة عن كل أسبوع.', 'وقعه عن الطرف الأول: نائب الرئيس للشؤون المالية سامي القاسم'),
  D('محضر فتح العروض.docx', { b: 'محضر فتح العروض' }, '12 أبريل 2027', [['الشركة', 'السعر الإجمالي'], ['شركة الطريق السريع للنقل', '96,000 درهم'], ['مؤسسة الرحلة الآمنة', '102,000 درهم'], ['شركة نجوم المدينة للنقل', '110,400 درهم']], 'أوصت اللجنة بالتعاقد مع شركة الطريق السريع للنقل لأنها الأقل سعراً.'),
];
F.event = () => [
  T('Policy.txt', 'Spending policy\n\n1. A department head can sign contracts up to 50 000 USD.\n2. Contracts from 50 000 to 250 000 USD are signed by the Chief Financial Officer.\n3. The CEO signs all contracts above 250 000 USD.\n4. Every contract above 20 000 USD needs 2 quotes or more.\n5. No prepayment above 50%.\n'),
  D('Contract.docx', { b: 'EVENT CONTRACT EV-12' }, '6 September 2027', 'Customer: Orion Software Inc.', 'Agency: Bright Stage Events LLC', '1. The Agency organises the annual meeting of the Customer for 300 guests on 18 November 2027.', '2. Price:', [['Service', 'USD'], ['Hall and equipment', '28,500'], ['Food, 300 persons x 45', '13,500'], ['Show programme', '9,800'], ['Agency fee 10%', '5,180'], ['Total', '56,980']], '3. 50% is paid before 1 October 2027 and 50% within 10 days after the event.', '4. If the Customer cancels less than 14 days before the event, the prepayment is not returned.', 'Signed for the Customer: Helen Brandt, CFO', 'Signed for the Agency: Peter Novak, Director'),
  D('Quote Bright Stage.docx', { b: 'Quote' }, 'Bright Stage Events LLC, 25 August 2027', 'Annual meeting, 300 guests: hall 28,500, food 13,500, show 9,800, our fee 5,180. In total USD 56,980.'),
  D('Quote Festa.docx', { b: 'Commercial proposal' }, 'Festa Group', '27 August 2027', 'Annual meeting for 300 guests in the Marina hall. Total price USD 61,300.'),
];
F.rentCars = () => [
  D('Order confirmation.docx', { b: 'ORDER CONFIRMATION' }, 'Order 7714-B', 'Date: 2 June 2027', 'Customer: Vista Tours LLC', 'Supplier: Gulf Print and Sign LLC', [['Product', 'Size', 'Pieces', 'Price each', 'Total'], ['Banner', '3 x 1 m', '12', '140.00', '1,680.00'], ['Flag', '90 x 60 cm', '50', '22.00', '1,100.00'], ['Sticker', '10 x 10 cm', '2,000', '0.45', '900.00'], ['Delivery', '', '', '', '120.00'], ['Discount 5% on the goods', '', '', '', '-184.00'], ['Total without VAT', '', '', '', '3,616.00'], ['VAT 5%', '', '', '', '180.80'], ['Total', '', '', '', '3,796.80']], 'Delivery on 14 June 2027. Payment in advance.'),
  D('Invoice.docx', { b: 'Tax Invoice 2027-1406' }, 'Gulf Print and Sign LLC', 'Vista Tours LLC, order 7714-B', 'Invoice date 3 June 2027', [['Product', 'Pieces', 'Price each', 'Total'], ['Banner 3 x 1 m', '12', '140.00', '1,680.00'], ['Flag 90 x 60 cm', '50', '22.00', '1,100.00'], ['Sticker 10 x 10 cm', '2,000', '0.45', '900.00'], ['Delivery', '1', '120.00', '120.00'], ['Discount', '', '', '-184.00'], ['Net amount', '', '', '3,616.00'], ['VAT 5%', '', '', '180.80'], ['Gross amount', '', '', '3,796.80']], 'Please pay before delivery.'),
];
F.twoLetters = () => [
  T('mail 1.txt', 'From: Rita Gomes <rita@bluereef.example>\nTo: Sam Archer\nDate: 9 March 2027\nSubject: Diving equipment, order 3055\n\nDear Sam,\nplease change our order 3055: we need 10 masks and not 8. Is the price for 10 masks still AED 95 each? We would also like delivery on 22 March and not on 18 March.\nBest regards,\nRita\n'),
  T('mail 2.txt', 'From: Sam Archer <sam@deepshop.example>\nTo: Rita Gomes\nDate: 9 March 2027\nSubject: Re: Diving equipment, order 3055\n\nDear Rita,\nno problem, 10 masks at AED 92 each, because it is a round number. Delivery on 22 March is fine.\nSam\n'),
  D('Order 3055.docx', { b: 'Purchase order 3055' }, 'Date: 5 March 2027', 'Buyer: Blue Reef Divers LLC', 'Seller: Deep Shop Trading LLC', [['Article', 'Qty', 'AED', 'Sum'], ['Mask', '8', '95', '760'], ['Fins, pair', '8', '130', '1,040'], ['Wetsuit M', '4', '410', '1,640'], ['Sum', '', '', '3,440']], 'Delivery date: 18 March 2027'),
  D('Invoice.docx', { b: 'INVOICE 90412' }, 'Deep Shop Trading LLC', '22 March 2027', 'Buyer: Blue Reef Divers LLC. Order: 3055 with changes of 9 March', [['Article', 'Qty', 'AED', 'Sum'], ['Mask', '10', '92', '920'], ['Fins, pair', '8', '130', '1,040'], ['Wetsuit M', '4', '410', '1,640'], ['Sum', '', '', '3,600']]),
];
F.gym = () => [
  D('Agreement.docx', { b: 'EQUIPMENT MAINTENANCE AGREEMENT' }, 'Agreement number: MA-88/27', 'Dated 14 March 2027', 'Between Pulse Fitness LLC ("the Client") and Iron Care Technical Services LLC ("the Contractor").', { b: '1. Services' }, 'The Contractor services 45 machines in three clubs, four times a year.', { b: '2. Fees' }, 'The annual fee is AED 54,000 (fifty-four thousand dirhams), VAT is added. It is paid in four quarterly instalments of AED 13,500.', { b: '3. Response' }, 'The Contractor answers a call within 24 hours. Urgent repairs are finished within 3 working days.', { b: '4. Term' }, 'The agreement starts on 1 April 2027 and ends on 31 March 2028.', { b: '5. Termination' }, 'Either party may end the agreement with 60 days notice.', 'Annex A: list of machines'),
  D('Annex A.docx', { b: 'Annex A to agreement MA-88/27' }, 'List of machines', [['Club', 'Machine', 'Units'], ['Marina', 'Treadmill', '12'], ['Marina', 'Bike', '8'], ['Downtown', 'Treadmill', '10'], ['Downtown', 'Rowing machine', '5'], ['Airport Road', 'Bike', '10'], ['', 'Total', '45']]),
  D('Invoice Q2.docx', { b: 'TAX INVOICE' }, 'Iron Care Technical Services LLC', 'Invoice no. IC-4410', 'Invoice date: 2 April 2027', 'Bill to: Pulse Fitness LLC', 'Agreement: MA-88/27', [['Description', 'Amount (AED)'], ['Maintenance fee, April to June 2027', '13,500.00'], ['VAT 5%', '675.00'], ['Total payable', '14,175.00']], 'Payment within 30 days.'),
];
F.school = () => [
  D('عقد التوريد.docx', { b: 'عقد توريد أثاث مدرسي' }, 'رقم العقد: م د/118/2027', 'حرر في الشارقة بتاريخ 5 مايو 2027', 'بين كل من:', 'مدرسة الفجر الخاصة، ويشار إليها بالطرف الأول (المشتري)', 'ومصنع الخشب الأنيق ذ.م.م، ويشار إليه بالطرف الثاني (المورد)', 'المادة 1: يورد الطرف الثاني الأثاث المبين في الجدول أدناه.', [['م', 'الصنف', 'العدد', 'سعر الوحدة', 'الإجمالي'], ['1', 'طاولة طالب', '180', '145', '26,100'], ['2', 'كرسي طالب', '180', '80', '14,400'], ['3', 'سبورة بيضاء', '9', '420', '3,780'], ['', 'المجموع', '', '', '44,280'], ['', 'ضريبة القيمة المضافة 5%', '', '', '2,214'], ['', 'الإجمالي شامل الضريبة', '', '', '46,494']], 'المادة 2: قيمة العقد 46,494 درهماً (ستة وأربعون ألفاً وأربعمئة وأربعة وتسعون درهماً) شاملة الضريبة.', 'المادة 3: يتم التوريد خلال 45 يوماً من تاريخ توقيع العقد.', 'المادة 4: يدفع الطرف الأول 25% مقدماً والباقي بعد الاستلام بثلاثين يوماً.', 'المادة 5: مدة الضمان ثلاث سنوات.', 'توقيع الطرف الأول: ____________     توقيع الطرف الثاني: ____________'),
  D('محضر استلام.docx', { b: 'محضر استلام أثاث' }, 'التاريخ: 12 يونيو 2027', 'بموجب عقد التوريد رقم م د/118/2027 تم استلام ما يلي:', [['الصنف', 'الكمية المستلمة', 'الحالة'], ['طاولة طالب', '180', 'سليمة'], ['كرسي طالب', '180', 'سليمة'], ['سبورة بيضاء', '9', 'سليمة']], 'المستلم: عبد الله الكعبي'),
  D('فاتورة.docx', 'مصنع الخشب الأنيق ذ.م.م', { b: 'فاتورة ضريبية رقم 2027/655' }, 'التاريخ: 14 يونيو 2027', 'السادة: مدرسة الفجر الخاصة', 'مرجع: العقد م د/118/2027', [['الصنف', 'الكمية', 'السعر', 'المبلغ'], ['طاولة طالب', '180', '145', '26,100'], ['كرسي طالب', '180', '80', '14,400'], ['سبورة بيضاء', '9', '420', '3,780']], 'المجموع: 44,280 درهم', 'الضريبة 5%: 2,214 درهم', 'المبلغ المستحق: 46,494 درهم'),
];
F.webshop = () => [
  T('Offer.txt', 'Northlight Studio FZE\nOffer NS-2027-031, 9 January 2027\n\nFor: Green Basket Trading LLC\n\nOnline shop, phase 1\n- Design of 12 pages: AED 18,000\n- Programming: AED 42,000\n- Texts and pictures: AED 7,500\n- Training of the staff (2 days): AED 4,500\n\nTotal without VAT: AED 72,000\nVAT 5%: AED 3,600\nTotal: AED 75,600\n\nThe work takes 10 weeks. The offer is valid for 45 days.\n'),
  D('Contract.docx', { b: 'CONTRACT FOR AN ONLINE SHOP' }, 'No. GB-0127 of 25 January 2027', 'Customer: Green Basket Trading LLC', 'Contractor: Northlight Studio FZE', '1. The Contractor builds the online shop as described in the offer NS-2027-031.', '2. The price is AED 72,000 plus 5% VAT.', '3. Payment:', [['Milestone', 'Part', 'Amount, AED'], ['Design is approved', '30%', '21,600'], ['Shop is online', '50%', '36,000'], ['Training is finished', '20%', '14,400'], ['Total', '100%', '72,000']], '4. The work is finished 10 weeks after the first payment.', '5. The Contractor repairs mistakes free of charge for 6 months.', '6. If the Contractor is late, it pays 1% of the price for each week, but not more than 10%.', 'Customer                                 Contractor', '____________________        ____________________'),
];
F.warehouse = () => [
  D('Tenancy contract.docx', { b: 'TENANCY CONTRACT / عقد إيجار' }, 'Contract No. / رقم العقد: T-5512', [['Landlord: Al Waha Properties LLC', 'المؤجر: شركة الواحة للعقارات ذ.م.م'], ['Tenant: Sigma Labs FZ-LLC', 'المستأجر: سيجما لابز ش.م.ح'], ['1. The Landlord leases to the Tenant warehouse no. 14 with an area of 620 square metres.', '1. يؤجر المؤجر للمستأجر المستودع رقم 14 بمساحة 620 متراً مربعاً.'], ['2. The yearly rent is AED 186,000, paid in 4 cheques.', '2. الإيجار السنوي 186,000 درهم يدفع على 4 شيكات.'], ['3. The lease starts on 1 June 2027 and ends on 31 May 2028.', '3. يبدأ الإيجار في 1 يونيو 2027 وينتهي في 31 مايو 2028.'], ['4. The Tenant pays a deposit of AED 18,600, which is returned within 30 days after the end of the lease.', '4. يدفع المستأجر تأميناً قدره 18,600 درهم ويعاد خلال 30 يوماً بعد انتهاء الإيجار.'], ['5. The Tenant may not sublet the warehouse without the written consent of the Landlord.', '5. لا يجوز للمستأجر تأجير المستودع من الباطن دون موافقة خطية من المؤجر.'], ['6. Repairs of the roof and the walls are done by the Landlord.', '6. يتولى المؤجر إصلاح السقف والجدران.']]),
  D('Cheques.docx', { b: 'List of cheques for contract T-5512' }, [['Cheque', 'Date', 'Amount'], ['000451', '1 June 2027', '46,500'], ['000452', '1 September 2027', '46,500'], ['000453', '1 December 2027', '46,500'], ['000454', '1 March 2028', '46,500']], 'Deposit: cheque 000455, AED 18,600'),
];
F.lunch = () => [
  D('Purchase order.docx', { b: 'Purchase Order' }, [['PO number', '2027-0612'], ['Date', '6 October 2027'], ['Supplier', 'Olive Branch Catering LLC'], ['Buyer', 'Crescent Training Institute'], ['Delivery address', 'Institute, building 3, floor 2']], [['Line', 'What', 'How many', 'Unit price AED', 'Line total AED'], ['10', 'Lunch box, vegetarian', '35', '32.00', '1,120.00'], ['20', 'Lunch box, chicken', '65', '36.00', '2,340.00'], ['30', 'Water 0.5 l', '200', '1.25', '250.00'], ['', 'Discount 5%', '', '', '-185.50'], ['', 'Net', '', '', '3,524.50'], ['', 'VAT 5%', '', '', '176.23'], ['', 'To pay', '', '', '3,700.73']], 'Deliver on 20 October 2027 before 12:00.', 'Payment: 14 days after the invoice.'),
  D('Delivery note.docx', { b: 'Delivery note 3308' }, 'Olive Branch Catering LLC', '20 October 2027, 11:35', 'Order: 2027-0612', [['Item', 'Quantity'], ['Lunch box, vegetarian', '35'], ['Lunch box, chicken', '65'], ['Water 0.5 l', '200']], 'Received by: Salma Idris'),
  D('Invoice.docx', { b: 'Invoice' }, 'Olive Branch Catering LLC', 'No. OB/2027/918 of 21 October 2027', 'For: Crescent Training Institute', 'PO 2027-0612, delivery note 3308', [['Item', 'Quantity', 'Price', 'Amount'], ['Lunch box, vegetarian', '35', '32.00', '1,120.00'], ['Lunch box, chicken', '65', '36.00', '2,340.00'], ['Water 0.5 l', '200', '1.25', '250.00'], ['Subtotal', '', '', '3,710.00'], ['Discount 5%', '', '', '-185.50'], ['VAT 5%', '', '', '176.23'], ['Total', '', '', '3,700.73']], 'Due date: 4 November 2027'),
];
F.course = () => [
  D('Training contract.docx', { b: 'TRAINING CONTRACT' }, 'Contract TC-219 of 11 February 2027', 'Harbour Bank PJSC (the Client) and Skill Bridge Consultancy LLC (the Trainer) agree:', '1. The Trainer gives the course "Safe work with data" to 14 employees of the Client.', '2. The course has 5 days of 6 hours, 30 hours in total, from 7 to 11 March 2027.', '3. The Client pays AED 1,450 for each employee, together AED 20,300. Training is free of VAT.', '4. If an employee does not come, the fee for this employee is not returned.', '5. The names of the employees are in the annex.', 'Client: ______________   Trainer: ______________', { b: 'Annex' }, [['No.', 'Name', 'Department'], ['1', 'Adel Mansour', 'IT'], ['2', 'Beatriz Lopes', 'IT'], ['3', 'Charles Otieno', 'Risk'], ['4', 'Dalia Haddad', 'Risk'], ['5', 'Emre Yildiz', 'Risk'], ['6', 'Farah Aziz', 'Payments'], ['7', 'George Nassar', 'Payments'], ['8', 'Hind Saleh', 'Payments'], ['9', 'Ivan Horvat', 'Payments'], ['10', 'Jana Khoury', 'Legal'], ['11', 'Karim Daher', 'Legal'], ['12', 'Lina Wolf', 'Audit'], ['13', 'Maya Rao', 'Audit'], ['14', 'Nabil Sharif', 'Audit']]),
  T('attendance.csv', 'No,Name,Mon,Tue,Wed,Thu,Fri\n1,Adel Mansour,x,x,x,x,x\n2,Beatriz Lopes,x,x,x,x,x\n3,Charles Otieno,x,x,-,x,x\n4,Dalia Haddad,x,x,x,x,x\n5,Emre Yildiz,x,x,x,x,x\n6,Farah Aziz,x,x,x,x,x\n7,George Nassar,x,x,x,x,x\n8,Hind Saleh,x,-,x,x,x\n9,Ivan Horvat,x,x,x,x,x\n10,Jana Khoury,x,x,x,x,x\n11,Karim Daher,x,x,x,x,x\n12,Lina Wolf,x,x,x,x,x\n13,Maya Rao,x,x,x,x,x\n14,Nabil Sharif,x,x,x,x,x\n'),
  D('Invoice.docx', { b: 'INVOICE SB-77' }, 'Skill Bridge Consultancy LLC', '14 March 2027', 'Client: Harbour Bank PJSC', 'Course "Safe work with data", 7 to 11 March 2027, contract TC-219', '14 participants x AED 1,450 = AED 20,300', 'Please pay by 13 April 2027.'),
];
F.approve = () => [
  D('Authority.docx', { b: 'Delegation of authority' }, 'Valid from 1 January 2027', [['Contract value (AED)', 'Signed by', 'Quotations needed'], ['0 to 30,000', 'Section Head', '1'], ['30,001 to 150,000', 'Department Director', '3'], ['150,001 to 1,000,000', 'Deputy CEO', '3'], ['Above 1,000,000', 'CEO', 'Tender']], 'Advance payments must not be more than 20% of the contract value.', 'The warranty for equipment is not shorter than 24 months.', 'The payment term is 30 days or more.'),
  D('Contract.docx', { b: 'CONTRACT PC-3302' }, '18 May 2027', 'Buyer: Metro Archive Authority', 'Supplier: Scan House LLC', '1. The Supplier delivers and installs 4 book scanners BS-900.', '2. Price: AED 128,000 without VAT (AED 134,400 with VAT).', '3. Advance: 15% after signature. The rest is paid 45 days after acceptance.', '4. Delivery and installation: 8 weeks.', '5. Warranty: 36 months.', 'For the Buyer: Omar Al Falasi, Department Director', 'For the Supplier: Lea Fischer, Managing Director'),
  D('Offer Scan House.docx', 'Scan House LLC', { b: 'Quotation SH-117' }, 'Date: 26 April 2027', [['Item', 'Qty', 'Unit price', 'Total'], ['Book scanner BS-900', '4', '30,500', '122,000'], ['Installation', '1', '6,000', '6,000'], ['Total without VAT', '', '', '128,000']], 'Warranty 36 months, delivery 8 weeks.'),
  D('Offer Paperless.docx', 'Paperless Systems FZE', { b: 'Quotation 0427-9' }, 'Date: 28 April 2027', 'Four book scanners with installation: AED 139,500 without VAT.', 'Warranty 24 months.'),
  D('Offer Archivio.docx', 'Archivio Trading LLC', { b: 'Our offer' }, '29 April 2027', '4 scanners incl. installation AED 131,250, VAT not included. Delivery 12 weeks. Warranty 24 months.'),
];
F.arService = () => [
  D('عقد خدمات.docx', { b: 'عقد خدمات نظافة' }, 'عقد رقم 77/ن/2027', 'التاريخ: 20 يناير 2027', 'العميل: مجمع الريان الطبي', 'مقدم الخدمة: شركة اللمعة للتنظيف', '1. يقدم مقدم الخدمة 9 عمال نظافة يومياً عدا الجمعة.', '2. قيمة العقد الشهرية 27,000 درهم، أي 3,000 درهم لكل عامل، وقيمته السنوية 324,000 درهم.', '3. مدة العقد سنة واحدة تبدأ في 1 فبراير 2027 وتنتهي في 31 يناير 2028.', '4. يسدد العميل الفاتورة خلال 30 يوماً من استلامها.', '5. يحق لأي من الطرفين إنهاء العقد بإشعار مدته 60 يوماً.', '6. إذا غاب عامل يخصم 120 درهماً عن كل يوم.'),
  D('كشف العمال.docx', { b: 'كشف بأسماء العمال' }, 'ملحق للعقد 77/ن/2027', [['م', 'الاسم', 'رقم الهوية'], ['1', 'راجو كومار', '784-1990-1111111-1'], ['2', 'سمير حسن', '784-1991-2222222-2'], ['3', 'جوزيف أوكو', '784-1988-3333333-3'], ['4', 'أنور علي', '784-1993-4444444-4'], ['5', 'بيتر ماثيو', '784-1989-5555555-5'], ['6', 'فيصل خان', '784-1995-6666666-6'], ['7', 'نواز شريف الدين', '784-1992-7777777-7'], ['8', 'محمد إقبال', '784-1994-8888888-8'], ['9', 'سونيل راي', '784-1996-9999999-9']]),
  D('فاتورة فبراير.docx', { b: 'فاتورة' }, 'شركة اللمعة للتنظيف', 'رقم الفاتورة 0207', 'التاريخ 1 مارس 2027', 'إلى مجمع الريان الطبي', 'عن خدمات النظافة لشهر فبراير 2027 حسب العقد 77/ن/2027', 'القيمة: 27,000 درهم', 'خصم غياب يومين: 240 درهماً', 'الصافي: 26,760 درهماً', 'تستحق في 31 مارس 2027'),
];
F.laptopOrder = () => [
  D('PO 4500019.docx', { b: 'PURCHASE ORDER 4500019' }, 'Date 03.08.2027', 'Vendor: Desert Tech Computers LLC', 'Ship to: Aurora Insurance PSC, Abu Dhabi', [['Pos', 'Material', 'Order qty', 'Price per unit', 'Net value'], ['1', 'Laptop 14"', '25 EA', '3,480.00', '87,000.00'], ['2', 'Docking station', '25 EA', '610.00', '15,250.00'], ['3', 'Bag', '25 EA', '95.00', '2,375.00']], 'Total net value excl. tax AED 104,625.00', 'Delivery date: 24.08.2027', 'Terms of payment: 60 days net'),
  D('Order confirmation.docx', 'Desert Tech Computers LLC', { b: 'Order confirmation' }, 'Your order 4500019 of 03.08.2027', 'We confirm:', [['Article', 'Pieces', 'Price', 'Sum'], ['Laptop 14"', '25', '3,480.00', '87,000.00'], ['Docking station', '25', '610.00', '15,250.00'], ['Bag', '25', '95.00', '2,375.00']], 'Sum AED 104,625.00, plus 5% VAT AED 5,231.25, together AED 109,856.25', 'We deliver on 24.08.2027. Payment within 60 days.'),
  T('mail.txt', 'From: sales@deserttech.example\nTo: purchasing@aurora.example\nDate: 10 August 2027\nSubject: PO 4500019\n\nDear Ms Hanna,\n\nthe docking stations come one week later, on 31 August 2027. The laptops and the bags come on 24 August 2027 as agreed.\n\nBest regards\nTariq\n'),
];
F.survey = () => [
  D('Service order.docx', { b: 'SERVICE ORDER' }, 'Order: SO-61-B', 'Date: 9 June 2027', 'From: Coastal Roads Authority', 'To: Meridian Survey Consultants', 'Please carry out a traffic count at 16 junctions.', 'Fee: USD 1,150 for each junction, USD 18,400 altogether.', 'Travel costs are included.', 'Start: 21 June 2027. Report: not later than 30 July 2027.', 'We pay 40% (USD 7,360) after the count and 60% (USD 11,040) after the report.', 'Approved: Head of Planning, Rana Tawil'),
  D('Report.docx', { b: 'TRAFFIC COUNT, FINAL REPORT' }, 'Meridian Survey Consultants', '26 July 2027', 'Order SO-61-B', 'We counted the traffic at 16 junctions between 21 June and 9 July 2027.', [['Junction', 'Vehicles per day'], ['J1 to J8', '41,200'], ['J9 to J16', '37,950']], 'The two busiest junctions need new signals.'),
  D('Invoice 2.docx', { b: 'Invoice MS-2027-58' }, 'Meridian Survey Consultants', '28 July 2027', 'Coastal Roads Authority, order SO-61-B', 'Second payment, 60% of USD 18,400: USD 11,040', 'Payable within 30 days, by 27 August 2027'),
];
F.donation = () => [
  D('Grant agreement.docx', { b: 'GRANT AGREEMENT' }, 'Ref: GA/2027/19', '30 March 2027', 'The Donor: Blue Palm Foundation', 'The Grantee: Reading Rooms Association', '1. The Donor gives the Grantee EUR 60,000 for 5 reading rooms in rural schools.', '2. The money is paid in two parts: EUR 36,000 within 15 days after signature and EUR 24,000 after the interim report.', '3. The interim report is due on 30 September 2027, the final report on 31 March 2028.', '4. The Grantee keeps the receipts for five years.', '5. Money that is not used is returned within 60 days after the final report.', { b: 'Budget' }, [['Cost', 'EUR'], ['Books', '27,500'], ['Shelves and furniture', '18,000'], ['Teacher training', '9,000'], ['Administration', '5,500'], ['All costs', '60,000']]),
  D('Interim report.docx', { b: 'Interim report' }, 'Grant GA/2027/19', 'Reading Rooms Association, 28 September 2027', 'Three of the five rooms are open. We spent EUR 33,400 of the first part.', [['Cost', 'Budget', 'Spent', 'Left'], ['Books', '27,500', '17,200', '10,300'], ['Shelves and furniture', '18,000', '10,900', '7,100'], ['Teacher training', '9,000', '3,000', '6,000'], ['Administration', '5,500', '2,300', '3,200'], ['Total', '60,000', '33,400', '26,600']], 'We ask for the second part of EUR 24,000.'),
];
F.secrecy = () => [
  D('NDA.docx', { b: 'اتفاقية عدم إفصاح - NON-DISCLOSURE AGREEMENT' }, 'NDA-0071', 'Date: 7 July 2027 / التاريخ: 7 يوليو 2027', '1. Each party keeps the information of the other party secret for five years.', '1. يحافظ كل طرف على سرية معلومات الطرف الآخر لمدة خمس سنوات.', '2. No copies are made without a written permission.', '2. لا يجوز عمل نسخ دون إذن خطي.', '3. Neither party is liable for information that was public before.', '3. لا يسأل أي من الطرفين عن معلومات كانت معلنة من قبل.', '4. A party that breaks this agreement pays AED 100,000.', '4. يدفع الطرف المخالف لهذه الاتفاقية مبلغ 100,000 درهم.', '5. Documents are returned within ten days on request.', '5. تعاد المستندات خلال عشرة أيام عند الطلب.', 'Signed for Falcon Robotics LLC / عن شركة فالكون روبوتكس: ________', 'Signed for Amber Finance DIFC Ltd / عن شركة أمبر فاينانس: ________'),
  T('mail.txt', 'From: legal@falcon.example\nTo: office@amber.example\nDate: 7 July 2027\nSubject: NDA-0071\n\nHello,\nplease find the agreement NDA-0071 for signature. The term of secrecy is five years, as we discussed.\nRegards, Mona\n'),
];
F.clinic = () => [
  D('Supply agreement.docx', { b: 'SUPPLY AGREEMENT' }, [['Agreement ref.', 'MSA/2027/044'], ['Effective date', '15 February 2027'], ['Purchaser', 'Cedar Valley Clinic LLC'], ['Supplier', 'Medline Gulf Trading LLC']], { b: '1. Subject' }, 'The Supplier shall supply the medical furniture listed in Schedule 1.', { b: '2. Price' }, 'The total price is AED 87,150.00 (eighty-seven thousand one hundred fifty dirhams) including VAT at 5%.', { b: '3. Delivery' }, 'Delivery shall take place no later than 20 March 2027 at the clinic.', { b: '4. Payment' }, 'Thirty per cent (30%) of the price is payable upon signature. The remaining seventy per cent (70%) is payable within 30 days of delivery.', { b: '5. Warranty' }, 'The Supplier warrants the goods for a period of twenty-four (24) months from delivery.', { b: '6. Delay' }, 'For each day of delay the Supplier pays 0.2% of the price, up to a maximum of 10%.', { b: '7. Law' }, 'This agreement is governed by the laws of the United Arab Emirates.', { b: 'Schedule 1' }, [['Item', 'Description', 'Quantity', 'Unit price', 'Amount'], ['1', 'Examination couch', '6', '4,500.00', '27,000.00'], ['2', 'Doctor stool', '10', '650.00', '6,500.00'], ['3', 'Medicine cabinet', '5', '2,900.00', '14,500.00'], ['4', 'Waiting room chair', '70', '500.00', '35,000.00'], ['', '', '', 'Subtotal', '83,000.00'], ['', '', '', 'VAT 5%', '4,150.00'], ['', '', '', 'Total', '87,150.00']], 'For the Purchaser: ______________ Date: __________', 'For the Supplier: ______________ Date: __________'),
  D('Advance invoice.docx', 'Medline Gulf Trading LLC', { b: 'ADVANCE PAYMENT INVOICE' }, 'Number: MG-ADV-0092', 'Date: 16 February 2027', 'Customer: Cedar Valley Clinic LLC', 'Reference: Agreement MSA/2027/044', [['Description', 'Amount AED'], ['30% advance on contract value of AED 87,150.00', '26,145.00']], 'Amount due: AED 26,145.00', 'Due on receipt'),
];
F.mobile = () => [
  D('عرض سعر.docx', 'مؤسسة رواد التقنية', { b: 'عرض سعر رقم 3391' }, 'التاريخ: 2 مارس 2027', 'السادة / مكتبة المعرفة العامة', [['الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'], ['جهاز لوحي 11 بوصة', '40', '1,250', '50,000'], ['حافظة واقية', '40', '75', '3,000'], ['شاحن متعدد', '5', '480', '2,400'], ['', '', 'المجموع', '55,400']], 'الأسعار غير شاملة لضريبة القيمة المضافة 5%.', 'مدة التوريد: 14 يوماً من تاريخ أمر الشراء.', 'العرض ساري حتى 2 أبريل 2027.'),
  D('أمر شراء.docx', { b: 'أمر شراء' }, 'رقم أمر الشراء: LIB-204', 'التاريخ: 11 مارس 2027', 'المورد: مؤسسة رواد التقنية', 'المشتري: مكتبة المعرفة العامة', 'استناداً إلى عرض السعر رقم 3391 نرجو توريد ما يلي:', [['م', 'الصنف', 'الكمية', 'سعر الوحدة', 'المبلغ'], ['1', 'جهاز لوحي 11 بوصة', '40', '1,250', '50,000'], ['2', 'حافظة واقية', '40', '75', '3,000'], ['3', 'شاحن متعدد', '5', '480', '2,400'], ['', 'الإجمالي قبل الضريبة', '', '', '55,400'], ['', 'الضريبة 5%', '', '', '2,770'], ['', 'الإجمالي بعد الضريبة', '', '', '58,170']], 'موعد التسليم: 25 مارس 2027', 'شروط الدفع: خلال 30 يوماً من استلام الفاتورة'),
  D('سند تسليم.docx', { b: 'سند تسليم رقم 7715' }, 'مؤسسة رواد التقنية', 'التاريخ: 24 مارس 2027', 'أمر الشراء: LIB-204', [['الصنف', 'الكمية'], ['جهاز لوحي 11 بوصة', '40'], ['حافظة واقية', '40'], ['شاحن متعدد', '5']], 'استلمت البضاعة كاملة: منى الشامسي'),
  D('فاتورة.docx', { b: 'فاتورة ضريبية' }, 'رقم الفاتورة: 2027-1180', 'تاريخ الفاتورة: 25 مارس 2027', 'البائع: مؤسسة رواد التقنية', 'المشتري: مكتبة المعرفة العامة', 'أمر الشراء رقم LIB-204 - سند التسليم رقم 7715', [['الصنف', 'الكمية', 'سعر الوحدة', 'المبلغ'], ['جهاز لوحي 11 بوصة', '40', '1,250', '50,000'], ['حافظة واقية', '40', '75', '3,000'], ['شاحن متعدد', '5', '480', '2,400']], 'المجموع: 55,400 درهم', 'ضريبة القيمة المضافة (5%): 2,770 درهم', 'الإجمالي: 58,170 درهم', 'تاريخ الاستحقاق: 24 أبريل 2027'),
];
F.conference = () => [
  D('Travel policy.docx', { b: 'Travel and events policy' }, '1. Trips up to AED 10,000 are approved by the line manager.', '2. Trips above AED 10,000 and up to AED 50,000 are approved by the Head of Finance.', '3. Trips above AED 50,000 are approved by the Managing Director.', '4. The daily allowance is AED 350 for each person.', '5. Hotels cost no more than AED 700 a night.', '6. The request is sent at least 14 days before the trip.'),
  D('Trip request.docx', { b: 'TRIP REQUEST' }, 'Date: 3 May 2027', 'Event: Water Technology Conference, Muscat', 'Dates: 24 to 27 May 2027 (4 days, 3 nights)', 'Travellers: Huda Karim, Peter Novak, Sana Iqbal', [['Cost', 'Calculation', 'AED'], ['Flights', '3 x 1,150', '3,450'], ['Hotel', '3 persons x 3 nights x 620', '5,580'], ['Daily allowance', '3 persons x 4 days x 350', '4,200'], ['Conference fee', '3 x 900', '2,700'], ['Total', '', '15,930']], 'Requested by: Huda Karim, Project Engineer', 'Approved by: Samir Attia, Head of Finance'),
  T('hotel.txt', 'Booking confirmation 88213\nCoral Bay Hotel, Muscat\n\nGuests: Huda Karim, Peter Novak, Sana Iqbal\nArrival: 24 May 2027\nDeparture: 27 May 2027\n3 rooms, 3 nights\nPrice: AED 620 per room and night\nTotal: AED 5,580\n'),
];
F.seats = () => [
  D('Licence agreement.docx', { b: 'SOFTWARE LICENCE AGREEMENT' }, 'No. SL-2027-09', '1 April 2027', 'Licensor: Clearpath Systems FZ-LLC', 'Licensee: Horizon Logistics LLC', '1. The Licensor grants the Licensee 85 user licences of the program FleetView.', '2. The fee is USD 14 for each user per month, which makes USD 1,190 per month and USD 14,280 per year.', '3. The licence starts on 1 May 2027 and runs for 12 months.', '4. The Licensee may not copy the program or give it to other companies.', '5. The Licensor answers support questions within 8 working hours.', '6. The fee is paid for each quarter in advance, USD 3,570 per quarter, within 20 days of the invoice.', '7. Either party may end the agreement at the end of the 12 months with 90 days written notice.'),
  D('Invoice.docx', { b: 'INVOICE' }, 'Clearpath Systems FZ-LLC', 'Invoice CS-0427-3, 20 April 2027', 'Horizon Logistics LLC', 'Agreement SL-2027-09', 'FleetView, 85 users, May to July 2027', '85 x USD 14 x 3 months = USD 3,570', 'Amount to pay: USD 3,570', 'Pay by 10 May 2027'),
];
F.repair = () => [
  D('Works contract.docx', { b: 'CONTRACT FOR REPAIR WORKS / عقد أعمال صيانة' }, 'Contract No.: RW-310/27      رقم العقد: RW-310/27', 'Date: 6 September 2027      التاريخ: 6 سبتمبر 2027', [['English', 'العربية'], ['The Employer: Gulf Pearl School. The Contractor: Al Bunyan Maintenance LLC.', 'صاحب العمل: مدرسة لؤلؤة الخليج. المقاول: شركة البنيان للصيانة ذ.م.م.'], ['1. The Contractor repairs the roof of building B and paints 14 classrooms.', '1. يقوم المقاول بإصلاح سقف المبنى ب ودهان 14 فصلاً دراسياً.'], ['2. The contract price is AED 212,000, excluding VAT.', '2. قيمة العقد 212,000 درهم غير شاملة ضريبة القيمة المضافة.'], ['3. The works start on 13 September 2027 and are completed within 60 days.', '3. تبدأ الأعمال في 13 سبتمبر 2027 وتنجز خلال 60 يوماً.'], ['4. The Employer pays 20% in advance, 50% after the roof is finished and 30% after final acceptance.', '4. يدفع صاحب العمل 20% مقدماً و50% بعد الانتهاء من السقف و30% بعد الاستلام النهائي.'], ['5. If the Contractor is late, it pays AED 1,000 for each day, but not more than 10% of the contract price.', '5. إذا تأخر المقاول يدفع 1,000 درهم عن كل يوم على ألا يتجاوز ذلك 10% من قيمة العقد.'], ['6. The Contractor repairs defects free of charge for one year after acceptance.', '6. يصلح المقاول العيوب مجاناً لمدة سنة واحدة بعد الاستلام.']], 'Employer / صاحب العمل: ____________', 'Contractor / المقاول: ____________'),
  D('Offer.docx', 'Al Bunyan Maintenance LLC', { b: 'OFFER 27-0815' }, '15 August 2027', 'To: Gulf Pearl School', [['Work', 'Price (AED)'], ['Roof of building B', '148,000'], ['Painting of 14 classrooms', '64,000'], ['Total without VAT', '212,000']], 'Duration: 60 days'),
];
F.uniform = () => [
  D('Order.docx', { b: 'ORDER FORM' }, 'Order no. U-1190', 'Order date: 17 August 2027', 'Customer: Sunrise Hospital', 'Supplier: Textile House LLC', [['Article', 'Size S', 'Size M', 'Size L', 'Total pieces', 'Price', 'Sum'], ['Nurse jacket', '20', '45', '25', '90', '85.00', '7,650.00'], ['Trousers', '20', '45', '25', '90', '60.00', '5,400.00'], ['Cap', '10', '20', '10', '40', '15.00', '600.00'], ['Total', '', '', '', '220', '', '13,650.00']], 'Prices without VAT.', 'Delivery within three weeks.'),
  D('Packing list.docx', { b: 'PACKING LIST' }, 'Textile House LLC', 'Date: 4 September 2027', 'For order U-1190', [['Box', 'Content', 'Pieces'], ['1', 'Nurse jacket', '50'], ['2', 'Nurse jacket', '40'], ['3', 'Trousers', '90'], ['4', 'Cap', '40']], 'Total: 220 pieces in 4 boxes'),
  D('Invoice.docx', { b: 'TAX INVOICE TH-5561' }, 'Textile House LLC', '5 September 2027', 'Sunrise Hospital', 'Order U-1190', [['Article', 'Pieces', 'Price', 'Sum'], ['Nurse jacket', '90', '85.00', '7,650.00'], ['Trousers', '90', '60.00', '5,400.00'], ['Cap', '40', '15.00', '600.00']], 'Sum: 13,650.00', '5% VAT: 682.50', 'Total: AED 14,332.50'),
];
F.grantList = () => [
  D('قرار.docx', { b: 'قرار رئيس الجامعة رقم 412' }, 'بتاريخ 10 أكتوبر 2027', 'بشأن مكافآت الطلبة المتفوقين', '1. تصرف مكافأة قدرها 2,500 درهم لكل طالب من الطلبة الواردة أسماؤهم في الكشف المرفق وعددهم 8 طلاب.', '2. يبلغ إجمالي المكافآت 20,000 درهم.', '3. تصرف المكافآت قبل 31 أكتوبر 2027.', 'رئيس الجامعة: أ.د. خالد المهيري'),
  D('الكشف المرفق.docx', { b: 'كشف الطلبة المتفوقين' }, 'مرفق بالقرار رقم 412', [['الرقم', 'اسم الطالب', 'الكلية', 'المعدل', 'المكافأة'], ['1', 'سارة الظاهري', 'الهندسة', '3.92', '2,500'], ['2', 'ماجد النعيمي', 'الهندسة', '3.88', '2,500'], ['3', 'لينا حداد', 'العلوم', '3.95', '2,500'], ['4', 'يوسف قاسم', 'العلوم', '3.90', '2,500'], ['5', 'نورة الكتبي', 'الطب', '3.97', '2,500'], ['6', 'عمر بركات', 'الطب', '3.91', '2,500'], ['7', 'هدى سليم', 'القانون', '3.89', '2,500'], ['8', 'طارق منصور', 'القانون', '3.93', '2,500'], ['', 'الإجمالي', '', '', '20,000']]),
];
F.media = () => [
  T('brief.txt', 'Campaign "Drink Water"\nClient: City Health Office\nBudget: AED 90,000 (VAT is not included)\nPeriod: 1 to 30 November 2027\nWe need: 3 films of 30 seconds, 12 posters, radio for two weeks.\n'),
  D('Agency contract.docx', { b: 'AGENCY CONTRACT' }, 'AC-551, 12 October 2027', 'City Health Office ("the Client") and Red Kite Media FZE ("the Agency")', '1. The Agency makes the campaign "Drink Water": 3 films, 12 posters and radio spots.', '2. The campaign runs from 1 to 30 November 2027.', '3. The Client pays AED 88,500 plus VAT:', '- AED 26,550 on signature,', '- AED 35,400 when the films are approved,', '- AED 26,550 after the end of the campaign.', '4. The rights to the films and posters belong to the Client.', '5. The Agency does not use the name of the Client in its own advertising without permission.'),
  D('Cost plan.docx', { b: 'Cost plan for contract AC-551' }, [['', 'Units', 'Price per unit', 'Cost'], ['Films', '3', '15,000', '45,000'], ['Posters', '12', '1,250', '15,000'], ['Radio, week 1', '1', '14,250', '14,250'], ['Radio, week 2', '1', '14,250', '14,250'], ['', '', '', '88,500']]),
];
F.parking = () => [
  D('Contract.docx', { b: 'PARKING SPACE RENTAL' }, 'Contract 77-P', 'Date: 28 June 2027', '1. Parties', '1.1 Owner: Marina Tower Owners Association', '1.2 Renter: Quick Courier LLC', '2. Object', '2.1 The Owner rents to the Renter 12 parking spaces on level B2 (numbers 201 to 212).', '3. Price', '3.1 The monthly price is AED 450 for one space and AED 5,400 for all spaces.', '3.2 The rent is paid on the first day of each month.', '3.3 A deposit of two monthly rents, AED 10,800, is paid with the first rent.', '4. Time', '4.1 The contract is valid from 1 July 2027 to 31 December 2027 (six months).', '4.2 Each party can cancel with one month notice.', '5. Damage', '5.1 The Renter pays for damage that its cars cause.'),
  D('Invoice July.docx', { b: 'Invoice' }, 'Marina Tower Owners Association', 'Invoice MT-0701', '1 July 2027', 'Quick Courier LLC, contract 77-P', [['Position', 'AED'], ['Rent for July, 12 spaces', '5,400'], ['Deposit', '10,800'], ['Total', '16,200']], 'Due: 1 July 2027'),
];
F.labs = () => [
  D('Comparison.docx', { b: 'COMPARISON OF OFFERS' }, 'Request PR-90, centrifuge for the biology lab', 'Prepared on 9 April 2027 by Ines Moreau', [['', 'BioTech Supplies LLC', 'Lab World FZCO', 'Scientific House LLC'], ['Offer', 'Q-7781', 'LW/27/330', '2027-0155'], ['Price, AED', '46,200', '44,900', '49,000'], ['Delivery', '4 weeks', '9 weeks', '3 weeks'], ['Warranty', '24 months', '12 months', '24 months'], ['Points', '91', '78', '85']], 'Recommendation: BioTech Supplies LLC. The offer has the most points.'),
  D('Q-7781.docx', 'BioTech Supplies LLC', { b: 'QUOTATION Q-7781' }, '1 April 2027', 'Centrifuge CX-40 with rotor: AED 46,200 excluding VAT', 'Delivery: 4 weeks', 'Warranty: 24 months', 'Valid for 60 days'),
  D('LW offer.docx', 'Lab World FZCO', { b: 'Offer LW/27/330' }, '4 April 2027', 'Centrifuge M-20, price AED 44,900 excluding VAT, delivery 9 weeks, warranty 12 months'),
  D('Scientific House.docx', 'Scientific House LLC', { b: 'Quotation 2027-0155' }, '5 April 2027', [['Article', 'Price AED'], ['Centrifuge SH-12', '45,500'], ['Rotor', '3,500'], ['Total excl. VAT', '49,000']], 'Delivery 3 weeks. Warranty 24 months.'),
  D('Purchase order.docx', { b: 'PURCHASE ORDER PO-2027-118' }, '15 April 2027', 'Supplier: BioTech Supplies LLC', 'Buyer: Northern University, Biology Department', 'Based on your quotation Q-7781 we order:', '1 centrifuge CX-40 with rotor, AED 46,200 without VAT, AED 48,510 with VAT', 'Delivery: 4 weeks after this order', 'Warranty: 24 months'),
];
F.volunteers = () => [
  D('Agreement.docx', { b: 'COOPERATION AGREEMENT' }, 'between Green Coast Society and Palm Beach Hotel', 'Signed on 2 February 2027, number CA-5', '1. The Hotel gives rooms and meals to 10 volunteers of the Society from 1 to 5 March 2027.', '2. The volunteers clean the beach every morning from 7:00 to 10:00.', '3. The Society gives the Hotel the list of names not later than 20 February 2027.', '4. No money is paid between the parties.', 'Annex 1 is the list of volunteers.'),
  D('Annex 1.docx', { b: 'Annex 1' }, 'Volunteers, agreement CA-5', 'Date: 18 February 2027', '1. Amal Rahman', '2. Bruno Costa', '3. Chloe Martin', '4. Daoud Samir', '5. Elena Popova', '6. Faris Nader', '7. Grace Mensah', '8. Hamid Reza', '9. Isla Brown', '10. Jawad Tariq'),
];
F.furnAr = () => [
  D('العقد.docx', { b: 'عقد شراء أجهزة مكتبية' }, 'رقم 2027/ع/61', 'بتاريخ 14 يونيو 2027', 'المشتري: دائرة الأشغال البلدية', 'البائع: شركة الأفق للتجهيزات المكتبية', 'أولاً: يبيع البائع للمشتري 15 طابعة و30 حاسوباً محمولاً.', 'ثانياً: سعر الطابعة 900 درهم وسعر الحاسوب المحمول 3,200 درهم.', 'ثالثاً: القيمة الإجمالية 109,500 درهم غير شاملة الضريبة.', 'رابعاً: التسليم خلال 21 يوماً من تاريخ العقد.', 'خامساً: يضمن البائع الأجهزة لمدة 24 شهراً.', 'سادساً: يدفع المشتري القيمة بعد التسليم بثلاثين يوماً.'),
  D('فاتورة.docx', { b: 'فاتورة رقم 88120' }, 'شركة الأفق للتجهيزات المكتبية', '1 يوليو 2027', 'إلى: دائرة الأشغال البلدية', 'العقد رقم 2027/ع/61', [['البيان', 'العدد', 'السعر', 'القيمة'], ['طابعة', '15', '900', '13,500'], ['حاسوب محمول', '30', '3,200', '96,000'], ['المجموع', '', '', '109,500'], ['ضريبة 5%', '', '', '5,475'], ['الإجمالي المستحق', '', '', '114,975']]),
];
F.elevators = () => [
  D('Contract.docx', { b: 'SERVICE CONTRACT No. EL-2027/14' }, { b: 'عقد خدمات رقم EL-2027/14' }, 'Dubai, 3 May 2027      دبي، 3 مايو 2027', [['English', 'العربية'], ['1. Parties', '1. الأطراف'], ['Marina Heights Owners Association (the Client) and Skyline Lifts LLC (the Contractor) have agreed as follows.', 'اتفقت جمعية ملاك مارينا هايتس (العميل) وشركة سكاي لاين للمصاعد ذ.م.م (المقاول) على ما يلي.'], ['2. The Contractor maintains 9 lifts in the towers A, B and C.', '2. يقوم المقاول بصيانة 9 مصاعد في الأبراج أ وب وج.'], ['3. The contract price is AED 118,800 (one hundred eighteen thousand eight hundred) without VAT.', '3. قيمة العقد 118,800 درهم (مائة وثمانية عشر ألفاً وثمانمائة درهم) دون ضريبة القيمة المضافة.'], ['4. The price is paid in four equal parts of AED 29,700, each within 21 days after the invoice.', '4. تُدفع القيمة على أربع دفعات متساوية قدر كل منها 29,700 درهم، خلال 21 يوماً من تاريخ الفاتورة.'], ['5. The Contractor comes within 2 hours after a call when a person is locked in a lift.', '5. يحضر المقاول خلال ساعتين من البلاغ عند احتجاز شخص داخل المصعد.'], ['6. The Contractor shall not replace parts without the written consent of the Client.', '6. لا يجوز للمقاول استبدال القطع دون موافقة خطية من العميل.'], ['7. The contract is valid from 1 June 2027 to 31 May 2028.', '7. يسري العقد من 1 يونيو 2027 إلى 31 مايو 2028.']], 'Client: ______________      Contractor: ______________'),
  D('Annex A.docx', { b: 'Annex A to Contract No. EL-2027/14' }, 'Prices for one year / الأسعار لسنة واحدة', [['Tower', 'Lifts', 'Price per lift, AED', 'Sum, AED'], ['A', '4', '13,200', '52,800'], ['B', '3', '13,200', '39,600'], ['C', '2', '13,200', '26,400'], ['Total', '9', '', '118,800']]),
];
F.translation = () => [
  D('Agreement.docx', { b: 'AGREEMENT ON TRANSLATION SERVICES' }, 'Agreement number: TR-0093', 'Date of signing: 10 January 2027', 'Between: Delta Law Office (the Customer)', 'and: Lingua Bridge FZE (the Translator)', '1. The Translator translates court papers from Arabic into English.', '2. The Customer pays AED 45 per page. The work is estimated at 600 pages, AED 27,000 in all.', '3. The Customer keeps 10% of each invoice until all pages are accepted.', '4. Invoices are paid within 15 days.', '5. The agreement starts on 1 February 2027 and ends on 31 July 2027.'),
  D('Amendment 1.docx', { b: 'AMENDMENT No. 1' }, 'to the Agreement TR-0093 of 10 January 2027', 'Date: 18 March 2027', 'The parties agree to change clause 2. From 1 April 2027 the price is AED 48 per page.', 'All other clauses stay as they are.'),
  D('Invoice.docx', 'Lingua Bridge FZE', { b: 'Invoice LB-207' }, 'Date: 3 May 2027', 'Bill to: Delta Law Office', 'Agreement: TR-0093, Amendment No. 1', [['Work', 'Pages', 'Rate', 'Amount'], ['Translation in April 2027', '125', '48.00', '6,000.00']], 'Sum: AED 6,000.00', 'Less 10% kept by the customer: AED 600.00', 'Net: AED 5,400.00', 'VAT 5%: AED 270.00', 'To be paid: AED 5,670.00', 'Due: 18 May 2027'),
];
F.fieldTrip = () => [
  D('Order.docx', 'Al Waha Private School', { b: 'ORDER No. 77-T' }, '12 October 2027', 'On a field trip of grade 10', 'I ORDER:', '1. To send eleven (11) students of grade 10 to the desert reserve on 2 and 3 November 2027.', '2. To appoint the teacher Lubna Haddad responsible for the group.', '3. To pay for the bus, the camp and the meals, AED 4,290 in all, from the activities budget.', '4. The list of the students is in Annex 1, the costs are in Annex 2.', 'Principal: ____________ Yusuf Karam'),
  T('Annex 1.csv', 'No,Student,Class,Parent consent\n1,Adam Rizk,10A,yes\n2,Bilal Omar,10A,yes\n3,Carla Nasr,10B,yes\n4,Dina Aziz,10A,yes\n5,Emil Haddad,10B,yes\n6,Farida Samir,10B,yes\n7,Ghina Tarek,10A,yes\n8,Hadi Mansour,10B,yes\n9,Iman Sabry,10A,yes\n10,Jad Khalil,10B,yes\n11,Kenzi Adel,10A,yes\n'),
  D('Annex 2.docx', { b: 'Annex 2 to Order No. 77-T' }, 'Costs of the trip', [['Item', 'Per student, AED', 'Students', 'Total, AED'], ['Bus', '90', '11', '990'], ['Camp', '220', '11', '2,420'], ['Meals', '80', '11', '880'], ['All together', '390', '11', '4,290']]),
];
F.projectors = () => [
  D('Policy.docx', { b: 'Purchasing rules' }, '1. Purchases below AED 5,000 need one quotation.', '2. Purchases from AED 5,000 to AED 30,000 need three quotations.', '3. Purchases above AED 30,000 need a tender.', '4. The head of the department approves purchases up to AED 15,000. The finance director approves everything above.', '5. An advance is not more than 25% of the price.', '6. The lowest price is chosen. Another choice is explained in writing.'),
  D('Request.docx', { b: 'Purchase request PR-318' }, '6 June 2027', 'Department: Training Centre', 'We need 4 projectors for the new classrooms.', 'Three quotations were collected: Visionex AED 14,200, Bright AV AED 13,600, Lumatech AED 15,100.', 'We propose Bright AV because it has the lowest price.', 'Price: AED 13,600 without VAT', 'Advance: 20%', 'Approved: Rami Saleh, Head of the Training Centre, 8 June 2027'),
  D('Quotation Bright AV.docx', 'Bright AV Trading', { b: 'Quotation BA-5512' }, '1 June 2027', [['Product', 'Qty', 'Unit price', 'Total'], ['Projector BX-40', '4', '3,250', '13,000'], ['Ceiling mount', '4', '150', '600'], ['Total excluding VAT', '', '', '13,600']], 'Valid for 30 days. Delivery in 10 days. Advance 20%.'),
  D('Quotation Visionex.docx', 'Visionex LLC', { b: 'Quotation 2027/88' }, '30 May 2027', 'Projector VX-3, 4 pieces, with mounts: AED 14,200 without VAT', 'Valid for 45 days.'),
  D('Quotation Lumatech.docx', 'Lumatech Systems', { b: 'Quotation LT-0701' }, '2 June 2027', '4 projectors L-900 with ceiling mounts', 'Price: AED 15,100 without VAT', 'Delivery: 7 days'),
];
F.arSecurity = () => [
  D('عقد الحراسة.docx', { b: 'عقد تقديم خدمات حراسة' }, 'رقم العقد: ح/2027/58', 'التاريخ: 11 أبريل 2027', 'الطرف الأول: مستشفى الياسمين الدولي', 'الطرف الثاني: شركة الدرع الآمن للحراسة ذ.م.م', 'أولاً: يوفر الطرف الثاني ستة (6) حراس في مبنى المستشفى.', 'ثانياً: الأجر الشهري 27,000 درهم (سبعة وعشرون ألف درهم) غير شامل ضريبة القيمة المضافة.', 'ثالثاً: مدة العقد سنة واحدة تبدأ في 1 مايو 2027 وتنتهي في 30 أبريل 2028.', 'رابعاً: يسدد الطرف الأول الفاتورة خلال 30 يوماً من استلامها.', 'خامساً: لا يحق للطرف الثاني التنازل عن العقد دون موافقة خطية من الطرف الأول.'),
  D('ملحق.docx', { b: 'ملحق رقم 1 للعقد رقم ح/2027/58' }, 'التاريخ: 20 يونيو 2027', 'اتفق الطرفان على زيادة عدد الحراس إلى ثمانية (8) حراس اعتباراً من 1 يوليو 2027، ويصبح الأجر الشهري 36,000 درهم غير شامل الضريبة.', 'تبقى بقية بنود العقد دون تغيير.'),
  D('فاتورة يوليو.docx', { b: 'فاتورة رقم 3307' }, 'شركة الدرع الآمن للحراسة ذ.م.م', 'التاريخ: 1 أغسطس 2027', 'العميل: مستشفى الياسمين الدولي', 'العقد رقم ح/2027/58 والملحق رقم 1', [['البيان', 'العدد', 'أجر الحارس', 'المبلغ (درهم)'], ['خدمات حراسة عن شهر يوليو 2027', '8', '4,500', '36,000']], 'المجموع: 36,000 درهم', 'ضريبة القيمة المضافة 5%: 1,800 درهم', 'المبلغ المستحق: 37,800 درهم'),
];
F.arWorkshop = () => [
  D('قرار.docx', 'هيئة تنمية المجتمع', { b: 'قرار رقم (214) لسنة 2027' }, 'بشأن إقامة ورشة عمل', 'الصادر في 7 سبتمبر 2027', 'المادة 1: تقام ورشة عمل بعنوان "خدمة المتعاملين" من 20 إلى 22 سبتمبر 2027.', 'المادة 2: يشارك في الورشة تسعة (9) موظفين وفق الكشف المرفق.', 'المادة 3: تصرف ميزانية قدرها 6,750 درهماً وفق جدول التكاليف.', 'المادة 4: يعمل بهذا القرار من تاريخ صدوره.', 'المدير العام: ____________ د. سعاد المهيري'),
  D('كشف المشاركين.docx', { b: 'كشف المشاركين' }, 'مرفق بالقرار رقم (214) لسنة 2027', [['م', 'الاسم', 'الإدارة'], ['1', 'أحمد بلال', 'الاستقبال'], ['2', 'جواهر سالم', 'الاستقبال'], ['3', 'حسن مبارك', 'الأرشيف'], ['4', 'خولة عبيد', 'الأرشيف'], ['5', 'راشد نايف', 'الاتصال'], ['6', 'زينب كرم', 'الاتصال'], ['7', 'سلطان فهد', 'الاستقبال'], ['8', 'شيخة ماجد', 'المالية'], ['9', 'طلال يوسف', 'المالية']]),
  D('جدول التكاليف.docx', { b: 'جدول التكاليف' }, 'ورشة عمل "خدمة المتعاملين"، القرار رقم (214) لسنة 2027', [['البند', 'التكلفة بالدرهم'], ['أجر المدرب (3 أيام × 1,200)', '3,600'], ['الضيافة (9 مشاركين × 3 أيام × 75)', '2,025'], ['المواد التدريبية (9 × 125)', '1,125'], ['الإجمالي', '6,750']]),
];
F.arScanner = () => [
  D('لائحة المشتريات.docx', { b: 'لائحة المشتريات' }, '1. المشتريات حتى 10,000 درهم: عرض سعر واحد وموافقة رئيس القسم.', '2. المشتريات من 10,001 إلى 60,000 درهم: ثلاثة عروض أسعار على الأقل وموافقة مدير الإدارة.', '3. المشتريات التي تزيد على 60,000 درهم: موافقة المدير العام.', '4. لا يجوز أن تتجاوز الدفعة المقدمة 30% من قيمة الشراء.'),
  D('طلب شراء.docx', { b: 'طلب شراء رقم 519' }, 'التاريخ: 14 فبراير 2027', 'القسم الطالب: قسم الأرشيف', 'المطلوب: ماسح ضوئي عدد 3', 'القيمة: 22,500 درهم دون الضريبة', 'المورد المقترح: شركة المدار للأجهزة', 'سبب الاختيار: أقل الأسعار بين العروض الثلاثة', 'الدفعة المقدمة: 25%', 'الموافقة: عبدالله الكتبي، مدير الإدارة'),
  D('مقارنة العروض.docx', { b: 'جدول مقارنة العروض' }, 'طلب الشراء رقم 519', [['المورد', 'سعر الوحدة', 'العدد', 'الإجمالي', 'مدة التوريد'], ['شركة المدار للأجهزة', '7,500', '3', '22,500', '14 يوماً'], ['مؤسسة الحاسب الذكي', '7,900', '3', '23,700', '10 أيام'], ['شركة البيان التقنية', '8,150', '3', '24,450', '7 أيام']]),
  D('عرض المدار.docx', 'شركة المدار للأجهزة', { b: 'عرض سعر رقم م-1204' }, 'التاريخ: 9 فبراير 2027', 'إلى: قسم الأرشيف', 'ماسح ضوئي A3، العدد 3، سعر الوحدة 7,500 درهم', 'الإجمالي 22,500 درهم غير شامل الضريبة', 'التوريد خلال 14 يوماً. الدفعة المقدمة 25%.'),
];
F.booksSupply = () => [
  D('Supply contract.docx', { b: 'CONTRACT OF SUPPLY' }, 'No. 2027-BK-6 dated 03/02/2027', 'Seller: Papyrus Publishing LLC. Buyer: City Library of Ras Al Noor.', '1. The Seller supplies the books of the attached specification for AED 38,640.00 without VAT.', '2. The Buyer pays 40% in advance and 60% within 14 days after the delivery.', '3. The books are delivered in two parts not later than 30/04/2027.', '4. For each day of delay the Seller pays 0.1% of the price, not more than 5%.'),
  D('Specification.docx', { b: 'Specification to Contract No. 2027-BK-6' }, [['#', 'Title', 'Copies', 'Price', 'Cost'], ['1', 'School atlas', '120', '84.00', '10,080.00'], ['2', 'Arabic dictionary', '160', '96.50', '15,440.00'], ['3', 'Science for children', '200', '65.60', '13,120.00'], ['', 'Total', '480', '', '38,640.00']]),
  D('Delivery note 1.docx', { b: 'Delivery note 901' }, '10/03/2027', 'Contract No. 2027-BK-6', [['Title', 'Copies'], ['School atlas', '120'], ['Arabic dictionary', '60']], 'Received: Mona Fathi'),
  D('Delivery note 2.docx', { b: 'Delivery note 934' }, '22/04/2027', 'Contract No. 2027-BK-6', [['Title', 'Copies'], ['Arabic dictionary', '100'], ['Science for children', '200']], 'Received: Mona Fathi'),
  D('Invoice.docx', { b: 'Invoice 0418' }, '24/04/2027', 'Papyrus Publishing LLC', 'Buyer: City Library of Ras Al Noor', 'Contract No. 2027-BK-6, delivery notes 901 and 934', [['Title', 'Copies', 'Price', 'Cost'], ['School atlas', '120', '84.00', '10,080.00'], ['Arabic dictionary', '160', '96.50', '15,440.00'], ['Science for children', '200', '65.60', '13,120.00']], 'Subtotal AED 38,640.00', 'VAT (5%) AED 1,932.00', 'Total AED 40,572.00', 'Advance received AED 16,228.80', 'Balance to pay AED 24,343.20'),
];
F.committeeBonus = () => [
  D('Order.docx', 'Harbour Engineering LLC', { b: 'Order 31/HR of 28 June 2027' }, 'About bonuses for the second quarter', '1. Pay a bonus to seven employees who finished the pier project before the date.', '2. The amount of the bonuses is AED 21,500 (twenty-one thousand five hundred).', '3. Accounting pays the bonuses with the salary for July 2027.', 'Attachment: list of bonuses, 1 page.', 'Director ____________ O. Farouk'),
  D('List.docx', { b: 'List of bonuses' }, 'Attachment to Order 31/HR of 28 June 2027', [['Employee', 'Position', 'Bonus, AED'], ['Aisha Rahim', 'Engineer', '4,000'], ['Boris Petrov', 'Foreman', '3,500'], ['Chandra Pillai', 'Welder', '2,500'], ['Dalia Fouad', 'Surveyor', '3,000'], ['Ehab Mostafa (left the company, not paid)', 'Driver', '-'], ['Fares Zidan', 'Welder', '2,500'], ['Gita Menon', 'Accountant', '2,000'], ['Hossam Reda', 'Site manager', '4,000'], ['Total', '', '21,500']]),
];
F.kiosk = () => [
  D('Lease contract.docx', { b: 'LEASE CONTRACT / عقد إيجار' }, 'No. LC-88/27, 15 August 2027 / رقم LC-88/27 بتاريخ 15 أغسطس 2027', [['Landlord: Old Souk Management LLC', 'المؤجر: شركة إدارة السوق القديم ذ.م.م'], ['Tenant: Saffron Coffee LLC', 'المستأجر: شركة زعفران كوفي ذ.م.م'], ['1. The Landlord leases kiosk 12, area 18 square metres, to the Tenant.', '1. يؤجر المؤجر للمستأجر الكشك رقم 12 بمساحة 18 متراً مربعاً.'], ['2. The rent is AED 72,000 a year and is paid by 4 cheques of AED 18,000.', '2. الإيجار 72,000 درهم سنوياً ويسدد بأربعة شيكات بقيمة 18,000 درهم لكل شيك.'], ['3. The Tenant pays a deposit of AED 7,200, that is 10% of the yearly rent.', '3. يدفع المستأجر تأميناً قدره 7,200 درهم أي 10% من الإيجار السنوي.'], ['4. The lease begins on 1 September 2027 and ends on 31 August 2028.', '4. يبدأ الإيجار في 1 سبتمبر 2027 وينتهي في 31 أغسطس 2028.'], ['5. The Tenant may not sublet the kiosk.', '5. لا يجوز للمستأجر تأجير الكشك من الباطن.'], ['6. Either party may end the lease with a notice of 60 days.', '6. يجوز لأي من الطرفين إنهاء العقد بإشعار مدته 60 يوماً.']], 'Landlord / المؤجر ____________', 'Tenant / المستأجر ____________'),
  D('Cheques.docx', { b: 'List of cheques, lease LC-88/27' }, [['Cheque', 'Date', 'AED'], ['000451', '1 September 2027', '18,000'], ['000452', '1 December 2027', '18,000'], ['000453', '1 March 2028', '18,000'], ['000454', '1 June 2028', '18,000'], ['Sum', '', '72,000']]),
];
F.cleaning = () => [
  D('Contract.docx', { b: 'Contract CL/27-19' }, 'Cleaning of offices', 'Signed: 20 February 2027', 'Customer: Orbit Insurance PJSC', 'Provider: Crystal Clean Services', '1. The Provider cleans 3 floors, five days a week.', '2. The monthly fee is AED 9,450 including VAT.', '3. The term is six months from 1 March 2027 to 31 August 2027. The total for the term is AED 56,700 including VAT.', '4. The Customer pays within 10 days after the invoice.'),
  T('email.txt', 'From: Nadia Roy, Orbit Insurance\nTo: Crystal Clean Services\nDate: 12 May 2027\nSubject: Contract CL/27-19, fourth floor\n\nDear Sam,\nfrom 1 June please also clean the fourth floor. As agreed, the monthly fee will be AED 12,600 including VAT from June.\nNadia\n\n---\nFrom: Sam Ortega, Crystal Clean Services\nDate: 13 May 2027\n\nDear Nadia,\nconfirmed. We start on 1 June.\nSam\n'),
  D('Invoice June.docx', 'Crystal Clean Services', { b: 'TAX INVOICE CC-0630' }, 'Date: 30 June 2027', 'To: Orbit Insurance PJSC', 'Contract CL/27-19', [['Service', 'Net', 'VAT 5%', 'Gross'], ['Cleaning of 4 floors, June 2027', '12,000.00', '600.00', '12,600.00']], 'Please pay AED 12,600.00 by 10 July 2027.'),
];
F.annualReport = () => [
  D('Contract.docx', { b: 'CONTRACT No. P-117' }, 'for the printing of the annual report', '9 March 2027', 'Customer: Falak Bank PJSC, represented by Ms Noura Sultan', 'Printer: Inkwell Press LLC, represented by Mr Tom Reed', '1. The Printer prints 1,500 copies of the annual report, 96 pages each.', '2. One copy costs AED 22.40. The total is AED 33,600 plus 5% VAT.', '3. Payment: 50% before the start, 50% after the delivery.', '4. Delivery: not later than 5 April 2027.', '5. If the Printer is late, it pays 1% of the total for each day, up to 10%.'),
  D('Delivery note.docx', { b: 'Delivery note IP-662' }, '2 April 2027', 'Contract P-117', '1,500 copies "Annual report 2026", 30 boxes of 50 copies', 'Accepted by Noura Sultan'),
  D('Final invoice.docx', { b: 'Final invoice IP-2041' }, '4 April 2027', 'Inkwell Press LLC to Falak Bank PJSC', 'Contract P-117, delivery note IP-662', '1,500 copies x AED 22.40 = AED 33,600.00', 'Paid before the start (50%): AED 16,800.00', 'Second half: AED 16,800.00', 'VAT 5%: AED 840.00', 'To pay now: AED 17,640.00'),
];
F.pool = () => [
  D('Contract SW-19.docx', { b: 'Swimming pool maintenance contract / عقد صيانة مسبح' }, 'Contract no. SW-19/2027 / رقم العقد SW-19/2027', 'Date / التاريخ: 14.02.2027', { b: 'Article 1. Subject' }, 'The Contractor, Blue Lagoon Pools LLC, maintains two pools of the Client, Rimal Residence.', { b: 'المادة 1. الموضوع' }, 'يقوم المقاول، شركة بلو لاغون للمسابح ذ.م.م، بصيانة مسبحين للعميل، ريمال ريزيدنس.', { b: 'Article 2. Price' }, 'The total price is AED 31,500.00 (thirty-one thousand five hundred dirhams) including 5% VAT.', { b: 'المادة 2. السعر' }, 'السعر الإجمالي 31,500.00 درهم (واحد وثلاثون ألفاً وخمسمائة درهم) شاملاً ضريبة القيمة المضافة 5%.', { b: 'Article 3. Payment' }, 'The Client pays 30% within 7 days after the signature and 70% after the acceptance of the work.', { b: 'المادة 3. الدفع' }, 'يدفع العميل 30% خلال 7 أيام من التوقيع و70% بعد قبول الأعمال.', { b: 'Article 4. Term' }, 'The work starts on 1 March 2027 and ends on 30 November 2027.', { b: 'المادة 4. المدة' }, 'تبدأ الأعمال في 1 مارس 2027 وتنتهي في 30 نوفمبر 2027.', { b: 'Article 5. Penalty' }, 'For every day of delay the Contractor pays 0.2% of the price, but not more than 10%.', { b: 'المادة 5. الغرامة' }, 'يدفع المقاول عن كل يوم تأخير 0.2% من السعر على ألا تزيد على 10%.', 'Client / العميل: ____________', 'Contractor / المقاول: ____________'),
  S('Annex 1 prices.xlsx', [['Annex 1 to contract SW-19/2027. Prices, AED'], [], ['No.', 'Work', 'Visits', 'Price per visit', 'Amount'], [1, 'Water analysis', 36, 150, 5400], [2, 'Cleaning of pool walls', 18, 700, 12600], [3, 'Pump service', 6, 2000, 12000], ['', 'Total without VAT', '', '', 30000], ['', 'VAT 5%', '', '', 1500], ['', 'Total with VAT', '', '', 31500]]),
];
F.dental = () => [
  D('عقد توريد.docx', { b: 'عقد توريد' }, [['رقم العقد', 'ت-46/2027'], ['التاريخ', '9 مايو 2027'], ['المشتري', 'مركز الابتسامة لطب الأسنان'], ['المورد', 'شركة ميديكس للمستلزمات الطبية ذ.م.م']], '1. يورد المورد للمشتري المستلزمات المبينة في الجدول المرفق.', '2. ثمن العقد 58,200 درهم (ثمانية وخمسون ألفاً ومئتا درهم) دون ضريبة القيمة المضافة.', '3. يتم التسليم خلال 21 يوماً من تاريخ التوقيع.', '4. يسدد الثمن خلال 45 يوماً من استلام الفاتورة.', '5. مدة الضمان 24 شهراً من تاريخ التسليم.'),
  S('الجدول المرفق.xlsx', [['الجدول المرفق بالعقد رقم ت-46/2027'], ['م', 'الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'], [1, 'كرسي أسنان', 2, 21500, 43000], [2, 'مصباح فحص', 4, 1900, 7600], [3, 'جهاز تعقيم', 2, 3800, 7600], ['', 'المجموع', '', '', 58200]]),
  D('سند تسليم.docx', { b: 'سند تسليم رقم 8123' }, 'التاريخ: 27 مايو 2027', 'العقد رقم ت-46/2027', [['الصنف', 'الكمية المستلمة'], ['كرسي أسنان', '2'], ['مصباح فحص', '4'], ['جهاز تعقيم', '2']], 'المستلم: د. ليلى عماد'),
  D('فاتورة.docx', { b: 'فاتورة ضريبية رقم 60217' }, 'التاريخ: 30 مايو 2027', 'من: شركة ميديكس للمستلزمات الطبية ذ.م.م', 'إلى: مركز الابتسامة لطب الأسنان', 'مرجع العقد: ت-46/2027', 'سند التسليم: 8123', [['الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'], ['كرسي أسنان', '2', '21,500.00', '43,000.00'], ['مصباح فحص', '4', '1,900.00', '7,600.00'], ['جهاز تعقيم', '2', '3,800.00', '7,600.00'], ['الإجمالي قبل الضريبة', '', '', '58,200.00'], ['ضريبة القيمة المضافة 5%', '', '', '2,910.00'], ['الإجمالي المستحق', '', '', '61,110.00']], 'تستحق الفاتورة في 14 يوليو 2027'),
];
F.fence = () => [
  D('Contract.docx', { b: 'CONSTRUCTION CONTRACT No. 7/FN' }, 'Ajman, 22 June 2027', 'Employer: Palm Yard Farms LLC', 'Contractor: Steel Line Fencing LLC', '1. The Contractor builds a fence of 640 metres around the farm.', '2. The contract sum is AED 172,800 without VAT, that is AED 270 for one metre.', '3. The Employer keeps 5% of each invoice until the end of the guarantee period.', '4. The Employer pays each invoice within 30 days.', '5. The work is finished by 30 October 2027.'),
  D('Amendment No. 1.docx', { b: 'AMENDMENT No. 1 TO CONTRACT No. 7/FN' }, '4 September 2027', '1. The length of the fence is increased from 640 to 700 metres.', '2. The contract sum becomes AED 189,000 without VAT.', '3. The work is finished by 20 November 2027.', '4. The other terms of the contract do not change.'),
  D('Handover.docx', { b: 'HANDOVER RECORD' }, 'Contract No. 7/FN, 18 November 2027', 'The Contractor has built 700 metres of fence. The Employer accepts the work without remarks.', 'For the Employer: S. Nair', 'For the Contractor: J. Mathew'),
  D('Invoice.docx', { b: 'TAX INVOICE' }, 'No.: SLF-3390', 'Date: 25 November 2027', 'Seller: Steel Line Fencing LLC', 'Buyer: Palm Yard Farms LLC', 'Contract: 7/FN with Amendment No. 1', [['Work', 'Unit', 'Quantity', 'Rate', 'Amount, AED'], ['Fence, built and painted', 'm', '700', '270.00', '189,000.00'], ['Retention 5%', '', '', '', '-9,450.00'], ['Net amount', '', '', '', '179,550.00'], ['VAT 5%', '', '', '', '8,977.50'], ['Amount due', '', '', '', '188,527.50']]),
];
F.stationery = () => [
  D('Agreement.docx', { b: 'FRAMEWORK AGREEMENT FA-2027-31' }, 'Date: 11 January 2027', 'Buyer: Emerald Schools Group', 'Supplier: Paper Street Trading LLC', '1. The Supplier delivers stationery during 2027 at the prices of the price list. The prices do not change until 31 December 2027.', '2. The Supplier delivers within 5 working days after each order.', '3. The Buyer pays within 30 days after the invoice.', '4. For an order above AED 5,000 the delivery is free. For smaller orders the delivery costs AED 60.'),
  T('price list.csv', 'Code;Article;Unit;Price AED\nP-101;Copy paper A4;box;92.00\nP-140;Whiteboard marker;set;18.50\nP-155;Exercise book;pack;24.00\nP-190;Folder;piece;3.75\n'),
  D('Order.docx', { b: 'Order 4 under Agreement FA-2027-31' }, '3 May 2027', 'Buyer: Emerald Schools Group', 'Please deliver:', [['Code', 'Article', 'Quantity'], ['P-101', 'Copy paper A4', '40'], ['P-155', 'Exercise book', '75'], ['P-190', 'Folder', '200']]),
  S('Invoice PS-882.xlsx', [['INVOICE PS-882'], ['Date', '7 May 2027'], ['Supplier', 'Paper Street Trading LLC'], ['Buyer', 'Emerald Schools Group'], ['Agreement', 'FA-2027-31'], [], ['Code', 'Article', 'Quantity', 'Price', 'Amount'], ['P-101', 'Copy paper A4', 40, 92, 3680], ['P-155', 'Exercise book', 75, 24, 1800], ['P-190', 'Folder', 200, 3.75, 750], ['', 'Subtotal', '', '', 6230], ['', 'Delivery', '', '', 0], ['', 'VAT 5%', '', '', 311.5], ['', 'Total', '', '', 6541.5]]),
];
F.exchange = () => [
  D('Order 206.docx', { b: 'RECTOR\'S ORDER No. 206-St' }, 'Date: 19 April 2027', 'Subject: students on an exchange programme', 'I hereby order:', '1. Send 6 (six) students to Porto University for the autumn semester, from 6 September 2027 to 28 January 2028.', '2. Pay each student a monthly grant of EUR 450 for five months.', '3. The total cost of the grants is EUR 13,500.', '4. The International Office informs the students until 30 April 2027.', 'Rector ______________ Prof. L. Aydin'),
  S('Students.xlsx', [['Annex to Order No. 206-St of 19 April 2027'], ['No.', 'Family name', 'First name', 'Faculty', 'Year'], [1, 'Abdi', 'Leila', 'Law', 2], [2, 'Brandt', 'Jonas', 'Economics', 3], [3, 'Choi', 'Minseo', 'Law', 2], [4, 'Diallo', 'Awa', 'Design', 3], [5, 'Farouk', 'Tamer', 'Economics', 2], [6, 'Haddad', 'Rana', 'Design', 2]]),
  T('grants.csv', 'Student;Months;EUR per month;EUR total\nLeila Abdi;5;450;2250\nJonas Brandt;5;450;2250\nMinseo Choi;5;450;2250\nAwa Diallo;5;450;2250\nTamer Farouk;5;450;2250\nRana Haddad;5;450;2250\nTotal;;;13500\n'),
];
F.arCamp = () => [
  D('أمر إداري.docx', 'مدرسة النخبة الثانوية', { b: 'أمر إداري رقم 33/2027' }, 'التاريخ: 25 أكتوبر 2027', 'الموضوع: المخيم الكشفي', 'تقرر ما يلي:', 'أولاً: مشاركة 12 طالباً في المخيم الكشفي بمدينة العين من 11 نوفمبر 2027 إلى 13 نوفمبر 2027.', 'ثانياً: يرافق الطلاب المعلمان سمير فؤاد وعادل جابر.', 'ثالثاً: تبلغ تكلفة المشاركة 9,600 درهم، بواقع 800 درهم لكل طالب.', 'رابعاً: ترفق قائمة الطلاب بهذا الأمر.', 'مدير المدرسة: ____________'),
  S('قائمة الطلاب.xlsx', [['قائمة الطلاب المشاركين - الأمر الإداري رقم 33/2027'], ['الرقم', 'اسم الطالب', 'الصف'], [1, 'إياد سامر', 'العاشر'], [2, 'باسل نضال', 'العاشر'], [3, 'تيم وسيم', 'العاشر'], [4, 'جاد مروان', 'الحادي عشر'], [5, 'حمزة لؤي', 'الحادي عشر'], [6, 'رامي أنس', 'العاشر'], [7, 'زياد كنان', 'العاشر'], [8, 'سيف عمار', 'الحادي عشر'], [9, 'طارق بشار', 'الحادي عشر'], [10, 'فارس هيثم', 'العاشر'], [11, 'كرم صلاح', 'العاشر'], [12, 'ماهر زكي', 'الحادي عشر']]),
];
F.safety = () => [
  D('Order.docx', 'Zenith Cement PJSC', { b: 'ORDER' }, '02.08.2027 No. 118-HSE', 'Safety training', 'In order to renew the safety certificates, I order:', '1. The employees of the annex (8 persons) take part in the training "Work at height" on 16 and 17 August 2027.', '2. Karim Nasser, HSE manager, is responsible for the training.', '3. The Finance Department pays AED 6,800 to the training centre.', 'General Director ________________ V. Menon'),
  D('Annex.docx', { b: 'Annex to Order No. 118-HSE dated 02.08.2027' }, 'Participants of the training', [['#', 'Full name', 'Position', 'Certificate no.'], ['1', 'Anil Kapoor', 'Fitter', 'WH-2231'], ['2', 'Bilal Saeed', 'Welder', 'WH-2232'], ['3', 'Dinesh Rao', 'Fitter', 'WH-2233'], ['4', 'Emmanuel Osei', 'Rigger', 'WH-2234'], ['5', 'Farhan Ali', 'Welder', 'WH-2235'], ['6', 'Joseph Kamau', 'Rigger', 'WH-2236'], ['7', 'Suresh Pillai (replaced by Tariq Zaman)', 'Fitter', 'cancelled'], ['8', 'Tariq Zaman', 'Fitter', 'WH-2238'], ['9', 'Victor Cruz', 'Electrician', 'WH-2239']]),
  D('Offer.docx', 'High Point Training Centre', { b: 'OFFER HP-77' }, '26 July 2027', 'Training "Work at height", 2 days', '8 persons x AED 850 = AED 6,800', 'VAT is not charged.', 'The offer is valid until 31 August 2027.'),
];
F.generators = () => [
  D('Approval rules.docx', { b: 'APPROVAL AND PURCHASING RULES' }, [['Value of the purchase', 'Quotations', 'Approved by'], ['up to AED 20,000', '1', 'Department Manager'], ['AED 20,001 to 100,000', '3', 'Operations Director'], ['above AED 100,000', '3 and a tender report', 'Chief Executive Officer']], 'Advance payments are allowed up to 40% of the value.', 'The delivery time must not be longer than 60 days.'),
  D('Request.docx', { b: 'REQUEST FOR PURCHASE No. 0921' }, 'Date: 5 October 2027', 'From: Site Services', 'Goods: 2 diesel generators, 60 kVA', 'Suggested supplier: Volt House Trading LLC, quotation VH-3107', 'Value: AED 86,400 without VAT', 'Advance: 40%. Delivery: 45 days.', 'Why this supplier: the lowest price and the shortest delivery time', 'Approved by: Selma Yilmaz, Operations Director', 'Date of approval: 7 October 2027'),
  S('Comparison.xlsx', [['Comparison of quotations for request 0921'], ['', 'Volt House Trading LLC', 'Gulf Power Units LLC', 'Atlas Generators FZE'], ['Quotation', 'VH-3107', 'GP/27/415', '2027-A-88'], ['Price for 2 units, AED', 86400, 91000, 89750], ['Delivery, days', 45, 60, 50], ['Advance', '40%', '50%', '30%'], ['Warranty, months', 24, 24, 12]]),
  D('Quotation VH-3107.docx', 'Volt House Trading LLC', { b: 'QUOTATION' }, 'No. VH-3107 of 28 September 2027', [['Item', 'Qty', 'Unit price, AED', 'Total, AED'], ['Diesel generator 60 kVA', '2', '43,200.00', '86,400.00']], 'Prices are without VAT. Advance 40%, the rest within 14 days after the delivery.', 'Delivery: 45 days. Warranty: 24 months.'),
  D('Quotation GP.docx', 'Gulf Power Units LLC', { b: 'QUOTATION GP/27/415' }, '30 September 2027', 'Two 60 kVA generators: AED 91,000 without VAT. Delivery 60 days. Advance 50%.'),
  D('Quotation Atlas.docx', 'Atlas Generators FZE', { b: 'QUOTATION 2027-A-88' }, '1 October 2027', '2 generators 60 kVA, AED 89,750 without VAT', 'Delivery 50 days, advance 30%, warranty 12 months'),
];
F.arCopiers = () => [
  D('سياسة.docx', { b: 'سياسة الشراء والموافقات' }, [['قيمة الشراء', 'عدد العروض المطلوبة', 'صاحب الصلاحية'], ['حتى 15,000 درهم', '1', 'مدير القسم'], ['من 15,001 إلى 80,000 درهم', '3', 'المدير المالي'], ['أكثر من 80,000 درهم', '3', 'المدير العام']], 'لا تزيد الدفعة المقدمة على 20%.'),
  D('مذكرة.docx', { b: 'مذكرة داخلية - طلب شراء' }, 'التاريخ: 6 يناير 2027', 'من: قسم الخدمات العامة', 'إلى: المدير المالي', 'نرجو الموافقة على شراء 6 آلات تصوير من شركة النورس للتجهيزات بمبلغ 47,400 درهم دون الضريبة.', 'حصلنا على ثلاثة عروض: شركة النورس للتجهيزات 47,400 درهم، مؤسسة الرافد 49,800 درهم، شركة سما المكاتب 51,000 درهم.', 'الدفعة المقدمة 20% والباقي بعد التسليم.', 'موافق: هاني العبدالله، المدير المالي، 8 يناير 2027'),
  D('عرض النورس.docx', 'شركة النورس للتجهيزات', { b: 'عرض سعر رقم 5530' }, 'التاريخ: 3 يناير 2027', [['الصنف', 'العدد', 'السعر', 'القيمة'], ['آلة تصوير متعددة الوظائف', '6', '7,900', '47,400'], ['الإجمالي دون الضريبة', '', '', '47,400']], 'شروط الدفع: 20% مقدماً و80% بعد التسليم'),
  D('عرض الرافد.docx', 'مؤسسة الرافد', { b: 'عرض سعر رقم 118' }, 'التاريخ: 4 يناير 2027', 'آلات تصوير عدد 6 بسعر 8,300 درهم للآلة', 'الإجمالي: 49,800 درهم دون الضريبة'),
  D('عرض سما.docx', 'شركة سما المكاتب', { b: 'عرض أسعار رقم 2027/9' }, 'التاريخ: 4 يناير 2027', '6 آلات تصوير × 8,500 درهم = 51,000 درهم دون الضريبة'),
];
F.jetSki = () => [
  D('Rental agreement.docx', { b: 'BOAT RENTAL AGREEMENT' }, [['Agreement no. / رقم الاتفاقية', 'BR-407'], ['Date / التاريخ', '3 November 2027 / 3 نوفمبر 2027'], ['Owner / المالك', 'Sea Breeze Boats LLC / شركة نسيم البحر للقوارب ذ.م.م'], ['Renter / المستأجر', 'Coral Dive Club / نادي كورال للغوص']], [['1. The Owner rents out 3 boats from 1 December 2027 to 29 February 2028.', '1. يؤجر المالك 3 قوارب من 1 ديسمبر 2027 إلى 29 فبراير 2028.'], ['2. The rent for one boat is AED 8,000 per month, in total AED 72,000 for 3 months.', '2. إيجار القارب الواحد 8,000 درهم شهرياً، والإجمالي 72,000 درهم عن 3 أشهر.'], ['3. The deposit is AED 10,000. The Owner returns it within 14 days after the end of the rent.', '3. التأمين 10,000 درهم، ويعيده المالك خلال 14 يوماً من انتهاء الإيجار.'], ['4. The Renter must not use the boats at night.', '4. يجب على المستأجر عدم استخدام القوارب ليلاً.'], ['5. The Owner pays for the insurance.', '5. يتحمل المالك تكلفة التأمين على القوارب.']], 'Owner ______________   Renter ______________'),
  D('Schedule.docx', { b: 'Schedule of payments to Agreement BR-407' }, [['Month', 'Due', 'AED'], ['December 2027', '1 December 2027', '24,000'], ['January 2028', '1 January 2028', '24,000'], ['February 2028', '1 February 2028', '24,000'], ['Total', '', '72,000'], ['Deposit (returned)', '1 December 2027', '10,000']]),
];
F.menu = () => [
  D('Order.docx', { b: 'PURCHASE ORDER' }, 'PO number: 45-0092', 'Date: 12 March 2027', 'Vendor: Oven & Stone Bakery LLC', 'Ship to: Hillside Hotel, kitchen', [['Item', 'Boxes', 'Pieces in a box', 'Price per box', 'Amount'], ['Croissant, frozen', '30', '60', '95.00', '2,850.00'], ['Baguette, frozen', '24', '25', '70.00', '1,680.00'], ['Mini cake', '12', '48', '110.00', '1,320.00'], ['Total', '66', '', '', '5,850.00']], 'All prices without VAT', 'Approved: M. Ferreira'),
  T('delivery.txt', 'OVEN & STONE BAKERY LLC\nDELIVERY NOTE 20713\nDate: 15 March 2027\nYour order: 45-0092\n\nCroissant, frozen - 30 boxes\nBaguette, frozen - 24 boxes\nMini cake - 12 boxes\n\nTemperature on arrival: -18 C\nReceived by: T. Quist\n'),
  D('Invoice.docx', 'Oven & Stone Bakery LLC', { b: 'INVOICE' }, 'Invoice 9931 / 16 March 2027', 'Customer: Hillside Hotel', 'PO 45-0092, delivery note 20713', [['Item', 'Boxes', 'Price', 'Amount'], ['Croissant, frozen', '30', '95.00', '2,850.00'], ['Baguette, frozen', '24', '70.00', '1,680.00'], ['Mini cake', '12', '110.00', '1,320.00']], [['Net', '5,850.00'], ['VAT 5%', '292.50'], ['Total AED', '6,142.50']], 'Payment within 14 days'),
];
F.arResearch = () => [
  D('قرار.docx', 'جامعة الواحة', { b: 'قرار مدير الجامعة رقم (88) لسنة 2027' }, 'بتاريخ 2 مارس 2027', 'بعد الاطلاع على توصية لجنة البحث العلمي، تقرر:', 'مادة (1): يُصرف دعم بحثي لأربعة (4) باحثين وفق الجدول المرفق.', 'مادة (2): إجمالي الدعم 140,000 درهم (مائة وأربعون ألف درهم).', 'مادة (3): يقدم كل باحث تقريراً نهائياً في موعد أقصاه 30 نوفمبر 2027.', 'مدير الجامعة: ____________ أ.د. منصور الهاشمي'),
  D('الجدول.docx', { b: 'جدول الدعم البحثي' }, 'مرفق بالقرار رقم (88) لسنة 2027', [['م', 'الباحث', 'الكلية', 'عنوان البحث', 'المبلغ بالدرهم'], ['1', 'د. أمل جمال', 'العلوم', 'تحلية المياه بالطاقة الشمسية', '45,000'], ['2', 'د. بدر سليم', 'الهندسة', 'مواد البناء الخفيفة', '38,000'], ['3', 'د. رنا فتحي', 'التربية', 'القراءة في الصفوف الأولى', '22,000'], ['4', 'د. وليد شكري', 'العلوم', 'نباتات الصحراء', '35,000'], ['', 'المجموع', '', '', '140,000']]),
];
F.solarHeater = () => [
  D('Contract.docx', { b: 'SUPPLY AND INSTALLATION CONTRACT' }, { b: 'عقد توريد وتركيب' }, [['Contract No. / رقم العقد', 'SI-0633'], ['Date / التاريخ', '21/06/2027'], ['Buyer / المشتري', 'Desert Rose Hotel LLC / شركة فندق وردة الصحراء ذ.م.م'], ['Seller / البائع', 'Sunward Heating LLC / شركة صن وورد للتدفئة ذ.م.م']], [['No.', 'English', 'العربية', 'م'], ['1', 'The Seller supplies and installs 14 solar water heaters according to Schedule A.', 'يورد البائع ويركب 14 سخاناً شمسياً وفق الجدول أ.', '1'], ['2', 'The Contract Price is AED 98,700 (ninety-eight thousand seven hundred dirhams), VAT is added.', 'ثمن العقد 98,700 درهم (ثمانية وتسعون ألفاً وسبعمائة درهم)، وتضاف إليه الضريبة.', '2'], ['3', 'Payment: 20% on signing, 50% on delivery, 30% after installation.', 'الدفع: 20% عند التوقيع، 50% عند التسليم، 30% بعد التركيب.', '3'], ['4', 'Delivery takes place within 6 weeks. Installation is completed by 30 September 2027.', 'يتم التسليم خلال 6 أسابيع، ويكتمل التركيب في موعد أقصاه 30 سبتمبر 2027.', '4'], ['5', 'The guarantee is five years. The Seller repairs defects free of charge.', 'مدة الضمان خمس سنوات، ويصلح البائع العيوب دون مقابل.', '5'], ['6', 'The Buyer may cancel the contract if the delivery is more than 30 days late.', 'يحق للمشتري إلغاء العقد إذا تأخر التسليم أكثر من 30 يوماً.', '6'], ['7', 'Disputes are settled by the courts of Dubai.', 'تفصل محاكم دبي في النزاعات.', '7']], 'Signed for the Buyer / عن المشتري', '________________', 'Signed for the Seller / عن البائع', '________________'),
  S('Schedule A.xlsx', [['Schedule A - الجدول أ'], ['Contract / العقد', 'SI-0633'], [], ['Item / الصنف', 'Unit / الوحدة', 'Qty / الكمية', 'Unit price / سعر الوحدة', 'Total / الإجمالي'], ['Solar heater 300 l / سخان شمسي 300 لتر', 'pc', 14, 5450, 76300], ['Installation / التركيب', 'pc', 14, 1200, 16800], ['Pipes and valves / أنابيب وصمامات', 'set', 14, 400, 5600], ['Total without VAT / الإجمالي دون الضريبة', '', '', '', 98700]]),
];
F.workshopRent = () => [
  D('Agreement.docx', { b: 'AGREEMENT FOR THE USE OF A WORKSHOP' }, 'Reference: WS/88/2027', 'Made on 30 August 2027 in Fujairah between Hajar Industrial Park LLC (the "Park") and Copper Bird Jewellery FZE (the "Tenant").', { b: 'A. Premises' }, 'The Park gives the Tenant workshop No. 5 with an area of 85 square metres.', { b: 'B. Term' }, 'The agreement is in force from 15 September 2027 to 14 September 2028.', { b: 'C. Money' }, 'The annual fee is AED 51,000. It is paid in two instalments of AED 25,500: the first on 15 September 2027, the second on 15 March 2028.', 'A deposit of AED 5,000 is paid on the signature and returned after the end of the term.', { b: 'D. Duties of the Tenant' }, 'The Tenant shall not store gas bottles in the workshop. The Tenant pays for electricity and water.', { b: 'E. End of the agreement' }, 'Each party may end the agreement with three (3) months\' written notice.', 'For the Park: ______________', 'For the Tenant: ______________'),
  D('Invoice.docx', 'Hajar Industrial Park LLC', { b: 'INVOICE' }, [['Invoice number', 'HIP-27-1902'], ['Invoice date', '1 September 2027'], ['Customer', 'Copper Bird Jewellery FZE'], ['Agreement', 'WS/88/2027'], ['Due date', '15 September 2027']], [['Description', 'AED'], ['First instalment of the annual fee', '25,500.00'], ['Deposit', '5,000.00'], ['Total', '30,500.00']], 'No VAT is charged on this invoice.'),
];
F.arLaundry = () => [
  D('عقد خدمات.docx', { b: 'عقد خدمات غسيل وكي' }, 'رقم: خ-2027-119', 'أبرم هذا العقد بتاريخ 3 أغسطس 2027 بين:', '1) منتجع اللؤلؤ الأزرق (الطرف الأول)', '2) مغسلة النقاء الحديثة ذ.م.م (الطرف الثاني)', 'البند الأول: يقوم الطرف الثاني بغسيل وكي بياضات المنتجع ثلاث مرات في الأسبوع.', 'البند الثاني: سعر الكيلوغرام الواحد 6.50 درهم غير شامل الضريبة.', 'البند الثالث: يدفع الطرف الأول قيمة الفاتورة الشهرية خلال 20 يوماً من تاريخها.', 'البند الرابع: يسري العقد لمدة سنة من 1 سبتمبر 2027 إلى 31 أغسطس 2028.', 'البند الخامس: إذا تلفت القطعة يدفع الطرف الثاني قيمتها.'),
  S('كشف الكميات سبتمبر.xlsx', [['كشف الكميات - سبتمبر 2027 - العقد خ-2027-119'], ['الأسبوع', 'الوزن (كغ)'], ['الأسبوع الأول', 410], ['الأسبوع الثاني', 385], ['الأسبوع الثالث', 420], ['الأسبوع الرابع', 405], ['المجموع', 1620]]),
  D('فاتورة سبتمبر.docx', { b: 'فاتورة ضريبية' }, 'رقم الفاتورة: 4471', 'التاريخ: 30 سبتمبر 2027', 'مغسلة النقاء الحديثة ذ.م.م', 'السادة: منتجع اللؤلؤ الأزرق', 'العقد: خ-2027-119', [['البيان', 'الوزن (كغ)', 'سعر الكيلوغرام', 'المبلغ'], ['غسيل وكي - سبتمبر 2027', '1,620', '6.50', '10,530.00'], ['ضريبة القيمة المضافة 5%', '', '', '526.50'], ['الإجمالي', '', '', '11,056.50']]),
];
F.robots = () => [
  D('LPO.docx', { b: 'LOCAL PURCHASE ORDER' }, [['LPO No.', 'LPO-3391'], ['Date', '18 January 2027'], ['Supplier', 'Tinker Robotics FZCO'], ['Your quotation', 'TR-Q-207 dated 11 January 2027'], ['Delivery to', 'Bright Minds Centre, Sharjah']], [['Sr.', 'Description', 'Qty', 'Unit Price', 'Total'], ['1', 'Robot kit "Beetle"', '18', '640.00', '11,520.00'], ['2', 'Spare battery', '36', '45.00', '1,620.00'], ['3', 'Teacher guide', '6', '110.00', '660.00'], ['', '', '', 'Sub Total', '13,800.00'], ['', '', '', 'Discount 10%', '1,380.00'], ['', '', '', 'Net', '12,420.00'], ['', '', '', 'VAT 5%', '621.00'], ['', '', '', 'Grand Total', '13,041.00']], 'Payment: 30 days after delivery'),
  D('GRN.docx', { b: 'GOODS RECEIVED NOTE' }, 'GRN 0415 - 2 February 2027', 'LPO-3391 - Tinker Robotics FZCO', [['Description', 'Ordered', 'Received', 'Damaged'], ['Robot kit "Beetle"', '18', '18', '0'], ['Spare battery', '36', '36', '0'], ['Teacher guide', '6', '6', '0']], 'Storekeeper: Bijoy Das'),
  D('Tax invoice.docx', 'Tinker Robotics FZCO', { b: 'TAX INVOICE' }, 'No. TR-INV-0911', 'Date: 3 February 2027', 'Bill to: Bright Minds Centre', 'Your LPO: LPO-3391. GRN: 0415', [['Description', 'Qty', 'Rate', 'Disc.', 'Net amount'], ['Robot kit "Beetle"', '18', '640.00', '10%', '10,368.00'], ['Spare battery', '36', '45.00', '10%', '1,458.00'], ['Teacher guide', '6', '110.00', '10%', '594.00'], ['Total before VAT', '', '', '', '12,420.00'], ['VAT 5%', '', '', '', '621.00'], ['Total AED', '', '', '', '13,041.00']], 'Amount in words: thirteen thousand forty-one dirhams only', 'Due date: 4 March 2027'),
];
F.gulfTour = () => [
  D('Order.docx', 'Meadow International University', { b: 'ORDER' }, 'No. 512-O', 'of 6 October 2027', { b: 'On the study tour to Muscat' }, 'To strengthen practical skills, I ORDER:', '1. To send the students and the staff named below to Muscat, Oman, from 24 to 27 October 2027 (4 days):', [['No.', 'Name', 'Group', 'Role'], ['1', 'Alan Moore', 'MG-301', 'student'], ['2', 'Beatriz Lima', 'MG-301', 'student'], ['3', 'Chen Wei', 'MG-302', 'student'], ['4', 'Dalal Yusuf', 'MG-302', 'student'], ['5', 'Erik Olsen', 'MG-302', 'student'], ['6', 'Prof. Hana Suzuki', '', 'head of the group']], '2. The tour is for five students and one member of staff.', '3. The University pays the costs of AED 14,400, see the estimate.', '4. Prof. Hana Suzuki gives a report by 5 November 2027.', 'Vice-Rector ____________ R. Dlamini'),
  S('Estimate.xlsx', [['Estimate for the study tour, Order No. 512-O'], ['Expense', 'Persons', 'Rate, AED', 'Days / nights', 'Amount, AED'], ['Bus', 6, 300, 1, 1800], ['Hotel', 6, 450, 3, 8100], ['Meals', 6, 150, 4, 3600], ['Museum tickets', 6, 150, 1, 900], ['Total', '', '', '', 14400]]),
];
F.arOvertime = () => [
  D('قرار العمل الإضافي.docx', 'شركة ميناء الخليج للخدمات اللوجستية', { b: 'قرار رقم م.ع/17/2027' }, 'التاريخ: 5 ديسمبر 2027', 'الموضوع: العمل الإضافي في شهر نوفمبر 2027', '1- يُصرف بدل عمل إضافي لخمسة (5) موظفين من قسم المستودعات.', '2- إجمالي البدل 7,840 درهماً.', '3- يُصرف البدل مع راتب شهر ديسمبر 2027.', '4- يُرفق كشف الساعات بهذا القرار.', 'المدير العام: ____________'),
  D('كشف الساعات.docx', { b: 'كشف ساعات العمل الإضافي - نوفمبر 2027' }, 'مرفق بالقرار رقم م.ع/17/2027', [['م', 'الموظف', 'عدد الساعات', 'أجر الساعة', 'المبلغ (درهم)'], ['1', 'بلال حمدان', '32', '56', '1,792'], ['2', 'جمال عاشور', '28', '56', '1,568'], ['3', 'رائد نصار', '30', '56', '1,680'], ['4', 'سامر دياب', '26', '56', '1,456'], ['5', 'هشام طه', '24', '56', '1,344'], ['المجموع', '', '140', '', '7,840']]),
];
F.scholar = () => [
  D('Decision.docx', { b: 'DECISION OF THE SCHOLARSHIP COMMITTEE' }, 'Decision number: SC/2027/07', 'Date of the meeting: 14 September 2027', 'Present: Dr Olga Novak (chair), Dr Samir Aziz, Ms Pia Lund', '1. The committee gives scholarships to seven students for the academic year 2027/2028.', '2. The scholarships are AED 126 thousand in all.', '3. The names and amounts are in the table "Scholarships 2027".', 'Chair ____________ Olga Novak'),
  S('Scholarships 2027.xlsx', [['Scholarships 2027, decision SC/2027/07', '', '', ''], ['Student', 'Student ID', 'Programme', 'AED thousand'], ['Amina Bello', 'S-20411', 'Nursing', 20], ['Boris Ilic', 'S-20436', 'Nursing', 15], ['Clara Weiss', 'S-20458', 'Pharmacy', 20], ['Deepak Nair', 'S-20471', 'Pharmacy', 18], ['Elif Demir', 'S-20483', 'Biology', 15], ['Felix Mbeki', 'S-20497', 'Biology', 18], ['Grace Lim', 'S-20502', 'Nursing', 20], ['Total', '', '', 126]]),
];
F.lawnmower = () => [
  D('Policy.docx', { b: 'Procurement policy of Oasis Golf Club' }, { b: '1. Who approves' }, 'A department head may approve purchases of up to AED 25,000. Purchases over AED 25,000 and up to AED 150,000 require the approval of the Finance Director. Anything over AED 150,000 goes to the Board.', { b: '2. Quotations' }, 'At least two quotations are needed for purchases over AED 10,000 and at least three for purchases over AED 50,000.', { b: '3. Payment' }, 'No advance payment may exceed 30 percent. Payment terms shorter than 15 days are not accepted.', { b: '4. Warranty' }, 'Machines must have a warranty of at least 12 months.'),
  D('Memo.docx', { b: 'MEMO' }, 'To: Laila Rahman, Finance Director', 'From: Grounds Department', 'Date: 9 February 2027', 'Subject: purchase of two ride-on mowers', 'We need two ride-on mowers before the spring season. We have asked three dealers:', [['Dealer', 'Price for two, AED', 'Warranty', 'Delivery'], ['Green Blade Machinery LLC', '68,000', '24 months', '3 weeks'], ['Turf Masters Trading LLC', '71,500', '24 months', '2 weeks'], ['Fairway Equipment FZE', '74,200', '12 months', '1 week']], 'We recommend Green Blade Machinery LLC: the lowest price and a long warranty. Advance 25%, the rest 30 days after delivery.', 'Prices are without VAT.', 'Approved: Laila Rahman, 11 February 2027'),
  D('Green Blade offer.docx', 'Green Blade Machinery LLC', { b: 'Offer GB-1188' }, 'Date: 2 February 2027', 'Two ride-on mowers RX-5 at AED 34,000 each', 'Total: AED 68,000, VAT not included', 'Advance 25%, balance 30 days after delivery', 'Warranty 24 months, delivery 3 weeks'),
  D('Turf Masters offer.docx', 'Turf Masters Trading LLC', { b: 'Quotation TM/27/054' }, 'Date: 3 February 2027', '2 mowers, AED 71,500 excluding VAT, warranty 24 months'),
  D('Fairway offer.docx', 'Fairway Equipment FZE', { b: 'QUOTE F-9020' }, 'Date: 4 February 2027', 'Mower Park 200, 2 units x AED 37,100 = AED 74,200 (excl. VAT)'),
];
F.arClinicChairs = () => [
  D('نظام المشتريات.docx', { b: 'نظام المشتريات في مجموعة عيادات الشفاء' }, 'المادة 1: يوافق مدير العيادة على المشتريات التي لا تتجاوز 20,000 درهم.', 'المادة 2: يوافق المدير التنفيذي على المشتريات التي تزيد على 20,000 درهم ولا تتجاوز 120,000 درهم.', 'المادة 3: تتطلب المشتريات التي تزيد على 20,000 درهم ثلاثة عروض أسعار على الأقل.', 'المادة 4: الحد الأقصى للدفعة المقدمة 25% من قيمة الشراء.', 'المادة 5: لا تقل مدة الضمان عن 12 شهراً.'),
  D('أمر شراء.docx', { b: 'أمر شراء رقم ش-0274' }, 'التاريخ: 17 يونيو 2027', 'إلى: شركة الراحة للأثاث الطبي', 'بناءً على عرضكم رقم 8840 نطلب توريد:', [['الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'], ['كرسي انتظار ثلاثي', '20', '960', '19,200'], ['كرسي طبيب', '8', '1,350', '10,800'], ['الإجمالي دون الضريبة', '', '', '30,000']], 'الدفعة المقدمة: 25%. التوريد خلال 30 يوماً. الضمان 18 شهراً.', 'اعتمده: نبيل فارس، المدير التنفيذي'),
  D('عرض 8840.docx', 'شركة الراحة للأثاث الطبي', { b: 'عرض أسعار رقم 8840' }, 'التاريخ: 8 يونيو 2027', [['الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'], ['كرسي انتظار ثلاثي', '20', '960', '19,200'], ['كرسي طبيب', '8', '1,350', '10,800'], ['المجموع دون الضريبة', '', '', '30,000']], 'الضمان 18 شهراً. الدفعة المقدمة 25%. التوريد خلال 30 يوماً.'),
  D('عرض 2.docx', 'مؤسسة ركن العيادة', { b: 'عرض سعر رقم 301' }, 'التاريخ: 9 يونيو 2027', 'الإجمالي: 32,400 درهم دون الضريبة'),
  D('عرض 3.docx', 'شركة النخبة للتجهيز الطبي', { b: 'عرض سعر رقم 27-566' }, 'التاريخ: 10 يونيو 2027', 'الإجمالي: 33,750 درهم دون الضريبة'),
];
F.audit = () => [
  D('Engagement letter.docx', 'Kestrel Audit LLC', '4 October 2027', 'To: Lotus Trading LLC', { b: 'Engagement letter EL-27-61' }, 'Dear Ms Farah,', 'We are pleased to confirm the terms of our work.', '1. We audit the annual accounts of Lotus Trading LLC for the year that ends on 31 December 2027.', '2. Our fee is AED 38,000 plus VAT. We send an invoice for 50% at the start and for 50% with the report.', '3. We deliver the report not later than 31 March 2028.', '4. Our invoices are payable within 14 days.', 'Yours sincerely,', 'Daniel Brook, Partner', 'Accepted for Lotus Trading LLC: ______________'),
  D('First invoice.docx', 'Kestrel Audit LLC', { b: 'Tax invoice KA-2210' }, 'Date: 11 January 2028', 'Client: Lotus Trading LLC', 'Engagement letter EL-27-61', [['Service', 'Amount, AED'], ['Audit 2027, first part (50%)', '19,000.00'], ['VAT 5%', '950.00'], ['Total due', '19,950.00']], 'Payable by 25 January 2028'),
];
F.arabicBooks = () => [
  D('Contract.docx', { b: 'عقد نشر / PUBLISHING CONTRACT' }, 'No. PB-2027-15 / رقم PB-2027-15', '12 May 2027 / 12 مايو 2027', 'The Publisher: Dar Al Hibr LLC. The Author: Ms Reem Othman.', 'الناشر: دار الحبر ذ.م.م. المؤلفة: السيدة ريم عثمان.', { b: '1. Work / العمل' }, 'The Author gives the Publisher the text of the book "The Sea Road" by 1 October 2027.', 'تسلم المؤلفة للناشر نص كتاب "طريق البحر" في موعد أقصاه 1 أكتوبر 2027.', { b: '2. Fee / الأتعاب' }, 'The Publisher pays the Author AED 24,000: AED 8,000 at the signature and AED 16,000 after the text is accepted.', 'يدفع الناشر للمؤلفة 24,000 درهم: 8,000 درهم عند التوقيع و16,000 درهم بعد قبول النص.', { b: '3. Print / الطباعة' }, 'The first print run is 2,000 copies. The Author receives 25 free copies.', 'الطبعة الأولى 2,000 نسخة، وتحصل المؤلفة على 25 نسخة مجانية.', { b: '4. Rights / الحقوق' }, 'The Publisher must not change the text without the consent of the Author.', 'لا يجوز للناشر تعديل النص دون موافقة المؤلفة.', { b: '5. Term / المدة' }, 'The contract is valid for 4 years.', 'مدة العقد 4 سنوات.', 'Publisher / الناشر ________________', 'Author / المؤلفة ________________'),
];
F.stands = () => [
  D('Order confirmation.docx', { b: 'ORDER CONFIRMATION' }, 'Expo Build Services LLC', 'Our number: OC-7741', 'Date: 7 October 2027', 'Customer: Azure Bank PJSC', 'Event: Career Fair, Dubai, 8 to 10 November 2027', [['Service', 'Quantity', 'Price', 'Sum'], ['Exhibition stand 4 x 6 m', '2', '18,500', '37,000'], ['LED screen, 3 days', '4', '1,750', '7,000'], ['Hostess, 3 days', '3', '2,100', '6,300'], ['Total, AED', '', '', '50,300']], 'VAT 5%: AED 2,515', 'Total with VAT: AED 52,815', 'Payment: 40% (AED 21,126) before 20 October 2027, the rest (AED 31,689) after the event'),
  T('mail.txt', 'From: Omar Siddiq <o.siddiq@azurebank.example>\nTo: Expo Build Services\nDate: 14 October 2027\nSubject: Career Fair, order OC-7741\n\nHello,\nwe need only 2 hostesses instead of 3. Everything else stays the same. Please confirm.\nOmar\n\nFrom: Expo Build Services\nDate: 14 October 2027\n\nHello Omar,\nconfirmed, 2 hostesses. The new total without VAT is AED 48,200.\nRita\n'),
  D('Invoice.docx', { b: 'TAX INVOICE' }, 'Expo Build Services LLC', 'Invoice EB-3018 dated 12 November 2027', 'Azure Bank PJSC', 'Order confirmation OC-7741', [['Service', 'Quantity', 'Price', 'Sum'], ['Exhibition stand 4 x 6 m', '2', '18,500', '37,000'], ['LED screen, 3 days', '4', '1,750', '7,000'], ['Hostess, 3 days', '2', '2,100', '4,200'], ['Total', '', '', '48,200'], ['VAT 5%', '', '', '2,410'], ['Total with VAT', '', '', '50,610'], ['Paid before the event', '', '', '-21,126'], ['To pay', '', '', '29,484']]),
];
F.vanLease = () => [
  D('Lease.docx', { b: 'VEHICLE LEASE AGREEMENT' }, 'Contract ref: VL-2027/33 | Signed in Ajman on 14 February 2027', { b: 'Parties' }, 'Lessor: Quick Wheels Rent a Car LLC', 'Lessee: Olive Branch Catering LLC', { b: 'Vehicles and rent' }, [['Vehicle', 'Plate', 'Monthly rent, AED'], ['Toyota Hiace 2025', 'D 45120', '3,200'], ['Toyota Hiace 2025', 'D 45121', '3,200'], ['Nissan Urvan 2024', 'C 88017', '2,900'], ['Total per month', '', '9,300']], { b: 'Term' }, 'Twelve months from 1 March 2027. The total rent for the term is AED 111,600, VAT extra.', { b: 'Conditions' }, 'Each vehicle may drive up to 3,000 km a month. Every further kilometre costs AED 0.40.', 'The Lessor pays for service and insurance. The Lessee pays fuel and traffic fines.', 'If a vehicle stands in the workshop for more than 24 hours, the Lessor gives another one.', 'The Lessee pays the rent in advance, by the 5th day of each month.', 'Lessor ______________    Lessee ______________'),
  D('Invoice April.docx', { b: 'TAX INVOICE No. QW-2204' }, 'Quick Wheels Rent a Car LLC', 'Invoice date: 1 April 2027', 'To: Olive Branch Catering LLC', 'Agreement VL-2027/33, rent for April 2027', [['Vehicle', 'Days', 'AED'], ['D 45120', '30', '3,200.00'], ['D 45121', '30', '3,200.00'], ['C 88017', '30', '2,900.00'], ['Extra km in March: 250 km x 0.40', '', '100.00'], ['Net', '', '9,400.00'], ['VAT 5%', '', '470.00'], ['Total', '', '9,870.00']], 'Pay by 5 April 2027'),
];
F.arThesis = () => [
  D('قرار تشكيل لجان.docx', 'جامعة الأفق', { b: 'قرار عميد كلية الدراسات العليا رقم 64 لسنة 2027' }, 'بتاريخ 18 أبريل 2027', 'بشأن تشكيل لجان مناقشة رسائل الماجستير', 'المادة 1: تشكل لجان مناقشة أربع رسائل وفق الجدول الآتي:', [['م', 'الطالب', 'الرقم الجامعي', 'المشرف', 'رئيس اللجنة', 'موعد المناقشة'], ['1', 'أحمد زيدان', '20250114', 'د. نجلاء عمر', 'أ.د. فيصل الراشد', '10 مايو 2027'], ['2', 'خديجة بلال', '20250131', 'د. طارق حسين', 'أ.د. فيصل الراشد', '11 مايو 2027'], ['3', 'سيف الهاشمي', '20250142', 'د. نجلاء عمر', 'أ.د. منى السيد', '12 مايو 2027'], ['4', 'لينا فارس', '20250177', 'د. طارق حسين', 'أ.د. منى السيد', '13 مايو 2027']], 'المادة 2: تعقد المناقشات في القاعة 105 الساعة العاشرة صباحاً.', 'المادة 3: ترفع اللجان تقاريرها خلال 7 أيام من تاريخ المناقشة.', 'عميد الكلية ______________'),
  D('إعلان.docx', { b: 'إعلان مواعيد المناقشات' }, 'استناداً إلى القرار رقم 64 لسنة 2027، تعقد مناقشات رسائل الماجستير في القاعة 105:', 'أحمد زيدان - 10 مايو 2027', 'خديجة بلال - 11 مايو 2027', 'سيف الهاشمي - 12 مايو 2027', 'لينا فارس - 13 مايو 2027', 'تبدأ كل مناقشة في الساعة 10:00.'),
];
F.renovation = () => [
  D('Contract.docx', { b: 'CONTRACT FOR RENOVATION WORKS No. 07-RW/2027' }, 'Sharjah, 3 March 2027', 'Blue Lagoon Clinic LLC ("Employer") and Master Hands Renovation LLC ("Contractor") agree as follows.', '1. The Contractor renovates the ground floor of the clinic (240 square metres) according to the bill of quantities in Annex 1.', '2. The price is a lump sum of AED 187,500.00 (one hundred eighty-seven thousand five hundred), VAT not included.', '3. The Employer pays: 25% advance, 50% after the completion of the wall and floor works, 20% after the handover, 5% after the end of the defects period.', '4. The works start on 15 March 2027 and end on 15 May 2027.', '5. For every day of delay the Contractor pays 0.1% of the price, not more than 5% in total.', '6. The defects period is 12 months from the handover.', '7. The Contractor insures the works for at least AED 500,000.', '8. Changes to this contract are valid only in writing.', 'Employer: ____________________', 'Contractor: ____________________'),
  S('Annex 1.xlsx', [['Annex 1 to Contract No. 07-RW/2027. Bill of quantities'], [], ['Pos.', 'Work', 'Unit', 'Quantity', 'Rate', 'Amount'], ['A', 'Preparation', '', '', '', ''], ['A1', 'Removal of old floor', 'm2', 240, 25, 6000], ['A2', 'Protection of windows', 'lot', 1, 1500, 1500], ['', 'Subtotal A', '', '', '', 7500], ['B', 'Floors and walls', '', '', '', ''], ['B1', 'Vinyl floor', 'm2', 240, 210, 50400], ['B2', 'Painting of walls', 'm2', 620, 45, 27900], ['B3', 'Suspended ceiling', 'm2', 240, 190, 45600], ['', 'Subtotal B', '', '', '', 123900], ['C', 'Doors and lights', '', '', '', ''], ['C1', 'Door with frame', 'pc', 14, 2150, 30100], ['C2', 'LED panel', 'pc', 65, 400, 26000], ['', 'Subtotal C', '', '', '', 56100], ['', 'TOTAL A + B + C', '', '', '', 187500]]),
  D('Advance invoice.docx', 'Master Hands Renovation LLC', { b: 'Invoice 2027-0311 (advance)' }, 'Date: 5 March 2027', 'Contract No. 07-RW/2027', 'Advance payment, 25% of AED 187,500.00: AED 46,875.00', 'VAT 5%: AED 2,343.75', 'Amount due: AED 49,218.75'),
];
F.translate = () => [
  D('Purchase order.docx', { b: 'Purchase Order 4500' }, 'Buyer: Horizon Legal Consultants', 'Vendor: Lingua Bridge Translation FZE', 'PO date: 12 October 2027', 'Please translate the attached documents from Arabic to English.', [['Document', 'Pages', 'Price per page', 'Total'], ['Shareholders agreement', '46', '55.00', '2,530.00'], ['Court decision', '18', '55.00', '990.00'], ['Certificates (urgent, +50%)', '4', '82.50', '330.00'], ['Total AED', '68', '', '3,850.00']], 'Delivery: certificates within 24 hours, the rest by 20 October 2027.', 'Prices include VAT.'),
  D('Vendor invoice.docx', { b: 'INVOICE LB/1093' }, 'Lingua Bridge Translation FZE, date 21 October 2027', 'Your PO 4500 of 12 October 2027', 'Translation AR-EN, 64 pages at AED 55.00 = AED 3,520.00', 'Urgent translation, 4 pages at AED 82.50 = AED 330.00', 'Total including VAT: AED 3,850.00', 'Payable within 30 days'),
];
F.internOrder = () => [
  D('Order internship.docx', 'NORTH COAST UNIVERSITY', { b: "DEAN'S ORDER" }, 'No. 97-I, 30 August 2027', { b: 'On the internship of 4th year students of the Faculty of Engineering' }, '1. Six students of group ME-41 do their internship from 6 September to 29 October 2027 (8 weeks) at the companies in the annex.', '2. Dr. Paulo Mendes is the supervisor from the University.', '3. The supervisor visits every company at least once.', '4. The students hand in their reports by 5 November 2027. The defence of the reports is on 9 November 2027.', 'Dean ____________ Prof. S. Ivanova'),
  D('Annex.docx', "Annex to the Dean's Order No. 97-I of 30 August 2027", [['Company', 'Students', 'Mentor at the company'], ['Gulf Turbines LLC', 'Marko Petrov, Yara Salem', 'Eng. Tobias Krug'], ['Sea Port Cranes FZE', 'Ali Raza, Nora Lindt', 'Eng. Huda Karam'], ['Cool Air Systems LLC', 'Jin Park, Omar Fadel', 'Eng. Vikram Rao']]),
  D('Letter to company.docx', 'North Coast University', '31 August 2027', 'To: Gulf Turbines LLC', 'Dear Mr Krug,', 'According to the Dean\'s Order No. 97-I, two students, Marko Petrov and Yara Salem, will do their internship at your company from 6 September to 29 October 2027.', 'Please give them access and safety training on the first day.', 'Yours sincerely,', 'Dr. Paulo Mendes'),
];
F.arPhones = () => [
  D('طلب شراء.docx', { b: 'طلب شراء داخلي رقم 58-2027' }, 'الإدارة الطالبة: إدارة المبيعات', 'التاريخ: 9 فبراير 2027', [['الصنف', 'الكمية', 'السعر التقديري للوحدة', 'الإجمالي التقديري'], ['هاتف ذكي 256 جيجابايت', '15', '2,300', '34,500'], ['غطاء حماية', '15', '60', '900'], ['المجموع التقديري', '', '', '35,400']], 'سبب الشراء: استبدال الأجهزة القديمة.', 'اعتماد مدير المشتريات: موافق، 10 فبراير 2027'),
  D('عرض السعر.docx', 'شركة نقطة الاتصال للهواتف', { b: 'عرض سعر رقم 7112' }, 'التاريخ: 14 فبراير 2027', [['الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'], ['هاتف ذكي 256 جيجابايت', '15', '2,190', '32,850'], ['غطاء حماية', '15', '55', '825'], ['المجموع', '', '', '33,675'], ['الضريبة 5%', '', '', '1,683.75'], ['الإجمالي شامل الضريبة', '', '', '35,358.75']], 'مدة التوريد: 3 أيام عمل. صلاحية العرض: 14 يوماً.'),
  D('أمر الشراء.docx', { b: 'أمر شراء رقم 2027/301' }, 'التاريخ: 20 فبراير 2027', 'المورد: شركة نقطة الاتصال للهواتف', 'المرجع: عرض السعر رقم 7112 وطلب الشراء رقم 58-2027', [['الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'], ['هاتف ذكي 256 جيجابايت', '15', '2,190', '32,850'], ['غطاء حماية', '15', '55', '825'], ['المجموع قبل الضريبة', '', '', '33,675']], 'تضاف ضريبة القيمة المضافة 5%.', 'التسليم خلال 3 أيام عمل في مقر الشركة. الدفع خلال 30 يوماً من تاريخ الفاتورة.'),
];
F.summit = () => [
  D('Sponsorship agreement.docx', { b: 'SPONSORSHIP AGREEMENT' }, [['Agreement No.', 'SP-19'], ['Date', '2 May 2027'], ['Organiser', 'Bright Events FZ-LLC'], ['Sponsor', 'Amber Insurance Company PJSC'], ['Event', 'Safety Summit 2027, 18-19 October 2027, Dubai']], '1. The Sponsor takes the "Gold" package for USD 40,000.', '2. The package includes: a stand of 18 sq m, 10 tickets, the logo on all printed materials, one speech of 20 minutes.', '3. The Sponsor pays USD 20,000 by 1 June 2027 and USD 20,000 by 1 September 2027.', '4. If the Organiser moves the event by more than 60 days, the Sponsor can leave the agreement and gets the money back.', '5. The Sponsor sends the logo until 15 July 2027.', 'Organiser _____________ Sponsor _____________'),
  D('Package list.docx', { b: 'Sponsorship packages, Safety Summit 2027' }, [['Package', 'Price, USD', 'Stand', 'Tickets', 'Speech'], ['Platinum', '65,000', '30 sq m', '20', '30 minutes'], ['Gold', '40,000', '18 sq m', '10', '20 minutes'], ['Silver', '25,000', '12 sq m', '6', '-'], ['Bronze', '12,000', '6 sq m', '3', '-']], 'Prices do not include VAT.'),
];
F.greenhouse = () => [
  D('Offer.docx', 'AgroDome Systems GmbH', { b: 'OFFER 27-4410' }, 'Date: 11 January 2027. Valid until 28 February 2027', 'For: Al Barsha Farms LLC', 'We offer you one greenhouse 24 x 50 m:', [['Pos', 'Part', 'EUR'], ['1', 'Steel frame', '58,000'], ['2', 'Polycarbonate cover', '33,500'], ['3', 'Climate computer', '14,200'], ['4', 'Transport to Jebel Ali (CIF)', '6,300'], ['', 'Total', '112,000'], ['5', 'Option: shading screen', '7,900']], 'Delivery time: 14 weeks after the order. Payment: 40% with the order, 60% before the shipment.'),
  D('Contract.docx', { b: 'SALES CONTRACT AB-2027-6' }, 'between AgroDome Systems GmbH, Germany (Seller) and Al Barsha Farms LLC, UAE (Buyer), dated 19 February 2027', '1. The Seller delivers one greenhouse 24 x 50 m according to its offer 27-4410, with the shading screen.', '2. Price CIF Jebel Ali: EUR 119,900 (EUR 112,000 for the greenhouse and EUR 7,900 for the shading screen).', '3. Payment: 40% (EUR 47,960) with the order, 60% (EUR 71,940) before the shipment.', '4. Delivery time: 14 weeks after the first payment.', '5. Warranty: 24 months for the frame, 12 months for the climate computer.', '6. The contract is governed by the law of Germany.', 'Seller: ______________ Buyer: ______________'),
];
F.arCatering = () => [
  D('اتفاقية.docx', { b: 'اتفاقية تقديم خدمات الضيافة' }, 'رقم الاتفاقية: ض-41', 'التاريخ: 25 أكتوبر 2027', 'الطرف الأول: غرفة تجارة الساحل', 'الطرف الثاني: مؤسسة مائدة الكرم للضيافة', '1. يقدم الطرف الثاني خدمة الضيافة لحفل يوم 2 ديسمبر 2027 لعدد 250 ضيفاً.', '2. سعر الشخص الواحد 95 درهماً، والإجمالي 23,750 درهماً غير شامل الضريبة.', '3. يؤكد الطرف الأول العدد النهائي قبل 5 أيام من الحفل. ولا يقل العدد عن 200 ضيف.', '4. يدفع الطرف الأول 50% عند التوقيع و50% خلال 10 أيام بعد الحفل.', '5. إذا ألغي الحفل قبل أقل من 3 أيام، يدفع الطرف الأول 30% من القيمة.', 'الطرف الأول ____________ الطرف الثاني ____________'),
  T('رسالة.txt', 'من: غرفة تجارة الساحل\nإلى: مؤسسة مائدة الكرم للضيافة\nالتاريخ: 26 نوفمبر 2027\nالموضوع: الاتفاقية ض-41 - العدد النهائي\n\nالسادة الكرام،\nالعدد النهائي للضيوف هو 270 ضيفاً.\nمع التحية\n\nمن: مؤسسة مائدة الكرم للضيافة\nالتاريخ: 26 نوفمبر 2027\n\nتم، نؤكد العدد 270 ضيفاً بالسعر نفسه.\n'),
  D('فاتورة.docx', { b: 'فاتورة ضريبية رقم 1207' }, 'مؤسسة مائدة الكرم للضيافة', 'التاريخ: 4 ديسمبر 2027', 'السادة غرفة تجارة الساحل - الاتفاقية رقم ض-41', [['البيان', 'العدد', 'السعر', 'المبلغ'], ['ضيافة حفل 2 ديسمبر 2027', '270', '95.00', '25,650.00'], ['الضريبة 5%', '', '', '1,282.50'], ['الإجمالي', '', '', '26,932.50'], ['المدفوع عند التوقيع', '', '', '12,468.75'], ['المتبقي', '', '', '14,463.75']]),
];
F.dormFurniture = () => [
  D('Minutes.docx', { b: 'MINUTES No. 9 of the tender committee' }, '21 May 2027', 'Subject: beds and wardrobes for dormitory No. 2', 'Three offers came by the deadline.', [['Bidder', 'Offer No.', 'Price without VAT, AED', 'Delivery', 'Place'], ['Oak Line Furniture LLC', 'OL-882', '143,000', '30 days', '2'], ['Dune Interiors LLC', 'DI/27/19', '138,600', '35 days', '1'], ['Room & Co FZE', '27045', '151,250', '21 days', '3']], 'Decision: to sign the contract with Dune Interiors LLC for AED 138,600 without VAT.', 'Votes: 5 for, 0 against.'),
  D('Contract.docx', { b: 'SUPPLY CONTRACT No. TC-2027-31' }, 'Dated 28 May 2027', 'Customer: Student City Management LLC. Supplier: Dune Interiors LLC.', '1. The Supplier delivers 110 beds and 110 wardrobes to dormitory No. 2.', [['Goods', 'Qty', 'Unit price, AED', 'Sum, AED'], ['Bed 90 x 200 cm', '110', '520', '57,200'], ['Wardrobe, two doors', '110', '740', '81,400'], ['Total without VAT', '', '', '138,600'], ['VAT 5%', '', '', '6,930'], ['Total with VAT', '', '', '145,530']], '2. Delivery and assembly within 35 days after the signature.', '3. The Customer pays 100% within 20 days after the acceptance.', '4. Warranty: 3 years.', '5. For a delay the Supplier pays 0.2% of the price for each day.', 'Customer ____________ Supplier ____________'),
];
F.payrollBonus = () => [
  D('Order bonus.docx', 'Palm Logistics LLC', { b: 'ORDER No. HR-77' }, '15 December 2027', 'About the year-end bonus', 'I order to pay a bonus to the employees of the Dubai warehouse for good results in 2027:', [['Employee', 'Position', 'Salary, AED', 'Bonus, % of salary', 'Bonus, AED'], ['Deepa Menon', 'Shift leader', '7,500', '50%', '3,750'], ['Carlos Vega', 'Driver', '5,200', '40%', '2,080'], ['Hassan Jaber', 'Picker', '4,000', '40%', '1,600'], ['Irina Popova', 'Accountant', '8,000', '50%', '4,000'], ['Total', '', '24,700', '', '11,430']], 'The bonus is paid together with the salary for December, not later than 5 January 2028.', 'General Manager ____________ F. Al Marri'),
  T('payments.csv', 'Employee,IBAN,Amount AED\nDeepa Menon,AE070331234567890123456,3750\nCarlos Vega,AE460260001015678901234,2080\nHassan Jaber,AE210351234567890123456,1600\nIrina Popova,AE880030000012345678901,4000\nTotal,,11430\n'),
];
F.arabicBilingual2 = () => [
  D('Employment contract.docx', { b: 'EMPLOYMENT CONTRACT / عقد عمل' }, [['EMPLOYMENT CONTRACT No. HR/27/118', 'عقد عمل رقم HR/27/118'], ['Date: 1 August 2027', 'التاريخ: 1 أغسطس 2027'], ['Employer: Falcon Eye Optics LLC', 'صاحب العمل: شركة عين الصقر للبصريات ذ.م.م'], ['Employee: Ms Tamara Kovac', 'الموظفة: السيدة تمارا كوفاتش'], ['1. The Employee works as an optometrist in the Dubai branch.', '1. تعمل الموظفة أخصائية بصريات في فرع دبي.'], ['2. The contract starts on 15 August 2027 and is for two years.', '2. يبدأ العقد في 15 أغسطس 2027 ومدته سنتان.'], ['3. The probation period is six months.', '3. فترة التجربة ستة أشهر.'], ['4. The monthly salary is AED 11,000: basic salary AED 7,000, housing AED 3,000, transport AED 1,000.', '4. الراتب الشهري 11,000 درهم: الراتب الأساسي 7,000 درهم، بدل السكن 3,000 درهم، بدل النقل 1,000 درهم.'], ['5. The Employee works 48 hours a week and has 30 days of paid leave a year.', '5. تعمل الموظفة 48 ساعة في الأسبوع ولها إجازة مدفوعة 30 يوماً في السنة.'], ['6. Each party can end the contract with 60 days of notice.', '6. يحق لكل طرف إنهاء العقد بإشعار مدته 60 يوماً.'], ['7. After the end of the contract the Employee must not work for a competitor in Dubai for 6 months.', '7. لا يجوز للموظفة بعد انتهاء العقد العمل لدى منافس في دبي لمدة 6 أشهر.'], ['Employer: ______________', 'صاحب العمل: ______________'], ['Employee: ______________', 'الموظفة: ______________']]),
  D('Offer letter.docx', 'Falcon Eye Optics LLC', '20 July 2027', 'Dear Ms Kovac,', 'We are glad to offer you the position of optometrist in our Dubai branch.', 'Monthly salary: AED 11,000 (basic AED 7,000, housing AED 3,000, transport AED 1,000)', 'Start: 15 August 2027. Contract: two years, probation six months.', 'Please answer by 27 July 2027.', 'HR Department'),
];
F.waterDelivery = () => [
  D('Contract.docx', { b: 'Contract for the supply of drinking water' }, 'Contract WD-5, 28 December 2026', 'Customer: Vertex Architects LLC / Supplier: Pure Spring Water LLC', '1) The Supplier delivers bottles of 18.9 litres to the office of the Customer every Monday.', '2) One bottle costs AED 12 including VAT. The deposit for one bottle is AED 35.', '3) The Customer orders at least 20 bottles a month.', '4) The Supplier sends one invoice a month. The Customer pays within 15 days.', '5) The contract is valid from 1 January 2027 to 31 December 2027.', 'Customer _________ Supplier _________'),
  D('Delivery notes March.docx', { b: 'Deliveries in March 2027, contract WD-5' }, [['Date', 'Delivery note', 'Full bottles', 'Empty bottles returned'], ['1 March 2027', '3311', '8', '7'], ['8 March 2027', '3340', '6', '8'], ['15 March 2027', '3372', '7', '6'], ['22 March 2027', '3405', '8', '7'], ['29 March 2027', '3431', '6', '8'], ['Total', '', '35', '36']]),
  D('Invoice.docx', 'Pure Spring Water LLC', { b: 'Tax invoice 27-03-118' }, '31 March 2027', 'Vertex Architects LLC, contract WD-5', 'Water 18.9 l, March 2027: 35 bottles x AED 12.00 = AED 420.00', 'VAT 5% is included: AED 20.00', 'To pay: AED 420.00 by 15 April 2027'),
];
F.lab2 = () => [
  D('Request.docx', { b: 'REQUEST FOR PURCHASE' }, 'Department: Chemistry laboratory. Requested by: Dr Anna Berg', 'Date: 5 September 2027', 'We need these chemicals and glassware for the autumn semester. Budget: AED 9,000 without VAT.', [['No', 'Name', 'Pack', 'Number of packs'], ['1', 'Ethanol 96%', '5 l', '12'], ['2', 'Sodium chloride', '1 kg', '10'], ['3', 'Beaker 250 ml', '10 pcs', '6']], 'Approved: Prof. Li Wen, Head of the Department, 7 September 2027'),
  D('Quotation.docx', 'ChemTrade Gulf LLC', { b: 'QUOTATION' }, 'No: CTG/09/27/114   Date: 9 September 2027   Customer: Chemistry laboratory, Dr Anna Berg', [['Article', 'Description', 'Pack', 'Packs', 'Price per pack', 'Total'], ['100983', 'Ethanol 96%', '5 l', '12', '310.00', '3,720.00'], ['106404', 'Sodium chloride', '1 kg', '10', '85.00', '850.00'], ['BK-250', 'Beaker 250 ml', '10 pcs', '6', '240.00', '1,440.00'], ['', 'Sum', '', '', '', '6,010.00'], ['', 'Delivery', '', '', '', '150.00'], ['', 'Total excl. VAT', '', '', '', '6,160.00']], 'Delivery within 2 weeks. Payment 30 days. Valid for 30 days.'),
  D('Order.docx', { b: 'PURCHASE ORDER PO-CH-27-58' }, '14 September 2027', 'To ChemTrade Gulf LLC', 'We order according to your quotation CTG/09/27/114 for AED 6,160.00 excluding VAT:', [['Description', 'Packs', 'Price', 'Total'], ['Ethanol 96%, 5 l', '12', '310.00', '3,720.00'], ['Sodium chloride, 1 kg', '10', '85.00', '850.00'], ['Beaker 250 ml, 10 pcs', '6', '240.00', '1,440.00'], ['Delivery', '', '', '150.00'], ['Total', '', '', '6,160.00']], 'Delivery: within 2 weeks, chemistry store, room 014.', 'Payment: 30 days after the invoice.'),
];
F.hrOffer = () => [
  D('Employment contract.docx', { b: 'EMPLOYMENT CONTRACT No. HR-318' }, 'Dated 3 May 2027', 'Employer: Coral Bay Software LLC', 'Employee: Mr. Anders Holm', '1. The Employee works as a test engineer from 1 June 2027.', '2. The basic salary is AED 9,000 a month. The housing allowance is AED 4,000 a month and the transport allowance is AED 1,000 a month. The monthly salary in total is AED 14,000.', '3. The probation period is three months.', '4. The Employee has 30 calendar days of leave a year.', '5. Either party may end the contract with a written notice of 60 days.', 'Employer ____________  Employee ____________'),
  D('Offer letter.docx', 'Coral Bay Software LLC', '20 April 2027', 'Dear Mr. Holm,', 'We are glad to offer you the position of test engineer. Your start date is 1 June 2027.', [['Part of the pay', 'AED per month'], ['Basic salary', '9,000'], ['Housing allowance', '4,000'], ['Transport allowance', '1,000'], ['Total', '14,000']], 'During the probation period of three months the notice is 14 days.', 'Please answer by 30 April 2027.', 'Kind regards,', 'Mona Rashed, HR Manager'),
];
F.flat = () => [
  D('Tenancy.docx', { b: 'TENANCY CONTRACT' }, 'Contract number: T-5540, date 12 August 2027', 'Landlord: Mr. Khaled Mansoor', 'Tenant: Ms. Elena Vidal', 'Flat 1203, Marina Pearl Tower', '1. The rent is AED 84,000 a year, paid in four cheques of AED 21,000 each.', '2. The security deposit is AED 4,200. The Landlord gives it back within 14 days after the Tenant has left the flat.', '3. The contract runs from 1 September 2027 to 31 August 2028.', '4. The Tenant pays water and electricity.', 'Landlord ____________ Tenant ____________'),
  T('mail from agent.txt', 'From: Marina Homes\nTo: Elena Vidal\nDate: 10 August 2027\nSubject: Flat 1203\n\nDear Ms. Vidal,\n\nplease bring four cheques of AED 21,000 each and AED 4,200 for the deposit. Our own fee is AED 2,000 plus VAT.\nThe electricity company takes a separate deposit of AED 2,000 from you, this is not a part of the contract.\n\nBest regards,\nJude Farrell'),
];
F.desertTrip = () => [
  D('Order trip.docx', { b: 'ORDER No. 212' }, 'Date: 4 October 2027', 'On a field trip of students to the desert research station', '1. Send eight students of the group GEO-3 to the desert research station from 18 to 20 October 2027. The list is in the annex.', '2. Dr. Omar Salem leads the group. Ms. Rana Haddad helps him.', '3. The Transport Office gives one bus for 12 persons.', 'Rector ____________ Prof. L. Hartmann'),
  D('Annex.docx', 'Annex to the Order No. 212 of 4 October 2027', [['No.', 'Student', 'ID'], ['1', 'Omar Saleh', '20231'], ['2', 'Rania Haddad', '20240'], ['3', 'Lea Brandt', '20255'], ['4', 'Yusuf Aziz', '20260'], ['5', 'Noor Karimi', '20261'], ['6', 'Pavel Orlov', '20277'], ['7', 'Mina Farouk', '20280'], ['8', 'Jonas Lund', '20291']]),
  D('Safety note.docx', 'SAFETY NOTE FOR THE TRIP', 'Trip of 18 to 20 October 2027, Order No. 212', 'Mina Farouk and Jonas Lund carry the first aid bags. Dr. Salem has the satellite phone.', 'Two students, Lea Brandt and Pavel Orlov, check the water: at least 4 litres for each person a day.', 'Do not leave the camp after 19:00.'),
];
F.schoolDesks = () => [
  D('Contract.docx', { b: 'SUPPLY CONTRACT No. SC-77/27' }, 'Date: 9 June 2027', 'Buyer: Palm Grove School', 'Seller: Little Oak Furniture LLC', '1. The Seller delivers 60 desks and 120 chairs, together 180 pieces, and puts them in the classrooms.', [['Item', 'Quantity', 'Price, AED', 'Sum, AED'], ['Desk for two', '60', '340', '20,400'], ['Chair', '120', '95', '11,400'], ['Total without VAT', '', '', '31,800']], '2. The price is AED 31,800 without VAT. VAT of 5% is added, together AED 33,390.', '3. The first delivery has 30 desks and 60 chairs, on 1 August 2027. The second delivery has the rest, on 15 August 2027.', '4. For each classroom the Seller puts 10 desks and 20 chairs.', '5. The Seller keeps 5 spare chairs in his store for one year.', '6. The Buyer pays within 30 days after the second delivery.', 'Buyer ____________ Seller ____________'),
  D('Minutes.docx', { b: 'MINUTES OF THE PURCHASE COMMITTEE' }, 'Palm Grove School, 2 June 2027', 'Three offers came in:', [['Supplier', 'Price without VAT, AED', 'Delivery'], ['Little Oak Furniture LLC', '31,800', '15 August'], ['Desk World FZE', '33,150', '1 September'], ['Class Line LLC', '35,000', '10 August']], 'Decision: the committee gives the order to Little Oak Furniture LLC for AED 31,800 without VAT.', 'Chair of the committee: Mr. P. Osei'),
];
F.arSalary = () => [
  D('عقد العمل.docx', { b: 'عقد عمل رقم 512' }, 'التاريخ: 2 مارس 2027', 'صاحب العمل: شركة الواحة للتقنية ذ.م.م', 'الموظف: السيد سامر نصار', '1. يعمل الموظف محاسباً اعتباراً من 1 أبريل 2027.', '2. الراتب الأساسي 6,500 درهم شهرياً، وبدل السكن 2,500 درهم شهرياً، وبدل المواصلات 800 درهم شهرياً، والراتب الإجمالي 9,800 درهم شهرياً.', '3. فترة التجربة ثلاثة أشهر.', '4. الإجازة السنوية 30 يوماً.', 'صاحب العمل ____________ الموظف ____________'),
  D('عرض وظيفي.docx', 'شركة الواحة للتقنية ذ.م.م', '15 فبراير 2027', 'السيد سامر نصار المحترم،', 'يسرنا أن نعرض عليكم وظيفة محاسب براتب إجمالي 9,800 درهم شهرياً، منها 6,500 درهم راتب أساسي.', 'تاريخ المباشرة 1 أبريل 2027، وفترة التجربة ثلاثة أشهر.', 'نرجو الرد قبل 25 فبراير 2027.', 'إدارة الموارد البشرية'),
];
F.gala = () => [
  D('Catering contract.docx', { b: 'CATERING CONTRACT 27/088' }, 'Signed on 5 September 2027', 'Client: Blue Dune Events FZE', 'Caterer: Saffron Table LLC', '1. The Caterer serves a dinner for about 180 guests on 12 November 2027 in the Dune Hall.', '2. The price for one guest is AED 140 without VAT. The bill follows the final number of guests, which the Client gives 7 days before the dinner.', '3. At least 150 guests are paid in any case.', '4. The Client pays 14 days after the date of the invoice.', 'Client ____________ Caterer ____________'),
  T('final number.txt', 'From: Blue Dune Events\nTo: Saffron Table\nDate: 4 November 2027\nSubject: Contract 27/088, final number\n\nHello,\n\nthe final number of guests is 194. Twelve of them do not eat meat.\n\nThank you,\nIsmail Cho'),
  D('Invoice.docx', { b: 'TAX INVOICE ST-611' }, 'Saffron Table LLC', 'Date: 15 November 2027', 'To: Blue Dune Events FZE, contract 27/088', [['Description', 'Guests', 'Price', 'AED'], ['Dinner on 12 November', '194', '140.00', '27,160.00'], ['VAT 5%', '', '', '1,358.00'], ['To pay', '', '', '28,518.00']], 'Pay by 29 November 2027.'),
];
F.printers = () => [
  D('Request.docx', { b: 'PURCHASE REQUEST PR-90' }, 'Department: Library, date 3 February 2027', 'We need new printers, because the old ones stop every day.', [['Item', 'Number', 'Approximate price, AED', 'Approximate sum, AED'], ['Laser printer', '4', '1,600', '6,400'], ['Toner', '8', '300', '2,400'], ['In all', '', '', '8,800']], 'Head of the Library: S. Adeyemi'),
  D('Quotation.docx', { b: 'QUOTATION Q-1187' }, 'Print House Trading LLC, 10 February 2027', 'For: Harbour College', [['Item', 'Qty', 'Unit price', 'Amount'], ['Laser printer', '4', '1,480.00', '5,920.00'], ['Toner', '8', '265.00', '2,120.00'], ['Sum', '', '', '8,040.00'], ['VAT 5%', '', '', '402.00'], ['Total', '', '', '8,442.00']], 'This offer is good for 45 days.'),
  D('Order.docx', { b: 'PURCHASE ORDER 0227-14' }, 'Date: 17 February 2027', 'Buyer: Harbour College', 'Supplier: Print House Trading LLC', 'We order according to your quotation Q-1187 and our request PR-90:', [['Item', 'Qty', 'Unit price', 'Amount'], ['Laser printer', '4', '1,480.00', '5,920.00'], ['Toner', '8', '265.00', '2,120.00'], ['Sum', '', '', '8,040.00'], ['VAT 5%', '', '', '402.00'], ['Total', '', '', '8,442.00']], 'Delivery within 10 days to the Library.', 'Signature ____________'),
];
F.sponsor = () => [
  D('Agreement.docx', { b: 'SPONSORSHIP AGREEMENT' }, 'No. SP-12 of 1 March 2027', 'Organizer: Desert Run Club', 'Sponsor: Falcon Sports Drinks LLC', '1. The Sponsor supports the Desert Run on 20 November 2027 with AED 60,000.', '2. The Sponsor pays AED 25,000 by 1 April 2027 and AED 35,000 by 1 October 2027.', '3. In addition the Sponsor gives 4,000 bottles of drink with a value of AED 8,000.', '4. The Organizer puts the logo on 1,500 shirts and on 6 banners.', '5. If the run does not take place, the Organizer pays the money back within 30 days.', 'Organizer ____________ Sponsor ____________'),
  D('Letter.docx', 'Desert Run Club', '3 March 2027', 'To Falcon Sports Drinks LLC', 'Sponsorship agreement SP-12', 'Thank you for your support. The first payment of AED 25,000 is due by 1 April 2027. Please send the logo by 15 May 2027 and the bottles by 18 November 2027.', 'With best regards,', 'Hana Brooks'),
];
F.interns = () => [
  D('Agreement.docx', { b: 'AGREEMENT ON STUDENT INTERNSHIP No. 45/27' }, 'Date: 10 January 2027', 'University: Eastern Lakes University', 'Company: Bright Grid Energy LLC', '1. The Company takes five students for an internship from 1 February to 26 March 2027. The names are in the annex.', '2. The Company names a mentor. The mentor is Eng. Karim Aziz.', '3. The Company pays each student AED 1,500 a month.', '4. The University insures the students.', 'University ____________ Company ____________'),
  D('Annex.docx', 'Annex to Agreement No. 45/27', [['Name', 'Year', 'Department at the company'], ['Karima Aziz', '3', 'Metering'], ['Liam Porter', '4', 'Networks'], ['Sofia Lindqvist', '4', 'Networks'], ['Tariq Hamdan', '3', 'Metering'], ['Wei Zhang', '4', 'Planning']]),
  T('mail.txt', 'From: Eastern Lakes University\nTo: Bright Grid Energy\nDate: 28 January 2027\n\nDear Mr. Aziz,\n\nthe students of the agreement 45/27 come on 1 February at 08:30. Tariq Hamdan and Karima Aziz need a parking place. Wei Zhang has a doctor\'s visit on 3 February and comes at 11:00.\n\nBest regards,\nInternship Office'),
];
F.exam = () => [
  D('أمر.docx', { b: 'أمر إداري رقم 73' }, 'التاريخ: 5 مايو 2027', 'بشأن لجنة مناقشة مشاريع التخرج', '1. تناقش اللجنة أربعة مشاريع حسب الجدول التالي:', [['الطالب', 'عنوان المشروع', 'تاريخ المناقشة'], ['يوسف العلي', 'نظام ري ذكي', '1 يونيو 2027'], ['سارة منصور', 'تطبيق للمكتبات', '1 يونيو 2027'], ['حسن درويش', 'روبوت للمخازن', '3 يونيو 2027'], ['لمى خوري', 'خرائط صوتية', '3 يونيو 2027']], '2. رئيس اللجنة الدكتور يوسف العلمي.', 'العميد ____________'),
  D('إعلان.docx', 'إعلان للطلاب', 'مواعيد المناقشة حسب الأمر الإداري رقم 73:', 'يوسف العلي - 1 يونيو 2027، الساعة 9:00', 'سارة منصور - 1 يونيو 2027، الساعة 10:30', 'حسن درويش - 3 يونيو 2027، الساعة 9:00', 'لمى خوري - 3 يونيو 2027، الساعة 10:30', 'يسلم كل طالب نسختين من التقرير قبل 25 مايو 2027.'),
];
F.forklift = () => [
  D('Rental contract.docx', { b: 'EQUIPMENT RENTAL CONTRACT' }, 'No. ER-0519, 11 January 2027', 'Owner: Iron Horse Rentals LLC', 'Renter: Delta Warehouse Services LLC', '1. The Owner rents out two forklifts. The monthly rent is AED 5,200 for both, without VAT.', '2. One forklift may work 200 hours a month. Each further hour costs AED 18.', '3. The rental runs for six months from 15 January 2027.', '4. The Renter pays a deposit of AED 5,000 before the delivery and gets it back at the end.', 'Owner ____________ Renter ____________'),
  D('Invoice.docx', { b: 'TAX INVOICE' }, 'Number IH-3304', 'Iron Horse Rentals LLC', 'Date: 15 March 2027', 'For Delta Warehouse Services LLC, contract ER-0519', [['Position', 'Amount, AED'], ['Rent from 15 February to 14 March 2027', '5,200.00'], ['Extra hours: 22 h x 18.00', '396.00'], ['Sum', '5,596.00'], ['VAT 5%', '279.80'], ['Invoice total', '5,875.80']], 'Payment within 10 days.'),
];
F.lamps = () => [
  D('Order.docx', { b: 'ORDER' }, 'Order No. 6120, 8 April 2027', 'To: Lumen Trade LLC', 'From: Hotel Oasis Gate', 'We order 220 lamps for the rooms: 140 table lamps and 80 floor lamps.', [['Article', 'Pieces', 'AED each', 'AED'], ['Table lamp Vela', '140', '65.00', '9,100.00'], ['Floor lamp Arco', '80', '148.00', '11,840.00'], ['Discount 5%', '', '', '-1,047.00'], ['Net', '', '', '19,893.00']], 'VAT is extra. Each room gets 2 table lamps. Please pack 4 lamps in one box.', 'Delivery by 10 May 2027. Payment 30 days after the invoice.', 'Purchasing ____________'),
  D('Delivery note.docx', { b: 'DELIVERY NOTE 40-882' }, 'Lumen Trade LLC, 6 May 2027', 'Your order No. 6120', [['Article', 'Pieces', 'Boxes'], ['Table lamp Vela', '140', '35'], ['Floor lamp Arco', '80', '20']], 'Received by: Tom Reyes, 6 May 2027'),
];
F.nurse = () => [
  D('Contract nurse.docx', { b: 'CONTRACT OF EMPLOYMENT' }, 'No. 2027-CL-41, 6 January 2027', 'Between: Green Valley Clinic LLC (the Employer) and Ms. Teresa Alvarado (the Employee)', '1. Position: nurse. First working day: 1 February 2027.', '2. Pay per month:', [['Basic salary', 'AED 7,200'], ['Housing', 'AED 2,800'], ['Transport', 'AED 700'], ['Gross salary', 'AED 10,700']], '3. Working time: 48 hours a week.', '4. Notice: one month for each side.', 'Employer ____________ Employee ____________'),
  D('HR memo.docx', 'MEMO', 'From: Human Resources', 'To: Payroll', 'Date: 20 January 2027', 'Subject: new nurse', 'Ms. Teresa Alvarado starts on 1 February 2027. Please pay AED 10,700 a month from February. She gets an additional payment of AED 1,500 for the flight once, with the first salary.', 'Her badge is ready on 31 January 2027.'),
];
F.workshop = () => [
  D('Order.docx', { b: 'ORDER No. 88-W' }, '2 March 2027', 'On a workshop for teachers', '1. Hold the workshop "Active lessons" from 5 to 7 April 2027.', '2. Twelve teachers take part, the list is in the annex.', '3. The workshop has three parts: part one on 5 April for two hours, part two on 6 April for four hours, part three on 7 April for four hours.', '4. Each teacher gets AED 200 for the travel, in total AED 2,400.', 'Director ____________ Amal Tiwari'),
  T('Annex.csv', 'No;Name;School\n1;Ben Okafor;North School\n2;Carla Mendez;North School\n3;Dina Sabry;Lake School\n4;Emil Novak;Lake School\n5;Farah Idris;Hill School\n6;Goran Petric;Hill School\n7;Hala Zayed;Hill School\n8;Ivan Dimov;City School\n9;Jana Klein;City School\n10;Khalid Omari;City School\n11;Lina Berg;Sea School\n12;Marco Ricci;Sea School'),
  T('programme.txt', 'PROGRAMME\nWorkshop "Active lessons", 5 to 7 April 2027, Order No. 88-W\n\n5 April, 15:00 to 17:00: opening, Prof. Lena Berg\n6 April, 9:00 to 13:00: group work\n7 April, 9:00 to 13:00: lessons of the teachers. Ivan Dimov, Hala Zayed and Marco Ricci show their lessons.\n\nWater and fruit are on the table for 15 persons.'),
];
F.printing = () => [
  D('Contract.docx', { b: 'CONTRACT FOR PRINTING No. 19-P' }, 'Date: 11 May 2027', 'Customer: Museum of the Coast', 'Printer: Fine Line Press LLC', '1. The Printer makes 3,000 guide books and 500 posters:', [['Work', 'Copies', 'Price for one, AED', 'AED'], ['Guide book, 48 pages', '3,000', '6.20', '18,600'], ['Poster A2', '500', '4.40', '2,200'], ['Total', '', '', '20,800']], '2. VAT of 5% comes on top, which makes AED 21,840.', '3. The Printer sends 2 sample books and 1 sample poster before the print. The Customer answers within 3 days.', '4. The first 1,000 books come by 10 June 2027, the other 2,000 books by 30 June 2027 with the posters.', '5. Books are packed 25 in a box.', '6. Payment: 40% after the signature, 60% within 14 days after the last delivery.', 'Customer ____________ Printer ____________'),
  D('Invoice 1.docx', { b: 'TAX INVOICE FL-900' }, 'Fine Line Press LLC', 'Date: 14 May 2027', 'To: Museum of the Coast', 'Contract 19-P, first payment 40%', [['Text', 'AED'], ['40% of AED 20,800', '8,320.00'], ['VAT 5%', '416.00'], ['Due now', '8,736.00']]),
];
F.arOffice = () => [
  D('عقد إيجار.docx', { b: 'عقد إيجار مكتب' }, 'رقم العقد: م-77، التاريخ: 3 يناير 2027', 'المؤجر: شركة الميناء العقارية ذ.م.م', 'المستأجر: مكتب الأفق للاستشارات', '1. الإيجار الشهري 6,000 درهم، ومدة العقد 12 شهراً من 1 فبراير 2027، والإيجار الإجمالي 72,000 درهم.', '2. مبلغ التأمين 6,000 درهم، ويعاد عند نهاية العقد.', '3. يدفع الإيجار بأربعة شيكات، قيمة كل شيك 18,000 درهم.', '4. لا يجوز للمستأجر تأجير المكتب للغير إلا بموافقة خطية.', 'المؤجر ____________ المستأجر ____________'),
  D('كتاب.docx', 'شركة الميناء العقارية ذ.م.م', '20 يناير 2027', 'السادة مكتب الأفق للاستشارات المحترمين،', 'بالإشارة إلى العقد رقم م-77، نرجو تسليم أربعة شيكات بقيمة 18,000 درهم لكل شيك ومبلغ التأمين 6,000 درهم قبل 31 يناير 2027.', 'كما ندعوكم إلى دفع رسوم موقف إضافي بقيمة 1,200 درهم إذا رغبتم في ذلك.', 'مع خالص التحية،', 'إدارة العقارات'),
];
F.seaGrant = () => [
  D('Agreement.docx', { b: 'GRANT AGREEMENT' }, 'Number: GA-3107, date: 15 February 2027', 'Foundation: Open Sea Foundation', 'University: Harbour University', '1. The Foundation supports the project "Clean Bay" with USD 90,000.', '2. The Foundation pays USD 45,000 within 10 days after the signature, USD 30,000 by 1 December 2027 and USD 15,000 after the final report.', '3. The University spends at most USD 20,000 on travel.', '4. The project runs from 1 March 2027 to 30 June 2028. The final report is due by 31 August 2028.', 'Foundation ____________ University ____________'),
  D('Budget.docx', 'Budget of the project "Clean Bay", Grant agreement GA-3107', [['Line', 'USD'], ['Boat and sensors', '41,000'], ['Two assistants', '30,000'], ['Travel', '14,500'], ['Reports and printing', '4,500'], ['All lines', '90,000']]),
  D('Letter.docx', 'Open Sea Foundation', '18 February 2027', 'To Harbour University', 'Grant agreement GA-3107', 'We are glad that the agreement is signed. You will get USD 45,000 by 25 February 2027. Please send the interim report by 15 November 2027.', 'Kind regards,', 'Ruth Calder'),
];
F.team = () => [
  D('Decision.docx', { b: 'DECISION OF THE SPORTS COMMITTEE' }, 'No. 14 of 9 September 2027', '1. The university team of six players goes to the regional tournament in Fujairah from 23 to 26 September 2027:', [['Player', 'Faculty', 'Shirt'], ['Adam Reyes', 'Law', '4'], ['Bilal Kassem', 'Engineering', '7'], ['Chen Yu', 'Medicine', '9'], ['Deniz Kaya', 'Law', '10'], ['Elias Haddad', 'Arts', '11'], ['Faisal Noor', 'Engineering', '1']], '2. The coach is Mr. Elias Hadad.', '3. The hotel is paid for seven persons and three nights, AED 210 for each person and night, in total AED 4,410.', 'Chair ____________ Prof. I. Sommer'),
  D('Hotel.docx', { b: 'BOOKING CONFIRMATION' }, 'Palm Court Hotel, Fujairah', 'Booking 55120, date: 10 September 2027', 'Guest: Sports Committee, Decision No. 14', 'Arrival: 23 September 2027', 'Departure: 26 September 2027', 'Rooms: 3 double rooms and 1 single room', 'Price: 7 persons x 3 nights x AED 210 = AED 4,410'),
];
F.dinner = () => [
  D('Contract.docx', { b: 'SERVICE CONTRACT EV-61' }, 'Date: 1 October 2027', 'Client: Northern Tech Club', 'Supplier: Olive and Thyme Catering LLC', '1. Lunch for 90 to 120 participants of the conference on 24 November 2027.', '2. The price is AED 75 for one participant without VAT. It covers water, juice and coffee.', '3. The Client tells the final number by 17 November 2027. Later changes are not possible.', '4. Payment within 14 days from the date of the invoice.', 'Client ____________ Supplier ____________'),
  T('Re lunch.txt', 'From: Northern Tech Club\nTo: Olive and Thyme Catering\nDate: 16 November 2027\nSubject: EV-61 lunch\n\nDear all,\n\nour final count is 112 participants, 9 of them vegetarian. We need 14 tables with 8 chairs.\n\nRegards,\nPaula Stein'),
  D('Bill.docx', { b: 'INVOICE' }, 'No. OT-2711', 'Olive and Thyme Catering LLC', 'Date: 25 November 2027', 'To: Northern Tech Club, contract EV-61', [['Service', 'Persons', 'AED', 'Sum'], ['Lunch on 24 November', '112', '75.00', '8,400.00'], ['VAT 5%', '', '', '420.00'], ['Total', '', '', '8,820.00']], 'Payable by 9 December 2027'),
];
F.floors = () => [
  D('Cleaning contract.docx', { b: 'CLEANING CONTRACT' }, 'Contract No. CC-208, dated 20 December 2026', 'Client: Sky Office Center LLC', 'Contractor: Shine Services LLC', '1. The Contractor cleans four floors every working day.', '2. The Client pays AED 7,500 per month without VAT.', '3. Windows are cleaned on request. The price is AED 6 for one window.', '4. The contract is valid for one year from 1 January 2027.', '5. Four workers come each day, one worker for each floor.', 'Client ____________ Contractor ____________'),
  D('Invoice May.docx', { b: 'TAX INVOICE SH-0533' }, 'Shine Services LLC, 31 May 2027', 'Sky Office Center LLC, contract CC-208', [['Service', 'Quantity', 'Price', 'Amount'], ['Cleaning, May 2027', '1', '7,500.00', '7,500.00'], ['Windows', '85', '6.00', '510.00'], ['Subtotal', '', '', '8,010.00'], ['VAT 5%', '', '', '400.50'], ['Total', '', '', '8,410.50']]),
  D('Request windows.docx', 'Sky Office Center LLC', '12 May 2027', 'To: Shine Services LLC', 'Contract CC-208', 'Please clean 85 windows on the floors 2 and 3 before 20 May 2027.', 'Best regards,', 'Office manager Nora Lind'),
];
F.arCourse = () => [
  D('قرار.docx', { b: 'قرار رقم 140' }, 'التاريخ: 12 سبتمبر 2027', 'بشأن دورة تدريبية للموظفين', '1. تعقد دورة السلامة من 3 إلى 5 أكتوبر 2027 لخمسة موظفين.', '2. المدرب هو المهندس كريم الحداد.', '3. أسماء الموظفين:', [['م', 'الاسم', 'القسم'], ['1', 'كريمة الحداد', 'المخازن'], ['2', 'رائد سليم', 'الصيانة'], ['3', 'نوال شريف', 'المختبر'], ['4', 'جمال وهبة', 'النقل'], ['5', 'هدى ناصر', 'المختبر']], 'المدير العام ____________'),
  D('دعوة.docx', 'إلى: السيد رائد سليم', '15 سبتمبر 2027', 'ندعوكم إلى دورة السلامة من 3 إلى 5 أكتوبر 2027 حسب القرار رقم 140.', 'يشارك معكم جمال وهبة وهدى ناصر من الأقسام الأخرى.', 'مع التحية، قسم التدريب'),
];
F.chairs = () => [
  D('Order.docx', { b: 'PURCHASE ORDER PO-7741' }, 'Date: 3 June 2027', 'Buyer: City Theatre', 'Supplier: Comfort Seat Trading LLC', 'Please deliver 260 seats for the hall: 180 seats for the floor and 80 seats for the balcony.', [['Seat', 'Qty', 'Price', 'Amount'], ['Seat Roma, red, floor', '180', '310.00', '55,800.00'], ['Seat Roma, red, balcony', '80', '295.00', '23,600.00'], ['Total', '', '', '79,400.00'], ['VAT 5%', '', '', '3,970.00'], ['Total with VAT', '', '', '83,370.00']], 'The first 100 seats must be in the theatre by 1 July 2027, all seats by 20 July 2027.', 'We pay 30 days after the last delivery.', 'For the Buyer ____________'),
  D('Confirmation.docx', { b: 'ORDER CONFIRMATION' }, 'Comfort Seat Trading LLC, 5 June 2027', 'Your order PO-7741', 'We confirm 260 seats Roma, red, for AED 83,370.00 with VAT. We deliver 100 seats on 30 June 2027 and 160 seats on 18 July 2027.', 'Kind regards,', 'Sales office'),
];
F.syringes = () => [
  D('Tender order.docx', { b: 'PURCHASE ORDER' }, 'PO number: MED-2027-118', 'Issued: 14 March 2027', 'Hospital: Al Noor Day Hospital', 'Vendor: Medline Gulf Trading LLC', [['#', 'Product', 'Pack size', 'Packs', 'Price per pack, AED', 'Line total, AED'], ['1', 'Syringe 5 ml', '100', '40', '32.00', '1,280.00'], ['2', 'Gloves size M', '200', '60', '27.50', '1,650.00'], ['3', 'Mask type II', '50', '80', '14.00', '1,120.00'], ['', 'Net total', '', '', '', '4,050.00'], ['', 'VAT 5%', '', '', '', '202.50'], ['', 'Total', '', '', '', '4,252.50']], 'Shelf life at delivery: 24 months or more.', 'Deliver to store room B2 by 28 March 2027.', 'Signature: ____________'),
  D('Delivery.docx', { b: 'DELIVERY NOTE' }, 'DN 90417 of 25 March 2027', 'Reference: MED-2027-118', [['Product', 'Batch', 'Best before', 'Packs'], ['Syringe 5 ml', 'S-771', '2029-10', '40'], ['Gloves size M', 'G-120', '2030-01', '60'], ['Mask type II', 'M-3', '2029-08', '80']], 'Received in good order: R. Pillai, 25 March 2027'),
  D('Invoice.docx', { b: 'TAX INVOICE' }, 'Invoice 55-2027-031 | 26 March 2027', 'Medline Gulf Trading LLC to Al Noor Day Hospital', 'Our delivery note 90417, your order MED-2027-118', [['Product', 'Packs', 'Rate', 'Value'], ['Syringe 5 ml', '40', '32.00', '1,280.00'], ['Gloves size M', '60', '27.50', '1,650.00'], ['Mask type II', '80', '14.00', '1,120.00'], ['Taxable value', '', '', '4,050.00'], ['VAT @ 5%', '', '', '202.50'], ['Amount due', '', '', '4,252.50']], 'Terms: 45 days.'),
];
F.freight = () => [
  D('Freight agreement.docx', { b: 'TRANSPORT AGREEMENT No. TR-6' }, 'Sharjah, 2 February 2027', 'Shipper: Golden Tile Factory LLC', 'Carrier: Road Star Transport LLC', '1. The Carrier brings tiles from Sharjah to Muscat, up to 6 trips in one month.', '2. One trip costs AED 3,400. Waiting at the border costs AED 120 for each hour after the first 5 hours.', '3. One truck carries at most 24 tons.', '4. The Shipper pays 20 days after the date of the invoice.', '5. The Carrier has an insurance for the goods up to AED 250,000 for each trip.', '6. This agreement ends on 31 December 2027.', 'Shipper ____________ Carrier ____________'),
  D('Invoice RS-81.docx', { b: 'INVOICE RS-81' }, 'Road Star Transport LLC, 31 March 2027', 'Golden Tile Factory LLC, agreement TR-6', [['Date', 'Trip', 'AED'], ['4 March', 'Sharjah - Muscat, 23.5 t', '3,400'], ['12 March', 'Sharjah - Muscat, 24 t', '3,400'], ['25 March', 'Sharjah - Muscat, 22 t', '3,400'], ['25 March', 'Waiting, 3 h x 120', '360'], ['', 'Total', '10,560']], 'International transport, VAT 0%.', 'Please pay by 20 April 2027.'),
];
F.stage = () => [
  D('Rental.docx', { b: 'RENTAL OF STAGE EQUIPMENT' }, 'Contract SE-2027-9, signed 22 October 2027', 'Owner: Loud and Clear Rentals LLC', 'Customer: Harbour School', 'Event: winter concert, 9 December 2027', [['Equipment', 'Units', 'Days', 'Per day, AED', 'AED'], ['Speaker 600 W', '4', '2', '150', '1,200'], ['Microphone, wireless', '6', '2', '60', '720'], ['Light bar', '3', '2', '90', '540'], ['Technician', '1', '1', '700', '700'], ['Sum', '', '', '', '3,160'], ['School discount 10%', '', '', '', '-316'], ['To pay', '', '', '', '2,844']], 'The Customer pays a deposit of AED 1,000 and gets it back on the day of return.', 'Pick up on 8 December 2027, return on 10 December 2027 before 12:00.', 'Late return: AED 300 for each day.', 'Owner ____________ Customer ____________'),
  T('email.txt', 'From: Harbour School\nTo: Loud and Clear Rentals\nDate: 25 October 2027\nSubject: SE-2027-9\n\nGood morning,\n\nthank you for the 10% discount. We will pick up the four speakers and six microphones on 8 December at 14:00. The concert has about 300 guests and starts at 18:30 on 9 December.\n\nBest wishes,\nOlga Petrenko'),
];
F.arMaintenanceB = () => [
  D('عقد صيانة.docx', { b: 'عقد صيانة مصاعد' }, 'رقم العقد: ص-208', 'تاريخ العقد: 10 يناير 2027', 'الطرف الأول: برج النخيل السكني', 'الطرف الثاني: شركة الارتقاء للمصاعد ذ.م.م', '1. يصون الطرف الثاني ثلاثة مصاعد في البرج.', '2. القيمة السنوية للعقد 14,400 درهم غير شاملة الضريبة، تدفع على أربع دفعات متساوية قيمة كل منها 3,600 درهم.', '3. يزور الفني البرج مرة كل شهر.', '4. يحضر الفني خلال ساعتين عند العطل.', '5. مدة العقد سنة واحدة تبدأ من 1 فبراير 2027.', 'الطرف الأول ____________ الطرف الثاني ____________'),
  D('فاتورة 2.docx', { b: 'فاتورة ضريبية رقم 3321' }, 'التاريخ: 2 مايو 2027', 'من: شركة الارتقاء للمصاعد ذ.م.م', 'إلى: برج النخيل السكني', 'العقد ص-208، الدفعة الثانية', [['البيان', 'المبلغ بالدرهم'], ['صيانة ثلاثة مصاعد، مايو إلى يوليو 2027', '3,600.00'], ['ضريبة القيمة المضافة 5%', '180.00'], ['المجموع', '3,780.00']]),
  D('محضر زيارة.docx', { b: 'محضر زيارة صيانة' }, 'التاريخ: 6 أبريل 2027', 'العقد رقم ص-208', 'تم فحص ثلاثة مصاعد وتبديل 4 لمبات في المصعد الثاني.', 'الفني: نبيل عواد', 'مندوب البرج: ____________'),
];
F.insuranceB = () => [
  D('Offer.docx', { b: 'QUOTATION' }, 'Safe Harbour Insurance Brokers, 4 June 2027', 'Reference: SHI/27/0419', 'For: Lotus Kindergarten', 'Medical insurance of the staff, 14 persons', [['Group', 'Persons', 'Premium per person, AED', 'Premium, AED'], ['Teachers', '9', '1,850', '16,650'], ['Office', '3', '1,850', '5,550'], ['Drivers', '2', '1,400', '2,800'], ['Total', '14', '', '25,000']], 'Period: one year. The offer is valid until 30 June 2027.'),
  D('Order.docx', { b: 'PURCHASE ORDER 41-27' }, '15 June 2027', 'Buyer: Lotus Kindergarten', 'Supplier: Safe Harbour Insurance Brokers', 'We accept your quotation SHI/27/0419 of 4 June 2027.', 'Medical insurance for 14 persons from 1 July 2027 to 30 June 2028.', 'Premium for the year: AED 25,000.', 'Payment: in two equal parts, on 1 July 2027 and on 1 January 2028.', 'Director ____________'),
  T('Staff.csv', 'Name,Group,Birth date\nAisha Karim,Teachers,1990-04-11\nBrenda Lowe,Teachers,1985-12-02\nCelia Duarte,Teachers,1993-07-30\nDalia Fahmy,Teachers,1988-01-19\nEva Horak,Teachers,1979-09-05\nFiona Walsh,Teachers,1991-03-23\nGrace Obi,Teachers,1995-11-14\nHuda Nasser,Teachers,1987-06-08\nIrene Costa,Teachers,1992-10-27\nJamal Aydin,Office,1983-02-16\nKevin Shaw,Office,1990-08-09\nLeila Darwish,Office,1996-05-21\nManoj Kumar,Drivers,1978-12-30\nNabil Sayegh,Drivers,1981-04-04'),
];
F.compare = () => [
  D('Comparison.docx', 'COMPARISON OF OFFERS', 'Purchase of a coffee machine for the student cafe, 11 April 2027', [['', 'Brew Tech LLC', 'Kaffa Trading FZE', 'Morning Cup LLC'], ['Offer number', 'BT-519', 'Q/2027/77', '3308'], ['Price, AED', '18,900', '17,450', '19,300'], ['Delivery', '10 days', '14 days', '7 days'], ['Warranty', '24 months', '24 months', '12 months'], ['Rank', '2', '1', '3']], 'We propose Kaffa Trading FZE. The price is the lowest and the warranty is two years.', 'Prepared by: Yara Lindholm, Purchasing Office'),
  D('Offer Kaffa.docx', { b: 'OFFER Q/2027/77' }, 'Kaffa Trading FZE', '6 April 2027', 'Coffee machine Duo Pro, two groups: AED 17,450 without VAT.', 'Delivery and installation are free. Delivery in 14 days after the order. Warranty: 24 months.', 'The offer is valid for 60 days.'),
  D('Order.docx', { b: 'PURCHASE ORDER 2027-0360' }, '20 April 2027', 'Buyer: Lakeside University', 'Supplier: Kaffa Trading FZE', 'According to the offer Q/2027/77 we order one coffee machine Duo Pro for AED 17,450 plus 5% VAT (AED 872.50), in total AED 18,322.50.', 'Delivery with installation within 14 days, warranty 24 months.', 'Payment after the installation, within 15 days.', 'Purchasing Office ____________'),
];
F.research = () => [
  D('Order research.docx', 'WESTBRIDGE COLLEGE', { b: 'ORDER' }, '17 May 2027    No. 233-R', { b: 'About the payment for the research team' }, 'For the work in the project "Smart Garden" in April 2027 I order:', '1. Pay the members of the team according to the table. The sum is AED 13,500.', [['Name', 'Task', 'Hours', 'AED per hour', 'AED'], ['Dr. Ines Falk', 'lead', '30', '180', '5,400'], ['Omar Tahir', 'software', '45', '100', '4,500'], ['Selma Reuter', 'tests', '36', '100', '3,600'], ['Sum', '', '111', '', '13,500']], '2. The money comes from the grant SG-2026/4.', '3. The Finance Office pays before 31 May 2027.', 'Principal ____________ H. Navarro', 'Seen by the Finance Office: ____________'),
  D('Timesheet.docx', 'Timesheet April 2027, project "Smart Garden"', [['Week', 'I. Falk', 'O. Tahir', 'S. Reuter'], ['1', '8', '10', '9'], ['2', '7', '12', '9'], ['3', '8', '12', '9'], ['4', '7', '11', '9'], ['Hours', '30', '45', '36']], 'Checked: Dr. Ines Falk, 3 May 2027'),
];
F.arSupply = () => [
  D('عرض أسعار.docx', { b: 'عرض أسعار' }, 'الرقم: 77/ع/2027', 'التاريخ: 5 سبتمبر 2027', 'من: مؤسسة القمة للأثاث', 'إلى: مدرسة الرواد', [['الصنف', 'العدد', 'سعر الوحدة', 'الإجمالي'], ['سبورة بيضاء', '12', '310', '3,720'], ['خزانة ملفات', '7', '480', '3,360'], ['المجموع', '', '', '7,080']], 'الأسعار غير شاملة ضريبة القيمة المضافة 5%.', 'التوريد خلال أسبوعين من تاريخ أمر الشراء.', 'العرض صالح لمدة 30 يوماً.'),
  D('أمر شراء.docx', { b: 'أمر شراء رقم 1450' }, 'التاريخ: 19 سبتمبر 2027', 'المشتري: مدرسة الرواد', 'المورد: مؤسسة القمة للأثاث', 'بناءً على عرضكم رقم 77/ع/2027 نطلب ما يلي:', [['الصنف', 'العدد', 'سعر الوحدة', 'الإجمالي'], ['سبورة بيضاء', '12', '310', '3,720'], ['خزانة ملفات', '7', '480', '3,360'], ['الصافي', '', '', '7,080'], ['الضريبة 5%', '', '', '354'], ['الإجمالي', '', '', '7,434']], 'التوريد في موعد أقصاه 3 أكتوبر 2027.', 'الدفع خلال 30 يوماً من تاريخ الفاتورة.', 'المدير ____________'),
];
F.cleanroom = () => [
  D('Subcontract.docx', { b: 'SUBCONTRACT' }, 'between Prime Build LLC (the Contractor) and Cool Wind Systems LLC (the Subcontractor)', 'No. PB-SC-31 dated 7 July 2027', '1. Scope: air conditioning for the new laboratory, floors 1 and 2.', '2. Price: AED 212,000, fixed. VAT is added by law.', '3. Payment: 15% advance (AED 31,800), 75% (AED 159,000) in monthly payments for finished work, 10% (AED 21,200) after the final acceptance.', '4. Work starts on 1 August 2027 and is finished by 15 December 2027.', '5. For each day of delay the Subcontractor pays 0.1% of the price, but not more than 10% of the price.', '6. The Subcontractor gives a warranty of 24 months from the final acceptance.', 'For the Contractor ____________ For the Subcontractor ____________'),
  D('Payment certificate 1.docx', { b: 'PAYMENT CERTIFICATE No. 1' }, 'Subcontract PB-SC-31, 30 September 2027', [['Item', 'AED'], ['Value of the finished work, floor 1', '84,000.00'], ['Less 10% until the final acceptance', '-8,400.00'], ['Less part of the advance, 15%', '-12,600.00'], ['Payment now', '63,000.00']], 'Checked by the engineer: ____________'),
];
F.courseB = () => [
  D('Agreement.docx', { b: 'TRAINING AGREEMENT' }, 'Ref. TA-770 - 12 January 2027', 'Client: Municipal Library', 'Trainer: Clear Words Training FZE', '1. The Trainer gives a course in business writing for two groups of ten employees.', '2. Each group has 8 lessons of 90 minutes.', '3. The fee is AED 650 for one lesson. For the 16 lessons it is AED 10,400.', '4. The first lesson is on 1 February 2027 and the last lesson is on 26 March 2027.', '5. If the Client cancels a lesson less than 24 hours before, the lesson is paid.', '6. The Client pays after each month, within 10 days.', 'Client ____________ Trainer ____________'),
  D('Invoice February.docx', { b: 'INVOICE CW-0215' }, 'Clear Words Training FZE | 1 March 2027', 'Municipal Library, agreement TA-770', [['Month', 'Lessons', 'Fee', 'Total'], ['February 2027, group 1', '4', '650.00', '2,600.00'], ['February 2027, group 2', '4', '650.00', '2,600.00'], ['Total without VAT', '8', '', '5,200.00'], ['VAT 5%', '', '', '260.00'], ['Total with VAT', '', '', '5,460.00']], 'Please pay by 11 March 2027.'),
];
F.solarB = () => [
  D('Contract solar.docx', { b: 'INSTALLATION CONTRACT' }, 'Contract nr. SOL/44 | 8 March 2027', 'The Customer: Bay View School', 'The Installer: Sunny Roof Energy LLC', { b: 'A. Work' }, 'The Installer puts 84 solar panels on the roof of the school and connects them.', { b: 'B. Price and payment' }, 'The contract sum is AED 147,000 plus VAT. It is paid in three parts: AED 44,100 when the contract is signed, AED 73,500 when the panels are on the roof, AED 29,400 when the electricity company has accepted the system.', { b: 'C. Time' }, 'The work starts in the summer holiday, on 5 July 2027, and is ready on 20 August 2027.', { b: 'D. Guarantee' }, 'Panels: 10 years. Installation: 2 years.', 'Customer ____________ Installer ____________'),
  D('Specification.docx', 'Specification to contract SOL/44', [['Part', 'Type', 'Number'], ['Solar panel', 'SP-450', '84'], ['Inverter', 'INV-20', '2'], ['Rail, 3 m', 'R3', '112'], ['Cable, m', 'C6', '340']], 'All parts are new.'),
];
F.webinar = () => [
  D('Order webinar.docx', { b: "RECTOR'S ORDER" }, 'No. 512-A', 'Date: 30 March 2027', 'Holding an online seminar', '1. The Faculty of Law holds an online seminar on 22 April 2027 from 10:00 to 13:00.', '2. The speakers are Prof. Karl Weiss, Dr. Amina Yusuf and Ms. Joan Pratt. Each speaker gets AED 1,200.', '3. The Finance Office pays the speakers, in all AED 3,600, not later than 10 May 2027.', '4. Vice-Rector N. Hosseini checks that the order is carried out.', 'Rector ____________ A. Whitfield'),
  D('Payment list.docx', "Payments to the speakers, Rector's Order No. 512-A of 30 March 2027", [['Speaker', 'Topic', 'AED'], ['Prof. Karl Weiss', 'Data and law', '1,200'], ['Dr. Amina Yusuf', 'Contracts online', '1,200'], ['Ms. Joan Pratt', 'Consumer rights', '1,200'], ['In all', '', '3,600']], 'Prepared by the Faculty of Law, 26 April 2027'),
  T('programme.txt', 'Online seminar, 22 April 2027\n\n10:00 Opening\n10:15 Prof. Karl Weiss: Data and law\n11:00 Dr. Amina Yusuf: Contracts online\n12:00 Ms. Joan Pratt: Consumer rights\n12:45 Questions\n\n140 people have registered.'),
];
F.garage = () => [
  D('Quote.docx', { b: 'QUOTE' }, 'Fast Fix Garage LLC', 'Quote Q-9031, 2 June 2027', 'Vehicle: school bus, plate F 30211', [['Job', 'Hours', 'Labour, AED', 'Parts, AED', 'Together, AED'], ['Brakes, front and rear', '6', '900', '1,450', '2,350'], ['Air conditioning', '4', '600', '820', '1,420'], ['Oil and filters', '1', '150', '310', '460'], ['Sum', '11', '1,650', '2,580', '4,230']], 'One hour of work is AED 150. VAT 5% is not included.', 'The bus is ready three working days after your order.'),
  D('Order.docx', { b: 'WORK ORDER 77/2027' }, '6 June 2027', 'From: Bright Kids School, Transport Office', 'To: Fast Fix Garage LLC', 'Please repair the school bus F 30211 according to your quote Q-9031 of 2 June 2027. The price is AED 4,230 without VAT, AED 4,441.50 with VAT.', 'The bus must be back on 10 June 2027.', 'Transport Office ____________'),
  D('Bill.docx', { b: 'TAX INVOICE' }, 'Fast Fix Garage LLC', 'No. 20271188', '10 June 2027', 'Bright Kids School, work order 77/2027, bus F 30211', [['', 'AED'], ['Labour, 11 hours', '1,650.00'], ['Parts', '2,580.00'], ['Total', '4,230.00'], ['VAT 5%', '211.50'], ['Total with VAT', '4,441.50']]),
];
F.arEvent = () => [
  D('اتفاقية.docx', { b: 'اتفاقية تنظيم فعالية' }, 'حررت في دبي بتاريخ 8 أغسطس 2027', 'رقم الاتفاقية: ف/2027/19', 'الطرف الأول: جمعية أصدقاء البيئة', 'الطرف الثاني: شركة المدى لتنظيم الفعاليات ذ.م.م', '1. ينظم الطرف الثاني يوم البيئة في 20 نوفمبر 2027 في الحديقة العامة.', '2. يتوقع حضور 400 زائر.', '3. المقابل المالي 38,000 درهم غير شامل الضريبة.', '4. يدفع الطرف الأول 15,200 درهم عند التوقيع و22,800 درهم بعد انتهاء الفعالية.', '5. إذا ألغيت الفعالية قبل موعدها بأقل من 15 يوماً يدفع الطرف الأول 50% من المقابل.', 'الطرف الأول ____________ الطرف الثاني ____________'),
  D('فاتورة أولى.docx', { b: 'فاتورة ضريبية' }, 'رقم الفاتورة: 811', 'التاريخ: 9 أغسطس 2027', 'شركة المدى لتنظيم الفعاليات ذ.م.م', 'إلى: جمعية أصدقاء البيئة', 'الاتفاقية ف/2027/19، الدفعة الأولى عند التوقيع', [['البند', 'درهم'], ['الدفعة الأولى', '15,200.00'], ['الضريبة 5%', '760.00'], ['الإجمالي', '15,960.00']]),
];
F.uniforms = () => [
  D('Order uniforms.docx', { b: 'PURCHASE ORDER' }, 'Order 3300481', 'Date 12 July 2027', 'Buyer: Green Hotel Management LLC', 'Seller: Textile Corner FZE', [['Article', 'S', 'M', 'L', 'Total pcs', 'Price', 'Amount'], ['Shirt, white', '10', '25', '15', '50', '42.00', '2,100.00'], ['Trousers, black', '10', '20', '15', '45', '68.00', '3,060.00'], ['Apron', '', '40', '', '40', '19.50', '780.00'], ['Total', '', '', '', '135', '', '5,940.00']], 'Prices without VAT. Delivery to the hotel within 3 weeks.', 'Purchasing manager ____________'),
  D('Delivery note.docx', { b: 'DELIVERY NOTE 5519' }, 'Textile Corner FZE, 29 July 2027', 'Order 3300481', [['Article', 'S', 'M', 'L', 'Pcs'], ['Shirt, white', '10', '25', '15', '50'], ['Trousers, black', '10', '20', '15', '45'], ['Apron', '', '40', '', '40']], 'Received: ____________'),
];
F.lease2 = () => [
  D('Lease shop.docx', { b: 'LEASE' }, 'Lease No. L-318 of 25 January 2027', 'Landlord: Old Town Properties LLC', 'Tenant: Tiny Bakery Cafe LLC', '1. Premises: shop 4, 62 square metres, Old Town Lane 9.', '2. Term: three years, from 1 March 2027 to 28 February 2030.', '3. Rent: AED 96,000 in the first year, AED 100,800 in the second year and AED 105,840 in the third year. It rises by 5% each year.', '4. The rent for a year is paid in four equal cheques. In the first year each cheque is AED 24,000.', '5. Deposit: AED 10,000.', '6. The first month is free for building work, the Tenant opens on 1 April 2027 at the latest.', 'Landlord ____________ Tenant ____________'),
  D('Receipt.docx', { b: 'RECEIPT' }, 'Old Town Properties LLC, 27 January 2027', 'Received from Tiny Bakery Cafe LLC for lease L-318: four cheques of AED 24,000 and a deposit of AED 10,000.', 'Accountant ____________'),
];
F.thesisPay = () => [
  D('Order reviewers.docx', { b: 'ORDER No. 61/FIN' }, 'of 28 June 2027', 'On the payment of external reviewers', 'For the review of master theses in June 2027 I order:', '1. To pay the reviewers AED 450 for each thesis:', [['Reviewer', 'University', 'Theses', 'Sum, AED'], ['Paul Adler', 'Coast University', '4', '1,800'], ['Rima Sayed', 'City College', '6', '2,700'], ['Tomas Lind', 'Coast University', '3', '1,350'], ['Total', '', '13', '5,850']], '2. The Finance Office pays the money by 15 July 2027.', 'Rector ____________ G. Marsh'),
  D('Memo.docx', 'MEMO', 'To: Rector', 'From: Graduate School', 'Date: 24 June 2027', 'Subject: external reviewers', 'Three external reviewers have read 13 master theses. The price for one thesis is AED 450. We ask you to pay AED 5,850 in total.', 'Head of the Graduate School ____________ D. Ferraz'),
];
F.arList = () => [
  D('قرار.docx', { b: 'قرار إداري رقم 29 لسنة 2027' }, 'بتاريخ 14 فبراير 2027', 'بشأن مكافآت الموظفين', '1. تصرف مكافأة للموظفين الواردة أسماؤهم في الكشف المرفق، وعددهم ستة موظفين، بمبلغ إجمالي قدره 9,300 درهم.', '2. تصرف المكافآت مع راتب شهر فبراير.', 'المدير العام ____________'),
  D('كشف.docx', 'كشف مرفق بالقرار الإداري رقم 29 لسنة 2027', [['م', 'اسم الموظف', 'الإدارة', 'المكافأة'], ['1', 'أمينة راشد', 'المالية', '2,000'], ['2', 'باسل قاسم', 'النقل', '1,500'], ['3', 'تهاني عمر', 'المالية', '1,500'], ['4', 'ثامر جبر', 'المشتريات', '1,800'], ['5', 'جواهر سالم', 'الأرشيف', '1,000'], ['6', 'حازم يونس', 'النقل', '1,500'], ['', 'المجموع', '', '9,300']]),
];
F.softwareB = () => [
  D('Licence.docx', { b: 'SOFTWARE LICENCE AGREEMENT' }, 'Agreement 2027/LIC/8, dated 19 April 2027', 'Licensor: Paper Plane Software FZE', 'Licensee: Delta Clinics Group LLC', '1. The Licensee gets 35 licences of the program "ClinicDesk" for one year from 1 May 2027.', '2. One licence costs USD 96 a year. The price for all licences is USD 3,360.', '3. Every further licence in the same year costs USD 8 for each month that is left.', '4. Support is included. The Licensor answers within 4 working hours.', '5. The Licensee pays within 14 days after the invoice.', '6. The agreement goes on for one more year if no party ends it 60 days before the end.', 'Licensor ____________ Licensee ____________'),
  D('Invoice.docx', { b: 'INVOICE PP-1190' }, 'Paper Plane Software FZE', '20 April 2027', 'Delta Clinics Group LLC', 'Agreement 2027/LIC/8', [['Product', 'Licences', 'USD', 'USD total'], ['ClinicDesk, 1 May 2027 to 30 April 2028', '35', '96.00', '3,360.00']], 'Total to pay: USD 3,360.00', 'Due date: 4 May 2027'),
];
F.lift = () => [
  D('Policy.docx', { b: 'PURCHASING RULES OF THE COMPANY' }, '1. Purchases up to AED 5,000: one quotation, approved by the head of the department.', '2. Purchases above AED 5,000 and up to AED 50,000: two quotations, approved by the finance manager.', '3. Purchases above AED 50,000: three quotations, approved by the general manager.', '4. An advance payment is at most 30% of the price.'),
  D('Offer 1.docx', { b: 'OFFER' }, 'Strong Arm Equipment LLC, No. 881, 3 May 2027', 'Pallet lift PL-2: AED 21,500 without VAT', 'Payment: 25% with the order, 75% after the delivery', 'Delivery: 6 weeks'),
  D('Offer 2.docx', { b: 'OFFER' }, 'Lift World FZE, No. LW-1021, 4 May 2027', 'Pallet lift Carry 2000: AED 24,900 without VAT', 'Payment: 30 days after the delivery', 'Delivery: 2 weeks'),
  D('Order.docx', { b: 'PURCHASE ORDER PO-615' }, '10 May 2027', 'Buyer: Corner Stone Warehouse LLC', 'Supplier: Strong Arm Equipment LLC', 'We order one pallet lift PL-2 for AED 21,500 without VAT, your offer No. 881.', 'We pay 25% (AED 5,375) with the order and 75% (AED 16,125) after the delivery. Delivery within 6 weeks.', 'Approved: ____________ Finance Manager'),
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
  ['cars', 'Invoice.docx', '2,400.00', '2,600.00'],
  ['cars', 'Invoice.docx', '7,560.00', '7,650.00'],
  ['cars', 'Rental agreement.docx', 'AED 7,200 per month', 'AED 7,800 per month'],
  ['cars', 'Invoice.docx', 'VR-5506', 'VR-5560'],
  ['stages', 'Contract.docx', '21,000', '22,000'],
  ['stages', 'Contract.docx', 'forty-two thousand', 'forty-four thousand'],
  ['stages', 'Invoice.docx', '21,000.00', '20,000.00'],
  ['stages', 'Contract.docx', '50%', '55%'],
  ['twoNotes', 'DN 2.docx', '100', '90'],
  ['twoNotes', 'Invoice.docx', '14.50', '15.40'],
  ['twoNotes', 'Invoice.docx', '4,053.00', '4,035.00'],
  ['twoNotes', 'DN 1.docx', 'PO-6620', 'PO-6602'],
  ['extended', 'Addendum.docx', 'No. PK-77', 'No. PK-71'],
  ['extended', 'Invoice.docx', 'AED 1,900.00', 'AED 2,900.00'],
  ['extended', 'Invoice.docx', 'AED 1,995.00', 'AED 1,959.00'],
  ['arGrant', 'قرار.docx', '5 طلاب', '6 طلاب'],
  ['arGrant', 'قرار.docx', '9,500 درهم', '9,800 درهم'],
  ['arGrant', 'الجدول.docx', 'بتاريخ 14 مارس', 'بتاريخ 24 مارس'],
  ['arGrant', 'الجدول.docx', '1,900', '1,700'],
  ['arCommittee', 'محضر.docx', '58,000.00', '56,000.00'],
  ['arCommittee', 'محضر.docx', 'نائب المدير للشؤون المالية', 'مدير الإدارة'],
  ['arCommittee', 'عرض البيان.docx', '2,900 درهم', '2,950 درهم'],
  ['trip', 'Order.docx', 'SAR 3,600', 'SAR 3,900'],
  ['trip', 'Tickets.docx', 'Yusuf Karam', 'Yousef Karem'],
  ['trip', 'Order.docx', 'to 19 May 2027', 'to 14 May 2027'],
  ['trip', 'Tickets.docx', 'Order No. 204', 'Order No. 240'],
  ['insurance', 'Invoice.docx', 'IP-70031', 'IP-70013'],
  ['insurance', 'Invoice.docx', 'AED 8,820.00', 'AED 8,280.00'],
  ['insurance', 'Invoice.docx', 'AED 8,400.00', 'AED 9,400.00'],
  ['nda', 'NDA.docx', 'five years', 'three years'],
  ['nda', 'NDA.docx', 'AED 50,000', 'AED 15,000'],
  ['nda', 'NDA.docx', '1. لا يجوز', '1. يجوز'],
  ['nda', 'NDA.docx', '6 مارس 2027', '9 مارس 2027'],
  ['kilos', 'Invoice.docx', '4.75', '4.95'],
  ['kilos', 'order.txt', 'AED 990.00', 'AED 909.00'],
  ['kilos', 'Invoice.docx', 'Order No. 7081', 'Order No. 7018'],
  ['requestMemo', 'Memo.docx', 'advance payment is 25%', 'advance payment is 40%'],
  ['requestMemo', 'Memo.docx', 'Polar Air LLC (AED 38,500)', 'Polar Air LLC (AED 35,800)'],
  ['requestMemo', 'Memo.docx', '____________ Lina Farah, Chief Financial Officer', '____________ Omar Haddad, Facilities Manager'],
  ['requestMemo', 'Memo.docx', ' and North Wind Trading LLC (AED 44,750)', ''],
  ['creditTerms', 'Invoice.docx', '76.00', '78.00'],
  ['creditTerms', 'Invoice.docx', 'Payment: 45 days', 'Payment: 30 days'],
  ['creditTerms', 'Invoice.docx', 'Order No. 5', 'Order No. 6'],
  ['creditTerms', 'Invoice.docx', '40', '44'],
  ['hall', 'Contract.docx', 'AED 20,000', 'AED 21,000'],
  ['hall', 'Contract.docx', 'AED 10,000', 'AED 12,000'],
  ['hall', 'Offer.docx', '8,075.00', '8,750.00'],
  ['arRent', 'عقد الإيجار.docx', '21,000 درهم', '24,000 درهم'],
  ['arRent', 'فاتورة.docx', '3,500.00', '3,800.00'],
  ['arRent', 'عقد الإيجار.docx', '9 أغسطس 2027', '9 يوليو 2027'],
  ['arRent', 'فاتورة.docx', 'م-88/2027', 'م-83/2027'],
  ['security', 'Invoice Feb.docx', '42,000.00', '45,000.00'],
  ['security', 'Agreement.docx', 'forty-two thousand', 'forty-four thousand'],
  ['security', 'Invoice Feb.docx', 'SEC/2027/114', 'SEC/2027/141'],
  ['security', 'Invoice Feb.docx', '30 March 2027', '14 March 2027'],
  ['print', 'Invoice.docx', '3.10', '3.40'],
  ['print', 'Invoice.docx', '2,000', '2,500'],
  ['arBilingual', 'Contract.docx', '١٤ جهاز', '١٦ جهاز'],
  ['arBilingual', 'Contract.docx', 'قيمة كل منها 6,300', 'قيمة كل منها 6,800'],
  ['arBilingual', 'Contract.docx', 'خلال 48 ساعة', 'خلال 72 ساعة'],
  ['arBilingual', 'Contract.docx', 'لا يجوز لأي', 'يجوز لأي'],
  ['arBilingual', 'Contract.docx', '29 فبراير 2028', '31 يناير 2028'],
  ['arBilingual', 'Contract.docx', 'twenty-five thousand two hundred', 'twenty-five thousand'],
  ['internship', 'Annex.docx', 'No. 212-P', 'No. 221-P'],
  ['internship', 'Agreement with company.docx', '26 March 2027', '19 March 2027'],
  ['internship', 'Agreement with company.docx', 'takes 4 students', 'takes 5 students'],
  ['construct', 'Progress invoice 2.docx', '-6,000.00', '-3,000.00'],
  ['construct', 'Progress invoice 2.docx', '120,000.00', '125,000.00'],
  ['construct', 'Certificate.docx', 'AED 120,000.00', 'AED 112,000.00'],
  ['construct', 'Progress invoice 2.docx', 'Less retention 5%', 'Less retention 10%'],
  ['arTender', 'العقد.docx', '128,000 درهم', '132,000 درهم'],
  ['arTender', 'محضر.docx', 'بمبلغ 128,000', 'بمبلغ 123,000'],
  ['arTender', 'العقد.docx', 'رقم م-205', 'رقم م-250'],
  ['arTender', 'العقد.docx', 'مدة الضمان سنتان', 'مدة الضمان سنة واحدة'],
  ['arTender', 'عرض المدى.docx', '3,200', '3,500'],
  ['arTender', 'العقد.docx', 'المورد: مؤسسة المدى', 'المورد: شركة الرؤية للتقنية'],
  ['addendum', 'Invoice Q1.docx', '12,000.00', '9,000.00'],
  ['addendum', 'Addendum 1.docx', 'instead of SAR 9,000', 'instead of SAR 8,000'],
  ['addendum', 'Invoice Q1.docx', 'Contract ITS-40', 'Contract ITS-04'],
  ['addendum', 'Invoice Q1.docx', '1,800.00', '1,600.00'],
  ['catalog', 'Invoice.docx', '72.00', '80.00'],
  ['catalog', 'Purchase order.docx', 'AED 3,780.00', 'AED 3,870.00'],
  ['catalog', 'Invoice.docx', 'delivery note 5519', 'delivery note 5591'],
  ['catalog', 'Invoice.docx', '40', '44'],
  ['loan', 'Loan agreement.docx', 'AED 27,500', 'AED 25,700'],
  ['loan', 'Annex A.docx', '12,000', '14,000'],
  ['loan', 'Handover.docx', '6 microscopes', '5 microscopes'],
  ['loan', 'Handover.docx', 'EL-3', 'EL-8'],
  ['arHr', 'قرار إداري.docx', '14,000 درهم', '15,000 درهم'],
  ['arHr', 'قرار إداري.docx', 'لعدد 4 موظفين', 'لعدد 5 موظفين'],
  ['arHr', 'كشف.docx', '5,000', '6,000'],
  ['arHr', 'كشف.docx', 'القرار رقم 77', 'القرار رقم 71'],
  ['mediaPlan', 'Contract.docx', 'USD 60,000', 'USD 65,000'],
  ['mediaPlan', 'Contract.docx', 'USD 4,800', 'USD 5,800'],
  ['mediaPlan', 'Contract.docx', 'USD 21,600', 'USD 26,100'],
  ['mediaPlan', 'Media plan.docx', '24,000', '28,000'],
  ['mediaPlan', 'Media plan.docx', 'AD-615', 'AD-651'],
  ['freelance', 'Agreement.txt', 'AED 2,640', 'AED 2,460'],
  ['freelance', 'Invoice.txt', '48 pages', '58 pages'],
  ['freelance', 'Invoice.txt', 'within 10 days', 'within 5 days'],
  ['freelance', 'Agreement.txt', 'AED 55 per page', 'AED 65 per page'],
  ['policyLease', 'Contract draft.docx', 'AED 87,000', 'AED 97,000'],
  ['policyLease', 'Contract draft.docx', 'warranty is 24 months', 'warranty is 6 months'],
  ['policyLease', 'Contract draft.docx', 'pays 45 days', 'pays 15 days'],
  ['policyLease', 'Contract draft.docx', 'delivers one electric forklift EL-20 for AED 87,000', 'delivers one electric forklift EL-20 for AED 187,000'],
  ['refund', 'Invoice.docx',"17,325.00",'17,532.00'],
  ['refund', 'Credit note.docx', 'LW-2203', 'LW-2230'],
  ['refund', 'Delivery.docx', 'Order form 6640', 'Order form 6604'],
  ['refund', 'Credit note.docx', '504.00', '540.00'],
  ['refund', 'Invoice.docx', '48.00', '49.00'],
  ['solar', '04 Invoice.docx', '44,640.00', '46,440.00'],
  ['solar', '04 Invoice.docx', '3 March 2027', '20 February 2027'],
  ['solar', '03 Delivery.docx', '72', '70'],
  ['solar', '02 Amendment.docx', 'AED 63,540.00', 'AED 65,340.00'],
  ['solar', '04 Invoice.docx', 'SP-27/08', 'SP-27/80'],
  ['solar', '04 Invoice.docx', '5,400.00', '5,600.00'],
  ['solar', '04 Invoice.docx', 'Meadow Farms LLC', 'Meadow Foods LLC'],
  ['arFurn', 'الفاتورة.docx', '95', '98'],
  ['arFurn', 'سند التسليم.docx', '180', '170'],
  ['arFurn', 'الفاتورة.docx', '37,800', '38,700'],
  ['arFurn', 'الفاتورة.docx', '10 أبريل 2027', '25 مارس 2027'],
  ['arFurn', 'سند التسليم.docx', '61/ت/2027', '16/ت/2027'],
  ['arFurn', 'العقد.docx', '36,000', '36,900'],
  ['twoDeliveries', 'DN B.docx', '150', '140'],
  ['twoDeliveries', 'Invoice.docx', '11 July 2027', '11 June 2027'],
  ['twoDeliveries', 'Invoice.docx', '6.20', '6.80'],
  ['twoDeliveries', 'DN B.docx', '11 May 2027', '21 May 2027'],
  ['twoDeliveries', 'Invoice.docx', 'and 7016', 'and 7061'],
  ['bilSchedule', 'Agreement.docx', 'أربعة وخمسون ألف', 'خمسة وأربعون ألف'],
  ['bilSchedule', 'Agreement.docx', '25% مقدماً', '35% مقدماً'],
  ['bilSchedule', 'Agreement.docx', 'يجوز للعميل', 'يجب على العميل'],
  ['bilSchedule', 'Agreement.docx', '30 نوفمبر 2027', '30 سبتمبر 2027'],
  ['bilSchedule', 'Price schedule.docx', '54,000', '45,000'],
  ['bilSchedule', 'Agreement.docx', '12 training days', '10 training days'],
  ['bilSchedule', 'Agreement.docx', 'notice of 10 days', 'notice of 20 days'],
  ['bilLines', 'Lease.docx', '850 متراً', '580 متراً'],
  ['bilLines', 'Lease.docx', '31 مايو 2029', '31 مايو 2028'],
  ['bilLines', 'Lease.docx', 'السنوي 212,500', 'السنوي 221,500'],
  ['bilLines', 'Payment plan.csv', '425,000', '452,000'],
  ['bilLines', 'Lease.docx', 'cheques of AED 106,250', 'cheques of AED 106,520'],
  ['bilLines', 'Lease.docx', 'خلال 30 يوماً', 'خلال 60 يوماً'],
  ['bilLines', 'Lease.docx', 'عدم تخزين', 'تخزين'],
  ['grants', 'Order.docx', '7 (seven)', '8 (eight)'],
  ['grants', 'Order.docx', 'KZT 1,372,000', 'KZT 1,327,000'],
  ['grants', 'Annex 1.docx', 'Pavel Orlov', 'Viktor Orlov'],
  ['grants', 'Bank list.csv', 'Omarova Dina;KZ11 0004;178000', 'Omarova Dina;KZ11 0004;187000'],
  ['grants', 'Annex 1.docx', 'No. 318-S', 'No. 381-S'],
  ['grants', 'Order.docx', '7 (seven)', '7 (nine)'],
  ['arTrip', 'قرار.docx', 'ستة طلاب', 'سبعة طلاب'],
  ['arTrip', 'قرار.docx', '12,900', '13,900'],
  ['arTrip', 'الكشف.docx', 'رقم (92)', 'رقم (29)'],
  ['arTrip', 'قرار.docx', 'إلى 10 نوفمبر', 'إلى 1 نوفمبر'],
  ['assets', 'Order.docx', '30 computers', '32 computers'],
  ['assets', 'Receipt.docx', '38', '36'],
  ['assets', 'Order.docx',"4 printers",'5 printers'],
  ['assets', 'Receipt.docx', '14/AD', '41/AD'],
  ['lab', 'Purchase request.docx', 'Tarek Aziz, Operations Director', 'Salma Nabil, Unit manager'],
  ['lab', 'Quote BioTech.docx', 'Advance 20%', 'Advance 40%'],
  ['lab', 'Quote BioTech.docx', 'Warranty 24 months', 'Warranty 12 months'],
  ['lab', 'Purchase request.docx', 'Analytica Gulf FZE AED 101,300', 'Analytica Gulf FZE AED 110,300'],
  ['lab', 'Purchase request.docx', 'BT-1190', 'BT-1109'],
  ['sole', 'Order.docx', 'Yara Haddad, Head of Finance', 'Omar Nasser, Team Leader'],
  ['sole', 'Order.docx', '50% in advance, 50% before', '60% in advance, 40% before'],
  ['sole', 'Order.docx', '780', '790'],
  ['arPolicy', 'أمر الشراء.docx', '42,000 ريال', '44,000 ريال'],
  ['arPolicy', 'أمر الشراء.docx', '30% مقدماً', '50% مقدماً'],
  ['arPolicy', 'أمر الشراء.docx', 'المدير المالي: ياسر الشهري', 'رئيس القسم: ياسر الشهري'],
  ['arPolicy', 'أمر الشراء.docx', 'رقم 510', 'رقم 501'],
  ['arPolicy', 'أمر الشراء.docx', 'مؤسسة الضوء للكهرباء', 'شركة نور المدينة'],
  ['fleet', 'Contract.docx', 'USD 40,000 in total', 'USD 44,000 in total'],
  ['fleet', 'Contract.docx', 'penalty of 0.2%', 'penalty of 0.05%'],
  ['fleet', 'Contract.docx', 'each 30 days', 'each 15 days'],
  ['fleet', 'Vans.docx', '17,500', '15,700'],
  ['fleet', 'Contract.docx', 'four equal parts of USD 10,000', 'four equal parts of USD 11,000'],
  ['fleet', 'Contract.docx', 'services 32 vans', 'services 23 vans'],
  ['pumps', 'Tax invoice.docx', '15,600.00', '15,900.00'],
  ['pumps', 'Tax invoice.docx', '-7,725.00', '-7,275.00'],
  ['pumps', 'Tax invoice.docx', '13/08/2027', '29/07/2027'],
  ['pumps', 'Variation 1.docx', 'AED 77,250.00', 'AED 77,520.00'],
  ['pumps', 'Tax invoice.docx', '8,450.00', '8,540.00'],
  ['cloudService', 'invoice Q1.txt', '2,150', '2,510'],
  ['cloudService', 'invoice Q1.txt', '14 June 2027', '4 June 2027'],
  ['cloudService', 'invoice Q1.txt', 'Total: USD 9,450', 'Total: USD 9,540'],
  ['cloudService', 'invoice Q1.txt', 'SA/2027/07', 'SA/2027/70'],
  ['arMaint', 'عقد الصيانة.docx', 'أي 5,200', 'أي 5,600'],
  ['arMaint', 'فاتورة فبراير.docx', '20 مارس 2027', '10 مارس 2027'],
  ['arMaint', 'فاتورة فبراير.docx', '650', '680'],
  ['arMaint', 'فاتورة فبراير.docx', 'ص-118/2027', 'ص-181/2027'],
  ['partBill', 'Contract.docx', '74,400', '74,000'],
  ['partBill', 'Contract.docx', 'eighty-six', 'sixty-eight'],
  ['partBill', 'Contract.docx', '25%', '35%'],
  ['partBill', 'Invoice.docx', '74,400.00', '77,400.00'],
  ['partBill', 'Record of work.docx', 'IW-40', 'IW-04'],
  ['bilNda', 'Contract EN-AR.docx', 'ثمانية وأربعون', 'أربعة وثمانون'],
  ['bilNda', 'Contract EN-AR.docx', '1 سبتمبر', '1 نوفمبر'],
  ['bilNda', 'Contract EN-AR.docx', 'two weeks', 'two months'],
  ['bilNda', 'Contract EN-AR.docx', 'لا يحق لأي', 'يحق لأي'],
  ['bilNda', 'Payment schedule.docx', '48,000', '46,000'],
  ['bilNda', 'Contract EN-AR.docx', 'Neither party may', 'Either party may'],
  ['bilSupply', 'Bilingual.docx', '60% within 7', '60% within 17'],
  ['bilSupply', 'Bilingual.docx', 'السعر شامل', 'السعر غير شامل'],
  ['bilSupply', 'Bilingual.docx', 'لمدة سنتين', 'لمدة سنة'],
  ['bilSupply', 'Price list.docx', '50,000', '55,000'],
  ['bilSupply', 'Bilingual.docx', '40 مكيف', '45 مكيف'],
  ['bilSupply', 'Bilingual.docx', 'SAR 92,000', 'SAR 29,000'],
  ['camp', 'Decree.docx', 'Fourteen pupils', 'Fifteen pupils'],
  ['camp', 'Decree.docx', 'AED 17,500', 'AED 15,700'],
  ['camp', 'insurance.csv', 'Nour,Karim', 'Nour,Kamal'],
  ['camp', 'Annex list.docx', 'No. 57', 'No. 75'],
  ['camp', 'insurance.csv', 'Lind,Hugo', 'Lund,Hugo'],
  ['arBonus', 'قرار مكافآت.docx', 'منح تسعة', 'منح عشرة'],
  ['arBonus', 'قرار مكافآت.docx', 'إجمالي 30,000', 'إجمالي 33,000'],
  ['arBonus', 'قرار مكافآت.docx', '2,500', '2,000'],
  ['shifts', 'Order.docx', '1. 6 technicians', '1. 7 technicians'],
  ['shifts', 'Order.docx', 'amount is AED 8,640', 'amount is AED 8,460'],
  ['shifts', 'Order.docx', 'AED 90 an hour', 'AED 80 an hour'],
  ['printer', 'Memo.docx', 'Office Point LLC', 'Office Paint LLC'],
  ['printer', 'Memo.docx', 'AED 23,400', 'AED 22,400'],
  ['printer', 'Offer OP-771.docx', '30% in advance', '50% in advance'],
  ['printer', 'Memo.docx', 'Victor Hale, Finance Director', 'Noor Jaber, Head of the programme'],
  ['printer', 'Offer Print House.docx', 'AED 24,900', 'AED 29,400'],
  ['arBuses', 'عقد النقل.docx', '20% مقدماً', '30% مقدماً'],
  ['arBuses', 'عقد النقل.docx', 'نائب الرئيس للشؤون المالية', 'مدير الإدارة'],
  ['arBuses', 'عقد النقل.docx', 'التأخير 1%', 'التأخير 0.1%'],
  ['arBuses', 'عقد النقل.docx', '4 حافلات', '5 حافلات'],
  ['event', 'Contract.docx', 'Helen Brandt, CFO', 'Helen Brandt, Head of Marketing'],
  ['event', 'Contract.docx', '56,980', '59,680'],
  ['event', 'Contract.docx', '3. 50% is paid before', '3. 60% is paid before'],
  ['event', 'Contract.docx', '13,500', '15,300'],
  ['event', 'Contract.docx', 'for 300 guests', 'for 350 guests'],
  ['rentCars', 'Invoice.docx', '0.45', '0.54'],
  ['rentCars', 'Invoice.docx', '50', '60'],
  ['rentCars', 'Order confirmation.docx', '-184.00', '-148.00'],
  ['rentCars', 'Invoice.docx', '7714-B', '7741-B'],
  ['twoLetters', 'Invoice.docx', '92', '95'],
  ['twoLetters', 'Invoice.docx', '3,600', '3,630'],
  ['twoLetters', 'Invoice.docx', 'Deep Shop Trading LLC', 'Deep Ship Trading LLC'],
  ['gym', 'Agreement.docx', '45 machines', '54 machines'],
  ['gym', 'Agreement.docx', 'AED 13,500', 'AED 15,300'],
  ['gym', 'Agreement.docx', 'fifty-four thousand', 'forty-five thousand'],
  ['gym', 'Annex A.docx', '10', '11'],
  ['gym', 'Invoice Q2.docx', 'MA-88/27', 'MA-87/27'],
  ['gym', 'Invoice Q2.docx', '14,175.00', '14,715.00'],
  ['gym', 'Agreement.docx', '31 March 2028', '31 March 2026'],
  ['school', 'عقد التوريد.docx', 'وأربعة وتسعون', 'وأربعة وسبعون'],
  ['school', 'محضر استلام.docx', '180', '160'],
  ['school', 'فاتورة.docx', '420', '440'],
  ['school', 'فاتورة.docx', '46,494', '46,944'],
  ['school', 'فاتورة.docx', 'م د/118/2027', 'م د/181/2027'],
  ['school', 'عقد التوريد.docx', '26,100', '21,600'],
  ['webshop', 'Contract.docx', 'AED 72,000 plus', 'AED 77,000 plus'],
  ['webshop', 'Contract.docx', '36,000', '30,600'],
  ['webshop', 'Contract.docx', 'NS-2027-031', 'NS-2027-013'],
  ['webshop', 'Offer.txt', 'AED 42,000', 'AED 24,000'],
  ['webshop', 'Contract.docx', '20%', '25%'],
  ['webshop', 'Contract.docx', 'Northlight Studio FZE', 'Northright Studio FZE'],
  ['warehouse', 'Tenancy contract.docx', '186,000 درهم', '168,000 درهم'],
  ['warehouse', 'Tenancy contract.docx', 'في 31 مايو 2028', 'في 31 مارس 2028'],
  ['warehouse', 'Cheques.docx', '46,500', '45,600'],
  ['warehouse', 'Cheques.docx', 'T-5512', 'T-5521'],
  ['warehouse', 'Tenancy contract.docx', 'may not sublet', 'may sublet'],
  ['warehouse', 'Tenancy contract.docx', 'within 30 days', 'within 60 days'],
  ['warehouse', 'Cheques.docx', 'AED 18,600', 'AED 16,800'],
  ['lunch', 'Delivery note.docx', '65', '56'],
  ['lunch', 'Invoice.docx', '36.00', '39.00'],
  ['lunch', 'Purchase order.docx', '3,524.50', '3,542.50'],
  ['lunch', 'Invoice.docx', '4 November 2027', '4 October 2027'],
  ['lunch', 'Invoice.docx', 'PO 2027-0612', 'PO 2027-0621'],
  ['lunch', 'Invoice.docx', '3,700.73', '3,770.73'],
  ['course', 'Training contract.docx', 'to 14 employees', 'to 15 employees'],
  ['course', 'Training contract.docx', 'AED 20,300', 'AED 23,300'],
  ['course', 'attendance.csv', 'Jana Khoury', 'Jana Khouri'],
  ['course', 'Invoice.docx', '= AED 20,300', '= AED 20,800'],
  ['course', 'Invoice.docx', 'TC-219', 'TC-291'],
  ['course', 'Training contract.docx', 'Maya Rao', 'Nabil Sharif'],
  ['course', 'Training contract.docx', '30 hours', '36 hours'],
  ['approve', 'Contract.docx', 'Omar Al Falasi, Department Director', 'Omar Al Falasi, Section Head'],
  ['approve', 'Contract.docx', '15% after', '25% after'],
  ['approve', 'Contract.docx', '36 months', '12 months'],
  ['approve', 'Contract.docx', '45 days', '15 days'],
  ['approve', 'Contract.docx', 'AED 128,000', 'AED 182,000'],
  ['approve', 'Contract.docx', 'AED 134,400', 'AED 143,400'],
  ['approve', 'Offer Scan House.docx', '30,500', '35,000'],
  ['arService', 'عقد خدمات.docx', '9 عمال', '11 عاملاً'],
  ['arService', 'عقد خدمات.docx', '324,000', '342,000'],
  ['arService', 'عقد خدمات.docx', '31 يناير 2028', '31 يناير 2026'],
  ['arService', 'فاتورة فبراير.docx', '26,760', '27,240'],
  ['arService', 'فاتورة فبراير.docx', '77/ن/2027', '71/ن/2027'],
  ['arService', 'فاتورة فبراير.docx', 'القيمة: 27,000', 'القيمة: 29,000'],
  ['arService', 'كشف العمال.docx', '784-1996-9999999-9', '784-1990-1111111-1'],
  ['laptopOrder', 'Order confirmation.docx', '610.00', '601.00'],
  ['laptopOrder', 'Order confirmation.docx', 'within 60 days', 'within 30 days'],
  ['laptopOrder', 'PO 4500019.docx', '104,625.00', '106,425.00'],
  ['laptopOrder', 'Order confirmation.docx', 'order 4500019', 'order 4500091'],
  ['laptopOrder', 'Order confirmation.docx', '109,856.25', '109,586.25'],
  ['survey', 'Service order.docx', 'USD 18,400', 'USD 18,900'],
  ['survey', 'Service order.docx', 'USD 7,360', 'USD 7,630'],
  ['survey', 'Invoice 2.docx', 'USD 18,400: USD 11,040', 'USD 18,400: USD 11,400'],
  ['survey', 'Report.docx', 'SO-61-B', 'SO-16-B'],
  ['survey', 'Invoice 2.docx', '27 August 2027', '27 July 2027'],
  ['donation', 'Grant agreement.docx', 'EUR 36,000', 'EUR 38,000'],
  ['donation', 'Grant agreement.docx', '27,500', '25,700'],
  ['donation', 'Interim report.docx', '17,200', '12,700'],
  ['donation', 'Interim report.docx', 'GA/2027/19', 'GA/2027/91'],
  ['secrecy', 'NDA.docx', 'لمدة خمس سنوات', 'لمدة ثلاث سنوات'],
  ['secrecy', 'NDA.docx', 'مبلغ 100,000', 'مبلغ 10,000'],
  ['secrecy', 'NDA.docx', 'within ten days', 'within thirty days'],
  ['secrecy', 'NDA.docx', '2. No copies are made without', '2. Copies are made without'],
  ['secrecy', 'NDA.docx', '7 يوليو', '17 يوليو'],
  ['secrecy', 'NDA.docx', '3. لا يسأل أي من الطرفين عن معلومات كانت معلنة من قبل.', '______'],
  ['clinic', 'Supply agreement.docx', 'one hundred fifty', 'one hundred fifteen'],
  ['clinic', 'Supply agreement.docx', '70%)', '60%)'],
  ['clinic', 'Supply agreement.docx', '(24)', '(12)'],
  ['clinic', 'Advance invoice.docx', 'Amount due: AED 26,145.00', 'Amount due: AED 26,415.00'],
  ['clinic', 'Advance invoice.docx', 'MSA/2027/044', 'MSA/2027/004'],
  ['clinic', 'Supply agreement.docx', '35,000.00', '35,500.00'],
  ['mobile', 'أمر شراء.docx', '75', '85'],
  ['mobile', 'سند تسليم.docx', '40', '38'],
  ['mobile', 'فاتورة.docx', 'رقم LIB-204', 'رقم LIB-240'],
  ['mobile', 'فاتورة.docx', 'الإجمالي: 58,170', 'الإجمالي: 58,710'],
  ['mobile', 'فاتورة.docx', '480', '840'],
  ['mobile', 'أمر شراء.docx', 'رقم 3391', 'رقم 3319'],
  ['mobile', 'أمر شراء.docx', '25 مارس 2027', '25 فبراير 2027'],
  ['conference', 'Trip request.docx', 'Samir Attia, Head of Finance', 'Samir Attia, Line Manager'],
  ['conference', 'Trip request.docx', '4,200', '4,800'],
  ['conference', 'Trip request.docx', '15,930', '15,390'],
  ['conference', 'hotel.txt', 'Sana Iqbal', 'Sara Iqbal'],
  ['conference', 'hotel.txt', 'Total: AED 5,580', 'Total: AED 5,850'],
  ['seats', 'Licence agreement.docx', '85 user', '95 user'],
  ['seats', 'Licence agreement.docx', 'USD 14,280', 'USD 14,820'],
  ['seats', 'Licence agreement.docx', 'USD 3,570', 'USD 3,750'],
  ['seats', 'Invoice.docx', 'Amount to pay: USD 3,570', 'Amount to pay: USD 3,750'],
  ['seats', 'Invoice.docx', 'SL-2027-09', 'SL-2027-90'],
  ['repair', 'Works contract.docx', '212,000 درهم', '221,000 درهم'],
  ['repair', 'Works contract.docx', 'خلال 60 يوماً', 'خلال 90 يوماً'],
  ['repair', 'Works contract.docx', '30% after final', '20% after final'],
  ['repair', 'Offer.docx', '64,000', '68,000'],
  ['repair', 'Works contract.docx', 'عن كل يوم', 'عن كل أسبوع'],
  ['repair', 'Works contract.docx', 'paints 14', 'paints 41'],
  ['uniform', 'Packing list.docx', '50', '40'],
  ['uniform', 'Invoice.docx', '60.00', '66.00'],
  ['uniform', 'Order.docx', '13,650.00', '13,560.00'],
  ['uniform', 'Invoice.docx', '682.50', '628.50'],
  ['uniform', 'Order.docx', '90', '95'],
  ['uniform', 'Packing list.docx', 'U-1190', 'U-1109'],
  ['grantList', 'قرار.docx', '8 طلاب', '9 طلاب'],
  ['grantList', 'قرار.docx', '20,000', '22,500'],
  ['grantList', 'الكشف المرفق.docx', 'رقم 412', 'رقم 421'],
  ['grantList', 'الكشف المرفق.docx', 'طارق منصور', 'لينا حداد'],
  ['grantList', 'الكشف المرفق.docx', '2,500', '2,000'],
  ['media', 'Agency contract.docx', 'AED 88,500', 'AED 85,800'],
  ['media', 'Agency contract.docx', 'AED 35,400', 'AED 34,500'],
  ['media', 'Cost plan.docx', '15,000', '51,000'],
  ['media', 'Cost plan.docx', 'AC-551', 'AC-515'],
  ['media', 'Agency contract.docx', '12 posters', '21 posters'],
  ['parking', 'Contract.docx', 'AED 5,400', 'AED 4,500'],
  ['parking', 'Contract.docx', 'AED 10,800', 'AED 10,080'],
  ['parking', 'Invoice July.docx', '5,400', '5,900'],
  ['parking', 'Invoice July.docx', '77-P', '71-P'],
  ['parking', 'Invoice July.docx', '16,200', '16,002'],
  ['labs', 'Comparison.docx', '46,200', '42,600'],
  ['labs', 'Purchase order.docx', 'AED 46,200', 'AED 49,200'],
  ['labs', 'Purchase order.docx', 'Warranty: 24', 'Warranty: 12'],
  ['labs', 'Purchase order.docx', 'quotation Q-7781', 'quotation Q-7718'],
  ['labs', 'Purchase order.docx', 'AED 48,510', 'AED 48,150'],
  ['labs', 'Scientific House.docx', '3,500', '5,300'],
  ['volunteers', 'Agreement.docx', '10 volunteers', '12 volunteers'],
  ['volunteers', 'Annex 1.docx', 'CA-5', 'CA-6'],
  ['volunteers', 'Annex 1.docx', '9. Isla Brown', '9. Amal Rahman'],
  ['furnAr', 'العقد.docx', '109,500', '105,900'],
  ['furnAr', 'العقد.docx', '15 طابعة', '25 طابعة'],
  ['furnAr', 'فاتورة.docx', '96,000', '69,000'],
  ['furnAr', 'فاتورة.docx', '2027/ع/61', '2027/ع/16'],
  ['furnAr', 'فاتورة.docx', '114,975', '114,795'],
  ['furnAr', 'العقد.docx', 'سعر الطابعة 900', 'سعر الطابعة 950'],
  ['elevators', 'Contract.docx', 'AED 118,800', 'AED 181,800'],
  ['elevators', 'Contract.docx', '118,800 درهم', '118,000 درهم'],
  ['elevators', 'Contract.docx', 'eight hundred)', 'three hundred)'],
  ['elevators', 'Contract.docx', 'within 21 days', 'within 30 days'],
  ['elevators', 'Contract.docx', '31 مايو 2028', '31 مارس 2028'],
  ['elevators', 'Contract.docx', 'shall not replace', 'shall replace'],
  ['elevators', 'Contract.docx', '5. يحضر المقاول خلال ساعتين من البلاغ عند احتجاز شخص داخل المصعد.', ''],
  ['elevators', 'Annex A.docx', '39,600', '36,900'],
  ['elevators', 'Annex A.docx', 'EL-2027/14', 'EL-2027/41'],
  ['elevators', 'Contract.docx', 'AED 29,700', 'AED 27,900'],
  ['translation', 'Invoice.docx', '48.00', '45.00'],
  ['translation', 'Invoice.docx', 'TR-0093', 'TR-0039'],
  ['translation', 'Invoice.docx', '6,000.00', '6,250.00'],
  ['translation', 'Invoice.docx', 'AED 5,670.00', 'AED 5,760.00'],
  ['translation', 'Agreement.docx', '31 July 2027', '31 June 2027'],
  ['translation', 'Agreement.docx', 'AED 27,000', 'AED 72,000'],
  ['translation', 'Amendment 1.docx', '18 March 2027', '____ March 2027'],
  ['fieldTrip', 'Order.docx', 'eleven (11)', 'twelve (12)'],
  ['fieldTrip', 'Order.docx', 'eleven (11)', 'eleven (12)'],
  ['fieldTrip', 'Order.docx', 'AED 4,290', 'AED 4,920'],
  ['fieldTrip', 'Annex 2.docx', '2,420', '2,240'],
  ['fieldTrip', 'Annex 2.docx', '77-T', '71-T'],
  ['fieldTrip', 'Annex 1.csv', '11,Kenzi Adel,10A,yes\n', ''],
  ['fieldTrip', 'Order.docx', '3 November 2027', '31 November 2027'],
  ['projectors', 'Request.docx', 'Advance: 20%', 'Advance: 35%'],
  ['projectors', 'Request.docx', 'Price: AED 13,600', 'Price: AED 16,300'],
  ['projectors', 'Quotation Bright AV.docx', '13,000', '13,500'],
  ['projectors', 'Policy.docx', 'up to AED 15,000', 'up to AED 10,000'],
  ['projectors', 'Policy.docx', 'need three quotations', 'need four quotations'],
  ['arSecurity', 'عقد الحراسة.docx', 'سبعة وعشرون', 'تسعة وعشرون'],
  ['arSecurity', 'فاتورة يوليو.docx', '4,500', '4,800'],
  ['arSecurity', 'فاتورة يوليو.docx', 'ح/2027/58', 'ح/2027/85'],
  ['arSecurity', 'فاتورة يوليو.docx', '37,800', '38,700'],
  ['arSecurity', 'ملحق.docx', 'ثمانية (8)', 'ثمانية (9)'],
  ['arSecurity', 'عقد الحراسة.docx', '30 أبريل 2028', '31 أبريل 2028'],
  ['arSecurity', 'عقد الحراسة.docx', 'خلال 30 يوماً', 'خلال ____ يوماً'],
  ['arWorkshop', 'قرار.docx', 'تسعة (9)', 'عشرة (10)'],
  ['arWorkshop', 'قرار.docx', '6,750', '7,650'],
  ['arWorkshop', 'جدول التكاليف.docx', '2,025', '2,250'],
  ['arWorkshop', 'كشف المشاركين.docx', '(214)', '(241)'],
  ['arWorkshop', 'قرار.docx', 'إلى 22 سبتمبر', 'إلى 12 سبتمبر'],
  ['arWorkshop', 'جدول التكاليف.docx', '1,125', '1,215'],
  ['arScanner', 'طلب شراء.docx', '25%', '35%'],
  ['arScanner', 'طلب شراء.docx', '22,500', '25,200'],
  ['arScanner', 'طلب شراء.docx', 'مدير الإدارة', 'رئيس القسم'],
  ['arScanner', 'مقارنة العروض.docx', 'رقم 519', 'رقم 591'],
  ['arScanner', 'عرض المدار.docx', 'الإجمالي 22,500', 'الإجمالي 25,500'],
  ['arScanner', 'لائحة المشتريات.docx', 'ثلاثة عروض', 'خمسة عروض'],
  ['booksSupply', 'Specification.docx', '15,440.00', '14,540.00'],
  ['booksSupply', 'Delivery note 2.docx', '100', '80'],
  ['booksSupply', 'Invoice.docx', '65.60', '66.50'],
  ['booksSupply', 'Invoice.docx', 'notes 901 and 934', 'notes 901 and 943'],
  ['booksSupply', 'Invoice.docx', 'AED 24,343.20', 'AED 24,434.20'],
  ['booksSupply', 'Supply contract.docx', '60% within', '50% within'],
  ['booksSupply', 'Supply contract.docx', 'AED 38,640.00', 'AED 36,840.00'],
  ['committeeBonus', 'Order.docx', 'seven employees', 'eight employees'],
  ['committeeBonus', 'Order.docx', 'twenty-one thousand', 'twenty-two thousand'],
  ['committeeBonus', 'Order.docx', 'AED 21,500', 'AED 25,100'],
  ['committeeBonus', 'List.docx', '3,500', '5,300'],
  ['committeeBonus', 'List.docx', '31/HR', '13/HR'],
  ['kiosk', 'Lease contract.docx', 'AED 72,000', 'AED 27,000'],
  ['kiosk', 'Lease contract.docx', '7,200 درهم', '2,700 درهم'],
  ['kiosk', 'Lease contract.docx', '31 August 2028', '31 October 2028'],
  ['kiosk', 'Lease contract.docx', 'may not sublet', 'may sublet'],
  ['kiosk', 'Lease contract.docx', 'مدته 60 يوماً', 'مدته 90 يوماً'],
  ['kiosk', 'Cheques.docx', '1 March 2028', '30 February 2028'],
  ['kiosk', 'Cheques.docx', 'LC-88/27', 'LC-83/27'],
  ['kiosk', 'Cheques.docx', '18,000', '16,000'],
  ['cleaning', 'Invoice June.docx', '12,000.00', '12,500.00'],
  ['cleaning', 'Invoice June.docx', 'AED 12,600.00', 'AED 16,200.00'],
  ['cleaning', 'Invoice June.docx', 'CL/27-19', 'CL/27-91'],
  ['cleaning', 'Contract.docx', 'AED 56,700', 'AED 57,600'],
  ['cleaning', 'Contract.docx', '31 August 2027', '31 July 2027'],
  ['annualReport', 'Contract.docx', 'AED 33,600', 'AED 36,300'],
  ['annualReport', 'Final invoice.docx', 'AED 840.00', 'AED 480.00'],
  ['annualReport', 'Final invoice.docx', 'note IP-662', 'note IP-626'],
  ['annualReport', 'Delivery note.docx', '1,500 copies', '1,300 copies'],
  ['annualReport', 'Final invoice.docx', 'AED 17,640.00', 'AED 16,740.00'],
  ['annualReport', 'Contract.docx', '50% after', '40% after'],
  ['pool', 'Contract SW-19.docx', 'AED 31,500.00', 'AED 35,100.00'],
  ['pool', 'Contract SW-19.docx', 'وخمسمائة درهم', 'وستمائة درهم'],
  ['pool', 'Contract SW-19.docx', '30 نوفمبر', '20 نوفمبر'],
  ['pool', 'Contract SW-19.docx', '70% after', '60% after'],
  ['pool', 'Contract SW-19.docx', 'عن كل يوم تأخير 0.2%', 'عن كل يوم تأخير 0.3%'],
  ['pool', 'Annex 1 prices.xlsx', '12600', '16200'],
  ['pool', 'Annex 1 prices.xlsx', '1500', '1050'],
  ['pool', 'Annex 1 prices.xlsx', 'SW-19/2027', 'SW-91/2027'],
  ['dental', 'عقد توريد.docx', '58,200', '52,800'],
  ['dental', 'عقد توريد.docx', 'ثمانية وخمسون', 'ثمانية وأربعون'],
  ['dental', 'سند تسليم.docx', '4', '3'],
  ['dental', 'سند تسليم.docx', 'ت-46/2027', 'ت-64/2027'],
  ['dental', 'فاتورة.docx', '1,900.00', '1,950.00'],
  ['dental', 'فاتورة.docx', '61,110.00', '61,011.00'],
  ['dental', 'فاتورة.docx', '8123', '8132'],
  ['dental', 'الجدول المرفق.xlsx', '43000', '34000'],
  ['fence', 'Contract.docx', 'AED 172,800', 'AED 178,200'],
  ['fence', 'Amendment No. 1.docx', 'AED 189,000', 'AED 198,000'],
  ['fence', 'Handover.docx', '700 metres', '670 metres'],
  ['fence', 'Invoice.docx', '188,527.50', '185,827.50'],
  ['fence', 'Invoice.docx', 'Contract: 7/FN', 'Contract: 9/FN'],
  ['fence', 'Invoice.docx', '700', '720'],
  ['fence', 'Amendment No. 1.docx', 'CONTRACT No. 7/FN', 'CONTRACT No. 1/FN'],
  ['stationery', 'Invoice PS-882.xlsx', '3.75', '3.95'],
  ['stationery', 'Invoice PS-882.xlsx', '75', '85'],
  ['stationery', 'Invoice PS-882.xlsx', '6541.5', '6451.5'],
  ['stationery', 'Order.docx', 'FA-2027-31', 'FA-2027-13'],
  ['stationery', 'price list.csv', '24.00', '21.00'],
  ['exchange', 'Order 206.docx', '6 (six)', '6 (seven)'],
  ['exchange', 'Order 206.docx', '6 (six)', '7 (seven)'],
  ['exchange', 'Order 206.docx', 'EUR 13,500', 'EUR 15,300'],
  ['exchange', 'grants.csv', 'Awa Diallo;5;450;2250', 'Awa Diallo;5;450;2520'],
  ['exchange', 'Students.xlsx', '206-St', '260-St'],
  ['exchange', 'Order 206.docx', '28 January 2028', '28 January 2027'],
  ['exchange', 'Order 206.docx', 'for five months', 'for six months'],
  ['arCamp', 'أمر إداري.docx', '12 طالباً', '13 طالباً'],
  ['arCamp', 'أمر إداري.docx', '9,600', '9,900'],
  ['arCamp', 'قائمة الطلاب.xlsx', '33/2027', '38/2027'],
  ['arCamp', 'أمر إداري.docx', 'إلى 13 نوفمبر', 'إلى 31 نوفمبر'],
  ['safety', 'Order.docx', '(8 persons)', '(9 persons)'],
  ['safety', 'Order.docx', 'AED 6,800', 'AED 8,600'],
  ['safety', 'Annex.docx', '118-HSE', '181-HSE'],
  ['safety', 'Offer.docx', '= AED 6,800', '= AED 6,500'],
  ['safety', 'Order.docx', '16 and 17 August 2027', '16 and __ August 2027'],
  ['generators', 'Request.docx', 'AED 86,400', 'AED 84,600'],
  ['generators', 'Request.docx', 'Selma Yilmaz, Operations Director', 'Selma Yilmaz, Department Manager'],
  ['generators', 'Request.docx', 'Advance: 40%', 'Advance: 45%'],
  ['generators', 'Comparison.xlsx', '86400', '84600'],
  ['generators', 'Request.docx', 'quotation VH-3107', 'quotation VH-3170'],
  ['generators', 'Quotation VH-3107.docx', '43,200.00', '42,300.00'],
  ['generators', 'Request.docx', 'Delivery: 45 days', 'Delivery: 75 days'],
  ['arCopiers', 'مذكرة.docx', 'هاني العبدالله، المدير المالي', 'هاني العبدالله، مدير القسم'],
  ['arCopiers', 'مذكرة.docx', 'بمبلغ 47,400', 'بمبلغ 44,700'],
  ['arCopiers', 'مذكرة.docx', 'الدفعة المقدمة 20%', 'الدفعة المقدمة 30%'],
  ['arCopiers', 'عرض النورس.docx', '7,900', '7,400'],
  ['jetSki', 'Rental agreement.docx', 'AED 72,000', 'AED 27,000'],
  ['jetSki', 'Rental agreement.docx', '29 فبراير 2028', '31 يناير 2028'],
  ['jetSki', 'Rental agreement.docx', '29 February 2028', '30 February 2028'],
  ['jetSki', 'Rental agreement.docx', 'must not use', 'must use'],
  ['jetSki', 'Schedule.docx', '24,000', '42,000'],
  ['jetSki', 'Schedule.docx', 'BR-407', 'BR-470'],
  ['jetSki', 'Rental agreement.docx', '5. يتحمل المالك تكلفة التأمين على القوارب.', ''],
  ['menu', 'delivery.txt', 'Baguette, frozen - 24', 'Baguette, frozen - 20'],
  ['menu', 'Invoice.docx', '110.00', '101.00'],
  ['menu', 'Invoice.docx', 'PO 45-0092', 'PO 45-0029'],
  ['menu', 'Order.docx', '5,850.00', '5,580.00'],
  ['menu', 'Invoice.docx', '6,142.50', '6,412.50'],
  ['menu', 'Invoice.docx', '20713', '20731'],
  ['arResearch', 'قرار.docx', 'لأربعة (4)', 'لخمسة (5)'],
  ['arResearch', 'قرار.docx', '140,000', '104,000'],
  ['arResearch', 'الجدول.docx', '38,000', '83,000'],
  ['arResearch', 'الجدول.docx', '(88)', '(98)'],
  ['arResearch', 'قرار.docx', 'وأربعون', 'وخمسون'],
  ['solarHeater', 'Contract.docx', 'AED 98,700', 'AED 97,800'],
  ['solarHeater', 'Contract.docx', 'ثمانية وتسعون', 'ثمانية وسبعون'],
  ['solarHeater', 'Contract.docx', '50% عند التسليم', '40% عند التسليم'],
  ['solarHeater', 'Contract.docx', 'more than 30 days', 'more than 60 days'],
  ['solarHeater', 'Contract.docx', 'خمس سنوات', 'ثلاث سنوات'],
  ['solarHeater', 'Contract.docx', 'تفصل محاكم دبي في النزاعات.', ''],
  ['solarHeater', 'Schedule A.xlsx', '16800', '18600'],
  ['solarHeater', 'Schedule A.xlsx', 'SI-0633', 'SI-0363'],
  ['solarHeater', 'Contract.docx', '14 سخاناً', '15 سخاناً'],
  ['workshopRent', 'Agreement.docx', 'AED 51,000', 'AED 15,000'],
  ['workshopRent', 'Agreement.docx', '14 September 2028', '14 September 2027'],
  ['workshopRent', 'Invoice.docx', '25,500.00', '25,000.00'],
  ['workshopRent', 'Invoice.docx', 'WS/88/2027', 'WS/38/2027'],
  ['workshopRent', 'Agreement.docx', 'three (3) months', 'three (4) months'],
  ['workshopRent', 'Agreement.docx', 'workshop No. 5', 'workshop No. ____'],
  ['arLaundry', 'فاتورة سبتمبر.docx', '6.50', '6.80'],
  ['arLaundry', 'فاتورة سبتمبر.docx', '1,620', '1,720'],
  ['arLaundry', 'كشف الكميات سبتمبر.xlsx', '420', '440'],
  ['arLaundry', 'فاتورة سبتمبر.docx', 'خ-2027-119', 'خ-2027-191'],
  ['arLaundry', 'عقد خدمات.docx', '31 أغسطس 2028', '31 سبتمبر 2028'],
  ['robots', 'GRN.docx', '36', '30'],
  ['robots', 'Tax invoice.docx', '640.00', '660.00'],
  ['robots', 'Tax invoice.docx', 'LPO-3391.', 'LPO-3319.'],
  ['robots', 'LPO.docx', '1,380.00', '1,830.00'],
  ['robots', 'Tax invoice.docx', 'forty-one', 'fourteen'],
  ['robots', 'Tax invoice.docx', 'GRN: 0415', 'GRN: 0451'],
  ['robots', 'LPO.docx', '13,041.00', '13,401.00'],
  ['gulfTour', 'Order.docx', 'five students', 'six students'],
  ['gulfTour', 'Order.docx', 'AED 14,400', 'AED 14,900'],
  ['gulfTour', 'Estimate.xlsx', '8100', '8700'],
  ['gulfTour', 'Order.docx', '24 to 27 October', '24 to 17 October'],
  ['gulfTour', 'Estimate.xlsx', '512-O', '521-O'],
  ['arOvertime', 'قرار العمل الإضافي.docx', 'لخمسة (5)', 'لستة (6)'],
  ['arOvertime', 'قرار العمل الإضافي.docx', 'لخمسة (5)', 'لخمسة (6)'],
  ['arOvertime', 'قرار العمل الإضافي.docx', '7,840', '8,740'],
  ['arOvertime', 'كشف الساعات.docx', '1,680', '1,860'],
  ['arOvertime', 'كشف الساعات.docx', '17/2027', '71/2027'],
  ['scholar', 'Decision.docx', 'seven students', 'eight students'],
  ['scholar', 'Decision.docx', 'AED 126 thousand', 'AED 162 thousand'],
  ['scholar', 'Scholarships 2027.xlsx', '18', '28'],
  ['scholar', 'Scholarships 2027.xlsx', 'SC/2027/07', 'SC/2027/70'],
  ['scholar', 'Decision.docx', '14 September 2027', '__ September 2027'],
  ['lawnmower', 'Memo.docx', 'Advance 25%', 'Advance 35%'],
  ['lawnmower', 'Memo.docx', '68,000', '65,000'],
  ['lawnmower', 'Memo.docx', 'Approved: Laila Rahman', 'Approved: Tom Becker, Head of Grounds'],
  ['lawnmower', 'Green Blade offer.docx', 'AED 34,000 each', 'AED 43,000 each'],
  ['lawnmower', 'Memo.docx', 'To: Laila Rahman, Finance Director', 'To: Laila Rahman, Department Head'],
  ['arClinicChairs', 'أمر شراء.docx', 'المدير التنفيذي', 'مدير العيادة'],
  ['arClinicChairs', 'أمر شراء.docx', '25%', '35%'],
  ['arClinicChairs', 'أمر شراء.docx', 'عرضكم رقم 8840', 'عرضكم رقم 8480'],
  ['arClinicChairs', 'أمر شراء.docx', '1,350', '1,530'],
  ['arClinicChairs', 'أمر شراء.docx', 'الضمان 18', 'الضمان 8'],
  ['audit', 'First invoice.docx', '19,000.00', '21,000.00'],
  ['audit', 'First invoice.docx', 'EL-27-61', 'EL-27-16'],
  ['audit', 'First invoice.docx', '19,950.00', '19,590.00'],
  ['audit', 'Engagement letter.docx', 'for 50% with', 'for 40% with'],
  ['audit', 'First invoice.docx', '25 January 2028', '25 January 2027'],
  ['arabicBooks', 'Contract.docx', 'AED 24,000', 'AED 42,000'],
  ['arabicBooks', 'Contract.docx', '16,000 درهم', '6,000 درهم'],
  ['arabicBooks', 'Contract.docx', '1 أكتوبر 2027', '10 أكتوبر 2027'],
  ['arabicBooks', 'Contract.docx', 'must not change', 'may change'],
  ['arabicBooks', 'Contract.docx', '2,000 نسخة', '3,000 نسخة'],
  ['arabicBooks', 'Contract.docx', 'مدة العقد 4 سنوات.', ''],
  ['arabicBooks', 'Contract.docx', '4 years', '5 years'],
  ['stands', 'Invoice.docx', '4,200', '6,300'],
  ['stands', 'Invoice.docx', '29,484', '29,848'],
  ['stands', 'Order confirmation.docx', 'AED 21,126', 'AED 21,162'],
  ['stands', 'Order confirmation.docx', '7,000', '7,500'],
  ['stands', 'Invoice.docx', 'OC-7741', 'OC-7714'],
  ['stands', 'Invoice.docx', '18,500', '19,500'],
  ['vanLease', 'Lease.docx', 'AED 111,600', 'AED 116,100'],
  ['vanLease', 'Invoice April.docx', 'VL-2027/33', 'VL-2027/38'],
  ['vanLease', 'Invoice April.docx', '2,900.00', '2,990.00'],
  ['vanLease', 'Lease.docx', '9,300', '9,800'],
  ['arThesis', 'إعلان.docx', '12 مايو 2027', '14 مايو 2027'],
  ['arThesis', 'إعلان.docx', 'رقم 64', 'رقم 46'],
  ['arThesis', 'إعلان.docx', 'خديجة بلال', 'خديجة هلال'],
  ['renovation', 'Contract.docx', 'AED 187,500.00', 'AED 178,500.00'],
  ['renovation', 'Annex 1.xlsx', '45600', '46500'],
  ['renovation', 'Contract.docx', '20% after the handover', '25% after the handover'],
  ['renovation', 'Advance invoice.docx', '46,875.00', '48,675.00'],
  ['renovation', 'Contract.docx', 'eighty-seven thousand', 'seventy-eight thousand'],
  ['renovation', 'Annex 1.xlsx', '123900', '132900'],
  ['translate', 'Vendor invoice.docx', '64 pages', '68 pages'],
  ['translate', 'Purchase order.docx', '990.00', '999.00'],
  ['translate', 'Vendor invoice.docx', 'PO 4500', 'PO 4550'],
  ['translate', 'Vendor invoice.docx', 'AED 3,850.00', 'AED 3,580.00'],
  ['internOrder', 'Annex.docx', 'Jin Park, Omar Fadel', 'Jin Park'],
  ['internOrder', 'Letter to company.docx', '29 October', '22 October'],
  ['internOrder', 'Letter to company.docx', '97-I', '79-I'],
  ['internOrder', 'Letter to company.docx', 'Yara Salem', 'Yara Selim'],
  ['arPhones', 'أمر الشراء.docx', '2,190', '2,910'],
  ['arPhones', 'أمر الشراء.docx', 'رقم 7112', 'رقم 7121'],
  ['arPhones', 'أمر الشراء.docx', '15', '18'],
  ['arPhones', 'عرض السعر.docx', '1,683.75', '1,863.75'],
  ['summit', 'Sponsorship agreement.docx', 'USD 40,000', 'USD 45,000'],
  ['summit', 'Sponsorship agreement.docx', 'USD 20,000 by 1 September', 'USD 25,000 by 1 September'],
  ['summit', 'Sponsorship agreement.docx', '15 July 2027', '__ July 2027'],
  ['greenhouse', 'Contract.docx', 'EUR 119,900', 'EUR 191,900'],
  ['greenhouse', 'Contract.docx', 'EUR 71,940', 'EUR 79,140'],
  ['greenhouse', 'Contract.docx', 'offer 27-4410', 'offer 27-4401'],
  ['greenhouse', 'Offer.docx', '33,500', '35,500'],
  ['arCatering', 'اتفاقية.docx', '23,750', '27,350'],
  ['arCatering', 'فاتورة.docx', '270', '280'],
  ['arCatering', 'فاتورة.docx', '14,463.75', '14,643.75'],
  ['arCatering', 'فاتورة.docx', 'ض-41', 'ض-14'],
  ['arCatering', 'اتفاقية.docx', '50% خلال', '40% خلال'],
  ['dormFurniture', 'Contract.docx', '138,600', '136,800'],
  ['dormFurniture', 'Minutes.docx', 'for AED 138,600', 'for AED 136,800'],
  ['dormFurniture', 'Contract.docx', '110 wardrobes', '100 wardrobes'],
  ['payrollBonus', 'payments.csv', '2080', '2800'],
  ['payrollBonus', 'Order bonus.docx', '1,600', '1,800'],
  ['payrollBonus', 'payments.csv', 'Hassan Jaber', 'Hassan Jabir'],
  ['payrollBonus', 'Order bonus.docx', '11,430', '11,340'],
  ['arabicBilingual2', 'Employment contract.docx', 'ستة أشهر', 'ثلاثة أشهر'],
  ['arabicBilingual2', 'Employment contract.docx', 'AED 11,000', 'AED 12,000'],
  ['arabicBilingual2', 'Offer letter.docx', 'AED 11,000', 'AED 11,500'],
  ['arabicBilingual2', 'Employment contract.docx', 'must not work', 'may work'],
  ['arabicBilingual2', 'Employment contract.docx', '60 يوماً', '30 يوماً'],
  ['waterDelivery', 'Invoice.docx', '35 bottles', '38 bottles'],
  ['waterDelivery', 'Invoice.docx', 'AED 12.00', 'AED 13.00'],
  ['waterDelivery', 'Delivery notes March.docx', '35', '37'],
  ['waterDelivery', 'Invoice.docx', 'WD-5', 'WD-6'],
  ['lab2', 'Order.docx', '310.00', '330.00'],
  ['lab2', 'Order.docx', 'AED 6,160.00', 'AED 6,610.00'],
  ['lab2', 'Order.docx', 'CTG/09/27/114', 'CTG/09/27/141'],
  ['lab2', 'Quotation.docx', '6,010.00', '6,100.00'],
  ['lab2', 'Order.docx', '12', '15'],
  ['hrOffer', 'Offer letter.docx', '9,000', '9,500'],
  ['hrOffer', 'Offer letter.docx', '1 June 2027', '1 July 2027'],
  ['hrOffer', 'Employment contract.docx', 'AED 14,000', 'AED 14,500'],
  ['flat', 'Tenancy.docx', 'AED 4,200', 'AED 2,400'],
  ['flat', 'Tenancy.docx', 'AED 21,000', 'AED 12,000'],
  ['flat', 'mail from agent.txt', 'AED 21,000', 'AED 22,000'],
  ['desertTrip', 'Order trip.docx', 'eight students', 'nine students'],
  ['desertTrip', 'Safety note.docx', 'No. 212', 'No. 221'],
  ['desertTrip', 'Safety note.docx', 'Pavel Orlov', 'Pavel Orlow'],
  ['desertTrip', 'Safety note.docx', '18 to 20 October', '18 to 22 October'],
  ['schoolDesks', 'Contract.docx', '60 desks', '50 desks'],
  ['schoolDesks', 'Contract.docx', 'AED 31,800', 'AED 38,100'],
  ['schoolDesks', 'Minutes.docx', 'for AED 31,800', 'for AED 38,100'],
  ['schoolDesks', 'Contract.docx', '11,400', '14,400'],
  ['schoolDesks', 'Contract.docx', 'AED 33,390', 'AED 33,930'],
  ['arSalary', 'عرض وظيفي.docx', '9,800', '8,900'],
  ['arSalary', 'عرض وظيفي.docx', '1 أبريل 2027', '1 مايو 2027'],
  ['arSalary', 'عقد العمل.docx', '2,500', '3,500'],
  ['gala', 'Invoice.docx', '194', '199'],
  ['gala', 'Invoice.docx', '27/088', '27/080'],
  ['gala', 'final number.txt', '194', '184'],
  ['gala', 'Invoice.docx', '28,518.00', '28,581.00'],
  ['printers', 'Order.docx', '265.00', '285.00'],
  ['printers', 'Order.docx', 'Q-1187', 'Q-1178'],
  ['printers', 'Order.docx', 'PR-90', 'PR-96'],
  ['printers', 'Quotation.docx', '5,920.00', '5,290.00'],
  ['sponsor', 'Agreement.docx', 'AED 35,000', 'AED 30,000'],
  ['sponsor', 'Letter.docx', 'AED 25,000', 'AED 20,000'],
  ['sponsor', 'Letter.docx', '1 April 2027', '1 May 2027'],
  ['sponsor', 'Letter.docx', 'SP-12', 'SP-21'],
  ['interns', 'Agreement.docx', 'five students', 'six students'],
  ['interns', 'mail.txt', 'Tariq Hamdan', 'Tarek Hamdan'],
  ['interns', 'mail.txt', '45/27', '54/27'],
  ['exam', 'أمر.docx', 'أربعة مشاريع', 'خمسة مشاريع'],
  ['exam', 'إعلان.docx', 'حسن درويش - 3 يونيو', 'حسن درويش - 4 يونيو'],
  ['exam', 'إعلان.docx', 'رقم 73', 'رقم 37'],
  ['forklift', 'Invoice.docx', '396.00', '369.00'],
  ['forklift', 'Invoice.docx', '5,200.00', '5,400.00'],
  ['forklift', 'Rental contract.docx', 'AED 18', 'AED 15'],
  ['forklift', 'Invoice.docx', 'ER-0519', 'ER-0591'],
  ['lamps', 'Order.docx', '140 table lamps', '150 table lamps'],
  ['lamps', 'Order.docx', '220 lamps', '240 lamps'],
  ['lamps', 'Delivery note.docx',"80","70"],
  ['lamps', 'Order.docx', '-1,047.00', '-1,407.00'],
  ['lamps', 'Delivery note.docx', '6120', '6210'],
  ['nurse', 'Contract nurse.docx', 'AED 10,700', 'AED 10,200'],
  ['nurse', 'HR memo.docx', 'AED 10,700', 'AED 10,900'],
  ['nurse', 'HR memo.docx', 'starts on 1 February', 'starts on 15 February'],
  ['workshop', 'Order.docx', 'Twelve teachers', 'Thirteen teachers'],
  ['workshop', 'Order.docx', 'AED 2,400', 'AED 2,600'],
  ['workshop', 'programme.txt', '88-W', '83-W'],
  ['workshop', 'programme.txt', '5 to 7 April', '5 to 8 April'],
  ['printing', 'Contract.docx', 'AED 21,840', 'AED 21,480'],
  ['printing', 'Contract.docx', '3,000 guide', '3,500 guide'],
  ['printing', 'Invoice 1.docx', '8,320.00', '8,230.00'],
  ['printing', 'Contract.docx', '60% within', '50% within'],
  ['arOffice', 'عقد إيجار.docx', '72,000', '27,000'],
  ['arOffice', 'كتاب.docx', '18,000', '16,000'],
  ['arOffice', 'كتاب.docx', '6,000', '5,000'],
  ['arOffice', 'كتاب.docx', 'م-77', 'م-71'],
  ['arOffice', 'عقد إيجار.docx', '18,000', '19,000'],
  ['seaGrant', 'Agreement.docx', 'USD 30,000', 'USD 35,000'],
  ['seaGrant', 'Budget.docx', '14,500', '15,400'],
  ['seaGrant', 'Agreement.docx', 'USD 90,000', 'USD 95,000'],
  ['seaGrant', 'Letter.docx', 'GA-3107', 'GA-3170'],
  ['team', 'Decision.docx', 'six players', 'seven players'],
  ['team', 'Decision.docx', 'AED 4,410', 'AED 4,140'],
  ['team', 'Hotel.docx', '26 September', '25 September'],
  ['team', 'Hotel.docx', 'No. 14', 'No. 41'],
  ['dinner', 'Bill.docx', '112', '121'],
  ['dinner', 'Bill.docx', '75.00', '78.00'],
  ['dinner', 'Re lunch.txt', '112', '102'],
  ['dinner', 'Bill.docx', 'EV-61', 'EV-16'],
  ['floors', 'Invoice May.docx', '6.00', '8.00'],
  ['floors', 'Cleaning contract.docx', 'AED 7,500', 'AED 7,200'],
  ['floors', 'Invoice May.docx', 'CC-208', 'CC-280'],
  ['arCourse', 'قرار.docx', 'لخمسة موظفين', 'لستة موظفين'],
  ['arCourse', 'دعوة.docx', 'رقم 140', 'رقم 104'],
  ['arCourse', 'دعوة.docx', '5 أكتوبر', '6 أكتوبر'],
  ['chairs', 'Order.docx', '260 seats', '280 seats'],
  ['chairs', 'Confirmation.docx', '83,370.00', '83,730.00'],
  ['chairs', 'Confirmation.docx', '260 seats', '250 seats'],
  ['chairs', 'Order.docx', '23,600.00', '26,300.00'],
  ['chairs', 'Confirmation.docx', 'PO-7741', 'PO-7714'],
  ['syringes', 'Invoice.docx', '27.50', '25.70'],
  ['syringes', 'Delivery.docx',"60","50"],
  ['syringes', 'Invoice.docx', '90417', '90471'],
  ['syringes', 'Tender order.docx', '4,050.00', '4,500.00'],
  ['freight', 'Invoice RS-81.docx', '3 h x 120', '4 h x 120'],
  ['freight', 'Invoice RS-81.docx', '10,560', '10,650'],
  ['freight', 'Freight agreement.docx', 'AED 3,400', 'AED 3,200'],
  ['freight', 'Invoice RS-81.docx', '20 April', '10 April'],
  ['freight', 'Invoice RS-81.docx', 'TR-6', 'TR-9'],
  ['stage', 'Rental.docx', '-316', '-361'],
  ['stage', 'Rental.docx', '10 December 2027', '6 December 2027'],
  ['stage', 'email.txt', '10% discount', '15% discount'],
  ['arMaintenanceB', 'عقد صيانة.docx', '3,600', '3,800'],
  ['arMaintenanceB', 'فاتورة 2.docx', 'ص-208', 'ص-280'],
  ['arMaintenanceB', 'فاتورة 2.docx', '3,780.00', '3,870.00'],
  ['insuranceB', 'Order.docx', 'AED 25,000', 'AED 25,500'],
  ['insuranceB', 'Order.docx', '14 persons', '15 persons'],
  ['insuranceB', 'Offer.docx', '16,650', '16,560'],
  ['insuranceB', 'Order.docx', 'SHI/27/0419', 'SHI/27/0491'],
  ['compare', 'Comparison.docx', '17,450', '17,540'],
  ['compare', 'Order.docx', '18,322.50', '18,232.50'],
  ['compare', 'Order.docx', 'warranty 24', 'warranty 12'],
  ['compare', 'Order.docx', 'within 14 days', 'within 40 days'],
  ['compare', 'Order.docx', 'Q/2027/77', 'Q/2027/71'],
  ['research', 'Order research.docx', 'sum is AED 13,500', 'sum is AED 15,300'],
  ['research', 'Order research.docx', '4,500', '5,400'],
  ['research', 'Timesheet.docx', '45', '48'],
  ['arSupply', 'أمر شراء.docx', '480', '840'],
  ['arSupply', 'أمر شراء.docx', '77/ع/2027', '71/ع/2027'],
  ['arSupply', 'أمر شراء.docx', '7,434', '7,344'],
  ['cleanroom', 'Subcontract.docx', 'AED 31,800', 'AED 38,100'],
  ['cleanroom', 'Subcontract.docx', '75% (', '70% ('],
  ['cleanroom', 'Payment certificate 1.docx', '63,000.00', '66,000.00'],
  ['cleanroom', 'Payment certificate 1.docx', 'PB-SC-31', 'PB-SC-13'],
  ['courseB', 'Agreement.docx', 'AED 10,400', 'AED 10,040'],
  ['courseB', 'Invoice February.docx', '650.00', '660.00'],
  ['courseB', 'Agreement.docx', '16 lessons', '18 lessons'],
  ['courseB', 'Invoice February.docx', 'TA-770', 'TA-707'],
  ['solarB', 'Contract solar.docx', 'AED 73,500', 'AED 75,300'],
  ['solarB', 'Specification.docx',"84","48"],
  ['solarB', 'Specification.docx', 'SOL/44', 'SOL/41'],
  ['solarB', 'Contract solar.docx', '20 August 2027', '20 June 2027'],
  ['webinar', 'Order webinar.docx', 'AED 3,600', 'AED 3,900'],
  ['webinar', 'Payment list.docx', '512-A', '521-A'],
  ['webinar', 'Payment list.docx', '1,200', '1,500'],
  ['garage', 'Order.docx', 'AED 4,441.50', 'AED 4,414.50'],
  ['garage', 'Bill.docx', '2,580.00', '2,850.00'],
  ['garage', 'Quote.docx', '1,420', '1,240'],
  ['garage', 'Bill.docx', '77/2027', '71/2027'],
  ['garage', 'Order.docx', 'AED 4,230', 'AED 4,320'],
  ['arEvent', 'اتفاقية.docx', '22,800', '28,200'],
  ['arEvent', 'فاتورة أولى.docx', '15,200.00', '12,500.00'],
  ['arEvent', 'فاتورة أولى.docx', 'ف/2027/19', 'ف/2027/91'],
  ['uniforms', 'Order uniforms.docx', '3,060.00', '3,600.00'],
  ['uniforms', 'Delivery note.docx', '3300481', '3300418'],
  ['uniforms', 'Order uniforms.docx', '135', '153'],
  ['lease2', 'Lease shop.docx', 'AED 24,000', 'AED 42,000'],
  ['lease2', 'Receipt.docx', 'AED 24,000', 'AED 25,000'],
  ['lease2', 'Receipt.docx', 'AED 10,000', 'AED 1,000'],
  ['lease2', 'Lease shop.docx', '28 February 2030', '28 February 2029'],
  ['thesisPay', 'Order reviewers.docx', '2,700', '2,970'],
  ['thesisPay', 'Memo.docx', 'AED 5,850', 'AED 5,580'],
  ['thesisPay', 'Memo.docx', '13 master', '15 master'],
  ['thesisPay', 'Order reviewers.docx', 'AED 450', 'AED 540'],
  ['arList', 'قرار.docx', 'ستة موظفين', 'سبعة موظفين'],
  ['arList', 'قرار.docx', '9,300', '9,900'],
  ['arList', 'كشف.docx', 'رقم 29', 'رقم 92'],
  ['arList', 'كشف.docx', '1,800', '1,300'],
  ['softwareB', 'Licence.docx', 'USD 3,360', 'USD 3,630'],
  ['softwareB', 'Invoice.docx',"35","38"],
  ['softwareB', 'Invoice.docx', '4 May 2027', '14 May 2027'],
  ['softwareB', 'Invoice.docx', '2027/LIC/8', '2027/LIC/3'],
  ['lift', 'Order.docx', 'AED 16,125', 'AED 16,215'],
  ['lift', 'Order.docx', 'Finance Manager', 'Head of Department'],
  ['lift', 'Order.docx', 'No. 881', 'No. 818'],
  ['lift', 'Order.docx', 'AED 21,500', 'AED 25,100'],
  ['lift', 'Offer 1.docx', '25% with', '40% with'],
];

test('correct folders of an office are ready', async (t) => {
  for (const [name, files] of Object.entries(F)) await t.test(name, async () => {
    const r = await go(files(), 'sign');
    assert.deepEqual(r.open, []);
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
