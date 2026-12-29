// "not", "must", "may", "unless", "even if" and who pays, read for each verb of a clause in both languages.
// WRONG: the two texts ask for different things. SAME: they say one thing with other words, and nothing may be asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compareVerbs } from '../src/core/verbs.js';
import { compareWording } from '../src/core/phrases.js';
import { go, D } from './desk.js';

const WRONG = [
  ['The deposit is AED 9,000. It is returned to the Guest after the last day.', 'التأمين 9,000 درهم، ولا يُرد إلى الضيف بعد اليوم الأخير.', 'return'],
  ['If the Student does not come, the money that he has paid is not given back.', 'إذا لم يحضر الطالب تُعاد إليه المبالغ التي دفعها.', 'return'],
  ['Refunds: the fee is not refunded after the first lesson.', 'تُرد الرسوم بعد الدرس الأول.', 'return'],
  ['The Trainer may keep a list of names. He must delete all photos within ten days.', 'يجوز للمدرب الاحتفاظ بقائمة الأسماء، ويجوز له حذف جميع الصور خلال عشرة أيام.', 'delete'],
  ['The Agent must advertise the villa on three websites.', 'للوكيل أن يعلن عن الفيلا في ثلاثة مواقع.', 'advertise'],
  ['The Agent must advertise the villa on three websites.', 'يحق للوكيل أن يعلن عن الفيلا في ثلاثة مواقع.', 'advertise'],
  ['Overtime is not paid unless the Manager has asked for it in writing.', 'تُدفع أجور الساعات الإضافية وإن لم يطلبها المدير كتابةً.', 'pay'],
  ['Travel costs are not paid unless the Client has agreed to them.', 'تُدفع تكاليف السفر حتى لو لم يوافق عليها العميل.', 'pay'],
  ['The Tenant may not sublet the shop.', 'يجوز للمستأجر أن يؤجر المحل من الباطن.', 'sublet'],
  ['The contract does not renew by itself.', 'يتجدد العقد تلقائياً.', 'renew'],
  ['The contract is renewed every year.', 'لا يُجدد العقد كل سنة.', 'renew'],
  ['The Carrier is not liable for wet boxes.', 'يكون الناقل مسؤولاً عن الصناديق المبتلة.', 'liable'],
  ['The Carrier is liable for wet boxes.', 'الناقل غير مسؤول عن الصناديق المبتلة.', 'liable'],
  ['The price includes the cleaning of the hall.', 'لا يشمل السعر تنظيف القاعة.', 'include'],
  ['The Author may change the title of the book.', 'لا يجوز للمؤلف تغيير عنوان الكتاب.', 'change'],
  ['The Company may use the photos. It must not sell them.', 'يجوز للشركة استخدام الصور، ويجوز لها بيعها.', 'sell'],
  ['The Supplier must repair the machine within two days.', 'يجوز للمورد إصلاح الآلة خلال يومين.', 'repair'],
  ['Late guests are charged for one more hour.', 'لا يُحاسب الضيوف المتأخرون عن ساعة إضافية.', 'charge'],
  ['The Buyer may cancel the order in the first week.', 'لا يحق للمشتري إلغاء الطلب في الأسبوع الأول.', 'end'],
  ['VAT is added to the price.', 'لا تُضاف ضريبة القيمة المضافة إلى الثمن.', 'add'],
  ['The Office may correct the text one time.', 'يصحح المكتب النص مرة واحدة.', 'correct'],
  ['The Cleaner cleans the windows every month.', 'يجوز لعاملة النظافة تنظيف النوافذ كل شهر.', 'clean'],
  ['The School does not publish the pictures of the children.', 'تنشر المدرسة صور الأطفال.', 'advertise'],
  ['The Contractor uses only cold water. He must not use soap.', 'يستخدم المقاول الماء البارد فقط، ويجوز له استخدام الصابون.', 'use'],
  ['The Guest pays for each glass that he breaks, even if the glass was old.', 'يدفع الضيف ثمن كل كأس يكسره إلا إذا كان الكأس قديماً.', 'even'],
  ['The Mover pays for damage up to AED 90,000, unless the damage was there before.', 'تتحمل شركة النقل الأضرار حتى 90,000 درهم، حتى لو كان الضرر موجوداً من قبل.', 'even'],
  ['The lesson takes place even if only one pupil comes.', 'يُعقد الدرس ما لم يحضر تلميذ واحد فقط.', 'even'],
];
for (const [en, ar, what] of WRONG) test(`differs: ${en}`, () => {
  const d = compareVerbs(en, ar).differ;
  assert.equal(d.length, 1, JSON.stringify(d));
  assert.equal(d[0].verb, what);
  assert.ok(en.slice(d[0].a.s, d[0].a.e).length > 2 && ar.slice(d[0].b.s, d[0].b.e).length > 2);
});

