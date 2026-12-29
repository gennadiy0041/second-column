// readFile({ name, bytes }) -> document. Never throws: a file that cannot be read has ok:false and a clear reason.
//
// document: { file, kind, ok, reason, code, size, passages[], tables[], notes[] }
// passage:  { id, label, text, lang, dir, part, table?, r?, c?, sheet?, value?, date?, formula?, num?, marks?, strike?, bold?, heading? }
// id is the address: p12 (paragraph), t1.r2.c3 (table cell), Prices!B4 (sheet cell), h1.p1 (header), f1.p1 (footer).

import { ReadError, LIMITS } from './zip.js';
import { readDocx } from './docx.js';
import { readXlsx } from './xlsx.js';
import { langOf } from './lang.js';

const REASONS = {
  pdf: 'PDF: not read. Add the Word file, or check this one by eye.',
  doc: 'Old Word format (.doc): not read. Open it in Word and save it as .docx.',
  xls: 'Old Excel format (.xls): not read. Open it in Excel and save it as .xlsx.',
  image: 'Picture: not read. The agent does not read text inside pictures.',
  other: 'This type of file is not read. The agent reads .docx, .xlsx, .csv and .txt.',
};

export function kindOf(name) {
  const x = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? '';
  if (['docx', 'docm', 'dotx'].includes(x)) return 'docx';
  if (['xlsx', 'xlsm'].includes(x)) return 'xlsx';
  if (['csv', 'tsv'].includes(x)) return 'csv';
  if (['txt', 'md', 'text'].includes(x)) return 'txt';
  if (x === 'pdf') return 'pdf';
  if (x === 'doc' || x === 'rtf') return 'doc';
  if (x === 'xls') return 'xls';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'heic', 'tif', 'tiff', 'bmp'].includes(x)) return 'image';
  return 'other';
}

const starts = (b, ...sig) => sig.every((x, i) => b[i] === x);

export async function readFile({ name, bytes }, limits = {}) {
  const L = { ...LIMITS, ...limits };
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes ?? 0);
  const base = { file: name, kind: kindOf(name), size: b.length, ok: false, reason: null, code: null, passages: [], tables: [], notes: [] };
  const fail = (code, reason) => ({ ...base, code, reason });
  try {
    if (!b.length) return fail('empty', 'The file is empty.');
    if (b.length > L.fileBytes) return fail('too-big', `The file is larger than ${Math.round(L.fileBytes / 2 ** 20)} MB.`);
    if (base.kind in REASONS) return fail(base.kind, REASONS[base.kind]);
    if (starts(b, 0x25, 0x50, 0x44, 0x46)) return fail('pdf', REASONS.pdf);
    let got;
    if (base.kind === 'docx' || base.kind === 'xlsx') {
      if (starts(b, 0xd0, 0xcf, 0x11, 0xe0)) return fail('password', 'The file is protected with a password, or it is an old Office file with a new name. Not read.');
      if (!starts(b, 0x50, 0x4b)) return fail('damaged', `This is not a real .${base.kind} file.`);
      got = await (base.kind === 'docx' ? readDocx(b, L) : readXlsx(b, L));
    } else {
      const text = decodeText(b);
      if (text.length > L.textChars) return fail('too-big', 'The text is too long.');
      if (/\u0000/.test(text)) return fail('not-text', 'This is not a text file.');
      if (!text.trim()) return fail('empty', 'The file has no text.');
      got = base.kind === 'csv' ? readCsv(text, L) : readTxt(text, L);
    }
    return { ...base, ok: true, ...got };
  } catch (e) {
    if (e instanceof ReadError) return fail(e.code, e.reason);
    return fail('failed', 'The file could not be read (' + (e && e.message ? e.message : 'unknown error') + ').');
  }
}

export function decodeText(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b);
  } catch {
    // Older Windows programs in the region save Arabic text in this code page. It also covers plain Latin text.
    return new TextDecoder('windows-1256').decode(b);
  }
}

