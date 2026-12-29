// The language model: its files, the same pieces and vectors as the original, the pairs of clauses, and the agent with it and without it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pairScores, together } from '../src/core/match.js';
import { bare, pairWithModel } from '../src/core/pairing.js';
import { pairClauses } from '../src/core/clauses.js';
import { compareLanguages, STATUS } from '../src/core/checks.js';
import { readFile, openDesk } from '../src/core/index.js';
import { takeFacts } from '../src/core/facts.js';
import { createTokenizer } from '../src/model/tokenizer.js';
import { createEncoder } from '../src/model/encoder.js';
import { sameSite, stayHome } from '../src/model/stay.js';
import { createHands } from '../src/ui/hands.js';
import { loadsEarly, LINES } from '../src/ui/model.js';
import { encoder } from './model.js';
import { go, T } from './desk.js';

const at = (n) => new URL(`../${n}`, import.meta.url);
const fixture = JSON.parse(readFileSync(new URL('model-fixture.json', import.meta.url)));

test('the files of the model are the ones that its README names, and none is above 50 MB', () => {
  const readme = readFileSync(at('model/README.md'), 'utf8');
  const files = readdirSync(at('model/')).filter((n) => /\.(?:gz|js)$/.test(n));
  assert.equal(files.length, 4);
  for (const n of files) {
    const data = readFileSync(at(`model/${n}`));
    assert.ok(data.length < 50e6, n);
    const row = readme.split('\n').find((l) => l.startsWith(`| \`${n}\``));
    assert.ok(row.includes(createHash('sha256').update(data).digest('hex')), n);
    assert.ok(row.includes(data.length.toLocaleString('en-US')), n);
  }
  // The page counts the bytes of the download with the same sizes.
  const worker = readFileSync(at('src/model/worker.js'), 'utf8');
  for (const n of files.filter((x) => x.endsWith('.gz'))) assert.ok(worker.includes(`['${n}', ${statSync(at(`model/${n}`)).size}]`), n);
  assert.match(readFileSync(at('model/LICENSES.txt'), 'utf8'), /MIT License[\s\S]*Permission is hereby granted/);
});

test('the pieces of a text have the same numbers as in the original tokenizer', () => {
  const tok = createTokenizer(JSON.parse(gunzipSync(readFileSync(at('model/tokenizer-en-ar.json.gz')))));
  for (const x of fixture.items) {
    const ids = [...tok(`query: ${x.text}`)];
    if (x.ids) assert.deepEqual(ids, x.ids, x.text); else assert.ok(ids.length > 2, x.text);
  }
});

test('the vectors are the ones that were measured, and the right pair is nearer than the wrong ones', async () => {
  const v = await encoder.embed(fixture.items.slice(0, fixture.vectors.length).map((x) => x.text));
  fixture.vectors.forEach((w, i) => w.forEach((x, k) => assert.ok(Math.abs(v[i][k] - x) < 0.002, `${i} ${k}: ${v[i][k]} and ${x}`)));
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  fixture.pairs.forEach((p, i) => { assert.ok(Math.abs(dot(v[2 * i], v[2 * i + 1]) - p) < 0.002); for (let j = 0; j < fixture.pairs.length; j++) if (j !== i) assert.ok(dot(v[2 * i], v[2 * j + 1]) < p); });
});

test('pairs from scores: a pair needs a high score and a distance to the second best', () => {
  const S = [[0.92, 0.84, 0.83], [0.84, 0.9, 0.895], [0.83, 0.84, 0.8]];
  const r = pairScores(S);
  assert.deepEqual(r.pairs.map((p) => [p.i, p.j]), [[0, 0], [1, 1]]);
  assert.equal(r.pairs[1].how, 'neighbours', 'the second best is too near, and the place decides');
  assert.deepEqual([r.left, r.right], [[2], [2]]);
  // The rules stay when nothing speaks against them.
  assert.equal(together([[0.9, 0.8], [0.8, 0.9]], [[0, 0], [1, 1]]).used, 'rules');
  const other = together([[0.8, 0.93], [0.92, 0.8]], [[0, 0], [1, 1]]);
  assert.deepEqual([other.used, other.against, other.pairs.map((p) => p.j)], ['model', 2, [1, 0]]);
  assert.equal(together([[0.9, 0.7], [0.7, 0.8]], [[0, 0], [1, 1]]).pairs[1].odd, true);
});

