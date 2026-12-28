// End to end on the four demo folders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDesk, createMemory, docOf, readFile, STATUS } from '../src/core/index.js';
import { openZip } from '../src/core/zip.js';
import { parseXml } from '../src/core/xml.js';

const root = fileURLToPath(new URL('../demo/', import.meta.url));
const folder = (k) => { const dir = root + readdirSync(root).find((n) => n.startsWith(k + '-')); return readdirSync(dir).map((name) => ({ name, bytes: new Uint8Array(readFileSync(`${dir}/${name}`)) })); };
const now = '2027-01-03T10:00:00Z';
const desk = (k, more = {}) => openDesk({ files: folder(k), now, ...more });
const live = (s) => s.findings.filter((f) => !f.gone);
const problems = (s) => live(s).filter((f) => ![STATUS.agrees, STATUS.unchecked].includes(f.status));
const by = (s, kind) => live(s).filter((f) => f.kind === kind && f.status !== STATUS.agrees);
// Answers every question with pick(question) and approves every proposal.
const person = (pick, yes = true) => (s, d) => { if (s.waiting.type === 'fix') return d.approve(s, s.waiting.id, yes); const q = s.questions.find((x) => x.id === s.waiting.id); return d.answer(s, q.id, pick(q, s)); };

function checkEvidence(s) {
  for (const f of s.findings) {
    if (['file', 'document', 'meaning'].includes(f.kind) || f.status === STATUS.unchecked) continue;
    // The absence of blanks has no place to quote: the text says what was read.
    if (f.key === 'blank-ok') { assert.match(f.detail, /Every passage was read/); continue; }
    assert.ok(f.evidence.length, `${f.key} has no evidence`);
    for (const e of f.evidence) {
      const d = docOf(s, e);
      const g = d.passages.find((x) => x.id === e.at);
      assert.equal(g.text.slice(e.qs, e.qe), e.quote, f.key);
      assert.equal(g.text.slice(e.s, e.e), e.mark, f.key);
      assert.ok(e.quote.trim(), `${f.key}: empty quote`);
    }
  }
}

test('A: exactly the three planted faults', async () => {
  const d = desk('A');
  const s = await d.run(d.start('sign'));
  assert.deepEqual(problems(s).map((f) => f.kind).sort(), ['clause-alone', 'language-amount', 'policy']);
  assert.ok(problems(s).every((f) => f.status === STATUS.disagrees));
  const amount = by(s, 'language-amount')[0];
  assert.deepEqual([amount.data.a, amount.data.b], [386000, 368000]);
  assert.equal(amount.support.lead, 'a');
  assert.equal(by(s, 'policy')[0].data.a, 40);
  assert.equal(by(s, 'policy')[0].data.limit, 30);
  assert.equal(by(s, 'clause-alone')[0].data.clause, '4.3');
  assert.ok(s.log.some((e) => e.type === 'replan'));
  checkEvidence(s);
});

test('A: the corrected copy is read again and the points are settled', async () => {
  const d = desk('A');
  const s = await d.run(d.start('sign'), { decide: person((q) => (q.options.some((o) => o.id === 'edit') ? 'edit' : q.suggest ?? 'self')) });
  assert.equal(s.done, true);
  assert.equal(s.sheet.verdict, 'not ready'); // the missing Arabic clause waits for the author
  assert.deepEqual(s.sheet.open.map((x) => x.kind), ['clause-alone']);
  const copy = s.outputs.find((o) => o.kind === 'copy');
  const file = d.output(copy.id);
  assert.equal(file.name, 'Supply contract SC-2027-014 (corrected).docx');
  const doc = await readFile(file);
  const text = doc.passages.map((g) => g.text).join('\n');
  assert.match(text, /ثلاثمئة وستة وثمانون ألف درهم/);
  assert.match(text, /30%/);
  assert.match(text, /115,800\.00/);
  assert.match(text, /270,200\.00/);
  assert.doesNotMatch(text, /ثمانية وستون/);
  assert.doesNotMatch(text, /154,400/);
  const src = await (await openZip(file.bytes)).text('word/document.xml');
  parseXml(src);
  assert.equal(src.match(/<w:ins /g).length, src.match(/<w:del /g).length);
  // The original stays as it was.
  assert.deepEqual(d.original('Supply contract SC-2027-014.docx'), folder('A').find((f) => f.name.startsWith('Supply')).bytes);
  assert.ok(s.log.some((e) => e.type === 'check' && e.tool === 're-read files'));
  checkEvidence(s);
});

