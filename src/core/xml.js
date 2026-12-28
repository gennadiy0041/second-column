// A small XML parser. It keeps the position of every element in the source text,
// so the writer can change one run and leave the rest of the file byte for byte the same.
// It is strict: a file that is not well formed throws XmlError. It never expands custom entities.

export class XmlError extends Error {}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const NAME = /[A-Za-z_\u00C0-\uFFFD][\w.\-:\u00B7-\uFFFD]*/y;
const MAX_DEPTH = 400;

export function unescapeXml(s) {
  if (!s.includes('&')) return s;
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);?/g, (all, k) => {
    if (!all.endsWith(';')) throw new XmlError('bad entity ' + all);
    if (k[0] === '#') {
      const code = k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      if (!(code > 0 && code <= 0x10ffff)) throw new XmlError('bad character ' + all);
      return String.fromCodePoint(code);
    }
    if (k in NAMED) return NAMED[k];
    throw new XmlError('unknown entity ' + all);
  });
}

export function escapeXml(s) {
  return String(s)
    // characters that XML 1.0 does not allow
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Node: { name, attrs, kids, start, openEnd, closeStart, end } ; text: { name:'#text', text, start, end }
export function parseXml(src) {
  const root = { name: '#root', attrs: {}, kids: [], start: 0, openEnd: 0, closeStart: src.length, end: src.length };
  const stack = [root];
  let i = src.charCodeAt(0) === 0xfeff ? 1 : 0;
  const n = src.length;
  while (i < n) {
    const lt = src.indexOf('<', i);
    const top = stack[stack.length - 1];
    if (lt !== i) {
      const stop = lt < 0 ? n : lt;
      const raw = src.slice(i, stop);
      if (stack.length > 1) top.kids.push({ name: '#text', text: unescapeXml(raw), start: i, end: stop });
      else if (raw.trim()) throw new XmlError('text outside the root element');
      i = stop;
      if (lt < 0) break;
    }
    const c = src[i + 1];
    if (c === '?') {
      const e = src.indexOf('?>', i);
      if (e < 0) throw new XmlError('open processing instruction');
      i = e + 2;
    } else if (c === '!') {
      if (src.startsWith('<!--', i)) {
        const e = src.indexOf('-->', i + 4);
        if (e < 0) throw new XmlError('open comment');
        i = e + 3;
      } else if (src.startsWith('<![CDATA[', i)) {
        const e = src.indexOf(']]>', i);
        if (e < 0 || stack.length < 2) throw new XmlError('bad CDATA');
        top.kids.push({ name: '#text', text: src.slice(i + 9, e), start: i, end: e + 3 });
        i = e + 3;
      } else throw new XmlError('a DTD is not allowed');
    } else if (c === '/') {
      const e = src.indexOf('>', i);
      if (e < 0) throw new XmlError('open closing tag');
      const name = src.slice(i + 2, e).trim();
      if (stack.length < 2 || top.name !== name) throw new XmlError(`</${name}> closes <${top.name}>`);
      top.closeStart = i;
      top.end = e + 1;
      stack.pop();
      i = e + 1;
    } else {
      NAME.lastIndex = i + 1;
      const m = NAME.exec(src);
      if (!m) throw new XmlError('bad tag at ' + i);
      const node = { name: m[0], attrs: {}, kids: [], start: i, openEnd: 0, closeStart: 0, end: 0 };
      let j = NAME.lastIndex;
      for (;;) {
        const before = j;
        while (j < n && src.charCodeAt(j) <= 32) j++;
        if (j >= n) throw new XmlError('open tag');
        if (src[j] === '>') { j++; break; }
        if (src[j] === '/' && src[j + 1] === '>') { j += 2; node.self = true; break; }
        if (j === before) throw new XmlError('bad attribute at ' + j);
        NAME.lastIndex = j;
        const a = NAME.exec(src);
        if (!a) throw new XmlError('bad attribute at ' + j);
        j = NAME.lastIndex;
        while (src.charCodeAt(j) <= 32) j++;
        if (src[j] !== '=') throw new XmlError('attribute without a value');
        j++;
        while (src.charCodeAt(j) <= 32) j++;
        const q = src[j];
        if (q !== '"' && q !== "'") throw new XmlError('attribute without quotes');
        const e = src.indexOf(q, j + 1);
        if (e < 0) throw new XmlError('open attribute');
        const v = src.slice(j + 1, e);
        if (v.includes('<')) throw new XmlError('< in an attribute');
        if (a[0] in node.attrs) throw new XmlError('attribute twice: ' + a[0]);
        node.attrs[a[0]] = unescapeXml(v);
        j = e + 1;
      }
      node.openEnd = j;
      if (stack.length === 1 && root.kids.length) throw new XmlError('two root elements');
      top.kids.push(node);
      if (node.self) { node.closeStart = j; node.end = j; } else {
        stack.push(node);
        if (stack.length > MAX_DEPTH) throw new XmlError('nested too deep');
      }
      i = j;
    }
  }
  if (stack.length !== 1) throw new XmlError(`<${stack[stack.length - 1].name}> is not closed`);
  if (!root.kids.length) throw new XmlError('no root element');
  return root.kids[0];
}

export const kid = (node, name) => (node ? node.kids.find((k) => k.name === name) : undefined);
export const kids = (node, name) => (node ? node.kids.filter((k) => k.name === name) : []);

export function* walk(node) {
  const stack = [node];
  while (stack.length) {
    const x = stack.pop();
    yield x;
    if (x.kids) for (let i = x.kids.length - 1; i >= 0; i--) stack.push(x.kids[i]);
  }
}

export function textOf(node) {
  let out = '';
  for (const x of walk(node)) if (x.name === '#text') out += x.text;
  return out;
}
