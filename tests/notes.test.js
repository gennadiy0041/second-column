// A note is a doubt: it stands on the sheet with its quotes, it asks nothing and it does not stop the verdict.
// A real contradiction beside it stays an open point.

import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D, T } from './desk.js';
import { readFile } from '../src/core/read.js';
import { sheetDocx } from '../src/core/sheet.js';

const rules = T('Purchase rules.txt', 'PURCHASE RULES\n1. The Head of Purchasing signs purchases up to AED 20,000.\n2. The Finance Director signs purchases above AED 20,000.\n3. For a purchase above AED 10,000 the buyer needs 3 written quotations.\n');
const order = (o = {}) => T('Purchase order.txt', `PURCHASE ORDER No. 58\n4 March 2027\nBuyer: Willow School\nSupplier: Bright Desk LLC\n1. The Supplier delivers 12 desks and 24 chairs.\n2. The total price is AED ${o.total ?? '18,600'} without VAT.\n3. ${o.asked ?? 'We asked three suppliers for offers. The offer of Bright Desk LLC was the best.'}\n4. The Buyer pays 30 days after the invoice.\nApproved by: Sara Haddad, ${o.who ?? 'Head of Purchasing'}\n`);
const offer = T('Offer.txt', 'QUOTATION No. BD-204\n26 February 2027\nBright Desk LLC\nTo: Willow School\n12 desks and 24 chairs\nTotal price: AED 18,600 without VAT.\nPayment: 30 days after the invoice.\n');

test('a doubt is a note: the verdict stays and says it openly', async () => {
  const r = await go([rules, order(), offer], 'sign');
  assert.equal(r.verdict, 'ready');
  assert.equal(r.text, 'Ready to sign. 1 note to read');
  assert.deepEqual(r.open, []);
  assert.deepEqual(r.s.questions, []);
  const x = r.s.sheet;
  assert.equal(x.notes.length, 1);
  assert.match(x.notes[0].title, /asks for 3 quotations.*speaks of 3/);
  assert.ok(x.notes[0].evidence.length >= 2 && x.notes[0].evidence.every((e) => e.quote && e.file && e.label), 'the note has its quotes');
  assert.ok(!x.checked.some((l) => l.id === x.notes[0].id), 'a note is not counted as "agrees"');
});

test('the sign sheet in Word has the notes under their own heading', async () => {
  const r = await go([rules, order(), offer], 'sign');
  const d = await readFile({ name: 'Sheet.docx', bytes: await sheetDocx(r.s.sheet) });
  const text = d.passages.map((g) => g.text);
  const at = text.indexOf('Worth a look');
  assert.ok(at > text.indexOf('Open points') && at < text.indexOf('What was checked'));
  assert.ok(text.includes('Ready to sign. 1 note to read.'));
  assert.ok(text.some((x) => /We asked three suppliers for offers/.test(x)), 'with its quote');
  assert.ok(text.some((x) => /They do not stop the signature/.test(x)));
});

test('without a doubt there is no such heading and no such words', async () => {
  const r = await go([order(), offer], 'sign');
  assert.equal(r.text, 'Ready to sign');
  const d = await readFile({ name: 'Sheet.docx', bytes: await sheetDocx(r.s.sheet) });
  assert.ok(!d.passages.some((g) => g.text === 'Worth a look'));
});

test('a contradiction beside a note stays an open point', async (t) => {
  const FAULTS = [
    ['another total', { total: '16,800' }, /18,600|16,800/],
    ['a person below the limit', { total: '18,600', who: 'Office Assistant' }, /Head of Purchasing/],
  ];
  for (const [name, o, re] of FAULTS) await t.test(name, async () => {
    const r = await go([rules, order(o), offer], 'sign');
    assert.equal(r.verdict, 'not ready');
    assert.ok(r.open.some((x) => re.test(x)), r.open.join('; '));
    assert.equal(r.s.sheet.notes.length, 1);
    assert.doesNotMatch(r.text, /note/, 'the verdict speaks of the open points first');
  });
  await t.test('nobody speaks of other offers', async () => {
    const r = await go([rules, order({ asked: 'The Supplier brings the goods to the school.' }), offer], 'sign');
    assert.equal(r.verdict, 'not ready');
    assert.equal(r.s.sheet.notes.length, 0);
  });
});

