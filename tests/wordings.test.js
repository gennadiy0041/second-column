// Usual ways to write one fact. The contract says it in one way, a letter, the minutes, an offer or a bill says it in another way.
// Every folder is tried twice: with the same value (nothing may be asked) and with another value (it must be asked).
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D, T } from './desk.js';

// name: [sentences of the contract, sentences of the letter, [right, wrong]]
const SAID_EN = {
 start: [['The Contractor gives the course from 5 April 2027 to 30 September 2027.', 'The course runs from 5 April 2027 until 30 September 2027.', 'This agreement starts on 5 April 2027 and ends on 30 September 2027.', 'Period: 5 April 2027 to 30 September 2027', 'Start of the work: 5 April 2027. End of the work: 30 September 2027.', 'The Contractor begins on 5 April 2027 and works until 30 September 2027.', 'The agreement is in force for the period 5 April 2027 - 30 September 2027.'],
   ['The course starts on 5 April 2027.', 'We start on 5 April 2027.', 'Start date: 5 April 2027', 'We agreed that the work begins on 5 April 2027.', 'Our team will be on site from 5 April 2027.', 'As agreed, the first day is 5 April 2027.', 'The period is 5 April 2027 to 30 September 2027.', 'The contract must start on 5 April 2027.'], ['5 April', '12 April']],
 end: [['The Contractor gives the course from 5 April 2027 to 30 September 2027.', 'This agreement starts on 5 April 2027 and ends on 30 September 2027.', 'Period: 5 April 2027 to 30 September 2027'],
   ['The course ends on 30 September 2027.', 'End date: 30 September 2027', 'We agreed that the contract runs until 30 September 2027.', 'The last day of the contract is 30 September 2027.', 'The course must be finished by 30 September 2027.', 'The period is 5 April 2027 to 30 September 2027.'], ['30 September', '31 August']],
 delivery: [['The Contractor delivers the chairs not later than 14 May 2027.', 'Delivery: 14 May 2027', 'The chairs are delivered on 14 May 2027.', 'The delivery date is 14 May 2027.', 'The Contractor brings the chairs to the hall by 14 May 2027.', 'The chairs must arrive before 15 May 2027, on 14 May 2027 at the latest.'],
   ['We deliver the chairs on 14 May 2027.', 'The chairs will arrive on 14 May 2027.', 'Delivery date: 14 May 2027', 'We need the chairs by 14 May 2027.', 'The chairs must be in the hall on 14 May 2027.', 'We agreed on delivery by 14 May 2027.', 'You will receive the chairs on 14 May 2027.'], ['14 May', '24 May']],
 warranty: [['The warranty is 24 months.', 'The Contractor gives a warranty of 24 months.', 'Warranty: 24 months from the delivery', 'The chairs have a guarantee of 24 months.', 'Defects are repaired free of charge for 24 months.'],
   ['The warranty is 24 months.', 'We give 24 months of warranty.', 'Warranty: 24 months', 'You asked for a warranty of 24 months. We agree.', 'The chairs are under warranty for 24 months.', 'We repair defects free of charge for 24 months.'], ['24 months', '12 months']],
 pay: [['The Client pays within 30 days after the invoice.', 'Payment: 30 days after the invoice', 'The invoice is paid in 30 days.', 'The Client pays the price not later than 30 days after the delivery.', 'Payment term: 30 days'],
   ['Payment: 30 days after the invoice', 'You pay within 30 days.', 'We agreed on 30 days for the payment.', 'The payment term is 30 days.', 'We accept payment 30 days after the invoice.', 'Payment is due 30 days after the invoice.'], ['30 days', '10 days']],
 advance: [['The Client pays 20% in advance.', 'An advance of 20% is paid at the signature.', 'Advance payment: 20%', 'The Client pays 20% before the work starts and 80% after it.', '20% of the price is paid with the order, the rest after the delivery.'],
   ['The advance is 20%.', 'We need 20% in advance.', 'Advance: 20%', 'You pay 20% at the signature.', 'We agreed on an advance payment of 20%.', 'Please pay 20% before we start.'], ['20%', '40%']],
 price: [['The price is AED 8,400 without VAT.', 'The Client pays AED 8,400, VAT is not included.', 'Price: AED 8,400 without VAT', 'The Contractor does the work for AED 8,400, without VAT.', 'The total price of the work is AED 8,400 (without VAT).'],
   ['The price is AED 8,400 without VAT.', 'Our price is AED 8,400 without VAT.', 'We agreed on AED 8,400 without VAT.', 'Price: AED 8,400 without VAT', 'I approve the contract for AED 8,400 without VAT.', 'We do the work for AED 8,400 without VAT.', 'The last price is AED 8,400 without VAT.'], ['8,400', '8,900']],
 count: [['The Contractor delivers 60 chairs.', 'The Contractor sells and the Client buys 60 folding chairs.', 'Goods: 60 chairs', 'The Contractor brings 60 (sixty) chairs to the hall.'],
   ['We deliver 60 chairs.', 'You will get 60 chairs.', 'We need 60 chairs.', 'We have 60 chairs ready for you.', 'Quantity: 60 chairs', 'The order is for 60 chairs.'], ['60', '50']],
 penalty: [['For each day of delay the Contractor pays 1% of the price.', 'The penalty for a delay is 1% per day.', 'Penalty: 1% for each day of delay', 'If the Contractor is late, it pays 1% of the price for each day.'],
   ['The penalty is 1% per day.', 'We accept a penalty of 1% for each day of delay.', 'Penalty for a delay: 1% a day', 'We agreed that you pay 1% for each day of delay.'], ['1%', '2%']],
 notice: [['Each party can end the agreement with 60 days notice.', 'The agreement can be ended with a notice of 60 days.', 'Notice: 60 days', 'The Client can end the agreement 60 days after a written notice.'],
   ['The notice is 60 days.', 'We agreed on 60 days notice.', 'Notice period: 60 days', 'Either side can stop with 60 days notice.'], ['60 days', '30 days']],
};

