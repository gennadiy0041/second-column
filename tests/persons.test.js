// People: two names that are close and not the same, for one person or one role, in two papers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { D, T, X, make } from './pairs.js';
import { go } from './desk.js';

const deal = (...l) => D('Contract.docx', { b: 'BUILDING CONTRACT No. BC-31' }, 'Date: 3 May 2028', 'between Tall Palm Trading LLC (the "Client") and Clear Day LLC (the "Contractor")', ...l, 'The price is AED 25,000 without VAT.');
const عقد = (...l) => D('عقد.docx', { b: 'عقد مقاولة رقم BC-31' }, 'التاريخ: 3 مايو 2028', 'بين شركة النخلة العالية للتجارة ذ.م.م (العميل) وشركة اليوم الصافي ذ.م.م (المقاول)', ...l, 'الثمن 25,000 درهم دون ضريبة القيمة المضافة.');
const notice = (...rows) => D('Notice.docx', { b: 'NOTICE TO THE BUILDING OFFICE' }, 'Clear Day LLC, 9 May 2028', [['Contract', 'BC-31'], ...rows]);
const TEN = ['Ana Pinto', 'Omar Shaker', 'Lars Holt', 'Mei Tan', 'Ivan Dobrev', 'Rosa Klein', 'Hugo Marsh', 'Nadia Farouk'];
const flip = (n) => { const [a, ...b] = n.split(' '); return `${b.join(' ').toUpperCase()}, ${a}`; };
const passports = (l) => X('passports.xlsx', { Group: [['Surname and name as in passport', 'Passport'], ...l.map((n, i) => [flip(n), `K${4410283 + i * 7151}`])] });
const rooms = (l) => T('rooms.csv', 'Room,Guest 1,Guest 2', ...l.reduce((o, n, i) => { if (i % 2) o[o.length - 1] += `,${n}`; else o.push(`${i / 2 + 1},${n}`); return o; }, []));
const paper = (...l) => D('Resolution.docx', { b: 'RESOLUTION OF THE PARTNERS' }, 'Clear Day LLC, 28 April 2028', ...l);
const توكيل = (...l) => D('قرار الشركاء.docx', { b: 'قرار الشركاء' }, 'شركة اليوم الصافي ذ.م.م، 28 أبريل 2028', ...l);

// [name, files, number of the file, right, wrong, words of the open point]
const CASES = [
  ['the site engineer', [deal('4. The site engineer of the Contractor is Mr. Karim Salman.'), notice(['Site engineer', 'Karim Salman'])], 1, 'Karim Salman', 'Karim Sallam', /Karim Sal(?:man|lam)/],
  ['the project manager in a letter', [deal('4. The project manager of the Contractor is Ms. Lina Haddad.'), T('Letter.txt', 'Clear Day LLC', '9 May 2028', 'Dear Mr. Shaker,', 'the project manager for BC-31 is Ms. Lina Haddad. She calls you on Monday.', 'Clear Day LLC')], 1, 'Lina Haddad', 'Lina Hamdan', /Lina Ha/],
  ['the engineer, Arabic', [عقد('4. مهندس الموقع لدى المقاول هو السيد كريم سلمان.'), D('إشعار.docx', { b: 'إشعار إلى البلدية' }, 'شركة اليوم الصافي ذ.م.م', [['العقد', 'BC-31'], ['مهندس الموقع', 'كريم سلمان']])], 1, 'كريم سلمان', 'كريم سليم', /كريم/],
  ['the driver', [deal('4. The driver of the Contractor is Mr. Rafiq Miah.'), notice(['Driver', 'Rafiq Miah'])], 1, 'Rafiq Miah', 'Rafiq Mirza', /Rafiq/],
  ['who may sign for the company', [deal('5. Clear Day LLC is represented by Ms. Huda Al Romaithi under the resolution of its partners.'), paper('(a) The company signs the contract BC-31.', '(b) Ms. Huda Al Romaithi is authorised to sign it for the company.')], 1, 'Huda Al Romaithi', 'Huda Al Rashdi', /sign/],
  ['who may sign: another man', [deal('5. Clear Day LLC is represented by Mr. Saeed Al Romaithi.'), paper('Mr. Saeed Al Romaithi may sign the contract for the company.', 'Signed: Adel Nasser, Saeed Al Romaithi')], 1, 'Mr. Saeed Al Romaithi may', 'Mr. Adel Nasser may', /sign/],
  ['who may sign, Arabic', [عقد('5. يمثل شركة اليوم الصافي ذ.م.م السيد سعيد الرميثي.'), توكيل('يفوض الشركاء السيد سعيد الرميثي بالتوقيع على العقد نيابة عن الشركة.')], 1, 'سعيد الرميثي', 'سعيد الراشدي', /sign/],
  ['passports and rooms', [passports(TEN), rooms(TEN), deal('4. The hotel needs the names as in the passports.')], 1, 'Ivan Dobrev', 'Ivan Dobrin', /Ivan Dobrin/],
  ['passports and rooms, another first name', [passports(TEN), rooms(TEN), deal('4. The hotel needs the names as in the passports.')], 1, 'Nadia Farouk', 'Nada Farouk', /Nad/],
  ['the contact person', [deal('6. The contact person of the Client is Mr. Tariq Bishara, phone 04 555 0101.'), notice(['Contact person', 'Tariq Bishara'])], 1, 'Tariq Bishara', 'Tariq Basha', /Tariq/],
];
for (const [name, files, i, a, b, say] of CASES) test(`${name}: ${a} -> ${b}`, async () => {
  const good = await go(make(files));
  assert.deepEqual(good.open, []);
  const r = await go(make(files, [i, a, b]));
  assert.equal(r.verdict, 'not ready');
  assert.ok(r.has(say), r.open.join('\n') || 'no open point');
});

