// folder(name, goal, files, wrong): the folder is ready as it stands, and every wrong value of the list makes an open point.
// wrong: [number of the file, old text, new text, words of the open point]. A file is D (paper), T (text) or X (workbook with several sheets).
import test from 'node:test';
import assert from 'node:assert/strict';
import { go, D as DD, T as TT } from './desk.js';
import { esc } from './helpers.js';
import { makeZip } from '../src/core/zip.js';

export const D = (n, ...p) => ({ n, p });
export const T = (n, ...l) => ({ n, l });
export const X = (n, sheets) => ({ n, x: sheets });
// A workbook: { 'name of the sheet': rows }
async function book(name, sheets) {
  const names = Object.keys(sheets);
  const cell = (v, r, c) => { const ref = String.fromCharCode(65 + c) + (r + 1); return v === '' ? '' : /^-?\d+(?:\.\d+)?$/.test(v) ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`; };
  const files = {
    '_rels/.rels': '<Relationships><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`,
  };
  names.forEach((n, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheets[n].map((row, r) => `<row r="${r + 1}">${row.map((v, c) => cell(v, r, c)).join('')}</row>`).join('')}</sheetData></worksheet>`; });
  return { name, bytes: await makeZip(Object.entries(files)) };
}
const swap = (x, a, b) => (typeof a !== 'string' && JSON.stringify(x) === JSON.stringify(a) ? b : typeof x === 'string' && typeof a === 'string' ? x.split(a).join(b) : Array.isArray(x) ? x.map((y) => swap(y, a, b)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, swap(v, a, b)])) : x);
export const make = (files, w = null) => files.map((f0, i) => {
  const f = w && w[0] === i && w[1] === null ? w[2] : f0; // the whole paper in another version
  const l = f.p ?? f.l ?? f.x;
  const v = w && w[0] === i && w[1] !== null ? swap(l, w[1], w[2]) : l;
  if (w && w[0] === i && w[1] !== null) assert.notDeepEqual(v, l, `"${w[1]}" does not stand in ${f.n}`);
  return f.p ? DD(f.n, ...v) : f.x ? book(f.n, v) : TT(f.n, v.join('\n'));
});
export function folder(name, goal, files, wrong = [], more = {}) {
  test(`${name}: ready`, async () => {
    const r = await go(make(files), goal);
    assert.deepEqual(r.open, []);
    assert.equal(r.verdict, 'ready');
    if (more.good) assert.ok(r.s.sheet.checked.some((x) => more.good.test(`${x.title} ${x.detail}`)), r.s.sheet.checked.map((x) => x.title).join('\n'));
    if (more.not) assert.ok(r.not.some((x) => more.not.test(x)), r.not.join('\n'));
    if (more.never) assert.ok(![...r.not, r.text, ...r.s.sheet.checked.map((x) => `${x.title} ${x.detail}`)].some((x) => more.never.test(x)));
  });
  for (const w of wrong) test(`${name}: ${w[1] ?? 'the paper'} -> ${w[1] === null ? 'with a fault' : w[2] || 'nothing'}`, async () => {
    const r = await go(make(files, w), goal);
    assert.equal(r.verdict, 'not ready');
    assert.ok(r.has(w[3] ?? /./), r.open.join('\n') || 'no open point');
    if (w[4]) assert.equal(r.open.length, w[4], r.open.join('\n'));
  });
}
