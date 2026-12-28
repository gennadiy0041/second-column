// The third repair: what kind of paper is this? A line inside a letter is not a title, and a paper that goes with a deal
// is not the deal. All texts are invented for this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from '../src/core/index.js';
import { takeFacts } from '../src/core/facts.js';
import { titleOf } from '../src/core/checks.js';
import { go, contract, D, T } from './desk.js';

const read = async (f) => takeFacts(await readFile(await f));
// [text, type, name of the paper or null]
const is = (cause, list) => test(cause, async (t) => { for (const [name, file, type, label = null] of list) await t.test(name, async () => { const d = await read(file()); assert.equal(d.type, type, d.typeReason); if (label) assert.equal(d.label, label); }); });

is('a line inside a letter is not a title', [
  ['an award letter in Arabic', () => D('خطاب.docx', 'شركة مرسى للمقاولات ذ.م.م', 'التاريخ: 4 مارس 2027', 'إلى: مؤسسة النخبة للسباكة', 'الموضوع: قبول العرض لأعمال السباكة', 'يسرنا إبلاغكم بقبول عرضكم.', 'المطلوب منكم تقديم ضمان بنسبة 10% من قيمة العقد.', 'مع التحية،', 'مدير المشاريع'), 'letter'],
  ['a client asks for the contract, in Arabic', () => T('رسالة.txt', 'من: ليلى\nإلى: شركة النور\nالسلام عليكم،\nشكرا على العرض.\nنرجو إرسال العقد للتوقيع.\nليلى'), 'letter'],
  ['a client asks for the contract, in English', () => T('mail.txt', 'From: Lara\nTo: Nadd Tools LLC\nSubject: next steps\nHi Omar,\nthank you for the offer.\nPlease send the contract\nLara'), 'letter'],
  ['a letter without a subject', () => D('Reply.docx', 'Nadd Tools LLC', '3 May 2027', 'Dear Ms. Farah,', 'Purchase order as agreed', 'We will deliver on 8 May 2027.', 'Kind regards,', 'Omar'), 'letter'],
  ['an answer that names the quotation', () => T('mails.txt', 'From: Omar\nTo: Lara\nSubject: Quotation 77\nHello Lara,\nplease find it attached.\nOmar\nFrom: Lara\nTo: Omar\nSubject: Re: Quotation 77\nThank you, we take it.\nLara'), 'letter'],
  ['a message about "your offer"', () => T('mail.txt', 'From: Lara\nTo: Omar\nSubject: Your offer of 3 May\nHello Omar,\nplease order the pumps for us.\nLara'), 'letter'],
  ['a note, by its file name', () => T('Note from the store.txt', 'The second box came on Monday. Nothing is broken.'), 'letter'],
]);
is('a message can still bring an offer or an order', [
  ['an offer by e-mail', () => T('mail.txt', 'From: Omar\nTo: Lara\nSubject: Quotation for 4 pumps\nDear Lara,\nwe are pleased to offer 4 pumps for AED 9,200 without VAT.\nThe offer is valid until 1 June 2027.\nOmar'), 'quote'],
  ['a quotation written as a letter', () => D('Offer.docx', { b: 'QUOTATION No. 58' }, 'Dear Ms. Farah,', 'We offer 4 pumps for AED 9,200.', 'Best regards,', 'Omar'), 'quote'],
  ['an agreement without a title', () => D('Text.docx', 'This Agreement is made on 3 May 2027 between Nadd Tools LLC and Lamar Trading LLC.', 'The parties agree as follows.', '1. The price is AED 9,200.'), 'contract'],
]);
is('a line with an amount is not a title', [
  ['a certificate of insurance', () => D('Cover.docx', 'Certificate of insurance CI-7', 'Insured: Lamar Trading LLC', 'Sum insured: AED 55,000, which is 110% of the invoice value of AED 50,000.'), 'other', 'insurance certificate'],
  ['an approval that names an order', () => D('Approval.docx', { b: 'Approval' }, 'Order form OF-31, 20 seats, AED 9,450 with VAT.', 'Approved by the IT manager on 3 May 2027.'), 'purchase_request', 'approval'],
  ['an approval in Arabic', () => D('ورقة.docx', { b: 'موافقة على الشراء' }, 'العقد رقم م-5 بقيمة 9,450 درهم.', 'وافق المدير في 3 مايو 2027.'), 'purchase_request', 'approval'],
]);
is('papers that go with a deal', [
  ['a bill of lading is not a bill', () => D('BL.docx', { b: 'BILL OF LADING' }, [['B/L number', 'KL-7'], ['Shipper', 'Lamar Trading LLC'], ['Vessel', 'MV Tern']]), 'other', 'bill of lading'],
  ['a booking', () => D('Hotel.docx', 'Booking confirmation 5521', [['Check-in', '4 May 2027'], ['Check-out', '7 May 2027']]), 'other', 'booking'],
  ['a programme in Arabic', () => D('برنامج الندوة.docx', 'ندوة المياه السنوية', [['اليوم', 'الموضوع'], ['4 مايو', 'الافتتاح'], ['5 مايو', 'الختام']]), 'other', 'programme'],
  ['a programme in English', () => D('Day.docx', { b: 'Workshop programme' }, [['Time', 'Topic'], ['9:00', 'Opening'], ['12:00', 'Lunch']]), 'other', 'programme'],
  ['a notice', () => T('n.txt', 'Notice to all tenants\nThe lift is closed on 4 May 2027.'), 'other', 'notice'],
]);
is('orders and delivery papers with other words', [
  ['a travel order', () => D('TO.docx', { b: 'Travel order T-41' }, 'Date: 3 May 2027', [['Travellers', '3 employees'], ['Leaves', '10 May 2027'], ['Returns', '14 May 2027']]), 'order'],
  ['an assignment order in Arabic', () => D('أمر.docx', { b: 'أمر تكليف رقم 41' }, 'التاريخ: 3 مايو 2027', 'يكلف ثلاثة موظفين بالسفر إلى مسقط.'), 'order'],
  ['delivery slips, by the file name', () => T('Delivery slips May.csv', 'Slip,Date,Item,Kg\n1,03/05/2027,Rice,40\n2,05/05/2027,Rice,30\n3,17/05/2027,Salt,10'), 'delivery_note'],
  ['delivery notes in Arabic, many', () => D('ملف.docx', { b: 'سندات التسليم لشهر مايو' }, [['السند', 'الصنف', 'الكمية'], ['1', 'أرز', '40'], ['2', 'ملح', '10']]), 'delivery_note'],
]);