const SAID_AR = {
 start: [['ينفذ المقاول الدورة من 5 أبريل 2027 إلى 30 سبتمبر 2027.', 'تبدأ الدورة في 5 أبريل 2027 وتنتهي في 30 سبتمبر 2027.', 'مدة العقد من 5 أبريل 2027 إلى 30 سبتمبر 2027.', 'المدة: من 5 أبريل 2027 حتى 30 سبتمبر 2027', 'يسري هذا العقد اعتبارا من 5 أبريل 2027 وينتهي في 30 سبتمبر 2027.', 'يباشر المقاول العمل يوم 5 أبريل 2027 وينتهي منه في 30 سبتمبر 2027.', 'تاريخ البداية: 5 أبريل 2027. تاريخ النهاية: 30 سبتمبر 2027.'],
   ['تبدأ الدورة يوم 5 أبريل 2027.', 'نبدأ العمل في 5 أبريل 2027.', 'تاريخ البدء: 5 أبريل 2027', 'اتفقنا على أن يبدأ العمل في 5 أبريل 2027.', 'سيكون فريقنا في الموقع من 5 أبريل 2027.', 'المدة من 5 أبريل 2027 إلى 30 سبتمبر 2027.', 'يجب أن يبدأ العقد في 5 أبريل 2027.'], ['5 أبريل', '12 أبريل']],
 end: [['ينفذ المقاول الدورة من 5 أبريل 2027 إلى 30 سبتمبر 2027.', 'تبدأ الدورة في 5 أبريل 2027 وتنتهي في 30 سبتمبر 2027.', 'المدة: من 5 أبريل 2027 حتى 30 سبتمبر 2027'],
   ['تنتهي الدورة في 30 سبتمبر 2027.', 'تاريخ الانتهاء: 30 سبتمبر 2027', 'اتفقنا على أن يستمر العقد حتى 30 سبتمبر 2027.', 'آخر يوم في العقد هو 30 سبتمبر 2027.', 'يجب أن تنتهي الدورة قبل 30 سبتمبر 2027.', 'المدة من 5 أبريل 2027 إلى 30 سبتمبر 2027.'], ['30 سبتمبر', '31 أغسطس']],
 delivery: [['يسلم المقاول الكراسي في موعد أقصاه 14 مايو 2027.', 'موعد التسليم: 14 مايو 2027', 'تسلم الكراسي في 14 مايو 2027.', 'تاريخ التوريد هو 14 مايو 2027.', 'يورد المقاول الكراسي قبل 14 مايو 2027.'],
   ['نسلم الكراسي في 14 مايو 2027.', 'تصل الكراسي يوم 14 مايو 2027.', 'موعد التسليم: 14 مايو 2027', 'نحتاج الكراسي في 14 مايو 2027.', 'يجب أن تكون الكراسي في القاعة يوم 14 مايو 2027.', 'اتفقنا على التسليم في 14 مايو 2027.', 'ستستلمون الكراسي في 14 مايو 2027.'], ['14 مايو', '24 مايو']],
 warranty: [['مدة الضمان 24 شهرا.', 'يقدم المقاول ضمانا لمدة 24 شهرا.', 'الضمان: 24 شهرا من تاريخ التسليم', 'يصلح المقاول العيوب مجانا لمدة 24 شهرا.'],
   ['مدة الضمان 24 شهرا.', 'نقدم ضمانا لمدة 24 شهرا.', 'الضمان: 24 شهرا', 'طلبتم ضمانا لمدة 24 شهرا ونحن موافقون.', 'نصلح العيوب مجانا لمدة 24 شهرا.'], ['24 شهرا', '12 شهرا']],
 pay: [['يدفع العميل خلال 30 يوما من تاريخ الفاتورة.', 'الدفع: 30 يوما بعد الفاتورة', 'تسدد الفاتورة خلال 30 يوما.', 'مدة السداد: 30 يوما'],
   ['الدفع خلال 30 يوما من تاريخ الفاتورة.', 'تدفعون خلال 30 يوما.', 'اتفقنا على 30 يوما للدفع.', 'مدة السداد 30 يوما.', 'نقبل السداد خلال 30 يوما من الفاتورة.'], ['30 يوما', '15 يوما']],
 advance: [['يدفع العميل 20% مقدما.', 'تدفع دفعة مقدمة بنسبة 20% عند التوقيع.', 'الدفعة المقدمة: 20%', 'يدفع العميل 20% قبل بدء العمل و80% بعده.', 'يدفع 20% من القيمة عند التوقيع والباقي بعد التسليم.'],
   ['الدفعة المقدمة 20%.', 'نحتاج 20% مقدما.', 'الدفعة المقدمة: 20%', 'تدفعون 20% عند التوقيع.', 'اتفقنا على دفعة مقدمة بنسبة 20%.', 'نرجو دفع 20% قبل البدء.'], ['20%', '40%']],
 price: [['القيمة 8,400 درهم دون الضريبة.', 'يدفع العميل 8,400 درهم دون ضريبة القيمة المضافة.', 'السعر: 8,400 درهم دون الضريبة', 'ينفذ المقاول العمل مقابل 8,400 درهم دون الضريبة.', 'قيمة العقد الإجمالية 8,400 درهم (دون الضريبة).'],
   ['السعر 8,400 درهم دون الضريبة.', 'سعرنا 8,400 درهم دون الضريبة.', 'اتفقنا على 8,400 درهم دون الضريبة.', 'السعر: 8,400 درهم دون الضريبة', 'أوافق على العقد بمبلغ 8,400 درهم دون الضريبة.', 'ننفذ العمل مقابل 8,400 درهم دون الضريبة.', 'السعر النهائي هو 8,400 درهم دون الضريبة.'], ['8,400', '8,900']],
 count: [['يورد المقاول 60 كرسيا.', 'يبيع المقاول ويشتري العميل 60 كرسيا قابلا للطي.', 'البضاعة: 60 كرسيا', 'يحضر المقاول 60 (ستين) كرسيا إلى القاعة.', 'عدد الكراسي 60 كرسيا.'],
   ['نورد 60 كرسيا.', 'ستحصلون على 60 كرسيا.', 'نحتاج 60 كرسيا.', 'لدينا 60 كرسيا جاهزة لكم.', 'الكمية: 60 كرسيا', 'الطلب على 60 كرسيا.'], ['60', '50']],
 penalty: [['يدفع المقاول 1% من القيمة عن كل يوم تأخير.', 'غرامة التأخير 1% عن كل يوم.', 'غرامة التأخير: 1% لكل يوم', 'إذا تأخر المقاول يدفع 1% من القيمة عن كل يوم.'],
   ['غرامة التأخير 1% عن كل يوم.', 'نقبل غرامة تأخير بنسبة 1% عن كل يوم.', 'غرامة التأخير: 1% عن كل يوم', 'اتفقنا على أن تدفعوا 1% عن كل يوم تأخير.'], ['1%', '2%']],
 notice: [['يجوز لكل طرف إنهاء العقد بإشعار مدته 60 يوما.', 'ينتهي العقد بإشعار كتابي قبل 60 يوما.', 'مدة الإشعار: 60 يوما', 'يمكن للعميل إنهاء العقد بإخطار قبل 60 يوما.'],
   ['مدة الإشعار 60 يوما.', 'اتفقنا على إشعار مدته 60 يوما.', 'مدة الإشعار: 60 يوما', 'يستطيع كل طرف إنهاء العقد بإشعار قبل 60 يوما.'], ['60 يوما', '30 يوما']],
};