const QUIET = [
  ['one name, two spellings', [deal('4. The site engineer of the Contractor is Mr. Mohammed Saleh.'), notice(['Site engineer', 'Muhammad Salih'])]],
  ['a short form', [deal('4. The site engineer of the Contractor is Mr. Karim Adel Salman.'), notice(['Site engineer', 'Karim Salman'])]],
  ['two engineers', [deal('4. The site engineer of the Contractor is Mr. Karim Salman. The electrical engineer is Mr. Karim Sallam.'), notice(['Site engineer', 'Karim Salman'], ['Electrical engineer', 'Karim Sallam'])]],
  ['another role', [deal('4. The site engineer of the Contractor is Mr. Karim Salman.'), notice(['Safety officer', 'Karim Sallam'])]],
  ['the engineer of the city', [deal('4. The site engineer of the Contractor is Mr. Karim Salman.'), T('Letter.txt', 'City building office', '9 May 2028', 'To: Clear Day LLC', 'Our inspector is Mr. Karim Sallam.')]],
  ['a new engineer', [deal('4. The site engineer of the Contractor is Mr. Karim Salman.'), T('Letter.txt', 'Clear Day LLC', '9 May 2028', 'The new site engineer is Mr. Karim Sallam. He replaces Mr. Karim Salman from today.')]],
  ['two people may sign', [deal('5. Clear Day LLC is represented by Ms. Huda Al Romaithi.'), paper('Mr. Adel Nasser and Ms. Huda Al Romaithi may each sign the contract for the company.')]],
  ['the resolution of the other company', [deal('5. Clear Day LLC is represented by Ms. Huda Al Romaithi.', '6. Tall Palm Trading LLC is represented by Mr. Omar Shaker.'), D('Resolution.docx', { b: 'RESOLUTION OF THE PARTNERS' }, 'Tall Palm Trading LLC, 28 April 2028', 'Mr. Omar Shaker is authorised to sign the contract BC-31.')]],
  ['a resolution that names both companies', [deal('5. Clear Day LLC is represented by Ms. Huda Al Romaithi.', '6. Tall Palm Trading LLC is represented by Mr. Omar Shaker.'), D('Resolution.docx', { b: 'RESOLUTION OF THE PARTNERS' }, 'Tall Palm Trading LLC, 28 April 2028', '(a) The company buys from Clear Day LLC.', '(b) Mr. Omar Shaker is authorised to sign the contract.')]],
  ['who may take the keys', [deal('5. Clear Day LLC is represented by Ms. Huda Al Romaithi.'), paper('Mr. Adel Nasser is authorised to collect the keys.')]],
  ['two people with near names in both lists', [passports([...TEN, 'Ivan Dobrin']), rooms([...TEN, 'Ivan Dobrin'])]],
  ['two groups', [passports(TEN), rooms(['Ana Pinto', 'Omar Shaker', 'Peter Vogel', 'Olga Winter', 'Ivan Dobrin', 'Rosa Kling'])]],
];
for (const [name, files] of QUIET) test(`quiet: ${name}`, async () => { const r = await go(make(files)); assert.deepEqual(r.s.findings.filter((f) => f.open && f.key.startsWith('role:')).map((f) => f.title), []); });

test('two names in another spelling are a question and not a mistake', async () => {
  const r = await go(make([passports(TEN), rooms(TEN.map((n) => ({ 'Omar Shaker': 'Omar Shakir', 'Nadia Farouk': 'Nadia Faruk' })[n] ?? n))]));
  const l = r.s.findings.filter((f) => f.key.startsWith('role:'));
  assert.deepEqual([...new Set(l.map((f) => f.status))], ['to look at']);
  assert.equal(l.length, 2);
});
