import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from '../src/core/read.js';
import { makeZip, openZip, repackZip, ReadError } from '../src/core/zip.js';
import { parseXml, XmlError } from '../src/core/xml.js';
import { langOf } from '../src/core/lang.js';
import { serialToIso, formatNumber } from '../src/core/xlsx.js';
import { evaluate } from '../src/core/formula.js';
import { docx, xlsx, para, run, tbl, T } from './helpers.js';

const at = (d, id) => d.passages.find((g) => g.id === id);

test('zip: round trip, copy of unchanged parts, damage', async () => {
  const z = await makeZip([['a.txt', 'hello '.repeat(500)], ['b/ç.txt', 'x']]);
  const o = await openZip(z);
  assert.deepEqual(o.names, ['a.txt', 'b/ç.txt']);
  assert.equal(await o.text('a.txt'), 'hello '.repeat(500));
  const o2 = await openZip(await repackZip(o, { 'b/ç.txt': 'new' }));
  assert.equal(await o2.text('b/ç.txt'), 'new');
  assert.deepEqual(o2.raw(o2.entries[0]), o.raw(o.entries[0]));
  const bad = z.slice();
  bad[45] ^= 0xff;
  await assert.rejects(async () => (await openZip(bad)).bytes('a.txt'), ReadError);
  await assert.rejects(() => openZip(z.slice(0, 60)), ReadError);
});

test('zip: a bomb is refused before and while unpacking', async () => {
  const z = await makeZip([['big.xml', new Uint8Array(5 * 2 ** 20)]]);
  await assert.rejects(() => openZip(z), (e) => e.code === 'zip-bomb');
  // The directory lies about the size.
  const y = await makeZip([['big.xml', new Uint8Array(3e5)]]);
  const v = new DataView(y.buffer);
  let cd = y.length - 22;
  cd = v.getUint32(cd + 16, true);
  v.setUint32(cd + 24, 100, true);
  await assert.rejects(async () => (await openZip(y)).bytes('big.xml'), (e) => e.code === 'zip-bomb');
});

test('xml: strict', () => {
  const r = parseXml('<?xml version="1.0"?><a x="1 &amp; 2"><b>t&#1575;</b><c/></a>');
  assert.equal(r.attrs.x, '1 & 2');
  assert.equal(r.kids[0].kids[0].text, 't\u0627');
  for (const s of ['<a>', '<a></b>', '<a x=1/>', '<a x="1" x="2"/>', '<a/><b/>', '<!DOCTYPE a [<!ENTITY b "c">]><a>&b;</a>', '<a>&b;</a>', 'x', '']) assert.throws(() => parseXml(s), XmlError, s);
});

test('language of a passage', () => {
  assert.equal(langOf('Total price'), 'en');
  assert.equal(langOf('السعر الإجمالي 386,000 AED'), 'ar');
  assert.equal(langOf('Total / الإجمالي'), 'mixed');
  assert.equal(langOf('12,000.00'), 'none');
});

test('docx: paragraphs, cells, right-to-left runs, addresses', async () => {
  const d = await readFile({ name: 'a.docx', bytes: await docx([
    para('First'), para(''), para(run('Third ') + run('part')),
    tbl([['EN', 'AR'], [['one', 'two'], 'ثلاثة']]),
    para(run('السعر', '<w:rtl/>'), '<w:bidi/>'),
  ].join('')) });
  assert.equal(d.ok, true);
  assert.equal(at(d, 'p1').text, 'First');
  assert.equal(at(d, 'p2'), undefined);
  assert.equal(at(d, 'p3').text, 'Third part');
  assert.equal(at(d, 't1.r2.c1').text, 'one\ntwo');
  assert.equal(at(d, 't1.r2.c2').lang, 'ar');
  assert.equal(at(d, 'p4').dir, 'rtl');
  assert.deepEqual(d.tables[0].rows[1], ['t1.r2.c1', 't1.r2.c2']);
});

