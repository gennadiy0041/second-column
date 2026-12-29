// After a corrected copy: a change in a paper between two sides is not "ready to sign" until the other side agrees.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readFile } from '../src/core/index.js';
import { isShared } from '../src/core/doctype.js';
import { takeFacts } from '../src/core/facts.js';
import { go, contract, invoice, policy, two, D } from './desk.js';

const root = fileURLToPath(new URL('../demo/', import.meta.url));
const demo = (k) => { const dir = root + readdirSync(root).find((n) => n.startsWith(k + '-')); return readdirSync(dir).map((name) => ({ name, bytes: new Uint8Array(readFileSync(`${dir}/${name}`)) })); };
const sheetText = async (r) => (await readFile(r.desk.output(r.s.outputs.find((o) => o.kind === 'sheet').id))).passages.map((g) => g.text).join('\n');

test('folder A: two changes in the contract, and the sheet names both', async () => {
  const pick = (q) => (q.options.some((o) => o.id === 'edit') ? 'edit' : /Clause 4\.3/.test(q.text) ? 'accept' : 'a');
  const r = await go(demo('A'), 'sign', { pick });
  assert.equal(r.verdict, 'send back');
  assert.equal(r.text, 'Ready to send back. The other side must agree to 2 changes');
  assert.match(r.s.sheet.summary, /There are no open points\. When the other side agrees, accept the tracked changes in "Supply contract SC-2027-014 \(corrected\)\.docx" before the signature\.$/);
  const c = r.s.sheet.changes;
  assert.deepEqual(c.map((x) => x.title), ['Clause 2.1: English says AED 386,000.00, Arabic says AED 368,000.00', 'The advance payment is 40%, the policy allows not more than 30%']);
  assert.ok(c.every((x) => x.file.endsWith('(corrected).docx') && x.edits.length && x.edits.every((e) => e.places.length && e.was && e.now && e.was !== e.now)));
  assert.ok(c[0].edits.some((e) => e.now === 'ثلاثمئة وستة وثمانون ألف' && e.dir === 'rtl'));
  assert.equal(c[1].edits.filter((e) => e.was === '40%' && e.now === '30%').length, 1, 'both languages in one line');
  const last = r.s.log.at(-1);
  assert.equal(last.title, r.text);
  assert.match(last.why, /The other side has not seen the changes yet/);
  const text = await sheetText(r);
  assert.match(text, /Changes that the other side must agree to/);
  assert.match(text, /Send this copy to the other side\. When both sides agree, accept the tracked changes\. Then sign\./);
  assert.match(text, /Was: 40%[\s\S]*Now: 30%/);
  assert.doesNotMatch(text, /^Ready to sign/m);
});

test('folder A with an open point: it stays "not ready", and the changes are named too', async () => {
  const r = await go(demo('A'), 'sign', { pick: (q) => (q.options.some((o) => o.id === 'edit') ? 'edit' : q.suggest ?? 'self') });
  assert.equal(r.text, 'Not ready to sign');
  assert.equal(r.s.sheet.summary, '1 point is open. 1 letter is ready for you to send. The other side must agree to 2 changes in the corrected copy.');
  assert.equal(r.s.sheet.changes.length, 2);
});

test('folder C: the order of the own organisation needs no other side', async () => {
  const r = await go(demo('C'), 'sign', { pick: (q) => (/spelling/.test(q.text) ? 'accept' : 'a') });
  assert.equal(r.verdict, 'ready');
  assert.deepEqual(r.s.sheet.changes, []);
  assert.match(r.s.sheet.summary, /There are no open points\. Accept the tracked changes in "Order 118-S exchange semester \(corrected\)\.docx" before the signature\.$/);
});

test('one change, a refused change and no change', async () => {
  const wrong = () => [contract({ price: 'AED 25,000 (twenty-six thousand dirhams)' })];
  const one = await go(wrong(), 'sign', { pick: () => 'a' });
  assert.equal(one.text, 'Ready to send back. The other side must agree to 1 change. Only one paper was read');
  const accepted = await go(wrong(), 'sign', { pick: (q) => (q.options.some((o) => o.id === 'accept') ? 'accept' : 'self') });
  assert.notEqual(accepted.verdict, 'send back');
  assert.deepEqual(accepted.s.sheet.changes, []);
  const clean = await go([contract()]);
  assert.equal(clean.verdict, 'ready');
  assert.doesNotMatch(clean.s.sheet.summary, /tracked changes/);
});

test('the words fit the goal', async () => {
  const lang = await go([two(['2.1 The warranty is 24 months.', '٢-١ مدة الضمان ثلاث سنوات.'])], 'languages', { pick: () => 'a' });
  assert.equal(lang.text, 'The two languages agree in the corrected copy. The other side must agree to 1 change');
  const pay = await go([contract({ price: 'AED 25,000 (twenty-six thousand dirhams)' }), invoice('INV-8')], 'pay', { pick: (q) => (q.options.some((o) => o.id === 'a') ? 'a' : 'self') });
  assert.equal(pay.verdict, 'send back', pay.open.join());
  assert.equal(pay.text, 'Not ready to pay. The other side must agree to 1 change');
  assert.match(pay.s.sheet.summary, /accept the tracked changes in .* before you pay\./);
});

test('which papers stand between two sides', async () => {
  const doc = async (f) => takeFacts(await readFile(await f));
  assert.ok(isShared(await doc(contract())));
  assert.ok(isShared(await doc(D('Order.docx', { b: 'PURCHASE ORDER No. 7' }, 'Buyer: Lamar Trading LLC', 'Supplier: Nadd Tools LLC', '10 drills, total AED 25,000.'))));
  assert.ok(!isShared(await doc(policy('1. The advance payment must not be more than 30% of the price.'))));
  assert.ok(!isShared(await doc(D('Order.docx', { b: 'ORDER No. 118-S' }, 'On sending students abroad', '1. Send nine (9) students to Izmir.', 'Rector: A. Saleh'))));
});