test('the number of a clause is not a part of its subject', () => {
  for (const [a, b] of [['4.2 The Buyer pays.', 'The Buyer pays.'], ['Clause 7: The Buyer pays.', 'The Buyer pays.'], ['٣-١ يدفع المشتري', 'يدفع المشتري'], ['البند ٤: يدفع المشتري', 'يدفع المشتري'], ['The Buyer pays 40%.', 'The Buyer pays 40%.']]) assert.equal(bare(a), b);
});

// ---------- The agent with the model ----------

const EN = [
  'The Supplier delivers 40 office chairs to the main building of the Buyer.',
  'The total contract price is AED 52,000 without value added tax.',
  'The Buyer pays 30% of the contract price in advance after the signature.',
  'The Supplier repairs or replaces defective goods free of charge for 24 months.',
  'If the delivery is late, the Supplier pays a penalty of 1% of the price for each week.',
  'Either party may end this contract with 60 days written notice to the other party.',
  'Disputes under this contract go to the courts of Dubai.',
];
const AR = [
  'يسلّم المورّد 40 كرسياً مكتبياً إلى المبنى الرئيسي للمشتري.',
  'القيمة الإجمالية للعقد هي 52,000 درهم دون ضريبة القيمة المضافة.',
  'يدفع المشتري 30٪ من قيمة العقد دفعة مقدمة بعد التوقيع.',
  'يصلح المورّد البضاعة المعيبة أو يستبدلها مجاناً لمدة 24 شهراً.',
  'إذا تأخر التسليم يدفع المورّد غرامة قدرها 1٪ من القيمة عن كل أسبوع.',
  'يجوز لأي من الطرفين إنهاء هذا العقد بإشعار كتابي للطرف الآخر مدته 60 يوماً.',
  'تختص محاكم دبي بالنظر في المنازعات الناشئة عن هذا العقد.',
];
const number = (l) => l.map((x, i) => `${i + 1}. ${x}`);
const paper = (en, ar) => T('Contract.txt', ['CONTRACT No. QR-31 / عقد رقم QR-31', ...en, ...ar].join('\n\n'));
const move = (l, from, to) => { const a = l.slice(); a.splice(to, 0, ...a.splice(from, 1)); return a; };
const meaning = (r) => r.s.findings.filter((f) => f.kind === 'meaning' && !f.gone);

test('the model reads the clauses before code compares them, and says which texts belong together', async () => {
  const r = await go([paper(number(EN), number(AR))], 'sign', { encoder });
  assert.equal(r.verdict, 'ready', r.open.join());
  const steps = r.s.log.filter((e) => e.type === 'act').map((e) => e.tool);
  assert.ok(steps.indexOf('pair the clauses with the language model') >= 0 && steps.indexOf('pair the clauses with the language model') < steps.indexOf('compare both languages'), steps.join());
  const e = r.s.log.find((x) => x.tool === 'pair the clauses with the language model');
  assert.match(e.why, /AI model on this computer/);
  assert.match(e.result, /7 of 7 English clauses have an Arabic partner, the same one as by place and number/);
  assert.deepEqual(e.evidence.slice(0, 2).map((x) => x.lang), ['en', 'ar']);
  assert.match(meaning(r).find((f) => f.status === STATUS.agrees).title, /7 pairs of clauses speak of the same subject/);
  assert.ok(r.not.some((x) => /full wording.*missing "not"/.test(x)), 'the sheet says what the model does not see');
  assert.equal(r.s.sheet.checked.find((x) => x.kind === 'meaning').word, 'paired');
});