test('docx: tracked changes give the accepted text', async () => {
  const d = await readFile({ name: 'a.docx', bytes: await docx(
    para(run('Price ') + `<w:del w:id="1" w:author="x"><w:r><w:delText>100</w:delText></w:r></w:del><w:ins w:id="2" w:author="x">${run('200')}</w:ins>` + run(' AED'))
    + `<w:p><w:pPr><w:rPr><w:del w:id="3" w:author="x"/></w:rPr></w:pPr>${run('joined ')}</w:p>` + para('to this')
    + para(`<w:moveFrom w:id="4" w:author="x">${run('gone')}</w:moveFrom>${run('stays')}`),
  ) });
  assert.deepEqual(d.passages.map((g) => g.text), ['Price 200 AED', 'joined to this', 'stays']);
  assert.match(d.notes.join(' '), /Tracked changes/);
});

test('docx: automatic numbers, headers, merged cells, fields, hidden text', async () => {
  const num = '<w:numbering xmlns:w="w"><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl><w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1.%2"/></w:lvl></w:abstractNum><w:num w:numId="5"><w:abstractNumId w:val="0"/></w:num></w:numbering>';
  const np = (l) => `<w:numPr><w:ilvl w:val="${l}"/><w:numId w:val="5"/></w:numPr>`;
  const rel = (id, t, x) => `<Relationship Id="${id}" Type="http://x/${t}" Target="${x}"/>`;
  const d = await readFile({ name: 'a.docx', bytes: await docx(
    para('Scope', np(0)) + para('Price', np(0)) + para('Total', np(1)) + para('VAT', np(1)) + para('End', np(0))
    + '<w:tbl><w:tr><w:tc><w:tcPr><w:gridSpan w:val="2"/></w:tcPr><w:p>' + run('wide') + '</w:p></w:tc><w:tc><w:p>' + run('last') + '</w:p></w:tc></w:tr></w:tbl>'
    + para('<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText>PAGE</w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' + run('7') + '<w:r><w:fldChar w:fldCharType="end"/></w:r>' + run(' secret', '<w:vanish/>')),
    { 'word/_rels/document.xml.rels': `<Relationships>${rel('a', 'numbering', 'numbering.xml')}${rel('b', 'header', 'header1.xml')}</Relationships>`, 'word/numbering.xml': num, 'word/header1.xml': `<w:hdr xmlns:w="w">${para('Contract No. 7')}</w:hdr>` },
  ) });
  assert.deepEqual(d.passages.filter((g) => g.num).map((g) => g.num), ['1', '2', '2.1', '2.2', '3']);
  assert.equal(at(d, 't1.r1.c3').text, 'last');
  assert.equal(at(d, 'h1.p1').text, 'Contract No. 7');
  assert.equal(at(d, 'p6').text, '7');
  assert.match(d.notes.join(' '), /hidden text/);
});

test('xlsx: strings, numbers, dates by style, formulas', async () => {
  const styles = '<numFmts><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="&quot;AED&quot; #,##0.00"/></numFmts><fonts><font/><font><strike/></font></fonts><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="165"/><xf numFmtId="9"/><xf numFmtId="0" fontId="1"/></cellXfs>';
  const d = await readFile({ name: 'a.xlsx', bytes: await xlsx(
    '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="4"><c r="A4" s="1"><v>46480</v></c><c r="B4" s="2"><f>SUM(B1:B3)</f><v>386000</v></c><c r="C4" s="3"><v>0.3</v></c><c r="D4" t="inlineStr" s="4"><is><t>old</t></is></c><c r="E4"><f>A4+1</f></c></row>',
    { styles, shared: '<si><t>Item</t></si><si><r><t>Pr</t></r><r><t>ice</t></r><rPh><t>no</t></rPh></si>', sheet: 'Price list' },
  ) });
  assert.equal(d.ok, true, d.reason);
  assert.equal(at(d, 'Price list!C1').text, 'Price');
  assert.equal(at(d, 'Price list!A4').date, '2027-04-03');
  assert.equal(at(d, 'Price list!A4').text, '03/04/2027');
  assert.equal(at(d, 'Price list!B4').text, 'AED 386,000.00');
  assert.equal(at(d, 'Price list!B4').formula, '=SUM(B1:B3)');
  assert.equal(at(d, 'Price list!C4').text, '30%');
  assert.equal(at(d, 'Price list!D4').strike, true);
  assert.match(d.notes.join(' '), /saved without a result/);
  assert.equal(at(d, 'Price list!E4').value, 46481);
  assert.equal(serialToIso(1), '1900-01-01');
  assert.equal(serialToIso(61), '1900-03-01');
  assert.equal(formatNumber(-1234.5, '#,##0.00;(#,##0.00)'), '(1,234.50)');
});

