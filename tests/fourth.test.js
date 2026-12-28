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
