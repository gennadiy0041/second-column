// The third repair, after a second set of folders that the program had not seen. For every cause: clean folders that must be
// ready, and the same folders with one mistake that must stay open. All texts are invented for this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, contract, invoice, policy, two, D, T } from './desk.js';

const clean = (r) => { assert.deepEqual(r.open, []); assert.equal(r.verdict, 'ready'); };
// [name, folder, null | what must be open, goal, a check of more]
const run = (cause, list) => test(cause, async (t) => {
  for (const [name, files, bad = null, goal = 'sign', more = null] of list) await t.test(name, async () => {
    const r = await go(await Promise.all(files()), goal);
    if (!bad) clean(r);
    else {
      assert.equal(r.verdict, 'not ready', 'the mistake was not seen');
      assert.ok(bad instanceof RegExp ? r.has(bad) : r.kinds.includes(bad), `not open: ${bad}\n${r.open.join('\n') || 'no open point'}`);
    }
    more?.(r);
  });
});
const explained = (r) => assert.ok(r.s.findings.some((f) => !f.gone && f.status === 'explained'), 'nothing is marked as explained');

// ---------- Parts of the payment ----------

const pays = (...pay) => () => [contract({ pay })];
run('the parts of the payment', [
  ['an advance that is taken back is no second part', pays('3. The Buyer pays an advance of 15%. It takes the advance back with 15% of each bill.')],
  ['the same with "recovers"', pays('3. An advance of 20% is paid on signature.', 'The Buyer recovers 20% from every invoice until the advance is paid back.')],
  ['the same in Arabic', () => [D('عقد.docx', { b: 'عقد توريد رقم م-31' }, 'التاريخ: 5 يناير 2027', 'المشتري: شركة لمار ذ.م.م', 'المورد: مؤسسة ند للأدوات', 'السعر الإجمالي للعقد 25,000 درهم.', 'يدفع المشتري دفعة مقدمة بنسبة 15%.', 'ويسترد المشتري الدفعة المقدمة بخصم 15% من كل فاتورة.')]],
  ['three parts with their own events', pays('3. The Buyer pays the price in three parts: AED 7,500 after the signature, AED 12,500 after the approval of the drawings, AED 5,000 after the opening.')],
  ['three parts, one is wrong', pays('3. The Buyer pays the price in three parts: AED 7,500 after the signature, AED 13,500 after the approval of the drawings, AED 5,000 after the opening.'), 'shares'],
  ['an event that nobody expects', pays('3. The Buyer pays AED 10,000 on signature, AED 9,000 when the crane leaves the yard and AED 6,000 on delivery.')],
  ['an event that nobody expects, and a wrong amount', pays('3. The Buyer pays AED 10,000 on signature, AED 9,900 when the crane leaves the yard and AED 6,000 on delivery.'), 'shares'],
  ['three parts in Arabic', () => [D('عقد.docx', { b: 'عقد توريد رقم م-31' }, 'التاريخ: 5 يناير 2027', 'المشتري: شركة لمار ذ.م.م', 'المورد: مؤسسة ند للأدوات', 'السعر الإجمالي للعقد 25,000 درهم.', 'يدفع المشتري السعر على ثلاث دفعات: 7,500 درهم بعد التوقيع، و12,500 درهم بعد اعتماد الرسومات، و5,000 درهم بعد الافتتاح.')]],
  ['one mistake in both languages is one point', () => [two(['1.2 The Buyer pays AED 10,000 on signature, AED 9,000 on delivery and AED 9,000 after the installation.', '١-٢ يدفع المشتري 10,000 درهم عند التوقيع و9,000 درهم عند التسليم و9,000 درهم بعد التركيب.'])], 'shares', 'sign', (r) => assert.equal(r.open.filter((x) => /payments add up/.test(x)).length, 1)],
]);
