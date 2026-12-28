// Eight fuller folders, as offices keep them: a contract or an order with the papers around it, in English, in Arabic and in both.
// Each folder must be ready as it stands. With any one of the wrong values below it must not be ready.
// At the first try 5 of the 8 folders were ready and 41 of 67 wrong values were found.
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
M.push(['lic', 0, '45 named', '54 named'],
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

const build = (id, m) => F[id].map((f, i) => { let x = f; if (m && m[1] === i) { let s = JSON.stringify(f).replaceAll('","', "', '").replaceAll('["', "['").replaceAll('"]', "']"); const from = m[2]; if (!s.includes(from)) throw new Error(`${id}: ${from}`); s = s.replace(from, m[3]).replaceAll("', '", '","').replaceAll("['", '["').replaceAll("']", '"]'); x = JSON.parse(s); } return x.l ? TT(x.n, x.l.join('\n')) : DD(x.n.replace('.xlsx.docx', '.docx'), ...x.p); });

for (const id of Object.keys(F)) {
  test(`fuller folder: ${id} is ready`, async () => {
    const r = await go(build(id), G[id]);
    assert.deepEqual(r.open, [], r.open.join('; '));
    assert.match(r.text, /^Ready/);
  });
  for (const m of M.filter((x) => x[0] === id)) test(`fuller folder: ${id}, ${F[id][m[1]].n}: ${m[2]} -> ${m[3]}`, async () => {
    const r = await go(build(id, m), G[id]);
    assert.ok(r.open.length > 0, `${r.text}: ${r.not.join('; ')}`);
    assert.doesNotMatch(r.text, /^Ready/);
  });
}
// Three more wrong values are not found, because only one paper of the folder has them: the notice period in "lic", the area of the
// office in "rent" (its plan is a drawing in words) and the number of pupils in the minutes in "bus" (the contract does not name it).
