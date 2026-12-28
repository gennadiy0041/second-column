import test from 'node:test';
import assert from 'node:assert/strict';
import { wordsEn, wordsAr, findWords, parseWords } from '../src/core/words.js';

function sample() {
  const out = [];
  let x = 12345;
  for (let i = 0; i < 1500; i++) { x = (x * 1103515245 + 12345) % 2147483648; out.push(x % 10 ** (4 + (i % 6))); }
  return [...out.map((v) => Math.min(v, 999999999)), 10000, 11000, 12000, 20000, 99000, 100000, 101000, 102000, 103000, 111000, 200000, 201000, 202000, 368000, 386000, 999999, 1e6, 1000001, 1002000, 2e6, 2002000, 2002002, 3e6, 10e6, 11e6, 100e6, 101e6, 200e6, 200200200, 999999999];
}
const whole = (text, n, label) => {
  const all = findWords(text);
  if (all.length !== 1 || all[0].value !== n || all[0].s !== 0 || all[0].e !== text.length) assert.fail(`${label} ${n}: "${text}" -> ${JSON.stringify(all)}`);
};

test('English words: every number 0..9999 and a sample to 999,999,999', () => {
  const forms = [{}, { and: false }, { hyphen: false }, { and: false, hyphen: false }];
  for (const f of forms) {
    for (let n = 0; n < 10000; n++) whole(wordsEn(n, f), n, 'en');
    for (const n of sample()) whole(wordsEn(n, f), n, 'en');
  }
});

test('Arabic words: every number 0..9999 and a sample to 999,999,999, all forms', () => {
  for (const gender of ['m', 'f']) for (const obl of [false, true]) for (const joined of [true, false]) for (const alif of [false, true]) for (const noun of [false, true]) {
    const f = { gender, obl, joined, alif, noun };
    for (let n = 0; n < 10000; n++) whole(wordsAr(n, f), n, JSON.stringify(f));
    if (joined !== alif) for (const n of sample()) whole(wordsAr(n, f), n, JSON.stringify(f));
  }
});

test('Arabic words as people write them', () => {
  const cases = [
    ['ثلاثمئة وستة وثمانون ألف', 386000], ['ثلاثمائة وثمانية وستون ألفًا', 368000], ['ثلاثمائه و سته و ثمانون الف', 386000], ['ثلاثُمِئَةٍ وسِتَّةٌ وثَمانونَ ألفًا', 386000],
    ['ثلاث مئة', 300], ['ثماني مائة', 800], ['ثمانمائة وخمسون', 850], ['خمسة عشر', 15], ['خمسةعشر', 15], ['إحدى وعشرين', 21], ['أحد عشر ألفا', 11000],
    ['ألفان وسبعة وعشرون', 2027], ['ألفين وسبعة وعشرين', 2027], ['ألفًا', 1000], ['مليون ونصف', 1500000], ['مليونان وخمسمئة ألف', 2500000], ['مائة ألف', 100000], ['مئتا ألف', 200000], ['ثلاثة آلاف ومئتان', 3200], ['خمسة ملايين', 5000000], ['تسعة', 9],
  ];
  for (const [t, n] of cases) assert.equal(parseWords(t), n, t);
  assert.equal(parseWords('ألفا درهم'), 2000);
  assert.deepEqual(findWords('الطلاب التسعة').map((x) => x.value), [9]);
  assert.deepEqual(findWords('أحد الطرفين يوم الأحد'), []);
  assert.deepEqual(findWords('ثلاثة، أربعة').map((x) => x.value), [3, 4]);
});

test('English words as people write them', () => {
  const cases = [
    ['Three Hundred Eighty-Six Thousand', 386000], ['three hundred and eighty six thousand', 386000], ['a hundred', 100], ['one million, two hundred thousand', 1200000], ['twelve hundred', 1200], ['fourty two', 42],
    ['two and a half million', 2500000], ['one million and a half', 1500000], ['three lakh eighty-six thousand', 386000],
  ];
  for (const [t, n] of cases) assert.equal(parseWords(t), n, t);
  assert.deepEqual(findWords('the thirty-first day').map((x) => x.value), []);
  assert.deepEqual(findWords('nine, ten and eleven').map((x) => x.value), [9, 10, 11]);
  assert.deepEqual(findWords('two thousand five hundred units and six boxes').map((x) => x.value), [2500, 6]);
});
