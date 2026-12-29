// A clause that one language leaves out, with the language model: two signs together are a mistake, one sign is a question,
// and a clause that stands inside another clause is not missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STATUS } from '../src/core/checks.js';
import { encoder } from './model.js';
import { go, T } from './desk.js';

const CLEANING = [
  ['The Cleaner washes the floors of the gym every evening after the last class.', 'يغسل عامل النظافة أرضيات الصالة الرياضية كل مساء بعد آخر حصة.'],
  ['The Gym pays AED 3,600 at the end of each month.', 'تدفع الصالة 3,600 درهم في نهاية كل شهر.'],
  ['The Cleaner brings his own machines, and the Gym gives water and electricity.', 'يحضر عامل النظافة آلاته الخاصة، وتوفر الصالة الماء والكهرباء.'],
  ['Keys that are lost are replaced at the cost of the Cleaner.', 'تُستبدل المفاتيح المفقودة على نفقة عامل النظافة.'],
  ['The Gym may not ask the Cleaner to work on public holidays.', 'لا يجوز للصالة أن تطلب من عامل النظافة العمل في العطل الرسمية.'],
  ['The Cleaner has an insurance for damage to the property of others.', 'لدى عامل النظافة تأمين ضد الأضرار التي تلحق بممتلكات الغير.'],
  ['The contract ends on 30 June 2028.', 'ينتهي العقد في 30 يونيو 2028.'],
];
const BOAT = [
  ['The Owner rents the boat "Noura" to the Club for the summer season.', 'يؤجر المالك القارب «نورة» إلى النادي لموسم الصيف.'],
  ['The rent for the season is AED 45,000, paid before the first trip.', 'أجرة الموسم 45,000 درهم تُدفع قبل أول رحلة.'],
  ['The Club pays for fuel and for the place in the harbour.', 'يدفع النادي ثمن الوقود ورسوم الرسو في الميناء.'],
  ['The boat never carries more than 12 persons.', 'لا يحمل القارب أكثر من 12 شخصاً في أي وقت.'],
  ['Only a captain with a valid licence steers the boat.', 'لا يقود القارب إلا ربان يحمل رخصة سارية.'],
  ['The Owner repairs the engine within three days when it stops working.', 'يصلح المالك المحرك خلال ثلاثة أيام إذا توقف عن العمل.'],
  ['The Club gives the boat back clean and with a full tank.', 'يعيد النادي القارب نظيفاً وبخزان وقود ممتلئ.'],
  ['The courts of Sharjah decide disputes.', 'تفصل محاكم الشارقة في المنازعات.'],
];
const en = (l) => l.map((x) => x[0]);
const ar = (l) => l.map((x) => x[1]);
const no = (l, i) => l.filter((_, k) => k !== i);
const number = (l) => l.map((x, i) => `${i + 1}. ${x}`);
const mix = (l) => l.map((_, i) => l[(i * 5 + 2) % l.length]); // another order; 5 has no common part with 6, 7 or 8
const join = (l, i) => [...l.slice(0, i), `${l[i]} ${l[i + 1]}`, ...l.slice(i + 2)];
const paper = (e, a, how = number) => [T('Contract.txt', ['CONTRACT No. QR-31 / عقد رقم QR-31', ...how(e), ...how(a)].join('\n\n'))];
const run = (e, a, how) => go(paper(e, a, how), 'sign', { encoder });
const status = (r) => r.s.findings.filter((f) => f.open).map((f) => f.status);