// Two known gaps: the value is not compared, and the sheet names it under "not checked".
const NAMED = ['We need the chairs by 24 May 2027.', 'نقبل غرامة تأخير بنسبة 2% عن كل يوم.'];
const contract = {
  en: (l) => D('Agreement.docx', { b: 'AGREEMENT' }, 'Date: 4 March 2027', 'Client: Olive Court Owners Association', 'Contractor: Blue Ladder LLC', ...l.map((x, i) => `${i + 1}. ${x}`)),
  ar: (l) => D('عقد.docx', { b: 'عقد' }, 'التاريخ: 4 مارس 2027', 'العميل: مكتبة النخيل', 'المقاول: شركة السلم الأزرق ذ.م.م', ...l.map((x, i) => `${i + 1}. ${x}`)),
};
const mail = {
  en: (l) => T('Mail.txt', ['From: Blue Ladder', 'To: Olive Court', 'Date: 1 March 2027', '', 'Dear Ms Noor,', ...l, 'Kind regards'].join('\n')),
  ar: (l) => T('رسالة.txt', ['من: السلم الأزرق', 'إلى: مكتبة النخيل', 'التاريخ: 1 مارس 2027', '', 'السيدة نور المحترمة،', ...l, 'مع التحية'].join('\n')),
};
const minutes = {
  en: (l) => D('Minutes.docx', { b: 'MINUTES' }, 'Meeting of 2 March 2027', 'Present: Ms Noor (Olive Court), Mr Adam (Blue Ladder)', 'Decisions:', ...l.map((x, i) => `${i + 1}. ${x}`)),
  ar: (l) => D('محضر.docx', { b: 'محضر اجتماع' }, 'التاريخ: 2 مارس 2027', 'الحضور: نور (مكتبة النخيل)، آدم (السلم الأزرق)', 'القرارات:', ...l.map((x, i) => `${i + 1}. ${x}`)),
};
const offer = {
  en: (l) => D('Offer.docx', { b: 'OFFER 12' }, 'Blue Ladder LLC', 'Date: 1 March 2027', 'To: Olive Court Owners Association', ...l),
  ar: (l) => D('عرض.docx', { b: 'عرض سعر رقم 12' }, 'شركة السلم الأزرق ذ.م.م', 'التاريخ: 1 مارس 2027', 'إلى: مكتبة النخيل', ...l),
};
const PRICE = { en: 'The price is AED 8,400 without VAT.', ar: 'القيمة 8,400 درهم دون الضريبة.' };