const SAME = [
  ['The Contractor uses only cold water. He must not use soap.', 'يستخدم المقاول الماء البارد فقط، ولا يجوز له استخدام الصابون.'],
  ['He may use the pool, but only after a shower.', 'لا يجوز له استخدام المسبح، إلا بعد الاستحمام.'],
  ['The Guest pays for each glass that he breaks, even if the glass was old.', 'يدفع الضيف ثمن كل كأس يكسره حتى لو كان الكأس قديماً.'],
  ['The Mover pays for damage up to AED 90,000, unless the damage was there before.', 'تتحمل شركة النقل الأضرار حتى 90,000 درهم، ما لم يكن الضرر موجوداً من قبل.'],
  ['The Mover pays for damage up to AED 90,000, unless the damage was there before.', 'تتحمل شركة النقل الأضرار حتى 90,000 درهم، إلا إذا كان الضرر موجوداً من قبل.'],
  ['The lesson takes place even if only one pupil comes. It is moved only when the teacher is ill.', 'يُعقد الدرس ولو حضر تلميذ واحد فقط، ولا يؤجل إلا إذا مرض المعلم.'],
  ['The rent is paid even if the shop is closed, unless the Landlord closed it.', 'يُدفع الإيجار حتى لو كان المحل مغلقاً، إلا إذا أغلقه المؤجر.'],
  ['The deposit is returned to the Guest after the last day.', 'يُرد التأمين إلى الضيف بعد اليوم الأخير.'],
  ['The deposit is not returned if the Guest cancels in the last week.', 'يُرد التأمين إلا إذا ألغى الضيف في الأسبوع الأخير.'],
  ['The deposit is returned only when the room is clean.', 'لا يُرد التأمين إلا بعد تنظيف الغرفة.'],
  ['The Organiser keeps the money.', 'لا تُعاد المبالغ المدفوعة.'],
  ['Extra work is paid only when the Owner has ordered it in writing.', 'لا تُدفع قيمة الأعمال الإضافية ما لم يطلبها المالك كتابةً.'],
  ['Extra work is not paid unless the Owner has ordered it in writing.', 'تُدفع قيمة الأعمال الإضافية فقط إذا طلبها المالك كتابةً.'],
  ['Extra work is not paid unless the Owner has ordered it in writing.', 'لا تُدفع قيمة الأعمال الإضافية ما لم يطلبها المالك كتابةً.'],
  ['The agreement can be ended by either side with one month of notice.', 'لكل طرف أن ينهي هذه الاتفاقية بإشعار مدته شهر واحد.'],
  ['Neither party may assign this contract.', 'لا يجوز لأي من الطرفين التنازل عن هذا العقد.'],
  ['Nothing in this contract may be changed without a signature.', 'لا يُعدل أي بند من هذا العقد إلا بتوقيع الطرفين.'],
  ['The rent is not paid in cash.', 'يُمنع دفع الإيجار نقداً.'],
  ['The Tenant must not use the roof.', 'على المستأجر ألا يستخدم السطح.'],
  ['The Tenant must not use the roof.', 'يلتزم المستأجر بعدم استخدام السطح.'],
  ['The Tenant shall not use the roof.', 'يُحظر على المستأجر استعمال السطح.'],
  ['The Broker must advertise the flat within three days.', 'على الوسيط أن يعلن عن الشقة خلال ثلاثة أيام.'],
  ['The Broker must advertise the flat within three days.', 'يعلن الوسيط عن الشقة خلال ثلاثة أيام.'],
  ['The Broker shall advertise the flat within three days.', 'يلتزم الوسيط بالإعلان عن الشقة خلال ثلاثة أيام.'],
  ['The Supplier answers a complaint within two days.', 'يرد المورد على الشكوى خلال يومين.'],
  ['If the Buyer does not pay in ten days, the Seller may stop the delivery.', 'إذا تأخر المشتري عن الدفع عشرة أيام يجوز للبائع وقف التسليم.'],
  ['The Buyer may refuse goods that are not delivered in time.', 'يجوز للمشتري رفض البضاعة التي تُسلّم متأخرة.'],
  ['The Painter repaints the wall when the colour is wrong.', 'يعيد الدهان طلاء الجدار إذا كان اللون خاطئاً.'],
  ['The machine is not used before the test.', 'تُستخدم الآلة بعد الاختبار.'],
  ['The Nurse must not tell anybody the names of the patients.', 'تلتزم الممرضة بعدم إفشاء أسماء المرضى.'],
  ['The price does not include VAT. It includes the delivery.', 'يشمل السعر التوصيل ولا يشمل ضريبة القيمة المضافة.'],
  ['The Company is not liable for damage that the Client has caused.', 'لا تُسأل الشركة عن الضرر الذي سببه العميل.'],
  ['The Company is not liable for damage that the Client has caused.', 'لا تتحمل الشركة مسؤولية الضرر الذي يسببه العميل.'],
  ['The Editor may keep one copy. She must delete the other files.', 'يجوز للمحررة الاحتفاظ بنسخة واحدة، ويجب عليها حذف الملفات الأخرى.'],
  ['The contract ends after one year. It does not renew by itself.', 'ينتهي العقد بعد سنة ولا يتجدد تلقائياً.'],
  ['In case of an accident the Renter pays not more than AED 2,000. The insurance pays the rest.', 'في حال وقوع حادث لا يدفع المستأجر أكثر من 2,000 درهم، ويتحمل التأمين الباقي.'],
  ['The Renter pays at most AED 2,000 for a broken window.', 'لا يدفع المستأجر أكثر من 2,000 درهم عن الزجاج المكسور.'],
  ['The Guest need not pay for the first night when he cancels in time.', 'لا يدفع الضيف أجرة الليلة الأولى إذا ألغى في الموعد.'],
  ['A lost key is paid by the Tenant.', 'يدفع المستأجر ثمن المفتاح المفقود.'],
  ['The use of the pool is free. Children must not use it alone.', 'استخدام المسبح مجاني، ولا يجوز للأطفال استخدامه وحدهم.'],
  ['The Seller does not have to deliver on a Friday.', 'لا يلتزم البائع بالتسليم يوم الجمعة.'],
  ['The Supplier starts the work after the first payment.', 'لا يبدأ المورد العمل قبل الدفعة الأولى.'],
  ['The Buyer may open the boxes only when the Seller is there.', 'لا يفتح المشتري الصناديق إلا بحضور البائع.'],
  ['The Office accepts orders by mail. It does not accept orders by phone.', 'يقبل المكتب الطلبات بالبريد ولا يقبل الطلبات بالهاتف.'],
  ['The Centre is not registered for VAT and adds no VAT.', 'المركز غير مسجل في ضريبة القيمة المضافة ولا يضيف أي ضريبة.'],
  ['The Guide accepts no money from the guests.', 'لا يقبل المرشد أي مبلغ من الضيوف.'],
  ['Money that has been paid is not returned.', 'لا تُسترد المبالغ المدفوعة.'],
  ['The fee is non-refundable.', 'الرسوم غير قابلة للاسترداد.'],
  ['The Teacher tells the parents at once when a child is ill.', 'تُبلغ المعلمة الوالدين فوراً عند مرض الطفل، ولا يجوز لها إعطاء أي دواء.'],
];
for (const [en, ar] of SAME) test(`one meaning: ${en}`, () => assert.deepEqual(compareVerbs(en, ar).differ.map((d) => d.say), []));

