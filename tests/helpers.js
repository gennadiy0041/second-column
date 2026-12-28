import { makeZip } from '../src/core/zip.js';

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const run = (t, pr = '') => `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
export const para = (x, pr = '') => `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ''}${x.startsWith('<') ? x : run(x)}</w:p>`;
export const tbl = (rows) => `<w:tbl><w:tblPr/><w:tblGrid/>${rows.map((r) => `<w:tr>${r.map((c) => `<w:tc><w:tcPr/>${(Array.isArray(c) ? c : [c]).map((x) => para(x)).join('')}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
export async function docx(body, extra = {}) {
  const files = {
    '[Content_Types].xml': '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}<w:sectPr/></w:body></w:document>`,
    ...extra,
  };
  return makeZip(Object.entries(files));
}
export async function xlsx(cells, { styles = '', shared = null, sheet = 'Sheet1' } = {}) {
  const rel = (id, type, target) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`;
  return makeZip([
    ['_rels/.rels', `<Relationships>${rel('r1', 'officeDocument', 'xl/workbook.xml')}</Relationships>`],
    ['xl/workbook.xml', `<workbook xmlns:r="x"><sheets><sheet name="${sheet}" sheetId="1" r:id="r1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<Relationships>${rel('r1', 'worksheet', 'worksheets/sheet1.xml')}${rel('r2', 'styles', 'styles.xml')}${rel('r3', 'sharedStrings', 'sharedStrings.xml')}</Relationships>`],
    ['xl/styles.xml', `<styleSheet>${styles}</styleSheet>`],
    ...(shared ? [['xl/sharedStrings.xml', `<sst>${shared}</sst>`]] : []),
    ['xl/worksheets/sheet1.xml', `<worksheet><sheetData>${cells}</sheetData></worksheet>`],
  ]);
}
// A document from lines of text, for tests that do not need a package.
export const T = (name, text) => ({ name, bytes: new TextEncoder().encode(text) });
// A .docx from blocks: a string is a paragraph, an array of rows is a table, { b: text } is a bold paragraph.
export const D = async (name, ...blocks) => ({ name, bytes: await docx(blocks.map((x) => (Array.isArray(x) ? tbl(x) : x.b ? para(run(x.b, '<w:b/>')) : para(x))).join('')) });
