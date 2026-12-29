// Repairs after the first run on the second held-out set. Small folders with other offices, words and shapes than the ones that showed the problem.
// folder(name, goal, files, wrong): the folder is ready as it stands, and every wrong value of the list makes an open point.
// wrong: [number of the file, old text, new text, words of the open point]. A file is D (paper), T (text) or X (workbook with several sheets).
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D as DD, T as TT } from './desk.js';
import { esc } from './helpers.js';
import { makeZip } from '../src/core/zip.js';

const D = (n, ...p) => ({ n, p });
const T = (n, ...l) => ({ n, l });
const X = (n, sheets) => ({ n, x: sheets });
// A workbook: { 'name of the sheet': rows }
async function book(name, sheets) {
  const names = Object.keys(sheets);
  const cell = (v, r, c) => { const ref = String.fromCharCode(65 + c) + (r + 1); return v === '' ? '' : /^-?\d+(?:\.\d+)?$/.test(v) ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`; };
  const files = {
    '_rels/.rels': '<Relationships><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`,
  };
  names.forEach((n, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheets[n].map((row, r) => `<row r="${r + 1}">${row.map((v, c) => cell(v, r, c)).join('')}</row>`).join('')}</sheetData></worksheet>`; });
  return { name, bytes: await makeZip(Object.entries(files)) };
}
const swap = (x, a, b) => (typeof a !== 'string' && JSON.stringify(x) === JSON.stringify(a) ? b : typeof x === 'string' && typeof a === 'string' ? x.split(a).join(b) : Array.isArray(x) ? x.map((y) => swap(y, a, b)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, swap(v, a, b)])) : x);
const make = (files, w = null) => files.map((f0, i) => {
  const f = w && w[0] === i && w[1] === null ? w[2] : f0; // the whole paper in another version
  const l = f.p ?? f.l ?? f.x;
  const v = w && w[0] === i && w[1] !== null ? swap(l, w[1], w[2]) : l;
  if (w && w[0] === i && w[1] !== null) assert.notDeepEqual(v, l, `"${w[1]}" does not stand in ${f.n}`);
  return f.p ? DD(f.n, ...v) : f.x ? book(f.n, v) : TT(f.n, v.join('\n'));
});
function folder(name, goal, files, wrong = [], more = {}) {
  test(`${name}: ready`, async () => {
    const r = await go(make(files), goal);
    assert.deepEqual(r.open, []);
    assert.equal(r.verdict, 'ready');
    if (more.good) assert.ok(r.s.sheet.checked.some((x) => more.good.test(`${x.title} ${x.detail}`)), r.s.sheet.checked.map((x) => x.title).join('\n'));
    if (more.not) assert.ok(r.not.some((x) => more.not.test(x)), r.not.join('\n'));
    if (more.never) assert.ok(![...r.not, r.text, ...r.s.sheet.checked.map((x) => `${x.title} ${x.detail}`)].some((x) => more.never.test(x)));
  });
  for (const w of wrong) test(`${name}: ${w[1] ?? 'the paper'} -> ${w[1] === null ? 'with a fault' : w[2] || 'nothing'}`, async () => {
    const r = await go(make(files, w), goal);
    assert.equal(r.verdict, 'not ready');
    assert.ok(r.has(w[3] ?? /./), r.open.join('\n') || 'no open point');
    if (w[4]) assert.equal(r.open.length, w[4], r.open.join('\n'));
  });
}

// ---------- 1. The rule about the number of offers, and a delivery before the order ----------

const RULES = D('Buying rules.docx', { b: 'How we buy at Cedar Clinic' }, 'Amounts are without VAT.', [['Amount (AED)', 'Offers needed', 'Who may sign'], ['up to 3,000', '1 written offer', 'Store keeper'], ['3,001 to 20,000', '2 written offers', 'Office manager'], ['over 20,000', '3 written offers', 'Medical director']], 'A letter that says "we cannot offer" counts as an offer.');
const beds = (date = '12 April 2027', deliver = '3 May 2027') => D('CC-88 beds.docx', { b: 'Cedar Clinic' }, 'Purchase order CC-88', `${date}`, 'To Halden Medical LLC, as in your offer H-19:', [['Item', 'Price each (AED)', 'How many', 'Cost (AED)'], ['Examination bed', '2,400', '10', '24,000'], ['Total before VAT', '', '', '24,000']], `Delivery on ${deliver} to the store room.`, 'Signed by the Medical director:');
const offer = (n, firm, no, price, sum) => D(n, { b: firm }, `Offer ${no}, 2 April 2027`, 'For Cedar Clinic', [['Item', 'Unit price', 'Qty', 'Amount'], ['Examination bed', price, '10', sum], ['Total without VAT', '', '', `AED ${sum}`]]);
const three = [RULES, beds(), offer('Halden offer.docx', 'Halden Medical LLC', 'H-19', '2,400', '24,000'), offer('Mirra offer.docx', 'Mirra Trading LLC', 'M-7', '2,550', '25,500')];
folder('three offers, one says no', 'sign', [...three, T('Rawda answer.txt', 'From: sales@rawda.example', 'To: store@cedar.example', 'Subject: examination beds', 'Dear team,', 'thank you for asking. We cannot offer these beds this year.', 'Rawda Medical')], [
  [4, 'We cannot offer these beds this year.', 'We will answer after the holidays.', /asks for 3 quotations/],
  [1, '3 May 2027', '3 March 2027', /before the date/],
], { good: /3 quotations.*answer/ });
test('two offers for a price that needs three', async () => {
  const r = await go(make(three));
  assert.ok(r.has(/asks for 3 quotations, and the folder has 2/), r.open.join('\n'));
});
const LAWH = D('قواعد الشراء.docx', { b: 'قواعد الشراء في مركز السنابل' }, 'المبالغ دون ضريبة القيمة المضافة.', [['قيمة الشراء (درهم)', 'عدد العروض', 'من يوقع الأمر'], ['حتى 5,000', '1', 'أمين المخزن'], ['من 5,001 إلى 30,000', '3', 'مدير المركز']]);
const arOrder = D('أمر شراء 61.docx', { b: 'أمر شراء رقم 61' }, 'التاريخ: 4 أبريل 2027', 'المورد: مؤسسة الرحيق للأثاث', [['الصنف', 'العدد', 'سعر الوحدة', 'المبلغ'], ['طاولة دراسة', '20', '450.00', '9,000.00'], ['المجموع دون ضريبة', '', '', '9,000.00']], 'التسليم في 2 مايو 2027.', 'مدير المركز:');
const arOffer = (n, firm, no, price, sum) => D(n, { b: `عرض سعر رقم ${no}` }, `المورد: ${firm}`, 'التاريخ: 20 مارس 2027', [['الصنف', 'العدد', 'سعر الوحدة', 'المبلغ'], ['طاولة دراسة', '20', price, sum], ['المجموع دون ضريبة', '', '', sum]]);
folder('three offers in Arabic', 'sign', [LAWH, arOrder, arOffer('عرض الرحيق.docx', 'مؤسسة الرحيق للأثاث', '118', '450.00', '9,000.00'), arOffer('عرض المدار.docx', 'مؤسسة المدار التجارية', '77', '480.00', '9,600.00'), arOffer('عرض السواري.docx', 'مؤسسة السواري', '12', '495.00', '9,900.00')], [
  [1, '2 مايو 2027', '2 مارس 2027', /before the date/]]);
folder('works complete before they start', 'sign', [
  D('Painting contract.docx', { b: 'CONTRACT No. P-14' }, 'Date: 2 June 2027', 'between Cedar Clinic LLC (the "Client") and Bright Wall LLC (the "Contractor")', '1. The Contractor paints ten rooms for AED 14,000, without VAT.', '2. The work starts on 1 September 2027.', '3. The work is completed by 30 September 2027.', '4. The Client pays 30 days after the invoice.'),
  T('mail.txt', 'From: works@brightwall.example', 'To: office@cedar.example', 'Subject: contract P-14', 'We can paint the ten rooms for AED 14,000, without VAT.'),
], [[0, '30 September 2027', '30 June 2027', /complete on 30 June 2027, before its start/]]);

// ---------- 2. Lists of people: blocks beside each other, no headings, a few names only ----------

const N = ['Aya Haddad', 'Bram Okafor', 'Carla Nunes', 'Dina Farouk', 'Emil Novak', 'Farah Saleh', 'Goran Ilic', 'Huda Mansour', 'Ivan Petrov', 'Jana Weiss', 'Karim Aziz', 'Lina Costa'];
const trip = (text) => D('Order T-5.docx', { b: 'ORDER No. T-5' }, 'Date: 1 March 2027', 'Reed School orders a boat trip from Marina Boats LLC for 20 March 2027.', text, 'The price is AED 1,800 in total, without VAT.');
folder('names in two blocks', 'sign', [trip('The trip is for 12 guests. Their names are in the guest list.'), D('Guest list.docx', { b: 'Guest list, order T-5' }, [['No', 'Name', 'No', 'Name'], ...N.slice(0, 6).map((n, i) => [`${i + 1}`, n, `${i + 7}`, N[i + 6]])])], [[0, '12 guests', '14 guests', /12 names/, 1], [1, 'Lina Costa', '', /11 names/, 1]]);
folder('names in two blocks, Arabic', 'sign', [
  D('طلب رحلة.docx', { b: 'طلب رقم 5/ر' }, 'التاريخ: 1 مارس 2027', 'تطلب مدرسة القصب من شركة مراسي للقوارب رحلة بحرية يوم 20 مارس 2027 لعدد 7 ضيوف حسب كشف الضيوف.', 'القيمة الإجمالية 1,800 درهم دون ضريبة.'),
  D('كشف الضيوف.docx', { b: 'كشف الضيوف' }, [['م', 'الاسم', 'م', 'الاسم'], ['1', 'عمر خليل حداد', '5', 'ليث محمود زيدان'], ['2', 'سامي نبيل عيسى', '6', 'كريم جابر نصار'], ['3', 'هاني رشيد قاسم', '7', 'نادر فؤاد سالم'], ['4', 'وليد عادل منصور', '', '']]),
], [[0, '7 ضيوف', '9 ضيوف', /7 names/, 1]]);
folder('two tables without headings', 'sign', [trip('The trip is for twelve (12) persons, see Annex 1.'), D('Annex 1.docx', { b: 'Annex 1 to order T-5: persons on board' }, 'Boat 1', N.slice(0, 7).map((n, i) => [`${i + 1}`, n, 'guest', `${70010 + i * 3}`]), 'Boat 2', N.slice(7).map((n, i) => [`${i + 8}`, n, 'guest', `${70110 + i * 3}`]))], [[0, 'twelve (12)', 'eleven (11)', /12 names/, 1]]);
const sheets = (more = {}) => X('Who comes.xlsx', { Pupils: [['No', 'Name', 'Class', 'Remark'], ...N.slice(0, 9).map((n, i) => [`${i + 1}`, n, '5B', i === 3 ? 'not going, moved away' : '']), ['Pupils going', '', '8', '']], Staff: [['No', 'Name', 'Role'], ['1', 'Ms Varga', 'teacher'], ['2', 'Mr Osei', 'nurse']], Allergies: [['Name', 'No'], ['Bram Okafor', 'nuts'], ['Emil Novak', 'milk']], ...more });
folder('three sheets', 'sign', [trip('The trip is for 8 pupils and 2 members of staff. The names are in our file.'), sheets()], [
  [0, '8 pupils', '9 pupils', /"Pupils" has 8 names/, 1], [0, '2 members', '3 members', /"Staff" has 2 names/, 1]]);
test('a name in the list of allergies that no other list has', async () => {
  const r = await go(make([trip('The trip is for 8 pupils and 2 members of staff. The names are in our file.'), sheets({ Allergies: [['Name', 'No'], ['Bram Okafor', 'nuts'], ['Oskar Lund', 'milk']] })]));
  assert.ok(r.has(/"Oskar Lund" is in the list "Allergies" and not in the list "Pupils"/), r.open.join('\n'));
  assert.equal(r.open.length, 1, r.open.join('\n'));
});
test('the list counts its own names wrongly', async () => {
  const r = await go(make([trip('The trip is for 8 pupils and 2 members of staff. The names are in our file.'), sheets({ Pupils: [['No', 'Name', 'Class', 'Remark'], ...N.slice(0, 8).map((n, i) => [`${i + 1}`, n, '5B', '']), ['Pupils going', '', '7', '']] })]));
  assert.ok(r.has(/Pupils going: 7.*has 8 names/), r.open.join('\n'));
});
folder('drivers of a crew', 'sign', [trip('The trip is for 12 people. Their names are in the crew list.'), D('Crew list.docx', { b: 'Crew list' }, [['No', 'Name'], ...N.map((n, i) => [`${i + 1}`, n])], 'Drivers of the vans', [['Name', 'Licence'], ['Karim Aziz', 'yes'], ['Jana Weiss', 'yes']])], [[0, '12 people', '10 people', /12 names/, 1]]);
folder('replaced people', 'sign', [trip('The trip is for 5 persons, as in the list.'), D('List.docx', { b: 'List of persons' }, [['No', 'Name', 'Remark'], ['1', 'Aya Haddad', ''], ['2', 'Bram Okafor', 'replaced by Lina Costa'], ['3', 'Carla Nunes', ''], ['4', 'Dina Farouk', ''], ['5', 'Emil Novak', ''], ['6', 'Lina Costa', 'instead of Bram Okafor']])], [[0, '5 persons', '6 persons', /5 names/, 1]]);

// ---------- 3. Offers of other suppliers, by e-mail, as a sheet, in another currency ----------

const PUMPS = [['Item', 'Qty', 'Rate', 'Sum (AED)'], ['Garden pump', '6', '1,150.00', '6,900.00'], ['Hose reel', '10', '85.00', '850.00'], ['Total without VAT', '', '', '7,750.00']];
const pumpOrder = D('LO-33 pumps.docx', { b: 'Willow Park Management' }, 'Purchase order LO-33', '10 May 2027', 'Supplier: Finch Garden Supplies LLC', 'Your offer: FG-208', PUMPS, 'Delivery: within 2 weeks after this order.', 'Payment: 25% in advance, the rest 30 days after delivery.');
const finch = D('Finch FG-208.docx', { b: 'Finch Garden Supplies LLC' }, 'Offer FG-208, 3 May 2027', 'For Willow Park Management', PUMPS, 'Delivery within 2 weeks after the order. 25% in advance, the rest 30 days after delivery.');
const heronMail = T('mail from heron.txt', 'From: sales@heron-pumps.example', 'To: office@willowpark.example', 'Date: 4 May 2027', 'Subject: our offer HP/27/61', 'Hello,', 'our prices without VAT:', 'Garden pump: 6 pieces, 1,240.00 each', 'Hose reel: 10 pieces, 79.00 each', 'Sum without VAT: AED 8,230.00', 'We deliver in 5 weeks. 40% in advance.', 'Heron Pumps FZE');
const plover = X('Teal offer 5512.xlsx', { Offer: [['Teal Outdoor Trading LLC', '', '', ''], ['Offer no.', '5512', '', ''], ['Date', '05/05/2027', '', ''], ['Item', 'Qty', 'Unit AED', 'Line AED'], ['Garden pump', '6', '1210', '7260'], ['Hose reel', '10', '92', '920'], ['Total without VAT', '', '', '8180'], ['Delivery', '3 weeks', '', '']] });
folder('offers of suppliers that were not chosen', 'sign', [pumpOrder, finch, heronMail, plover], [
  [1, '1,150.00', '1,105.00', /1,150|6,900|6,630/],
  [1, 'within 2 weeks after the order', 'within 6 weeks after the order', /deliver/i],
  [2, '8,230.00', '8,320.00', /8,230/],
], { never: /Heron.{0,80}(?:order LO-33 says|unit price is)/ });
const dollars = (sum) => T('عرض بالبريد - هيلتون.txt', 'من: شركة هيلتون للمعدات', 'التاريخ: 6 مايو 2027', 'رقم العرض: HL-903', 'السلام عليكم،', `سعر المضخات المطلوبة كاملة ${sum} دولار أمريكي دون ضريبة.`, 'التسليم خلال ستة أسابيع لأن البضاعة تصل من الخارج.');
const arPumps = [['الصنف', 'العدد', 'الفئة', 'القيمة'], ['مضخة ري', '5', '1,300', '6,500.00'], ['المجموع قبل الضريبة', '', '', '6,500.00']];
folder('an offer in dollars, changed at the rate of the rules', 'sign', [
  D('أمر توريد 19.docx', { b: 'شركة تلال الورد للحدائق' }, 'أمر شراء رقم 19', 'التاريخ: 10 مايو 2027', 'المورد: مؤسسة نبع الشرق', 'عرضكم رقم: 88', arPumps, 'التسليم خلال أسبوعين من تاريخ هذا الأمر.', 'يعتمد الأمر: مدير المشتريات'),
  D('عرض نبع الشرق.docx', { b: 'مؤسسة نبع الشرق' }, 'عرض سعر رقم 88 بتاريخ 3 مايو 2027', '1) مضخة ري: عدد 5 بسعر 1,300 درهم للوحدة، والقيمة 6,500 درهم.', 'صافي العرض: 6,500 درهم.', 'التسليم خلال أسبوعين من أمر الشراء.'),
  dollars('2,000'),
  D('محضر العروض.docx', { b: 'محضر فتح العروض' }, 'شركة تلال الورد للحدائق', '7 مايو 2027', [['العرض', 'التاريخ', 'القيمة بالدرهم', 'التسليم'], ['مؤسسة نبع الشرق، رقم 88', '3 مايو 2027', '6,500.00', 'أسبوعان'], ['شركة هيلتون للمعدات، رقم HL-903', '6 مايو 2027', '7,345.00', 'ستة أسابيع']], 'أوصت اللجنة بأقل العروض.'),
  D('لائحة.docx', { b: 'لائحة الشراء' }, 'المشتريات حتى 5,000 درهم: عرض واحد، ويوقع الأمر أمين المستودع.', 'ما زاد على 5,000 درهم وحتى 40,000 درهم: عرضان، ويوقع الأمر مدير المشتريات.', 'ما زاد على 40,000 درهم: ثلاثة عروض، ولا يوقع الأمر إلا المدير العام.', 'العروض بالدولار تحوّل بسعر 3.6725 درهم للدولار.'),
], [
  [2, '2,000 دولار', '2,200 دولار', /7,345/],
  [0, 'مدير المشتريات', 'أمين المستودع', /above the limit/],
]);
const compared = (kestrel = '7750') => X('Comparison of offers LO-33.xlsx', { Summary: [['COMPARISON OF OFFERS FOR LO-33', '', '', ''], ['SUPPLIER', 'OFFER', 'NET AED', 'DELIVERY'], ['Finch Garden Supplies LLC', 'FG-208', kestrel, '2 weeks'], ['Heron Pumps FZE', 'HP/27/61', '8230', '5 weeks']], Items: [['Particulars', 'Qty', 'FG-208', 'HP/27/61'], ['Garden pump', '6', '1150', '1240'], ['Hose reel', '10', '85', '79']] });
folder('a sheet that compares the offers', 'sign', [pumpOrder, finch, heronMail, compared()], [[3, '7750', '7570', /7,750/], [3, '8230', '8280', /8,230/]]);

// ---------- 4. Two people sign together ----------

const SIGNERS = D('Limits.docx', { b: 'Who signs what, Willow Park Management' }, 'Amounts without VAT.', [['Amount (AED)', 'Offers', 'Who signs'], ['up to 5,000', '1', 'Site manager'], ['5,001 to 30,000', '1', 'Site manager and Finance manager'], ['over 30,000', '3', 'Director']]);
const signed = (line) => ({ ...pumpOrder, p: [...pumpOrder.p, line] });
folder('two managers sign together', 'sign', [signed('Site manager: ____________        Finance manager: ____________'), finch, SIGNERS], [
  [0, '        Finance manager: ____________', '', /Finance manager must approve it/],
]);
folder('two managers sign together, in Arabic and in sentences', 'sign', [
  D('أمر شراء 44.docx', { b: 'أمر شراء رقم 44' }, 'التاريخ: 4 أبريل 2027', 'المورد: مؤسسة الرحيق للأثاث', [['الصنف', 'العدد', 'سعر الوحدة', 'المبلغ'], ['خزانة ملفات', '10', '900.00', '9,000.00'], ['المجموع دون ضريبة', '', '', '9,000.00']], 'المدير المالي:                المدير الإداري:'),
  D('الصلاحيات.docx', { b: 'صلاحيات التوقيع' }, 'ما زاد على 2,000 درهم وحتى 20,000 درهم: يوقع الأمر المدير الإداري والمدير المالي.', 'ما زاد على 20,000 درهم: لا يوقع الأمر إلا المدير العام.', 'المشتريات حتى 2,000 درهم: يوقع الأمر المدير الإداري.'),
], [[0, 'المدير المالي:                ', '', /المدير المالي/], [1, '20,000', '8,500', /المدير العام/]]);
folder('one offer from the only agent', 'sign', [
  signed('Director: ____________'), finch,
  D('Rules.docx', { b: 'Buying rules' }, 'A purchase above AED 5,000 needs three offers.', 'One offer is enough when we buy from the sole agent and the director agrees in writing.'),
  T('note of the director.txt', 'From: director@willowpark.example', 'To: office@willowpark.example', 'Subject: pumps LO-33', 'I agree to one offer. Finch Garden Supplies LLC is the sole agent for these pumps, no other firm can sell them here.'),
], [[3, 'I agree to one offer. Finch Garden Supplies LLC is the sole agent for these pumps, no other firm can sell them here.', 'Please send the order this week, the garden team is waiting for it and the summer is near.', /asks for 3 quotations/]]);

// ---------- 5. Discount, charges and rounding under the sum of the goods ----------

const shipOrder = D('ORDER HL-71.docx', { b: 'STORES ORDER HL-71' }, 'DATED 2 MARCH 2027', 'FROM: Harrier Marine FZE', 'TO: Dune Ship Stores LLC', [['SL', 'PARTICULARS', 'RATE', 'PER', 'QTY', 'AMOUNT'], ['1', 'FENDER 60 CM', '320.00', 'PC', '6', '1,920.00'], ['2', 'DECK PAINT GREY 20 LTR', '185.50', 'DRUM', '10', '1,855.00'], ['3', 'WORK GLOVES', '4.20', 'PAIR', '200', '840.00'], ['', 'TOTAL OF ORDER', '', '', '', '4,615.00']], 'VAT 5% extra.', 'Launch hire is charged on the invoice at cost, not above 400/- per trip.', 'Only what is received on board is invoiced.');
const shipNote = T('NOTE DN-9.csv', 'DELIVERY NOTE,DN-9,,,,', 'ORDER,HL-71,,DATE,05-MAR-27,', 'VESSEL,MV SANDERLING,,,,', 'SL,PARTICULARS,PER,QTY SENT,QTY RECEIVED,REMARKS', '1,FENDER 60 CM,PC,6,6,', '2,DECK PAINT GREY 20 LTR,DRUM,10,8,2 drums leaked', '3,WORK GLOVES,PAIR,200,200,');
const shipBill = X('INVOICE DS-118.xlsx', { INVOICE: [['Dune Ship Stores LLC', '', '', '', '', ''], ['TAX INVOICE', '', '', '', '', ''], ['NO.', 'DS-118', '', 'DATED', '', '06-Mar-27'], ['BUYER', 'Harrier Marine FZE', '', '', '', ''], ['ORDER', 'HL-71', '', 'NOTE', '', 'DN-9'], ['VESSEL', 'MV SANDERLING', '', '', '', ''], ['SL', 'PARTICULARS', 'RATE', 'PER', 'QTY', 'AMOUNT'], ['1', 'FENDER 60 CM', '320', 'PC', '6', '1920'], ['2', 'DECK PAINT GREY 20 LTR', '185.5', 'DRUM', '8', '1484'], ['3', 'WORK GLOVES', '4.2', 'PAIR', '200', '840'], ['', 'TOTAL NET', '', '', '', '4244'], ['', 'LAUNCH HIRE', '', '', '', '350'], ['', 'TAXABLE VALUE', '', '', '', '4594'], ['', 'VAT 5 %', '', '', '', '229.7'], ['', 'ROUND OFF', '', '', '', '0.3'], ['', 'NET PAYABLE AED', '', '', '', '4824']] });
folder('charges and rounding under the goods', 'pay', [shipOrder, shipNote, shipBill], [
  [2, '4594', '4954', /4,954|4,594/], [2, '1484', '1855', /1,855|1,484/], [1, 'DRUM,10,8', 'DRUM,10,7', /DECK PAINT/],
  [0, 'not above 400/-', 'not above 300/-', /LAUNCH HIRE.*not more than AED 300/], [2, 'HL-71', 'HL-17', /HL-17/], [2, '185.5', '158.5', /185\.50/],
], { good: /goods that were not received/ });
const fence = (price) => D('Fence contract.docx', { b: 'CONTRACT No. F-20' }, 'Date: 9 March 2027', 'between Oryx School (the "Client") and Plain Fence LLC (the "Contractor")', '1. The Contractor builds the fence below.', [['No', 'Works', 'Unit', 'Quantity', 'Rate', 'Amount'], ['1', 'Steel fence', 'm', '210', '145', '30,450.00'], ['2', 'Gate', 'pc', '2', '1,900', '3,800.00'], ['', 'Total', '', '', '', '34,250.00']], `2. The contract price is AED ${price}, after the discount agreed in our meeting. VAT is not included.`, '3. The Client pays 30 days after the works.');
folder('the discount is in the minutes', 'sign', [fence('34,000.00'), D('Minutes 5 March.docx', { b: 'Minutes of the meeting, 5 March 2027' }, 'Present: Oryx School, Plain Fence LLC', '1. The list of works comes to AED 34,250.00. Plain Fence LLC gives a discount of AED 250.', '2. The works take four weeks.')], [
  [0, '34,000.00', '33,500.00', /34,250/], [1, 'a discount of AED 250', 'a discount of AED 350', /34,250/],
], { good: /34,250|after the discount/ });
folder('the last line is called the final value', 'sign', [
  D('أمر شراء 12.docx', { b: 'أمر شراء رقم 12' }, 'التاريخ: 4 مارس 2027', 'المورد: شركة ركن الضوء', [['البيان', 'العدد', 'سعر الوحدة', 'القيمة بالدرهم'], ['تركيب إنارة', '8', '300.00', '2,400.00'], ['لوحة كهرباء', '1', '1,600.00', '1,600.00'], ['يُخصم 10% حسب العرض', '', '', '-400.00'], ['الصافي', '', '', '3,600.00'], ['ضريبة القيمة المضافة 5%', '', '', '180.00'], ['القيمة النهائية', '', '', '3,780.00']]),
  D('عرض 31.docx', { b: 'عرض سعر رقم 31' }, 'المورد: شركة ركن الضوء', 'التاريخ: 1 مارس 2027', [['البيان', 'العدد', 'السعر', 'المجموع'], ['تركيب إنارة', '8', '300.00', '2,400.00'], ['لوحة كهرباء', '1', '1,600.00', '1,600.00'], ['خصم 10%', '', '', '-400.00'], ['الصافي دون ضريبة', '', '', '3,600.00']]),
], [[0, '3,780.00', '3,870.00', /3,780/], [0, '-400.00', '-40.00', /./]]);

// ---------- 6. One paper in two files, English and Arabic ----------

const cleanEn = D('CL-52 Cleaning order_EN.docx', { b: 'Purchase order CL-52' }, 'Date: 2027-03-04', 'Supplier: Clear Bay Services LLC', 'Buyer: Tern Hotel LLC', [['Ref', 'Work', 'Visits', 'AED per visit', 'AED'], ['C1', 'Windows', '12', '310.00', '3,720.00'], ['C2', 'Carpets', '4', '540.00', '2,160.00'], ['', 'Total without VAT', '', '', '5,880.00']], 'Payment within 30 days after the invoice.', 'For each late visit the Supplier pays AED 75.', 'The Supplier brings its own machines and cleaning liquids.', 'Tern Hotel LLC');
const cleanAr = D('CL-52 Cleaning order_AR.docx', { b: 'أمر شراء CL-52' }, 'التاريخ: ٤ مارس ٢٠٢٧', 'المورد: شركة الخليج الصافي للخدمات', 'المشتري: فندق تيرن', [['الرمز', 'العمل', 'الزيارات', 'درهم لكل زيارة', 'درهم'], ['C1', 'النوافذ', '١٢', '٣١٠٫٠٠', '٣٬٧٢٠٫٠٠'], ['C2', 'السجاد', '٤', '٥٤٠٫٠٠', '٢٬١٦٠٫٠٠'], ['', 'المجموع دون ضريبة', '', '', '٥٬٨٨٠٫٠٠']], 'السداد خلال ٣٠ يوماً من الفاتورة.', 'يدفع المورد ٧٥ درهماً عن كل زيارة متأخرة.', 'يحضر المورد آلاته ومواد التنظيف الخاصة به.', 'فندق تيرن');
folder('an order in two files', 'sign', [cleanEn, cleanAr], [
  [1, '٧٥ درهماً', '٥٧ درهماً', /75.*57/], [1, '٣٠ يوماً', '٦٠ يوماً', /30.*60/], [1, '٤ مارس', '٤ مايو', /March.*May/], [1, '٣١٠٫٠٠', '٣٠١٫٠٠', /310.*301/],
  [1, 'يحضر المورد آلاته ومواد التنظيف الخاصة به.', '', /in English and not in Arabic/], [0, 'The Supplier brings its own machines and cleaning liquids.', '', /in Arabic and not in English/],
]);
const billEn = (n = 'B-901') => D('B-901 invoice (English).docx', { b: 'Tax invoice' }, `Invoice no.: ${n}`, 'Invoice date: 2027-04-01', 'Order: CL-52', 'Customer: Tern Hotel LLC', [['Ref', 'Work', 'Visits', 'AED per visit', 'AED'], ['C1', 'Windows', '12', '310.00', '3,720.00'], ['C2', 'Carpets', '4', '540.00', '2,160.00'], ['', 'Taxable amount', '', '', '5,880.00'], ['', 'VAT 5%', '', '', '294.00'], ['', 'Total due', '', '', '6,174.00']], 'Please pay by 2027-05-01.');
const billAr = D('B-901 invoice (عربي).docx', { b: 'فاتورة ضريبية' }, 'رقم الفاتورة: B-901', 'تاريخ الفاتورة: ١ أبريل ٢٠٢٧', 'الأمر: CL-52', 'العميل: فندق تيرن', [['الرمز', 'العمل', 'الزيارات', 'درهم لكل زيارة', 'درهم'], ['C1', 'النوافذ', '١٢', '٣١٠٫٠٠', '٣٬٧٢٠٫٠٠'], ['C2', 'السجاد', '٤', '٥٤٠٫٠٠', '٢٬١٦٠٫٠٠'], ['', 'المبلغ الخاضع للضريبة', '', '', '٥٬٨٨٠٫٠٠'], ['', 'ضريبة القيمة المضافة ٥٪', '', '', '٢٩٤٫٠٠'], ['', 'الإجمالي المستحق', '', '', '٦٬١٧٤٫٠٠']], 'يرجى السداد قبل ١ مايو ٢٠٢٧.');
folder('an invoice in two files is one invoice', 'pay', [cleanEn, billEn(), billAr], [[2, '٦٬١٧٤٫٠٠', '٦٬٤١٧٫٠٠', /6,174.*6,417/], [2, '١ مايو', '١١ مايو', /1 May.*11 May/], [1, '310.00', '330.00', /310/]], { never: /same number/ });
test('two English files with one invoice number are two invoices', async () => {
  const again = billEn();
  const r = await go(make([cleanEn, billEn(), { ...again, n: 'B-901 invoice April.docx' }]), 'pay');
  assert.ok(r.has(/Two invoices have the same number B-901/), r.open.join('\n'));
});
folder('an English and an Arabic offer of two suppliers', 'sign', [pumpOrder, finch, D('عرض النخلة.docx', { b: 'عرض سعر' }, 'المورد: مؤسسة النخلة للري', 'التاريخ: 5 مايو 2027', [['الصنف', 'العدد', 'السعر', 'المبلغ'], ['مضخة حديقة', '6', '1,300.00', '7,800.00'], ['بكرة خرطوم', '10', '95.00', '950.00'], ['المجموع دون ضريبة', '', '', '8,750.00']], 'التسليم خلال شهر.')], [], { never: /Arabic says|one document in two languages/ });

// ---------- 7. Lists with units, visits, parts of a price ----------

const liftList = X('Lift park.xlsx', { Units: [['Tag', 'Machine', 'Place', 'Units'], ['L1', 'Passenger lift', 'Tower A', 6], ['L2', 'Goods lift', 'Tower B', 2], ['L3', 'Escalator', 'Mall', 7], ['', 'Units in total', '', 15]] });
const liftQuote = X('Offer LQ-61.xlsx', { Offer: [['Quotation', 'LQ-61'], ['Supplier', 'Skyward Lift Care LLC'], ['Work', 'Visits', 'Per visit', 'Per year'], ['Passenger lift', 12, 900, 10800], ['Goods lift', 4, 1200, 4800], ['Escalator', 6, 1000, 6000], ['Per year', '', '', 21600], ['Per quarter', '', '', 5400], ['Per month, for information', '', '', 1800]] });
const liftDeal = (o = {}) => D('Lift care contract.docx', { b: 'MAINTENANCE CONTRACT LC-27' }, 'Date: 2027-02-08', 'This contract is made between Harbour Mall LLC (the Client) and Skyward Lift Care LLC (the Contractor). It follows quotation LQ-61.', '1. The Contractor looks after the machines in the attached list. The list has 15 units.', '2. The visits in one year:',
  [['Work', 'Visits per year', 'Per visit', 'Per year'], ['Passenger lift', '12', '900.00', '10,800.00'], ['Goods lift', '4', '1,200.00', '4,800.00'], ['Escalator', '6', '1,000.00', '6,000.00'], ['Total for one year (AED, before VAT)', '', '', '21,600.00']],
  '3. The price for one contract year is AED 21,600.00, before VAT. With 5% VAT (AED 1,080.00) it is AED 22,680.00.', '4. The price is paid in four equal parts of AED 5,400.00 plus VAT, at the end of each quarter.', 'Harbour Mall LLC', 'Skyward Lift Care LLC');
folder('a list with units, a table of visits, a price in four parts', 'sign', [liftQuote, liftList, liftDeal()], [
  [2, 'has 15 units', 'has 17 units', /17 units.*15/], [2, 'parts of AED 5,400.00', 'parts of AED 5,600.00', /5,600|22,400/], [2, 'it is AED 22,680.00', 'it is AED 22,860.00', /22,860/], [1, 7, 9, /15/],
  [2, ['Escalator', '6', '1,000.00', '6,000.00'], ['Escalator', '7', '1,000.00', '7,000.00'], /Escalator.*7.*6/],
], { not: /counts visits/ });
folder('the same in Arabic', 'sign', [
  D('عقد صيانة المكيفات.docx', { b: 'عقد صيانة رقم ص-12' }, 'التاريخ: 8 فبراير 2027', 'أبرم هذا العقد بين شركة الواحة العقارية (الطرف الأول) ومؤسسة النسيم للصيانة (الطرف الثاني).', '1. يشمل العقد 24 وحدة حسب القائمة المرفقة.', '2. قيمة العقد 36,000 درهم قبل الضريبة. وتبلغ مع ضريبة القيمة المضافة 5% (1,800 درهم) 37,800 درهم.', '3. تدفع القيمة على أربع دفعات متساوية قيمة كل منها 9,000 درهم مضافاً إليها الضريبة.', 'الطرف الأول:', 'الطرف الثاني:'),
  X('قائمة الوحدات.xlsx', { 'القائمة': [['الجهاز', 'الموقع', 'عدد الوحدات'], ['مكيف مجزأ', 'المكاتب', 14], ['مكيف مركزي', 'البهو', 4], ['ستارة هواء', 'المداخل', 6], ['إجمالي الوحدات', '', 24]] }),
], [[0, 'يشمل العقد 24 وحدة', 'يشمل العقد 26 وحدة', /26.*24/], [0, '9,000 درهم', '9,500 درهم', /9,500|38,000/], [0, '37,800', '38,700', /38,700/]]);

const saltDeal = D('Contract PT-8.docx', { b: 'Supply contract PT-8' }, 'Between Amber Pools LLC (the Supplier) and Lagoon Club (the Customer), 11 January 2027', '1. The Supplier sells the goods in the table. Prices are before 5% VAT.', '2. From 80 bags in one delivery the price of pool salt is AED 21.', '3. The Supplier takes back empty drums and credits AED 12 for each.', [['Goods', 'AED'], ['Pool salt, bag 25 kg', '24.00'], ['Chlorine, drum 40 kg', '310.00']]);
const saltNote = D('Delivery note PT-DN-77.docx', { b: 'Delivery note PT-DN-77' }, 'Contract: PT-8', 'Date: 4 March 2027', [['Goods', 'Quantity'], ['Pool salt, bag 25 kg', '90'], ['Chlorine, drum 40 kg', '6']], 'Taken back: 9 empty drums', 'Received by Lagoon Club: signed');
const saltBill = D('Invoice 4471.docx', { b: 'TAX INVOICE 4471' }, 'Supplier: Amber Pools LLC', 'Customer: Lagoon Club', 'Contract: PT-8', 'Date: 5 March 2027', [['Goods', 'AED each', 'Quantity', 'AED'], ['Pool salt, bag 25 kg', '21.00', '90', '1,890.00'], ['Chlorine, drum 40 kg', '310.00', '6', '1,860.00'], ['Drums taken back', '-12.00', '9', '-108.00'], ['Before VAT', '', '', '3,642.00'], ['VAT 5%', '', '', '182.10'], ['Amount to pay / المبلغ المطلوب', '', '', '3,824.10']]);
folder('a price from a number on, and goods that go back', 'pay', [saltDeal, saltNote, saltBill], [
  [1, 'Taken back: 9 empty', 'Taken back: 6 empty', /9 in the invoice.*6 went back/], [2, '3,824.10', '3,842.10', /3,842/], [2, [['Pool salt, bag 25 kg', '21.00', '90', '1,890.00']][0], ['Pool salt, bag 25 kg', '21.00', '95', '1,995.00'], /95.*90/],
]);

const award = D('Letter of award.docx', '3 May 2027', 'Reed Consult LLC', 'We are pleased to award you the design of the footbridge for a fee of AED 96,000.00, excluding VAT, which includes a soil survey for AED 11,000.00.', 'Yours faithfully,', 'Palm City Works');
const designMinutes = T('Minutes 12 May.txt', 'MINUTES OF MEETING 3, 12 May 2027\nPresent: Palm City Works, Reed Consult LLC\n1. The soil survey (AED 11,000.00) is taken out. The town has its own survey.\n2. New fee: AED 85,000.00 excluding VAT. Both sides agreed.\n');
const designDeal = D('Design agreement.docx', { b: 'DESIGN AGREEMENT DA-5' }, 'Date: 20 May 2027', 'between Palm City Works (the "Client") and Reed Consult LLC (the "Consultant")', '1. The Consultant designs the footbridge.', '2. The fee is a lump sum of AED 85,000.00 (eighty-five thousand dirhams), excluding VAT.', '3. The soil survey is not part of this agreement.');
folder('a part inside a price, and a new fee in the minutes', 'sign', [award, designMinutes, designDeal], [[1, '85,000.00', '83,000.00', /85,000.*83,000/]]);
folder('one word for two things', 'sign', [
  D('عقد التدريب.docx', { b: 'عقد تدريب رقم ت-30' }, 'التاريخ: 9 مارس 2027', 'الطرف الأول: شركة الميناء. الطرف الثاني: معهد البيان.', '1. قيمة العقد 60,000 درهم، بواقع 3,000 درهم عن كل متدرب، شاملة الحقائب. ولا تشمل القيمة الضريبة.', '2. عدد المتدربين 20 متدرباً.'),
  T('رسالة الحقائب.txt', 'من: شركة الميناء\nإلى: معهد البيان\nالتاريخ: 1 مارس 2027\nنوافق على الحقائب بسعر 250 درهماً لكل متدرب، أي 5,000 درهم لعدد 20 متدرباً.\nتصبح قيمة العقد 60,000 درهم.\n'),
  D('خطاب القبول.docx', 'التاريخ: 20 فبراير 2027', 'السادة/ معهد البيان', 'الموضوع: قبول العرض', 'نقبل عرضكم لتدريب 20 متدرباً بسعر 2,750 درهماً للمتدرب الواحد، أي بقيمة 55,000 درهم دون الحقائب، ولا يشمل ذلك الضريبة.', 'شركة الميناء'),
], [[0, 'بواقع 3,000 درهم', 'بواقع 3,300 درهم', /3,300|66,000/], [1, 'قيمة العقد 60,000', 'قيمة العقد 58,000', /58,000/], [2, '2,750 درهماً', '2,570 درهماً', /2,570|51,400/]]);

// ---------- 8. One note for several deliveries, free goods, headings of columns ----------

const sackDeal = D('Contract GS-4.docx', { b: 'SUPPLY CONTRACT GS-4' }, 'Date: 10 January 2027', 'Buyer: Pearl Kitchen', 'Supplier: Green Sack LLC', [['Item', 'Pack', 'Price per pack (AED)'], ['Basmati rice', 'bag 20 kg', '80.00'], ['Corn oil', 'can 18 l', '70.00'], ['Red lentils', 'bag 10 kg', '40.00']], 'Prices are without 5% VAT.');
const sackBill = D('Invoice 88.docx', { b: 'TAX INVOICE 88' }, 'Supplier: Green Sack LLC', 'Customer: Pearl Kitchen', 'Contract: GS-4', 'Date: 31 May 2027', 'Period: May 2027, two deliveries', [['Item', 'Pack', 'Price', 'Quantity', 'Amount'], ['Basmati rice', 'bag 20 kg', '80.00', '55', '4,400.00'], ['Corn oil', 'can 18 l', '70.00', '40', '2,800.00'], ['Red lentils', 'bag 10 kg', '40.00', '12', '480.00'], ['Total before VAT', '', '', '', '7,680.00'], ['VAT 5%', '', '', '', '384.00'], ['Total due', '', '', '', '8,064.00']]);
const sackNote = (...tables) => D('Delivery notes May 2027.docx', { b: 'Delivery notes, May 2027' }, 'Contract: GS-4', ...tables, 'Store keeper: signed');
const day1 = [['Item', 'Pack', 'Quantity'], ['Basmati rice', 'bag 20 kg', '30'], ['Corn oil', 'can 18 l', '21'], ['Red lentils', 'bag 10 kg', '12']];
const day2 = [['Item', 'Pack', 'Quantity'], ['Basmati rice', 'bag 20 kg', '25'], ['Corn oil', 'can 18 l', '19'], ['Red lentils', 'bag 10 kg', '0']];
const across = [['Item', '3 May 2027', '17 May 2027', 'Total accepted'], ['Basmati rice', '30', '25', '55'], ['Corn oil', '21', '19', '40'], ['Red lentils', '12', '0', '12']];
for (const [name, tables, wrong] of [
  ['the days across', [across], [[1, ['Corn oil', '21', '19', '40'], ['Corn oil', '21', '18', '40'], /total.*40.*add up to 39/], [1, ['Corn oil', '21', '19', '40'], ['Corn oil', '21', '18', '39'], /40.*39 delivered/]]],
  ['the days across, no sum', [across.map((r) => r.slice(0, 3))], [[1, ['Corn oil', '21', '19'], ['Corn oil', '21', '18'], /40.*39/]]],
  ['one table for each day and a summary', [day1, 'Second delivery, 17 May 2027', day2, 'Summary of the month', across], [[1, ['Corn oil', '21', '19', '40'], ['Corn oil', '21', '19', '42'], /summary.*42.*add up to 40/], [1, '25', '24', /55.*54 delivered/]]],
  ['one row for each day', [[['Date', 'Basmati rice', 'Corn oil', 'Red lentils'], ['3 May 2027', '30', '21', '12'], ['17 May 2027', '25', '19', '0'], ['Total', '55', '40', '12']]], [[1, '19', '18', /40/]]],
  ['a block for each week', [[['Item', 'Pack', 'Quantity'], ['Week 1', '', ''], ...day1.slice(1), ['Week 3', '', ''], ...day2.slice(1)]], [[1, '19', '18', /40.*39 delivered/]]],
  ['a heading for each delivery', [[['Delivery of 3 May 2027', '', ''], ...day1, ['Delivery of 17 May 2027', '', ''], ...day2]], [[1, '19', '18', /40.*39 delivered/]]],
]) folder(`deliveries, ${name}`, 'pay', [sackDeal, sackNote(...tables), sackBill], [...wrong, [2, ['Basmati rice', 'bag 20 kg', '80.00', '55', '4,400.00'], ['Basmati rice', 'bag 20 kg', '88.00', '55', '4,840.00'], /80.*88/]], { never: /not compared.*No list of quantities/ });
folder('deliveries in Arabic, one sheet for each day', 'pay', [
  D('اتفاقية توريد خ-6.docx', { b: 'اتفاقية توريد رقم خ-6' }, 'التاريخ: 10 يناير 2027', 'المشتري: مطبخ اللؤلؤة', 'المورد: شركة الكيس الأخضر', [['الصنف', 'العبوة', 'سعر العبوة (د.إ)'], ['دقيق أسمر', 'كيس 25 كغ', '52.00'], ['زيت زيتون', 'عبوة 5 لترات', '96.00']], 'الأسعار دون ضريبة القيمة المضافة 5%.'),
  X('سندات التسليم أبريل.xlsx', { 'تسليم 04-04': [['الصنف', 'العبوة', 'وصل', 'مقبول'], ['دقيق أسمر', 'كيس 25 كغ', 40, 38], ['زيت زيتون', 'عبوة 5 لترات', 14, 14]], 'تسليم 18-04': [['الصنف', 'العبوة', 'وصل', 'مقبول'], ['دقيق أسمر', 'كيس 25 كغ', 35, 35], ['زيت زيتون', 'عبوة 5 لترات', 11, 11]], 'ملخص': [['الصنف', '04-04-2027', '18-04-2027', 'المجموع المقبول'], ['دقيق أسمر', 38, 35, 73], ['زيت زيتون', 14, 11, 25]] }),
  D('فاتورة 512.docx', { b: 'فاتورة ضريبية' }, 'رقم الفاتورة: 512', 'المورد: شركة الكيس الأخضر', 'العميل: مطبخ اللؤلؤة', 'الاتفاقية: خ-6', 'التاريخ: 30 أبريل 2027', [['الصنف', 'العبوة', 'السعر', 'الكمية', 'القيمة'], ['دقيق أسمر', 'كيس 25 كغ', '52.00', '73', '3,796.00'], ['زيت زيتون', 'عبوة 5 لترات', '96.00', '25', '2,400.00'], ['المجموع قبل الضريبة', '', '', '', '6,196.00'], ['ضريبة القيمة المضافة 5%', '', '', '', '309.80'], ['الإجمالي المستحق', '', '', '', '6,505.80']]),
], [[0, '96.00', '69.00', /69.*96/], [1, 73, 75, /75.*73/], [2, ['زيت زيتون', 'عبوة 5 لترات', '96.00', '25', '2,400.00'], ['زيت زيتون', 'عبوة 5 لترات', '96.00', '28', '2,688.00'], /28.*25/]]);
const free = (row, came = '330', head = 'Free of charge') => [
  D('Order MD-9.docx', { b: 'PURCHASE ORDER MD-9' }, 'Date: 2 June 2027', 'Buyer: Dune Clinic', 'Supplier: Reef Medical LLC', [['Item', 'Quantity', 'Unit price', 'Amount'], ['Surgical masks, box', '300', '9.00', '2,700.00'], ['Bandage roll', '80', '4.00', '320.00'], ['Total without VAT', '', '', '3,020.00']], `${head}: one box of masks for every ten.`),
  D('Delivery note 71.docx', { b: 'DELIVERY NOTE 71' }, 'Order: MD-9', 'Date: 9 June 2027', [['Item', 'Quantity', 'Remark'], ['Surgical masks, box', came, '30 of them free'], ['Bandage roll', '80', '']], 'Received by Dune Clinic: signed'),
  D('Invoice RM-440.docx', { b: 'TAX INVOICE RM-440' }, 'Supplier: Reef Medical LLC', 'Customer: Dune Clinic', 'Order: MD-9', 'Date: 10 June 2027', [['Item', 'Quantity', 'Unit price', 'Amount'], ['Surgical masks, box', '300', '9.00', '2,700.00'], ['Bandage roll', '80', '4.00', '320.00'], row, ['Total without VAT', '', '', '3,020.00'], ['VAT 5%', '', '', '151.00'], ['Total due', '', '', '3,171.00']])];
folder('free goods in a row of their own', 'pay', free(['Surgical masks, box (free of charge)', '30', '0.00', '0.00']), [[1, '330', '310', /330.*310 delivered/], [2, ['Surgical masks, box', '300', '9.00', '2,700.00'], ['Surgical masks, box', '330', '9.00', '2,970.00'], /330/]]);
folder('free goods, the word in Arabic', 'pay', free(['Surgical masks, box - مجاناً', '30', '', '']));

// ---------- 9. The yearly contract, a part of the price, a price list without the word price, the amount in words alone in a line ----------

folder('an order under the yearly contract, in Arabic', 'sign', [
  D('طلب.docx', { b: 'طلب خدمة تنظيف' }, [['رقم الطلب', '207', 'تاريخ الطلب', '06-09-2027'], ['العميل', 'مدرسة الينابيع', 'العقد السنوي', 'ق-46/2027']], [['البيان', 'السعر', 'العدد', 'القيمة'], ['تنظيف قاعة', '350.00 د.إ', '4', '1,400.00 د.إ'], ['قبل الضريبة', '', '', '1,400.00 د.إ'], ['الضريبة 5%', '', '', '70.00 د.إ'], ['المبلغ الإجمالي', '', '', '1,470.00 د.إ']]),
  D('العقد السنوي.docx', { b: 'عقد تنظيف سنوي' }, 'رقم العقد: ق-46/2027', 'التاريخ: 11-01-2027', 'بين شركة البريق لخدمات التنظيف (مقدم الخدمة) ومدرسة الينابيع (العميل).', '1- سعر تنظيف القاعة 350 د.إ.', '2- تُضاف ضريبة القيمة المضافة بنسبة 5%.', '3- مدة العقد سنة واحدة من تاريخه.', 'الطرفان: (موقّع) (موقّع)'),
], [[0, 'ق-46/2027', 'ق-64/2027', /ق-64\/2027.*ق-46\/2027/], [0, '350.00 د.إ', '530.00 د.إ', /350.*530|530.*350/]]);
folder('an order under the yearly contract', 'sign', [
  D('Order 88.docx', { b: 'SERVICE ORDER 88' }, 'Date: 4 May 2027', 'Client: Harbour Museum', 'Annual contract: CL-3071', [['Service', 'Price', 'Quantity', 'Amount'], ['Window cleaning', 'AED 620.00', '3', 'AED 1,860.00'], ['Before VAT', '', '', 'AED 1,860.00'], ['VAT 5%', '', '', 'AED 93.00'], ['Total', '', '', 'AED 1,953.00']]),
  D('Contract.docx', { b: 'ANNUAL CLEANING CONTRACT' }, 'Contract No. CL-3071', 'Date: 9 January 2027', 'Between Harbour Museum (the Client) and Clear Pane LLC (the Contractor).', '1. One window cleaning costs AED 620.', '2. 5% VAT is added.', '3. The contract runs for one year from its date.', 'Signed: (signed) (signed)'),
], [[0, 'CL-3071', 'CL-3701', /CL-3701.*CL-3071/]]);

const partDeal = (l) => D('Agreement LF-20.docx', { b: 'SERVICE AGREEMENT LF-20' }, 'Date: 2 January 2027', 'Between Olive Court Residences (the Client) and Liftline Technical LLC (the Contractor).', '1. The Contractor services the six lifts of the building.', l, '3. Invoices are paid within 30 days.', '4. The agreement runs from 1 January 2027 to 31 December 2027.', 'Signed: (signed) (signed)');
const partBill = (row, net, vat, all, ...more) => D('Invoice LT-305.docx', { b: 'TAX INVOICE LT-305' }, 'Supplier: Liftline Technical LLC', 'Customer: Olive Court Residences', 'Agreement: LF-20', 'Date: 5 July 2027', [['Description', 'AED'], [row, net], ...more, ['Before VAT', net], ['VAT 5%', vat], ['To pay', all]]);
for (const [name, line, row] of [
  ['four quarterly parts', '2. The price is AED 38,400 a year. It is invoiced in four quarterly parts of AED 9,600. VAT of 5% is added.', 'Lift service, second quarter'],
  ['four equal instalments', '2. The price is AED 38,400 a year, paid in four equal instalments of AED 9,600 each. VAT of 5% is added.', 'Second instalment'],
  ['a price for a quarter', '2. The price is AED 38,400 a year, which is AED 9,600 each quarter. VAT of 5% is added.', 'Lift service, April to June 2027'],
]) folder(`one part of the price, ${name}`, 'pay', [partDeal(line), partBill(row, '9,600.00', '480.00', '10,080.00')], [[1, null, partBill(row, '9,900.00', '495.00', '10,395.00'), /9,600.*9,900/]]);
folder('two parts of the price in one bill', 'pay', [partDeal('2. The price is AED 38,400 a year. It is invoiced in four quarterly parts of AED 9,600. VAT of 5% is added.'), partBill('Lift service, first and second quarter', '19,200.00', '960.00', '20,160.00')]);
folder('one part of the price, in Arabic', 'pay', [
  D('اتفاقية ص-20.docx', { b: 'اتفاقية صيانة رقم ص-20' }, 'التاريخ: 2 يناير 2027', 'بين مجمع الزيتون السكني (العميل) وشركة خط المصاعد الفنية (المقاول).', '1- يصون المقاول ستة مصاعد.', '2- السعر 38,400 درهم في السنة، ويُدفع على أربع دفعات قيمة كل منها 9,600 درهم. تُضاف ضريبة القيمة المضافة بنسبة 5%.', '3- تُدفع الفواتير خلال 30 يوماً.', 'الطرفان: (موقّع) (موقّع)'),
  D('فاتورة 305.docx', { b: 'فاتورة ضريبية رقم 305' }, 'المورد: شركة خط المصاعد الفنية', 'العميل: مجمع الزيتون السكني', 'الاتفاقية: ص-20', 'التاريخ: 5 يوليو 2027', [['البيان', 'درهم'], ['صيانة المصاعد، الدفعة الثانية', '9,600.00'], ['المجموع قبل الضريبة', '9,600.00'], ['ضريبة القيمة المضافة 5%', '480.00'], ['الإجمالي المستحق', '10,080.00']]),
], [[1, null, D('فاتورة 305.docx', { b: 'فاتورة ضريبية رقم 305' }, 'المورد: شركة خط المصاعد الفنية', 'العميل: مجمع الزيتون السكني', 'الاتفاقية: ص-20', 'التاريخ: 5 يوليو 2027', [['البيان', 'درهم'], ['صيانة المصاعد، الدفعة الثانية', '6,900.00'], ['المجموع قبل الضريبة', '6,900.00'], ['ضريبة القيمة المضافة 5%', '345.00'], ['الإجمالي المستحق', '7,245.00']]), /9,600.*6,900/]]);

const priceList = (head, rows) => D('Contract PT-8.docx', { b: 'SUPPLY CONTRACT PT-8' }, 'Date: 3 March 2027', 'Buyer: Maple Garage', 'Supplier: Torque Parts LLC', 'The Supplier sells the parts of the table at the prices of the table. Prices are before 5% VAT.', [head, ...rows], 'Signed: (signed) (signed)');
const partsBill = (words) => D('Invoice TP-61.docx', { b: 'TAX INVOICE TP-61' }, 'Supplier: Torque Parts LLC', 'Customer: Maple Garage', 'Contract: PT-8', 'Date: 20 April 2027', [['Goods / البضاعة', 'AED each', 'Pieces', 'AED'], ['Filter 2040 / فلتر 2040', '64', '10', '640.00'], ['Belt / سير', '35', '20', '700.00'], ['Spark plug / شمعة إشعال', '18', '40', '720.00'], ['Before VAT', '', '', '2,060.00'], ['VAT 5%', '', '', '103.00'], ['Amount to pay', '', '', '2,163.00']], ...words);
for (const [name, head, rows, bad] of [
  ['the currency is the heading', ['AED', 'Goods / البضاعة'], [['64', 'Filter 2040 / فلتر 2040'], ['35', 'Belt / سير'], ['18', 'Spark plug / شمعة إشعال']], ['46', 'Filter 2040 / فلتر 2040']],
  ['the currency is the last heading', ['Goods', 'AED'], [['Filter 2040', '64'], ['Belt', '35'], ['Spark plug', '18']], ['Filter 2040', '46']],
]) folder(`a list of prices, ${name}`, 'pay', [priceList(head, rows), partsBill(['say: two thousand one hundred sixty-three dirhams', 'ألفان ومائة وثلاثة وستون درهماً'])], [
  [0, rows[0], bad, /46.*64/],
  [1, 'say: two thousand one hundred sixty-three dirhams', 'say: two thousand one hundred thirty-six dirhams', /2,163.*2,136/],
  [1, 'ألفان ومائة وثلاثة وستون درهماً', 'ألفان وثلاثمائة وثلاثة وستون درهماً', /2,163.*2,363/],
]);
folder('stages of the work under the name of the currency', 'pay', [
  D('Contract RF-2.docx', { b: 'CONTRACT RF-2' }, 'Date: 3 March 2027', 'Client: Maple Garage', 'Contractor: Level Roofs LLC', 'The prices of the stages stand in the table. Prices are before 5% VAT.', [['Stage', 'AED'], ['Removal of the old roof', '8,000'], ['New roof', '21,000'], ['Gutters', '3,500']], 'The price of the contract is AED 32,500.', 'Signed: (signed) (signed)'),
  D('Invoice 14.docx', { b: 'TAX INVOICE 14' }, 'Supplier: Level Roofs LLC', 'Customer: Maple Garage', 'Contract: RF-2', 'Date: 20 April 2027', [['Work', 'AED'], ['Removal of the old roof', '8,000.00'], ['New roof', '21,000.00'], ['Gutters', '3,500.00'], ['Before VAT', '32,500.00'], ['VAT 5%', '1,625.00'], ['To pay', '34,125.00']]),
], [[0, 'The price of the contract is AED 32,500.', 'The price of the contract is AED 35,200.', /35,200.*32,500|32,500.*35,200/]]);

// ---------- 10. The request says how many offers it has, tickets for some of the group ----------

const askBeds = (...l) => D('Request.docx', { b: 'Purchase request' }, ...l, 'Asked by: ward manager', 'Date: 5 April 2027');
for (const [name, l, re] of [
  ['a cell', [[['For', 'Examination beds'], ['Offers received', '2 (Halden Medical and Mirra Trading)'], ['We choose', 'Halden Medical LLC, the cheapest offer']]], /asks for 3 quotations, the .*says 2/],
  ['a sentence', ['We received two quotations, from Halden Medical and Mirra Trading. We choose Halden Medical LLC.'], /asks for 3 quotations, the .*says 2/],
  ['nothing about offers', ['We need ten examination beds for the new ward.'], /asks for 3 quotations, and the folder has 2/],
]) test(`the request has two offers, ${name}`, async () => {
  const r = await go(make([...three, askBeds(...l)]));
  assert.ok(r.has(re), r.open.join('\n'));
  assert.equal(r.verdict, 'not ready');
});
const museumOrder = D('Museum order.docx', { b: 'Booking order: museum day' }, 'Date: 5 April 2027', 'Dear Heron Tours team,', 'Please book the museum day for 6 pupils and 3 teachers. The names are in the file "Museum list".', 'The trip is on 4 May 2027.', [['What', 'For whom', 'Price each (AED)', 'How many', 'Cost (AED)'], ['Day ticket', 'pupils', '95', '6', '570'], ['Day ticket', 'teachers who pay', '95', '1', '95'], ['Lunch box', 'everybody', '32', '9', '288'], ['Total, VAT included', '', '', '', '953']], 'Two of our three teachers go free.');
const museumList = X('Museum list.xlsx', { Pupils: [['No.', 'Name', 'Form'], ...['Daniyal Moreno', 'Ines Sandoval', 'Nour Wahba', 'Selim Demir', 'Xenia Galanis', 'Aisha Corvin'].map((n, i) => [i + 1, n, '5A'])], Teachers: [['No.', 'Name', 'Role'], [1, 'Olga Oyelaran', 'trip leader'], [2, 'Peter Whitcombe', 'sports'], [3, 'Rana Haddadin', 'Arabic']] });
folder('one ticket for the one teacher who pays', 'sign', [museumOrder, museumList], [[0, ['Day ticket', 'pupils', '95', '6', '570'], ['Day ticket', 'pupils', '95', '7', '665'], /7 in the order/]]);

// Two people with one name, each with a number of his own, and a note that says so
const sameName = (note) => [
  D('أمر إيفاد 71.docx', { b: 'قرار إداري رقم 71/2027' }, 'بشأن إيفاد متدربين إلى ورشة الخط', 'التاريخ: 2 مارس 2027', 'يوفد خمسة متدربين (5) إلى الورشة. الأسماء في الكشف المرفق.', 'المدير العام', 'التوقيع: ..............................'),
  D('كشف الأسماء.docx', { b: 'كشف الأسماء' }, [['م', 'الاسم', 'رقم المتدرب', 'القسم'], ['1', 'راشد عمر الطويل', '5511', 'نجارة'], ['2', 'سالم حمد البحري', '5524', 'لحام'], ['3', 'طارق فهد الرملي', '5537', 'نجارة'], ['4', 'راشد عمر الطويل', '5540', 'كهرباء'], ['5', 'ماجد علي الواحي', '5553', 'لحام']]),
  T('مذكرة.txt', 'مذكرة داخلية', note),
];
folder('two trainees with one name and two numbers', 'sign', sameName('للعلم: في الكشف متدربان يحملان الاسم نفسه، راشد عمر الطويل، وهما شخصان مختلفان.'), [
  [2, 'للعلم: في الكشف متدربان يحملان الاسم نفسه، راشد عمر الطويل، وهما شخصان مختلفان.', 'الكشف جاهز للتوقيع.', /راشد عمر الطويل.*twice/], [1, '5540', '5511', /راشد عمر الطويل/],
]);

// ---------- 11. A number inside the group, a short list with one person, a list under the name of an annex ----------

const eaters = ['Amal Darwish', 'Brent Oakley', 'Chitra Pillai', 'Dana Suleiman', 'Emil Novak', 'Farah Qasim', 'Gita Menon', 'Hugo Lindt', 'Iman Bakri', 'Jamal Otaibi', 'Kira Voss', 'Lina Haddad'];
const dinner = (line) => D('Banquet contract.docx', { b: 'BANQUET CONTRACT BC-51' }, 'Date: 2 September 2027', 'Between Falcon Court Hotel (the Hotel) and Zahra Architects (the Client)', '1. The Hotel serves a dinner on 23 September 2027 for 12 guests. The guest list is in the file "Guests.xlsx".', '2. The price is AED 310 for each guest, in total AED 3,720 plus 5% VAT.', line, 'For the Hotel: ____________   For the Client: ____________');
const eatersList = X('Guests.xlsx', { Guests: [['No.', 'Guest', 'Confirmed'], ...eaters.map((n, k) => [k + 1, n, 'yes'])], Menus: [['Guest', 'Menu'], ['Chitra Pillai', 'vegetarian'], ['Gita Menon', 'vegetarian'], ['Kira Voss', 'vegetarian']], Parking: [['Name', 'Car plate'], ['Brent Oakley', 'D 45120'], ['Emil Novak', 'F 88013']] });
for (const [line, bad, re] of [
  ['3. Three guests get a vegetarian menu.', '3. Four guests get a vegetarian menu.', /says 4, the list "Menus" has 3/],
  ['3. 3 of the guests are vegetarians.', '3. 5 of the guests are vegetarians.', /says 5, the list "Menus" has 3/],
  ['Vegetarian menu: 3 guests', 'Vegetarian menu: 2 guests', /says 2, the list "Menus" has 3/],
  ['3. Two guests need a parking place.', '3. Four guests need a parking place.', /says 4, the list "Parking" has 2/],
]) folder(`a number inside the group, ${line}`, 'sign', [dinner(line), eatersList], [[0, line, bad, re], [0, 'for 12 guests', 'for 13 guests', /says 13, the list "Guests" has 12|13.*12/]]);
folder('a number inside the group and no list for it', 'sign', [dinner('3. Two guests come by train.'), eatersList], [], { not: /2 guests/ });
const mawaed = ['أحمد سالم النعيمي', 'بدر خليفة الشامسي', 'جاسم راشد الكتبي', 'حمد ناصر المهيري', 'خالد عيسى الظاهري', 'راشد سعيد البلوشي'];
folder('one person with a diet under the list, in Arabic', 'sign', [
  D('عقد.docx', { b: 'عقد مأدبة رقم 55' }, 'التاريخ: 2 سبتمبر 2027', 'بين فندق النخيل (مقدم الخدمة) ومكتب زهرة للعمارة (العميل).', '1. يقدم الفندق عشاءً يوم 23 سبتمبر 2027 لعدد 6 ضيوف. القائمة في ملف "الضيوف".', '2. السعر 300 درهم للضيف، والإجمالي 1,800 درهم غير شامل الضريبة.', '3. يحتاج ضيف واحد إلى وجبة خالية من الغلوتين.', 'مقدم الخدمة: ____________   العميل: ____________'),
  D('الضيوف.docx', { b: 'قائمة الضيوف' }, [['م', 'الاسم', 'الحضور'], ...mawaed.map((n, k) => [String(k + 1), n, 'نعم'])], 'من يحتاج إلى نظام غذائي خاص:', [['الاسم', 'الحمية'], ['جاسم راشد الكتبي', 'خالٍ من الغلوتين']]),
], [[1, ['جاسم راشد الكتبي', 'خالٍ من الغلوتين'], ['جاسم راشد المنصوري', 'خالٍ من الغلوتين'], /المنصوري.*not in/], [0, 'لعدد 6 ضيوف', 'لعدد 7 ضيوف', /7.*6/]]);
folder('things of an annex under other words', 'sign', [
  D('Contract.docx', { b: 'MAINTENANCE CONTRACT MC-14' }, 'Date: 15 December 2026', 'Client: Tamarind School', 'Contractor: Northwind Cooling LLC', '1. The Contractor maintains the 32 air conditioners of the school. The list is in Annex A.', '2. The yearly price is AED 28,800. VAT of 5% is added.', 'Client: ____________   Contractor: ____________'),
  X('Annex A units.xlsx', { Units: [['Location', 'Type', 'Units'], ['Classrooms', 'split', 18], ['Offices', 'split', 8], ['Sports hall', 'package', 4], ['Server room', 'precision', 2], ['Total', '', 32]] }),
], [[0, 'the 32 air', 'the 36 air', /36.*32/], [1, 18, 16, /32.*30|30/]]);
test('a check that breaks down is an open point', async () => {
  const { needsPerson } = await import('../src/core/notes.js');
  assert.equal(needsPerson({ kind: 'failed', status: 'could not check' }), true);
  assert.equal(needsPerson({ kind: 'clauses', status: 'could not check' }), false);
});

// ---------- 12. A price that was lowered in a letter, weeks and dates, prices in sentences, goods that went back ----------

const fitOut = (price = 'AED 88,000', end = '23 August 2027') => [
  D('Bill of quantities.docx', { b: 'BILL OF QUANTITIES, office on level 7' }, 'Bidder: Quartz Interiors LLC', 'Date: 1 June 2027', [['Item', 'Description', 'Unit', 'Qty', 'Rate (AED)', 'Amount (AED)'], ['1', 'Gypsum partition', 'm2', '240', '135.00', '32,400.00'], ['2', 'Carpet tiles', 'm2', '310', '88.00', '27,280.00'], ['3', 'Painting', 'm2', '620', '18.00', '11,160.00'], ['', 'Total excluding VAT', '', '', '', '70,840.00']]),
  D('Letter 9 June.docx', { b: 'Quartz Interiors LLC' }, '9 June 2027', 'To: Meridian Insurance Brokers', 'Dear Mr Sato,', 'after our meeting we reduce our price from AED 70,840 to AED 68,000 without VAT. The work takes 8 weeks.', 'Yours sincerely,', 'Quartz Interiors LLC'),
  D('Contract QI-77.docx', { b: 'CONTRACT QI-77 FOR FIT-OUT WORKS' }, 'Date: 21 June 2027', 'Employer: Meridian Insurance Brokers', 'Contractor: Quartz Interiors LLC', '1. The Contractor does the work on level 7 as in the bill of quantities of 1 June 2027.', `2. The lump sum price is ${price.replace('88', '68')} without VAT.`, `3. The works start on 28 June 2027 and end on ${end}, that is 8 weeks.`, 'Employer: ____________  Contractor: ____________'),
];
folder('a price that a letter lowers', 'sign', fitOut(), [[2, 'AED 68,000', 'AED 69,000', /69,000.*68,000|68,000/], [1, 'to AED 68,000', 'to AED 66,000', /66,000/], [2, '23 August 2027', '30 August 2027', /8 weeks from 28 June 2027/], [2, '8 weeks', '6 weeks', /6 weeks from 28 June 2027/]]);
folder('a price that a letter lowers, in Arabic', 'sign', [
  D('عرض.docx', { b: 'عرض سعر رقم 41' }, 'المورد: دار الرمال للديكور', 'التاريخ: 1 يونيو 2027', 'صبغ وتجهيز المكتب: 52,000 درهم غير شامل الضريبة.'),
  D('رسالة 9 يونيو.docx', { b: 'دار الرمال للديكور' }, '9 يونيو 2027', 'إلى: مكتب المدار', 'بعد اجتماعنا نخفض السعر من 52,000 درهم إلى 49,500 درهم غير شامل الضريبة.', 'دار الرمال للديكور'),
  D('عقد 12.docx', { b: 'عقد تجهيز مكتب رقم 12' }, 'التاريخ: 20 يونيو 2027', 'الطرف الأول: مكتب المدار', 'الطرف الثاني: دار الرمال للديكور', '1. ينفذ الطرف الثاني أعمال الصبغ والتجهيز.', '2. قيمة العقد 49,500 درهم غير شامل الضريبة.', 'الطرف الأول: ____________  الطرف الثاني: ____________'),
], [[2, '49,500', '50,500', /50,500.*52,000/]]);

const loaf = (terms, n = '2.50') => [
  D('Supply contract.docx', { b: 'SUPPLY CONTRACT B-9' }, 'Date: 3 January 2027', 'Supplier: Ear Bakery LLC', 'Buyer: Oasis Hotel', `1. ${terms}`, 'Supplier: (signed) Buyer: (signed)'),
  D('Invoice 61.docx', { b: 'TAX INVOICE 61' }, 'Supplier: Ear Bakery LLC', 'Customer: Oasis Hotel', 'Contract: B-9', 'Date: 28 February 2027', [['Item', 'Quantity', 'Price', 'Amount'], ['Arabic bread', '100', '1.20', '120.00'], ['Brown bread', '100', n, `${(Number(n) * 100).toFixed(2)}`], ['Subtotal', '', '', (120 + Number(n) * 100).toFixed(2)]]),
];
for (const terms of ['Prices without VAT: Arabic bread AED 1.20 per loaf, brown bread AED 2.50 per loaf.', 'The price of Arabic bread is AED 1.20 and the price of brown bread is AED 2.50, without VAT.', 'One loaf of Arabic bread costs AED 1.20. One loaf of brown bread costs AED 2.50.']) folder(`two prices in the text, ${terms.slice(0, 30)}`, 'pay', loaf(terms), [[1, null, loaf(terms, '2.75')[1], /Brown bread.*2\.50.*2\.75/]]);
const khubz = (terms, n = '2.50') => [
  D('عقد.docx', { b: 'عقد توريد خبز رقم خ/9' }, 'التاريخ: 3 يناير 2027', 'بين مخبز السنابل (المورد) وفندق الواحة (المشتري).', `1. ${terms}`, 'المورد: (موقّع)  المشتري: (موقّع)'),
  D('فاتورة.docx', { b: 'فاتورة ضريبية رقم 61' }, 'المورد: مخبز السنابل', 'العميل: فندق الواحة', 'العقد: خ/9', 'التاريخ: 28 فبراير 2027', [['الصنف', 'الكمية', 'السعر', 'المبلغ'], ['خبز عربي', '100', '1.20', '120.00'], ['خبز أسمر', '100', n, (Number(n) * 100).toFixed(2)], ['المجموع قبل الضريبة', '', '', (120 + Number(n) * 100).toFixed(2)]]),
];
for (const terms of ['الأسعار دون الضريبة: الخبز العربي 1.20 درهم للرغيف، والخبز الأسمر 2.50 درهم للرغيف.', 'سعر رغيف الخبز العربي 1.20 درهم، وسعر رغيف الخبز الأسمر 2.50 درهم.']) folder(`two prices in the text, ${terms.slice(0, 24)}`, 'pay', khubz(terms), [[1, null, khubz(terms, '2.75')[1], /خبز أسمر.*2\.50.*2\.75/]]);

const cakes = (note, rows) => [
  D('Supply contract.docx', { b: 'SUPPLY CONTRACT B-9' }, 'Date: 3 January 2027', 'Supplier: Ear Bakery LLC', 'Buyer: Oasis Hotel', '1. Brown bread costs AED 2.50 per loaf, a cake AED 3.00 per piece, without VAT.', '2. The Buyer pays only for what he keeps.', 'Supplier: (signed) Buyer: (signed)'),
  D('Delivery note 31.docx', { b: 'DELIVERY NOTE 31' }, 'Ear Bakery LLC', 'Date: 8 February 2027', 'Contract: B-9', [['Item', 'Quantity'], ['Brown bread', '120'], ['Cake', '80']], 'Received: signed'),
  note,
  D('Invoice 61.docx', { b: 'TAX INVOICE 61' }, 'Supplier: Ear Bakery LLC', 'Customer: Oasis Hotel', 'Contract: B-9', 'Date: 28 February 2027', [['Item', 'Quantity', 'Price', 'Amount'], ['Brown bread', '120', '2.50', '300.00'], ...rows, ['Subtotal', '', '', (300 + rows.reduce((a, r) => a + Number(r[3]), 0)).toFixed(2)]]),
];
const memoBack = T('Store memo.txt', 'STORE MEMO\n9 February 2027\n30 cakes were broken and went back to Ear Bakery with the driver.\nOasis Hotel, store');
const slipBack = D('Return note 7.docx', { b: 'RETURN NOTE 7' }, 'Date: 9 February 2027', 'To: Ear Bakery LLC', [['Item', 'Quantity', 'Reason'], ['Cake', '30', 'broken']], 'Taken back by the driver: signed');
const [cake80, off30, credit30] = [['Cake', '80', '3.00', '240.00'], ['Returned cakes', '-30', '3.00', '-90.00'], ['Credit for returned cakes', '30', '3.00', '-90.00']];
for (const [name, note, rows] of [['a memo and a row below zero', memoBack, [cake80, off30]], ['a memo and a credit row', memoBack, [cake80, credit30]], ['a return note', slipBack, [cake80, off30]], ['only the goods that were kept', slipBack, [['Cake', '50', '3.00', '150.00']]]]) {
  folder(`goods that went back, ${name}`, 'pay', cakes(note, rows), [[2, '30', '40', /Cake.*40 went back/], [3, null, cakes(note, [cake80])[3], /80 came and 30 went back/]]);
}
folder('hired chairs go back in any case', 'pay', [
  D('Hire contract.docx', { b: 'HIRE CONTRACT H-3' }, 'Date: 3 January 2027', 'Supplier: Event Store LLC', 'Client: Oasis Hotel', '1. The Client hires 80 chairs for one evening at AED 6.00 per chair, without VAT.', 'Supplier: (signed) Client: (signed)'),
  D('Delivery note 8.docx', { b: 'DELIVERY NOTE 8' }, 'Event Store LLC', 'Date: 8 February 2027', 'Contract: H-3', [['Item', 'Quantity'], ['Chair', '80']], 'Received: signed'),
  T('Memo.txt', 'MEMO\n9 February 2027\n80 chairs went back to Event Store in the morning.\nOasis Hotel'),
  D('Invoice 77.docx', { b: 'TAX INVOICE 77' }, 'Supplier: Event Store LLC', 'Customer: Oasis Hotel', 'Contract: H-3', 'Date: 28 February 2027', [['Item', 'Quantity', 'Price', 'Amount'], ['Chair', '80', '6.00', '480.00'], ['Subtotal', '', '', '480.00']]),
], [[3, null, D('Invoice 77.docx', { b: 'TAX INVOICE 77' }, 'Supplier: Event Store LLC', 'Customer: Oasis Hotel', 'Contract: H-3', 'Date: 28 February 2027', [['Item', 'Quantity', 'Price', 'Amount'], ['Chair', '90', '6.00', '540.00'], ['Subtotal', '', '', '540.00']]), /80.*90|90.*80/]]);

// ---------- 13. Prices per user and month, a renewal, thousands in a slip, a net after the advance, a day that the offer cannot keep ----------

const seats = [
  D('Order form.docx', { b: 'ORDER FORM OF-19' }, 'Date: 1 July 2027', 'Customer: Atlas Freight LLC', 'Vendor: Paperlane Software Ltd', [['Product', 'Users', 'Price per user and month', 'Months', 'Total for the year'], ['Paperlane Business', '25', 'USD 12.00', '12', 'USD 3,600.00'], ['Archive module', '25', 'USD 3.00', '12', 'USD 900.00'], ['Total', '', '', '', 'USD 4,500.00']], 'The subscription runs from 1 August 2027 to 31 July 2028.', 'It is renewed for one year unless a side gives notice 60 days before the end.', 'Customer: ____________  Vendor: ____________'),
  D('Quote PL-66.docx', { b: 'Quote PL-66' }, 'Paperlane Software Ltd', '15 June 2027', 'For Atlas Freight LLC', '25 users, Paperlane Business: USD 12.00 per user and month', '25 users, Archive module: USD 3.00 per user and month', 'Total for 12 months: USD 4,500.00', 'Notice period: 60 days.'),
  T('IT list.txt', 'Users of the new archive, July 2027\nWarehouse: 9\nSales: 8\nFinance: 5\nManagement: 3\nTotal: 25'),
];
folder('users and months', 'sign', seats, [[0, 'notice 60 days', 'notice 90 days', /notice period is 90 days/], [1, 'USD 4,500.00', 'USD 4,050.00', /4,050/], [1, 'USD 3.00', 'USD 3.50', /4,650|3\.50/], [2, 'Sales: 8', 'Sales: 6', /23/]]);
folder('thousands in the lines of a slip', 'pay', [
  D('Order LPG-8.docx', { b: 'PURCHASE ORDER LPG-8' }, 'Date: 20 April 2027', 'Buyer: Lotus Pharmacy Group', 'Supplier: Cobalt Print House LLC', [['Item', 'Quantity', 'Unit price (AED)', 'Amount (AED)'], ['Label roll', '60', '45.00', '2,700.00'], ['Paper bag with logo', '5,000', '0.65', '3,250.00'], ['Total', '', '', '5,950.00']]),
  T('Slip 440.txt', 'COBALT PRINT HOUSE LLC\nDelivery slip 440, 12 May 2027\nOrder LPG-8\n\nLabel roll: 60\nPaper bag with logo: 5,000\n\nReceived: R. Nair'),
  D('INV-33.docx', { b: 'TAX INVOICE INV-33' }, 'Date: 14 May 2027', 'Seller: Cobalt Print House LLC', 'Buyer: Lotus Pharmacy Group', 'Order: LPG-8', [['Item', 'Quantity', 'Unit price (AED)', 'Amount (AED)'], ['Label roll', '60', '45.00', '2,700.00'], ['Paper bag with logo', '5,000', '0.65', '3,250.00'], ['Total', '', '', '5,950.00']]),
], [[1, 'logo: 5,000', 'logo: 4,500', /4,500 delivered/], [1, 'Label roll: 60', 'Label roll: 50', /50 delivered/]]);
folder('a net after the advance', 'pay', [
  D('Agreement TA-9.docx', { b: 'TRAINING AGREEMENT TA-9' }, 'Date: 4 March 2027', 'Client: Corniche Logistics LLC', 'Trainer: Safe Hands Centre', '1. The Trainer gives a first aid course on 5 April 2027.', '2. The price is AED 2,730 without VAT. The Client pays 30% in advance.', 'Signed: (signed) (signed)'),
  D('Invoice SH-1.docx', { b: 'TAX INVOICE SH-1' }, 'Safe Hands Centre', 'To: Corniche Logistics LLC', 'Date: 9 April 2027', 'Agreement: TA-9', [['Description', 'AED'], ['First aid course', '2,730.00'], ['Subtotal', '2,730.00'], ['Less advance paid', '-819.00'], ['Net', '1,911.00'], ['VAT 5%', '95.55'], ['To pay', '2,006.55']]),
], [[1, '-819.00', '-719.00', /2,011/]]);
const lamps = (day) => [
  D('Offer LL-3.docx', { b: 'Lumen Lamps LLC' }, 'Quotation LL-3', '10 May 2027', 'For Dune Hostel', '40 bedside lamps at AED 85.00 each, total AED 3,400.00 without VAT.', 'Delivery: 4 weeks after the order.'),
  D('Order DH-21.docx', { b: 'PURCHASE ORDER DH-21' }, 'Date: 20 May 2027', 'Buyer: Dune Hostel', 'Supplier: Lumen Lamps LLC', 'Your quotation: LL-3', [['Item', 'Quantity', 'Unit price (AED)', 'Amount (AED)'], ['Bedside lamp', '40', '85.00', '3,400.00'], ['Total without VAT', '', '', '3,400.00']], `Delivery date: ${day}`, 'Buyer: ____________'),
];
folder('a day that the offer can keep', 'sign', lamps('17 June 2027'), [[1, '17 June 2027', '1 June 2027', /4 weeks after the order, that is 17 June 2027/]]);
test('a later day than the offer needs is a note', async () => {
  const r = await go(make(lamps('19 July 2027')), 'sign');
  assert.deepEqual(r.open, []);
  assert.ok(r.s.findings.some((f) => /4 weeks after the order, that is 17 June 2027/.test(f.title)));
});

// ---------- 14. Two languages in one paragraph, an order for one day, work that is taken off, a list of delivery notes ----------

folder('a lease with English and Arabic in one paragraph', 'sign', [
  D('Lease W-9.docx', { b: 'LEASE CONTRACT W-9 / عقد إيجار W-9' }, 'Date: 1 March 2027 / التاريخ: 1 مارس 2027', 'Landlord: Harbour Estates LLC / المؤجر: هاربور للعقارات ذ.م.م', 'Tenant: Mango Trading FZE / المستأجر: مانجو للتجارة م.م.ح', '1. The Landlord rents out warehouse W-9 with an area of 420 square metres.\nيؤجر المؤجر المستودع W-9 بمساحة 420 متراً مربعاً.', '2. The lease runs from 1 April 2027 to 31 March 2028.\nتسري الإجارة من 1 أبريل 2027 إلى 31 مارس 2028.', '3. The rent is AED 126,000 a year, paid in 4 cheques of AED 31,500.\nالأجرة 126,000 درهم في السنة، وتدفع بأربعة شيكات قيمة كل منها 31,500 درهم.', '4. The deposit is AED 12,600.\nالتأمين 12,600 درهم.', 'Landlord: ____________  Tenant: ____________'),
  T('Agent mail.txt', 'From: Rana, Harbour Estates\nTo: Mango Trading\nDate: 22 February 2027\n\nDear Omar,\nas agreed: warehouse W-9, 420 square metres, AED 126,000 a year in 4 cheques, from 1 April 2027 for one year.\nRegards, Rana'),
], [[0, 'بأربعة شيكات', 'بستة شيكات', /English says 4, Arabic says 6/], [0, 'بمساحة 420', 'بمساحة 402', /English says 420, Arabic says 402/], [0, 'deposit is AED 12,600', 'deposit is AED 16,200', /English says AED 16,200/], [0, '31 مارس 2028', '30 أبريل 2028', /English says 31 March 2028/], [1, '1 April 2027', '1 May 2027', /1 May 2027/], [1, '420 square', '440 square', /440/]]);

const tripOrder = (extra = []) => D('Trip order.docx', { b: 'ORDER FOR A SCHOOL TRIP No. 31' }, 'Date: 6 October 2027', 'School: Coral Primary School', 'Operator: Dune Trails LLC', '1. The Operator takes 8 pupils to the Wadi farm on 21 October 2027.', '2. The price is AED 140 for each pupil. The total is AED 1,120 with VAT.', '3. The bus leaves at 7:30 and is back at 15:00.', '4. The names are in the file "Pupils.xlsx".', ...extra, 'School: ____________  Operator: ____________');
const pupils = ['Adam Farouk', 'Bella Novak', 'Celine Aziz', 'Danyal Shah', 'Elsa Morin', 'Fadi Haddad', 'Grace Lim', 'Hamad Saif'];
folder('a trip on one day', 'sign', [tripOrder(), X('Pupils.xlsx', { Pupils: [['No', 'Pupil', 'Class'], ...pupils.map((n, k) => [k + 1, n, k % 2 ? '4B' : '4A'])], Allergies: [['Pupil', 'Allergy'], ['Elsa Morin', 'nuts'], ['Hamad Saif', 'milk']] }), T('Mail.txt', 'From: Office\nTo: Class teachers\nDate: 5 October 2027\nSubject: Farm trip\n\nThe trip is on Thursday 21 October 2027.\nThe bus leaves at 7:30 and comes back at 15:00.')],
  [[0, 'on 21 October', 'on 22 October', /22 October 2027.*21 October 2027/], [0, '7:30', '8:30', /08:30.*07:30/], [2, '15:00', '14:00', /15:00.*14:00/], [1, ['Elsa Morin', 'nuts'], ['Elsa Moran', 'nuts'], /Elsa Mor[ia]n.*Elsa Mor[ia]n/], [1, ['Hamad Saif', 'milk'], ['Rashid Omar', 'milk'], /Rashid Omar/]]);
folder('a trip on one day, in Arabic', 'sign', [
  D('أمر رحلة.docx', { b: 'أمر رحلة مدرسية رقم 31' }, 'التاريخ: 6 أكتوبر 2027', 'المدرسة: مدرسة المرجان', 'المشغل: شركة الكثبان للرحلات', '1. تنقل الشركة 8 طلاب إلى المزرعة يوم 21 أكتوبر 2027.', '2. المبلغ الإجمالي 1,120 درهم شامل الضريبة.', '3. تنطلق الحافلة الساعة 7:30 وتعود الساعة 15:00.', 'المدرسة: ____________  المشغل: ____________'),
  T('رسالة.txt', 'من: الإدارة\nإلى: المعلمين\nالتاريخ: 5 أكتوبر 2027\n\nالرحلة يوم 21 أكتوبر 2027.\nتنطلق الحافلة الساعة 7:30 وتعود الساعة 15:00.'),
], [[1, 'الرحلة يوم 21', 'الرحلة يوم 22', /21 October 2027.*22 October 2027/], [1, '7:30', '8:30', /07:30.*08:30/]]);
folder('the first day of a job', 'sign', [
  D('Offer letter Noor.docx', { b: 'Offer of employment' }, 'Date: 3 June 2027', 'Dear Noor Haddad,', 'we offer you the position of Laboratory Assistant at Crescent Labs LLC from 1 August 2027.', 'Basic salary: AED 6,500 a month.', 'Crescent Labs LLC'),
  D('Employment contract Noor.docx', { b: 'EMPLOYMENT CONTRACT' }, 'Date: 15 June 2027', 'Employer: Crescent Labs LLC', 'Employee: Noor Haddad', '1. The Employee works as Laboratory Assistant from 1 August 2027.', '2. The basic salary is AED 6,500 a month.', 'Employer: ____________  Employee: ____________'),
], [[1, '1 August 2027', '1 September 2027', /1 September 2027.*1 August 2027/]]);

const guardBill = (n, p) => D('Invoice FG-4.docx', { b: 'TAX INVOICE FG-4' }, 'Falcon Guard LLC', 'To: Palm Residence Owners', 'Date: 2 May 2027', 'Contract: SG-12', [['Description', 'Quantity', 'Price (AED)', 'Amount (AED)'], ['Guards, April 2027', '6', '5,200.00', '31,200.00'], ['Hours without a guard', String(-n), p.toFixed(2), (-n * p).toFixed(2)], ['Total', '', '', (31200 - n * p).toFixed(2)]]);
folder('hours without a guard', 'pay', [
  D('Contract SG-12.docx', { b: 'SECURITY SERVICES CONTRACT SG-12' }, 'Date: 20 December 2026', 'Client: Palm Residence Owners', 'Contractor: Falcon Guard LLC', '1. The Client pays AED 5,200 for each guard per month, that is AED 31,200 a month for 6 guards, without VAT.', '2. For each hour without a guard AED 25 is taken off the invoice.', 'Signed by both sides'),
  T('Shift report April.txt', 'Palm Residence, report for April 2027\nMissing: 12 April, 8 hours without a guard at the north gate.\nMissing: 23 April, 4 hours without a guard at the garage.\nTotal hours without a guard: 12\nOffice manager: S. Roy'),
  guardBill(12, 25),
], [[2, null, guardBill(8, 25), /takes off 8, "Shift report April.txt" has 12/], [2, null, guardBill(12, 20), /takes off 25\.00 for each, the invoice FG-4 20\.00/], [1, '4 hours', '6 hours', /add up to 14, its total is 12/]]);

const glovesDn = (no, q) => D(`DN ${no}.docx`, { b: `DELIVERY NOTE No. ${no}` }, 'Mada Medical LLC', 'Date: 10 March 2027', 'Order: 88', [['Item', 'Quantity'], ['Gloves', String(q)]], 'Received: signed');
const gloves = [
  D('PO 88.docx', { b: 'PURCHASE ORDER 88' }, 'Date: 4 March 2027', 'Buyer: Hope Hospital', 'Supplier: Mada Medical LLC', [['Item', 'Quantity', 'Price', 'Amount'], ['Gloves', '500', '18.00', '9,000.00'], ['Total', '', '', '9,000.00']]), glovesDn(771, 300), glovesDn(802, 200),
  D('Invoice 5541.docx', { b: 'TAX INVOICE 5541' }, 'Mada Medical LLC', 'Customer: Hope Hospital', 'Date: 25 March 2027', 'Order: 88', 'Delivery notes: 771 and 802', [['Item', 'Quantity', 'Price', 'Amount'], ['Gloves', '500', '18.00', '9,000.00'], ['Total', '', '', '9,000.00']]),
];
folder('the numbers of two delivery notes', 'pay', gloves, [[3, '771 and 802', '771 and 820', /names delivery note 820, the delivery note in the folder is 802/]]);
test('a delivery note that is not in the folder is named', async () => {
  const r = await go(make(gloves, [3, '771 and 802', '771, 802 and 815']), 'pay');
  assert.ok(r.not.some((x) => /delivery note 815, and it is not in the folder/.test(x)), r.not.join('\n'));
});

// ---------- 15. A bill for the finished work, sums in the text of a contract, a table and the words of the contract, loans ----------

const wall = (o = {}) => D('Contract RC-8.docx', { b: 'CONSTRUCTION CONTRACT RC-8' }, 'Date: 10 January 2027', 'Employer: Olive Real Estate LLC', 'Contractor: Basalt Building LLC', `1. The Contractor builds a boundary wall for AED ${o.price ?? '240,000'} without VAT.`, '2. The Employer pays each month for the finished work. 10% of each payment is kept back until the handover.', '3. The work is finished by 30 June 2027.', 'Signed: (signed) (signed)');
const finished = (title, { pct = '49%', done = '117,600.00', price = '240,000.00', kept = '-11,760.00' } = {}) => D('Payment 2.docx', { b: title }, 'Basalt Building LLC', 'To: Olive Real Estate LLC', 'Contract: RC-8', 'Date: 2 April 2027', [['', 'AED'], ['Contract price', price], [`Finished work, ${pct}`, done], ['Less retention 10%', kept], ['Less paid before (application 1)', '-54,000.00'], ['Due without VAT', '51,840.00'], ['VAT 5%', '2,592.00'], ['To pay', '54,432.00']]);
const progress = (all = '49%', wallDone = '20%') => D('Progress report March.docx', { b: 'Progress report, March 2027' }, 'Contract: RC-8', 'Date: 31 March 2027', [['Work', 'Share of the price', 'Finished'], ['Foundation', '40%', '100%'], ['Wall', '45%', wallDone], ['Painting', '15%', '0%']], `Finished work in all: ${all} of the contract price.`, 'Site engineer: M. Costa');
for (const title of ['PAYMENT APPLICATION No. 2', 'TAX INVOICE No. 72', 'INTERIM PAYMENT CERTIFICATE No. 2']) folder(`a bill for the finished work: ${title}`, 'pay', [wall(), progress(), finished(title)], [
  [2, null, finished(title, { pct: '59%' }), /59% of AED 240,000\.00 is AED 141,600\.00/],
  [2, null, finished(title, { price: '260,000.00' }), /price of the whole work is AED 240,000\.00.*AED 260,000\.00/],
  [2, null, finished(title, { kept: '-10,760.00' }), /11,760\.00, not 10,760\.00/],
  [1, null, progress('59%'), /make 49%, the text says 59%/],
  [1, null, progress('58%', '40%'), /finished work is 49% .* 58%/],
]);

const meal = (...t) => D('C.docx', { b: 'CATERING CONTRACT 61' }, 'Date: 5 November 2027', 'Client: Horizon Foundation', 'Supplier: Basil Kitchen', ...t, 'Client: ____________  Supplier: ____________');
const mealAr = (...t) => D('عقد.docx', { b: 'عقد ضيافة رقم 61' }, 'التاريخ: 5 نوفمبر 2027', 'العميل: مؤسسة الأفق', 'المورد: مطبخ الريحان', ...t, 'العميل: ____________  المورد: ____________');
folder('the VAT and the total in the text of a contract', 'sign', [meal('1. The price is AED 85 per guest, that is AED 15,300 without VAT for 180 guests.', '2. VAT at 5% is AED 765, and the total is AED 16,065.')], [[0, 'AED 765', 'AED 756', /gives AED 765\.00, .*AED 756\.00/], [0, 'AED 16,065', 'AED 16,605', /gives AED 16,065\.00, .*AED 16,605\.00/], [0, '180 guests', '170 guests', /gives AED 14,450\.00/]]);
folder('the VAT and the total in the text of an Arabic contract', 'sign', [mealAr('1. السعر 85 درهماً للضيف، أي 15,300 درهم دون الضريبة لعدد 180 ضيفاً.', '2. ضريبة القيمة المضافة 5% تساوي 765 درهماً، والمبلغ الإجمالي 16,065 درهماً.')], [[0, '765 درهماً', '756 درهماً', /gives AED 765\.00/], [0, '16,065', '16,605', /gives AED 16,065\.00/], [0, '180 ضيفاً', '170 ضيفاً', /gives AED 14,450\.00/]]);
folder('a price for one, a number and a total in three clauses', 'sign', [mealAr('1. يقدم المورد العشاء لعدد 180 ضيفاً.', '2. سعر الضيف الواحد 85 درهماً.', '3. المبلغ الإجمالي 15,300 درهم.')], [[0, '180 ضيفاً', '170 ضيفاً', /gives AED 14,450\.00/], [0, '15,300', '13,500', /gives AED 15,300\.00/]]);
for (const [say, ok, no] of [['one year', '1. The Contractor cleans the hall for one year from 1 June 2027 to 31 May 2028.', '31 May 2029'], ['one year in Arabic', '1. ينظف المورد القاعة لمدة سنة من 1 يونيو 2027 إلى 31 مايو 2028.', '31 مايو 2029'], ['one year after the dates in Arabic', '1. يسري العقد من 1 يونيو 2027 إلى 31 مايو 2028، أي لمدة سنة.', '31 مايو 2029']]) folder(`${say} and its last day`, 'sign', [(/[\u0621-\u064A]/.test(ok) ? mealAr : meal)(ok)], [[0, ok.includes('May') ? '31 May 2028' : '31 مايو 2028', no, /12 months from 1 June 2027 end on 31 May 2028/]]);

const evening = (t) => T('Mail.txt', `From: Nora\nTo: Basil Kitchen\nDate: 1 November 2027\n\nWe confirm the dinner on 25 November 2027 for 180 guests.\n${t}\nNora`);
folder('the hours of an evening', 'sign', [meal('1. The Supplier serves dinner on 25 November 2027 for 180 guests.', '2. The service starts at 18:00 and ends at 22:00.'), evening('Service is from 6 pm to 10 pm.')], [[0, '18:00', '19:00', /19:00.*18:00/], [1, '10 pm', '11 pm', /22:00.*23:00/]]);
folder('the hours of an evening, in Arabic', 'sign', [mealAr('1. يقدم المورد العشاء يوم 25 نوفمبر 2027 لعدد 180 ضيفاً.', '2. يبدأ التقديم الساعة 18:00 وينتهي الساعة 22:00.'), T('رسالة.txt', 'من: نورة\nإلى: مطبخ الريحان\nالتاريخ: 1 نوفمبر 2027\n\nنؤكد الحفل يوم 25 نوفمبر 2027 لعدد 180 ضيفاً.\nالتقديم من الساعة 18:00 إلى الساعة 22:00.\nنورة')], [[0, '18:00', '19:00', /19:00.*18:00/]]);

folder('a contract in words and the table of the offer', 'sign', [
  D('Quotation Q-310.docx', { b: 'QUOTATION Q-310' }, 'Ankara Machine Works', 'Date: 3 February 2027', 'Buyer: Delta Packaging LLC', [['Item', 'Qty', 'Unit price (EUR)', 'Amount (EUR)'], ['Sealing machine SM-4', '2', '8,450.00', '16,900.00'], ['Spare parts kit', '2', '390.00', '780.00'], ['Total', '', '', '17,680.00']], 'Shipment: 6 weeks after the first payment. Warranty: 18 months.'),
  D('Purchase contract DP-12.docx', { b: 'PURCHASE CONTRACT DP-12' }, 'Date: 15 February 2027', 'Buyer: Delta Packaging LLC', 'Seller: Ankara Machine Works', '1. The Seller sells two sealing machines SM-4 and two spare parts kits, as in the quotation Q-310.', '2. The price is EUR 17,680.', '3. The goods are shipped 6 weeks after the first payment.', '4. The warranty is 18 months.', 'Buyer: ____________  Seller: ____________'),
], [[1, 'two sealing', 'three sealing', /text says 3, the table says 2/], [1, 'two spare', 'four spare', /text says 4, the table says 2/], [1, 'SM-4', 'SM-5', /text says SM-5, the table says SM-4/], [1, '6 weeks', '9 weeks', /shipment is 9 weeks .* 6 weeks/]]);
folder('a proforma invoice comes before the contract', 'sign', [
  D('Proforma PF-3.docx', { b: 'PROFORMA INVOICE PF-3' }, 'Ankara Machine Works', 'Date: 3 February 2027', 'Buyer: Delta Packaging LLC', 'Total: EUR 17,680'),
  D('Contract DP-12.docx', { b: 'PURCHASE CONTRACT DP-12' }, 'Date: 15 February 2027', 'Buyer: Delta Packaging LLC', 'Seller: Ankara Machine Works', '1. The price is EUR 17,680.', 'Buyer: ____________  Seller: ____________'),
], [[0, 'PROFORMA INVOICE', 'TAX INVOICE', /before the contract/], [1, '17,680', '17,860', /17,860\.00/]]);

folder('borrowed things and the handover paper', 'sign', [
  D('Loan EL-3.docx', { b: 'EQUIPMENT LOAN AGREEMENT EL-3' }, 'Date: 4 October 2027', 'Lender: North Lab Institute', 'Borrower: Salma Idris', '1. The Lender gives the Borrower the things in the list until 28 February 2028.', [['Item', 'Serial number', 'Value (AED)'], ['Laptop Zen 14', 'ZN14-88120', '4,200'], ['Field microscope', 'FM-2207', '3,150'], ['Total', '', '7,350']], 'Lender: ____________  Borrower: ____________'),
  D('Handover protocol.docx', { b: 'Handover protocol' }, 'Date: 5 October 2027', 'Agreement: EL-3', 'Received by: Salma Idris', [['Item', 'Serial number', 'State'], ['Laptop Zen 14', 'ZN14-88120', 'good'], ['Field microscope', 'FM-2207', 'one scratch']], 'The things come back on 28 February 2028.'),
], [[1, 'ZN14-88120', 'ZN14-88210', /ZN14-88120.*ZN14-88210/], [1, 'FM-2207', 'FM-2270', /FM-2207.*FM-2270/], [1, '28 February 2028', '31 March 2028', /come back on 28 February 2028.*31 March 2028/]]);

const sponsorMail = (t) => T('Mail of 4 March.txt', `From: Rita Gomes, City Run\nTo: Omar Aziz, Lime Drinks\nDate: 4 March 2027\n\nDear Omar,\n${t}\nRita`);
folder('a sponsor and the mail before the contract', 'sign', [
  sponsorMail('thank you for your yes to the silver package: AED 40,000, a stand of 12 square metres and 10 race entries. The run is on 19 November 2027.'),
  D('Sponsorship agreement.docx', { b: 'SPONSORSHIP AGREEMENT' }, 'Date: 15 March 2027', 'Organiser: City Run Club', 'Sponsor: Lime Drinks LLC', '1. The Sponsor supports the City Run on 19 November 2027 with the silver package.', '2. The Sponsor pays AED 40,000 without VAT by 30 June 2027.', '3. The Organiser gives the Sponsor a stand of 12 square metres and 10 race entries.', 'Organiser: ____________  Sponsor: ____________'),
], [[1, 'AED 40,000', 'AED 45,000', /AED 45,000\.00.*AED 40,000\.00/], [1, '19 November', '20 November', /20 November 2027.*19 November 2027/], [1, 'silver package', 'bronze package', /bronze package.*silver package/]]);

const winner = (p) => D('محضر فتح العروض.docx', { b: 'محضر فتح العروض' }, 'التاريخ: 12 مايو 2027', 'الموضوع: تنظيف مبنى الإدارة لمدة سنة', [['المورد', 'رقم العرض', 'السعر السنوي (درهم)'], ['شركة اللمعان', 'ل-20', '96,000'], ['شركة البريق', 'ب-7', p], ['شركة النقاء', 'ن-55', '104,000']], 'اختارت اللجنة شركة البريق لأنها الأقل سعراً.', 'رئيس اللجنة: (موقّع)');
folder('the winner in Arabic minutes', 'sign', [
  winner('91,200'),
  D('عرض البريق.docx', { b: 'عرض سعر رقم ب-7' }, 'شركة البريق لخدمات التنظيف', 'التاريخ: 5 مايو 2027', 'السعر: 7,600 درهم شهرياً، أي 91,200 درهم في السنة، دون الضريبة.', 'مدة الإشعار: 30 يوماً'),
  D('عقد تنظيف 33.docx', { b: 'عقد خدمات تنظيف رقم 33/2027' }, 'التاريخ: 20 مايو 2027', 'الطرف الأول: هيئة الواحات', 'الطرف الثاني: شركة البريق لخدمات التنظيف', '1. ينظف الطرف الثاني مبنى الإدارة لمدة سنة من 1 يونيو 2027 إلى 31 مايو 2028.', '2. قيمة العقد 91,200 درهم في السنة دون الضريبة، تُدفع 7,600 درهم كل شهر.', '3. يجوز لكل طرف إنهاء العقد بإشعار مدته 30 يوماً.', 'الطرف الأول: ____________  الطرف الثاني: ____________'),
], [[0, null, winner('94,200'), /AED 94,200\.00/], [2, '91,200', '92,100', /AED 92,100\.00/], [2, '7,600', '7,900', /AED 7,900\.00/]]);
folder('a tax that is a part of the sum', 'pay', [D('Invoice W-118.docx', 'Clear Spring LLC', { b: 'Tax invoice W-118' }, '31 March 2027', 'Vertex Architects LLC, contract WD-5', 'Water, March 2027: 35 bottles x AED 12.00 = AED 420.00', 'VAT 5% is included: AED 20.00', 'To pay: AED 420.00 by 15 April 2027'), D('Contract WD-5.docx', { b: 'Contract for the supply of drinking water' }, 'Contract WD-5, 28 December 2026', 'Customer: Vertex Architects LLC / Supplier: Clear Spring LLC', '1) The Supplier delivers bottles to the office of the Customer every Monday.', '2) One bottle costs AED 12 including VAT.', 'Signed by both sides')], [[0, 'AED 20.00', 'AED 25.00', /AED 20\.00.*AED 25\.00/]]);
const grant = (...t) => D('Decision 19.docx', { b: 'DECISION No. 19' }, 'Date: 14 September 2027', 'On scholarships in the autumn term', ...t, 'Rector: ____________');
folder('a price for a month, the months and the persons', 'sign', [grant('1. The university pays a scholarship to 6 students of the list in the annex.', '2. The scholarship is AED 1,500 a month from October 2027 to January 2028, that is 4 months.', '3. The total is AED 36,000.')], [[0, 'AED 1,500', 'AED 1,600', /gives AED 38,400\.00/], [0, 'AED 36,000', 'AED 39,000', /gives AED 36,000\.00/], [0, 'January 2028', 'February 2028', /is 5 months, the text says 4 months/], [0, '4 months', '7 months', /is 4 months, the text says 7 months/]]);
folder('the months of an Arabic decision', 'sign', [mealAr('1. تُدفع المنحة من أكتوبر 2027 إلى يناير 2028، أي أربعة أشهر.')], [[0, 'يناير', 'فبراير', /is 5 months, the text says 4 months/]]);
folder('a price for all of them in a month', 'sign', [meal('1. The Contractor cleans the building with 3 cleaners for 6 months from 1 October 2027.', '2. The Client pays AED 4,000 a month.', '3. The total price is AED 24,000.')], [[0, 'AED 24,000', 'AED 26,000', /gives AED 24,000\.00/]]);
const vans = (t) => T('Mail rental.txt', `From: Desert Wheels\nTo: Aria Films\nDate: 3 May 2027\n\nHello,\n${t}\nDesert Wheels LLC`);
for (const say of ['our offer: 2 vans from 10 May 2027 to 24 May 2027, AED 310 per van per day.', 'We confirm 2 vans from 10 to 24 May 2027 for AED 310 per van per day.']) folder(`the days of the rent: ${say.slice(0, 12)}`, 'sign', [vans(say), D('Rental contract 7718.docx', { b: 'VEHICLE RENTAL CONTRACT 7718' }, 'Date: 6 May 2027', 'Rental company: Desert Wheels LLC', 'Customer: Aria Films FZ-LLC', '1. The rental company gives the Customer 2 vans from 10 May 2027 to 24 May 2027.', '2. The price is AED 310 per van per day.', 'Rental company: ____________  Customer: ____________')], [[1, '24 May', '25 May', /ends on 25 May 2027 .* 24 May 2027/], [1, '10 May', '11 May', /starts on 11 May 2027 .* 10 May 2027/], [1, 'AED 310', 'AED 330', /AED 330\.00 .* AED 310\.00/]]);
const palm = (day) => D('Hall contract.docx', 'Palm Hall LLC', { b: 'HALL RENTAL CONTRACT PH-2028-14' }, 'Date: 18 January 2028', 'Between Palm Hall LLC (the Hall) and Orbit Tech FZE (the Client)', `1. The Hall rents Hall B to the Client on ${day} from 8:00 to 18:00 for 150 guests.`, '2. If the Client cancels less than 30 days before the event, the first payment is not returned.', 'For the Hall: ____________  For the Client: ____________');
const palmMail = (t) => T('Mail.txt', `From: Layla Haddad, Palm Hall\nTo: Peter Novak, Orbit Tech\nDate: 12 January 2028\n\nDear Peter,\n${t}\nLayla`);
folder('the day of a rented hall', 'sign', [palmMail('yes, Hall B is free on 9 March 2028.'), palm('9 March 2028')], [[1, null, palm('10 March 2028'), /10 March 2028.*9 March 2028/]]);
folder('a visit to the hall is another day', 'sign', [palmMail('You can look at the hall on 14 January 2028. We paint it on 1 March 2028.'), palm('9 March 2028')]);
folder('the day of a rented hall, in Arabic', 'sign', [T('رسالة.txt', 'من: ليلى\nإلى: شركة المدار\nالتاريخ: 12 يناير 2028\n\nالقاعة متاحة يوم 9 مارس 2028 لعدد 150 ضيفاً.\nليلى'), D('عقد القاعة.docx', { b: 'عقد تأجير قاعة رقم 14' }, 'التاريخ: 18 يناير 2028', 'المؤجر: قاعة النخيل', 'المستأجر: شركة المدار', '1. يؤجر المؤجر القاعة للمستأجر يوم 9 مارس 2028 لعدد 150 ضيفاً.', 'المؤجر: ____________  المستأجر: ____________')], [[1, '9 مارس', '10 مارس', /10 March 2028.*9 March 2028/]]);

// The offers are not in the folder, only the table that compares them.
folder('an order after a comparison of offers', 'sign', [
  D('Request.docx', { b: 'PURCHASE REQUEST No. 88' }, 'Date: 3 January 2028', 'Department: Administration', 'Requested by: Sam Kay', 'Purpose: moving the office furniture', 'Budget: AED 15,000'),
  D('Comparison.docx', { b: 'COMPARISON OF OFFERS, request No. 88' }, 'Date: 10 January 2028', [['Supplier', 'Offer No.', 'Price without VAT', 'Time'], ['Swift Movers LLC', 'S-301', '12,800', '2 days'], ['Aman Company', 'A-77', '13,900', '3 days'], ['Gulf Movers', 'K-15', '14,600', '2 days']], 'Recommendation: Swift Movers LLC, the lowest price.'),
  D('Order 512.docx', { b: 'PURCHASE ORDER No. 512' }, 'Date: 12 January 2028', 'Supplier: Swift Movers LLC', 'Reference: offer No. S-301, request No. 88', [['Item', 'Qty', 'Price (AED)', 'Amount (AED)'], ['Moving the office furniture', '1', '12,800.00', '12,800.00'], ['VAT 5%', '', '', '640.00'], ['Total', '', '', '13,440.00']], 'Purchasing manager: ____________'),
], [[2, 'Swift Movers LLC', 'Aman Company', /chooses "Swift Movers LLC".*"Aman Company"/], [2, 'S-301', 'S-310', /names the offer S-310, .* S-301/], [2, 'request No. 88', 'request No. 89', /request 89/], [1, '12,800', '12,300', /AED 13,440\.00, "Comparison\.docx" gives AED 12,300\.00/]]);
folder('an order after a comparison of offers, in Arabic', 'sign', [
  D('طلب شراء.docx', { b: 'طلب شراء رقم 88' }, 'التاريخ: 3 يناير 2028', 'القسم: الإدارة العامة', 'مقدم الطلب: سامي الكعبي', 'الغرض: نقل أثاث المكتب', 'الميزانية: 15,000 درهم'),
  D('مقارنة العروض.docx', { b: 'مقارنة العروض للطلب رقم 88' }, 'التاريخ: 10 يناير 2028', [['المورد', 'رقم العرض', 'السعر دون الضريبة', 'مدة التنفيذ'], ['شركة السريع للنقل', 'س-301', '12,800', 'يومان'], ['شركة الأمان', 'أ-77', '13,900', '3 أيام'], ['مؤسسة الخليج للنقل', 'خ-15', '14,600', 'يومان']], 'التوصية: شركة السريع للنقل، أقل سعر.'),
  D('أمر الشراء 512.docx', { b: 'أمر شراء رقم 512' }, 'التاريخ: 12 يناير 2028', 'المورد: شركة السريع للنقل', 'المرجع: عرض رقم س-301، طلب رقم 88', [['البيان', 'الكمية', 'السعر (درهم)', 'المبلغ (درهم)'], ['نقل أثاث المكتب', '1', '12,800.00', '12,800.00'], ['ضريبة القيمة المضافة 5%', '', '', '640.00'], ['الإجمالي', '', '', '13,440.00']], 'مدير المشتريات: ____________'),
], [[2, 'شركة السريع للنقل', 'شركة الأمان', /chooses "شركة السريع للنقل"/], [2, 'س-301', 'س-310', /names the offer س-310/], [2, 'طلب رقم 88', 'طلب رقم 89', /request 89/]]);

const seven = ['Adam Reed', 'Aisha Noor', 'Ben Cole', 'Carla Diaz', 'Dana Aziz', 'Elif Kaya'];
folder('a school trip: a letter, an order for a bus and a class list', 'sign', [
  T('Letter to parents.txt', 'Palm Grove School\n\n3 March 2028\n\nDear parents,\n\nclass 7B goes to the Science Museum on Thursday, 23 March 2028. The bus leaves the school at 8:30 and is back at 14:00. The trip costs AED 65 for each student. Please pay by 16 March 2028.\n\nMs. Helen Marsh, class teacher'),
  D('Bus order.docx', { b: 'BUS ORDER 118' }, 'Date: 6 March 2028', 'From: Palm Grove School', 'To: Star Coaches LLC', 'Please send one bus with 30 seats on 23 March 2028. Departure from the school at 8:30, return at 14:00.', 'Price: AED 650 without VAT.', 'For 6 students and 2 teachers.', 'Principal: ____________'),
  D('Class 7B.docx', { b: 'Class 7B' }, [['No', 'Name', 'Paid AED'], ...seven.map((n, i) => [String(i + 1), n, '65'])]),
], [[1, '6 students', '8 students', /order says 8, the list has 6 names/], [1, '23 March', '24 March', /24 March 2028 .* 23 March 2028/], [1, 'at 8:30', 'at 9:30', /9:30.*8:30/], [0, 'Thursday', 'Friday', /this day is a Thursday/], [2, 'Elif Kaya', 'Adam Reed', /"Adam Reed" stands twice/]]);
folder('the name of the day and the date', 'sign', [meal('1. The Supplier serves dinner on Thursday, 25 November 2027. Friday 26 November 2027 is a free day.', '2. We work Monday to Friday. 25 November 2027 is the day of the dinner.')], [[0, 'Thursday, 25', 'Wednesday, 25', /"Wednesday, 25 November 2027": this day is a Thursday/], [0, 'Friday 26', 'Friday 27', /this day is a Saturday/]]);
folder('the name of the day and the date, in Arabic', 'sign', [mealAr('1. يقدم المورد العشاء يوم الخميس 25 نوفمبر 2027 لعدد 180 ضيفاً.', '2. حضر يوم 28 نوفمبر 2027 أحد عشر عاملاً.')], [[0, 'الخميس', 'الجمعة', /this day is a Thursday/]]);
folder('working days until a day', 'sign', [meal('1. The work begins on 3 July 2028 and takes 10 working days, until 14 July 2028.')], [[0, '14 July', '21 July', /10 working days from 3 July 2028 end on 14 July 2028, the text says 21 July 2028/], [0, '10 working', '15 working', /15 working days from 3 July 2028 end on 21 July 2028/]]);
folder('working days with a Friday weekend', 'sign', [meal('1. The work begins on Sunday, 2 July 2028 and takes 10 working days, until 13 July 2028.')], [[0, '13 July', '30 July', /the text says 30 July 2028/]]);
folder('two equal parts in Arabic', 'sign', [mealAr('1. قيمة العقد 60,000 درهم.', '2. يُدفع المبلغ على دفعتين متساويتين، كل دفعة 30,000 درهم.')], [[0, '30,000', '35,000', /gives AED 30,000\.00/]]);
