// Repairs after the third set of fresh folders. Small folders with other words and other shapes than the ones that showed the problem.
// folder(name, goal, files, wrong): the folder is ready as it stands, and every wrong value of the list makes an open point.
// wrong: [number of the file, old text, new text, words of the open point]
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D as DD, T as TT } from './desk.js';

const D = (n, ...p) => ({ n, p });
const T = (n, ...l) => ({ n, l });
const swap = (x, a, b) => (typeof x === 'string' ? x.split(a).join(b) : Array.isArray(x) ? x.map((y) => swap(y, a, b)) : x?.b ? { b: swap(x.b, a, b) } : x);
const make = (files, w = null) => files.map((f, i) => {
  const l = f.p ?? f.l;
  const v = w && w[0] === i ? swap(l, w[1], w[2]) : l;
  if (w && w[0] === i) assert.notDeepEqual(v, l, `"${w[1]}" does not stand in ${f.n}`);
  return f.p ? DD(f.n, ...v) : TT(f.n, v.join('\n'));
});
export const folders = [];
function folder(name, goal, files, wrong = [], more = {}) {
  folders.push(name);
  test(`${name}: ready`, async () => {
    const r = await go(make(files), goal);
    assert.deepEqual(r.open, []);
    assert.equal(r.verdict, 'ready');
    if (more.text) assert.match(r.text, more.text);
    if (more.not) assert.ok(r.not.some((x) => more.not.test(x)), r.not.join('\n'));
    if (more.never) assert.ok(![...r.not, r.text, ...r.s.sheet.checked.map((x) => `${x.title} ${x.detail}`)].some((x) => more.never.test(x)));
  });
  for (const w of wrong) test(`${name}: ${w[1]} -> ${w[2]}`, async () => {
    const r = await go(make(files, w), goal);
    assert.equal(r.verdict, 'not ready');
    assert.ok(r.has(w[3] ?? /./), r.open.join('\n'));
  });
}

// ---------- 1. Lists of people under a heading of their own ----------

const crew = ['Omar Haddad', 'Lena Fischer', 'Ravi Nair', 'Sofia Marin', 'Yousef Darwish'];
folder('divers', 'sign', [
  D('Diving order.docx', { b: 'ORDER 27/D' }, 'Date: 4 March 2027', 'Harbour Works LLC orders five divers from Blue Line Diving LLC for one inspection on 20 March 2027.', 'The price is AED 7,500 in total, without VAT. Each diver gets AED 1,500.'),
  D('Divers.docx', { b: 'Divers for order 27/D' }, [['#', 'Diver', 'Certificate'], ...crew.map((n, i) => [`${i + 1}`, n, `C-${4410 + i}`])]),
], [[0, 'five divers', 'six divers', /5 names/]], { never: /no list of names/i });
folder('choir', 'sign', [
  D('طلب الجوقة.docx', { b: 'طلب رقم 8/ج' }, 'التاريخ: 4 مارس 2027', 'تطلب بلدية الواحة من فرقة النسيم حضور 5 منشدين في حفل يوم 20 مارس 2027.', 'القيمة الإجمالية 5,000 درهم دون ضريبة، أي 1,000 درهم لكل منشد.'),
  D('كشف.docx', { b: 'كشف منشدي فرقة النسيم' }, [['م', 'اسم المنشد', 'الطبقة'], ['1', 'عمر خليل حداد', 'أولى'], ['2', 'سامي نبيل عيسى', 'أولى'], ['3', 'ليث محمود زيدان', 'ثانية'], ['4', 'كريم جابر نصار', 'ثانية'], ['5', 'هاني رشيد قاسم', 'ثالثة']]),
], [[0, '5 منشدين', '7 منشدين', /5 names/]]);
folder('bonus', 'pay', [
  D('Order 9.docx', { b: 'ORDER No. 9' }, 'Date: 2 May 2027', 'The company pays a bonus of AED 800 to each of the 4 fitters who worked at night. Together AED 3,200.'),
  D('Bonus list.docx', { b: 'Bonus list to order No. 9' }, [['Fitter', 'Bonus, AED'], ...crew.slice(0, 4).map((n) => [n, '800']), ['Total', '3,200']]),
  D('Invoice 9.docx', { b: 'INVOICE No. 9' }, 'Date: 5 May 2027', 'Order No. 9', 'Night bonus for 4 fitters', 'Total: AED 3,200'),
], [[0, '4 fitters', '5 fitters', /4/]]);

// ---------- 2. Who pays: the names that the contract gives to its parties ----------

const sides = (en = 'The Studio pays for the transport of the lamps.', ar = 'يتحمل الاستوديو نفقات نقل المصابيح.') => [
  D('Hire of lamps.docx', { b: 'HIRE OF LAMPS No. L-18 / استئجار مصابيح رقم L-18' }, [['English', 'العربية'],
    ['Date: 3 June 2027', 'التاريخ: 3 يونيو 2027'],
    ['Sunrise Studio LLC (the "Studio") and Lantern House LLC (the "Lamp House") agree as follows.', 'اتفقت شركة استوديو الشروق ذ.م.م (الاستوديو) وشركة بيت الفانوس ذ.م.م (بيت المصابيح) على ما يلي.'],
    ['1. The Lamp House gives 12 lamps to the Studio from 10 June 2027 to 20 June 2027.', '1. يسلم بيت المصابيح 12 مصباحا إلى الاستوديو من 10 يونيو 2027 إلى 20 يونيو 2027.'],
    ['2. The price is AED 4,800 in total, without VAT.', '2. السعر الإجمالي 4,800 درهم دون ضريبة القيمة المضافة.'],
    [`3. ${en}`, `3. ${ar}`]])];
folder('lamps', 'sign', sides(), [[0, 'يتحمل الاستوديو نفقات', 'يتحمل بيت المصابيح نفقات', /pays|Studio|Lamp House/]]);
folder('lamps, other verbs', 'sign', sides('The Studio bears the cost of broken bulbs.', 'يدفع الاستوديو ثمن اللمبات المكسورة.'), [[0, 'يدفع الاستوديو ثمن', 'يدفع بيت المصابيح ثمن', /pays|Studio|Lamp House/]]);

// ---------- 3. Prices on a bill: tables with two prices, prices in a sentence, charges under the rows ----------

folder('two prices', 'pay', [
  D('Agreement K-5.docx', { b: 'SUPPLY AGREEMENT No. K-5' }, 'Date: 3 January 2027', 'Supplier: Oven Street LLC. Buyer: Cafe Marlin LLC.', 'The Supplier brings bread every day. Prices without VAT:', [['Product', 'Normal price, AED', 'Price from 500 pieces, AED'], ['Rye loaf', '9.00', '8.20'], ['Bun', '2.50', '2.10']], 'The Buyer pays within 15 days of the invoice date.'),
  D('Invoice 88.docx', { b: 'INVOICE No. 88' }, 'Date: 1 February 2027', 'Agreement No. K-5', 'Supplier: Oven Street LLC', 'Buyer: Cafe Marlin LLC', [['Product', 'Pieces', 'Price', 'Amount'], ['Rye loaf', '620', '8.20', '5,084.00'], ['Bun', '300', '2.50', '750.00'], ['Total without VAT', '', '', '5,834.00']]),
], [[1, '8.20', '9.00', /Rye loaf/], [1, '2.50', '2.10', /Bun/], [0, '8.20', '7.90', /Rye loaf/]]);
folder('two prices, Arabic', 'pay', [
  D('اتفاقية ن-7.docx', { b: 'اتفاقية توريد رقم ن-7' }, 'التاريخ: 3 يناير 2027', 'المورد: شركة الينبوع ذ.م.م. المشتري: نادي الموج.', 'الأسعار بالدرهم دون ضريبة:', [['الصنف', 'السعر العادي', 'السعر من 200 عبوة فأكثر'], ['ماء 5 لتر', '6.00', '5.50'], ['ثلج 3 كجم', '8.00', '7.25']], 'يدفع المشتري خلال 15 يوما من تاريخ الفاتورة.'),
  D('فاتورة 41.docx', { b: 'فاتورة رقم 41' }, 'التاريخ: 1 فبراير 2027', 'اتفاقية رقم ن-7', 'المورد: شركة الينبوع ذ.م.م', [['الصنف', 'الكمية', 'السعر', 'المبلغ'], ['ماء 5 لتر', '240', '5.50', '1,320.00'], ['ثلج 3 كجم', '90', '8.00', '720.00'], ['المجموع', '', '', '2,040.00']]),
], [[1, '5.50', '6.00', /ماء/], [1, '8.00', '9.00', /ثلج/]]);
folder('price in a sentence', 'pay', [
  D('Order for guides.docx', { b: 'ORDER No. G-12' }, 'Date: 2 February 2027', 'Museum Friends LLC orders 2 guides for 3 days from Old Town Tours LLC.', 'We pay AED 650 per guide per day.', 'We also order a minibus at AED 900 a day.', 'We pay within 14 days of the invoice date.'),
  D('Invoice 301.docx', { b: 'INVOICE No. 301' }, 'Date: 1 March 2027', 'Order No. G-12', 'From: Old Town Tours LLC', [['Service', 'Units', 'Rate', 'Amount'], ['Guides, 2 persons x 3 days', '6', '650.00', '3,900.00'], ['Minibus with driver, days', '3', '900.00', '2,700.00'], ['Total', '', '', '6,600.00']]),
], [[1, '650.00', '690.00', /Guides/], [1, '900.00', '950.00', /Minibus/], [0, 'AED 650', 'AED 560', /Guides/]]);
folder('no price in the order', 'pay', [
  D('Order for repairs.docx', { b: 'ORDER No. R-3' }, 'Date: 2 February 2027', 'Hill School LLC orders the repair of 4 projectors from Bright Lens LLC.', 'We pay within 14 days of the invoice date.'),
  D('Invoice 77.docx', { b: 'INVOICE No. 77' }, 'Date: 1 March 2027', 'Order No. R-3', 'From: Bright Lens LLC', [['Work', 'Units', 'Rate', 'Amount'], ['Repair of a projector', '4', '210.00', '840.00'], ['Total', '', '', '840.00']]),
], [], { text: /1 price of the invoice to compare yourself/, not: /not compared/ });
const freight = (label = 'Fuel surcharge 5%', amount = '100.00', net = '2,100.00') => [
  D('Transport agreement.docx', { b: 'TRANSPORT AGREEMENT No. TR-6' }, 'Date: 5 January 2027', 'Carrier: Sand Road LLC. Client: Date Farm LLC.', [['Route', 'Price per trip, AED'], ['Farm to port', '400.00'], ['Farm to market', '200.00']], 'A fuel surcharge of 5% is added to the price of the trips.', 'The Client pays within 20 days of the invoice date.'),
  D('Invoice 19.docx', { b: 'INVOICE No. 19' }, 'Date: 1 February 2027', 'Agreement No. TR-6', 'From: Sand Road LLC', [['Route', 'Trips', 'Price', 'Amount'], ['Farm to port', '3', '400.00', '1,200.00'], ['Farm to market', '4', '200.00', '800.00'], ['All trips', '7', '', '2,000.00'], [label, '', '', amount], ['Net', '', '', net]]),
];
folder('surcharge', 'pay', freight(), [[0, '5%', '3%', /surcharge/], [1, '5%', '7%', /surcharge|7%/]]);
test('a charge that nobody agreed is an open point', async () => {
  const r = await go(make(freight('Night handling fee', '100.00')), 'pay');
  assert.ok(r.has(/Night handling fee/), r.open.join('\n'));
});