// One "must" or "may" for the whole clause: phrases.js
const DUTY = [
  ['Clause 7 - Neither party may give the names to other firms, except where the law asks for it.', 'البند 7 - لا يجوز لأي من الطرفين إعطاء الأسماء لشركات أخرى إلا إذا طلب القانون ذلك.', null],
  ['The contract starts on 3 May 2027 and has no fixed end. It can be ended by either side with a notice of two weeks.', 'يبدأ العقد في 3 مايو 2027 وليس له تاريخ انتهاء محدد، ولكل طرف أن ينهيه بإخطار قبل أسبوعين.', null],
  ['The Tenant has no right to a parking place.', 'ليس للمستأجر الحق في موقف سيارة.', null],
  ['The Broker must put the flat on two websites within three days.', 'للوسيط أن يضع الشقة على موقعين خلال ثلاثة أيام.', 'duty'],
  ['On the day of the delivery the milk can still be sold for at least ten days.', 'يجب ألا تقل المدة المتبقية من صلاحية الحليب عند التسليم عن عشرة أيام.', null],
  ['Either side may ask for a second test.', 'لأي من الطرفين أن يطلب اختباراً ثانياً.', null],
  ['Clause 4 - The Buyer may look at the goods on every working day.', 'البند 4 - لا يجوز للمشتري معاينة البضاعة في أيام العمل.', 'duty'],
];
for (const [en, ar, kind] of DUTY) test(`${kind ? 'differs' : 'one meaning'}: ${en}`, () => assert.deepEqual(compareWording(en, ar).differ.map((d) => d.kind), kind ? [kind] : []));