test('formulas without a saved result are calculated', () => {
  const cells = { A1: 2, A2: 3.5, A3: 'x', B1: 10 };
  const get = (_, a) => cells[a] ?? null;
  assert.equal(evaluate('=SUM(A1:A3)*B1', 'S', get), 55);
  assert.equal(evaluate("=ROUND(A2/3,2)+'My sheet'!$B$1-5%", 'S', get), 11.12);
  assert.equal(evaluate('=-(A1+1)^2', 'S', get), -9);
  assert.equal(evaluate('=VLOOKUP(A1,A1:B2,2)', 'S', get), null);
  assert.equal(evaluate('=A3*2', 'S', get), null);
});

test('csv and txt', async () => {
  const c = await readFile(T('a.csv', 'Name;Amount\r\n"Ali; Hassan";"1 ""x"""\r\n\r\nسارة;5\r\n'));
  assert.equal(at(c, 't1.r2.c1').text, 'Ali; Hassan');
  assert.equal(at(c, 't1.r2.c2').text, '1 "x"');
  assert.equal(at(c, 't1.r4.c1').lang, 'ar');
  const t = await readFile(T('a.txt', '\uFEFFOne\n\nThe supplier delivers the goods to the store of the buyer in the city\nof the buyer.\nTwo\n'));
  assert.deepEqual(t.passages.map((g) => g.id), ['p1', 'p3', 'p5']);
  // Windows Arabic code page
  const w = await readFile({ name: 'w.txt', bytes: new Uint8Array([0xe3, 0xd1, 0xcd, 0xc8, 0xc7]) });
  assert.equal(w.passages[0].text, 'مرحبا');
});

test('a file that cannot be read has a reason and never throws', async () => {
  const z = await makeZip([['x.txt', 'x']]);
  const cases = [
    ['a.pdf', '%PDF-1.7', 'pdf'], ['a.docx', '%PDF-1.7', 'pdf'], ['a.docx', 'hello', 'damaged'], ['a.docx', z, 'not-word'], ['a.xlsx', z, 'not-excel'],
    ['a.docx', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 1, 2]), 'password'], ['a.doc', 'x', 'doc'], ['a.png', 'x', 'image'], ['a.exe', 'x', 'other'], ['a.txt', '', 'empty'], ['a.csv', '  \n', 'empty'], ['a.txt', 'a\u0000b', 'not-text'],
    ['a.docx', await docx('<w:p>'), 'damaged'], ['a.docx', await docx(''), 'no-text'],
  ];
  for (const [name, b, code] of cases) {
    const d = await readFile({ name, bytes: typeof b === 'string' ? new TextEncoder().encode(b) : b });
    assert.equal(d.ok, false);
    assert.equal(d.code, code, name + ' ' + d.reason);
    assert.ok(d.reason.length > 10);
  }
  // Random damage
  const good = await docx(para('hello world'.repeat(40)));
  for (let i = 0; i < good.length; i += 7) {
    const x = good.slice();
    x[i] ^= 0x55;
    const d = await readFile({ name: 'x.docx', bytes: x });
    assert.ok(d.ok || d.reason);
  }
});
