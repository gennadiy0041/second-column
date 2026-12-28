import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { correctedCopy, makeDocx } from '../src/core/writer.js';
import { readFile } from '../src/core/read.js';
import { openZip } from '../src/core/zip.js';
import { parseXml } from '../src/core/xml.js';
import { docx, para, run, tbl } from './helpers.js';

const now = '2027-01-03T10:00:00Z';
const text = async (bytes, id) => (await readFile({ name: 'x.docx', bytes })).passages.find((g) => g.id === id)?.text;
const xml = async (bytes) => (await openZip(bytes)).text('word/document.xml');
const edit = (at, whole, old, neu, from = 0) => { const s = whole.indexOf(old, from); return { at, s, e: s + old.length, old, new: neu }; };

test('one run is split, the rest of the part keeps every byte', async () => {
  const t = 'The price is AED 386,000.00 (net).';
  const b = await docx(para('Before') + `<w:p>${run(t, '<w:b/>')}</w:p>` + para('After  '), { 'custom/x.bin': new Uint8Array([1, 2, 3]) });
  const r = await correctedCopy(b, [edit('p2', t, '386,000.00', '368,000.00')], { now });
  assert.equal(r.applied.length, 1);
  assert.equal(await text(r.bytes, 'p2'), 'The price is AED 368,000.00 (net).');
  const x = await xml(r.bytes);
  assert.ok(x.includes(`<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">The price is AED </w:t></w:r><w:del w:id="1" w:author="Before You Sign" w:date="${now}"><w:r><w:rPr><w:b/></w:rPr><w:delText xml:space="preserve">386,000.00</w:delText></w:r></w:del><w:ins w:id="2" w:author="Before You Sign" w:date="${now}"><w:r><w:rPr><w:b/></w:rPr><w:t>368,000.00</w:t></w:r></w:ins><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve"> (net).</w:t></w:r>`), x);
  const old = await xml(b);
  const cut = (s) => [s.slice(0, s.indexOf('Before</w:t>')), s.slice(s.indexOf('After'))];
  assert.deepEqual(cut(x), cut(old));
  const [z0, z1] = [await openZip(b), await openZip(r.bytes)];
  assert.deepEqual(z1.names, z0.names);
  for (const e of z0.entries) if (e.name !== 'word/document.xml') assert.deepEqual(z1.raw(z1.entries.find((y) => y.name === e.name)), z0.raw(e));
});

test('a value spread over several runs, with other changes in the same runs', async () => {
  const parts = ['Total 38', '6,0', '00 dirhams, 40', '% now'];
  const t = parts.join('');
  const b = await docx(`<w:p>${run(parts[0])}${run(parts[1], '<w:i/>')}${run(parts[2])}${run(parts[3])}</w:p>`);
  const r = await correctedCopy(b, [edit('p1', t, '386,000', '146,050'), edit('p1', t, '40', '30')], { now });
  assert.equal(await text(r.bytes, 'p1'), 'Total 146,050 dirhams, 30% now');
  assert.equal((await xml(r.bytes)).match(/<w:ins /g).length, 2);
});

test('right-to-left runs keep their properties, table cells and lines work', async () => {
  const ar = 'ثلاثمئة وثمانية وستون ألف درهم';
  const pr = '<w:rFonts w:cs="Arial"/><w:rtl/>';
  const b = await docx(tbl([['Price', [run('سطر', pr), run(ar, pr)]]]));
  const t = `سطر\n${ar}`;
  const r = await correctedCopy(b, [edit('t1.r1.c2', t, 'وثمانية وستون', 'وستة وثمانون')], { now });
  assert.equal(await text(r.bytes, 't1.r1.c2'), 'سطر\nثلاثمئة وستة وثمانون ألف درهم');
  for (const m of (await xml(r.bytes)).matchAll(/<w:(?:ins|del) [^>]*><w:r>(.*?)<w:(?:t|delText)/g)) assert.equal(m[1], `<w:rPr>${pr}</w:rPr>`);
});