// ---------- 4. Parts of a price ----------

const parts = (...l) => [D('Contract for a stand.docx', { b: 'CONTRACT No. ST-4' }, 'Date: 5 January 2027', 'Buyer: Palm Expo LLC. Supplier: Frame & Light LLC.', '1. The Supplier builds a stand of 40 m2.', '2. The total price is AED 36,000, without VAT.', ...l, '4. The stand is ready on 1 March 2027.')];
folder('half and half', 'sign', parts('3. The Buyer pays half of the total, AED 18,000, on signature, and the other half, AED 18,000, when the stand is ready.'), [[0, 'half of the total, AED 18,000', 'half of the total, AED 16,000', /18,000/]]);
folder('the rest', 'sign', parts('3. The Buyer pays 40% of the price, that is AED 14,400, on signature and the rest, AED 21,600, when the stand is ready.'), [[0, '21,600', '26,100', /21,600/]]);
folder('the rest, Arabic', 'sign', [D('عقد منصة.docx', { b: 'عقد رقم م-4' }, 'التاريخ: 5 يناير 2027', 'المشتري: شركة النخلة ذ.م.م. المورد: شركة الإطار ذ.م.م.', '1. يبني المورد منصة مساحتها 40 مترا مربعا.', '2. السعر الإجمالي 36,000 درهم دون ضريبة القيمة المضافة.', '3. يدفع المشتري 40% من السعر أي 14,400 درهم عند التوقيع، والباقي 21,600 درهم عند التسليم.')], [[0, '21,600', '26,100', /21,600/]]);
folder('retention is one of the parts', 'sign', parts('3. The price is paid in parts:', [['Part', 'When', 'Share', 'Amount, AED'], ['1', 'on signature', '30%', '10,800'], ['2', 'when the stand is ready', '60%', '21,600'], ['3', 'retention, 6 months later', '10%', '3,600'], ['', 'Total', '100%', '36,000']]), [[0, '60%', '50%', /%/], [0, '21,600', '20,600', /./]]);

// ---------- 5. Numbers with their unit, sizes of a pack, headings of a delivery ----------

folder('kilometres', 'sign', [
  D('Car hire.docx', { b: 'CAR HIRE CONTRACT No. V-9' }, 'Date: 5 January 2027', 'Lessor: Desert Wheels LLC. Lessee: Clinic Al Noor LLC.', '1. The Lessor gives 3 cars for 12 months.', '2. The rent is AED 2,100 per car per month, AED 75,600 for the 12 months, without VAT.', '3. Each car may drive 2,500 km per month.'),
  T('Mail.txt', 'From: Desert Wheels LLC', 'To: Clinic Al Noor LLC', 'Date: 2 January 2027', '', 'As you asked, we raise the limit from 2,000 km to 2,500 km per car per month. The rent does not change.'),
], [[0, '2,100', '2,300', /./]]);
folder('size of a pack', 'sign', [
  D('Contract.docx', { b: 'SUPPLY CONTRACT No. P-2' }, 'Date: 5 January 2027', 'Buyer: Lab One LLC. Supplier: Clean Hands LLC.', [['Item', 'Pack', 'Packs', 'Price, AED', 'Amount, AED'], ['Gloves', 'box of 100', '30', '18.00', '540.00'], ['Masks', 'box of 50', '20', '12.00', '240.00'], ['Total without VAT', '', '', '', '780.00']]),
  D('Offer.docx', { b: 'QUOTATION No. 61' }, 'Date: 2 January 2027', 'From: Clean Hands LLC. To: Lab One LLC.', [['Item', 'Quantity', 'Price, AED', 'Amount, AED'], ['Gloves, box of 100', '30', '18.00', '540.00'], ['Masks, box of 50', '20', '12.00', '240.00'], ['Total without VAT', '', '', '780.00']]),
], [[0, '18.00', '19.00', /./]]);
const arrived = (h, r = ['400', '30', '370']) => [
  D('أمر شراء 5.docx', { b: 'أمر شراء رقم 5' }, 'التاريخ: 5 يناير 2027', 'المورد: مشتل الواحة', [['الصنف', 'الكمية', 'السعر', 'المبلغ'], ['شتلة ليمون', '400', '10.00', '4,000.00'], ['المجموع', '', '', '4,000.00']]),
  D('محضر استلام.docx', { b: 'محضر استلام بضاعة' }, 'أمر شراء رقم 5', 'التاريخ: 20 يناير 2027', [['الصنف', ...h], ['شتلة ليمون', ...r]]),
  D('فاتورة 12.docx', { b: 'فاتورة رقم 12' }, 'التاريخ: 22 يناير 2027', 'أمر شراء رقم 5', 'المورد: مشتل الواحة', [['الصنف', 'الكمية', 'السعر', 'المبلغ'], ['شتلة ليمون', '400', '10.00', '4,000.00'], ['المجموع', '', '', '4,000.00']]),
];
for (const h of [['الواصل', 'التالف', 'السليم'], ['العدد الواصل', 'المعاد', 'المقبول'], ['ما وصل', 'ما أعيد', 'مقبول']]) {
  test(`goods that came back, ${h[0]}`, async () => { const r = await go(make(arrived(h)), 'pay'); assert.ok(r.has(/370/), r.open.join('\n')); });
  test(`all goods came, ${h[0]}`, async () => { const r = await go(make(arrived(h, ['400', '0', '400'])), 'pay'); assert.deepEqual(r.open, []); });
}

// ---------- 6. Days and hours: a log has one row for each day ----------

const digger = (rows, total) => [
  D('Digger hire.docx', { b: 'HIRE CONTRACT No. DH-6' }, 'Date: 1 February 2027', 'Owner: Rock & Sand LLC. Hirer: Green Valley LLC.', [['Item', 'Unit', 'Rate, AED'], ['Digger with driver', 'day', '1,400'], ['Overtime', 'hour', '180']], 'The Hirer pays for the days in the signed log. The rates do not include VAT.'),
  D('Log.docx', { b: 'LOG OF WORK, digger' }, [['Date', 'From', 'To', 'Hours', 'Overtime', 'Signed'], ...rows, total]),
  D('Invoice 77.docx', { b: 'INVOICE No. 77' }, 'Date: 12 February 2027', 'Contract No. DH-6', 'Rock & Sand LLC to Green Valley LLC', [['Item', 'Quantity', 'Unit', 'Rate, AED', 'Amount, AED'], ['Digger with driver', '4', 'day', '1,400', '5,600.00'], ['Overtime', '3', 'hour', '180', '540.00'], ['Total without VAT', '', '', '', '6,140.00'], ['VAT 5%', '', '', '', '307.00'], ['Total', '', '', '', '6,447.00']]),
];
const worked = [['02.02.2027', '08:00', '16:00', '8', '0', 'A. Rahimi'], ['03.02.2027', '08:00', '18:00', '10', '2', 'A. Rahimi'], ['04.02.2027', '08:00', '16:00', '8', '0', 'A. Rahimi'], ['05.02.2027', '08:00', '17:00', '9', '1', 'A. Rahimi']];
folder('digger', 'pay', digger(worked, ['Total', '', '', '35', '3', '4 days']), [[1, '05.02.2027', '04.02.2027', /4 days.*3/]], { never: /35/ });
test('digger: one day less in the log', async () => { const r = await go(make(digger(worked.slice(0, 3), ['Total', '', '', '26', '2', '3 days'])), 'pay'); assert.ok(r.has(/for 4 days, .* has 3/), r.open.join('\n')); assert.ok(r.has(/3 hours of overtime, .* has 2/), r.open.join('\n')); });
test('digger: a day without work does not count', async () => { const r = await go(make(digger([...worked.slice(0, 3), ['05.02.2027', '', '', '0', '0', 'no work, rain']], ['Total', '', '', '26', '2', ''])), 'pay'); assert.ok(r.has(/for 4 days, .* has 3/), r.open.join('\n')); });
folder('guards by the day', 'pay', [
  D('عقد حراسة.docx', { b: 'عقد حراسة رقم ح-3' }, 'التاريخ: 1 فبراير 2027', 'العميل: معرض النخيل. المورد: شركة الدرع للحراسة.', 'سعر يوم الحراسة 900 درهم دون ضريبة القيمة المضافة. يدفع العميل عن الأيام المسجلة في كشف الحراسة.'),
  D('كشف الحراسة.docx', { b: 'كشف الحراسة لشهر فبراير 2027' }, [['التاريخ', 'من', 'إلى', 'توقيع العميل'], ['10/02/2027', '20:00', '06:00', 'هدى'], ['11/02/2027', '20:00', '06:00', 'هدى'], ['12/02/2027', '20:00', '06:00', 'هدى']]),
  D('فاتورة 40.docx', { b: 'فاتورة رقم 40' }, 'التاريخ: 15 فبراير 2027', 'عقد رقم ح-3', 'المورد: شركة الدرع للحراسة', [['البيان', 'الكمية', 'الوحدة', 'السعر', 'المبلغ'], ['حراسة ليلية', '3', 'يوم', '900', '2,700.00'], ['المجموع دون الضريبة', '', '', '', '2,700.00'], ['ضريبة 5%', '', '', '', '135.00'], ['الإجمالي', '', '', '', '2,835.00']]),
]);

// ---------- 7. The first day: a decision with the name of the firm, a contract with "from ... to ..." ----------

