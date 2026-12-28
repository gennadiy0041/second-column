// Small folders built in memory: contracts, invoices, orders and lists in many layouts. All names and numbers are invented.
// CLEAN folders have no mistake. Every one holds traps that look like a mistake: VAT inside and outside, stages, thousands, retention,
// a cancelled row, names in another order, numbers written in the European way, two deliveries, an advance that is deducted.
import { D, T } from './helpers.js';

export const FOLDERS = {
 clean_service: ['sign', [
  D('Service agreement.docx',{b:'SERVICE AGREEMENT'},'Agreement No. AG/2027/31','Date: 5 January 2027','This Agreement is made between Tamra Holdings LLC ("the Client") and Bright Lane Cleaning Services LLC ("the Service Provider").','1. Scope','1.1 The Service Provider cleans the offices of the Client, 5 days a week, with a team of 6 cleaners.','2. Fees','2.1 The monthly fee is AED 18,500.00 (eighteen thousand five hundred dirhams), excluding VAT.','2.2 The total fee for 12 months is AED 222,000.00, excluding 5% VAT.','2.3 The Client pays each invoice within 30 days of the invoice date.','3. Term','3.1 This Agreement starts on 1 February 2027 and ends on 31 January 2028.','3.2 Either party may end this Agreement with 60 days written notice.','4. Liability','4.1 The liability of the Service Provider is limited to AED 500,000.','For the Client: ______________   Date: ______________','For the Service Provider: ______________   Date: ______________'),
  D('Quote.docx','Bright Lane Cleaning Services LLC','P.O. Box 11223, Dubai. Tel: +971 4 555 0186',{b:'QUOTATION'},'Quote ref: BL-440','Date: 15 December 2026','To: Tamra Holdings LLC',[['Description','Months','Rate per month (AED)','Total (AED)'],['Office cleaning, 6 cleaners','12','18,500.00','222,000.00'],['Total excluding VAT','','','222,000.00'],['VAT 5%','','','11,100.00'],['Total including VAT','','','233,100.00']],'This offer is valid for 45 days.'),
 ]],
 clean_invoice_stage: ['pay', [
  D('Contract.docx',{b:'CONSTRUCTION CONTRACT No. 77-B'},'Dated 10 June 2026','Between Palm Court Developers LLC (Employer) and Solid Base Contracting LLC (Contractor)','1. The Contract Price is USD 1,250,000 (One Million Two Hundred Fifty Thousand US Dollars).','2. The Contractor shall be paid as follows:','(a) advance payment of 20% of the Contract Price: USD 250,000;','(b) 50% upon completion of the structure: USD 625,000;','(c) 25% upon handover: USD 312,500;','(d) 5% retention, released 12 months after handover: USD 62,500.','3. Completion date: 30 June 2027.','4. Delay damages are 0.1% of the Contract Price per day, up to 10% of the Contract Price.'),
  D('Invoice 2.docx','Solid Base Contracting LLC',{b:'INVOICE'},'Invoice No: SB-0092','Invoice date: 14 December 2026','Due date: 13 January 2027','Bill to: Palm Court Developers LLC','Contract ref: 77-B',[['Description','Amount (USD)'],['Second payment: 50% of the contract price, structure completed','625,000.00'],['Total due','625,000.00']],'Payment terms: 30 days from the invoice date.','Bank: IBAN AE00 0000 0000 0000 0000 001'),
 ]],
 clean_euro: ['pay', [
  D('PO 4500123.docx',{b:'PURCHASE ORDER'},'PO Number: 4500123','PO Date: 03.02.2027','Supplier: Nordwind Teknik GmbH','Buyer: Alder Pumps Oy',[['Item','Description','Qty','Unit price EUR','Amount EUR'],['10','Pump housing PH-20','15','1.240,50','18.607,50'],['20','Seal kit SK-7','40','32,90','1.316,00'],['','Total net','','','19.923,50']],'Delivery: 25.03.2027'),
  D('Delivery.docx',{b:'DELIVERY NOTE DN 88120'},'Date: 24.03.2027','Order: 4500123',[['Pos','Article','Quantity delivered'],['10','Pump housing PH-20','15'],['20','Seal kit SK-7','40']],'Received by: ____________'),
  D('Rechnung.docx','Nordwind Teknik GmbH',{b:'INVOICE 2027-311'},'Date: 26.03.2027','Your order: 4500123','To: Alder Pumps Oy',[['Item','Description','Qty','Price','Amount'],['1','Pump housing PH-20','15','1.240,50','18.607,50'],['2','Seal kit SK-7','40','32,90','1.316,00'],['','Subtotal','','','19.923,50'],['','VAT 0% (intra-community supply)','','','0,00'],['','Total EUR','','','19.923,50']],'Payable within 14 days.'),
 ]],
 two_invoices: ['pay', [
  D('Contract.docx',{b:'SUPPLY CONTRACT No. T-19'},'Date: 1 March 2027','Seller: Oryx Paper Trading LLC. Buyer: Noor Printing Est.','1. The total contract price is SAR 90,000 excluding VAT.','2. Delivery in two lots.'),
  D('Inv1.docx',{b:'TAX INVOICE No. 501'},'Date: 10 March 2027','Contract No. T-19','Customer: Noor Printing Est.',[['Description','Amount'],['Lot 1, paper A4','40,000.00'],['Subtotal','40,000.00'],['VAT 15%','6,000.00'],['Total','SAR 46,000.00']]),
  D('Inv2.docx',{b:'TAX INVOICE No. 502'},'Date: 20 March 2027','Contract No. T-19','Customer: Noor Printing Est.',[['Description','Amount'],['Lot 2, paper A3','50,000.00'],['Subtotal','50,000.00'],['VAT 15%','7,500.00'],['Total','SAR 57,500.00']]),
 ]],
 names_clean: ['sign', [
  D('Order.docx',{b:'ORDER No. 45'},'Kokshe University','12 January 2027','To send 5 (five) students to the summer school from 1 July 2027 to 21 July 2027.','Coordinator: Dr. Aigerim Bekova.','Phone: +7 7162 55 55 45','Rector: ____________ S. Omarov'),
  T('list.csv','No;Name;Student ID;Group\n1;Bekov Arman;20231;IS-21\n2;Asel Nurlanova;20232;IS-21\n3;John Smith;20233;IS-22\n4;Fatima Al Zahra;20234;IS-22\n5;Omar Haddad;20235;IS-23\n'),
  T('visa.csv','Name,Passport\nArman Bekov,N1234567\nAsel Nurlanova,N1234568\nJohn Smith,N1234569\nFatima Al-Zahra,N1234570\nOmar Haddad,N1234571\nTotal,5\n'),
 ]],
 headcount_cancelled: ['sign', [
  D('Order.docx',{b:'ORDER No. 46'},'14 January 2027','To send eight employees to the safety course in March 2027. Each group has up to 12 people.','List: Annex 1.'),
  T('annex.csv','No,Employee,Position,Status\n1,Karim Said,Engineer,\n2,Lena Fox,Engineer,\n3,Dana White,Clerk,cancelled\n4,Omar Aziz,Driver,\n5,Sami Nour,Driver,\n6,Ivan Petrov,Engineer,\n7,Mona Adel,Clerk,\n8,Tariq Hassan,Engineer,\n9,Paul Green,Clerk,\n'),
 ]],
 arabic_only: ['sign', [
  D('عقد.docx',{b:'عقد توريد رقم 12/2027'},'حرر هذا العقد بتاريخ 5 يناير 2027 بين كل من:','الطرف الأول (المشتري): شركة النخيل للتجارة ذ.م.م','الطرف الثاني (المورد): مؤسسة الأفق للأثاث','1. القيمة الإجمالية للعقد هي ٧٥٬٠٠٠ درهم (خمسة وسبعون ألف درهم فقط لا غير) غير شاملة ضريبة القيمة المضافة.','2. يدفع المشتري دفعة مقدمة نسبتها 20% من قيمة العقد أي ١٥٬٠٠٠ درهم.','3. يتم التسليم خلال 30 يوماً من تاريخ توقيع العقد.','4. مدة الضمان سنتان من تاريخ التسليم.'),
  D('فاتورة.docx','مؤسسة الأفق للأثاث',{b:'فاتورة رقم 881'},'التاريخ: 6 يناير 2027','إلى: شركة النخيل للتجارة ذ.م.م','رقم العقد: 12/2027',[['الوصف','المبلغ'],['دفعة مقدمة 20%','15,000.00'],['ضريبة القيمة المضافة 5%','750.00'],['الإجمالي','15,750.00 درهم']]),
 ]],
 thousands: ['sign', [
  D('Agreement.docx',{b:'CONSULTING AGREEMENT'},'No. CA-7 of 2 February 2027','Client: Rimal Energy LLC','Consultant: Zenith Advisory FZE','2. Fee. The total fee is AED 1.2 million, excluding VAT.','3. The work is done in three stages as in Annex 1.'),
  D('Annex 1.docx',{b:'Annex 1 to Agreement No. CA-7'},{b:'PRICE SCHEDULE (AED thousand)'},[['Stage','Amount, AED thousand'],['Study','300'],['Design','500'],['Supervision','400'],['Total','1,200']]),
 ]],
 faulty_mix: ['sign', [
  D('Contract.docx',{b:'SALES CONTRACT No. SC-88'},'Date: 04/03/2027','Seller: Marsa Tools LLC','Buyer: Hilal Workshops LLC','1. The Seller sells 25 drills to the Buyer.','2. The total price is AED 31,250 (thirty one thousand two hundred fifteen dirhams) without VAT.','3. Delivery date: 15/03/2027.','4. This contract is valid from 1 March 2027 to 28 February 2027.','5. Contact person: [insert name].'),
  D('Schedule.docx',{b:'PRICE LIST'},'Contract No. SC-89',[['Item','Qty','Unit price','Total'],['Drill MX-5','25','1,250.00','31,250.00'],['Total','','','31,250.00']]),
 ]],

 discount_ship: ['pay', [
  D('PO.docx','Kestrel Office Supplies Ltd','LOCAL PURCHASE ORDER','LPO No. 2027/118','Date: 9 Feb 2027','Supplier: Paper & Ink Trading Est.','Buyer: Kestrel Office Supplies Ltd',[['S.N','Particulars','Qty','Rate','Amount'],['1','Toner cartridge TN-450','12','210.00','2,520.00'],['2','A4 paper, 80 gsm, box of 5 reams','40','62.50','2,500.00'],['','Sub Total','','','5,020.00'],['','Discount 10%','','','(502.00)'],['','Delivery charges','','','100.00'],['','Net amount','','','4,618.00'],['','VAT 5%','','','230.90'],['','Grand Total AED','','','4,848.90']],'Amount in words: UAE Dirhams Four Thousand Eight Hundred Forty Eight and Fils Ninety Only.'),
  D('Tax invoice.docx','Paper & Ink Trading Est.','TRN: 100200300400500',{b:'TAX INVOICE'},'Invoice No.: PI-9921     Date: 16 Feb 2027','LPO No.: 2027/118','Bill to: Kestrel Office Supplies Ltd',[['No.','Description','Quantity','Unit Price (AED)','Total (AED)'],['1','Toner cartridge TN-450','12','210.00','2,520.00'],['2','A4 paper 80 gsm (box of 5 reams)','40','62.50','2,500.00'],['','Total','','','5,020.00'],['','Less discount','','','-502.00'],['','Delivery','','','100.00'],['','Taxable amount','','','4,618.00'],['','VAT @ 5%','','','230.90'],['','Total amount due','','','4,848.90']],'Payment due: 18 March 2027 (30 days).'),
  D('GRN.docx',{b:'GOODS RECEIVED NOTE'},'LPO 2027/118','16 Feb 2027',[['Item','Ordered','Received'],['Toner cartridge TN-450','12','12'],['A4 paper, box of 5 reams','40','40']],'Received by: Omar'),
 ]],
 two_files: ['languages', [
  D('Contract EN.docx',{b:'MAINTENANCE CONTRACT No. MC-5'},'Date: 1 March 2027','1. The Contractor maintains 14 lifts for the Client.','2. The contract price is AED 84,000 (eighty-four thousand dirhams) per year, excluding VAT.','3. The Contractor arrives within 4 hours after a call.','4. The contract starts on 1 April 2027 and ends on 31 March 2028.','5. Either party can end the contract with a notice of 30 days.'),
  D('Contract AR.docx',{b:'عقد صيانة رقم MC-5'},'التاريخ: 1 مارس 2027','1. يتولى المقاول صيانة 14 مصعداً لصالح العميل.','2. قيمة العقد 84,000 درهم (أربعة وثمانون ألف درهم) سنوياً غير شاملة ضريبة القيمة المضافة.','3. يصل المقاول خلال 4 ساعات من البلاغ.','4. يبدأ العقد في 1 أبريل 2027 وينتهي في 31 مارس 2028.','5. يجوز لأي من الطرفين إنهاء العقد بإشعار مدته 30 يوماً.'),
 ]],
 lease: ['sign', [
  D('Lease.docx',{b:'TENANCY CONTRACT'},'This tenancy contract is made on 20 January 2027 between:','Landlord: Mr. Hamad Saif Al Nuaimi','Tenant: Blue Heron Design Studio LLC','Property: Office 1204, Tower B, plot 55-0','Rent: AED 60,000 per year (Sixty Thousand Dirhams Only), payable in four cheques of AED 15,000 each.','Security deposit: AED 3,000 (refundable).','Period: from 01/02/2027 to 31/01/2028.','The Tenant gives notice 90 days before the end date if it does not want to renew.','Landlord signature: ............................','Tenant signature: ............................'),
  D('Broker letter.docx','Dear Mr. Hamad,','Subject: Office 1204','We confirm that the yearly rent of office 1204 is AED 60,000 and the deposit is AED 3,000. Our commission is 5% of the rent, AED 3,000 plus VAT.','Regards,'),
 ]],
 groups: ['sign', [
  D('Приказ order.docx',{b:'ORDER'},'No. 210-B, 3 March 2027','On the summer practice of students','1. Send 12 students of the third year to practice from 7 June 2027 to 3 July 2027.','2. Divide the students into 3 groups of 4 students.','3. Each group has one supervisor.','4. The list of students is in the annex.'),
  D('Annex.docx',{b:'Annex to Order No. 210-B'},{b:'LIST OF STUDENTS'},[['№','Full name','Group','Supervisor'],...['Aliya Serikova','Bolat Amanov','Chen Li','Daria Kim','Erlan Zhakupov','Farida Akhmetova','Gleb Orlov','Hana Suzuki','Ilyas Omarov','Janna Tulegen','Kamila Reva','Leo Brandt'].map((n,i)=>[String(i+1),n,String(Math.floor(i/4)+1),['Dr. A. Sadykov','M. Bauer','S. Iskakova'][Math.floor(i/4)]]),['','Total: 12 students','','']]),
 ]],
 kzt: ['sign', [
  D('Contract.docx',{b:'CONTRACT No. 14/27'},'Kokshetau, 15 February 2027','Customer: Steppe Agro LLP. Contractor: Technika Service LLP.','1.1 The total amount of the contract is 12 500 000 (twelve million five hundred thousand) tenge, including VAT 12%.','1.2 The Customer pays 30% in advance, which is 3 750 000 tenge, and 70% (8 750 000 tenge) within 10 working days after the acceptance act.','2.1 The works are finished by 30 June 2027.'),
  D('Estimate.docx',{b:'COST BREAKDOWN to Contract No. 14/27'},[['No','Works','Unit','Qty','Price, KZT','Amount, KZT'],['1','Repair of tractor engines','pcs','5','1 800 000','9 000 000'],['2','Spare parts','set','5','600 000','3 000 000'],['3','Diagnostics','hour','50','10 000','500 000'],['','Total including VAT 12%','','','','12 500 000']]),
 ]],
 incl_excl: ['sign', [
  D('Agreement.docx',{b:'SERVICES AGREEMENT No. 9'},'dated 2 May 2027','between Cedar Clinic LLC (the "Client") and Medline Repair Services LLC (the "Contractor")','Price','The total contract price is AED 210,000 inclusive of 5% VAT.','The Contractor starts on 10 May 2027. The Contractor completes the work by 10 August 2027.'),
  D('Price schedule.docx',{b:'PRICE SCHEDULE'},'Agreement No. 9',[['Service','Quantity','Unit price','Amount'],['Calibration of scanners','4','35,000','140,000'],['Calibration of monitors','30','2,000','60,000'],['Total excluding VAT','','','200,000']]),
 ]],
 milestones: ['sign', [
  D('Contract.docx',{b:'SOFTWARE DEVELOPMENT CONTRACT'},'No. 31-SD, 12 April 2027','Client: Harbour Logistics FZE','Contractor: Nine Lines Software LLC','1. Price. The contract price is AED 480,000 plus 5% VAT.','2. Payment schedule:',[['Milestone','Share','Amount (AED)','Date'],['Signature of the contract','20%','96,000','12 April 2027'],['Prototype accepted','30%','144,000','15 July 2027'],['Release','40%','192,000','30 November 2027'],['End of warranty','10%','48,000','30 November 2028'],['Total','100%','480,000','']],'3. Penalty for delay is 1% per week, not more than 10%.'),
  D('Policy.docx',{b:'PROCUREMENT POLICY'},'1. An advance payment is up to 25% of the contract value.','2. Contracts above AED 200,000 need three quotations.','3. Payment terms are not shorter than 30 days.'),
  D('Quote 1.docx','Nine Lines Software LLC',{b:'QUOTATION NL-12'},'Total price: AED 480,000 excluding VAT'), D('Quote 2.docx','Copper Code LLC',{b:'QUOTATION 77'},'Total price: AED 512,000 excluding VAT'), D('Quote 3.docx','Pixel Dune FZ-LLC',{b:'QUOTATION 2027-04'},'Total price: AED 495,000 excluding VAT'),
 ]],
 retention_inv: ['pay', [
  D('Subcontract.docx',{b:'SUBCONTRACT AGREEMENT SA-61'},'Date: 1 September 2026','Contractor: Iron Gate Builders LLC','Supplier: Vertex Glass LLC','The contract price is AED 900,000 excluding VAT. Retention is 10%. Payment is made monthly within 45 days from the invoice date.'),
  D('Progress invoice.docx','Vertex Glass LLC',{b:'TAX INVOICE No. VG-77'},'Date: 30 November 2026','Due date: 14 January 2027','Contract SA-61','Customer: Iron Gate Builders LLC',[['Description','Amount AED'],['Progress payment No. 2, November 2026','300,000.00'],['Less retention 10%','(30,000.00)'],['Net amount','270,000.00'],['VAT 5%','13,500.00'],['Total payable','283,500.00']]),
 ]],
 extend: ['sign', [
  D('Agreement.docx',{b:'LICENSE AGREEMENT No. LA-4'},'Date: 1 July 2026','Licensor: Data Orchard Ltd','Licensee: Coral Bank PJSC','Fee: USD 45,000 per year.','The agreement is valid from 1 July 2026 until 30 June 2027.'),
  D('Addendum.docx',{b:'ADDENDUM No. 1 to License Agreement No. LA-4'},'Date: 1 June 2027','The parties agree to extend the agreement until 30 June 2028.','The annual fee stays USD 45,000.','All other terms stay the same.'),
 ]],
 alternate: ['languages', [
  D('Order.docx',{b:'Administrative Order No. 55 / قرار إداري رقم 55'},'The university sends six students to the exchange programme from 1 September 2027 to 31 January 2028.','ترسل الجامعة ستة طلاب إلى برنامج التبادل من 1 سبتمبر 2027 إلى 31 يناير 2028.','The university pays each student a monthly allowance of AED 2,500 for five months.','تدفع الجامعة لكل طالب مكافأة شهرية قدرها 2,500 درهم لمدة خمسة أشهر.','The students return all documents within 10 days after the end of the programme.','يسلم الطلاب جميع المستندات خلال 10 أيام من انتهاء البرنامج.'),
 ]],

 supervisors:['sign',[
  D('Order 77.docx',{b:'ORDER No. 77'},'14 January 2027','On the trip to the robotics contest','1. Send 9 (nine) students and 1 supervisor to the contest from 10 to 14 March 2027.','2. The supervisor is Dr. Yerlan Abenov, phone 8 701 555 09 09.','3. The accounting office pays 45 000 tenge to each participant.'),
  T('list.csv','No,Full name,Role\n1,Aigerim Tulegenova,student\n2,Daniyar Ospanov,student\n3,Timur Saparov,student\n4,Kamila Yusupova,student\n5,Alisher Nurgaliyev,student\n6,Zarina Akhmet,student\n7,Ruslan Kim,student\n8,Madina Serik,student\n9,Arsen Bolat,student\n10,Yerlan Abenov,supervisor\n'),
  D('Invitation.docx','To the Rector','INVITATION','We invite the team to the contest from 10 March 2027 to 14 March 2027. We expect 10 participants (9 students and 1 supervisor).','Reference: 2027/45-A'),
 ]],
 translit:['sign',[
  D('Order.docx',{b:'ORDER No. 12-S'},'Date: 2 February 2027','Send three students to the winter school from 15 February 2027 to 20 February 2027.','List of students:',[['No','Name','ID'],['1','Mohammed Al Harbi','S-1001'],['2','Yousef Haddad','S-1002'],['3','Sara Al-Mansoori','S-1003']]),
  D('Insurance.docx',{b:'Insurance list'},[['No.','Insured person','Student ID','Policy'],['1','Sara Al Mansoori','S-1003','MED-77120'],['2','Mohammed Al Harbi','S-1001','MED-77121'],['3','Haddad Yousef','S-1002','MED-77122']]),
 ]],
 amend_chain:['sign',[
  D('Contract.docx',{b:'SUPPLY AGREEMENT No. SA-200'},'Date: 1 February 2027','Buyer: Lantern Hotels LLC','Supplier: Oasis Linen Trading LLC','2.1 The total price is AED 90,000 (ninety thousand dirhams), excluding VAT.','2.2 The Supplier delivers 600 sets of bed linen by 1 April 2027.'),
  D('Amendment 1.docx',{b:'AMENDMENT No. 1 to Supply Agreement No. SA-200'},'Date: 20 February 2027','Clause 2.1 is replaced: the total price is AED 105,000, excluding VAT.','Clause 2.2 is replaced: the quantity is 700 sets of bed linen instead of 600.'),
  D('Amendment 2.docx',{b:'AMENDMENT No. 2 to Supply Agreement No. SA-200'},'Date: 10 March 2027','Clause 2.2 is changed: the delivery date is 15 April 2027 instead of 1 April 2027.','All other terms stay the same.'),
  D('Purchase order.docx',{b:'PURCHASE ORDER 9001'},'Date: 12 March 2027','Contract: SA-200','Supplier: Oasis Linen Trading LLC',[['Item','Qty','Unit price','Amount'],['Bed linen set','700','150.00','105,000.00'],['Total (AED, excl. VAT)','','','105,000.00']],'Delivery date: 15 April 2027'),
 ]],
 two_deliveries:['pay',[
  D('PO.docx',{b:'PURCHASE ORDER PO-61'},'Date: 4 May 2027','Buyer: Delta Learning Centre LLC','Supplier: Brightway Computers LLC',[['Item','Description','Qty','Unit price (AED)','Total (AED)'],['1','Laptop B14','20','2,400','48,000'],['2','Docking station','20','350','7,000'],['','Total','','','55,000']],'Prices exclude VAT.'),
  D('DN-1.docx',{b:'DELIVERY NOTE No. 311'},'Date: 10 May 2027','PO-61',[['Description','Delivered'],['Laptop B14','12'],['Docking station','20']]),
  D('DN-2.docx',{b:'DELIVERY NOTE No. 318'},'Date: 17 May 2027','PO-61',[['Description','Delivered'],['Laptop B14','8']]),
  D('Invoice.docx','Brightway Computers LLC',{b:'TAX INVOICE No. BW-5520'},'Date: 18 May 2027','Purchase order: PO-61','Bill to: Delta Learning Centre LLC',[['Description','Qty','Unit price','Amount'],['Laptop B14','20','2,400.00','48,000.00'],['Docking station','20','350.00','7,000.00'],['Subtotal','','','55,000.00'],['VAT 5%','','','2,750.00'],['Total AED','','','57,750.00']]),
 ]],
 bilingual_table:['languages',[
  D('Agreement.docx',{b:'CONSULTANCY AGREEMENT / اتفاقية استشارات'},[['1. Scope','1. نطاق العمل'],['1.1 The Consultant prepares 3 reports for the Client.','1.1 يعد الاستشاري 3 تقارير للعميل.'],['1.2 The work takes 10 weeks from the date of signature.','1.2 يستغرق العمل 10 أسابيع من تاريخ التوقيع.'],['2. Fees','2. الأتعاب'],['2.1 The fee is AED 75,000 (seventy-five thousand UAE dirhams) excluding VAT.','2.1 الأتعاب هي 75,000 درهم (خمسة وسبعون ألف درهم إماراتي) غير شاملة ضريبة القيمة المضافة.'],['2.2 The Client pays 50% at the start and 50% after the last report.','2.2 يدفع العميل 50% عند البدء و50% بعد التقرير الأخير.'],['3. Termination','3. الإنهاء'],['3.1 Either party may end this agreement with thirty (30) days of notice.','3.1 يجوز لأي طرف إنهاء هذه الاتفاقية بإشعار مدته ثلاثون (30) يوماً.']],'For the Client: ____________        For the Consultant: ____________'),
 ]],
 phones:['sign',[
  D('Contract.docx',{b:'CONTRACT No. 2027/18'},'Date: 18 January 2027','Client: Amber Fitness LLC, P.O. Box 48000, tel. +971 4 555 0148','Contractor: Coolbreeze Technical Services LLC, TRN 100000000000048','1. The Contractor services 24 air conditioners four times a year.','2. The price is AED 48,000 per year (AED 12,000 per quarter), excluding VAT.','3. Payment is made within 30 days after the invoice.','4. The contract is valid from 1 February 2027 to 31 January 2028.'),
  D('Annex 1.docx',{b:'ANNEX 1 to Contract No. 2027/18'},{b:'LIST OF EQUIPMENT'},[['No.','Equipment','Model','Quantity'],['1','Split unit','CB-1800','16'],['2','Ducted unit','CB-4800','8'],['','Total','','24']]),
 ]],
 quote_other_currency:['sign',[
  D('Contract.docx',{b:'EQUIPMENT CONTRACT EC-9'},'Date: 3 June 2027','Buyer: Tidewater Labs FZE','Seller: Optika Instruments GmbH','The total price is EUR 64,000 (sixty-four thousand euros), without VAT.','The Buyer pays 40% in advance (EUR 25,600) and 60% (EUR 38,400) after delivery.','Delivery by 30 September 2027.'),
  D('Offer.docx','Optika Instruments GmbH',{b:'OFFER 2027-88'},'Date: 14 May 2027','Valid until 30 June 2027',[['Item','Qty','Unit price, EUR','Total, EUR'],['Microscope MX-3','4','14 500,00','58 000,00'],['Installation','1','6 000,00','6 000,00'],['Total','','','64 000,00']],'This is about AED 256,000 at the rate of today.'),
  D('Policy.docx',{b:'Purchasing policy'},'An advance payment must not exceed 50% of the price.','Purchases above EUR 100,000 are approved by the Board.','Payment to suppliers within 60 days.'),
 ]],
 ar_invoice_table:['pay',[
  D('أمر شراء.docx',{b:'أمر شراء رقم 5-2027'},'التاريخ: 3 مارس 2027','المورد: شركة الواحة للقرطاسية ذ.م.م','المشتري: معهد الأفق للتدريب',[['م','البيان','الكمية','سعر الوحدة','الإجمالي'],['1','ورق طباعة A4','200','14.50','2,900.00'],['2','أقلام حبر','150','3.00','450.00'],['','المجموع','','','3,350.00'],['','ضريبة القيمة المضافة 5%','','','167.50'],['','الإجمالي الكلي','','','3,517.50']],'فقط ثلاثة آلاف وخمسمئة وسبعة عشر درهماً وخمسون فلساً لا غير'),
  D('فاتورة.docx',{b:'فاتورة ضريبية رقم 9902'},'التاريخ: 10 مارس 2027','أمر الشراء: 5-2027','العميل: معهد الأفق للتدريب',[['م','الصنف','الكمية','السعر','المبلغ'],['1','ورق طباعة A4','200','14.50','2,900.00'],['2','أقلام حبر','150','3.00','450.00'],['','المجموع الفرعي','','','3,350.00'],['','ضريبة القيمة المضافة (5%)','','','167.50'],['','المبلغ المستحق','','','3,517.50']]),
  D('إذن تسليم.docx',{b:'إذن تسليم رقم 771'},'التاريخ: 9 مارس 2027','أمر الشراء رقم 5-2027',[['الصنف','الكمية المسلمة'],['ورق طباعة A4','200'],['أقلام حبر','150']],'المستلم: ______________'),
 ]],
 monthly:['sign',[
  D('Contract.docx',{b:'SECURITY SERVICES CONTRACT'},'Contract No. SEC-3 dated 5 April 2027','Client: Palm Court Residences LLC','Service Provider: Watchful Eye Services LLC','The Service Provider sends 6 guards to the site.','The monthly fee is AED 27,000 (6 guards x AED 4,500). The total for twelve months is AED 324,000 excluding VAT.','The first month is paid in advance.','Term: 12 months from 1 May 2027 to 30 April 2028.'),
  D('Offer.docx','Watchful Eye Services LLC',{b:'Commercial proposal WE-17'},'To: Palm Court Residences LLC',[['Service','Guards','Rate per guard per month','Month total','Year total'],['Security guard, 12 hours','6','4,500','27,000','324,000']],'All prices are in AED and without VAT. The offer is valid for 30 days.'),
 ]],
 empty_folder_kinds:['sign',[
  D('Meeting notes.docx',{b:'Notes'},'We met on 3 May 2027 and spoke about the new office. The team liked option 2. Budget is around AED 1 million.','Next meeting: 10 May 2027.'),
  T('readme.txt','Please look at the notes.\n'),
 ]],
 warranty_terms:['sign',[
  D('Contract.docx',{b:'SALE CONTRACT S-140'},'Dated: 7 July 2027','Seller: Falcon Forklifts LLC','Buyer: Granite Yard LLC','1. The Seller sells two forklifts FL-25 for AED 156,000 (one hundred fifty-six thousand dirhams) excluding VAT.','2. The warranty is 24 months.','3. The Buyer pays 100% within 15 days after delivery.','4. Delivery: within 6 weeks after signature, not later than 20 August 2027.'),
  D('Quotation.docx','Falcon Forklifts LLC',{b:'Quotation Q-558'},'Date: 28 June 2027',[['Description','Qty','Unit price','Amount'],['Forklift FL-25','2','78,000','156,000']],'Total: AED 156,000 excluding VAT','Warranty: 2 years','Delivery time: 6 weeks'),
 ]],
  advance_deducted: ['pay', [
    D("Contract.docx", { b: "Supply Contract No. KT-55" }, "Date: 3 February 2027", [["Buyer", "Kiteland Toys Trading LLC"], ["Supplier", "Pine & Paper Works LLP"], ["Contract price", "USD 86,400.00 (eighty-six thousand four hundred US dollars)"], ["Payment", "30% advance, 70% before shipment"], ["Shipment date", "30 April 2027"]], "The Supplier delivers 1,200 wooden puzzle sets PZ-12 at USD 48.00 per set and 600 display boxes DB-2 at USD 48.00 per box."),
    D("Final invoice.docx", "Pine & Paper Works LLP", { b: "COMMERCIAL INVOICE" }, "Invoice No: PPW-27-118", "Invoice date: 22 April 2027", "Contract: KT-55", "Consignee: Kiteland Toys Trading LLC", [["Item", "Description of goods", "Quantity, sets", "Unit price, USD", "Amount, USD"], ["1", "Wooden puzzle set PZ-12", "1 200", "48.00", "57 600.00"], ["2", "Display box DB-2", "600", "48.00", "28 800.00"], ["", "Total", "1 800", "", "86 400.00"], ["", "Less advance payment 30% (invoice PPW-27-061)", "", "", "-25 920.00"], ["", "Balance due", "", "", "60 480.00"]], "Say: US Dollars sixty thousand four hundred eighty only."),
    D("Packing list.docx", { b: "PACKING LIST" }, "to invoice PPW-27-118 of 22 April 2027", [["Description", "Quantity", "Boxes", "Net weight, kg", "Gross weight, kg"], ["Wooden puzzle set PZ-12", "1200", "50", "960", "1010"], ["Display box DB-2", "600", "25", "300", "325"], ["Total", "1800", "75", "1260", "1335"]]),
  ]],
  approvals: ['sign', [
    D("Purchase policy.docx", { b: "Purchase Policy" }, "Version 4, valid from 1 January 2027", { b: "1. Limits of approval" }, [["Value of the purchase", "Approved by"], ["Up to AED 50,000", "Head of Department"], ["AED 50,001 to AED 250,000", "Finance Director"], ["Above AED 250,000", "General Manager"]], { b: "2. Offers" }, "For purchases above AED 100,000 at least three quotations are compared.", { b: "3. Payment" }, "Advance payment is not higher than 30%.", "The usual payment term is 45 days after the invoice."),
    D("Contract.docx", { b: "CONTRACT FOR PRINTING SERVICES" }, "No. PR-206", "19 April 2027", "Customer: Zenith Events LLC", "Contractor: Quill & Press Printing LLC", "The Contractor prints 5,000 catalogues of 48 pages for the price of AED 62,500 (sixty-two thousand five hundred dirhams), VAT 5% is added.", "Advance: 30% (AED 18,750). Balance: 70% (AED 43,750) within 45 days after the invoice.", "The catalogues are delivered by 25 May 2027.", "Approved by: Finance Director, M. Rahimi, 18 April 2027"),
    D("Quotation.docx", "Quill & Press Printing LLC", { b: "QUOTATION" }, "Ref. QP/27/0412", "9 April 2027", "To: Zenith Events LLC", [["Description", "Pages", "Qty", "Unit price", "Total"], ["Catalogue A4, full colour", "48", "5,000", "12.50", "62,500.00"], ["VAT 5%", "", "", "", "3,125.00"], ["Total with VAT", "", "", "", "65,625.00"]], "Offer valid for 21 days. Delivery 4 weeks after approval of the proof."),
  ]],
  arabic_amend: ['sign', [
    D("العقد.docx", { b: "عقد توريد أجهزة" }, "رقم العقد: ت/45/2027", "التاريخ: 7 فبراير 2027", "أبرم هذا العقد بين كل من:", "1. مدرسة الفجر الجديد الخاصة، ويشار إليها فيما بعد بـ \"المشتري\"", "2. شركة المدار للأجهزة المكتبية ذ.م.م، ويشار إليها فيما بعد بـ \"المورد\"", "البند الأول: يلتزم المورد بتوريد 30 جهاز عرض و30 شاشة.", "البند الثاني: القيمة الإجمالية للعقد 120,000 درهم (مائة وعشرون ألف درهم إماراتي لا غير) غير شاملة ضريبة القيمة المضافة.", "البند الثالث: يسدد المشتري 25% دفعة مقدمة وقدرها 30,000 درهم، ويسدد الباقي وقدره 90,000 درهم بعد التسليم.", "البند الرابع: يتم التسليم في موعد أقصاه 15 أبريل 2027.", "البند الخامس: غرامة التأخير 1% عن كل أسبوع بحد أقصى 10%."),
    D("ملحق.docx", { b: "ملحق رقم 1 للعقد رقم ت/45/2027" }, "التاريخ: 20 مارس 2027", "اتفق الطرفان على زيادة قيمة العقد من 120,000 درهم إلى 132,000 درهم بسبب إضافة 3 أجهزة عرض.", "يعدل موعد التسليم إلى 30 أبريل 2027.", "تبقى بقية البنود دون تغيير."),
    D("PO.docx", { b: "PURCHASE ORDER No. FS-88" }, "Date: 21 March 2027", "Contract ref: ت/45/2027", [["Description", "Qty", "Unit price AED", "Amount AED"], ["Projector", "33", "3,000", "99,000"], ["Screen", "30", "1,100", "33,000"], ["Total excl. VAT", "", "", "132,000"]], "Delivery not later than 30 April 2027."),
  ]],
  event: ['sign', [
    D("Contract.docx", { b: "EVENT SERVICES CONTRACT" }, "Contract number EV-2027/12, 30 August 2027", "1. Parties", "1.1. Client: Sunrise School", "1.2. Organizer: Bluebird Events LLC", "2. Subject", "2.1. The Organizer holds a graduation event for 250 guests on 12 November 2027 from 18:00 to 23:00.", "3. Price", "3.1. The price for one guest is AED 180. The total price for 250 guests is AED 45,000 including VAT.", "3.2. The Client pays 40% (AED 18,000) by 15 September 2027 and 60% (AED 27,000) by 5 November 2027.", "3.3. If the number of guests is more than 250, each guest above this number costs AED 200.", "4. Cancellation", "4.1. If the Client cancels less than 14 days before the event, the Organizer keeps 40% of the price."),
    D("Menu and price.docx", { b: "PRICE LIST" }, "Annex to contract EV-2027/12", [["Service", "Guests", "Price per guest", "Total"], ["Dinner", "250", "130", "32,500"], ["Music and light", "250", "30", "7,500"], ["Hall decoration", "250", "20", "5,000"], ["TOTAL incl. VAT", "", "180", "45,000"]]),
  ]],
  options: ['sign', [
    D("Offer.docx", "Northwind Solar LLC", { b: "COMMERCIAL OFFER No. NS-300" }, "2 March 2027", { b: "Option A" }, [["Item", "Qty", "Price", "Total"], ["Panel 450 W", "40", "600", "24,000"], ["Inverter", "2", "5,500", "11,000"], ["Total Option A", "", "", "35,000"]], { b: "Option B" }, [["Item", "Qty", "Price", "Total"], ["Panel 550 W", "40", "720", "28,800"], ["Inverter", "2", "6,600", "13,200"], ["Total Option B", "", "", "42,000"]], "All prices are in AED without VAT."),
    D("Contract.docx", { b: "SUPPLY AND INSTALLATION CONTRACT" }, "No. 7-SOL", "9 March 2027", "between Greenfield Farm LLC (the Buyer) and Northwind Solar LLC (the Supplier)", "1. The Supplier delivers and installs the equipment of Option B of the offer No. NS-300: 40 panels of 550 W and 2 inverters.", "2. The total price is AED 42,000 (forty-two thousand dirhams) plus VAT 5%, in total AED 44,100.", "3. The Buyer pays 50% (AED 21,000) in advance and 50% (AED 21,000) after installation. VAT is paid with the last payment.", "4. Works are finished by 30 April 2027."),
  ]],
};
