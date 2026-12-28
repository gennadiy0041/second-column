// Writes files: a corrected copy of a .docx with Word tracked changes, and new .docx files (letter, sign sheet).
// The corrected copy is made from the original package. The text of the affected runs changes, every other part is copied as it is.

import { openZip, repackZip, makeZip, ReadError, LIMITS } from './zip.js';
import { walkDocx, parsePart } from './docx.js';
import { escapeXml, kid } from './xml.js';

export const AUTHOR = 'Before You Sign';
const stamp = (now) => new Date(now ?? Date.now()).toISOString().replace(/\.\d+Z$/, 'Z');
const EDGE = /^\s|\s$|\s\s/;
const textNode = (W, tag, t) => `<${W}:${tag}${EDGE.test(t) || tag === 'delText' ? ' xml:space="preserve"' : ''}>${escapeXml(t)}</${W}:${tag}>`;

// edits: [{ at, s, e, old, new }] with offsets in the text of the passage.
// -> { bytes, applied: [edit], failed: [{ edit, reason }] }
export async function correctedCopy(bytes, edits, { now = null, author = AUTHOR, limits = LIMITS } = {}) {
  const zip = await openZip(bytes, limits);
  const { parts } = await walkDocx(zip, { ...LIMITS, ...limits });
  const date = stamp(now);
  const applied = [];
  const failed = [];
  let id = 1;
  for (const p of parts) for (const m of p.src.matchAll(/:id="(\d{1,9})"/g)) id = Math.max(id, Number(m[1]) + 1);

  const changes = {};
  for (const part of parts) {
    const byId = new Map(part.passages.map((g) => [g.id, g]));
    const W = /<([A-Za-z][\w.-]*):(?:document|hdr|ftr|footnotes|endnotes)[\s>]/.exec(part.src)?.[1] ?? 'w';
    const runs = new Map(); // run node -> [{ seg, a, b, edit, last }]
    const mine = edits.filter((x) => byId.has(x.at)).sort((x, y) => x.s - y.s);
    for (const [i, x] of mine.entries()) {
      const g = byId.get(x.at);
      const no = (reason) => failed.push({ edit: x, reason });
      if (g.text.slice(x.s, x.e) !== x.old || !x.old) { no('The text at this place is not the expected text.'); continue; }
      if (mine.slice(0, i).some((y) => y.at === x.at && y.s < x.e && x.s < y.e && applied.includes(y))) { no('Another change touches the same words.'); continue; }
      const segs = g.segs.filter((s) => s.s < x.e && s.e > x.s);
      const covered = segs.reduce((n, s) => n + Math.min(s.e, x.e) - Math.max(s.s, x.s), 0);
      if (covered !== x.e - x.s || segs.some((s) => s.p !== segs[0].p)) { no('The words are spread over several paragraphs or fields.'); continue; }
      const marked = (s) => s.trail.findIndex((n) => ['w:ins', 'w:moveTo'].includes(n.name));
      if (segs.some((s) => marked(s) >= 0 && marked(s) !== s.trail.length - 1)) { no('The words are inside an older tracked change that is too complex to edit.'); continue; }
      segs.forEach((s, k) => {
        if (!runs.has(s.run)) runs.set(s.run, []);
        runs.get(s.run).push({ seg: s, a: Math.max(s.s, x.s) - s.s, b: Math.min(s.e, x.e) - s.s, edit: x, last: k === segs.length - 1, style: segs[0].run });
      });
      applied.push(x);
    }
    if (!runs.size) continue;

    const src = part.src;
    const cut = [];
    for (const [run, jobs] of runs) {
      const open = src.slice(run.start, run.openEnd);
      const props = (r) => { const pr = kid(r, 'w:rPr'); return pr ? src.slice(pr.start, pr.end) : ''; };
      const rPr = props(run);
      const own = jobs[0].seg.trail[jobs[0].seg.trail.length - 1];
      const old = own && ['w:ins', 'w:moveTo'].includes(own.name) ? own : null;
      const oldOpen = old ? src.slice(old.start, old.openEnd) : '';
      const oldClose = old ? src.slice(old.closeStart, old.end) : '';
      const pieces = [];
      const put = (kind, xml, style) => {
        const top = pieces[pieces.length - 1];
        if (top && top.kind === kind && kind !== 'ins') top.xml += xml; else pieces.push({ kind, xml, style });
      };
      for (const k of run.kids) {
        if (k.name === 'w:rPr') continue;
        const here = jobs.filter((j) => j.seg.t === k).sort((a, b) => a.a - b.a);
        if (!here.length) { put('keep', src.slice(k.start, k.end)); continue; }
        const text = k.kids.map((x) => x.text).join('');
        let at = 0;
        for (const j of here) {
          if (j.a > at) put('keep', textNode(W, 't', text.slice(at, j.a)));
          put('del', textNode(W, 'delText', text.slice(j.a, j.b)));
          if (j.last && j.edit.new) put('ins', textNode(W, 't', j.edit.new), j.style);
          at = j.b;
        }
        if (at < text.length) put('keep', textNode(W, 't', text.slice(at)));
      }
      const mark = () => `${W}:id="${id++}" ${W}:author="${escapeXml(author)}" ${W}:date="${date}"`;
      const runXml = (x, pr = rPr) => `${open}${pr}${x}</${src.slice(run.start + 1).match(/^[^\s/>]+/)[0]}>`;
      const xml = pieces.map((q) => {
        if (q.kind === 'keep') return runXml(q.xml);
        if (q.kind === 'del') return `<${W}:del ${mark()}>${runXml(q.xml)}</${W}:del>`;
        // An insertion does not stand inside an older insertion: the older one is closed and opened again.
        return `${oldClose}<${W}:ins ${mark()}>${runXml(q.xml, props(q.style))}</${W}:ins>${oldOpen}`;
      }).join('');
      cut.push({ start: run.start, end: run.end, xml });
    }
    let out = src;
    for (const c of cut.sort((a, b) => b.start - a.start)) out = out.slice(0, c.start) + c.xml + out.slice(c.end);
    parsePart(out); // must stay well formed
    changes[part.name] = out;
  }
  const known = new Set(parts.flatMap((p) => p.passages.map((g) => g.id)));
  for (const x of edits) if (!known.has(x.at)) failed.push({ edit: x, reason: 'The place was not found in the file.' });
  if (!Object.keys(changes).length) throw new ReadError('no-change', failed[0]?.reason ?? 'There is nothing to change.');
  return { bytes: await repackZip(zip, changes), applied, failed };
}

