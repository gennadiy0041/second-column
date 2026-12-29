import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from '../src/core/read.js';
import { takeFacts } from '../src/core/facts.js';
import { clauseNumber, pairClauses } from '../src/core/clauses.js';
import { compareLanguages, compareMeaning } from '../src/core/checks.js';
import { setEncoder, getEncoder, hasEncoder, pairByMeaning, NOT_LOADED } from '../src/core/meaning.js';
import { openDesk } from '../src/core/index.js';
import { D } from './helpers.js';

const doc = async (...blocks) => takeFacts(await readFile(await D('Contract.docx', ...blocks)));

// A small fake model: a clause is a bag of known words, and the English and the Arabic word share one place.
const WORDS = [['price', 'سعر'], ['deliver', 'يسلم', 'التسليم'], ['pay', 'يدفع'], ['warranty', 'الضمان'], ['court', 'محاكم'], ['delay', 'التأخير'], ['notice', 'إشعار'], ['chair', 'كرسي']];
const fake = { calls: 0, async embed(texts) { this.calls++; return texts.map((t) => Float32Array.from(WORDS.map((w) => (w.some((x) => t.toLowerCase().includes(x)) ? 1 : 0.01)))); } };

test('clauses of a two-column table are paired by the row and by the number', async () => {
  const d = await doc({ b: 'CONTRACT / عقد' }, [
    ['1. The price is AED 5,000 for all goods.', '1. السعر 5,000 درهم لجميع البضائع.'],
    ['2.1 The Supplier delivers 12 chairs.\n2.2 The Buyer pays in 30 days.', '2.1 يسلم المورد 12 كرسياً.\n2.2 يدفع المشتري خلال 30 يوماً.'],
    ['3. The warranty is two years for all chairs.', ''],
  ]);
  const p = pairClauses(d);
  assert.equal(p.how, 'table');
  assert.deepEqual(p.pairs.map((x) => [x.en.num, x.ar.num]), [['1', '1'], ['2.1', '2.1'], ['2.2', '2.2']]);
  assert.deepEqual(p.enAlone.map((x) => x.num), ['3']);
  assert.equal(p.arAlone.length, 0);
  const r = await compareLanguages(d);
  assert.deepEqual(r.findings.filter((f) => f.status !== 'agrees').map((f) => [f.kind, f.status]), [['clause-alone', 'disagrees']]);
});

test('a clause number that looks like a decimal is not an amount', async () => {
  const d = await doc({ b: 'AGREEMENT / اتفاقية' }, [
    ['4.10 The Client gives notice 15 days before.', '4.10 يقدم العميل إشعاراً قبل 15 يوماً.'],
    ['4.11 Clause 4.10 is valid for both parties.', '4.11 يسري البند 4.10 على الطرفين.'],
  ]);
  const r = await compareLanguages(d);
  assert.deepEqual(r.findings.filter((f) => f.status !== 'agrees'), []);
  assert.equal(d.facts.some((f) => f.type === 'money' || f.value === 4.1), false);
});

test('without a model the meaning is "could not check"', async () => {
  assert.equal(hasEncoder(), false);
  assert.deepEqual(await pairByMeaning(['a'], ['b']), { ok: false, reason: NOT_LOADED, pairs: [], aAlone: [], bAlone: [], unsure: [] });
  const r = await compareMeaning(await doc([['1. The price is fixed for one year.', '1. السعر ثابت لمدة سنة.']]));
  assert.equal(r.findings[0].status, 'could not check');
});

test('pairs are mutual best matches, a clause without a pair stays alone', async () => {
  const en = ['The price is fixed', 'We deliver in May', 'The warranty is long'];
  const ar = ['التسليم في مايو', 'السعر ثابت'];
  const r = await pairByMeaning(en, ar, { model: fake });
  assert.deepEqual(r.pairs.map((p) => [p.i, p.j]).sort(), [[0, 1], [1, 0]]);
  assert.deepEqual(r.aAlone, [2]);
  assert.deepEqual(r.bAlone, []);
});

test('two equal candidates are unsure, not a pair', async () => {
  const r = await pairByMeaning(['The price is fixed'], ['السعر ثابت', 'السعر نهائي'], { model: fake });
  assert.equal(r.pairs.length, 0);
  assert.equal(r.unsure.length, 1);
  assert.equal(r.aAlone.length, 0);
});