test('a clause that moved: the values are compared with the right partner', async () => {
  // The Arabic text has the advance at the end, and each language counts its own clauses.
  const moved = move(AR, 2, 6);
  const clean = await go([paper(number(EN), number(moved))], 'sign', { encoder });
  assert.deepEqual(clean.open, []);
  assert.equal(clean.verdict, 'ready');
  assert.match(clean.text, /1 note to read/);
  const note = clean.s.sheet.notes[0];
  assert.match(note.title, /clause numbers in "Contract.txt" do not match/);
  assert.equal(note.evidence.length, 4);
  // Without the model the same paper gives differences that are not there.
  assert.ok((await go([paper(number(EN), number(moved))])).open.length > 0);
  // A real difference in the clause that moved
  const wrong = moved.map((x) => x.replace('30٪', '20٪'));
  const bad = await go([paper(number(EN), number(wrong))], 'sign', { encoder });
  assert.equal(bad.open.length, 1);
  assert.match(bad.open[0], /30%.*20/);
  const f = bad.s.findings.find((x) => x.open);
  assert.equal(f.status, STATUS.disagrees, 'code found it');
  assert.ok(!f.data.model);
});

test('no numbers and another order: today nothing can be compared, with the model it can', async () => {
  const mixed = [3, 0, 5, 2, 6, 1, 4].map((i) => AR[i]);
  const without = await go([paper(EN, mixed)], 'languages');
  assert.equal(without.verdict, 'not ready');
  const r = await go([paper(EN, mixed)], 'languages', { encoder });
  assert.deepEqual(r.open, []);
  assert.equal(r.verdict, 'ready');
  assert.match(r.text, /1 note to read/);
  assert.match(r.s.sheet.notes[0].title, /do not stand in the same order/);
  const bad = await go([paper(EN, mixed.map((x) => x.replace('52,000', '25,000')))], 'languages', { encoder });
  assert.deepEqual(bad.kinds, ['language-amount']);
});

