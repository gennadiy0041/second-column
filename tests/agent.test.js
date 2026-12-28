import test from 'node:test';
import assert from 'node:assert/strict';
import { openDesk, createMemory, readFile } from '../src/core/index.js';
import { FOLDERS } from './folders.js';
import { D, T } from './helpers.js';

const NOW = '2027-01-03T10:00:00Z';
const leave = (s, d) => (s.waiting.type === 'fix' ? d.approve(s, s.waiting.id, false) : d.answer(s, s.waiting.id, 'self'));

test('a broken file is named with a reason, and the sheet is not silent about it', async () => {
  const good = await D('Contract.docx', { b: 'CONTRACT No. 5' }, '1. The price is AED 5,000 (five thousand dirhams).');
  const files = [good, { name: 'scan.pdf', bytes: new TextEncoder().encode('%PDF-1.7 abc') }, { name: 'cut.docx', bytes: good.bytes.slice(0, 400) }, { name: 'empty.xlsx', bytes: new Uint8Array(0) }];
  const d = openDesk({ files, now: NOW });
  const s = await d.run(d.start('Is this folder ready to sign?'), { decide: leave });
  assert.deepEqual(s.files.map((f) => f.status), ['read', 'unreadable', 'unreadable', 'unreadable']);
  for (const f of s.files.slice(1)) {
    assert.ok(f.reason.length > 15, f.name);
    assert.ok([...s.sheet.open, ...s.sheet.notChecked].some((x) => `${x.title} ${x.why ?? ''}`.includes(f.name)), `${f.name} stands in the sheet`);
  }
  assert.ok(s.sheet.checked.some((x) => x.kind === 'words'));
});

test('an empty folder stops with a reason', async () => {
  const d = openDesk({ files: [], now: NOW });
  const s = await d.run(d.start('sign'), { decide: leave });
  assert.equal(s.done, true);
  assert.equal(s.sheet.verdict, 'not ready');
});

test('damaged bytes never throw', async () => {
  const [, files] = FOLDERS.discount_ship;
  const f = await files[0];
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let i = 0; i < 60; i++) {
    const b = f.bytes.slice(0, rnd(3) ? undefined : rnd(f.bytes.length));
    for (let k = 0; k < 1 + rnd(12); k++) if (b.length) b[rnd(b.length)] = rnd(256);
    const r = await readFile({ name: f.name, bytes: b });
    assert.equal(typeof r.ok, 'boolean');
    if (!r.ok) assert.ok(r.reason);
  }
});

const TWO = async () => [
  await D('Contract.docx', { b: 'CONTRACT No. 21' }, 'Date: 1 February 2027', 'Supplier: Copper Lane LLC', 'Buyer: North Pier LLC', '1. The total price is AED 9,000 excluding VAT.', '2. Delivery date: 04/03/2027.'),
  await D('PO.docx', { b: 'PURCHASE ORDER No. 8' }, 'Date: 2 February 2027', 'Contract No. 21', 'Supplier: Copper Lane LLC', [['Item', 'Qty', 'Unit price', 'Amount'], ['Lamp', '30', '300', '9,000'], ['Total excluding VAT', '', '', '9,000']], 'Delivery date: 3 April 2027'),
];

test('an ambiguous date is asked, and the answer changes the result', async () => {
  const files = await TWO();
  const seen = {};
  for (const choice of ['dmy', 'mdy']) {
    const d = openDesk({ files, now: NOW });
    let asked = 0;
    const s = await d.run(d.start('sign'), { decide: (st, desk) => {
      if (st.waiting.type === 'fix') return desk.approve(st, st.waiting.id, false);
      const q = st.questions.find((x) => x.id === st.waiting.id);
      const o = q.options.find((x) => x.effect?.type === 'date-order' && x.effect.order === choice);
      if (o) { asked++; assert.equal(q.evidence.length, 2, 'two passages stand side by side'); }
      return desk.answer(st, q.id, o ? o.id : 'self');
    } });
    assert.equal(asked, 1, 'one question about the dates');
    seen[choice] = s.sheet.open.map((x) => x.kind);
  }
  assert.deepEqual(seen.mdy, []); // 04/03/2027 is 3 April
  assert.deepEqual(seen.dmy, ['date']);
});

test('one question at a time, and every question has a quote', async () => {
  for (const name of ['faulty_mix']) {
    const [goal, files] = FOLDERS[name];
    const d = openDesk({ files: await Promise.all(files), now: NOW });
    let s = d.start(goal);
    for (let i = 0; i < 400 && !s.done; i++) {
      if (s.waiting) {
        assert.equal(s.questions.filter((q) => q.status === 'open').length + s.fixes.filter((f) => f.status === 'proposed').length <= 1, true);
        s = leave(s, d);
        continue;
      }
      const r = await d.next(s);
      s = r.state;
      const e = r.event;
      if (!e) continue;
      for (const k of ['type', 'tool', 'why', 'result']) assert.equal(typeof e[k], 'string', `${e.type}.${k}`);
      assert.ok(['goal', 'look', 'plan', 'act', 'replan', 'ask', 'fix', 'check', 'remember', 'stop'].includes(e.type));
      assert.ok(Array.isArray(e.evidence));
      if (e.type === 'ask') assert.ok(e.evidence.length >= 1 && e.evidence.every((x) => x.quote));
    }
    assert.equal(s.done, true);
  }
});

test('a rule can be read and deleted, and the next plan forgets it', async () => {
  const data = new Map();
  const store = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  const files = [
    T('list.csv', 'No,Full name\n1,Mohammed Saleh\n2,Aida Bekova\n3,Dina Orazova\n'),
    T('visa.csv', 'No,Full name\n1,Muhammad Saleh\n2,Aida Bekova\n3,Dina Orazova\n'),
    await D('Order.docx', { b: 'ORDER No. 3' }, 'Send 3 students to the school.'),
  ];
  const run = (memory) => { const d = openDesk({ files, memory, now: NOW }); return d.run(d.start('sign'), { decide: (s, desk) => { if (s.waiting.type === 'fix') return desk.approve(s, s.waiting.id, false); const q = s.questions.find((x) => x.id === s.waiting.id); return desk.answer(s, q.id, (q.options.find((o) => o.rule) ?? q.options.find((o) => o.id === 'self')).id); } }); };
  const one = await run(createMemory(store));
  assert.equal(one.questions.length, 1);
  assert.equal(createMemory(store).list().length, 1, 'the rule is in the store');
  assert.ok(createMemory(store).list()[0].text.length > 10);
  const two = await run(createMemory(store));
  assert.equal(two.questions.length, 0, 'the known spelling is not asked again');
  const m = createMemory(store);
  m.remove(m.list()[0].id);
  assert.equal((await run(createMemory(store))).questions.length, 1, 'after the rule is deleted the agent asks again');
});
