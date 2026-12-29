// Fuller folders, as offices keep them: a contract or an order with the papers around it, in English, in Arabic and in both.
// Each folder must be ready as it stands. With any one of the wrong values below it must not be ready.
// The first eight at the first try: 5 of the 8 folders were ready and 41 of 67 wrong values were found.
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D as DD, T as TT } from './desk.js';

const F = {}, M = [], G = {};
const D = (n, ...p) => ({ n, p }), T = (n, ...l) => ({ n, l });
G.guards = 'sign';
F.guards = [
  D('عقد خدمات الحراسة.docx', { b: 'عقد خدمات حراسة أمنية' }, 'عقد رقم: ح-2027/19', 'أبرم هذا العقد في دبي بتاريخ 24 مايو 2027 بين كل من:', 'مجمع واحة الأعمال التجاري (ويشار إليه بالعميل)، ومؤسسة الدرع للحراسات الأمنية (ويشار إليها بالشركة).', 'المادة 1: توفر الشركة ثمانية حراس ومشرفاً واحداً للعمل في مبنى العميل على مدار الساعة.', 'المادة 2: مدة العقد سنة واحدة تبدأ في 1 يونيو 2027 وتنتهي في 31 مايو 2028.', 'المادة 3: المقابل الشهري كما يلي:', [['البند', 'العدد', 'الأجر الشهري للفرد (درهم)', 'الإجمالي الشهري (درهم)'], ['حارس أمن', '8', '3,400', '27,200'], ['مشرف', '1', '4,800', '4,800'], ['المجموع دون الضريبة', '9', '', '32,000']], 'تضاف ضريبة القيمة المضافة بنسبة 5% إلى كل فاتورة، فيصبح المبلغ الشهري 33,600 درهم.', 'المادة 4: يدفع العميل خلال 15 يوماً من استلام الفاتورة الشهرية.', 'المادة 5: يخصم مبلغ 250 درهماً عن كل نوبة لم يحضر فيها الحارس ولم توفر الشركة بديلاً عنه.', 'المادة 6: يحق لأي من الطرفين إنهاء العقد بإشعار خطي مدته 60 يوماً.', 'عن العميل: ______________          عن الشركة: ______________'),
  D('عرض مؤسسة الدرع.docx', { b: 'مؤسسة الدرع للحراسات الأمنية' }, 'عرض سعر رقم 114/2027', 'التاريخ: 2 مايو 2027', 'السادة مجمع واحة الأعمال التجاري المحترمين', 'يسرنا تقديم عرضنا لحراسة المبنى:', [['الوظيفة', 'العدد', 'الأجر الشهري', 'الإجمالي'], ['حارس أمن', '8', '3,550', '28,400'], ['مشرف', '1', '4,800', '4,800'], ['المجموع', '', '', '33,200']], 'الأسعار بالدرهم الإماراتي ولا تشمل الضريبة. العرض ساري لمدة 30 يوماً.'),
  D('محضر الاجتماع.docx', { b: 'محضر اجتماع' }, 'التاريخ: 16 مايو 2027', 'الحضور: سامر الخطيب مدير المجمع، وليد حمدان مدير مؤسسة الدرع', '1. وافقت المؤسسة على تخفيض أجر الحارس إلى 3,400 درهم شهرياً بدلاً من 3,550 درهماً.', '2. اتفق الطرفان على أن يبدأ العمل في 1 يونيو 2027.', '3. مدة الإشعار 60 يوماً.', '4. الدفع خلال 15 يوماً من استلام الفاتورة.'),
  D('كشف الحراس.docx', { b: 'كشف بأسماء أفراد الحراسة' }, 'مرفق بالعقد رقم ح-2027/19', [['م', 'الاسم', 'الوظيفة', 'رقم الرخصة'], ['1', 'راجو بيتر', 'حارس', 'SG-40121'], ['2', 'عمر زكي', 'حارس', 'SG-40177'], ['3', 'سونيل داس', 'حارس', 'SG-40203'], ['4', 'حسن فرج', 'حارس', 'SG-40290'], ['5', 'جوزيف مينساه', 'حارس', 'SG-40311'], ['6', 'بلال نور', 'حارس', 'SG-40355'], ['7', 'كمال تاج', 'حارس', 'SG-40402'], ['8', 'رامي شاهين', 'حارس', 'SG-40418'], ['9', 'ناصر عوض', 'مشرف', 'SG-39008']]),
  D('صلاحيات التوقيع.docx', { b: 'صلاحيات التوقيع في مجمع واحة الأعمال' }, 'عقود الخدمات حتى 100,000 درهم في السنة: مدير المرافق.', 'عقود الخدمات فوق 100,000 درهم في السنة: مدير المجمع.', 'لا تقل مدة الإشعار في عقود الخدمات عن 30 يوماً.'),
];
M.push(['guards', 1, '33,200', '33,020'],
  ['guards', 0, '27,200', '27,900'],
  ['guards', 0, '60 يوماً', '90 يوماً'],
  ['guards', 0, '1 يونيو 2027', '15 يونيو 2027'],
  ['guards', 0, 'خلال 15 يوماً', 'خلال 45 يوماً'],
  ['guards', 0, '33,600', '36,300'],
  ['guards', 0, 'ثمانية حراس', 'عشرة حراس'],
  ['guards', 3, 'ح-2027/19', 'ح-2027/91'],
  ['guards', 0, '31 مايو 2028', '31 مايو 2029']);