const pool = (contract, said) => [
  D('Service contract.docx', { b: 'SERVICE CONTRACT No. PC-9' }, 'Date: 10 March 2027', 'Client: Marina Court Owners. Contractor: Aqua Bright LLC.', '1. The Contractor cleans two pools three times a week.', contract, '3. The fee is AED 2,400 per month, without VAT.'),
  D('Minutes.docx', { b: 'MINUTES OF THE MEETING OF OWNERS' }, 'Date: 2 March 2027', 'The owners chose Aqua Bright LLC for the pools, AED 2,400 per month.', said),
];
folder('first day, name of the firm', 'sign', pool('2. The contract runs from 1 June 2027 to 31 May 2028.', 'Aqua Bright begins on 1 June 2027.'), [[1, '1 June 2027', '1 July 2027', /1 (?:June|July) 2027/], [0, '1 June 2027', '15 June 2027', /15 June 2027/]]);
folder('first day, the work', 'sign', pool('2. The services start on 1 June 2027 and end on 31 May 2028.', 'Work must begin on 1 June 2027.'), [[1, '1 June 2027', '1 May 2027', /1 (?:June|May) 2027/]]);
folder('first day, Arabic', 'sign', [
  D('عقد خدمة.docx', { b: 'عقد خدمة رقم م-9' }, 'التاريخ: 10 مارس 2027', 'العميل: ملاك برج المارينا. المقاول: شركة الماء الصافي ذ.م.م.', '1. ينظف المقاول مسبحين ثلاث مرات في الأسبوع.', '2. مدة العقد من 1 يونيو 2027 إلى 31 مايو 2028.', '3. الأجر 2,400 درهم شهريا دون ضريبة.'),
  D('محضر.docx', { b: 'محضر اجتماع الملاك' }, 'التاريخ: 2 مارس 2027', 'اختار الملاك شركة الماء الصافي بمبلغ 2,400 درهم شهريا.', 'تبدأ الشركة العمل في 1 يونيو 2027.'),
], [[1, '1 يونيو 2027', '1 يوليو 2027', /1 (?:June|July) 2027/]]);

// ---------- 8. A last day for the goods in a letter ----------

const kiln = (contract, letter) => [
  D('Purchase contract.docx', { b: 'PURCHASE CONTRACT No. KN-2' }, 'Date: 5 April 2027', 'Buyer: Clay School. Seller: Hot Box LLC.', '1. The Seller sells one kiln for AED 48,000, without VAT.', contract),
  T('Letter of the foundation.txt', 'From: Red Sand Foundation', 'To: Clay School', 'Date: 1 April 2027', '', letter),
];
folder('the school receives', 'sign', kiln('2. The Seller delivers the kiln not later than 20 May 2027.', 'We pay for the kiln when the school receives it by 31 May 2027.'), [[0, '20 May 2027', '20 June 2027', /20 June 2027/]]);
folder('must be here', 'sign', kiln('2. Delivery: not later than 20 May 2027.', 'The grant is paid only for equipment that you have received by 31 May 2027.'), [[0, '20 May 2027', '10 June 2027', /10 June 2027/], [1, '31 May 2027', '10 May 2027', /10 May 2027/]]);
folder('last day, Arabic', 'sign', [
  D('عقد شراء.docx', { b: 'عقد شراء رقم ف-2' }, 'التاريخ: 5 أبريل 2027', 'المشتري: مدرسة الطين. البائع: شركة الفرن ذ.م.م.', '1. يبيع البائع فرنا واحدا بمبلغ 48,000 درهم دون ضريبة.', '2. يسلم البائع الفرن في موعد أقصاه 20 مايو 2027.'),
  T('خطاب المؤسسة.txt', 'من: مؤسسة الرمال', 'إلى: مدرسة الطين', 'التاريخ: 1 أبريل 2027', '', 'نسدد ثمن الفرن إذا استلمته المدرسة قبل 31 مايو 2027.'),
], [[0, '20 مايو 2027', '20 يونيو 2027', /20 June 2027/]]);

// ---------- 9. The number of things: contract, approval, plan ----------

const series = (contract, letter, n = 6) => [
  D('Contract.docx', { b: 'AGREEMENT No. BR-7' }, 'Date: 5 April 2027', 'Client: City Library. Writer: Mona Haddad.', contract, '2. The fee is AED 500 per story, AED 3,000 in total.'),
  T('Approval.txt', 'From: Director', 'To: Programme office', 'Date: 1 April 2027', '', letter),
  D('Plan.docx', { b: 'Plan of stories' }, [['No.', 'Story', 'Month'], ...Array.from({ length: n }, (_, i) => [`${i + 1}`, `Story ${'ABCDEFGH'[i]}`, ['May', 'June', 'July'][i % 3]])]),
];
folder('stories', 'sign', series('1. The Writer writes 6 stories for children.', 'I approve 6 stories by Mona Haddad.'), [[1, '6 stories', '8 stories', /8/], [0, '6 stories', '9 stories', /9|6/]]);
folder('lessons, Arabic', 'sign', [
  D('عقد مدرب.docx', { b: 'عقد مدرب رقم د-7' }, 'التاريخ: 5 أبريل 2027', 'الجهة: مركز الشاطئ. المدرب: زياد حمدان.', '1. يقدم المدرب دورة، وعدد الدروس 16 درسا.', '2. الأجر 300 درهم عن كل درس، والإجمالي 4,800 درهم.'),
  T('موافقة.txt', 'من: مدير المركز', 'التاريخ: 1 أبريل 2027', '', 'أوافق على دورة المدرب زياد حمدان بعدد 16 درسا.'),
], [[1, '16 درسا', '20 درسا', /20/], [0, '16 درسا', '18 درسا', /./]]);

// ---------- 10. The day of an event ----------

const regatta = (order, plan) => [
  D('Order.docx', { b: 'ORDER No. 44' }, 'Date: 2 October 2027', 'The Sailing Club orders 3 rescue boats from Wave Safe LLC.', order, 'The price is AED 6,000 in total, without VAT.'),
  D('Programme.docx', { b: 'PROGRAMME' }, plan, [['Time', 'What'], ['08:00', 'Boats in the water'], ['10:00', 'Start']]),
];
folder('regatta', 'sign', regatta('The regatta is on 14 November 2027.', 'Regatta, 14 November 2027'), [[1, '14 November', '21 November', /21 November 2027/]]);
folder('open day', 'sign', regatta('The boats are for the open day on 14 November 2027.', 'Open day: 14 November 2027'), [[0, '14 November', '12 November', /12 November 2027/]]);
folder('match, Arabic', 'sign', [
  D('طلب.docx', { b: 'طلب رقم 44' }, 'التاريخ: 2 أكتوبر 2027', 'يطلب نادي السلة من شركة الضوء 6 كشافات للمباراة يوم 14 نوفمبر 2027.', 'القيمة 6,000 درهم دون ضريبة.'),
  D('برنامج.docx', { b: 'برنامج المباراة' }, 'موعد المباراة: 14 نوفمبر 2027', [['الوقت', 'الفقرة'], ['17:00', 'فتح الأبواب'], ['19:00', 'بداية المباراة']]),
], [[1, '14 نوفمبر', '21 نوفمبر', /21 November 2027/]]);

// ---------- 11. A new unit price in a letter explains the offer ----------

const paint = (mail, p = '46.00', sum = '3,680.00') => [
  D('Offer.docx', { b: 'QUOTATION No. 90' }, 'Date: 2 March 2027', 'From: Colour Yard LLC. To: Green Hotel LLC.', [['Item', 'Buckets', 'Price, AED', 'Amount, AED'], ['White paint', '80', '49.00', '3,920.00'], ['Primer', '20', '30.00', '600.00'], ['Total without VAT', '', '', '4,520.00']]),
  T('Mail.txt', 'From: Colour Yard LLC', 'To: Green Hotel LLC', 'Date: 5 March 2027', '', mail),
  D('Contract.docx', { b: 'SUPPLY CONTRACT No. W-3' }, 'Date: 9 March 2027', 'Buyer: Green Hotel LLC. Supplier: Colour Yard LLC.', 'Quotation No. 90 of 2 March 2027', [['Item', 'Buckets', 'Price, AED', 'Amount, AED'], ['White paint', '80', p, sum], ['Primer', '20', '30.00', '600.00'], ['Total without VAT', '', '', '4,280.00']]),
];
folder('new price for one', 'sign', paint('We can lower the price of the white paint from AED 49 to AED 46 per bucket.'), [[2, '30.00', '32.00', /Primer|32/]]);
folder('new price for one, other words', 'sign', paint('White paint is now AED 46 a bucket instead of AED 49. The other prices stay.'), [[1, 'AED 46', 'AED 47', /4[679]/]]);

// ---------- 12. Two terms in one paper: the old one ends, the new one starts ----------

folder('old and new contract', 'sign', [
  D('Contract.docx', { b: 'LEASE No. S-3' }, 'Date: 1 March 2027', 'Landlord: Pearl Homes LLC. Tenant: Rana Books LLC.', '1. The lease starts on 1 May 2027 and ends on 30 April 2028.', '2. The rent is AED 60,000 per year.'),
  T('Letter.txt', 'From: Rana Books LLC', 'To: Pearl Homes LLC', 'Date: 20 February 2027', '', 'Our old lease ends on 30 April 2027. The new one starts on 1 May 2027.'),
], [[0, 'starts on 1 May 2027', 'starts on 1 June 2027', /1 June 2027/]]);

// ---------- 13. A price that was not taken ----------

const roof = (...l) => [
  D('Contract.docx', { b: 'CONTRACT No. RF-1' }, 'Date: 12 March 2027', 'Client: Oak Street Owners. Contractor: High Top LLC.', '1. The Contractor paints the roof.', '2. The total price is AED 31,500, without VAT.'),
  D('Minutes.docx', { b: 'MINUTES' }, 'Date: 5 March 2027', ...l),
];
folder('refused offer', 'sign', roof('High Top LLC asks AED 31,500, Low Cost LLC asks AED 27,900.', 'We do not take the offer for AED 27,900, because it has no guarantee.', 'We choose High Top LLC.'), [[0, '31,500', '33,500', /31,500|33,500/]]);
folder('first price was not accepted', 'sign', roof('The first price of High Top LLC, AED 34,000, was not accepted by the owners.', 'The owners accepted the new price of AED 31,500.'), [[1, 'new price of AED 31,500', 'new price of AED 30,500', /30,500/]]);

// ---------- 14. A signed decision allows more than the policy ----------