test('more goods than ordered: the agent asks, it is not only a note', async (t) => {
  const po = D('Order.docx', { b: 'PURCHASE ORDER No. 71' }, '3 May 2027', 'Buyer: Willow School', 'Supplier: Bright Desk LLC', [['Item', 'Quantity', 'Unit price, AED', 'Amount, AED'], ['Desk', '12', '900.00', '10,800.00'], ['Chair', '24', '325.00', '7,800.00'], ['Total', '', '', '18,600.00']]);
  const note = (n, no, desks, chairs) => D(`Note ${n}.docx`, { b: `DELIVERY NOTE No. ${no}` }, '20 May 2027', 'Purchase order No. 71', [['Item', 'Quantity'], ['Desk', `${desks}`], ['Chair', `${chairs}`]]);
  await t.test('one delivery note', async () => {
    const r = await go([po, note(1, 301, 12, 42)], 'sign');
    assert.equal(r.verdict, 'not ready');
    assert.ok(r.open.some((x) => /Chair.*42/.test(x)), r.open.join('; '));
  });
  await t.test('two delivery notes together', async () => {
    const r = await go([po, note(1, 301, 6, 12), note(2, 302, 6, 21)], 'sign');
    assert.equal(r.verdict, 'not ready');
    assert.ok(r.open.some((x) => /Chair.*33/.test(x)), r.open.join('; '));
  });
  await t.test('the right number is ready', async () => {
    const r = await go([po, note(1, 301, 12, 24)], 'sign');
    assert.equal(r.verdict, 'ready', r.open.join('; '));
  });
});

test('a table in a text file is not read as a table, and the sheet says so', async (t) => {
  const contract = D('Contract.docx', { b: 'CONTRACT No. 88' }, '3 May 2027', 'Buyer: Willow School', 'Supplier: Bright Desk LLC', '1. The Supplier delivers the goods of the list.', '2. The total price is AED 18,600.');
  const SHAPES = [
    ['bars', 'List of goods to contract No. 88\n\nItem | Quantity | Amount\nDesk | 12 | 10,800.00\nChair | 24 | 7,800.00\n', /Lines 3 to 5/],
    ['tabs', 'List of goods to contract No. 88\nQuantity\tItem\n12\tDesk\n24\tChair\n6\tShelf\n', /Lines 2 to 5/],
    ['spaces, Arabic', 'قائمة المواد للعقد رقم 88\n\nالبند      الكمية      المبلغ\nمكتب      12      10,800\nكرسي      24      7,800\n', /Lines 3 to 5/],
  ];
  for (const [name, text, re] of SHAPES) await t.test(name, async () => {
    const r = await go([contract, T('List.txt', text)], 'sign');
    const said = r.s.sheet.notChecked.filter((x) => /List\.txt/.test(x.title) && /look like a table/.test(x.why));
    assert.equal(said.length, 1, JSON.stringify(r.s.sheet.notChecked));
    assert.match(said[0].why, re);
  });
  await t.test('plain text has no such line', async () => {
    const r = await go([contract, T('Mail.txt', 'From: Rita\nTo: Sam\nDate: 4 May 2027\nSubject: Contract 88\n\nDear Sam,\nplease bring 12 desks and 24 chairs.\n1. The gate is open from 08:00.\n2. The lift is for 10 people.\n3. Please call 20 minutes before.\n')], 'sign');
    assert.ok(!r.s.sheet.notChecked.some((x) => /look like a table/.test(x.why)));
  });
});