// Who pays, with the clitic of the Arabic verb and with names of the sides that are not "Buyer" and "Seller"
const paper = (...rows) => D('Contract.docx', { b: 'CONTRACT No. QR-31 / عقد رقم QR-31' }, [['English', 'العربية'], ['1. The Owner lets the Agent look for a buyer for the flat 4012.', '1. يكلف المالك الوكيل بالبحث عن مشترٍ للشقة 4012.'], ['2. The Agent shows the flat to the Buyer on every working day.', '2. يعرض الوكيل الشقة على المشتري في كل يوم عمل.'], ...rows]);
const PAYS = [
  ['3. The commission is 3% of the price. It is paid by the Buyer.', '3. العمولة 3% من الثمن ويدفعها المشتري.', '3. العمولة 3% من الثمن ويدفعها المالك.'],
  ['3. The fee of the land department is 4%. The Buyer pays it.', '3. رسوم دائرة الأراضي 4% ويتحملها المشتري.', '3. رسوم دائرة الأراضي 4% ويتحملها المالك.'],
  ['3. The photos cost AED 700 and are paid by the Owner.', '3. ثمن الصور 700 درهم ويسدده المالك.', '3. ثمن الصور 700 درهم ويسدده المشتري.'],
];
for (const [en, right, wrong] of PAYS) test(`who pays: ${en}`, async () => {
  const [a, b] = [await go([paper([en, right])]), await go([paper([en, wrong])])];
  assert.deepEqual(a.open, []);
  assert.equal(b.verdict, 'not ready');
  assert.ok(b.has(/English says that the \w+ pays, Arabic says that the \w+ pays/), b.open.join('\n'));
});