const ahead = (decision) => [
  D('Contract.docx', { b: 'CONTRACT No. TH-8' }, 'Date: 12 March 2027', 'Buyer: Lamp Theatre. Supplier: Velvet House LLC.', '1. The Supplier makes a curtain for AED 40,000, without VAT.', '2. The Buyer pays 50% in advance and 50% after the delivery.'),
  D('Policy.docx', { b: 'PURCHASE POLICY' }, 'An advance payment is not more than 20%. The director can allow more for one contract.'),
  ...(decision ? [D('Decision.docx', { b: 'DECISION OF THE DIRECTOR' }, 'Date: 10 March 2027', decision, 'Signed: Huda Karam, director')] : []),
];
folder('exception to the policy', 'sign', ahead('I allow an advance of 50% for the curtain contract with Velvet House LLC.'), [[2, '50%', '30%', /50%/]]);
test('no exception, no peace', async () => { const r = await go(make(ahead(null)), 'sign'); assert.ok(r.has(/50%/), r.open.join('\n')); });

// ---------- 15. A price for one unit is no total ----------

const tutor = (money) => [
  D('Contract.docx', { b: 'CONTRACT No. TU-2' }, 'Date: 12 March 2027', 'School: Olive School. Teacher: Karim Said.', '1. The Teacher gives 30 lessons.', `2. The School pays ${money}`),
  T('Mail.txt', 'From: Olive School', 'To: Karim Said', 'Date: 5 March 2027', '', 'We agreed on 30 lessons at AED 180 each.'),
];
folder('rate and total', 'sign', tutor('Dhs. 180/- for each lesson, in total Dhs. 5,400/-.'), [[0, '180/-', '190/-', /./], [0, '5,400/-', '5,700/-', /5,400/]]);
folder('fee for a month and for the year', 'sign', [
  D('Contract.docx', { b: 'CONTRACT No. GA-2' }, 'Date: 12 March 2027', 'Client: Lotus Villas. Contractor: Green Hand LLC.', '1. The Contractor keeps the gardens for 12 months from 1 April 2027.', '2. The price is AED 54,000 for the year, that is AED 4,500 a month, without VAT.'),
  D('Offer.docx', { b: 'QUOTATION No. 12' }, 'Date: 2 March 2027', 'From: Green Hand LLC. To: Lotus Villas.', 'Care of the gardens: AED 4,500 per month, without VAT.'),
], [[1, '4,500', '4,200', /4,[25]00/], [0, '54,000', '45,000', /54,000/]]);

// ---------- 16. A number of one part ----------

const book = (l) => [
  D('Contract.docx', { b: 'CONTRACT No. TR-1' }, 'Date: 12 March 2027', 'Client: Salt Museum. Translator: Dana Omar.', '1. The Translator translates a guide of 180 pages.', '2. Part 1 has 110 pages and is ready on 10 April 2027. Part 2 has 70 pages and is ready on 30 April 2027.', '3. The price is AED 40 per page, AED 7,200 in total.'),
  D('List.docx', { b: 'List of files' }, [['File', 'Pages'], ...l, ['Total', '180']]),
];
folder('parts of a guide', 'sign', book([['Rooms 1 to 4', '60'], ['Rooms 5 to 9', '50'], ['Garden', '70']]), [[0, 'guide of 180 pages', 'guide of 160 pages', /1[68]0/], [0, '7,200', '7,400', /7,200/]]);

// ---------- 17. An answer holds when only the person's own correction changed the value ----------

test('one difference is asked once, also after a correction', async () => {
  const asked = [];
  const r = await go([
    DD('Contract.docx', { b: 'CONTRACT No. GA-2' }, 'Date: 12 March 2027', 'Client: Lotus Villas. Contractor: Green Hand LLC.', '1. The Contractor keeps the gardens for 12 months from 1 April 2027.', '2. The price is AED 4,500 a month, that is AED 45,000 for the 12 months, without VAT.'),
    DD('Minutes.docx', { b: 'MINUTES' }, 'Date: 5 March 2027', 'The owners accept the offer of Green Hand LLC for the gardens at the total price of AED 52,000.'),
  ], 'sign', { pick: (q) => { asked.push(q.text); return /calculation/.test(q.text) ? 'a' : 'accept'; } });
  assert.equal(asked.length, 2, asked.join('\n'));
  assert.ok(r.copy.some((t) => t.includes('AED 54,000 for the 12 months')));
  assert.equal(r.verdict, 'send back'); // the contractor has not seen the new amount
});

// ---------- 18. The word for the currency follows the number ----------

for (const [en, ar, want] of [['AED 8', '15 درهماً', '8 دراهم'], ['AED 15', '8 دراهم', '15 درهما'], ['AED 100', '80 درهما', '100 درهم'], ['AED 1,250', '1,205 دراهم', '1,250 درهما']]) test(`${ar} -> ${want}`, async () => {
  const r = await go([DD('Contract.docx', { b: 'CONTRACT No. QR-31 / عقد رقم QR-31' }, [['English', 'العربية'], ['1. The Potter makes pots for the Cafe.', '1. يصنع الخزاف أواني للمقهى.'], [`2. The price is ${en} for each pot.`, `2. السعر ${ar} لكل إناء.`]])], 'sign', { pick: () => 'a' });
  assert.deepEqual(r.copy.filter((t) => /السعر/.test(t)), [`2. السعر ${want} لكل إناء.`]);
});

// ---------- 19. A letter about a bill speaks of the payment ----------

test('the letter speaks of the payment or of the signature', async () => {
  for (const [goal, yes, no] of [['pay', /before the payment/i, /signature/i], ['sign', /before the signature/i, /before the payment/i]]) {
    const r = await go(make(arrived(['الواصل', 'التالف', 'السليم'])), goal, { pick: (q) => q.options.find((o) => /write/i.test(o.label))?.id ?? 'self' });
    const l = r.s.letters?.[0] ?? r.s.outputs.find((o) => o.kind === 'letter');
    assert.ok(l, `${goal}: no letter`);
    const { readFile } = await import('../src/core/index.js');
    const t = (await readFile(r.desk.output(l.id))).passages.map((g) => g.text).join('\n');
    assert.match(t, yes);
    assert.doesNotMatch(t, no);
  }
});

// ---------- 20. Sums and days inside one clause ----------

const firm = (t, ...l) => D('Agreement.docx', { b: t }, 'Date: 4 March 2027', 'Client: Olive Court Owners Association', 'Contractor: Blue Ladder LLC', ...l);
folder('the parts after a colon', 'sign', [firm('AGREEMENT', '1. The Contractor paints the stairs.', '2. The price is AED 18,600: paint AED 4,100, work AED 12,000, scaffold AED 2,500. VAT of 5% comes on top.')], [[0, '4,100', '1,400', /18,600/], [0, '18,600', '16,800', /18,600|16,800/]]);
folder('the parts after a colon, Arabic', 'sign', [D('اتفاق.docx', { b: 'اتفاق صيانة' }, 'التاريخ: 4 مارس 2027', 'العميل: جمعية ملاك الزيتون', 'المقاول: السلم الأزرق ذ.م.م', '1. يدهن المقاول الدرج.', '2. السعر الإجمالي 16,000 درهم: الدهان 4,000 درهم والعمل 9,500 درهم والسقالة 2,500 درهم.')], [[0, '9,500', '5,900', /16,000/]]);
folder('one third in advance', 'sign', [firm('AGREEMENT', '1. The Contractor repairs the roof.', '2. The total price is AED 24,600, without VAT.', '3. One third (AED 8,200) is due at the start, two thirds (AED 16,400) are paid after the work.')], [[0, '8,200', '8,600', /8,200|8,600/], [0, '16,400', '14,600', /16,400|14,600/]]);
test('half of something else is not half of the price', async () => {
  for (const t of ['The deposit is half of the monthly rent, AED 2,000.', 'In the second half, AED 7,000 is paid.']) { const r = await go(make([firm('AGREEMENT', '1. The Contractor repairs the roof.', '2. The total price is AED 24,600, without VAT.', `3. ${t}`)]), 'sign'); assert.deepEqual(r.open.filter((x) => /50%|calculation/.test(x)), [], t); }
});
folder('some weeks after the work', 'sign', [firm('AGREEMENT', '1. The building work is done from 3 to 14 May 2027.', '2. The final report is ready three weeks after the building work, on 4 June 2027.', '3. The price is AED 9,000, without VAT.')], [[0, '4 June', '14 June', /4 June 2027/], [0, 'three weeks', 'five weeks', /18 June 2027/]]);
folder('the same days of another month', 'sign', [firm('AGREEMENT', '1. The Contractor washes the windows from 12 to 16 April 2027.', '2. The price is AED 3,300, without VAT.'), T('Note.txt', 'From: Olive Court\nTo: Blue Ladder\nDate: 1 March 2027\n\nThe roof is open for your people from 12 to 16 April.')], [[0, 'April', 'May', /12 to 16 April/], [1, 'April', 'August', /12 to 16 August/]]);

// ---------- 21. The same goods in two tables, a mark, a timetable, two languages in two paragraphs ----------

const lens = (n = '7 days') => [
  D('Contract.docx', { b: 'CONTRACT No. LE-3' }, 'Date: 4 March 2027', 'Buyer: Sight Clinic LLC. Supplier: Clear Glass LLC.', '1. The Supplier makes lenses at these prices, without VAT.', [['Lens', 'Price for one, AED', 'Ready after'], ['Single', '90', '2 days'], ['Double', '160', '4 days'], ['Progressive', '340', n], ['Tinted', '120', '3 days']]),
  D('Prices.docx', { b: 'PRICE LIST 2027' }, 'Clear Glass LLC', [['Type of lens', 'AED', 'Days'], ['Single', '90', '2'], ['Double', '160', '4'], ['Progressive', '340', '7'], ['Tinted', '120', '3']]),
];
folder('a column of days in two tables', 'sign', lens(), [[0, '7 days', '17 days', /17 days/], [1, '4', '8', /Double/], [0, '340', '430', /430/], [1, '160', '190', /190/]]);
folder('the plate of the truck', 'pay', [
  D('Estimate.docx', { b: 'REPAIR ESTIMATE No. R-88' }, 'Fast Brakes LLC', 'Date: 2 March 2027', 'Truck: K 51742', [['Work', 'Quantity', 'Price', 'Amount'], ['Brake pads', '4', '150.00', '600.00'], ['Brake oil', '2', '45.00', '90.00'], ['Total', '', '', '690.00']]),
  D('Invoice.docx', { b: 'INVOICE No. 5501' }, 'Fast Brakes LLC', 'Date: 9 March 2027', 'Truck K 51742, estimate R-88', [['Work', 'Quantity', 'Price', 'Amount'], ['Brake pads', '4', '150.00', '600.00'], ['Brake oil', '2', '45.00', '90.00'], ['Total', '', '', '690.00']]),
], [[1, 'K 51742', 'K 51472', /K 51472/], [1, 'R-88', 'R-86', /R-86/]]);
folder('one teacher in many rows', 'sign', [firm('AGREEMENT', '1. The Contractor gives yoga lessons of 60 minutes on Sunday and Tuesday.', '2. The price is AED 200 for each lesson, without VAT.'), D('Timetable.docx', { b: 'TIMETABLE' }, [['Day', 'Time', 'Teacher'], ['Sunday', '17:00', 'Mira Haddad'], ['Tuesday', '17:00', 'Mira Haddad'], ['Tuesday', '19:00', 'Mira Haddad']])]);
folder('one paragraph in English, one in Arabic', 'sign', [D('Order.docx', { b: 'ORDER No. 71 / طلبية رقم 71' }, 'Date: 4 March 2027', 'Buyer: Sight Clinic LLC. Supplier: Clear Glass LLC.', [['Item / الصنف', 'Quantity / الكمية', 'Price / السعر', 'Amount / المبلغ'], ['Mirror / مرآة', '6', '110.00', '660.00'], ['Total / المجموع', '', '', '660.00']], 'Delivery not later than 28 March 2027.', 'التسليم في موعد أقصاه 28 مارس 2027.', 'Payment 14 days after the invoice.', 'الدفع خلال 14 يوما من الفاتورة.')], [[0, '28 مارس', '18 مارس', /18 March 2027/], [0, '14 يوما', '45 يوما', /45 days/]]);

