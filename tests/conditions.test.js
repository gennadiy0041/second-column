// A condition of the contract that another paper of the same deal says in another way: a period, the hours for an answer,
// a temperature, before or after, and if the contract renews by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { D, T, X, make } from './pairs.js';
import { go } from './desk.js';

const deal = (...l) => D('Contract.docx', { b: 'SERVICE CONTRACT No. TR-12' }, 'Date: 3 May 2028', 'between Tall Palm Trading LLC (the "Client") and Clear Day LLC (the "Company")', ...l, 'The price is AED 25,000 without VAT.');
const عقد = (...l) => D('عقد.docx', { b: 'عقد خدمات رقم TR-12' }, 'التاريخ: 3 مايو 2028', 'بين شركة النخلة العالية للتجارة ذ.م.م (العميل) وشركة اليوم الصافي ذ.م.م (الشركة)', ...l, 'الثمن 25,000 درهم دون ضريبة القيمة المضافة.');
const mail = (...l) => T('Letter to the tenants.txt', 'Clear Day LLC', '9 May 2028', 'Dear tenants,', ...l, 'Clear Day LLC');
const رسالة = (...l) => T('رسالة إلى السكان.txt', 'شركة اليوم الصافي ذ.م.م', '9 مايو 2028', 'السادة السكان،', ...l);
const minutes = (...l) => T('Minutes 1 May.txt', 'Meeting Tall Palm / Clear Day, 1 May 2028', 'present: Omar Haddad (Tall Palm), Lina Saab (Clear Day)', ...l);
const quote = (...l) => D('Quotation Q-88.docx', { b: 'QUOTATION Q-88' }, 'Clear Day LLC, 20 April 2028', 'To: Tall Palm Trading LLC', ...l, 'Price: AED 25,000 without VAT');
// [name, files, number of the file, right text, wrong text, words of the open point]
const CASES = [
  ['a person in the lift, Arabic', [عقد('3. إذا احتُجز شخص داخل المصعد يصل الفني خلال ساعتين من الاتصال، ليلاً أو نهاراً.'), رسالة('إذا علق أحد داخل المصعد فاضغطوا الزر الأصفر، ويصلكم الفني خلال ساعتين كما هو متفق عليه.')], 1, 'ساعتين', 'خمس ساعات', /hours?/],
  ['a leak, English', [deal('3. When water comes through a ceiling, a plumber of the Company is at the building within 3 hours.'), mail('If water comes through your ceiling, call us. A plumber is at the building within 3 hours, as agreed with the owner.')], 1, '3 hours', '6 hours', /3 hours.*6 hours|6 hours.*3 hours/],
  ['a row of an annex and an offer', [deal('1. The times for our answers stand in Annex S.'), D('Annex S service levels.docx', { b: 'Annex S to contract TR-12' }, [['Kind of call', 'Example', 'We answer within'], ['Urgent', 'no light in the house', '2 hours'], ['Normal', 'one lamp is broken', '3 working days']]), quote('- answer to an urgent call within 2 hours, day and night')], 1, '2 hours', '9 hours', /hours/],
  ['the balance, before and after', [D('Event order.docx', { b: 'EVENT ORDER EO-77' }, 'Date: 3 May 2028', 'Caterer: Clear Day LLC', 'Client: Tall Palm Trading LLC', 'This order follows our quotation Q-88.', 'Payment: the balance is paid 5 days before the dinner.', 'Price: AED 25,000 without VAT'), quote('The balance is paid 5 days before the dinner.')], 0, '5 days before the dinner', '20 days after the dinner', /balance|days/i],
  ['the same number, before and after', [deal('4. The final list of guests is sent 7 days before the opening of the hall.'), minutes('- the final list of guests: 7 days before the opening of the hall')], 1, 'before the opening', 'after the opening', /before|after/],
  ['renewal in minutes', [deal('4. The contract runs for one year from 1 June 2028. It ends after that year and needs a new signature to continue.'), minutes('2. The contract is for one year only. It does not renew by itself.')], 0, 'It ends after that year and needs a new signature to continue.', 'After that it continues for another year each time, unless one side ends it.', /by itself|renew/],
  ['renewal in an offer', [deal('4. The contract runs for one year from 1 June 2028. It does not renew by itself.'), quote('Term: one year, no automatic renewal.')], 1, 'no automatic renewal', 'renews automatically', /by itself|renew/],
  ['renewal, Arabic', [عقد('4. مدة العقد سنة واحدة تبدأ من 1 يونيو 2028 ولا يتجدد تلقائياً.'), T('محضر.txt', 'محضر اجتماع 1 مايو 2028', 'الحضور: عمر حداد، لينا صعب', 'العقد لسنة واحدة ولا يتجدد تلقائياً.')], 0, 'ولا يتجدد تلقائياً', 'ويتجدد تلقائياً لسنة أخرى', /by itself|renew/],
  ['a temperature', [deal('1. The Company stores the ice cream at minus 20 °C or colder at all times.'), T('Report May.txt', 'TEMPERATURE REPORT MAY 2028', 'Week 1: minus 21.4 °C', 'Week 2: minus 22.0 °C', 'The agreed limit of minus 20 °C was kept in all weeks.')], 1, 'limit of minus 20', 'limit of minus 10', /20 °C.*10 °C|10 °C.*20 °C/],
  ['a temperature, Arabic', [عقد('1. تحفظ الشركة الأدوية في درجة حرارة لا تزيد على 8 درجات مئوية.'), T('تقرير.txt', 'تقرير الحرارة', 'الحد المتفق عليه 8 درجات مئوية.', 'أعلى قراءة 6 درجات مئوية.')], 1, 'عليه 8 درجات', 'عليه 12 درجة', /°C/],
  ['a deadline for complaints', [deal('5. The Client reports broken glass within 4 days after the delivery.'), T('Delivery slip.txt', 'DELIVERY SLIP', '9 May 2028', 'Please report broken glass within 4 days after the delivery.')], 1, '4 days', '1 day', /days/],
  ['a deadline, Arabic', [عقد('5. يبلغ العميل عن الزجاج المكسور خلال 4 أيام من استلام البضاعة.'), رسالة('يرجى الإبلاغ عن الزجاج المكسور خلال 4 أيام من استلام البضاعة.')], 1, '4 أيام', '9 أيام', /days/],
];
for (const [name, files, i, a, b, say] of CASES) test(`${name}: ${a} -> ${b}`, async () => {
  const good = await go(make(files));
  assert.deepEqual(good.open, []);
  const r = await go(make(files, [i, a, b]));
  assert.equal(r.verdict, 'not ready');
  assert.ok(r.has(say), r.open.join('\n') || 'no open point');
});

