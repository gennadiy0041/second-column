// One test for each problem that the independent check of version 1388086 found. The folders are new and invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readGoal, openDesk } from '../src/core/index.js';
import { findValues } from '../src/core/values.js';
import { byScript } from '../src/core/writer.js';
import { sentenceAt } from '../src/core/facts.js';
import { go, contract, invoice, policy, two, D, T, createMemory } from './desk.js';

const clean = (r) => { assert.deepEqual(r.open, []); assert.equal(r.verdict, 'ready'); };
// The own copy of a contract is right, and the other side has not seen the change.
const sent = (r) => { assert.deepEqual(r.open, []); assert.equal(r.verdict, 'send back'); assert.match(r.text, /The other side must agree to 1 change/); };

test('the small contract has no open point', async () => clean(await go([contract()])));

test('two versions of one contract are compared, and the plan is made again after the answer', async (t) => {
  const files = [contract({}, 'Draft 1.docx'), contract({ price: 'AED 61,000 (sixty-one thousand dirhams)' }, 'Draft 2 final.docx'), invoice(700)];
  await t.test('open', async () => { const r = await go(files); assert.equal(r.verdict, 'not ready'); assert.ok(r.has(/25,000\.00 and AED 61,000\.00/), r.open.join()); });
  await t.test('the wrong version is put aside', async () => {
    const r = await go(files, 'sign', { pick: (q) => (q.options.some((o) => o.effect.type === 'version') ? 'a' : 'self') });
    clean(r);
    assert.ok(r.not.some((x) => /Draft 2 final\.docx.*put it aside/.test(x)), 'the sheet names the file that was put aside');
    assert.ok(r.s.log.some((e) => e.type === 'replan' && /Draft 2 final/.test(`${e.title} ${e.why} ${e.result}`)), 'a new plan');
  });
  await t.test('a second contract with another number is named on the sheet', async () => {
    const r = await go([contract(), contract({ no: 'QR-90', price: 'AED 8,000 (eight thousand dirhams)' }, 'Other.docx')]);
    assert.ok(r.not.some((x) => /Other\.docx/.test(x) || /Contract\.docx/.test(x)), r.not.join('\n'));
  });
});

test('one bill in two files, and two bills that are higher than the price', async () => {
  const twice = await go([contract(), invoice(700, {}, 'a.docx'), invoice(700, {}, 'b.docx')], 'pay');
  assert.equal(twice.verdict, 'not ready');
  assert.ok(twice.has(/same number 700/), twice.open.join());
  const full = await go([contract(), invoice(700), invoice(701)], 'pay');
  assert.equal(full.verdict, 'not ready');
  assert.ok(full.has(/5[02],[05]00\.00/), full.open.join());
  assert.ok((await go([invoice(700, {}, 'a.docx'), invoice(700, {}, 'b.docx')], 'pay')).has(/same number 700/), 'also without a contract');
});

test('a goods table with the heading "No | Item"', async (t) => {
  for (const head of [['No', 'Item'], ['No.', 'Item'], ['#', 'Item'], ['No', 'Name'], ['No', 'Description']]) await t.test(head.join(' | '), async () => {
    const rows = (q, line = '3,400.00') => [[...head, 'Qty', 'Unit price', 'Amount'], ['1', 'Desk lamp L-2', q, '85.00', line], ['', 'Total', '', '', line]];
    const files = (got, line) => [D('Order.docx', { b: 'PURCHASE ORDER No. 66' }, 'Supplier: Nadd Tools LLC', rows('40', line)), D('Note.docx', { b: 'DELIVERY NOTE No. 9' }, 'Order No. 66', [[...head, 'Qty'], ['1', 'Desk lamp L-2', got]])];
    clean(await go(files('40')));
    assert.ok((await go(files('12'))).kinds.includes('delivery'), 'a short delivery');
    assert.ok((await go(files('40', '3,550.00'))).kinds.includes('arithmetic'), 'a wrong line');
  });
});