// ---------- New documents ----------

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const STYLES = `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:color w:val="15201B"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-GB" w:bidi="ar-AE"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="110" w:line="271" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:after="160"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="25"/><w:szCs w:val="25"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:pBdr><w:left w:val="single" w:sz="12" w:space="8" w:color="C7D0CB"/></w:pBdr><w:spacing w:after="70"/><w:ind w:left="340"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Small"><w:name w:val="Small"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/></w:pPr><w:rPr><w:color w:val="56645D"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:style>
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
</w:styles>`;

const COLOR = { bad: 'C8321A', good: '1E6B4A', muted: '56645D', blue: '1B3FA8', ink: '15201B' };

// "Corrected: خمسة أيام is now ...": Word needs its own right-to-left run for the Arabic words inside an English line, and the other way round.
const AR_PART = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFC]+(?:[^\p{L}\n"“”]{0,8}[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFC]+)*/gu;
const LATIN_PART = /[A-Za-z][A-Za-z0-9]*(?:[-/.&' _]{1,2}[A-Za-z0-9]+)*/g;
export function byScript(text, rtl) {
  const out = [];
  let at = 0;
  for (const m of text.matchAll(rtl ? LATIN_PART : AR_PART)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index), rtl });
    out.push({ text: m[0], rtl: !rtl });
    at = m.index + m[0].length;
  }
  if (at < text.length || !out.length) out.push({ text: text.slice(at), rtl });
  return out;
}
function runs(b) {
  const parts = b.runs ?? [{ text: b.text ?? '' }];
  return parts.map((r) => {
    const rtl = (r.dir ?? b.dir) === 'rtl';
    const look = `${r.bold ?? b.bold ? '<w:b/><w:bCs/>' : ''}${r.color ?? b.color ? `<w:color w:val="${COLOR[r.color ?? b.color]}"/>` : ''}`;
    return r.text.split('\n').map((t, i) => byScript(t, rtl).map((x, k) => {
      const pr = `${look}${x.rtl ? '<w:rtl/><w:lang w:bidi="ar-AE"/>' : ''}`;
      return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}${i && !k ? '<w:br/>' : ''}<w:t xml:space="preserve">${escapeXml(x.text)}</w:t></w:r>`;
    }).join('')).join('');
  }).join('');
}
function para(b) {
  const st = { title: 'Title', heading: 'Heading1', quote: 'Quote', small: 'Small' }[b.style];
  const rtl = b.dir === 'rtl';
  const border = b.style === 'quote' && rtl ? '<w:pBdr><w:right w:val="single" w:sz="12" w:space="8" w:color="C7D0CB"/></w:pBdr>' : '';
  const pPr = `${st ? `<w:pStyle w:val="${st}"/>` : ''}${b.keep ? '<w:keepNext/>' : ''}${border}${rtl ? '<w:bidi/>' : ''}${b.space !== undefined ? `<w:spacing w:before="${b.space}"/>` : ''}`;
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runs(b)}</w:p>`;
}
function tableXml(b) {
  const W = 9638;
  const w = b.widths.map((x) => Math.round((x / b.widths.reduce((s, y) => s + y, 0)) * W));
  const line = (n) => `<w:${n} w:val="single" w:sz="4" w:space="0" w:color="C7D0CB"/>`;
  const cell = (c, i, head) => {
    const list = (Array.isArray(c) ? c : [c]).map((x) => (typeof x === 'string' ? { text: x } : x));
    return `<w:tc><w:tcPr><w:tcW w:w="${w[i]}" w:type="dxa"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="EEF2F0"/>' : ''}</w:tcPr>${list.map((x) => para(head ? { ...x, bold: true, style: 'small' } : x)).join('')}</w:tc>`;
  };
  return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(line).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${w.map((x) => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${b.rows.map((r, k) => `<w:tr><w:trPr><w:cantSplit/>${k === 0 ? '<w:tblHeader/>' : ''}</w:trPr>${r.map((c, i) => cell(c, i, k === 0)).join('')}</w:tr>`).join('')}</w:tbl>${para({ text: '', style: 'small' })}`;
}

// blocks: { style, text | runs, dir, bold, color } or { table: true, widths, rows }
export async function makeDocx(blocks, { title = '', now = null } = {}) {
  const date = stamp(now);
  const body = blocks.map((b) => (b.table ? tableXml(b) : para(b))).join('\n');
  const doc = `${HEAD}<w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  parsePart(doc);
  return makeZip([
    ['[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ['_rels/.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ['word/document.xml', doc],
    ['word/styles.xml', STYLES],
    ['word/_rels/document.xml.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escapeXml(title)}</dc:title><dc:creator>${AUTHOR}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${date}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${date}</dcterms:modified></cp:coreProperties>`],
  ]);
}