for (const [lang, all] of [['en', SAID_EN], ['ar', SAID_AR]]) for (const [what, [C, L, [right, wrong]]] of Object.entries(all)) {
  test(`${what} in a contract and in a letter, usual sentences (${lang})`, async () => {
    for (const [i, c] of C.entries()) for (const [j, l] of L.entries()) {
      if ((i + j) % 3) continue; // a third of the pairs; every sentence is there
      const paper = ((i + j) % 2 ? minutes : mail)[lang];
      const con = contract[lang]([c, ...(what === 'price' ? [] : [PRICE[lang]])]);
      const same = await go([con, paper([l])], 'Check before I sign');
      assert.deepEqual(same.open, [], `${c} | ${l}`);
      assert.equal(same.verdict, 'ready', `${c} | ${l}`);
      const other = l.replace(right, wrong);
      const r = await go([con, paper([other])], 'Check before I sign');
      if (r.verdict === 'ready') { assert.ok(NAMED.includes(other), `not found: ${c} | ${other}`); assert.ok(r.not.some((x) => x.includes(wrong)), `not named: ${c} | ${other}`); }
    }
  });
}

test('the same facts in the two languages of one contract', async () => {
  for (const what of Object.keys(SAID_EN)) {
    const [right, wrong] = SAID_AR[what][2];
    for (const [i, e] of SAID_EN[what][0].entries()) {
      const a = SAID_AR[what][0][i];
      if (!a) continue;
      const parts = (x, en) => (en ? [/5 April/, /30 September/, /80%/, /15 May/, /before/, /after/] : [/5 أبريل/, /30 سبتمبر/, /80%/, /15 مايو/, /قبل/, /بعد/]).map((re) => re.test(x)).join();
      if (parts(e, true) !== parts(a, false)) continue; // the two sentences say different things
      const doc = (x) => D('Contract.docx', { b: 'AGREEMENT / عقد' }, 'Date: 4 March 2027 / التاريخ: 4 مارس 2027', [['English', 'العربية'], ['1. The Client is Olive Court Owners Association. The Contractor is Blue Ladder LLC.', '1. العميل هو جمعية ملاك الزيتون. المقاول هو شركة السلم الأزرق ذ.م.م.'], [`2. ${e}`, `2. ${x}`], ['3. The courts of Dubai decide.', '3. تختص محاكم دبي.']]);
      const same = await go([doc(a)], 'Do both languages say the same?');
      assert.equal(same.verdict, 'ready', `${e} | ${a} | ${same.open.join(' / ')}`);
      assert.notEqual((await go([doc(a.replace(right, wrong))], 'Do both languages say the same?')).verdict, 'ready', `${e} | ${a.replace(right, wrong)}`);
    }
  }
});

test('two short clauses under "English | العربية" are two languages, and a day in May is not a permission', async () => {
  const doc = (e, a) => D('Contract.docx', { b: 'AGREEMENT / عقد' }, 'Date: 4 March 2027 / التاريخ: 4 مارس 2027', [['English', 'العربية'], ['1. The Client is Olive Court Owners Association. The Contractor is Blue Ladder LLC.', '1. العميل هو جمعية ملاك الزيتون. المقاول هو شركة السلم الأزرق ذ.م.م.'], [`2. ${e}`, `2. ${a}`], ['3. The courts of Dubai decide.', '3. تختص محاكم دبي.']]);
  const ask = async (e, a) => (await go([doc(e, a)], 'Do both languages say the same?'));
  assert.equal((await ask('Payment term: 30 days', 'الدفع خلال 30 يوما من تاريخ الفاتورة.')).verdict, 'ready');
  assert.notEqual((await ask('Payment term: 30 days', 'الدفع خلال 45 يوما من تاريخ الفاتورة.')).verdict, 'ready');
  assert.deepEqual((await ask('The chairs are delivered on 14 May 2027.', 'يجب أن تكون الكراسي في القاعة يوم 14 مايو 2027.')).open, []);
  const real = await ask('The Contractor may change the chairs.', 'يجب على المقاول تغيير الكراسي.');
  assert.match(real.open.join(), /English says "may", Arabic says "must"/);
});

