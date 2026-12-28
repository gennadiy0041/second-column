import test from 'node:test';
import assert from 'node:assert/strict';
import { compareNames, compareOrgs, partiesIn, peopleIn, looksLikeName } from '../src/core/names.js';

test('names of people', () => {
  const cases = [
    ['Mohammed Yousef Saleh', 'Mohammed Yousef Saleh', 'same'], ['Dr. Mohammed Saleh', 'MOHAMMED SALEH', 'same'], ['Omar Al-Mazmi', 'Omar Al Mazmi', 'same'], ['Abdul Rahman Saleh', 'Abdulrahman Saleh', 'same'],
    ['Saleh Mohammed Yousef', 'Mohammed Yousef Saleh', 'order'],
    ['Mohammed Yousef Saleh', 'Muhammad Yousef Saleh', 'spelling'], ['Maryam Saif', 'Mariam Saif', 'spelling'], ['Layla Hamad Jaber', 'Leila Hamad Jaber', 'spelling'], ['Yousuf Omar Nasser', 'Youssef Omar Naser', 'spelling'],
    ['Aisha Rashid Salem', 'Aisha Salem', 'shorter'],
    ['Aisha Rashid Salem', 'Aisha Rashid Nasser', 'different'], ['Omar Khalid', 'Amira Khalid', 'different'], ['Dana Omarova', 'Timur Askarov', 'different'], ['Hessa Majid', 'Hessa Majed', 'spelling'], ['Noura Adel', 'Nasser Adel', 'different'],
    ['محمد يوسف صالح', 'Mohammed Yousef Saleh', 'spelling'], ['فاطمة سالم', 'Fatima Salem', 'spelling'], ['محمد يوسف صالح', 'مُحمّد يوسف صالح', 'same'],
  ];
  for (const [a, b, want] of cases) { assert.equal(compareNames(a, b), want, `${a} / ${b}`); assert.equal(compareNames(b, a), want, `${b} / ${a}`); }
});

test('names of companies', () => {
  const cases = [
    ['Falaj Cooling Systems LLC', 'Falaj Cooling Systems L.L.C.', 'same'], ['Falaj Cooling Systems LLC', 'FALAJ COOLING SYSTEMS', 'same'], ['شركة فلج لأنظمة التبريد ذ.م.م', 'فلج لأنظمة التبريد', 'same'],
    ['Falaj Cooling Systems LLC', 'Falaj Coolling Systems LLC', 'spelling'], ['Falaj Cooling Systems LLC', 'Falaj Cooling Trading LLC', 'close'], ['Falaj Cooling Systems LLC', 'Sahel Airworks LLC', 'different'],
  ];
  for (const [a, b, want] of cases) assert.equal(compareOrgs(a, b), want, `${a} / ${b}`);
});

test('parties in contract wording and labels', () => {
  const f = (t, l) => partiesIn(t, l).map((x) => `${x.role}: ${x.name}`);
  assert.deepEqual(f('This contract is made between Rimal Learning Institute (the "Buyer") and Falaj Cooling Systems LLC (the "Supplier").'), ['buyer: Rimal Learning Institute', 'supplier: Falaj Cooling Systems LLC']);
  assert.deepEqual(f('أُبرم هذا العقد بين معهد رمال للتعليم («المشتري») وشركة فلج لأنظمة التبريد ذ.م.م («المورد»).'), ['buyer: معهد رمال للتعليم', 'supplier: شركة فلج لأنظمة التبريد ذ.م.م']);
  assert.deepEqual(f('(1) Oryx Pine LLC, a company registered in Dubai (hereinafter referred to as the "Buyer"); and\n(2) Teal Kite LLC, of P.O. Box 1 ("Supplier")'), ['buyer: Oryx Pine LLC', 'supplier: Teal Kite LLC']);
  assert.deepEqual(f('Supplier: Falaj Cooling Systems LLC, P.O. Box 5'), ['supplier: Falaj Cooling Systems LLC']);
  assert.deepEqual(f('المورد: شركة فلج'), ['supplier: شركة فلج']);
  assert.deepEqual(f('Tala Study Centre', 'Bill to'), ['buyer: Tala Study Centre']);
  assert.deepEqual(f('7.1 Buyer: P.O. Box 38600, telephone +971'), []);
  assert.deepEqual(f('The Buyer pays the Supplier.'), []);
  assert.deepEqual(peopleIn('Rimal\nName: Salma Idris Marwan\nPosition: Finance Director').map((x) => x.name), ['Salma Idris Marwan']);
  assert.equal(looksLikeName('Finance Director'), false);
  assert.equal(looksLikeName('ليلى حمد جابر'), true);
});
