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
const swap = (x, a, b) => (typeof x === 'string' ? x.split(a).join(b) : Array.isArray(x) ? x.map((y) => swap(y, a, b)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, swap(v, a, b)])) : x);
const make = (files, w = null) => files.map((f, i) => {
  const l = f.p ?? f.l ?? f.x;
  const v = w && w[0] === i ? swap(l, w[1], w[2]) : l;
  if (w && w[0] === i) assert.notDeepEqual(v, l, `"${w[1]}" does not stand in ${f.n}`);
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
  for (const w of wrong) test(`${name}: ${w[1]} -> ${w[2] || 'nothing'}`, async () => {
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