// ---------- 22. Numbers of things in long clauses, prices for a time, limits, days in a column ----------

folder('pages and languages of a booklet', 'sign', [firm('AGREEMENT', '1. The Contractor designs a booklet of 24 pages in three languages, with up to 60 photos of the gardens.', '2. The price is AED 9,400, without VAT.'), D('Offer.docx', { b: 'OFFER' }, 'Blue Ladder LLC', 'Date: 20 February 2027', 'For: Olive Court Owners Association', 'Booklet with 24 pages and up to 60 photos. Two rounds of corrections are free.', 'Price: AED 9,400 without VAT.')], [[0, '24 pages', '42 pages', /42/], [1, '60 photos', '80 photos', /80/]]);
folder('some free ones on top', 'sign', [firm('AGREEMENT', '1. The Contractor prints 40 posters for the fair.', '2. The price is AED 1,200, without VAT.'), T('Mail.txt', 'From: Blue Ladder\nTo: Olive Court\nDate: 1 March 2027\n\nWe print 2 more posters free of charge, so you get 42 posters.')], [[1, '42 posters', '48 posters', /48/]]);
folder('one price for an hour in both papers', 'sign', [firm('AGREEMENT', '1. The Contractor cleans the pool for AED 7,800 without VAT.', '2. Additional work is AED 150 per hour.'), T('Mail.txt', 'From: Blue Ladder\nTo: Olive Court\nDate: 1 March 2027\n\nThe pool is AED 7,800 without VAT. If you need more work, it is AED 150 for each hour.')], [[0, 'AED 150', 'AED 250', /250/]]);
folder('two different works by the hour', 'sign', [firm('AGREEMENT', '1. The Contractor cleans the pool for AED 7,800 without VAT.', '2. Diving costs AED 300 per hour.'), T('Mail.txt', 'From: Blue Ladder\nTo: Olive Court\nDate: 1 March 2027\n\nThe pool is AED 7,800 without VAT. A guard at night would be AED 190 per hour, if you want one.')]);
folder('months of support', 'sign', [firm('AGREEMENT', '1. The Contractor installs the gate for AED 5,300 without VAT.', '2. Support. The Contractor answers questions and repairs mistakes for 12 months.'), T('Mail.txt', 'From: Blue Ladder\nTo: Olive Court\nDate: 1 March 2027\n\nThe gate is AED 5,300 without VAT, with one year of support.')], [[0, '12 months', '6 months', /6 months/]]);
folder('the opening in the table and in a mail', 'sign', [firm('AGREEMENT', '1. The Contractor builds the shop in stages.', [['Stage', 'Ready by'], ['Walls', '12 August 2027'], ['Lights', '2 September 2027'], ['Opening', '3 October 2027']], '2. The price is AED 88,000, without VAT.'), T('Mail.txt', 'From: Olive Court\nTo: Blue Ladder\nDate: 1 March 2027\n\nWe have told all guests: opening on 3 October, at 18:00.')], [[0, '3 October', '13 October', /13 October/], [0, '2 September', '22 October', /before "Lights"/]]);
folder('the limit for the hotel', 'sign', [firm('AGREEMENT', '1. The Contractor trains the guards for AED 14,000 without VAT.', '2. The Client pays the hotel of the trainer, up to AED 1,900.'), D('Minutes.docx', { b: 'MINUTES OF THE BOARD' }, 'Olive Court Owners Association', 'Date: 24 February 2027', 'The board takes Blue Ladder LLC for AED 14,000 without VAT. The hotel comes on top, not more than AED 1,900.')], [[1, '1,900', '1,600', /1,600/], [0, '14,000', '41,000', /14,000/]]);
folder('an approval with VAT', 'sign', [firm('AGREEMENT', '1. The Contractor renews the lift.', '2. The price is AED 19,000 without VAT, AED 19,950 with 5% VAT.'), D('Approval.docx', { b: 'MANAGEMENT APPROVAL' }, 'Olive Court Owners Association, 1 March 2027', 'The management approves the new lift. Contractor: Blue Ladder LLC.', 'Budget: up to AED 20,000 including VAT.')], [[1, '20,000', '19,500', /19,950/]]);
folder('first party, second party and a bill', 'pay', [
  D('Contract.docx', { b: 'SERVICE CONTRACT No. 44/27' }, 'Date: 4 January 2027', 'First Party: Olive Court Owners Association', 'Second Party: Blue Ladder LLC', '1. The Second Party cleans the windows every month for AED 1,500 without VAT.'),
  D('Invoice.docx', { b: 'INVOICE No. 210' }, 'Supplier: Blue Ladder LLC', 'Customer: Olive Court Owners Association', 'Date: 31 January 2027', 'Contract: 44/27', [['Service', 'Quantity', 'Price', 'Amount'], ['Window cleaning, January 2027', '1', '1,500.00', '1,500.00'], ['VAT 5%', '', '', '75.00'], ['Total', '', '', '1,575.00']]),
], [[1, 'Blue Ladder LLC', 'Green Ladder LLC', /Green Ladder/]]);
folder('weeks from the signature and a last day', 'sign', [firm('AGREEMENT', '1. The Contractor delivers the doors within three weeks from the signature of this agreement, and not later than 25 March 2027.', '2. The price is AED 6,100, without VAT.')]);
folder('days in a column of the bill', 'pay', [
  D('Contract.docx', { b: 'HIRE CONTRACT No. 17/27' }, 'Date: 4 January 2027', 'Owner: Blue Ladder LLC', 'Hirer: Olive Court Owners Association', '1. The Owner hires out three heaters. The price is AED 40 per day for each heater, without VAT.', '2. The hire period is 9 days, from 10 January 2027 to 18 January 2027.'),
  D('Invoice.docx', { b: 'INVOICE No. 210' }, 'Blue Ladder LLC', 'To: Olive Court Owners Association', 'Date: 20 January 2027', 'Contract: 17/27', [['Item', 'Number', 'Days', 'Price per day', 'Amount'], ['Heater', '3', '9', '40.00', '1,080.00'], ['VAT 5%', '', '', '', '54.00'], ['Total', '', '', '', '1,134.00']]),
], [[0, 'is 9 days', 'is 7 days', /7 days/]]);
folder('one year without the word one', 'sign', [D('عقد.docx', { b: 'عقد صيانة' }, 'التاريخ: 4 مارس 2027', 'العميل: جمعية ملاك الزيتون', 'المقاول: السلم الأزرق ذ.م.م', '1. يصون المقاول المصاعد مقابل 12,000 درهم دون ضريبة.', '2. مدة العقد سنة تبدأ من تاريخ التوقيع.'), D('قرار.docx', { b: 'قرار مجلس الجمعية' }, 'التاريخ: 1 مارس 2027', 'قرر المجلس التعاقد مع السلم الأزرق ذ.م.م لصيانة المصاعد لمدة سنة واحدة بمبلغ 12,000 درهم دون ضريبة.')], [[0, 'مدة العقد سنة', 'مدة العقد سنتان', /2 years/], [1, 'سنة واحدة', 'ثلاث سنوات', /3 years/]]);
folder('payment days under a title', 'sign', [firm('AGREEMENT', '1. Work', 'The Contractor paints the fence for AED 4,000 without VAT.', '2. Payment', '30% (AED 1,200) at the start, the rest (AED 2,800) within 14 days after the work.'), D('Offer.docx', { b: 'OFFER' }, 'Blue Ladder LLC', 'Date: 20 February 2027', 'For: Olive Court Owners Association', 'Painting of the fence: AED 4,000 without VAT.', 'Payment: 30% at the start, balance 14 days after the work.')], [[0, '14 days', '40 days', /40 days/]]);
folder('the fee in a letter', 'sign', [firm('AGREEMENT', '1. The Contractor draws the plans of the garden.', '2. The fee is AED 12,500, without VAT.'), T('Letter.txt', 'From: Olive Court\nTo: Blue Ladder\nDate: 1 March 2027\n\nWe are glad that you draw our garden. The fee is AED 12,500 without VAT, and we pay the copies up to AED 300.')], [[1, '12,500', '15,200', /15,200/]]);
folder('not before, in two languages', 'sign', [D('Agreement.docx', { b: 'AGREEMENT / اتفاقية' }, 'Date: 4 March 2027', [['English', 'العربية'], ['1. The Contractor takes photos of the houses for AED 3,000.', '1. يصور المقاول البيوت مقابل 3,000 درهم.'], ['2. The Contractor may not show the photos before the Client agrees.', '2. لا يجوز للمقاول عرض الصور قبل موافقة العميل.']])], [[0, 'عرض الصور قبل', 'عرض الصور بعد', /before/]]);

// ---------- 23. Percents in brackets, parts by time, the day and its hours, highest numbers, the end of a month ----------