G.transl = 'pay';
F.transl = [
  D('Framework agreement FA-08.docx', { b: 'FRAMEWORK AGREEMENT FOR TRANSLATION / اتفاقية إطارية للترجمة' }, 'No. FA-08/2027', [['1. The Agency translates documents of the Foundation from English to Arabic and back.', '1. تترجم الوكالة مستندات المؤسسة من الإنجليزية إلى العربية وبالعكس.'], ['2. The price is AED 0.32 for one word of the source text. Urgent work costs 25% more.', '2. السعر 0.32 درهم لكل كلمة من النص الأصلي. تزيد تكلفة العمل العاجل بنسبة 25%.'], ['3. The Agency sends one invoice at the end of each month. The Foundation pays within 20 days.', '3. ترسل الوكالة فاتورة واحدة في نهاية كل شهر. تدفع المؤسسة خلال 20 يوماً.'], ['4. The agreement is in force from 1 February 2027 to 31 January 2028.', '4. تسري الاتفاقية من 1 فبراير 2027 إلى 31 يناير 2028.']], 'Agency: Lingua Bridge FZE', 'Foundation: Al Noor Reading Foundation', 'Signed on 28 January 2027'),
  T('Order 2 March.txt', 'From: Salma Idris, Al Noor Reading Foundation', 'To: Lingua Bridge FZE', 'Date: 2 March 2027', 'Subject: two texts for translation, FA-08/2027', '', 'Hello Marta,', '', 'please translate:', '1) the annual report, 18,400 words, normal delivery by 22 March;', '2) the press release, 1,200 words, urgent, by 4 March.', '', 'Thank you,', 'Salma'),
  D('Work log March.xlsx.docx', { b: 'Lingua Bridge FZE: work log, March 2027' }, [['Date', 'Text', 'Words', 'Type', 'Sent on'], ['2 March 2027', 'Press release', '1,200', 'urgent', '4 March 2027'], ['2 March 2027', 'Annual report', '18,400', 'normal', '21 March 2027'], ['', 'Total', '19,600', '', '']]),
  D('Invoice LB-0327.docx', 'Lingua Bridge FZE', 'TRN 100488210900003', { b: 'TAX INVOICE LB-0327' }, 'Date: 31 March 2027', 'To: Al Noor Reading Foundation', 'Agreement: FA-08/2027', [['Text', 'Words', 'Price per word, AED', 'Amount, AED'], ['Annual report', '18,400', '0.32', '5,888.00'], ['Press release, urgent', '1,200', '0.40', '480.00'], ['Net', '', '', '6,368.00'], ['VAT 5%', '', '', '318.40'], ['Amount due', '', '', '6,686.40']], 'Please pay by 20 April 2027.', 'IBAN: AE21 0860 0000 0941 2277 301'),
];
M.push(['transl', 3, '18,400', '18,900'],
  ['transl', 3, '0.40', '0.45'],
  ['transl', 3, '6,686.40', '6,868.40'],
  ['transl', 3, '20 April 2027', '10 April 2027'],
  ['transl', 3, 'FA-08/2027', 'FA-80/2027'],
  ['transl', 3, '318.40', '381.40'],
  ['transl', 0, '20 يوماً', '30 يوماً'],
  ['transl', 2, '19,600', '19,900']);

G.chem = 'pay';
F.chem = [
  D('Purchase order 27-0418.docx', { b: 'Coastal University' }, { b: 'PURCHASE ORDER 27-0418' }, [['Order date', '18 April 2027'], ['Supplier', 'Meridian Lab Supplies LLC'], ['Department', 'Chemistry, Dr. Farid Naim'], ['Quotation', 'ML-7702']], [['No.', 'Item', 'Cat. no.', 'Quantity', 'Unit price (AED)', 'Total (AED)'], ['1', 'Ethanol 96%, 5 l', 'E-5096', '12', '185.00', '2,220.00'], ['2', 'Nitrile gloves, box of 100', 'G-0100', '40', '32.50', '1,300.00'], ['3', 'Glass beaker 250 ml', 'B-0250', '60', '14.00', '840.00'], ['', 'Subtotal', '', '', '', '4,360.00'], ['', 'VAT (5%)', '', '', '', '218.00'], ['', 'Order total', '', '', '', '4,578.00']], 'Delivery to the chemistry store, building C, by 6 May 2027.', 'Terms: payment 30 days after the invoice date.', 'Ordered by: Purchasing Office, tel. 04 555 0182'),
  D('Quotation ML-7702.docx', 'Meridian Lab Supplies LLC', { b: 'Quotation ML-7702' }, '12 April 2027', 'Coastal University, Department of Chemistry', [['Item', 'Price per piece', 'Pieces', 'Sum'], ['Ethanol 96%, 5 l', '185.00', '12', '2,220.00'], ['Nitrile gloves, box of 100', '32.50', '40', '1,300.00'], ['Glass beaker 250 ml', '14.00', '60', '840.00'], ['Sum without VAT', '', '', '4,360.00']], 'All prices in AED. We deliver 2 weeks after your order. Offer open until 12 May 2027.'),
  D('Delivery note 5510.docx', { b: 'DELIVERY NOTE No. 5510' }, 'Date: 4 May 2027', 'Your order: 27-0418', [['Item', 'Ordered', 'Delivered', 'Remark'], ['Ethanol 96%, 5 l', '12', '12', ''], ['Nitrile gloves, box of 100', '40', '40', ''], ['Glass beaker 250 ml', '60', '56', '4 broken, taken back by the driver']], 'Received by: Lina Harb, chemistry store'),
  D('Invoice MI-3391.docx', 'Meridian Lab Supplies LLC', { b: 'Tax invoice MI-3391' }, 'Invoice date: 5 May 2027', 'Order: 27-0418    Delivery note: 5510', [['Item', 'Qty', 'Price', 'Net'], ['Ethanol 96%, 5 l', '12', '185.00', '2,220.00'], ['Nitrile gloves, box of 100', '40', '32.50', '1,300.00'], ['Glass beaker 250 ml', '56', '14.00', '784.00'], ['Total net', '', '', '4,304.00'], ['VAT 5%', '', '', '215.20'], ['Total to pay', '', '', '4,519.20']], 'Payment due: 4 June 2027', 'Bank: Gulf Bank, account 0190 4471 2208'),
];
M.push(['chem', 3, '32.50', '35.20'],
  ['chem', 3, '4,519.20', '4,591.20'],
  ['chem', 3, '215.20', '251.20'],
  ['chem', 3, '4 June 2027', '20 May 2027'],
  ['chem', 3, '27-0418', '27-0481'],
  ['chem', 0, '4,578.00', '4,758.00'],
  ['chem', 2, '40', '30', 1]);

