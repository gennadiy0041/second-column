import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, passageOf } from '../src/core/read.js';
import { takeFacts, totalsOf } from '../src/core/facts.js';
import { FOLDERS } from './folders.js';
import { D, T } from './helpers.js';

const facts = async (name, ...blocks) => takeFacts(await readFile(await D(name, ...blocks)));
const text = (d, f) => passageOf(d, f.at).text.slice(f.s, f.e);
const roles = (d) => d.facts.filter((f) => f.role).map((f) => `${f.role}: ${text(d, f)}`);

test('the type of a document comes from its title and its table, with the reason', async () => {
  const want = {
    clean_service: ['contract', 'quote'], clean_euro: ['purchase_order', 'delivery_note', 'invoice'], names_clean: ['order', 'people_list', 'people_list'],
    discount_ship: ['purchase_order', 'invoice', 'delivery_note'], kzt: ['contract', 'price_schedule'], extend: ['contract', 'amendment'], ar_invoice_table: ['purchase_order', 'invoice', 'delivery_note'],
    supervisors: ['order', 'people_list', 'letter'], arabic_amend: ['contract', 'amendment', 'purchase_order'], phones: ['contract', 'annex'], quote_other_currency: ['contract', 'quote', 'policy'], empty_folder_kinds: ['unknown', 'unknown'],
  };
  for (const [name, types] of Object.entries(want)) {
    const docs = await Promise.all((await Promise.all(FOLDERS[name][1])).map(async (f) => takeFacts(await readFile(f))));
    assert.deepEqual(docs.map((d) => d.type).sort(), [...types].sort(), name);
    for (const d of docs) assert.ok(d.typeReason.length > 10, name);
  }
});

test('every fact points at its exact words', async () => {
  for (const [name, [, files]] of Object.entries(FOLDERS)) for (const f of await Promise.all(files)) {
    const d = takeFacts(await readFile(f));
    for (const x of d.facts) { const g = passageOf(d, x.at); assert.ok(g && x.s >= 0 && x.e <= g.text.length && text(d, x).trim(), `${name} ${f.name} ${x.at}`); }
  }
});

test('roles: stages, retention, limits and rates are not the price', async () => {
  const d = await facts('Contract.docx', { b: 'CONTRACT No. 5' }, '1. The total contract price is AED 100,000 excluding VAT.', '2. The Client pays 30% in advance (AED 30,000) and 70% (AED 70,000) after delivery.', '3. The retention is AED 10,000.', '4. The liability is limited to AED 500,000.', '5. A day of delay costs AED 700.', '6. An extra visit costs AED 900 per visit.');
  assert.deepEqual(totalsOf(d).map((t) => [t.value, t.vat]), [[100000, 'excl']]);
  const by = (v) => d.facts.find((f) => f.value === v && f.type === 'money').role;
  assert.deepEqual([by(30000), by(70000), by(10000), by(500000)], ['part', 'part', 'retention', 'limit']);
  assert.deepEqual(d.facts.filter((f) => f.type === 'percent').map((f) => [f.value, f.role]), [[30, 'prepayment'], [70, 'stage']]);
});

test('roles of dates: signature, start, end, delivery', async () => {
  const d = await facts('Contract.docx', { b: 'CONTRACT No. 5' }, 'Signed on 3 March 2027.', 'The contract is valid from 1 April 2027 to 31 March 2028.', 'Delivery date: 20 April 2027.', 'يبدأ العمل في ١ نيسان ٢٠٢٧.');
  const r = roles(d);
  for (const x of ['signed: 3 March 2027', 'start: 1 April 2027', 'end: 31 March 2028', 'delivery: 20 April 2027', 'start: ١ نيسان ٢٠٢٧']) assert.ok(r.includes(x), `${x} in ${r.join(' | ')}`);
});

test('a phone, a registration number and a document number are not amounts', async () => {
  const d = await facts('Letter.docx', 'Tel. +971 4 555 0148, TRN 100000000000048, P.O. Box 48000', 'Our reference: 2027/48000', 'IBAN AE00 0000 0000 0000 0000 000');
  assert.deepEqual(d.facts.filter((f) => f.type === 'money'), []);
});

test('a line for a signature is not a blank, a missing price is a blank', async () => {
  const d = await facts('Contract.docx', { b: 'CONTRACT No. 5' }, '1. The price is AED ________.', '2. Delivery date: ____________', '3. The Supplier delivers [number] chairs.', 'For the Client: ____________   Date: __________', 'Signature: ____________');
  assert.deepEqual(d.blanks.filter((b) => !b.sign).map((b) => passageOf(d, b.at).text.slice(0, 2)), ['1.', '2.', '3.']);
  assert.equal(d.blanks.filter((b) => b.sign).length, 3);
});

test('a list of people: header, total row and cancelled row are not names', async () => {
  const d = takeFacts(await readFile(T('list.csv', 'No,Full name,Status\n1,Aida Bekova,ok\n2,Marat Sultanov,cancelled\n3,Dina Orazova,ok\n,Total,2\n')));
  assert.equal(d.type, 'people_list');
  assert.deepEqual(d.list[0].rows.map((r) => [r.name, !!r.cancelled]), [['Aida Bekova', false], ['Marat Sultanov', true], ['Dina Orazova', false]]);
});

test('amounts in thousands are read with the unit of the table', async () => {
  const d = await facts('Prices.docx', { b: 'PRICE SCHEDULE' }, 'Amounts in AED thousand', [['Description', 'Amount'], ['Design', '300'], ['Build', '900'], ['Total', '1,200']]);
  assert.deepEqual(totalsOf(d).map((t) => t.value), [1200000]);
});