test('a model that fails gives a reason and no result', async () => {
  for (const embed of [async () => { throw new Error('no memory'); }, async () => [], async (t) => t.map((_, i) => new Float32Array(i + 1))]) {
    const r = await pairByMeaning(['a', 'b'], ['c'], { model: { embed } });
    assert.equal(r.ok, false);
    assert.match(r.reason, /could not be checked/);
  }
});

test('setEncoder takes an object with embed()', () => {
  assert.throws(() => setEncoder({}), TypeError);
  setEncoder(fake);
  assert.equal(getEncoder(), fake);
  setEncoder(null);
  assert.equal(hasEncoder(), false);
});

test('with a model the agent compares the meaning and says it in the sheet', async () => {
  const rows = (second) => [
    ['1. The price of the goods stays the same for one year.', '1. يبقى السعر دون تغيير لمدة سنة واحدة.'],
    ['2. The Supplier delivers all goods to the store.', second],
    ['3. The courts of the city decide every dispute.', '3. تختص محاكم المدينة بالنظر في كل نزاع.'],
  ];
  const run = async (second) => {
    const desk = openDesk({ files: [await D('Contract.docx', { b: 'CONTRACT / عقد' }, rows(second))], encoder: fake, now: '2027-01-03T10:00:00Z' });
    return desk.run(desk.start('languages'), { decide: (s, d) => d.answer(s, s.waiting.id, 'self') });
  };
  const good = await run('2. يسلم المورد جميع البضائع إلى المخزن.');
  assert.equal(good.sheet.verdict, 'ready');
  assert.ok(good.sheet.checked.some((x) => x.kind === 'meaning'));
  assert.ok(!good.sheet.notChecked.some((x) => /meaning/i.test(x.title)));
});

test('"3. يؤمّن" is clause 3: the word begins like "day", and it is another word', async () => {
  assert.equal(clauseNumber('3. يؤمّن المتحف اللوحات بمبلغ 2,350,000 درهم.'), '3');
  assert.equal(clauseNumber('4) شهرياً يرسل المورد تقريراً.'), '4');
  assert.equal(clauseNumber('5. Daylight must not fall on the paintings.'), '5');
  for (const x of ['3.5 days after the delivery', '30) يوم بعد التسليم', '1.5 شهر', '2.5% of the price', '1.5 months']) assert.equal(clauseNumber(x), null, x);
  const d = await doc({ b: 'LOAN / إعارة' }, '1. The Lender gives eleven paintings to the Museum.', '1. يعير المعير المتحف إحدى عشرة لوحة.', '2. The Museum insures the paintings for AED 2,350,000.', '2. يؤمّن المتحف على اللوحات بمبلغ 2,350,000 درهم.', '3. The Museum pays the transport.', '3. يدفع المتحف تكاليف النقل.');
  const p = pairClauses(d);
  assert.deepEqual([p.pairs.map((x) => [x.en.num, x.ar.num]), p.enAlone.length, p.arAlone.length], [[['1', '1'], ['2', '2'], ['3', '3']], 0, 0]);
});

test('"from 3 October to 19 December 2027": the first day has no year, and it is compared too', async () => {
  const run = async (en, ar) => (await compareLanguages(await doc({ b: 'LOAN / إعارة' }, `1. The paintings hang in the Museum ${en}.`, `1. تعرض اللوحات في المتحف ${ar}.`, '2. The Museum pays the transport in both directions.', '2. يدفع المتحف تكاليف النقل ذهاباً وإياباً.', '3. The light must not be stronger than 50 lux.', '3. يجب ألا تزيد الإضاءة على 50 لوكس.', '4. The Lender may visit the paintings at any time.', '4. يجوز للمعير زيارة اللوحات في أي وقت.'))).findings.filter((f) => f.kind === 'language-value' && f.status !== 'agrees').map((f) => [f.status, f.title]);
  assert.deepEqual(await run('from 3 October to 19 December 2027', 'من 3 أكتوبر إلى 19 ديسمبر 2027'), []);
  assert.deepEqual(await run('from 3 October 2027 to 19 December 2027', 'من 3 أكتوبر إلى 19 ديسمبر 2027'), []);
  assert.deepEqual(await run('from 3 October to 19 December 2027', 'من 8 أكتوبر إلى 19 ديسمبر 2027'), [['disagrees', 'Clause 1: English says 3 October, Arabic says 8 October']]);
  assert.deepEqual(await run('from 3 October to 19 December 2027', 'من 3 نوفمبر إلى 19 ديسمبر 2027'), [['disagrees', 'Clause 1: English says 3 October, Arabic says 3 November']]);
});