G.event = 'sign';
F.event = [
  D('Banquet contract.docx', { b: 'BANQUET CONTRACT / عقد حفل' }, 'Contract No. BC-2207      رقم العقد: BC-2207', 'Date: 3 October 2027      التاريخ: 3 أكتوبر 2027', [['English', 'العربية'], ['The Hotel: Pearl Creek Hotel. The Client: Emirates Eye Hospital.', 'الفندق: فندق بيرل كريك. العميل: مستشفى الإمارات للعيون.'], ['1. The Hotel hosts the annual dinner of the Client on 18 November 2027 from 19:00 to 23:30 in the Opal Hall.', '1. يستضيف الفندق حفل العشاء السنوي للعميل في 18 نوفمبر 2027 من الساعة 19:00 إلى 23:30 في قاعة أوبال.'], ['2. The dinner is for 140 guests at AED 215 per guest, in total AED 30,100, including VAT and service.', '2. العشاء لعدد 140 ضيفاً بسعر 215 درهماً للضيف، بإجمالي 30,100 درهم شاملاً الضريبة والخدمة.'], ['3. The Client pays 50% on signature and 50% three days before the event.', '3. يدفع العميل 50% عند التوقيع و50% قبل ثلاثة أيام من الحفل.'], ['4. If the Client cancels less than 14 days before the event, the first payment is not returned.', '4. إذا ألغى العميل الحجز قبل أقل من 14 يوماً من الحفل، فلا تعاد الدفعة الأولى.']], 'Hotel: ____________      Client: ____________'),
  D('Hotel offer.docx', 'Pearl Creek Hotel', { b: 'Offer for your annual dinner' }, 'Date: 21 September 2027', 'Emirates Eye Hospital, Ms. Dalia Mourad', 'Thank you for your request. For 18 November 2027 we offer the Opal Hall and the Silver menu:', [['Service', 'Price'], ['Silver menu, per guest', 'AED 215'], ['Opal Hall', 'no charge from 120 guests'], ['Sound and screen', 'included'], ['Parking for 40 cars', 'included']], 'All prices include 5% VAT and 10% service. Please confirm by 5 October 2027.'),
  T('Confirmation.txt', 'From: Dalia Mourad, Emirates Eye Hospital', 'To: events@pearlcreek.example', 'Date: 30 September 2027', 'Subject: annual dinner on 18 November', '', 'Dear Mr. Haddad,', '', 'we take the Silver menu for AED 215 per guest. Please prepare the contract for 140 guests.', 'The dinner starts at 19:00.', '', 'Best regards,', 'Dalia Mourad'),
  D('Programme.docx', { b: 'Annual dinner, 18 November 2027' }, 'Pearl Creek Hotel, Opal Hall', [['Time', 'What'], ['19:00', 'Guests arrive'], ['19:45', 'Welcome by the director'], ['20:00', 'Dinner'], ['21:30', 'Awards'], ['23:30', 'End']]),
  D('Budget note.docx', { b: 'Budget for events in 2027' }, 'Emirates Eye Hospital, approved on 10 January 2027', [['Event', 'Month', 'Budget, AED'], ['Doctors day', 'March', '12,000'], ['Family day', 'May', '18,000'], ['Annual dinner', 'November', '32,000'], ['Total', '', '62,000']]),
];
M.push(['event', 0, '30,100, including', '31,100, including'],
  ['event', 0, 'لعدد 140', 'لعدد 104'],
  ['event', 0, 'on 18 November 2027', 'on 19 November 2027'],
  ['event', 3, '18 November 2027', '25 November 2027'],
  ['event', 2, '140 guests', '120 guests'],
  ['event', 0, 'AED 215 per guest, in total AED 30,100', 'AED 235 per guest, in total AED 32,900'],
  ['event', 4, '62,000', '64,000'],
  ['event', 0, 'less than 14 days', 'less than 40 days']);

G.lic = 'sign';
F.lic = [
  D('Subscription agreement.docx', { b: 'SOFTWARE SUBSCRIPTION AGREEMENT' }, 'Agreement No. SUB-3316', 'Effective date: 1 August 2027', 'This agreement is between Tidewater Shipping LLC ("Customer") and Cloudnine Software FZ-LLC ("Provider").', '1. Subject. The Provider gives the Customer access to the programme DockPlan for 45 named users.', '2. Term. The subscription runs for 24 months, from 1 August 2027 to 31 July 2029.', '3. Fees. The fee is AED 95 per user per month. The Provider invoices AED 51,300 for each year in advance, plus VAT.', '4. Support. The Provider answers critical requests within 4 hours, all other requests within 1 working day.', '5. Data. The Provider keeps the data in the UAE and deletes it 60 days after the end of the subscription.', '6. Termination. Either party may terminate with 3 months written notice to the end of a contract year.', 'Signed for the Customer: ____________________', 'Signed for the Provider: ____________________'),
  D('Order form.docx', { b: 'ORDER FORM to agreement SUB-3316' }, [['Product', 'Users', 'Price per user and month', 'Months', 'Fee per year'], ['DockPlan Standard', '45', 'AED 95.00', '12', 'AED 51,300.00']], 'Start: 1 August 2027', 'Contact of the Customer: Yusuf Karam, IT manager, tel. +971 4 555 0170'),
  T('Mail from Cloudnine.txt', 'From: Ines Duarte <ines@cloudnine.example>', 'To: Yusuf Karam <yusuf@tidewater.example>', 'Sent: 12 July 2027', 'Subject: RE: DockPlan, new subscription', '', 'Hi Yusuf,', '', 'good news: my manager approved AED 95 per user per month if you sign for two years. The list price stays at AED 110.', 'I will send the agreement for 45 users with a start on 1 August.', '', 'Ines', '', '> On 9 July 2027 Yusuf Karam wrote:', '> AED 110 per user is too much for us. Can you do AED 95 for a longer term?'),
  D('Users.docx', { b: 'Users of DockPlan' }, [['Department', 'Users'], ['Operations', '22'], ['Customer service', '14'], ['Finance', '6'], ['Management', '3'], ['Total', '45']]),
  D('IT rules.docx', { b: 'RULES FOR BUYING SOFTWARE' }, '1. Data must stay in the UAE.', '2. A subscription may not be longer than 36 months.', '3. Fees above AED 40,000 a year need the approval of the Finance Director.', '4. The notice period may not be longer than 3 months.'),
  D('Approval.docx', { b: 'APPROVAL' }, 'Date: 20 July 2027', 'I approve the subscription of DockPlan for 45 users, AED 51,300 a year without VAT, for 24 months.', 'Reem Saab, Finance Director'),
];
M.push(['lic', 0, '3 months written', '6 months written'],
  ['lic', 0, '45 named', '54 named'],
  ['lic', 0, '51,300', '53,100'],
  ['lic', 0, '31 July 2029', '31 July 2030'],
  ['lic', 0, 'AED 95 per', 'AED 99 per'],
  ['lic', 3, "'14'", "'16'"],
  ['lic', 5, '24 months', '12 months'],
  ['lic', 1, '1 August 2027', '1 September 2027'],
  ['lic', 0, 'runs for 24 months', 'runs for 48 months']);