test('text inside an older insertion: no insertion inside an insertion', async () => {
  const b = await docx(`<w:p>${run('Pay ')}<w:ins w:id="7" w:author="A" w:date="2027-01-01T00:00:00Z">${run('AED 100 now')}</w:ins></w:p>`);
  const r = await correctedCopy(b, [edit('p1', 'Pay AED 100 now', '100', '200')], { now });
  assert.equal(await text(r.bytes, 'p1'), 'Pay AED 200 now');
  const root = parseXml(await xml(r.bytes));
  const bad = [];
  (function look(n, inIns) { if (n.name === 'w:ins' && inIns) bad.push(n); for (const k of n.kids ?? []) look(k, inIns || n.name === 'w:ins'); })(root, false);
  assert.equal(bad.length, 0);
  const ids = [...(await xml(r.bytes)).matchAll(/<w:(?:ins|del) w:id="(\d+)"/g)].map((m) => m[1]);
  assert.ok(ids.includes('8') && ids.includes('9'));
  // A second correction of the corrected copy
  const r2 = await correctedCopy(r.bytes, [edit('p1', 'Pay AED 200 now', '200', '300')], { now });
  assert.equal(await text(r2.bytes, 'p1'), 'Pay AED 300 now');
});

test('a wrong place is refused with a reason, the good change stays', async () => {
  const b = await docx(para('Price 100') + para('Other'));
  const r = await correctedCopy(b, [edit('p1', 'Price 100', '100', '200'), { at: 'p2', s: 0, e: 3, old: 'xyz', new: 'a' }, { at: 'p9', s: 0, e: 1, old: 'a', new: 'b' }], { now });
  assert.equal(r.applied.length, 1);
  assert.equal(r.failed.length, 2);
  await assert.rejects(() => correctedCopy(b, [{ at: 'p2', s: 0, e: 3, old: 'xyz', new: 'a' }], { now }), (e) => /expected text/.test(e.reason));
});

test('special characters are escaped', async () => {
  const b = await docx(para('A & B <x>'));
  const r = await correctedCopy(b, [{ at: 'p1', s: 0, e: 5, old: 'A & B', new: 'C & "D" <y>' }], { now });
  assert.equal(await text(r.bytes, 'p1'), 'C & "D" <y> <x>');
});

test('python-docx opens the corrected copy and a new document', async (t) => {
  const py = ['python', 'python3', 'py'].find((c) => spawnSync(c, ['-c', 'import docx'], { timeout: 30000 }).status === 0);
  if (!py) return t.skip('Python with python-docx is not installed');
  const dir = mkdtempSync(join(tmpdir(), 'bys-'));
  try {
    const v = 'Total AED 386,000.00 net';
    const c = await correctedCopy(await docx(para(v) + tbl([['a', 'ب']])), [edit('p1', v, '386,000.00', '368,000.00')], { now });
    const n = await makeDocx([{ style: 'title', text: 'Sheet' }, { text: 'نص عربي', dir: 'rtl' }, { table: true, widths: [1, 2], rows: [['A', 'B'], ['1 & 2', { text: 'قيمة', dir: 'rtl' }]] }], { title: 'T', now });
    writeFileSync(join(dir, 'c.docx'), c.bytes);
    writeFileSync(join(dir, 'n.docx'), n);
    const code = `import docx,sys,json
from docx.oxml.ns import qn
a=docx.Document(sys.argv[1]);b=docx.Document(sys.argv[2])
p=a.paragraphs[0]._p
print(json.dumps({"del":[x.text for x in p.iter(qn("w:delText"))],"ins":[x.text for i in p.iter(qn("w:ins")) for x in i.iter(qn("w:t"))],"tables":len(b.tables),"cell":b.tables[0].cell(1,0).text,"title":b.core_properties.title}))`;
    const r = spawnSync(py, ['-X', 'utf8', '-c', code, join(dir, 'c.docx'), join(dir, 'n.docx')], { encoding: 'utf8', timeout: 60000 });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), { del: ['386,000.00'], ins: ['368,000.00'], tables: 1, cell: '1 & 2', title: 'T' });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