test('B: the amendment explains the total, two units are missing', async () => {
  const d = desk('B');
  const s = await d.run(d.start('pay'));
  const total = live(s).find((f) => f.kind === 'total' && f.status === STATUS.explained);
  assert.deepEqual(total.explainedBy, ['Amendment No. 1 to EQ-2026-207.docx']);
  assert.match(total.calc, /127,000\.00 \+ 19,050\.00 = 146,050\.00/);
  assert.deepEqual(problems(s).filter((f) => f.status !== STATUS.explained).map((f) => f.kind), ['delivery']);
  const x = by(s, 'delivery')[0];
  assert.deepEqual([x.data.billed, x.data.got, x.data.short, x.data.money], [23, 21, 2, 12000]);
  checkEvidence(s);
  const types = s.log.map((e) => e.type);
  assert.ok(types.indexOf('replan') > types.indexOf('plan'));
  const end = await d.run(s, { decide: person(() => 'a') });
  assert.equal(end.sheet.verdict, 'not ready');
  assert.equal(end.outputs.filter((o) => o.kind === 'letter').length, 1);
  const letter = await readFile(d.output(end.outputs.find((o) => o.kind === 'letter').id));
  assert.match(letter.passages.map((g) => g.text).join('\n'), /23 units.*21.*12,000\.00/s);
});

test('C: the headcount and the spelling', async () => {
  const d = desk('C');
  const s = await d.run(d.start('sign'));
  assert.deepEqual(problems(s).map((f) => [f.kind, f.status]).sort(), [['headcount', STATUS.disagrees], ['name-spelling', STATUS.look]]);
  assert.deepEqual([by(s, 'headcount')[0].data.count, by(s, 'headcount')[0].data.names], [9, 10]);
  assert.deepEqual([by(s, 'name-spelling')[0].data.a, by(s, 'name-spelling')[0].data.b].sort(), ['Mohammed Yousef Saleh', 'Muhammad Yousef Saleh']);
  checkEvidence(s);
  // The list is right, and the two spellings are one name: the folder is ready.
  const end = await d.run(s, { decide: person((q) => (/spelling/.test(q.text) ? 'accept' : 'a')) });
  assert.equal(end.sheet.verdict, 'ready');
  assert.match((await readFile(d.output(end.outputs.find((o) => o.kind === 'copy').id))).passages.map((g) => g.text).join('\n'), /ten \(10\) students/);
});

test('D: ready, no findings, no questions', async () => {
  for (const goal of ['sign', 'pay', 'languages']) {
    const d = desk('D');
    const s = await d.run(d.start(goal));
    assert.deepEqual(problems(s).map((f) => f.title), [], goal);
    assert.equal(s.done, true, goal);
    assert.equal(s.sheet.verdict, 'ready', goal);
    assert.equal(s.questions.length, 0);
    if (goal === 'sign') assert.ok(s.sheet.checked.length > 12);
    assert.ok(s.sheet.notChecked.some((x) => /meaning/.test(x.title)));
    checkEvidence(s);
  }
});

test('the state is a plain object: saved and loaded after every step it gives the same log', async () => {
  const d = desk('A');
  let s = d.start('sign');
  const pick = person((q) => q.suggest ?? q.options[0].id);
  let guard = 0;
  while (!s.done && guard++ < 300) {
    s = JSON.parse(JSON.stringify(s));
    s = s.waiting ? pick(s, d) : (await d.next(s)).state;
  }
  const d2 = desk('A');
  const t = await d2.run(d2.start('sign'), { decide: pick });
  assert.deepEqual(s.log, JSON.parse(JSON.stringify(t.log)));
  assert.deepEqual(s.sheet, JSON.parse(JSON.stringify(t.sheet)));
});