test('the name of a paper is the name that people know', async () => {
  const say = async (f) => titleOf(await read(f));
  assert.equal(await say(D('m.docx', { b: 'Minutes of the meeting of 3 May 2027' }, 'The team met.')), 'minutes');
  assert.equal(await say(D('م.docx', { b: 'محضر اجتماع اللجنة' }, 'اجتمعت اللجنة في 3 مايو 2027.')), 'minutes');
  assert.equal(await say(D('t.docx', { b: 'Timesheet May 2027' }, 'Contract No. QR-31')), 'timesheet');
  assert.equal(await say(D('c.docx', { b: 'Payment certificate no. 2' }, 'Contract No. QR-31')), 'payment certificate');
  assert.equal(await say(T('Book list.csv', 'Shelf;Colour\n1;red\n2;blue')), 'file "Book list.csv"');
});

test('a letter about the contract is no second contract', async () => {
  const r = await go([contract(), D('خطاب.docx', 'شركة لمار للتجارة ذ.م.م', 'التاريخ: 2 يناير 2027', 'إلى: مؤسسة ند للأدوات', 'الموضوع: قبول العرض', 'يسرنا إبلاغكم بقبول عرضكم.', 'سنرسل العقد للتوقيع غدا.', 'وتفضلوا بقبول الاحترام،')]);
  assert.equal(r.verdict, 'ready');
  assert.ok(!r.not.some((x) => /second contract/.test(x)), r.not.join('\n'));
});