// Sentences that are true and speak of something else: nothing may be asked.
const OTHER_EN = { con: [
  ['The Contractor gives the course from 5 April 2027 to 30 September 2027.', 'The price is AED 8,400 without VAT.', 'The Client pays 20% in advance and the rest within 30 days after the invoice.', 'The warranty is 24 months.'],
  ['The Contractor delivers 60 chairs not later than 14 May 2027.', 'The Client pays AED 8,400 without VAT within 30 days after the delivery.', 'For each day of delay the Contractor pays 1% of the price.', 'The chairs have a guarantee of 24 months.'],
  ['The Contractor cleans the office for 12 months from 1 April 2027.', 'The price is AED 2,100 per month without VAT.', 'Each party can end the agreement with 60 days notice.', 'The Contractor sends 3 cleaners, five days a week.'] ],
 say: ['Our office is closed from 20 March 2027 to 28 March 2027.', 'We met in your office on 25 February 2027.', 'Our offer is valid until 31 March 2027.', 'Last year the price was AED 7,900.', 'Another company asked for AED 9,600.', 'Our insurance covers damage up to AED 500,000.', 'We have 14 years of experience and 85 employees.', 'Please send us a copy of your licence by 10 March 2027.', 'The school holiday starts on 12 April 2027.', 'We answer every message within 2 days.', 'Our last project was a hall with 400 seats.', 'I am on leave until 15 March 2027.', 'Please sign the agreement before 20 March 2027.', 'We will send the first invoice on 3 May 2027.', 'If the start moves by more than 30 days, we must talk about the price.', 'Our new address is Al Noor Street 45, office 1207.', 'You can call me at 050 123 45 67 from 9:00 to 17:00.', 'We received your message of 27 February 2027.', 'Our tax number is 100234567800003.', 'We already work for 6 other companies in your building.', 'The parking costs AED 20 per day, you pay it yourselves.', 'We can also paint the walls for AED 3,200, tell us if you want it.', 'Last time we needed 45 days, now we are faster.', 'Your building opens at 7:00 and closes at 22:00.', 'The meeting on 9 March 2027 is moved to 11 March 2027.', 'We gave you a discount of 5%, it is already in the price.', 'We will repair damage within 48 hours.', 'You asked for 70 chairs in January, then you changed your mind.', 'Mr Adam starts his new job at our company on 1 June 2027.', 'The Client can visit the workshop on 21 April 2027.', 'We bought new machines for AED 120,000 this year.', 'Our bank needs 3 days for a transfer.', 'The prices of wood went up by 12% this year.', 'The key is with the guard, room 14, floor 2.'] };
const OTHER_AR = { con: [
  ['ينفذ المقاول الدورة من 5 أبريل 2027 إلى 30 سبتمبر 2027.', 'القيمة 8,400 درهم دون الضريبة.', 'يدفع العميل 20% مقدما والباقي خلال 30 يوما من تاريخ الفاتورة.', 'مدة الضمان 24 شهرا.'],
  ['يورد المقاول 60 كرسيا في موعد أقصاه 14 مايو 2027.', 'يدفع العميل 8,400 درهم دون الضريبة خلال 30 يوما من التسليم.', 'غرامة التأخير 1% عن كل يوم.', 'يقدم المقاول ضمانا لمدة 24 شهرا.'],
  ['ينظف المقاول المكتب لمدة 12 شهرا من 1 أبريل 2027.', 'الأجر 2,100 درهم في الشهر دون الضريبة.', 'يجوز لكل طرف إنهاء العقد بإشعار مدته 60 يوما.', 'يرسل المقاول 3 عمال خمسة أيام في الأسبوع.'] ],
 say: ['مكتبنا مغلق من 20 مارس 2027 إلى 28 مارس 2027.', 'التقينا في مكتبكم يوم 25 فبراير 2027.', 'عرضنا ساري حتى 31 مارس 2027.', 'كان السعر في العام الماضي 7,900 درهم.', 'طلبت شركة أخرى 9,600 درهم.', 'يغطي تأميننا الأضرار حتى 500,000 درهم.', 'لدينا خبرة 14 سنة و85 موظفا.', 'نرجو إرسال نسخة من رخصتكم قبل 10 مارس 2027.', 'تبدأ عطلة المدارس في 12 أبريل 2027.', 'نرد على كل رسالة خلال يومين.', 'كان مشروعنا الأخير قاعة فيها 400 مقعد.', 'أنا في إجازة حتى 15 مارس 2027.', 'نرجو توقيع العقد قبل 20 مارس 2027.', 'سنرسل الفاتورة الأولى في 3 مايو 2027.', 'إذا تأخر البدء أكثر من 30 يوما نتفق على السعر من جديد.', 'عنواننا الجديد شارع النور 45، مكتب 1207.', 'يمكنكم الاتصال من الساعة 9:00 إلى 17:00.', 'وصلتنا رسالتكم المؤرخة 27 فبراير 2027.', 'رقمنا الضريبي 100234567800003.', 'نعمل لدى 6 شركات أخرى في مبناكم.', 'تكلفة الموقف 20 درهما في اليوم وتدفعونها بأنفسكم.', 'يمكننا أيضا دهان الجدران مقابل 3,200 درهم إذا رغبتم.', 'يفتح مبناكم الساعة 7:00 ويغلق الساعة 22:00.', 'تأجل اجتماع 9 مارس 2027 إلى 11 مارس 2027.', 'منحناكم خصما بنسبة 5% وهو محسوب في السعر.', 'نصلح الأعطال خلال 48 ساعة.', 'يبدأ السيد آدم عمله الجديد في شركتنا في 1 يونيو 2027.', 'يمكن للعميل زيارة الورشة يوم 21 أبريل 2027.', 'اشترينا آلات جديدة بمبلغ 120,000 درهم هذا العام.', 'يحتاج بنكنا إلى 3 أيام للتحويل.', 'ارتفعت أسعار الخشب بنسبة 12% هذا العام.', 'المفتاح عند الحارس في الغرفة 14 بالطابق 2.'] };