for (const [name, L] of [['cleaning', CLEANING], ['boat', BOAT]]) {
  test(`${name}: the same clauses, other numbers and another order: ready`, async () => {
    for (const a of [ar(L), mix(ar(L))]) {
      const r = await run(en(L), a);
      assert.deepEqual(r.open, []);
      assert.equal(r.verdict, 'ready');
    }
  });
  for (const i of L.keys()) test(`${name}: clause ${i + 1} is left out in one language, and the numbers go on`, async () => {
    for (const [e, a, from, to] of [[en(L), no(ar(L), i), 'English', 'Arabic'], [no(en(L), i), ar(L), 'Arabic', 'English'], [en(L), mix(no(ar(L), i)), 'English', 'Arabic']]) {
      const r = await run(e, a);
      assert.equal(r.verdict, 'not ready');
      assert.equal(r.open.length, 1, r.open.join('\n'));
      // Two boat clauses are as near to one Arabic text ("pays for fuel", "with a full tank"): then it is a question that shows the clause.
      if (name === 'boat' && [2, 6].includes(i) && status(r)[0] === STATUS.look) { assert.ok(r.s.findings.find((f) => f.open).evidence.some((x) => x.quote.includes(L[i][from === 'English' ? 0 : 1]))); continue; }
      assert.ok(r.open[0].startsWith(`Clause ${i + 1} is in ${from}`), r.open[0]);
      assert.ok(r.open[0].includes(L[i][from === 'English' ? 0 : 1].slice(0, 30)), r.open[0]);
      assert.deepEqual(status(r), [STATUS.disagrees], `${from} without ${to}`);
    }
  });
}

test('each language leaves out another clause: the count is the same, so this is a question', async () => {
  for (const [L, i, k] of [[CLEANING, 2, 5], [CLEANING, 4, 0], [BOAT, 3, 6], [BOAT, 5, 1]]) {
    const r = await run(no(en(L), i), no(ar(L), k));
    assert.equal(r.verdict, 'not ready');
    const said = r.s.findings.filter((f) => f.open).flatMap((f) => f.evidence.map((e) => e.quote)).join('\n');
    assert.ok(said.includes(L[k][0]) && said.includes(L[i][1]), 'both clauses are shown');
  }
});

test('two clauses stand in one clause of the other language: nothing is missing', async () => {
  for (const [L, i] of [[CLEANING, 1], [CLEANING, 3], [CLEANING, 5], [BOAT, 0], [BOAT, 2], [BOAT, 4], [BOAT, 6]]) for (const [e, a] of [[en(L), join(ar(L), i)], [join(en(L), i), ar(L)]]) {
    const r = await run(e, a);
    assert.deepEqual(r.s.findings.filter((f) => f.open && f.status === STATUS.disagrees).map((f) => f.title), [], `${i}`);
  }
});

test('a wrong value in a clause that holds two clauses is found', async () => {
  for (const [L, i, a, b] of [[CLEANING, 1, '3,600', '6,300'], [CLEANING, 5, '2028', '2029'], [BOAT, 0, '45,000', '54,000'], [BOAT, 3, '12', '21']]) {
    const good = await run(en(L), join(ar(L), i));
    assert.ok(!good.open.some((x) => x.includes(a)), good.open.join('\n'));
    const r = await run(en(L), join(ar(L).map((x) => x.replace(a, b)), i));
    assert.ok(r.s.findings.some((f) => f.open && f.status === STATUS.disagrees && /English says/.test(f.title)), r.open.join('\n') || 'no open point');
  }
});

test('a sentence about the paper itself has no partner, and nothing is missing', async () => {
  for (const x of ['هذه النسخة العربية لها ترتيب آخر للبنود.', 'هذه ترجمة عربية للعقد المكتوب باللغة الإنجليزية.']) {
    const r = await run(en(BOAT), [x, ...mix(ar(BOAT))], (l) => l);
    assert.deepEqual(r.open, []);
  }
});

test('no clause numbers: a clause that has no partner is still not a small note', async () => {
  for (const i of [0, 3, 5]) {
    const r = await run(en(BOAT), mix(no(ar(BOAT), i)), (l) => l);
    assert.equal(r.verdict, 'not ready');
    assert.ok(r.s.findings.some((f) => f.open && f.evidence.some((e) => e.quote.includes(BOAT[i][0].slice(0, 30)))), r.open.join('\n'));
  }
});