const mail = (...l) => T('Mail.txt', ['From: Blue Ladder', 'To: Olive Court', 'Date: 1 March 2027', '', ...l].join('\n'));
folder('the percent in brackets after its sum', 'sign', [firm('AGREEMENT', '1. The Contractor builds a pergola.', '2. The price is AED 12,000, without VAT. The Client pays AED 4,800 (40%) at the start and AED 7,200 (60%) after the work.')], [[0, '4,800', '8,400', /40%|4,800/], [0, '(60%)', '(50%)', /./]]);
folder('one sum now, one sum on the day', 'sign', [firm('AGREEMENT', '1. The Contractor sets up the tent.', '2. The price is AED 5,400, without VAT.', '3. AED 1,400 is paid now, and AED 4,000 on the day of the party.')], [[0, 'AED 4,000', 'AED 4,600', /5,400/], [0, 'AED 1,400', 'AED 1,040', /5,400/]]);
folder('the parts of the text and the sum at the end', 'sign', [firm('AGREEMENT', '1. The Contractor repairs the gate for AED 6,300.', '2. New lamps for the yard are AED 2,150.', '3. All together AED 8,450, without VAT.')], [[0, '8,450', '8,540', /8,450/], [0, '2,150', '2,510', /8,810|8,450/]]);
folder('a price for some hours in both papers', 'sign', [firm('AGREEMENT', '1. The Contractor brings a lift for the lamps.', '2. The price is AED 2,600 for four hours, without VAT. Each additional hour costs AED 450.'), mail('The lift is AED 2,600 for four hours, additional hour AED 450.')], [[0, 'AED 2,600', 'AED 2,900', /2,900/], [1, 'AED 450', 'AED 540', /540/]]);
folder('persons and a price each', 'sign', [firm('AGREEMENT', '1. The Contractor trains the guards for AED 9,000 without VAT.', '2. Lunch for 24 guards at AED 35 each, AED 840.')], [[0, 'AED 840', 'AED 480', /840/]]);
folder('one day and its hours', 'sign', [firm('AGREEMENT', '1. The Contractor sets up lights for AED 3,900 without VAT.', '2. Day of the work: Monday 17 May 2027, 18:00 to 23:00.'), mail('We come on Monday 17 May from 6 pm to 11 pm with two people.')], [[0, '18:00', '19:00', /19:00 to 23:00/], [0, '17 May', '18 May', /18 May/], [1, '11 pm', '10 pm', /18:00 to 22:00/]]);
folder('the programme has the day alone on a line', 'sign', [firm('AGREEMENT', '1. The Contractor lights the courtyard for AED 3,900 without VAT.', '2. When: Saturday 22 May 2027, 18:00 to 23:00.'), D('Programme.docx', { b: 'Programme of the summer evening' }, 'Saturday, 22 May 2027', [['Time', 'What'], ['18:30', 'Music'], ['21:00', 'Dinner']])], [[1, '22 May', '29 May', /29 May/]]);
folder('a highest number in both papers', 'sign', [firm('AGREEMENT', '1. The Contractor hires out a hall for up to 90 visitors for AED 3,900 without VAT.'), mail('The hall is good for up to 90 visitors.')], [[0, '90 visitors', '70 visitors', /70 visitors/]]);
folder('the last day of a month', 'sign', [firm('AGREEMENT', '1. The Contractor delivers 14 benches for AED 3,900 without VAT.', '2. The benches are delivered not later than 31 May 2027.'), mail('We deliver the benches by the end of May.')], [[0, '31 May', '30 June', /30 June/], [1, 'end of May', 'end of July', /31 July/]]);
folder('a limit of the board, stay under', 'sign', [firm('AGREEMENT', '1. The Contractor repaints the wall.', '2. The price is AED 28,000, without VAT.'), D('Decision.docx', { b: 'DECISION OF THE BOARD' }, 'Olive Court Owners Association', 'Date: 1 March 2027', 'The board approves the painting of the wall. The price must stay under AED 30,000.')], [[1, '30,000', '25,000', /25,000/]]);
folder('two warranties under one title', 'sign', [firm('AGREEMENT', '1. The Contractor installs pumps and pipes for AED 28,000 without VAT.', 'Article 2. Warranty', '36 months for the pumps, 12 months for the pipes.'), D('Offer.docx', { b: 'OFFER' }, 'Blue Ladder LLC', 'To: Olive Court Owners Association', 'Date: 1 March 2027', 'Pumps and pipes, installed: AED 28,000 without VAT.', 'Warranty: pumps 36 months, pipes 12 months.')], [[0, '36 months', '24 months', /24 months/]]);
folder('years of experience and the notice of another job', 'sign', [
  D('Work contract.docx', { b: 'EMPLOYMENT CONTRACT' }, 'Date: 4 March 2027', 'Employer: Olive Court LLC. Employee: Rana Aziz.', '1. The Employee works as a gardener for two years from 1 April 2027.', '2. The salary is AED 4,200 per month.', '3. The notice period is 60 days.'),
  T('Letter of Rana.txt', 'From: Rana Aziz\nTo: Olive Court\nDate: 1 March 2027\n\nI have 9 years of experience in gardens. My current notice is 30 days. AED 4,200 per month is fine for me.'),
], [[0, 'AED 4,200', 'AED 4,700', /4,700/]]);
folder('a timetable inside the time of the contract', 'sign', [firm('AGREEMENT', '1. The Contractor trains three groups of guards for AED 9,000 without VAT.', '2. The training starts on 3 May 2027 and ends on 21 May 2027.'), D('Groups.docx', { b: 'Groups' }, [['Group', 'Start date', 'End date'], ['A', '3 May 2027', '7 May 2027'], ['B', '10 May 2027', '14 May 2027'], ['C', '17 May 2027', '21 May 2027']])], [[0, 'starts on 3 May', 'starts on 5 May', /3 May/], [1, '21 May', '28 May', /28 May/]]);
folder('an offer of an insurance', 'sign', [firm('AGREEMENT', '1. The Contractor hires out a stage from 3 May 2027 to 21 May 2027 for AED 9,000 without VAT.', '2. The Client insures the stage for AED 60,000.'), D('Insurance quotation.docx', { b: 'Insurance quotation' }, 'Calm Bay Insurance', 'For: Olive Court Owners Association', 'Sum insured: AED 60,000', 'Period: 1 May 2027 to 31 May 2027', 'Premium: AED 410')], [[1, '31 May', '15 May', /15 May/], [1, '60,000', '40,000', /40,000/]]);
const timesheet = [
  D('Contract.docx', { b: 'SERVICE CONTRACT No. 44/27' }, 'Date: 4 January 2027', 'Client: Olive Court Owners Association', 'Contractor: Blue Ladder LLC', '1. The Contractor sends a guard for AED 300 per day, without VAT.'),
  T('Guard log.csv', 'Date,Name,Days\n2027-04-01,Sami,1\n2027-04-05,Sami,1\n2027-04-06,Sami,1\n2027-04-12,Sami,1\n2027-04-19,Sami,1\nTotal,,5'),
  D('Invoice.docx', { b: 'INVOICE No. 210' }, 'Blue Ladder LLC', 'To: Olive Court Owners Association', 'Date: 30 April 2027', 'Contract: 44/27, April 2027', [['Service', 'Days', 'Price', 'Amount'], ['Guard', '5', '300.00', '1,500.00'], ['VAT 5%', '', '', '75.00'], ['Total', '', '', '1,575.00']]),
];
folder('a log with a total and one month', 'pay', timesheet, [[1, 'Total,,5', 'Total,,6', /6/], [1, '2027-04-12', '2027-06-12', /not in the month|5/]]);
folder('a work order in Arabic', 'pay', [
  D('أمر عمل.docx', { b: 'أمر عمل رقم 31/2027' }, 'التاريخ: 4 مارس 2027', 'من: جمعية ملاك الزيتون', 'إلى: السلم الأزرق ذ.م.م', [['المادة', 'الكمية', 'سعر الوحدة', 'المجموع'], ['مصباح', '20', '45', '900'], ['لوحة إرشاد', '12', '60', '720'], ['المجموع', '', '', '1,620']]),
  D('محضر تسليم.docx', { b: 'محضر استلام' }, 'التاريخ: 9 مارس 2027', 'أمر العمل: 31/2027', 'استلمنا 20 مصباح و12 لوحات بحالة سليمة.'),
  D('فاتورة.docx', { b: 'فاتورة رقم 880' }, 'السلم الأزرق ذ.م.م', 'العميل: جمعية ملاك الزيتون', 'التاريخ: 10 مارس 2027', 'أمر العمل: 31/2027', [['المادة', 'الكمية', 'سعر الوحدة', 'المجموع'], ['مصباح', '20', '45', '900'], ['لوحة إرشاد', '12', '60', '720'], ['المجموع', '', '', '1,620']]),
], [[2, '31/2027', '13/2027', /13\/2027/], [1, '12 لوحات', '10 لوحات', /10/]]);