G.rent = 'sign';
F.rent = [
  D('عقد إيجار مكتب.docx', { b: 'عقد إيجار مكتب' }, 'التاريخ: 11 يوليو 2027', [['المؤجر', 'شركة البيت الذهبي للعقارات'], ['المستأجر', 'مكتب الميزان للمحاسبة'], ['العقار', 'المكتب رقم 507، برج الندى'], ['المساحة', '96 متراً مربعاً'], ['مدة الإيجار', 'سنة واحدة'], ['من', '1 أغسطس 2027'], ['إلى', '31 يوليو 2028'], ['الإيجار السنوي', '84,000 درهم'], ['مبلغ التأمين', '4,200 درهم'], ['طريقة الدفع', '4 شيكات']], 'الشروط:', '1. يدفع المستأجر الإيجار بأربعة شيكات متساوية قيمة كل منها 21,000 درهم.', '2. يدفع المستأجر فواتير الكهرباء والماء.', '3. يعاد مبلغ التأمين خلال 30 يوماً من تاريخ إخلاء المكتب.', '4. يشمل الإيجار موقفين للسيارات.', 'توقيع المؤجر: ____________        توقيع المستأجر: ____________'),
  D('جدول الشيكات.docx', { b: 'جدول الشيكات' }, 'مكتب 507، برج الندى', [['رقم الشيك', 'التاريخ', 'المبلغ'], ['000121', '1 أغسطس 2027', '21,000'], ['000122', '1 نوفمبر 2027', '21,000'], ['000123', '1 فبراير 2028', '21,000'], ['000124', '1 مايو 2028', '21,000'], ['المجموع', '', '84,000']]),
  T('رسالة الوسيط.txt', 'من: دار المفتاح للوساطة العقارية', 'إلى: مكتب الميزان للمحاسبة', 'التاريخ: 5 يوليو 2027', 'الموضوع: المكتب 507', '', 'السلام عليكم،', '', 'وافق المؤجر على إيجار سنوي قدره 84,000 درهم بدلاً من 90,000 درهم، على أن يكون الدفع بأربعة شيكات. مبلغ التأمين 5% من الإيجار أي 4,200 درهم. يبدأ العقد في 1 أغسطس 2027.', 'عمولتنا 4,200 درهم تدفع عند توقيع العقد.', '', 'مع التحية'),
  D('مخطط المكتب.docx', { b: 'بيانات المكتب 507' }, 'برج الندى، الطابق الخامس', [['الجزء', 'المساحة (م2)'], ['غرفة رقم 1', '32'], ['غرفة رقم 2', '28'], ['صالة الاستقبال', '24'], ['مطبخ ودورة مياه', '12'], ['المجموع', '96']]),
  D('قرار الشركاء.docx', { b: 'قرار الشركاء رقم 3' }, 'التاريخ: 8 يوليو 2027', 'قرر الشركاء في مكتب الميزان للمحاسبة استئجار المكتب 507 في برج الندى لمدة سنة واحدة بإيجار لا يزيد على 85,000 درهم في السنة.', 'يوقع العقد السيد طارق منصور.'),
];
M.push(['rent', 0, "'84,000 درهم'", "'88,000 درهم'"],
  ['rent', 0, '21,000', '22,000'],
  ['rent', 1, '1 فبراير 2028', '1 فبراير 2029'],
  ['rent', 0, '4,200', '8,400'],
  ['rent', 0, '31 يوليو 2028', '31 أغسطس 2028'],
  ['rent', 1, "'000123', '1 فبراير 2028', '21,000'", "'000123', '1 فبراير 2028', '12,000'"],
  ['rent', 4, 'لمدة سنة واحدة', 'لمدة سنتين'],
  ['rent', 0, "'4 شيكات'", "'6 شيكات'"]);

G.serv = 'pay';
F.serv = [
  D('Service contract LM-52.docx', { b: 'SERVICE CONTRACT LM-52' }, 'Dated 15 December 2026', 'Between: Horizon Diagnostic Centre LLC, the "Customer"', 'And: Labmatic Engineering LLC, the "Contractor"', '1. The Contractor services 6 analysers of the Customer. The list is in Annex A.', '2. The Contractor makes 4 planned visits a year, one in each quarter, and repairs the analysers when the Customer calls.', '3. The fee is AED 7,500 for a quarter. A call outside the planned visits costs AED 450, spare parts are billed separately with a 10% discount from the price list.', '4. If a repair starts later than 24 hours after the call, the Contractor gives a credit of AED 300 for each such call.', '5. The Customer pays within 30 days from the date of the invoice. VAT of 5% is added.', '6. The contract is valid from 1 January 2027 to 31 December 2027.'),
  D('Annex A.docx', { b: 'Annex A to service contract LM-52' }, 'List of analysers', [['No.', 'Analyser', 'Serial number'], ['1', 'BioScan 200', 'BS-20931'], ['2', 'BioScan 200', 'BS-20944'], ['3', 'HemaCount X', 'HC-1187'], ['4', 'HemaCount X', 'HC-1190'], ['5', 'IonTest 3', 'IT-3302'], ['6', 'IonTest 3', 'IT-3310']]),
  D('Service reports Q2.docx', { b: 'Service reports, April to June 2027' }, [['Date', 'Analyser', 'Work', 'Call at', 'Start of repair'], ['14 April 2027', 'all', 'planned visit', '', ''], ['3 May 2027', 'HC-1187', 'pump replaced', '2 May, 10:00', '3 May, 09:00'], ['17 June 2027', 'IT-3302', 'sensor replaced', '15 June, 08:30', '17 June, 11:00']], 'Two calls in the quarter. The second repair started later than 24 hours after the call.'),
  D('Price list parts.docx', { b: 'Labmatic: price list of spare parts 2027' }, [['Part', 'Price, AED'], ['Pump for HemaCount X', '1,200.00'], ['Sensor for IonTest 3', '860.00'], ['Lamp for BioScan 200', '540.00']]),
  D('Invoice 2027-206.docx', 'Labmatic Engineering LLC', { b: 'INVOICE 2027-206' }, 'Date: 30 June 2027', 'Contract: LM-52, second quarter 2027', [['Description', 'Qty', 'Unit price', 'Amount'], ['Service fee, Q2 2027', '1', '7,500.00', '7,500.00'], ['Calls', '2', '450.00', '900.00'], ['Pump for HemaCount X', '1', '1,080.00', '1,080.00'], ['Sensor for IonTest 3', '1', '774.00', '774.00'], ['Credit for one late repair', '1', '-300.00', '-300.00'], ['Total without VAT', '', '', '9,954.00'], ['VAT 5%', '', '', '497.70'], ['Total', '', '', '10,451.70']], 'Payment within 30 days, by 30 July 2027.'),
];
M.push(['serv', 4, "'Calls', '2', '450.00', '900.00'", "'Calls', '3', '450.00', '1,350.00'"],
  ['serv', 4, '10,451.70', '10,541.70'],
  ['serv', 4, "'1,080.00', '1,080.00'", "'1,200.00', '1,200.00'"],
  ['serv', 4, "'7,500.00', '7,500.00'", "'7,800.00', '7,800.00'"],
  ['serv', 4, 'LM-52', 'LM-25'],
  ['serv', 4, '30 July 2027', '15 July 2027'],
  ['serv', 0, '6 analysers', '7 analysers'],
  ['serv', 4, '497.70', '479.70']);

