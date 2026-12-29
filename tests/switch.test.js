// The switch of the language model (src/ui/config.js), and the words of the demo folders in both cases.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as config from '../src/ui/config.js';
import { createHands } from '../src/ui/hands.js';
import { FILE, words } from './said.js';
import { go, D } from './desk.js';
import { encoder } from './model.js';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const TALK = /\bmodel\b|\bAI\b|multilingual|ONNX/i;
const part = (yes) => new RegExp(`<(p|div|li|span)\\b[^>]*data-with-model="${yes}"[^>]*>[\\s\\S]*?</\\1>`, 'g');
const text = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');

test('the switch is one constant', () => {
  assert.deepEqual(Object.keys(config), ['MODEL']);
  assert.equal(typeof config.MODEL, 'boolean');
});

test('the help: without the parts for the model the page does not speak of it', () => {
  const off = page.replace(part('yes'), '').replace(/<p class="model-line"[^>]*><\/p>/, '').replace(/<h2 id="made-title">[\s\S]*$/, (x) => x.replace('Create AI Agents Championship', ''));
  assert.doesNotMatch(text(off), TALK);
  assert.match(text(off), /The meaning of the sentences is not compared, and the sign sheet says so/);
  const on = page.replace(part('no'), '');
  assert.match(text(on), /A small open AI model, multilingual-e5-small, runs inside this page/);
  assert.doesNotMatch(text(on), /The meaning of the sentences is not compared/);
  assert.equal(part('yes').test(page) && part('no').test(page), true);
  for (const m of page.matchAll(/<[^>]*data-with-model="[^"]*"[^>]*>/g)) assert.match(m[0], / hidden>/, 'nothing is shown before the page knows the switch');
});

const paper = (...rows) => D('Contract.docx', { b: 'CONTRACT No. QR-31 / عقد رقم QR-31' }, [['English', 'العربية'], ...rows]);
const rows = [
  ['1. The total contract price is AED 25,000 without VAT.', '1. إجمالي قيمة العقد 25,000 درهم دون ضريبة القيمة المضافة.'],
  ['2. The Supplier delivers the drills by 1 March 2027.', '2. يسلم المورد المثاقب قبل 1 مارس 2027.'],
  ['3. The warranty is 24 months.', '3. مدة الضمان 24 شهراً.'],
  ['4. The Buyer pays within 30 days after the delivery.', '4. يدفع المشتري خلال 30 يوماً بعد التسليم.'],
];

test('without a model no step, no finding and no line of the sheet speaks of one, and the sheet says what was not compared', async () => {
  for (const [name, r] of [['clean', rows], ['a wrong amount', rows.map(([e, a], i) => [e, i ? a : a.replace('25,000', '52,000')])], ['a missing clause', [...rows.slice(0, 2), ['3. The warranty is 24 months.', ''], rows[3]]]]) {
    const x = await go([paper(...r)], 'sign');
    assert.doesNotMatch(JSON.stringify([x.s.log, x.s.findings, x.s.plan, x.s.sheet, x.s.questions, x.s.fixes]), /language model|AI model/i, name);
    const line = x.s.sheet.notChecked.find((f) => /^The meaning of the clauses in "Contract\.docx" was not compared$/.test(f.title));
    assert.match(`${line?.why}`, /The agent did not compare what the sentences say. Read both texts/, name);
  }
});

test('the desk of the page works with "no model" as well as with one', async () => {
  const files = [await paper(...rows)];
  for (const [model, want] of [[null, 'compare the meaning'], [encoder, 'pair the clauses with the language model']]) {
    const call = createHands({ encoder: model });
    let { value: state } = await call('start', { files, left: [], goal: 'sign' });
    for (let i = 0; i < 80 && !state.done; i++) ({ value: { state } } = await call('next', { state }));
    assert.equal(state.sheet.verdict, 'ready');
    assert.ok(state.log.some((e) => e.tool === want), want);
  }
});

test('the questions, options, approvals and verdicts of the four demo folders, with the model and without it', async () => {
  assert.deepEqual(await words(), JSON.parse(readFileSync(FILE, 'utf8')));
});