test('no question and no letter shows an empty value', async () => {
  const walk = (x) => { if (typeof x === 'string') assert.doesNotMatch(x, /\b(?:undefined|NaN|null)\b|\[object/); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
  // A price of a bill that the contract does not give, a number with two digits in another order, a slip with another number
  const change = (l, i, a, b) => make(l, [i, a, b]);
  const slips = [
    D('Bill.docx', { b: 'INVOICE No. 77' }, 'Supplier: Blue Ladder LLC', 'Customer: Olive Court', 'Date: 30 April 2027', 'Reference: OCO-2027-083', [['Slip', 'Litres'], ['4401', '500'], ['4406', '700'], ['Total', '1,200']], 'Price: AED 0.50 per litre. To pay: AED 600.'),
    D('Contract.docx', { b: 'CONTRACT No. OCO-2027-038' }, 'Date: 4 January 2027', 'Client: Olive Court. Contractor: Blue Ladder LLC.', '1. The Contractor brings water for AED 0.50 per litre.'),
    D('Slip 1.docx', { b: 'Delivery slip 4401' }, '3 April 2027', '500 litres'), D('Slip 2.docx', { b: 'Delivery slip 4460' }, '17 April 2027', '700 litres'),
  ];
  for (const [files, goal] of [[make(slips), 'pay'], [change(timesheet, 2, '300.00', '340.00'), 'pay']]) for (const pick of [(q) => q.suggest ?? q.options[0].id, (q) => q.options.filter((o) => o.id !== 'self').pop().id]) {
    const r = await go(files, goal, { pick });
    assert.ok(r.s.questions.length, 'there must be a question');
    walk(r.s.questions.map((q) => [q.text, q.options.map((o) => o.label), q.answer]));
    walk(r.s.fixes.map((x) => x.letter));
    walk(r.s.findings.map((f) => [f.title, f.detail, f.settled]));
  }
});

// ---------- 24. Days of the week, breaks, how often, marks of a vehicle, a mail that the bill names, "not" in one language ----------
const deal24 = (...l) => firm('AGREEMENT', ...l);
folder('lessons on two days of the week', 'sign', [deal24('1. The Contractor teaches swimming on Tuesdays and Thursdays from 15:00 to 18:30 for AED 9,000 without VAT.', '2. There is no training from 20 March 2027 to 4 April 2027.'), mail('The pool is free on Tuesday and Thursday from 15:00 to 18:30. It is closed from 20 March to 4 April.'), T('Plan.csv', 'Day,Time,Group', 'Tuesday,15:00-16:30,Juniors', 'Tuesday,16:45-18:15,Seniors', 'Thursday,15:00-16:30,Juniors')], [[0, 'Thursdays', 'Fridays', /Friday|Thursday/], [0, '18:30', '18:00', /18:00/], [0, '4 April 2027', '11 April 2027', /11 April/], [2, 'Thursday,15:00', 'Sunday,15:00', /Sunday/]]);
folder('three visits a week in Arabic', 'sign', [
  D('عقد.docx', { b: 'عقد تنظيف' }, 'التاريخ: 4 مارس 2027', 'العميل: مكتبة النخيل', 'المقاول: شركة السلم الأزرق ذ.م.م', '1. ينظف عمال المقاول القاعات أربعة أيام في الأسبوع.', '2. الأجر الشهري 3,900 درهم دون الضريبة.'),
  D('عرض.docx', { b: 'عرض سعر' }, 'شركة السلم الأزرق ذ.م.م', 'التاريخ: 1 مارس 2027', 'إلى مكتبة النخيل', 'ننظف القاعات أربعة أيام في الأسبوع مقابل 3,900 درهم في الشهر دون الضريبة.'),
  D('موافقة.docx', { b: 'موافقة الإدارة' }, 'مكتبة النخيل', 'التاريخ: 2 مارس 2027', 'نوافق على عقد التنظيف مع شركة السلم الأزرق. لا يتجاوز الأجر الشهري 4,000 درهم.'),
], [[0, 'أربعة أيام', 'خمسة أيام', /خمسة أيام/], [2, '4,000', '3,500', /3,500/]]);
folder('minutes of a talk', 'sign', [deal24('1. The Contractor gives a workshop of 90 minutes with a break of 20 minutes for AED 3,900 without VAT.'), mail('The workshop takes 90 minutes, and the break takes 20 minutes.')], [[0, '90 minutes', '80 minutes', /80 minutes/], [1, '20 minutes', '25 minutes', /25 minutes/]]);
folder('a used forklift and its report', 'sign', [
  D('Sale.docx', { b: 'SALES CONTRACT' }, 'Date: 4 March 2027', 'Seller: Blue Ladder LLC', 'Buyer: Olive Court LLC', '1. The Seller sells a forklift, model 2021, serial number FL8K-20931-C, for AED 41,000 without VAT.'),
  D('Report.docx', { b: 'INSPECTION REPORT' }, 'Date: 1 March 2027', [['Item', 'Result'], ['Machine', 'Forklift'], ['Model', '2021'], ['Serial number', 'FL8K-20931-C'], ['Brakes', 'Good']]),
], [[0, '20931', '20913', /20913/], [0, 'model 2021', 'model 2019', /2019/]]);
folder('a bill that names the mail of the customer', 'pay', [
  D('Order.docx', { b: 'ORDER No. 318' }, 'Date: 4 March 2027', 'Buyer: Olive Court LLC', 'Supplier: Blue Ladder LLC', [['Item', 'Quantity', 'Price', 'Amount'], ['Paper lanterns', '40', '25', '1,000'], ['Candles', '90', '4', '360'], ['Total without VAT', '', '', '1,360']]),
  T('Mail.txt', 'From: Olive Court\nTo: Blue Ladder\nDate: 9 March 2027\n\nWe need 52 paper lanterns. The candles stay as they are.'),
  D('Bill.docx', { b: 'INVOICE No. 71' }, 'Blue Ladder LLC', 'To: Olive Court LLC', 'Date: 20 March 2027', 'Order 318 and your message of 9 March 2027', [['Item', 'Quantity', 'Price', 'Amount'], ['Paper lanterns', '52', '25', '1,300'], ['Candles', '90', '4', '360'], ['Net', '', '', '1,660'], ['VAT 5%', '', '', '83'], ['Total', '', '', '1,743']]),
], [[1, '52 paper', '46 paper', /lanterns/i], [2, 'message of 9 March', 'message of 6 March', /lanterns/i]]);
folder('a main sentence with "not" in one language only', 'sign', [
  D('Contract.docx', { b: 'CONTRACT / عقد' }, 'Date: 4 March 2027 / التاريخ: 4 مارس 2027', [['English', 'العربية'], ['1. Blue Ladder LLC (the "Contractor") paints the hall for Olive Court LLC (the "Client") for AED 3,900 without VAT.', '1. يدهن السلم الأزرق ذ.م.م ("المقاول") القاعة لصالح أوليف كورت ذ.م.م ("العميل") مقابل 3,900 درهم دون الضريبة.'], ['2. The Contractor does not use the lift.', '2. لا يستخدم المقاول المصعد.'], ['3. The Client opens the door every morning.', '3. يفتح العميل الباب كل صباح.'], ['4. If the paint is not dry, the Contractor waits one day.', '4. إذا بقي الطلاء رطبا ينتظر المقاول يوما واحدا.'], ['5. The brushes are not included.', '5. الفرش غير مشمولة.']]),
], [[0, 'لا يستخدم المقاول', 'يستخدم المقاول', /not/], [0, 'does not use', 'uses', /not/], [0, 'غير مشمولة', 'مشمولة', /not/]]);
folder('hours times the price in one sentence', 'sign', [deal24('1. The Contractor plays music in the garden. The price is AED 260 per hour.', '2. For 15 hours a month this is AED 3,900 per month, without VAT.', '3. The agreement runs from 1 April 2027 to 30 September 2027.')], [[0, 'AED 3,900', 'AED 3,600', /3,600/], [0, 'AED 260', 'AED 290', /3,900/]]);
folder('a yearly contract that is renewed', 'sign', [deal24('1. The Contractor looks after two lifts for AED 3,900 without VAT.', '2. The agreement runs from 1 March 2027 to 31 August 2027. It is renewed for one year if both sides wish so.')]);
folder('the sum that is paid is the price', 'sign', [
  deal24('1. The Contractor sends 3 cooks for two days. A cook costs AED 400 per day, in total AED 2,400.', '2. The oven is rented for AED 900.', '3. The Client pays AED 3,300 within 14 days after the bill, without VAT.'),
  D('Offer.docx', { b: 'OFFER 12' }, 'Blue Ladder LLC', 'Date: 1 March 2027', 'To: Olive Court Owners Association', [['Service', 'Quantity', 'Days', 'Price per day', 'Amount'], ['Cooks', '3', '2', '400', '2,400'], ['Oven', '1', '2', '450', '900'], ['Total without VAT', '', '', '', '3,300']]),
], [[0, 'AED 3,300', 'AED 3,800', /3,800/], [0, '3 cooks', '4 cooks', /4|3/]]);
folder('works of a list and their insurance', 'sign', [deal24('1. The Contractor carries three carpets to Sharjah for AED 3,900 without VAT.', '2. The carpets are insured for AED 47,000.'), T('Carpets.csv', 'No,Carpet,Insured value AED', '1,Tabriz,21000', '2,Kashan,17000', '3,Nain,9000')], [[0, 'AED 47,000', 'AED 41,000', /41,000/], [1, '17000', '11000', /41,000/]]);
folder('a share of the price in a row of the bill', 'pay', [deal24('1. The Contractor builds a pergola for AED 26,000 without VAT.', '2. 30% is paid at the signature and 70% after the work.'), D('Bill.docx', { b: 'INVOICE No. 5' }, 'Blue Ladder LLC', 'To: Olive Court Owners Association', 'Date: 9 April 2027', 'Payment after the work', [['Description', 'Amount'], ['70% of AED 26,000', 'AED 18,200.00'], ['VAT 5%', 'AED 910.00'], ['Total', 'AED 19,110.00']])], [[1, '70% of', '80% of', /20,800|80%/]]);
folder('days counted from hour to hour', 'sign', [deal24('1. The Contractor hires out a crane from 14 May 2027, 07:00 to 17 May 2027, 07:00 (3 days) for AED 3,900 without VAT.')], [[0, '(3 days)', '(5 days)', /5 days/]]);
folder('a monthly salary in parts', 'sign', [
  D('Work contract.docx', { b: 'EMPLOYMENT CONTRACT' }, 'Date: 4 March 2027', 'Employer: Olive Court LLC. Employee: Rana Aziz.', '1. The Employee works as a gardener for two years from 1 April 2027.', '2. Per month: basic salary AED 3,100, housing AED 1,200, transport AED 400. Together AED 4,700.', '3. The Employee works 48 hours a week.'),
  D('Offer letter.docx', { b: 'JOB OFFER' }, 'Olive Court LLC', '1 March 2027', 'Dear Rana Aziz,', 'We offer you the position of gardener from 1 April 2027 for two years.', 'Salary: AED 4,700 per month in all. You work 48 hours a week.'),
], [[0, 'AED 4,700', 'AED 4,100', /4,100/], [0, '48 hours', '54 hours', /54/], [1, '1 April 2027', '1 May 2027', /May/]]);
const levant = (m, ...more) => [
  D('عقد.docx', { b: 'عقد تدريب' }, 'التاريخ: 11 آذار 2027', 'العميل: مكتبة النخيل', 'المقاول: شركة السلم الأزرق ذ.م.م', '1. ينفذ المقاول الدورة من 5 نيسان 2027 إلى 30 أيلول 2027.', '2. القيمة 3,900 درهم دون الضريبة.'),
  T('موافقة.txt', 'مكتبة النخيل', '8 آذار 2027', '', 'أوافق على الدورة مع شركة السلم الأزرق بقيمة 3,900 درهم دون الضريبة.', `تبدأ الدورة يوم 5 نيسان 2027، وآخر لقاء يوم 28 أيلول 2027.${m}`, ...more),
];
folder('the names of the months in Syria and Iraq are dates, not numbers of things', 'sign', levant(''), [[1, '5 نيسان', '9 نيسان', /April/], [1, '3,900', '3,600', /3,600/]]);
folder('a bill for the month Tammuz', 'pay', [
  D('عقد.docx', { b: 'عقد صيانة رقم 31/2027' }, 'التاريخ: 11 آذار 2027', 'العميل: مكتبة النخيل', 'المقاول: شركة السلم الأزرق ذ.م.م', '1. مدة العقد من 1 نيسان 2027 إلى 31 كانون الأول 2027.', '2. الأجر الشهري 3,900 درهم دون الضريبة.'),
  D('فاتورة.docx', { b: 'فاتورة رقم 880' }, 'شركة السلم الأزرق ذ.م.م', 'العميل: مكتبة النخيل', 'التاريخ: 31 تموز 2027', 'العقد رقم 31/2027', [['الوصف', 'المبلغ'], ['صيانة شهر تموز 2027', '3,900.00'], ['ضريبة القيمة المضافة 5%', '195.00'], ['المجموع', '4,095.00']]),
], [[1, '3,900.00', '3,600.00', /3,795/], [1, '31/2027', '13/2027', /13\/2027/]]);

// 25. "for the interpreter" after a sum: the price of one when the paper counts several, the whole price when it speaks of the project
const people = (price, rate, who = 'نطلب 6 مترجمين يوم 20 فبراير 2027.') => {
  const n = (x) => x.toLocaleString('en-US'); const t = rate * 6 + 1400;
  return [DD('طلب.docx', { b: 'أمر شراء رقم CE-9' }, 'التاريخ: 4 فبراير 2027', 'من مكتبة النخيل إلى شركة السلم الأزرق ذ.م.م', `1. ${who}`, `2. ${price}`, '3. مقصورة واحدة ليومين بسعر 700 درهم في اليوم.'),
    DD('فاتورة.docx', { b: 'فاتورة رقم 71' }, 'شركة السلم الأزرق ذ.م.م', 'إلى: مكتبة النخيل', 'التاريخ: 24 فبراير 2027', 'أمر الشراء رقم CE-9', [['البيان', 'العدد', 'السعر', 'المبلغ'], ['مترجم', '6', n(rate), n(rate * 6)], ['مقصورة، يوم', '2', '700', '1,400'], ['المجموع', '', '', n(t)], ['ضريبة 5%', '', '', n(t * 0.05)], ['المبلغ المستحق', '', '', n(t * 1.05)]])];
};
test('25. a price for one person in Arabic is not the total of the order', async () => {
  for (const who of [undefined, 'نطلب ستة مترجمين يوم 20 فبراير 2027.']) for (const p of ['السعر 1,600 درهم للمترجم.', 'السعر 1,600 درهم للمترجم، دون الضريبة.', 'السعر 1,600 درهم لكل مترجم دون الضريبة.', 'سعر المترجم 1,600 درهم.', 'بسعر 1,600 درهم للمترجم.']) {
    const same = await go(people(p, 1600, who), 'pay');
    assert.deepEqual(same.open, [], p); assert.equal(same.verdict, 'ready', p);
    const more = await go(people(p, 1700, who), 'pay');
    assert.equal(more.verdict, 'not ready', p); assert.ok(more.open.length === 1 && /1,600.*1,700/.test(more.open[0]), `${p} ${more.open.join(' / ')}`);
  }
});
test('25. a price that was not compared is named, not passed over', async () => {
  const r = await go(people('السعر هو 1,600 درهم للمترجم.', 1700), 'pay');
  assert.ok(r.verdict !== 'ready' || r.not.some((x) => /1 price in the invoice 71 was not compared/.test(x)));
});
test('25. the price for the whole project stays the total', async () => {
  for (const l of ['السعر 9,600 درهم للمشروع.', 'السعر 9,600 درهم للدورة.', 'السعر 9,600 درهم للمقاول.']) {
    const files = (t) => [DD('عقد.docx', { b: 'عقد رقم 5' }, 'العميل: مكتبة النخيل', 'المقاول: شركة السلم الأزرق ذ.م.م', '1. ينفذ المقاول 3 دورات في 2027.', `2. ${l}`), TT('عرض.txt', `شركة السلم الأزرق ذ.م.م\nعرض سعر\nالمجموع ${t} درهم`)];
    assert.equal((await go(files('9,600'))).verdict, 'ready', l);
    assert.match((await go(files('9,900'))).open.join(), /9,600.*9,900/, l);
  }
});

// 26. A price list with a price for few pieces and a price for many: the bill must take the price of its own number
folder('two prices for one thing, the bill has many', 'pay', [
  D('Agreement.docx', { b: 'SUPPLY AGREEMENT LN-6' }, 'Date: 2 March 2027', 'Buyer: Olive Court LLC', 'Supplier: Blue Ladder LLC', 'Prices in AED without VAT:', [['Goods', 'Normal price', 'Price for 800 pieces and more in a month'], ['Bath towel', '14.00', '12.50'], ['Hand towel', '6.00', '6.00']]),
  D('Invoice.docx', { b: 'INVOICE 3307' }, 'Blue Ladder LLC', 'To: Olive Court LLC', 'Date: 1 May 2027', 'Agreement LN-6', [['Goods', 'Quantity', 'Price', 'Amount'], ['Bath towel', '900', '12.50', '11,250.00'], ['Hand towel', '300', '6.00', '1,800.00'], ['Net', '', '', '13,050.00'], ['VAT 5%', '', '', '652.50'], ['To pay', '', '', '13,702.50']]),
]);
test('26. two prices for one thing: a price of the wrong column or of no column is an open point', async () => {
  const n = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2 });
  const con = { en: DD('Agreement.docx', { b: 'SUPPLY AGREEMENT LN-6' }, 'Date: 2 March 2027', 'Buyer: Olive Court LLC', 'Supplier: Blue Ladder LLC', 'Prices in AED without VAT:', [['Goods', 'Normal price', 'Price for 800 pieces and more in a month'], ['Bath towel', '14.00', '12.50'], ['Hand towel', '6.00', '6.00']]),
    ar: DD('اتفاقية.docx', { b: 'اتفاقية توريد رقم LN-6' }, 'التاريخ: 2 مارس 2027', 'المشتري: مكتبة النخيل', 'المورد: شركة السلم الأزرق ذ.م.م', 'الأسعار بالدرهم دون الضريبة:', [['الصنف', 'السعر العادي', 'السعر عند طلب 800 قطعة أو أكثر في الشهر'], ['منشفة حمام', '14.00', '12.50'], ['منشفة يد', '6.00', '6.00']]) };
  const bill = (lang, p) => { const t = p * 900 + 1800; const v = [n(t), n(t * 0.05), n(t * 1.05)];
    return lang === 'en' ? DD('Invoice.docx', { b: 'INVOICE 3307' }, 'Blue Ladder LLC', 'To: Olive Court LLC', 'Date: 1 May 2027', 'Agreement LN-6', [['Goods', 'Quantity', 'Price', 'Amount'], ['Bath towel', '900', n(p), n(p * 900)], ['Hand towel', '300', '6.00', '1,800.00'], ['Net', '', '', v[0]], ['VAT 5%', '', '', v[1]], ['To pay', '', '', v[2]]])
      : DD('فاتورة.docx', { b: 'فاتورة رقم 3307' }, 'شركة السلم الأزرق ذ.م.م', 'إلى: مكتبة النخيل', 'التاريخ: 1 مايو 2027', 'الاتفاقية رقم LN-6', [['الصنف', 'الكمية', 'السعر', 'المبلغ'], ['منشفة حمام', '900', n(p), n(p * 900)], ['منشفة يد', '300', '6.00', '1,800.00'], ['المجموع', '', '', v[0]], ['ضريبة 5%', '', '', v[1]], ['المبلغ المستحق', '', '', v[2]]]); };
  for (const lang of ['en', 'ar']) {
    const same = await go([con[lang], bill(lang, 12.5)], 'pay'); assert.deepEqual(same.open, [], lang); assert.equal(same.verdict, 'ready', lang);
    for (const p of [14, 15.5]) { const r = await go([con[lang], bill(lang, p)], 'pay'); assert.equal(r.verdict, 'not ready', `${lang} ${p}`); assert.ok(r.open.some((x) => x.includes(n(p)) && x.includes('12.50')), `${lang} ${p}: ${r.open.join(' / ')}`); }
  }
});