G.bus = 'sign';
F.bus = [
  D('Transport contract.docx', { b: 'CONTRACT FOR SCHOOL TRANSPORT' }, 'Contract ST-27/4, made on 9 August 2027', 'School: Green Valley Private School', 'Carrier: Swift Wheels Transport LLC', '1. The Carrier takes the pupils to school and back on every school day with 5 buses of 30 seats.', '2. The contract runs from 30 August 2027 to 2 July 2028.', '3. The School pays AED 11,400 per bus per month for 10 months, which is AED 570,000 for the school year. School transport is free of VAT.', '4. The Carrier sends the invoice on the last day of the month. The School pays within 21 days.', '5. Each bus has a driver and a supervisor. Both have a permit of the transport authority.', '6. For a bus that comes more than 20 minutes late, the School keeps AED 150.', '7. The Carrier insures every pupil for at least AED 200,000.', 'School ______________      Carrier ______________'),
  D('Offer Swift Wheels.docx', 'Swift Wheels Transport LLC', { b: 'OFFER 27/188' }, 'Date: 14 June 2027. Valid until 31 August 2027.', 'For Green Valley Private School: school transport 2027/2028', [['Service', 'Buses', 'Months', 'Price per bus and month', 'Total'], ['Bus with 30 seats, driver and supervisor', '4', '10', '11,400', '456,000']], 'Each additional bus costs the same.'),
  D('Board minutes.docx', { b: 'Minutes of the school board' }, '28 July 2027', 'Present: Hala Nasser (chair), Peter Lang, Omar Siddiq', '1. Transport. 138 pupils are registered for the bus. The board takes five buses and not four. The offer of Swift Wheels is accepted: AED 11,400 per bus per month for 10 months.', '2. Canteen. The board talks about the canteen in September.'),
  D('Pupils by route.docx', { b: 'Pupils for the school bus 2027/2028' }, [['Route', 'Bus', 'Pupils'], ['Marina', '1', '29'], ['Al Barsha', '2', '28'], ['Mirdif', '3', '30'], ['Silicon Oasis', '4', '26'], ['Jumeirah', '5', '25'], ['Total', '', '138']]),
  D('Insurance.docx', { b: 'CERTIFICATE OF INSURANCE' }, 'Insured: Swift Wheels Transport LLC', 'Passengers of school buses, AED 250,000 for each person', 'Period: 1 July 2027 to 31 July 2028'),
];
M.push(['bus', 0, '570,000', '580,000'],
  ['bus', 0, 'with 5 buses', 'with 4 buses'],
  ['bus', 0, 'AED 11,400', 'AED 11,900'],
  ['bus', 3, "'138'", "'148'"],
  ['bus', 4, '250,000', '150,000'],
  ['bus', 4, '31 July 2028', '31 December 2027'],
  ['bus', 0, 'for 10 months', 'for 11 months'],
  ['bus', 0, '30 August 2027', '30 August 2028']);

// Six more, in other fields. At the first try 4 of the 6 were ready and 34 of 53 wrong values were found.
G.fitout = 'sign';
F.fitout = [
  D('Subcontract joinery.docx', { b: 'SUBCONTRACT FOR JOINERY WORKS' }, 'Subcontract No. SC-118', 'This Subcontract is made on 6 June 2027 between Al Noor Interiors LLC (the "Main Contractor") and Cedar Joinery LLC (the "Subcontractor").', '1. Works. The Subcontractor makes and installs 24 doors and 6 reception desks for the Harbour Clinic project, as listed in Schedule 1.', '2. Price. The Subcontract Price is AED 138,600 (one hundred thirty-eight thousand six hundred dirhams), excluding VAT.', '3. Time. The works start on 14 June 2027 and are completed within 8 weeks, not later than 9 August 2027.', '4. Payment. 25% is paid in advance (AED 34,650), 65% against monthly certificates (AED 90,090) and 10% (AED 13,860) after the final certificate.', '5. Delay. For each day of delay the Main Contractor deducts AED 700, but not more than 10% of the Subcontract Price.', '6. Defects. The Subcontractor repairs defects for 12 months after completion.', 'Main Contractor: ______________     Subcontractor: ______________'),
  D('Schedule 1.docx', { b: 'Schedule 1 to Subcontract SC-118' }, [['Item', 'Description', 'Qty', 'Rate', 'Amount'], ['1.1', 'Single door, oak veneer', '20', '3,150', '63,000'], ['1.2', 'Double door, oak veneer', '4', '5,400', '21,600'], ['1.3', 'Reception desk', '6', '9,000', '54,000'], ['', 'Total carried to Subcontract', '', '', '138,600']]),
  D('Quotation Cedar.docx', 'CEDAR JOINERY LLC', { b: 'Quotation CJ/27/301' }, '12 May 2027', 'Project: Harbour Clinic', [['Description', 'Qty', 'Rate', 'Amount'], ['Single door, oak veneer', '20', '3,150', '63,000'], ['Double door, oak veneer', '4', '5,400', '21,600'], ['Reception desk', '6', '9,500', '57,000'], ['Total excl. VAT', '', '', '141,600']], 'Valid for 45 days. Delivery and installation: 8 weeks. Defects period: 12 months.'),
  T('Email Cedar 28 May.txt', 'From: r.haddad@cedarjoinery.example', 'To: procurement@alnoorinteriors.example', 'Date: 28 May 2027', 'Subject: Harbour Clinic - joinery', '', 'Dear Priya,', '', 'As discussed today we reduce the reception desks from AED 9,500 to AED 9,000 each. The new total is AED 138,600 without VAT. The other rates stay as quoted.', 'We can start on 14 June and need 8 weeks.', '', 'Best regards,', 'Rami Haddad'),
  D('Internal approval.docx', { b: 'Request for approval to sign' }, 'Date: 31 May 2027', 'Project: Harbour Clinic', 'Subcontractor: Cedar Joinery LLC', 'Amount: AED 138,600 without VAT. Budget for joinery: AED 145,000.', 'Advance: 25%. Retention: 10%. Delay damages: AED 700 per day.', 'Approved: Hugo Martens, Commercial Director'),
];
M.push(['fitout', 0, 'AED 138,600 (one', 'AED 136,800 (one'],
  ['fitout', 0, '24 doors', '26 doors'],
  ['fitout', 0, '9 August 2027', '19 August 2027'],
  ['fitout', 0, '34,650', '36,450'],
  ['fitout', 1, "'9,000', '54,000'", "'9,500', '57,000'"],
  ['fitout', 0, 'AED 700', 'AED 900'],
  ['fitout', 0, '25% is paid in advance (AED 34,650)', '35% is paid in advance (AED 48,510)'],
  ['fitout', 0, 'for 12 months after', 'for 6 months after'],
  ['fitout', 0, 'start on 14 June 2027', 'start on 24 June 2027'],
  ['fitout', 1, 'SC-118', 'SC-181']);