for (const [lang, S] of [['en', OTHER_EN], ['ar', OTHER_AR]]) {
  test(`a sentence about something else is left alone (${lang})`, async () => {
    for (const [i, con] of S.con.entries()) for (const [j, l] of S.say.entries()) {
      const k = (i + j) % 3;
      const paper = k === 0 ? mail[lang]([l]) : k === 1 ? minutes[lang]([con[1], l]) : offer[lang]([...con, l]);
      const r = await go([contract[lang](con), paper], 'Check before I sign');
      assert.deepEqual(r.open, [], l);
      assert.equal(r.verdict, 'ready', l);
    }
  });
}

const word = D;
const plain = T;
// One order in a contract, an offer, a price list, an approval and a bill, as a table and as sentences.
const ORDER_EN = (() => {
  const D = (...a) => Object.assign(word(...a), { said: JSON.stringify(a) });
  const T = (...a) => Object.assign(Promise.resolve(plain(...a)), { said: JSON.stringify(a) });
  const C = (x = {}) => { const v = { q: '40', p: '65', s: '2,600', q2: '12', p2: '150', s2: '1,800', t: '4,400', vat: '220', g: '4,620', del: '14 May 2027', pay: '30 days', w: '24 months', adv: '25%', ref: 'BL-309', a: '1,100', no: 'OC-77/2027', ...x }; return v; };
  const con = {
    table: (v) => D('Contract.docx', { b: `SUPPLY CONTRACT No. ${v.no}` }, 'Date: 4 March 2027', 'Buyer: Olive Court LLC', 'Supplier: Blue Ladder LLC', `1. The Supplier delivers the goods of the table (offer ${v.ref}).`, [['Item', 'Quantity', 'Unit price, AED', 'Amount, AED'], ['Garden bench', v.q, v.p, v.s], ['Parasol, green', v.q2, v.p2, v.s2], ['Total without VAT', '', '', v.t]], `2. Delivery: not later than ${v.del}.`, `3. The Buyer pays an advance of ${v.adv} (AED ${v.a}), the rest within ${v.pay} after the delivery.`, `4. The warranty is ${v.w}.`),
    text: (v) => D('Contract.docx', { b: `CONTRACT ${v.no}` }, '4 March 2027', 'Olive Court LLC (the Buyer) and Blue Ladder LLC (the Supplier) agree:', `1. The Supplier sells ${v.q} garden benches at AED ${v.p} each and ${v.q2} green parasols at AED ${v.p2} each.`, `2. The price is AED ${v.t}, VAT is not included.`, `3. The goods are delivered by ${v.del}.`, `4. ${v.adv} of the price (AED ${v.a}) is paid in advance, the rest ${v.pay} after the delivery.`, `5. Warranty: ${v.w}. The offer ${v.ref} is a part of this contract.`),
  };
  const pap = {
    offer: (v) => D('Offer.docx', { b: `QUOTATION ${v.ref}` }, 'Blue Ladder LLC', 'Date: 1 March 2027', 'To: Olive Court LLC', [['Description', 'Qty', 'Price', 'Total'], ['Garden bench', v.q, v.p, v.s], ['Parasol, green', v.q2, v.p2, v.s2], ['Total', '', '', v.t], ['VAT 5%', '', '', v.vat], ['Grand total', '', '', v.g]], `Delivery by ${v.del}`, `Payment: ${v.adv} in advance, balance ${v.pay} after delivery`, `Warranty ${v.w}`),
    offertext: (v) => T('Offer.txt', `Blue Ladder LLC\nOffer ${v.ref}, 1 March 2027\nTo Olive Court LLC\n\n${v.q} garden benches x AED ${v.p} = AED ${v.s}\n${v.q2} green parasols x AED ${v.p2} = AED ${v.s2}\nTotal AED ${v.t} without VAT\n\nWe deliver on ${v.del}. ${v.adv} advance, the rest in ${v.pay}. Warranty ${v.w}.`),
    csv: (v) => T('Price schedule.csv', `Item,Qty,Unit price AED,Amount AED\nGarden bench,${v.q},${v.p},${v.s.replace(',', '')}\n"Parasol, green",${v.q2},${v.p2},${v.s2.replace(',', '')}\nTotal,,,${v.t.replace(',', '')}`),
    approval: (v) => D('Approval.docx', { b: 'INTERNAL APPROVAL' }, 'Olive Court LLC', '2 March 2027', `I approve the purchase of ${v.q} garden benches and ${v.q2} parasols from Blue Ladder LLC for AED ${v.t} without VAT, offer ${v.ref}.`, `The advance is ${v.adv}. The goods must be here before ${v.del}.`, 'Rana Aziz, General Manager'),
  };
  const bill = {
    bill: (v) => D('Invoice.docx', { b: 'TAX INVOICE 5512' }, 'Blue Ladder LLC', 'To: Olive Court LLC', 'Date: 15 May 2027', `Contract ${v.no}`, [['Description', 'Qty', 'Price', 'Total'], ['Garden bench', v.q, v.p, v.s], ['Parasol, green', v.q2, v.p2, v.s2], ['Total', '', '', v.t], ['VAT 5%', '', '', v.vat], ['To pay', '', '', v.g]]),
    billtext: (v) => T('Invoice.txt', `INVOICE 5512\nBlue Ladder LLC\nTo: Olive Court LLC\n15 May 2027\nYour contract ${v.no}\n\n${v.q} garden benches, AED ${v.p} each: AED ${v.s}\n${v.q2} green parasols, AED ${v.p2} each: AED ${v.s2}\nNet AED ${v.t}\nVAT 5% AED ${v.vat}\nTotal AED ${v.g}`),
    note: (v) => D('Delivery note.docx', { b: 'DELIVERY NOTE 88' }, 'Blue Ladder LLC', '13 May 2027', `Contract ${v.no}`, [['Goods', 'Quantity', 'Remark'], ['Garden bench', v.q, 'ok'], ['Parasol, green', v.q2, 'ok']], 'Received: Sami'),
    notetext: (v) => T('Delivery note.txt', `Delivery note 88\n13 May 2027\nContract ${v.no}\nWe received ${v.q} garden benches and ${v.q2} green parasols in good order.\nSami, Olive Court LLC`),
  };
  const W = { quantity: { q: '44', s: '2,860', t: '4,660', vat: '233', g: '4,893', a: '1,165' }, price: { p: '68', s: '2,720', t: '4,520', vat: '226', g: '4,746', a: '1,130' }, 'second quantity': { q2: '10', s2: '1,500', t: '4,100', vat: '205', g: '4,305', a: '1,025' }, delivery: { del: '28 May 2027' }, payment: { pay: '10 days' }, warranty: { w: '12 months' }, advance: { adv: '50%', a: '2,200' }, total: { t: '4,800' }, number: { no: 'OC-71/2027' }, offer: { ref: 'BL-390' }, sum: { s: '2,900' }, 'grand total': { g: '4,260' } };
  return { C, con, pap, bill, W };
})();
const ORDER_AR = (() => {
  const D = (...a) => Object.assign(word(...a), { said: JSON.stringify(a) });
  const T = (...a) => Object.assign(Promise.resolve(plain(...a)), { said: JSON.stringify(a) });
  const C = (x = {}) => { const v = { q: '40', p: '65', s: '2,600', q2: '12', p2: '150', s2: '1,800', t: '4,400', vat: '220', g: '4,620', del: '14 مايو 2027', pay: '30 يوما', w: '24 شهرا', adv: '25%', ref: 'BL-309', a: '1,100', no: 'OC-77/2027', ...x }; return v; };
  const con = {
    table: (v) => D('عقد التوريد.docx', { b: `عقد توريد رقم ${v.no}` }, 'التاريخ: 4 مارس 2027', 'المشتري: مكتبة النخيل', 'المورد: شركة السلم الأزرق ذ.م.م', `1. يورد المورد البضاعة المبينة في الجدول (عرض السعر رقم ${v.ref}).`, [['الصنف', 'الكمية', 'سعر الوحدة بالدرهم', 'المبلغ بالدرهم'], ['مقعد حديقة', v.q, v.p, v.s], ['مظلة خضراء', v.q2, v.p2, v.s2], ['المجموع دون الضريبة', '', '', v.t]], `2. التسليم: في موعد أقصاه ${v.del}.`, `3. يدفع المشتري دفعة مقدمة بنسبة ${v.adv} (${v.a} درهم) والباقي خلال ${v.pay} من التسليم.`, `4. مدة الضمان ${v.w}.`),
    text: (v) => D('العقد.docx', { b: `عقد رقم ${v.no}` }, '4 مارس 2027', 'اتفقت مكتبة النخيل (المشتري) وشركة السلم الأزرق ذ.م.م (المورد) على ما يأتي:', `1. يبيع المورد ${v.q} مقعد حديقة بسعر ${v.p} درهم للمقعد و${v.q2} مظلة خضراء بسعر ${v.p2} درهم للمظلة.`, `2. القيمة الإجمالية ${v.t} درهم دون ضريبة القيمة المضافة.`, `3. تسلم البضاعة قبل ${v.del}.`, `4. تدفع ${v.adv} من القيمة (${v.a} درهم) مقدما والباقي خلال ${v.pay} من التسليم.`, `5. الضمان: ${v.w}. عرض السعر رقم ${v.ref} جزء من هذا العقد.`),
  };
  const pap = {
    offer: (v) => D('عرض السعر.docx', { b: `عرض سعر رقم ${v.ref}` }, 'شركة السلم الأزرق ذ.م.م', 'التاريخ: 1 مارس 2027', 'إلى: مكتبة النخيل', [['البيان', 'العدد', 'السعر', 'الإجمالي'], ['مقعد حديقة', v.q, v.p, v.s], ['مظلة خضراء', v.q2, v.p2, v.s2], ['المجموع', '', '', v.t], ['ضريبة القيمة المضافة 5%', '', '', v.vat], ['الإجمالي مع الضريبة', '', '', v.g]], `التسليم قبل ${v.del}`, `الدفع: ${v.adv} مقدما والباقي خلال ${v.pay} من التسليم`, `الضمان ${v.w}`),
    offertext: (v) => T('عرض.txt', `شركة السلم الأزرق ذ.م.م\nعرض سعر رقم ${v.ref}، 1 مارس 2027\nإلى مكتبة النخيل\n\n${v.q} مقعد حديقة × ${v.p} درهم = ${v.s} درهم\n${v.q2} مظلة خضراء × ${v.p2} درهم = ${v.s2} درهم\nالمجموع ${v.t} درهم دون الضريبة\n\nنسلم البضاعة في ${v.del}. الدفعة المقدمة ${v.adv} والباقي خلال ${v.pay}. الضمان ${v.w}.`),
    csv: (v) => T('جدول الأسعار.csv', `الصنف,الكمية,سعر الوحدة,المبلغ\nمقعد حديقة,${v.q},${v.p},${v.s.replace(',', '')}\nمظلة خضراء,${v.q2},${v.p2},${v.s2.replace(',', '')}\nالمجموع,,,${v.t.replace(',', '')}`),
    approval: (v) => D('موافقة.docx', { b: 'موافقة داخلية' }, 'مكتبة النخيل', '2 مارس 2027', `أوافق على شراء ${v.q} مقعد حديقة و${v.q2} مظلة من شركة السلم الأزرق ذ.م.م بمبلغ ${v.t} درهم دون الضريبة وفق عرض السعر رقم ${v.ref}.`, `الدفعة المقدمة ${v.adv}. يجب أن تصل البضاعة قبل ${v.del}.`, 'رنا عزيز، المديرة العامة'),
  };
  const bill = {
    bill: (v) => D('الفاتورة.docx', { b: 'فاتورة ضريبية رقم 5512' }, 'شركة السلم الأزرق ذ.م.م', 'إلى: مكتبة النخيل', 'التاريخ: 15 مايو 2027', `العقد رقم ${v.no}`, [['البيان', 'العدد', 'السعر', 'الإجمالي'], ['مقعد حديقة', v.q, v.p, v.s], ['مظلة خضراء', v.q2, v.p2, v.s2], ['المجموع', '', '', v.t], ['ضريبة 5%', '', '', v.vat], ['المبلغ المستحق', '', '', v.g]]),
    billtext: (v) => T('فاتورة.txt', `فاتورة رقم 5512\nشركة السلم الأزرق ذ.م.م\nإلى: مكتبة النخيل\n15 مايو 2027\nعقدكم رقم ${v.no}\n\n${v.q} مقعد حديقة بسعر ${v.p} درهم للمقعد: ${v.s} درهم\n${v.q2} مظلة خضراء بسعر ${v.p2} درهم للمظلة: ${v.s2} درهم\nالمجموع ${v.t} درهم\nضريبة 5% ${v.vat} درهم\nالإجمالي ${v.g} درهم`),
  };
  const W = { quantity: { q: '44', s: '2,860', t: '4,660', vat: '233', g: '4,893', a: '1,165' }, price: { p: '68', s: '2,720', t: '4,520', vat: '226', g: '4,746', a: '1,130' }, 'second quantity': { q2: '10', s2: '1,500', t: '4,100', vat: '205', g: '4,305', a: '1,025' }, delivery: { del: '28 مايو 2027' }, payment: { pay: '15 يوما' }, warranty: { w: '12 شهرا' }, advance: { adv: '50%', a: '2,200' }, total: { t: '4,800' }, number: { no: 'OC-71/2027' }, offer: { ref: 'BL-390' }, sum: { s: '2,900' }, 'grand total': { g: '4,260' } };
  return { C, con, pap, bill, W };
})();