test('a clause without a partner, and one language has more clauses: two signs together are a mistake', async () => {
  // The Arabic text has no penalty, the clause about the notice stands earlier, and its numbers go on without a gap.
  const r = await go([paper(number(EN), number(move(AR.filter((_, i) => i !== 4), 4, 1)))], 'sign', { encoder });
  assert.equal(r.verdict, 'not ready');
  assert.deepEqual(r.kinds, ['clause-alone']);
  const f = r.s.findings.find((x) => x.open);
  assert.equal(f.status, STATUS.disagrees);
  assert.ok(!f.data.model, 'the count of the clauses says it too');
  assert.match(f.title, /Clause 5 is in English and not in Arabic: "If the delivery is late/);
  assert.match(f.detail, /^The English text has more clauses than the Arabic text/);
  assert.match(r.s.questions[0].text, /^Clause 5 is missing in the Arabic text\. What should happen\?$/);
});

test('a missing clause that the rules find stays a mistake, and the model agrees', async () => {
  const lost = number(AR).filter((_, i) => i !== 4);
  const r = await go([paper(number(EN), lost)], 'sign', { encoder });
  const f = r.s.findings.find((x) => x.open);
  assert.equal(f.status, STATUS.disagrees);
  assert.match(f.detail, /The language model found no Arabic text with this subject\./);
  assert.match(r.s.log.find((x) => x.tool === 'pair the clauses with the language model').result, /6 of 7 English clauses have an Arabic partner.*Clause 5 has no Arabic partner/);
});

test('without the model the agent gives the same answers as before, and the sheet says so', async () => {
  const files = () => [paper(number(EN), number(AR.map((x) => x.replace('60 يوماً', '30 يوماً'))))];
  const none = await go(files());
  for (const [why, broken] of [[LINES.skipped, async () => { throw new Error(LINES.skipped); }], [LINES.failed, async () => { throw new Error(LINES.failed); }], ['The language model gave a wrong answer.', async () => []], ['The language model gave a wrong answer.', async (t) => t.map(() => new Float32Array(0))]]) {
    const r = await go(files(), 'sign', { encoder: { embed: broken } });
    assert.deepEqual(r.open, none.open, why);
    assert.equal(r.text, none.text);
    assert.ok(r.not.some((x) => x.startsWith('The meaning of the clauses in "Contract.txt" was not compared') && x.includes(why)), r.not.join('\n'));
    assert.ok(!r.s.findings.some((f) => f.kind === 'failed'));
  }
});

// ---------- Pairs with scores that a test can choose ----------

// Each text gets the vector of its subject, and a part of another one.
const fake = (rows) => ({ embed: async (texts) => texts.map((t) => { const [, i, near = 0, j = 0] = rows.find(([re]) => re.test(t)) ?? [null, 15]; const v = new Float32Array(16); v[i] = Math.sqrt(1 - near * near); if (near) v[j] += near; return v; }) });
const docOf = async (f) => takeFacts(await readFile(f));

test('a clause without a sure partner is named, and its values are not compared', async () => {
  const en = ['The Supplier delivers the chairs to the building of the Buyer.', 'The Buyer pays an advance after the signature of the contract.', 'The warranty for all chairs of this contract is 24 months.', 'The Supplier gives 5 spare chairs of the same kind to the Buyer.'];
  const ar = ['يسلّم المورّد الكراسي إلى مبنى المشتري في الموعد.', 'مدة الضمان لجميع كراسي هذا العقد هي 24 شهراً.', 'يدفع المشتري دفعة مقدمة بعد توقيع العقد.', 'يقدّم المورّد إلى المشتري كراسي إضافية من النوع نفسه عددها 7.'];
  const model = fake([[/delivers|يسلّم/, 1], [/advance|مقدمة/, 2], [/warranty|الضمان/, 3], [/spare/, 4], [/إضافية/, 4, 0.7, 5]]);
  const d = await docOf(paper(en, ar));
  const P = await pairWithModel(d, undefined, pairClauses(d), model);
  assert.deepEqual([P.used, P.pairs.length, P.unsure.length], ['model', 3, 2]);
  const r = await compareLanguages(d, undefined, { model });
  assert.ok(!r.findings.some((f) => f.status === STATUS.disagrees), 'the 5 and the 7 are not one value');
  assert.ok(r.findings.some((f) => /2 clauses were left out, because the language model found no sure partner/.test(f.detail)), JSON.stringify(r.findings.map((f) => f.detail)));
  // A sum of money that stands in one language only is a question.
  const g = await go([paper(en.map((x) => x.replace('5 spare chairs', 'AED 4,000 for spare chairs')), ar)], 'sign', { encoder: model });
  assert.equal(g.open.length, 1);
  assert.match(g.open[0], /2 clauses have no sure partner.*"AED 4,000" stands in one language only/);
  // Nobody knows if one of them is missing: a question too, and not a mistake.
  const s = await go([paper(en, ar)], 'sign', { encoder: model });
  assert.equal(s.verdict, 'not ready');
  assert.match(s.open.join(), /^2 clauses have no sure partner[^,]*$/);
  assert.equal(s.s.findings.find((f) => f.open).status, STATUS.look);
});

test('two neighbours with different subjects are shown, and their values are not compared', async () => {
  const model = fake([[/chairs|كرسي/, 1], [/total|الإجمالية/, 2], [/advance|مقدمة/, 3], [/defective|المعيبة/, 4], [/late|تأخر/, 5], [/notice|بإشعار/, 6], [/courts/, 7], [/محاكم/, 8]]);
  const r = await go([paper(number(EN), number(AR))], 'sign', { encoder: model });
  assert.equal(r.verdict, 'not ready', 'nothing of the pair was compared, so a person must look');
  const n = r.s.findings.find((x) => x.open);
  assert.equal(n.status, STATUS.look, 'a doubt of the model alone is a question and not a mistake');
  assert.equal(r.open.length, 1);
  assert.match(n.title, /^Clause 7: the English and the Arabic text seem to speak of different subjects$/);
  assert.deepEqual(n.evidence.map((e) => e.lang), ['en', 'ar']);
  // An amount that stands on one side only: the model cannot hide it, a person must look.
  const g = await go([paper(number(EN.map((x) => x.replace('courts of Dubai', 'courts of Dubai, and the fee is AED 900'))), number(AR.map((x) => x.replace('هذا العقد.', 'هذا العقد والرسم 600 درهم.'))))], 'sign', { encoder: model });
  assert.equal(g.verdict, 'not ready');
  assert.match(g.open[0], /^Clause 7: .* different subjects, and "AED 900" and "600 درهم" stand in one language only$/);
});

// ---------- The page's side ----------

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function fakeWorker(plan) {
  const all = [];
  const make = () => { const w = { sent: [], ended: false, postMessage(m) { this.sent.push(m); plan.text?.(w, m); }, terminate() { this.ended = true; }, say(m) { this.onmessage({ data: m }); } }; all.push(w); setTimeout(() => plan.start?.(w, all.length)); return w; };
  return { make, all };
}
const answer = (w, m) => { m.texts.forEach((t, i) => w.say({ type: 'vector', id: m.id, i, v: Float32Array.of(t.length) })); w.say({ type: 'done', id: m.id }); };

test('the encoder shows the bytes that came, answers in order and keeps the vectors', async () => {
  const seen = [];
  const f = fakeWorker({ start: (w) => { w.say({ type: 'load', got: 12, all: 46 }); w.say({ type: 'load', got: 46, all: 46 }); w.say({ type: 'ready', ms: 5 }); }, text: answer });
  const e = createEncoder({ make: f.make, onState: (s) => seen.push(`${s.phase} ${s.got}/${s.all}`) });
  assert.equal(e.state.phase, 'off');
  const read = [];
  const texts = Array.from({ length: 20 }, (_, i) => 'x'.repeat(i + 1));
  const v = await e.embed([...texts, 'x'], { onProgress: (a, b) => read.push([a, b]) });
  assert.deepEqual(v.map((x) => x[0]), [...texts.map((t) => t.length), 1]);
  assert.deepEqual(read, [[16, 20], [20, 20]]);
  assert.deepEqual(seen, ['loading 0/0', 'loading 12/46', 'starting 46/46', 'ready 46/46']);
  await e.embed(texts);
  assert.equal(f.all[0].sent.length, 2, 'the same texts are not read again');
  e.close();
  assert.equal(f.all[0].ended, true);
});

test('the model reads a folder ahead: a few texts at a time, the question of the agent goes first, and nothing is read two times', async () => {
  const f = fakeWorker({ start: (w) => w.say({ type: 'ready', ms: 1 }), text: (w, m) => setTimeout(() => answer(w, m), 5) });
  const e = createEncoder({ make: f.make });
  const texts = Array.from({ length: 10 }, (_, i) => 'x'.repeat(i + 1));
  e.ahead(texts);
  for (let i = 0; i < 50 && !f.all[0]?.sent.length; i++) await wait(1);
  const v = await e.embed(['xx', 'long text for the agent', 'x'.repeat(10)]);
  assert.deepEqual(v.map((x) => x[0]), [2, 23, 10]);
  assert.deepEqual(f.all[0].sent.map((m) => m.texts.length), [4, 2], 'the first four were on the way, and then came the two that the agent still needs');
  await wait(60);
  const sent = f.all[0].sent.flatMap((m) => m.texts);
  assert.equal(new Set(sent).size, sent.length);
  assert.equal(sent.length, 11, 'the rest was read after the answer');
  // A new folder takes the place of the old one.
  e.ahead(Array.from({ length: 40 }, (_, i) => `old ${i}`));
  e.ahead(['new']);
  await wait(60);
  const names = f.all[0].sent.flatMap((m) => m.texts);
  assert.ok(names.includes('new') && names.filter((t) => t.startsWith('old')).length <= 4);
  e.close();
  // A failure stays quiet here. The agent asks again and gets the reason.
  const none = createEncoder({ make: () => { throw new Error('no workers here'); } });
  await none.ahead(['a']);
  await assert.rejects(none.embed(['a']), /no workers here/);
});

test('the clauses of a paper in two languages are ready before the agent asks for them', async () => {
  const asked = [];
  const call = createHands({ encoder: { embed: (t) => { asked.push(...t); return encoder.embed(t); } } });
  const files = [paper(number(EN), number(AR))];
  const { ahead } = (await call('read', { files })).value;
  let state = (await call('start', { files, left: [], goal: 'sign' })).value;
  for (let i = 0; i < 100 && !state.done; i++) state = (await call('next', { state: null })).value.state;
  assert.deepEqual(asked.filter((t) => !ahead.includes(t)), []);
  assert.ok(asked.length >= 14);
  assert.deepEqual((await call('read', { files: [await T('Letter.txt', 'A letter in one language only.', 'It speaks of forty chairs for the office.', 'It says when they will come.')] })).value.ahead, []);
  assert.deepEqual((await createHands()('read', { files })).value.ahead, [], 'without a model nothing is prepared');
});

test('a download that stops, or a file that is not there, gives an error, and the next try starts again', async () => {
  const f = fakeWorker({ start: (w, n) => { if (n === 1) w.say({ type: 'load', got: 1, all: 46 }); else if (n === 2) w.say({ type: 'error', why: 'model: 404' }); else w.say({ type: 'ready', ms: 1 }); }, text: answer });
  const e = createEncoder({ make: f.make, still: 40 });
  await assert.rejects(e.embed(['a']), /the download stopped/);
  assert.equal(e.state.phase, 'failed');
  assert.equal(f.all[0].ended, true);
  await assert.rejects(e.embed(['a']), /404/);
  assert.equal((await e.embed(['abc']))[0][0], 3);
  assert.equal(e.state.phase, 'ready');
  // No worker at all in this browser
  const none = createEncoder({ make: () => { throw new Error('no workers here'); } });
  await assert.rejects(none.embed(['a']), /no workers here/);
  await assert.rejects(none.embed(['a']), /no workers here/);
  await wait(60);
  assert.equal(e.state.phase, 'ready', 'an old clock does not stop a model that works');
  e.close();
});

test('the worker of the model talks to its own site and to nobody else', async () => {
  const home = 'https://desk.example/app/src/model/worker.js';
  assert.ok(sameSite('/app/model/a.gz', home) && sameSite(new URL('https://desk.example/x'), home) && sameSite({ url: 'https://desk.example/x' }, home));
  for (const x of ['https://other.example/x', '//other.example/x', 'http://desk.example/x', { url: 'https://other.example/' }]) assert.ok(!sameSite(x, home), JSON.stringify(x));
  const asked = [];
  const g = { fetch: async (u) => { asked.push(String(u)); return 'ok'; }, XMLHttpRequest: class {}, WebSocket: class {}, EventSource: class {}, importScripts() {} };
  stayHome(g, home);
  assert.equal(await g.fetch('/app/model/a.gz'), 'ok');
  await assert.rejects(g.fetch('https://other.example/?text=secret'), /nothing to other sites/);
  assert.deepEqual(asked, ['/app/model/a.gz']);
  assert.deepEqual([g.XMLHttpRequest, g.WebSocket, g.EventSource, g.importScripts], [undefined, undefined, undefined, undefined]);
  assert.match(readFileSync(at('src/model/worker.js'), 'utf8').split('\n').find((l) => l.startsWith('import')), /stay\.js/, 'it is imported before the runtime');
});

test('the page allows WebAssembly and nothing else that is new', () => {
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(readFileSync(at('index.html'), 'utf8'))[1];
  assert.equal(csp, "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'");
});

test('on a slow or a paid connection the model waits until a paper needs it', () => {
  assert.ok(loadsEarly({}) && loadsEarly({ connection: { effectiveType: '3g' }, deviceMemory: 8 }));
  for (const nav of [{ connection: { saveData: true } }, { connection: { type: 'cellular' } }, { connection: { effectiveType: '2g' } }, { deviceMemory: 2 }]) assert.ok(!loadsEarly(nav), JSON.stringify(nav));
});

test('the hands of the page give the texts to the encoder of the page', async () => {
  let n = 0;
  const call = createHands({ encoder: { embed: (t) => { n += t.length; return encoder.embed(t); } } });
  const files = [paper(number(EN), number(AR))];
  await call('read', { files });
  let state = (await call('start', { files, left: [], goal: 'sign' })).value;
  for (let i = 0; i < 100 && !state.done; i++) state = (await call('next', { state: null })).value.state;
  assert.equal(state.sheet.verdict, 'ready');
  assert.ok(n >= 14);
  // A desk without an encoder still makes the plan of before.
  const desk = openDesk({ files });
  const s = await desk.run(desk.start('sign'));
  assert.ok(s.plan.find((t) => t.tool === 'meaning').weight < s.plan.find((t) => t.tool === 'languages').weight);
});