G.arsupply = 'sign';
F.arsupply = [
  D('عقد توريد أثاث.docx', { b: 'عقد توريد أثاث مدرسي' }, 'رقم العقد: م-2027/56', 'إنه في يوم الأحد الموافق 11 يوليو 2027 تم الاتفاق بين:', 'الطرف الأول: مدرسة النهضة الخاصة، ويمثلها السيد فهد الكعبي.', 'الطرف الثاني: مصنع الريادة للأثاث، ويمثله السيد أنس قباني.', 'البند الأول: يورد الطرف الثاني الأثاث المبين في الجدول التالي:', [['م', 'الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'], ['1', 'طاولة طالب', '120', '210', '25,200'], ['2', 'كرسي طالب', '120', '95', '11,400'], ['3', 'خزانة كتب', '8', '650', '5,200'], ['', 'المجموع قبل الضريبة', '', '', '41,800'], ['', 'ضريبة القيمة المضافة 5%', '', '', '2,090'], ['', 'الإجمالي', '', '', '43,890']], 'البند الثاني: يتم التسليم والتركيب في موعد أقصاه 20 أغسطس 2027.', 'البند الثالث: يدفع الطرف الأول 40% دفعة مقدمة والباقي 60% خلال 30 يوماً من التسليم.', 'البند الرابع: مدة الضمان ثلاث سنوات من تاريخ التسليم.', 'البند الخامس: غرامة التأخير 200 درهم عن كل يوم.', 'الطرف الأول: ____________        الطرف الثاني: ____________'),
  D('عرض السعر.docx', 'مصنع الريادة للأثاث', { b: 'عرض سعر رقم 2207' }, 'التاريخ: 22 يونيو 2027', 'السادة مدرسة النهضة الخاصة', [['الصنف', 'العدد', 'السعر', 'المجموع'], ['طاولة طالب', '120', '210', '25,200'], ['كرسي طالب', '120', '95', '11,400'], ['خزانة كتب', '8', '650', '5,200'], ['المجموع', '', '', '41,800']], 'الأسعار لا تشمل ضريبة القيمة المضافة.', 'مدة التوريد: ستة أسابيع. الضمان: 3 سنوات.', 'العرض ساري حتى 31 يوليو 2027.'),
  D('محضر لجنة المشتريات.docx', { b: 'محضر اجتماع لجنة المشتريات' }, 'التاريخ: 1 يوليو 2027', 'اطلعت اللجنة على ثلاثة عروض، وقررت قبول عرض مصنع الريادة للأثاث بمبلغ 41,800 درهم قبل الضريبة.', 'اشترطت اللجنة التسليم قبل بداية العام الدراسي، وفي موعد أقصاه 20 أغسطس 2027، وألا تزيد الدفعة المقدمة على 40%.', 'رئيس اللجنة: مريم الشامسي'),
  D('كشف الاحتياج.docx', { b: 'كشف احتياج الأثاث' }, [['الصف', 'طاولات', 'كراسي', 'خزائن'], ['الأول', '30', '30', '2'], ['الثاني', '30', '30', '2'], ['الثالث', '28', '28', '2'], ['الرابع', '32', '32', '2'],['المجموع', '120', '120', '8']]),
];
M.push(['arsupply', 0, "'8', '650', '5,200'", "'10', '650', '6,500'"],
  ['arsupply', 0, '43,890', '43,980'],
  ['arsupply', 0, '20 أغسطس 2027', '20 سبتمبر 2027'],
  ['arsupply', 0, 'ثلاث سنوات', 'سنة واحدة'],
  ['arsupply', 0, '40% دفعة مقدمة والباقي 60%', '50% دفعة مقدمة والباقي 50%'],
  ['arsupply', 2, '41,800', '48,100'],
  ['arsupply', 3, "'32', '32', '2'],['المجموع', '120'", "'22', '32', '2'],['المجموع', '120'"],
  ['arsupply', 0, "'120', '95', '11,400'", "'120', '59', '7,080'"]);