// 27. A short name in the bill and the same name with its condition in the contract are one row, and its price is compared
for (const [contractRow, billRow] of [['Night work after 22:00 on site', 'Night work'], ['Waiting time over 30 minutes at the port', 'Waiting time'], ['Overtime outside the working hours', 'Overtime'], ['Cleaning before the opening', 'Cleaning']]) {
  folder(`"${billRow}" and "${contractRow}"`, 'pay', [
    D('Contract.docx', { b: 'HIRE CONTRACT TR-5' }, 'Date: 2 March 2027', 'Client: Olive Court LLC', 'Contractor: Blue Ladder LLC', [['Service', 'Unit', 'Rate, AED'], ['Truck with driver', 'day', '900'], [contractRow, 'hour', '110'], ['Permit for the port', 'once', '260']]),
    D('Invoice.docx', { b: 'INVOICE 640' }, 'Blue Ladder LLC', 'To: Olive Court LLC', 'Date: 1 April 2027', 'Contract TR-5', [['Service', 'Qty', 'Rate, AED', 'Amount, AED'], ['Truck with driver', '8', '900', '7,200'], [billRow, '5', '110', '550'], ['Net', '', '', '7,750'], ['VAT 5%', '', '', '387.50'], ['Total', '', '', '8,137.50']]),
  ], [[0, '110', '130', /130/]]);
  test(`"${billRow}" is not called missing in the contract`, async () => {
    const r = await go([DD('Contract.docx', { b: 'HIRE CONTRACT TR-5' }, 'Date: 2 March 2027', 'Client: Olive Court LLC', 'Contractor: Blue Ladder LLC', [['Service', 'Unit', 'Rate, AED'], ['Truck with driver', 'day', '900'], [contractRow, 'hour', '110'], ['Permit for the port', 'once', '260']]),
      DD('Invoice.docx', { b: 'INVOICE 640' }, 'Blue Ladder LLC', 'To: Olive Court LLC', 'Date: 1 April 2027', 'Contract TR-5', [['Service', 'Qty', 'Rate, AED', 'Amount, AED'], ['Truck with driver', '8', '900', '7,200'], [billRow, '5', '110', '550'], ['Net', '', '', '7,750'], ['VAT 5%', '', '', '387.50'], ['Total', '', '', '8,137.50']])], 'pay');
    assert.deepEqual(r.s.sheet.notes.map((x) => x.title), []);
  });
}