export function readTxt(text, L = LIMITS) {
  const passages = [];
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  let prev = null;
  lines.forEach((line, i) => {
    const t = line.replace(/\s+$/, '');
    if (!t.trim()) { prev = null; return; }
    // A line cut by the program that wrote the file: join it to the line above.
    if (prev && prev.last >= 60 && /^\s*[a-z\u0621-\u064A(]/.test(t) && !/[.:;!?]$/.test(prev.text) && !/^\s*[a-z]\)/.test(t)) {
      prev.text += '\n' + t;
      prev.last = t.length;
      prev.lang = langOf(prev.text);
      return;
    }
    if (passages.length >= L.passages) throw new ReadError('too-big', 'The text has too many lines.');
    const lang = langOf(t);
    prev = { id: `p${i + 1}`, label: `line ${i + 1}`, text: t, lang, dir: lang === 'ar' ? 'rtl' : 'ltr', part: 'body', last: t.length };
    passages.push(prev);
  });
  const notes = columnsIn(lines).map(([a, b]) => `Lines ${a} to ${b} look like a table. In a text file the columns are not read as a table, so its rows were not compared with other documents.`);
  return { passages: passages.map(({ last, ...g }) => g), tables: [], notes };
}

// "Desk | 12 | 900.00": three or more lines, one below the other, with the same number of columns and with numbers.
function columnsIn(lines) {
  const cells = (t) => {
    const by = [/\s*\|\s*/, /\t+/, / {3,}/].find((re) => re.test(t.trim().replace(/^\||\|$/g, '')));
    return by ? t.trim().replace(/^\||\|$/g, '').split(by) : [];
  };
  const out = [];
  let run = null;
  const close = () => { if (run && run.b - run.a >= 2 && run.numbers >= 2) out.push([run.a, run.b]); run = null; };
  lines.forEach((t, i) => {
    const c = cells(t);
    if (/^[\s|:+=-]*$/.test(t) && t.trim()) { if (run) run.b = i + 1; return; } // a ruled line
    if (c.length < 2 || c.some((x) => x.length > 80)) return close();
    if (run && run.n !== c.length) close();
    run ??= { a: i + 1, b: i + 1, n: c.length, numbers: 0 };
    run.b = i + 1;
    if (c.some((x) => /^\D{0,5}[\d٠-٩][\d٠-٩.,٫٬ ]*\D{0,5}$/.test(x.trim()))) run.numbers++;
  });
  close();
  return out;
}

export function parseCsv(text) {
  const head = text.slice(0, 5000).replace(/"[^"]*"/g, '');
  const d = [',', ';', '\t', '|'].map((c) => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"' && !cell.trim()) { q = true; cell = ''; } else if (c === d) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export function readCsv(text, L = LIMITS) {
  const passages = [];
  const t = { id: 't1', part: 'body', rows: [], rowNo: [], cols: 0 };
  let cells = 0;
  parseCsv(text).forEach((row, i) => {
    if (!row.some((x) => x.trim())) return;
    const ids = row.map((x, j) => {
      const s = x.trim();
      if (!s) return null;
      if (++cells > L.cells) throw new ReadError('too-big', 'The table has too many cells.');
      const id = `t1.r${i + 1}.c${j + 1}`;
      const lang = langOf(s);
      passages.push({ id, label: `row ${i + 1}, column ${j + 1}`, text: s, lang, dir: lang === 'ar' ? 'rtl' : 'ltr', part: 'body', table: 't1', r: i + 1, c: j + 1 });
      return id;
    });
    t.rows.push(ids);
    t.rowNo.push(i + 1);
    t.cols = Math.max(t.cols, ids.length);
  });
  return { passages, tables: [t], notes: [] };
}

const INDEX = new WeakMap();
// The facts of one passage. A list of prices has thousands of rows, so nobody may walk through all facts for each cell.
const FACTS = new WeakMap();
export function factsAt(doc, id) {
  let m = FACTS.get(doc.facts);
  if (!m || m.size0 !== doc.facts.length) { m = Object.assign(new Map(), { size0: doc.facts.length }); for (const f of doc.facts) if (m.has(f.at)) m.get(f.at).push(f); else m.set(f.at, [f]); FACTS.set(doc.facts, m); }
  return m.get(id) ?? [];
}
export function passageOf(doc, id) {
  let m = INDEX.get(doc);
  if (!m || m.size !== doc.passages.length) { m = new Map(doc.passages.map((g) => [g.id, g])); INDEX.set(doc, m); }
  return m.get(id) ?? null;
}