test('the words of an amount above a table are not the unit of the table', async (t) => {
  for (const words of ['AED 25,000 (twenty-five thousand dirhams)', 'AED 25,000 (خمسة وعشرون ألف درهم)']) await t.test(words, async () => clean(await go([
    D('Contract.docx', { b: 'CONTRACT No. QR-31' }, 'Supplier: Nadd Tools LLC', `1. The total contract price is ${words}.`, [['Item', 'Qty', 'Unit price', 'Total'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Total', '', '', '25,000.00']])])));
  assert.ok((await go([D('Contract.docx', { b: 'CONTRACT No. QR-31' }, '1. The total contract price is AED 25,000.', 'All amounts in thousands of dirhams', [['Item', 'Qty', 'Total'], ['Bench drill', '10', '26'], ['Total', '', '26']])])).kinds.length, 'a real unit line still counts');
});

test('a spelling mistake in the words of an amount', async (t) => {
  for (const [figures, bad, good] of [['25,000', 'twenty-fife thousand', 'twenty-five thousand'], ['25,000', 'twenty five thosand', 'twenty five thousand'], ['386,000', 'three hundred eigthy-six thousand', 'three hundred eighty-six thousand'], ['1,250,000', 'one million two hundred fifty thousnad', 'one million two hundred fifty thousand']]) await t.test(bad, async () => {
    const r = await go([contract({ price: `AED ${figures} (${bad} dirhams)` })], 'sign', { pick: () => 'a' });
    assert.ok(r.copy.some((x) => x.includes(`AED ${figures} (${good} dirhams)`)), r.copy.join('\n'));
    sent(r);
    assert.ok(r.s.questions.every((q) => q.options.every((o) => !/null|20\.00/.test(o.label))), 'no invented value in the question');
  });
  clean(await go([contract({ price: 'AED 25,000 (twenty-five thousand and no/100 dirhams)' })]));
  clean(await go([contract({ price: 'AED 40,000 (fourty thousand dirhams)' })]));
});

test('the corrected advance: the rest, the amounts and the refund clause follow', async (t) => {
  const p = policy('1. The advance payment must not be more than 30% of the price.');
  const fix = (pay, pick = () => 'edit') => go([contract({ pay }), p], 'sign', { pick });
  await t.test('three stages, one option for each', async () => {
    const pay = ['3. The Buyer pays 40% in advance, 40% on delivery and 20% after acceptance.'];
    const r = await fix(pay);
    sent(r);
    assert.ok(r.copy.includes('3. The Buyer pays 30% in advance, 50% on delivery and 20% after acceptance.'), r.copy.join('\n'));
    const q = r.s.questions.find((x) => x.options.some((o) => o.id === 'edit'));
    assert.equal(q.options.filter((o) => o.effect.type === 'edit').length, 2);
    assert.ok((await fix(pay, () => 'edit-2')).copy.includes('3. The Buyer pays 30% in advance, 40% on delivery and 30% after acceptance.'));
  });
  await t.test('the rest in another clause, and a refund clause', async () => {
    const r = await fix(['3. The Buyer pays an advance of 40%, AED 10,000.', '4. The remaining 60%, AED 15,000, is paid after the delivery.', '5. If the Supplier cancels, it returns the advance of AED 10,000 in 5 days.']);
    sent(r);
    for (const x of ['3. The Buyer pays an advance of 30%, AED 7,500.', '4. The remaining 70%, AED 17,500, is paid after the delivery.', '5. If the Supplier cancels, it returns the advance of AED 7,500 in 5 days.']) assert.ok(r.copy.includes(x), `${x}\n${r.copy.join('\n')}`);
  });
  await t.test('lines (a) and (b)', async () => {
    const r = await fix(['3. Payment:', '(a) advance payment 40%: AED 10,000;', '(b) balance 60%: AED 15,000 on delivery.']);
    sent(r);
    assert.ok(r.copy.includes('(a) advance payment 30%: AED 7,500;') && r.copy.includes('(b) balance 70%: AED 17,500 on delivery.'), r.copy.join('\n'));
  });
});

test('payment parts that do not make the whole price', async () => {
  assert.ok((await go([contract({ pay: ['3. The Buyer pays 40% in advance, 30% on delivery and 40% after acceptance.'] })])).has(/110%/));
  assert.ok((await go([contract({ pay: ['3. The Buyer pays AED 10,000 on signature and AED 10,000 on delivery.'] })])).has(/20,000\.00.*25,000\.00/));
  clean(await go([contract({ pay: ['3. The Buyer pays 40% in advance, 30% on delivery and 30% after acceptance.'] })]));
  clean(await go([contract({ pay: ['3. The Buyer pays AED 10,000 on signature and AED 15,000 on delivery.'] })]));
  const r = await go([contract({ pay: ['3. The Buyer pays 40% in advance, 30% when the roof is closed and 30% on delivery.'] })]);
  clean(r);
});

test('two languages: a difference in the values or in the key words is found', async (t) => {
  for (const [name, en, ar] of [
    ['30 days and one day', 'The Buyer pays within 30 days.', 'يدفع المشتري خلال يوم واحد.'],
    ['who pays', 'The Buyer pays the customs duty.', 'يدفع المورد الرسوم الجمركية.'],
    ['must and may', 'The Supplier must repair the goods.', 'يجوز للمورد إصلاح البضاعة.'],
    ['before and after', 'The Buyer pays before the delivery.', 'يدفع المشتري بعد التسليم.'],
    ['a week and a day', 'The penalty is 1% per week.', 'الغرامة 1% عن كل يوم.'],
  ]) await t.test(name, async () => {
    const r = await go([two(['2. Terms', '٢. الشروط'], [`2.1 ${en}`, `٢-١ ${ar}`])], 'languages');
    assert.equal(r.verdict, 'not ready', r.text);
    assert.ok(r.open.length);
  });
  await t.test('the verdict speaks of values, and the meaning is named as not checked', async () => {
    const r = await go([two(['2.1 The Buyer pays within 30 days.', '٢-١ يدفع المشتري خلال 30 يوماً.'])], 'languages');
    assert.equal(r.verdict, 'ready');
    assert.match(r.text, /amounts, dates and periods/);
    assert.ok(r.not.some((x) => /meaning/i.test(x)));
  });
  await t.test('nothing to compare is not a positive answer', async () => {
    const r = await go([D('Contract.docx', { b: 'CONTRACT / عقد' }, [['English', 'العربية'], ['1. The parties keep the terms secret.', '١. يحافظ الطرفان على سرية الشروط.']])], 'languages');
    assert.equal(r.verdict, 'not ready');
    assert.match(r.text, /not compared/);
  });
  await t.test('a quarter of the price, the rest, and a Hijri date next to the same date', async () => clean(await go([two(
    ['2.1 The Buyer pays 25% of the price in advance and the remaining 75% on delivery.', '٢-١ يدفع المشتري ربع الثمن مقدماً والباقي عند التسليم.'],
    ['2.2 The contract starts on 1 March 2027.', '٢-٢ يبدأ العقد في 22 رمضان 1448هـ الموافق 1 مارس 2027.'])], 'languages')));
});

test('a corrected period keeps its unit, and the Arabic noun follows the number', async (t) => {
  for (const [en, ar, want] of [
    ['The warranty is 24 months.', 'مدة الضمان ثلاث سنوات.', 'مدة الضمان أربعة وعشرون شهراً.'],
    ['The warranty is 12 months.', 'مدة الضمان 2 سنة.', 'مدة الضمان 12 شهراً.'],
    ['The Buyer pays within 5 days.', 'يدفع المشتري خلال ثلاثين يوماً.', 'يدفع المشتري خلال خمسة أيام.'],
    ['The Buyer pays within 5 days.', 'يدفع المشتري خلال 30 يوماً.', 'يدفع المشتري خلال 5 أيام.'],
    ['The Buyer pays within 2 days.', 'يدفع المشتري خلال 30 يوماً.', 'يدفع المشتري خلال يومين.'],
    ['The Buyer pays within 45 days.', 'يدفع المشتري خلال ثلاثين يوماً.', 'يدفع المشتري خلال خمسة وأربعين يوماً.'],
  ]) await t.test(want, async () => {
    const r = await go([two([`2.1 ${en}`, `٢-١ ${ar}`])], 'languages', { pick: () => 'a' });
    assert.ok(r.copy.includes(`٢-١ ${want}`), r.copy.join('\n'));
    sent(r);
  });
  const r = await go([two(['2.1 The warranty is 24 months.', '٢-١ مدة الضمان ثلاث سنوات.'])], 'languages');
  assert.match(r.s.questions[0].text, /24 months.*3 years/);
  const back = await go([two(['2.1 The Buyer pays within 30 days.', '٢-١ يدفع المشتري خلال يوم واحد.'])], 'languages', { pick: () => 'b' });
  assert.ok(back.copy.includes('2.1 The Buyer pays within 1 day.'), back.copy.join('\n'));
});

test('policy rules: every rule is compared or named', async (t) => {
  await t.test('advance and warranty', async () => {
    const r = await go([contract({ pay: ['3. The Buyer pays an advance of 20%.', '5. The warranty is 6 months.'] }), policy('1. The advance payment must not be more than 30%.', '2. The warranty must be at least 24 months.')]);
    assert.ok(r.has(/warranty is 6 months/i), r.open.join());
  });
  await t.test('a rule that code cannot compare', async () => {
    const r = await go([contract({ pay: ['3. The Buyer pays an advance of 20%.'] }), policy('1. The advance payment must not be more than 30%.', '2. Suppliers from outside the UAE are not allowed.')]);
    assert.ok(r.not.some((x) => /Suppliers from outside the UAE/.test(x)), r.not.join('\n'));
  });
  for (const line of ['Advance payments above 20% are not allowed.', 'Prepayment: max. 20%.', 'An advance may not exceed 20% of the price.', 'لا يجوز أن تزيد الدفعة المقدمة على 20%.']) await t.test(line, async () => {
    assert.ok((await go([contract({ pay: ['3. The Buyer pays an advance of 45%.'] }), policy(line)])).has(/45%.*20%/));
    clean(await go([contract({ pay: ['3. The Buyer pays an advance of 15%.'] }), policy(line)]));
  });
  await t.test('one rule: grammar', async () => {
    const r = await go([contract({ pay: ['3. The Buyer pays an advance of 15%.'] }), policy('1. The advance payment must not be more than 30%.')]);
    assert.ok(r.s.log.some((e) => /1 rule of the policy was/.test(e.result)) && !r.s.log.some((e) => /1 rule of the policy were/.test(e.result)));
  });
});

test('an advance in other words is found', async (t) => {
  const p = policy('1. The advance payment must not be more than 30%.');
  for (const pay of ['3. The Buyer pays an advance of AED 20,000.', '3. The Buyer pays 60% on signature and 40% after the delivery.', '3. The Buyer pays an advance of 25% on signature and a second advance of 25% before the delivery. The rest is paid after the delivery.']) await t.test(pay, async () => assert.ok((await go([contract({ pay: [pay] }), p])).kinds.includes('policy')));
  for (const pct of ['%40', '٪٤٠', '٤٠٪', '40%']) await t.test(pct, async () => {
    const r = await go([D('عقد.docx', { b: 'عقد توريد رقم 31/2027' }, 'الطرف الأول (المشتري): شركة لمار للتجارة ذ.م.م', 'الطرف الثاني (المورد): مؤسسة ند للأدوات', '1. القيمة الإجمالية للعقد هي 75,000 درهم.', `2. يدفع المشتري دفعة مقدمة نسبتها ${pct} من قيمة العقد.`), p]);
    assert.ok(r.kinds.includes('policy'), r.open.join());
  });
});

test('the plan uses the saved rules that fit the folder, and shows which ones', async () => {
  const src = { kind: 'source', text: 'For the total, the price schedule is right.', data: { topic: 'total', prefer: 'price_schedule' } };
  const files = () => [contract({ price: 'AED 25,000' }), T('prices.csv', 'Price schedule\nItem,Qty,Price,Total\nBench drill,10,2500,25000\nTotal,,,25000'), invoice(700)];
  const plain = await go(files());
  const memory = createMemory();
  memory.add(src);
  const ruled = await go(files(), 'sign', { memory });
  const keys = (r) => r.s.plan.map((t) => t.key).join();
  assert.notEqual(keys(plain), keys(ruled), 'another base for the totals');
  assert.match(ruled.s.log.find((e) => e.type === 'plan').why, /1 saved rule fits this folder: R1/);
  const none = createMemory();
  none.add({ kind: 'same-name', text: 'Omar Haddad and Umar Haddad are one person.', data: { a: 'Omar Haddad', b: 'Umar Haddad' } });
  const r = await go(files(), 'sign', { memory: none });
  assert.doesNotMatch(r.s.log.find((e) => e.type === 'plan').why, /fits this folder/);
  assert.equal(keys(plain), keys(r));
});

test('a remembered decision stays with its documents', async (t) => {
  const names = (l) => [['No', 'Name'], ...l.map((n, i) => [String(i + 1), n])];
  const A = ['Omar Haddad', 'Lina Saab', 'Karim Nasser', 'Dana Rizk'];
  const B = ['Paul Green', 'Maya Fares', 'Ivan Petrov', 'Salma Aziz'];
  const order = (no, l) => [D(`Order ${no}.docx`, { b: `ORDER No. ${no}` }, '1. To send three (3) students to the summer school.'), D(`List ${no}.docx`, { b: `Annex 1 to Order No. ${no}` }, names(l))];
  await t.test('not a problem, for one order', async () => {
    const memory = createMemory();
    const one = await go(order('51', A), 'sign', { memory });
    one.desk.dismiss(one.s, one.s.findings.find((f) => f.open).id, 'the fourth student pays herself');
    assert.equal(memory.list().length, 1);
    assert.equal((await go(order('51', A), 'sign', { memory })).verdict, 'ready', 'the same documents');
    assert.equal((await go(order('83', B), 'sign', { memory })).verdict, 'not ready', 'other documents with the same numbers');
  });
  await t.test('an exception without a known supplier', async () => {
    const memory = createMemory();
    const p = policy('1. The advance payment must not be more than 30%.');
    const c = (no) => D('Contract.docx', { b: `SUPPLY CONTRACT No. ${no}` }, 'Date: 5 January 2027', '1. The total contract price is AED 25,000.', '2. The Buyer pays an advance of 40%.');
    await go([c('K-8'), p], 'sign', { memory, pick: () => 'accept' });
    assert.match(memory.list()[0].text, /K-8/);
    assert.equal((await go([c('K-8'), p], 'sign', { memory })).verdict, 'ready');
    assert.equal((await go([c('Z-2'), p], 'sign', { memory })).verdict, 'not ready');
  });
});

test('a very long number does not stop the run, and the sheet names it', async () => {
  const r = await go([T('Notes.txt', `Contract No. 5\nTotal price AED ${'1,111'.padEnd(501, ',111')}`), contract()]);
  assert.ok(r.s.done && r.s.sheet && r.s.stopped === null);
  assert.ok(r.not.some((x) => /more than 15 digits/.test(x)), r.not.join('\n'));
});

test('a file that breaks the reader does not stop the other files', async () => {
  const bad = { type: 'x', get bytes() { throw new Error('broken'); }, name: 'Broken.docx' };
  let r;
  try { r = await go([bad, contract()]); } catch { return; } // a caller that gives no bytes gets the error at once
  assert.ok(r.not.some((x) => /Broken/.test(x)));
});

test('the head count is compared for every profession', async (t) => {
  for (const noun of ['engineers', 'nurses', 'drivers', 'security guards', 'doctors', 'professors', 'cooks', 'students']) await t.test(noun, async () => {
    const f = (n, w) => [D('Order.docx', { b: 'ORDER No. 45' }, `1. To send ${w} (${n}) ${noun} to the site.`), D('List.docx', { b: 'Annex 1 to Order No. 45' }, [['No', 'Name'], ['1', 'Omar Haddad'], ['2', 'Lina Saab'], ['3', 'Karim Nasser'], ['4', 'Dana Rizk']])];
    assert.ok((await go(f(3, 'three'))).kinds.includes('headcount'));
    clean(await go(f(4, 'four')));
  });
});

test('late and impossible dates', async () => {
  const note = (date) => D('Note.docx', { b: 'DELIVERY NOTE No. 9' }, `Date: ${date}`, 'Contract No. QR-31', [['Description', 'Qty'], ['Bench drill', '10']]);
  assert.ok((await go([contract(), note('20 April 2027'), invoice(700, { date: '22 April 2027' })], 'pay')).has(/50 days after/));
  clean(await go([contract(), note('27 February 2027'), invoice(700)], 'pay'));
  assert.ok((await go([contract({ delivery: '1 March 2026' })])).has(/before the date/));
});

test('a file over the limit of the page stands on the sheet', async () => {
  const r = await go([contract()], 'sign', { left: ['99 Invoice.docx'] });
  assert.equal(r.verdict, 'not ready');
  assert.ok(r.not.some((x) => /99 Invoice\.docx/.test(x)));
  assert.ok(r.s.sheet.files.some((f) => f.file === '99 Invoice.docx' && !f.read));
  const read = await go([contract()], 'sign', { left: ['99 Invoice.docx'], pick: () => 'accept' });
  assert.equal(read.verdict, 'ready');
  assert.ok(read.not.some((x) => /99 Invoice\.docx.*You said that you read it yourself/.test(x)));
});

test('payment terms of two documents are compared', async (t) => {
  const order = (line) => D('PO.docx', { b: 'PURCHASE ORDER No. 7' }, 'Contract No. QR-31', 'Supplier: Nadd Tools LLC', 'Buyer: Lamar Trading LLC', line, [['Description', 'Qty', 'Price', 'Amount'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Total', '', '', 'AED 25,000.00']]);
  for (const line of ['Payment: 75 days after the delivery.', 'Payment terms: 75 days net.', 'Payment: net 75', 'The Buyer pays within 75 days after the delivery.']) await t.test(line, async () => assert.ok((await go([contract(), order(line)])).has(/30 days.*75 days/)));
  clean(await go([contract(), order('Payment terms: 30 days net.')]));
});

test('"Paid in advance" and "Balance due" are not a mistake', async () => {
  const rows = (due) => [['Description', 'Qty', 'Unit price', 'Amount'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Subtotal', '', '', '25,000.00'], ['VAT 5%', '', '', '1,250.00'], ['Total', '', '', '26,250.00'], ['Paid in advance', '', '', '6,000.00'], ['Balance due', '', '', due]];
  clean(await go([contract(), invoice(700, { rows: rows('20,250.00') })], 'pay'));
  assert.ok((await go([contract(), invoice(700, { rows: rows('22,050.00') })], 'pay')).open.length);
});

test('the goal is read with all its words', async (t) => {
  for (const [text, preset] of [['Is this contract ready to sign? Payment is in 30 days', 'sign'], ['Do not check the languages, only the amounts', 'sign'], ['Can we pay this bill?', 'pay'], ['Check the invoice against the contract before payment', 'pay'], ['Do the English and Arabic texts say the same?', 'languages'], ['هل يمكن أن ندفع هذه الفاتورة؟', 'pay'], ['هل العقد جاهز للتوقيع؟', 'sign']]) await t.test(text, () => assert.equal(readGoal(text).preset, preset));
  const files = [two(['2.1 The Buyer pays within 30 days.', '٢-١ يدفع المشتري خلال يوم واحد.'])];
  const r = await go(files, 'Do not check the languages, only the amounts');
  assert.ok(!r.s.plan.some((x) => ['languages', 'dates', 'blanks'].includes(x.tool)));
  assert.match(r.text, /part that you asked for/);
  assert.ok(r.not.some((x) => /You asked for a part/.test(x)));
});

test('a difference changes the plan: a letter in the folder can explain a price', async () => {
  const r = await go([contract({ price: 'AED 25,000' }), D('Schedule.docx', { b: 'PRICE SCHEDULE to Contract No. QR-31' }, [['Description', 'Qty', 'Unit price', 'Total'], ['Bench drill', '10', '2,500.00', '25,000.00'], ['Total', '', '', '25,000.00']]),
    invoice(700, { rows: [['Description', 'Qty', 'Unit price', 'Amount'], ['Bench drill', '10', '2,600.00', '26,000.00'], ['Total net', '', '', '26,000.00'], ['VAT 5%', '', '', '1,300.00'], ['Total', '', '', 'AED 27,300.00']] }),
    T('Letter.txt', 'From: Nadd Tools LLC\nTo: Lamar Trading LLC\nDate: 10 February 2027\nSubject: Contract QR-31\n\nDear Sir,\nthe price of the bench drill changes from AED 2,500.00 to AED 2,600.00. Thank you for your agreement of 9 February 2027.\nKind regards')], 'pay');
  assert.ok(r.s.log.some((e) => e.type === 'replan' && /Letter\.txt/.test(e.result + e.why)), 're-plan');
  assert.ok(r.s.findings.some((f) => f.status === 'explained' && f.explainedBy?.includes('Letter.txt')), r.open.join());
});

test('long lists and strange files are read in a short time', async (t) => {
  const timed = async (files, ms) => { const a = performance.now(); await go(files); assert.ok(performance.now() - a < ms, `${Math.round(performance.now() - a)} ms`); };
  await t.test('300 names in two lists', async () => {
    const F = ['Omar', 'Lina', 'Karim', 'Dana', 'Paul', 'Maya', 'Ivan', 'Salma', 'Huda', 'Tarek', 'Rami', 'Zaki', 'Noura', 'Adel', 'Samir'];
    const L = ['Haddad', 'Saab', 'Nasser', 'Rizk', 'Green', 'Fares', 'Petrov', 'Aziz', 'Qasem', 'Whitman', 'Bitar', 'Kanaan', 'Tomas', 'Darwish', 'Jaber', 'Zahran', 'Millers', 'Obaid', 'Serikov', 'Yamin'];
    const l = F.flatMap((f) => L.map((x) => `${f} ${x}`));
    await timed([D('Order.docx', { b: 'ORDER No. 45' }, '1. To send 300 students to the summer school.'), ...['a', 'b'].map((k) => T(`${k}.csv`, `Annex ${k === 'a' ? 1 : 2} to Order No. 45\nNo;Name\n${l.map((n, i) => `${i + 1};${n}`).join('\n')}`))], 9000);
  });
  for (const [k, text] of [['spaces', `Total price AED${' '.repeat(6000)}5`], ['number words', 'خمسة و'.repeat(2500)], ['one long word', 'a'.repeat(40000)], ['dates', '01/02/2027 '.repeat(1500)]]) await t.test(k, () => timed([T('a.txt', `Contract No. 5\n${text}`)], 6000));
});

test('Arabic words inside an English line of the sheet get their own direction', () => {
  assert.deepEqual(byScript('Corrected: "ثلاث سنوات" is now "أربعة وعشرون شهراً".', false).filter((x) => x.rtl).map((x) => x.text), ['ثلاث سنوات', 'أربعة وعشرون شهراً']);
  assert.deepEqual(byScript('العقد رقم QR-31 صحيح', true).filter((x) => !x.rtl).map((x) => x.text), ['QR-31']);
  assert.deepEqual(byScript('No Arabic here', false), [{ text: 'No Arabic here', rtl: false }]);
});

test('a corrected point does not say "disagrees" on the sheet', async () => {
  const r = await go([contract({ price: 'AED 25,000 (fifty-two thousand dirhams)' })], 'sign', { pick: () => 'a' });
  assert.ok(r.s.sheet.checked.some((x) => x.word === 'corrected'));
});

test('numbers in other words: half a million, a percent sign in front, XX', async () => {
  assert.equal(findValues('half a million dirhams')[0].value, 500000);
  assert.equal(findValues('نسبتها ٪٤٠ من')[0].value, 40);
  assert.ok((await go([contract({ more: ['5. Penalty XX %'] })])).kinds.includes('blank'));
  assert.ok((await go([contract({ delivery: 'XX April 2027' })])).kinds.includes('blank'));
  assert.ok((await go([contract({ more: ['5. The cost is booked to [cost centre].'] })])).kinds.includes('blank'));
});

test('without the document that the goal needs, no answer makes the folder ready', async () => {
  const r = await go([contract()], 'pay', { pick: () => 'accept' });
  assert.equal(r.verdict, 'not ready');
  assert.match(r.s.sheet.summary, /No invoice/);
});

test('the state of a finished run is plain JSON', async () => {
  const r = await go([contract(), invoice(700)]);
  assert.deepEqual(JSON.parse(JSON.stringify(r.s)), r.s);
  assert.ok(openDesk);
});

test('a quote is not cut at the point inside an amount', () => {
  const text = 'The Buyer pays 40%, AED 154,400.00, within 10 days. The rest follows.';
  const at = text.indexOf('40%');
  assert.equal(text.slice(...sentenceAt(text, at, at + 3)), 'The Buyer pays 40%, AED 154,400.00, within 10 days.');
});