const QUIET = [
  ['two different things', [deal('3. When water comes through a ceiling, a plumber is at the building within 3 hours.', '4. The Company cleans the stairs within 2 days after a party.'), mail('We clean the windows of the stairs within 5 days after a storm.')]],
  ['an urgent call and a normal call', [deal('3. The Company answers an urgent call within 2 hours and a normal call within 9 hours.'), mail('A normal call: we answer within 9 hours.')]],
  ['the offer of another firm', [deal('3. The Company answers an urgent call within 2 hours.'), D('Other offer.docx', { b: 'QUOTATION K-5' }, 'Night Owl Services LLC, 21 April 2028', 'To: Tall Palm Trading LLC', 'We answer an urgent call within 24 hours.', 'Price: AED 19,000 without VAT')]],
  ['a question', [deal('3. The Company answers an urgent call within 4 hours.'), T('Mail.txt', 'From: omar@palm.example', 'To: lina@clearday.example', 'Date: 28 April 2028', 'Subject: hours', 'Could you answer an urgent call within 2 hours?')]],
  ['what happened once', [deal('3. The Company answers an urgent call within 4 hours.'), minutes('- the last urgent call took 7 hours. Lina is sorry.')]],
  ['a letter that changes the period and says so', [deal('3. The Company answers an urgent call within 2 hours.'), minutes('- urgent calls: we take 2 hours instead of 4 hours')]],
  ['the time of a reading', [deal('1. The Company stores the ice cream at minus 20 °C or colder at all times.'), T('Report May.txt', 'TEMPERATURE REPORT MAY 2028', 'Week 1: minus 21.4 °C', 'Week 2: minus 22.0 °C', 'The door was open on 9 May and the air rose to minus 17 °C for 6 minutes.')]],
  ['a fridge and a freezer', [deal('1. The Company stores the ice cream at minus 20 °C or colder and the milk at 4 °C or colder.'), T('Report May.txt', 'TEMPERATURE REPORT MAY 2028', 'Milk room: the limit of 4 °C was kept.')]],
  ['renewal of a licence', [deal('4. The contract runs for one year from 1 June 2028. It does not renew by itself.'), minutes('- the trade licence of Clear Day is renewed every year')]],
  ['a renewal after a talk', [deal('4. The contract runs for one year. The parties can renew it in writing.'), minutes('2. One year. We talk about a new year in April.')]],
  ['one month and 30 days', [deal('5. The Client reports broken glass within one month after the delivery.'), mail('Please report broken glass within 30 days after the delivery.')]],
  ['an amendment', [deal('3. The Company answers an urgent call within 4 hours.'), D('Amendment 1.docx', { b: 'AMENDMENT No. 1 to contract TR-12' }, 'Date: 1 June 2028', 'Clause 3: the Company answers an urgent call within 2 hours instead of 4 hours.'), mail('We answer an urgent call within 2 hours.')]],
  ['the hours of the shop', [عقد('3. يصل الفني خلال ساعتين من الاتصال.'), رسالة('المكتب مفتوح ثماني ساعات في اليوم.')]],
];
for (const [name, files] of QUIET) test(`quiet: ${name}`, async () => { const r = await go(make(files)); assert.deepEqual(r.s.findings.filter((f) => f.open && f.key.startsWith('cond:')).map((f) => f.title), []); });
test('the balance before the event in the offer, after the event in the order that names the offer', async () => {
  const files = (line) => make([
    D('Quotation.docx', { b: 'QUOTATION Q-77' }, 'Clear Day Catering', '20 April 2028', 'To: Tall Palm Trading LLC', 'Dinner for 80 guests: AED 12,000.00 without VAT.', 'The balance is paid three days before the dinner.'),
    D('Event order.docx', { b: 'EVENT ORDER EO-15' }, 'This order turns our quotation Q-77 into a contract.', 'Date: 3 May 2028', [['Client', 'Tall Palm Trading LLC'], ['Guests', '80']], 'Price: AED 12,000.00 without VAT.', line, 'Client: ______________      Caterer: Rosa Klein, events')]);
  assert.deepEqual((await go(files('The balance is paid three days before the dinner.'))).open, []);
  const r = await go(files('The balance is paid within 30 days after the dinner.'));
  assert.ok(r.s.findings.some((f) => f.status === 'disagrees' && /30 days.*3 days/.test(f.title)), r.open.join('\n'));
});