test('next() makes one step and does not change the state it was given', async () => {
  const d = desk('C');
  let s = d.start('sign');
  for (let i = 0; i < 60 && !s.done; i++) {
    const before = JSON.stringify(s);
    if (s.waiting) { assert.equal((await d.next(s)).event, null); const q = s.waiting; const n = q.type === 'fix' ? d.approve(s, q.id, true) : d.answer(s, q.id, 'a'); assert.equal(JSON.stringify(s), before); s = n; continue; }
    const r = await d.next(s);
    assert.equal(JSON.stringify(s), before);
    assert.equal(r.state.log.length, s.log.length + 1);
    assert.equal(r.event.n, s.log.length + 1);
    for (const k of ['type', 'tool', 'title', 'why', 'input', 'result']) assert.ok(r.event[k], `${r.event.type} has no ${k}`);
    assert.ok(['goal', 'look', 'plan', 'act', 'replan', 'ask', 'fix', 'check', 'remember', 'stop'].includes(r.event.type));
    assert.ok(Array.isArray(r.event.evidence));
    s = r.state;
  }
  assert.equal(s.done, true);
});

test('memory: an exception and a spelling are remembered and change the next run', async () => {
  const box = new Map();
  const store = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  const d = desk('A', { memory: createMemory(store) });
  const one = await d.run(d.start('sign'), { decide: person((q) => (/advance/i.test(q.text) ? 'accept' : q.suggest ?? 'self')) });
  assert.ok(one.log.some((e) => e.type === 'remember'));
  const rule = d.memory.list().find((r) => r.kind === 'policy-exception');
  assert.match(rule.text, /40%/);
  // Another desk with the same store
  const d2 = desk('A', { memory: createMemory(store) });
  const two = await d2.run(d2.start('sign'));
  assert.equal(live(two).find((f) => f.key === 'policy:prepayment').status, STATUS.explained);
  assert.match(two.log.find((e) => e.type === 'plan').why, /saved rule/);
  // The amount is decided by a rule, without a question
  assert.ok(two.log.some((e) => e.tool === 'use a saved rule'));
  assert.ok(!two.questions.some((q) => q.status === 'asked' && /English text says/.test(q.text)));
  // The rule is deleted: the finding is back
  for (const r of d2.memory.list()) d2.memory.remove(r.id);
  const d3 = desk('A', { memory: createMemory(store) });
  const three = await d3.run(d3.start('sign'));
  assert.equal(live(three).find((f) => f.key === 'policy:prepayment').status, STATUS.disagrees);
});

test('dismiss closes a finding, and the next run knows it', async () => {
  const d = desk('C');
  let s = await d.run(d.start('sign'));
  s = d.dismiss(s, by(s, 'name-spelling')[0].id, 'checked in the passport');
  s = await d.run(s, { decide: person((q) => 'a') });
  assert.equal(s.sheet.verdict, 'ready');
  assert.equal(s.questions.filter((q) => /spelling/.test(q.text)).length, 0);
  const t = await d.run(d.start('sign'));
  const f = by(t, 'name-spelling')[0];
  assert.equal(f.open, false);
  assert.match(f.settled.text, /by your rule/);
});

test('a refused proposal leaves the point open and is not asked again', async () => {
  const d = desk('C');
  const s = await d.run(d.start('sign'), { decide: person(() => 'a', false) });
  assert.equal(s.done, true);
  assert.equal(s.sheet.verdict, 'not ready');
  assert.equal(s.sheet.open.length, 2);
  assert.equal(s.outputs.filter((o) => o.kind !== 'sheet').length, 0);
  assert.equal(new Set(s.questions.map((q) => q.text)).size, s.questions.length);
});

test('the step limit stops the loop and the sheet says it', async () => {
  const d = desk('B', { limit: 20 });
  const s = await d.run(d.start('pay'));
  assert.equal(s.done, true);
  assert.equal(s.stopped, 'limit');
  assert.equal(s.sheet.verdict, 'not ready');
  assert.ok(s.sheet.notChecked.some((x) => /stopped before/.test(x.why)));
});

test('free text shows the goal', async () => {
  const d = desk('B');
  assert.equal(d.start('Can I pay this invoice today?').goal.preset, 'pay');
  assert.equal(d.start('Do both languages say the same?').goal.preset, 'languages');
  assert.equal(d.start('Get this folder ready to sign').goal.preset, 'sign');
  assert.equal(d.start('hello').goal.how, 'default');
});
