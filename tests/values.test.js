import test from 'node:test';
import assert from 'node:assert/strict';
import { findValues, parseFigure } from '../src/core/values.js';
import { findDates, compareDates, addMonths, addDays, dayDiff } from '../src/core/dates.js';

const say = (t) => findValues(t).filter((v) => !['label', 'clause'].includes(v.type)).map((v) => {
  const x = v.type === 'date' ? v.iso || (v.ambiguous ? v.alts.join('|') : v.hijri ? 'hijri' : v.invalid ? 'invalid' : 'partial') : v.value ?? '';
  return `${v.type} ${x}${v.currency ? ' ' + v.currency : ''}${v.unit ? ' ' + v.unit : ''}${v.working ? ' working' : ''}${v.noun ? ' ' + v.noun : ''}${v.twin ? ` (${v.twin.value})` : ''}`.trim();
});

const CASES = [
  // separators and currencies
  ['AED 386,000.00', 'money 386000 AED'], ['386 000 AED', 'money 386000 AED'], ['386\u00A0000 dirhams', 'money 386000 AED'], ['EUR 386.000,00', 'money 386000 EUR'], ['٣٨٦٬٠٠٠٫٥٠ درهم', 'money 386000.5 AED'],
  ['Dhs. 1,250', 'money 1250 AED'], ['AED386,000', 'money 386000 AED'], ['USD500', 'money 500 USD'], ['$ 1,200.50', 'money 1200.5 USD'], ['1 250 000 ₸', 'money 1250000 KZT'], ['SAR 40,000', 'money 40000 SAR'], ['٥٠٠ ريال سعودي', 'money 500 SAR'], ['500 ريال قطري', 'money 500 QAR'],
  ['Rs 3,86,000', 'number 386000'], ['AED 1.5 million', 'money 1500000 AED'], ['٣ ملايين درهم', 'money 3000000 AED'], ['386 ألف درهم', 'money 386000 AED'],
  // figures and words
  ['AED 386,000.00 (three hundred and eighty-six thousand UAE dirhams only)', 'money 386000 AED (386000)'], ['AED 386,000 (three hundred and sixty-eight thousand)', 'money 386000 AED (368000)'],
  ['UAE Dirhams Three Hundred Eighty-Six Thousand Only', 'money 386000 AED'], ['ثلاثمئة وثمانية وستون ألف درهم إماراتي فقط لا غير', 'money 368000 AED'], ['one hundred dirhams and fifty fils', 'money 100.5 AED'], ['مئة درهم وخمسون فلسًا', 'money 100.5 AED'], ['AED 100 and 50/100', 'money 100.5 AED'],
  ['nine (9) students', 'number 9 person (9)'], ['9 (nine) students', 'number 9 person (9)'], ['تسعة طلاب', 'number 9 person'], ['الطلاب التسعة', 'number 9 person'], ['thirty (30) days', 'duration 30 day (30)'], ['ثلاثون (٣٠) يوم عمل', 'duration 30 day working (30)'],
  // percents
  ['40%', 'percent 40'], ['٤٠٪', 'percent 40'], ['forty per cent (40%)', 'percent 40 (40)'], ['أربعون في المئة', 'percent 40'], ['1,5 %', 'percent 1.5'], ['0.5% per week', 'percent 0.5'],
  // durations
  ['خلال شهرين', 'duration 2 month'], ['خلال شهر واحد', 'duration 1 month'], ['two years', 'duration 2 year'], ['15 working days', 'duration 15 day working'], ['within a month', 'duration 1 month'],
  // things that are not amounts
  ['Tel: +971 4 386 0000', 'phone'], ['P.O. Box 386000', 'id'], ['TRN 100234567800003', 'id'], ['Contract No. SC-2026-386', 'code'], ['Invoice No. 386000', 'code'], ['Model AC24X', 'code'], ['at 10:30', 'time'], ['buyer386@example.com', 'link'], ['in 2027', 'year 2027'],
];
test('values in text', () => { for (const [t, want] of CASES) assert.deepEqual(say(t), [want], t); });

test('clause numbers are not values', () => {
  assert.deepEqual(say('4.2 The price is AED 100'), ['money 100 AED']);
  assert.deepEqual(say('See clause 4.2, Article (5) and المادة 7'), []);
  assert.deepEqual(say('4.5 % of the price'), ['percent 4.5']);
  assert.deepEqual(say('٦-١ يسلم المورد 20 وحدة'), ['number 20 unit']);
  assert.deepEqual(say('Payment 1: 40% on signing'), ['percent 40']);
  assert.deepEqual(say('payment 40% on signing'), ['percent 40']);
});

test('the quote is the exact text', () => {
  const t = 'Total: ثلاثُمئة وثمانية وستون ألفَ درهمٍ فقط';
  const v = findValues(t)[0];
  assert.equal(t.slice(v.s, v.e), 'ثلاثُمئة وثمانية وستون ألفَ درهمٍ');
});

test('386.000 has two readings', () => {
  assert.deepEqual(parseFigure('386.000').alts, [386, 386000]);
  assert.equal(parseFigure('0.500').alts, undefined);
});

test('dates in both languages', () => {
  const D = '2027-04-03';
  for (const t of ['3 April 2027', '3rd April, 2027', 'April 3, 2027', '03-Apr-2027', '3rd day of April 2027', 'the third day of April 2027', '2027-04-03', '٣ أبريل ٢٠٢٧', '3 إبريل 2027م', '٣ نيسان ٢٠٢٧', '3 نيسان/أبريل 2027', 'الثالث من أبريل 2027', '٣ من شهر أبريل عام ٢٠٢٧']) assert.equal(findDates(t)[0]?.iso, D, t);
  const levant = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  const gulf = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  for (const l of [levant, gulf]) l.forEach((m, i) => assert.equal(findDates(`٥ ${m} ٢٠٢٧`)[0]?.iso, `2027-${String(i + 1).padStart(2, '0')}-05`, m));
});

test('03/04/2027 is ambiguous and is never chosen silently', () => {
  for (const t of ['03/04/2027', '٠٣/٠٤/٢٠٢٧', '3.4.2027', '3-4-27']) {
    const d = findDates(t)[0];
    assert.equal(d.iso, null, t);
    assert.deepEqual(d.alts, ['2027-04-03', '2027-03-04'], t);
  }
  assert.equal(findDates('25/04/2027')[0].iso, '2027-04-25');
  assert.equal(findDates('04/25/2027')[0].iso, '2027-04-25');
  assert.equal(findDates('04/04/2027')[0].iso, '2027-04-04');
  assert.equal(findDates('31/04/2027')[0].invalid, true);
  assert.equal(findDates('31 April 2027')[0].invalid, true);
  assert.equal(findDates('١٥ رمضان ١٤٤٨ هـ')[0].hijri, true);
  assert.equal(findDates('3 April')[0].partial, true);
  assert.equal(compareDates(findDates('03/04/2027')[0], findDates('3 April 2027')[0]), 'day-first'); // the caller must say it
  assert.equal(compareDates(findDates('03/04/2027')[0], findDates('4 March 2027')[0]), 'unclear');
  assert.equal(compareDates(findDates('03/04/2027')[0], findDates('٠٣/٠٤/٢٠٢٧')[0]), 'same');
  assert.equal(compareDates(findDates('03/04/2027')[0], findDates('9 April 2027')[0]), 'different');
});

test('date arithmetic', () => {
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
  assert.equal(addMonths('2026-11-15', 14), '2028-01-15');
  assert.equal(addDays('2027-02-27', 3), '2027-03-02');
  assert.equal(dayDiff('2027-01-01', '2027-12-31'), 364);
});