G.hotel = 'pay';
F.hotel = [
  D('Group booking agreement.docx', { b: 'GROUP BOOKING AGREEMENT' }, 'Agreement ref. GBA-2027-083', 'Hotel: Cape View Hotel, Ras Al Khaimah', 'Client: Orbit Learning FZ-LLC', 'Date of agreement: 2 February 2027', [['Arrival', '14 March 2027'], ['Departure', '17 March 2027'], ['Rooms', '18 single rooms'], ['Room rate', 'AED 420 per room per night, breakfast included'], ['Meeting room', 'AED 1,500 per day, 3 days'], ['Tourism fee', 'AED 15 per room per night']], 'Room rates include 10% service charge and are subject to 5% VAT.', 'A deposit of AED 8,000 is paid on signing. The balance is paid within 14 days after departure.', 'Rooms cancelled later than 1 March 2027 are charged for one night.'),
  D('Rooming list.docx', { b: 'Rooming list, Orbit Learning, 14 to 17 March 2027' }, [['No.', 'Guest', 'Room type'], ...['Adam Novak', 'Aisha Rahman', 'Bilal Aziz', 'Carla Mendes', 'David Cho', 'Elif Demir', 'Farah Khan', 'George Ellis', 'Huda Salim', 'Ivan Petrov', 'Jana Weiss', 'Karim Fathi', 'Laila Haddad', 'Marco Conti', 'Nadia Omar', 'Oliver Stone', 'Priya Nair', 'Rashid Ali'].map((n, i) => [String(i + 1), n, 'single'])]),
  D('Hotel invoice.docx', 'Cape View Hotel', { b: 'TAX INVOICE CV-7741' }, 'Invoice date: 17 March 2027', 'Client: Orbit Learning FZ-LLC. Reference: GBA-2027-083', [['Description', 'Quantity', 'Rate', 'Amount'], ['Single room with breakfast, 18 rooms x 3 nights', '54', '420.00', '22,680.00'], ['Meeting room, days', '3', '1,500.00', '4,500.00'], ['Subtotal', '', '', '27,180.00'], ['VAT 5%', '', '', '1,359.00'], ['Tourism fee, 54 room nights', '54', '15.00', '810.00'], ['Total', '', '', '29,349.00'], ['Less deposit paid on 3 February 2027', '', '', '-8,000.00'], ['Balance due', '', '', '21,349.00']], 'Please pay by 31 March 2027.'),
  T('Mail from the trainer.txt', 'From: jana.weiss@orbit.example', 'To: finance@orbit.example', 'Date: 18 March 2027', 'Subject: Cape View', '', 'Hi,', 'all 18 of us stayed from 14 to 17 March, three nights. The meeting room was fine on all three days.', 'Jana'),
];
M.push(['hotel', 2, "'54', '420.00', '22,680.00'", "'54', '450.00', '24,300.00'"],
  ['hotel', 2, '18 rooms x 3 nights', '18 rooms x 4 nights'],
  ['hotel', 2, "'3', '1,500.00', '4,500.00'", "'4', '1,500.00', '6,000.00'"],
  ['hotel', 2, '-8,000.00', '-6,000.00'],
  ['hotel', 2, '21,349.00', '23,149.00'],
  ['hotel', 2, "'54', '15.00', '810.00'", "'54', '20.00', '1,080.00'"],
  ['hotel', 2, '31 March 2027', '21 March 2027'],
  ['hotel', 0, "'17 March 2027'", "'18 March 2027'"],
  ['hotel', 2, 'GBA-2027-083', 'GBA-2027-038'],
  ['hotel', 2, '1,359.00', '1,539.00']);

G.employ = 'sign';
F.employ = [
  D('Employment contract.docx', { b: 'EMPLOYMENT CONTRACT / عقد عمل' }, [['English', 'العربية'], ['The Employer is Sandstone Engineering Consultants LLC. The Employee is Ms. Noura Jaber.', 'صاحب العمل هو شركة ساندستون للاستشارات الهندسية. الموظفة هي السيدة نورا جابر.'], ['The Employee works as a structural engineer from 1 September 2027.', 'تعمل الموظفة مهندسة إنشائية اعتباراً من 1 سبتمبر 2027.'], ['The contract is for two years.', 'مدة العقد سنتان.'], ['The monthly salary is AED 17,500: basic salary AED 10,500, housing AED 5,000, transport AED 2,000.', 'الراتب الشهري 17,500 درهم: الراتب الأساسي 10,500 درهم، بدل السكن 5,000 درهم، بدل النقل 2,000 درهم.'], ['The probation period is 6 months.', 'فترة التجربة 6 أشهر.'], ['The Employee has 30 calendar days of paid leave a year.', 'للموظفة إجازة سنوية مدفوعة مدتها 30 يوماً تقويمياً.'], ['Each party may end the contract with a notice of 60 days.', 'يحق لكل طرف إنهاء العقد بإشعار مدته 60 يوماً.']], 'Employer ____________     Employee ____________'),
  D('Offer letter.docx', 'Sandstone Engineering Consultants LLC', '12 July 2027', 'Dear Ms. Jaber,', 'We are pleased to offer you the position of structural engineer. Your monthly salary will be AED 17,500 (basic AED 10,500, housing AED 5,000, transport AED 2,000). You start on 1 September 2027. The contract is for two years, with a probation period of 6 months and 30 calendar days of leave a year. The notice period is 60 days.', 'Please answer by 20 July 2027.', 'Hans Becker, HR Manager'),
  T('Answer.txt', 'From: noura.jaber@mail.example', 'To: hr@sandstone.example', 'Date: 16 July 2027', 'Subject: Your offer', '', 'Dear Mr. Becker,', 'thank you, I accept your offer of 12 July. I confirm the start on 1 September 2027 and the salary of AED 17,500 a month.', 'Kind regards, Noura Jaber'),
  D('HR policy extract.docx', { b: 'HR policy, extract' }, '4.1 The probation period is not longer than 6 months.', '4.3 Annual leave is at least 30 calendar days.', '4.6 The notice period is between 30 and 90 days.', '5.2 A monthly salary above AED 25,000 needs the approval of the General Manager.'),
];
M.push(['employ', 0, 'salary is AED 17,500', 'salary is AED 15,700'],
  ['employ', 0, 'السكن 5,000', 'السكن 5,500'],
  ['employ', 0, 'from 1 September 2027', 'from 1 October 2027'],
  ['employ', 0, "'The probation period is 6 months.', 'فترة التجربة 6 أشهر.'", "'The probation period is 9 months.', 'فترة التجربة 9 أشهر.'"],
  ['employ', 0, "'The contract is for two years.', 'مدة العقد سنتان.'", "'The contract is for one year.', 'مدة العقد سنة واحدة.'"],
  ['employ', 0, 'notice of 60 days', 'notice of 90 days'],
  ['employ', 0, "has 30 calendar days of paid leave a year.', 'للموظفة إجازة سنوية مدفوعة مدتها 30 يوماً", "has 22 calendar days of paid leave a year.', 'للموظفة إجازة سنوية مدفوعة مدتها 22 يوماً"],
  ['employ', 0, 'Ms. Noura Jaber', 'Ms. Noura Jabr']);

