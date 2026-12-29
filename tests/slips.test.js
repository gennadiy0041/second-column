// Small slips between two papers of one deal: two digits that changed places in the number of a thing, the hours of a job sheet
// against the bill, and the day from which a flat is free.
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D, T } from './desk.js';

const lease = (o = {}) => D('Lease contract.docx', { b: 'LEASE CONTRACT No. LC-88' }, 'Date: 20 July 2027', 'Landlord: Noor Homes LLC', 'Tenant: Palm Trading LLC',
  '1. The Landlord lets flat 1204 in Marina Heights tower to the Tenant.', '2. The lease starts on 1 August 2027 and ends on 31 July 2028.', '3. The rent for the whole year is AED 96,000.', '4. The Tenant uses parking place B2-117.', ...(o.more ?? []));
const letter = (...lines) => T('Letter from the landlord.txt', ['Date: 10 July 2027', 'Dear tenant,', 'The rent of the flat is AED 96,000 for the whole year.', ...lines, 'Noor Homes LLC'].join('\n\n'));

test('two digits changed places in the number of a thing: a question, not a red mistake', async () => {
  const park = await go([lease(), letter('Your parking place is B2-171.')]);
  assert.deepEqual(park.open, ['B2-117 in the contract LC-88 is B2-171 in "Letter from the landlord.txt"']);
  assert.equal(park.s.sheet.open[0].status, 'to look at');
  const unit = await go([lease(), D('Handover form.docx', { b: 'HANDOVER FORM' }, [['Tenant', 'Palm Trading LLC'], ['Unit', '1240'], ['Parking', 'B2-117'], ['Keys', '3']])]);
  assert.deepEqual(unit.open, ['1204 in the contract LC-88 is 1240 in "Handover form.docx"']);
});

test('numbers that are not one thing with a slip raise nothing', async () => {
  for (const line of [
    'Your parking place is B2-117.', // the same number
    'Parking place B2-171 belongs to your neighbour, and B2-117 is yours.', // both numbers are there
    'Your parking card has the number B2-934.', // another number, no slip
    'For questions about invoice INV-1172 call the office.', // the number of a paper
  ]) assert.deepEqual((await go([lease(), letter(line)])).open, [], line);
  const list = await go([lease({ more: ['5. The Tenant gets the keys K-117, K-118 and K-119.'] }), letter('Please bring the key K-171.')]);
  assert.deepEqual(list.open, [], 'one number against a list says nothing');
});

test('the day from which a flat is free is the start of the lease', async () => {
  for (const line of ['The flat is free from 15 August.', 'It is available from 15 August 2027.', 'الشقة خالية من 15 أغسطس 2027.']) {
    assert.deepEqual((await go([lease(), letter(line)])).open, ['The start date is 1 August 2027 in the contract LC-88 and 15 August 2027 in "Letter from the landlord.txt"'], line);
  }
  assert.deepEqual((await go([lease(), letter('The flat is free from 1 August.')])).open, []);
});

const order = () => D('Service order.docx', { b: 'SERVICE ORDER No. SO-12' }, 'Date: 1 March 2027', 'Contractor: Blue Pipe LLC', 'Client: Palm Trading LLC', 'Repair of the water pipes. The rate is AED 150 for each hour of work.');
const bill = (n, a) => D('Invoice INV-77.docx', { b: 'INVOICE No. INV-77' }, 'Date: 14 March 2027', 'Order No. SO-12', 'Supplier: Blue Pipe LLC', 'Buyer: Palm Trading LLC', [['Description', 'Hours', 'Rate', 'Amount'], ['Repair of pipes', n, '150.00', a], ['Total', '', '', `AED ${a}`]]);
const job = (line, name = 'Job sheet.txt') => T(name, `JOB SHEET\n\nDate: 12 March 2027\nContractor: Blue Pipe LLC\nWork: repair of pipes\n${line}`);

test('the hours of a job sheet against the hours in the bill', async () => {
  const says = ['Hours worked: 6', 'They worked 6 hours.', 'Two men repaired the pipes, 6 hours in all.'];
  const sheets = [...says.map((x) => job(x)), D('Job sheet.docx', { b: 'JOB SHEET' }, [['Date', '12 March 2027'], ['Work', 'Repair of pipes'], ['Hours', '6'], ['Client', 'A. Karim']])];
  for (const s of sheets) {
    const { name } = await s;
    const bad = await go([order(), bill('8', '1,200.00'), s], 'pay');
    assert.deepEqual(bad.open, [`The invoice INV-77 is for 8 hours, "${name}" has 6`]);
    assert.equal(bad.s.sheet.open[0].status, 'disagrees');
    assert.equal((await go([order(), bill('6', '900.00'), s], 'pay')).verdict, 'ready');
  }
});

test('hours that can be right are no red mistake', async () => {
  const twice = await go([order(), bill('12', '1,800.00'), job('Hours worked: 6')], 'pay');
  assert.deepEqual(twice.open, [], 'two persons may have worked 6 hours each');
  assert.equal(twice.s.sheet.notes.length, 1);
  assert.match(twice.s.sheet.notes[0].detail, /^6 x 2 = 12\. Did more than one person work these hours\?$/);
  const parts = await go([order(), bill('10', '1,500.00'), job('Hours worked: 6'), job('Hours worked: 4', 'Job sheet 2.txt')], 'pay');
  assert.deepEqual(parts.open, [], 'two job sheets make one bill');
  const other = await go([order(), bill('8', '1,200.00'), job('The shop is open 10 hours a day.')], 'pay');
  assert.deepEqual(other.open, [], 'hours that nobody worked');
});