// Fewer goods in a bill or a delivery note can be a first part; a date "before" is a wish. The sheet says it in a note or under "not checked".
const LATER = ['en table/approval delivery', 'en table/bill second quantity', 'en table/notetext quantity', 'en text/approval delivery', 'en text/bill second quantity', 'en text/note quantity', 'en text/note second quantity', 'ar table/bill second quantity'];
const TRIED = { 'en pap': 33, 'en bill': 20, 'ar pap': 33, 'ar bill': 14 };
for (const [lang, O] of [['en', ORDER_EN], ['ar', ORDER_AR]]) for (const [c, con] of Object.entries(O.con)) for (const [group, goal] of [['pap', 'Check before I sign'], ['bill', 'Can I pay this bill?']]) {
  test(`one order, contract as ${c}, ${group === 'pap' ? 'papers before the signature' : 'papers of the payment'} (${lang})`, async () => {
    let tried = 0;
    for (const [name, paper] of Object.entries(O[group])) {
      const asked = (r) => r.open.filter((o) => !/^No invoice was found/.test(o));
      const right = paper(O.C());
      assert.deepEqual(asked(await go([con(O.C()), right], goal)), [], name);
      for (const [what, x] of Object.entries(O.W)) {
        const wrong = paper(O.C(x));
        if (wrong.said === right.said) continue; // this paper does not have the value
        tried++;
        const found = asked(await go([con(O.C()), wrong], goal)).length > 0;
        assert.equal(found, !LATER.includes(`${lang} ${c}/${name} ${what}`), `${c}/${name} ${what}: ${found ? 'found now, take it out of LATER' : 'not found'}`);
      }
    }
    assert.equal(tried, TRIED[`${lang} ${group}`]);
  });
}