G.freight = 'pay';
F.freight = [
  D('Transport order 0427.docx', 'Zenith Foods Trading LLC', { b: 'TRANSPORT ORDER 0427' }, 'Date: 5 April 2027', 'Carrier: Desert Line Logistics LLC', 'Your offer DL-0915 of 2 April 2027', 'Route: Jebel Ali to Riyadh', 'Cargo: 22 pallets of canned food, 14,300 kg gross', 'Loading: 11 April 2027, 08:00. Unloading: 14 April 2027.', 'Freight: AED 6,900. Customs papers: AED 450. Waiting at the border is free for 24 hours, then AED 350 for each day.', 'Payment: 30 days after the invoice and the signed CMR.'),
  D('CMR.docx', { b: 'CMR WAYBILL 558120' }, 'Sender: Zenith Foods Trading LLC. Carrier: Desert Line Logistics LLC', 'Place of loading: Jebel Ali, 11 April 2027. Place of delivery: Riyadh', [['Marks', 'Packages', 'Goods', 'Gross weight, kg'], ['ZF 1-22', '22 pallets', 'Canned food', '14,300']], 'Arrived at the border on 12 April 2027, left on 14 April 2027. Waiting: 2 days.', 'Received in good order on 15 April 2027. Signature: S. Otaibi'),
  D('Invoice DL-3308.docx', 'Desert Line Logistics LLC', { b: 'INVOICE DL-3308' }, 'Date: 20 April 2027', 'Your order: 0427. CMR: 558120', [['Service', 'Amount, AED'], ['Freight Jebel Ali to Riyadh', '6,900.00'], ['Customs papers', '450.00'], ['Waiting at the border, 1 day over the free time', '350.00'], ['Total', '7,700.00']], 'International transport, VAT 0%.', 'Due: 20 May 2027'),
];
M.push(['freight', 2, '6,900.00', '9,600.00'],
  ['freight', 2, "'450.00'", "'540.00'"],
  ['freight', 2, '7,700.00', '7,070.00'],
  ['freight', 1, "'22 pallets'", "'20 pallets'"],
  ['freight', 1, "'14,300'", "'13,400'"],
  ['freight', 2, "'350.00'", "'700.00'"],
  ['freight', 2, 'order: 0427', 'order: 0472'],
  ['freight', 2, '20 May 2027', '5 May 2027']);

G.archi = 'sign';
F.archi = [
  D('اتفاقية استشارات.docx', { b: 'CONSULTANCY AGREEMENT / اتفاقية استشارات' }, 'Ref: CA-27-19      المرجع: CA-27-19', { b: 'ENGLISH' }, '1. Client: Blue Lagoon Resorts LLC. Consultant: Studio Meem Architects.', '2. The Consultant prepares the concept, the detailed design and the tender documents for the beach restaurant.', '3. The fee is AED 210,000 excluding VAT. It is paid in three parts: AED 63,000 after the concept, AED 105,000 after the detailed design, AED 42,000 after the tender documents.', '4. The concept is ready by 15 October 2027, the detailed design by 20 December 2027 and the tender documents by 31 January 2028.', '5. The Client answers within 10 working days.', { b: 'العربية' }, '1. العميل: شركة منتجعات البحيرة الزرقاء. الاستشاري: استوديو ميم للعمارة.', '2. يعد الاستشاري المخطط الأولي والتصميم التفصيلي ووثائق المناقصة للمطعم الشاطئي.', '3. الأتعاب 210,000 درهم غير شاملة ضريبة القيمة المضافة، وتدفع على ثلاث دفعات: 63,000 درهم بعد المخطط الأولي، و105,000 درهم بعد التصميم التفصيلي، و42,000 درهم بعد وثائق المناقصة.', '4. يسلم المخطط الأولي في 15 أكتوبر 2027، والتصميم التفصيلي في 20 ديسمبر 2027، ووثائق المناقصة في 31 يناير 2028.', '5. يرد العميل خلال 10 أيام عمل.', 'Client / العميل ____________      Consultant / الاستشاري ____________'),
  D('Fee proposal.docx', 'Studio Meem Architects', { b: 'FEE PROPOSAL' }, '1 September 2027', 'Beach restaurant, Blue Lagoon Resorts', [['Stage', 'Share', 'Fee, AED', 'Ready by'], ['Concept', '30%', '63,000', '15 October 2027'], ['Detailed design', '50%', '105,000', '20 December 2027'], ['Tender documents', '20%', '42,000', '31 January 2028'], ['Total', '100%', '210,000', '']], 'VAT is added at 5%.'),
  T('Reply.txt', 'From: k.mansoor@bluelagoon.example', 'To: office@studiomeem.example', 'Date: 9 September 2027', 'Subject: RE: Fee proposal', '', 'Dear Mona,', 'we accept your proposal: AED 210,000 plus VAT, three stages with the dates of your table. Please send the agreement in both languages.', 'We need 10 working days for each answer.', 'Regards, Khalid Mansoor'),
  D('Power of attorney.docx', { b: 'AUTHORITY TO SIGN' }, 'Blue Lagoon Resorts LLC gives Mr. Khalid Mansoor the right to sign contracts up to AED 250,000.', 'Valid from 1 January 2027 to 31 December 2027.'),
];
M.push(['archi', 0, 'AED 210,000 excluding', 'AED 201,000 excluding'],
  ['archi', 0, 'و105,000 درهم', 'و150,000 درهم'],
  ['archi', 0, 'by 20 December 2027', 'by 20 November 2027'],
  ['archi', 0, 'by 31 January 2028.', 'by 31 January 2029.'],
  ['archi', 0, 'within 10 working days', 'within 15 working days'],
  ['archi', 1, "'105,000'", "'115,000'"],
  ['archi', 1, "'15 October 2027'", "'25 October 2027'"],
  ['archi', 3, 'AED 250,000', 'AED 150,000'],
  ['archi', 0, 'AED 42,000 after', 'AED 24,000 after']);

const build = (id, m) => F[id].map((f, i) => { let x = f; if (m && m[1] === i) { let s = JSON.stringify(f).replaceAll('","', "', '").replaceAll('["', "['").replaceAll('"]', "']"); const from = m[2]; if (!s.includes(from)) throw new Error(`${id}: ${from}`); s = s.replace(from, m[3]).replaceAll("', '", '","').replaceAll("['", '["').replaceAll("']", '"]'); x = JSON.parse(s); } return x.l ? TT(x.n, x.l.join('\n')) : DD(x.n.replace('.xlsx.docx', '.docx'), ...x.p); });

for (const id of Object.keys(F)) {
  test(`fuller folder: ${id} is ready`, async () => {
    const r = await go(build(id), G[id]);
    assert.deepEqual(r.open, [], r.open.join('; '));
    assert.equal(r.verdict, 'ready');
    assert.match(r.text, r.s.sheet.partly ? /^No open points, but not everything was compared\. .*\d \w+ .*to compare yourself|to read yourself/ : /^Ready/);
  });
  for (const m of M.filter((x) => x[0] === id)) test(`fuller folder: ${id}, ${F[id][m[1]].n}: ${m[2]} -> ${m[3]}`, async () => {
    const r = await go(build(id, m), G[id]);
    assert.ok(r.open.length > 0, `${r.text}: ${r.not.join('; ')}`);
    assert.doesNotMatch(r.text, /^(?:Ready|No open points)/);
  });
}
// Three more wrong values are not found: the area of the office in "rent" (its plan is a drawing in words), the number of pupils in
// the minutes in "bus" (the contract does not name it) and the number of the waybill in the invoice in "freight".
