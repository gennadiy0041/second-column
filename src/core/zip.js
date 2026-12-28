// Zip reader and writer on top of DecompressionStream / CompressionStream (browsers and Node 22).
// Every size is checked before and while unpacking, so a small file cannot fill the memory.

export const LIMITS = {
  fileBytes: 30 * 2 ** 20,
  entries: 3000,
  partBytes: 60 * 2 ** 20,
  totalBytes: 120 * 2 ** 20,
  ratio: 300,
  ratioFrom: 2 * 2 ** 20,
  cells: 150000,
  passages: 40000,
  textChars: 8e6,
};

export class ReadError extends Error {
  constructor(code, reason) { super(reason); this.code = code; this.reason = reason; }
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();
export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function pump(stream, max, tooBig) {
  const reader = stream.getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { reader.cancel().catch(() => {}); throw tooBig(); }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

const through = (bytes, transform) => new Blob([bytes]).stream().pipeThrough(transform);

const damaged = () => new ReadError('damaged', 'The file is damaged: its zip package cannot be read.');

export async function openZip(input, limits = {}) {
  const L = { ...LIMITS, ...limits };
  const b = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (b.length > L.fileBytes) throw new ReadError('too-big', `The file is larger than ${Math.round(L.fileBytes / 2 ** 20)} MB.`);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let eo = -1;
  for (let i = b.length - 22; i >= 0 && i >= b.length - 65557; i--) {
    if (v.getUint32(i, true) === 0x06054b50) { eo = i; break; }
  }
  if (eo < 0) throw damaged();
  const count = v.getUint16(eo + 10, true);
  const cdSize = v.getUint32(eo + 12, true);
  let p = v.getUint32(eo + 16, true);
  if (count === 0xffff || p === 0xffffffff) throw new ReadError('zip64', 'The file uses a zip format for very large files, which is not read.');
  if (count > L.entries) throw new ReadError('too-many-parts', 'The file has too many parts inside.');
  if (p + cdSize > eo) throw damaged();
  const entries = [];
  const byName = new Map();
  let packed = 0;
  let total = 0;
  const dec = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014b50) throw damaged();
    const e = {
      flags: v.getUint16(p + 8, true), method: v.getUint16(p + 10, true),
      time: v.getUint16(p + 12, true), date: v.getUint16(p + 14, true),
      crc: v.getUint32(p + 16, true), csize: v.getUint32(p + 20, true), size: v.getUint32(p + 24, true),
      ext: v.getUint32(p + 38, true), offset: v.getUint32(p + 42, true),
    };
    const nl = v.getUint16(p + 28, true);
    const xl = v.getUint16(p + 30, true);
    const cl = v.getUint16(p + 32, true);
    if (p + 46 + nl > b.length) throw damaged();
    e.name = dec.decode(b.subarray(p + 46, p + 46 + nl)).replace(/\\/g, '/').replace(/^\//, '');
    p += 46 + nl + xl + cl;
    if (e.flags & 1) throw new ReadError('password', 'The file is protected with a password.');
    if (e.size > L.partBytes) throw new ReadError('too-big', 'A part of the file is too large after unpacking.');
    if (e.size > L.ratioFrom && e.size / Math.max(1, e.csize) > L.ratio) throw new ReadError('zip-bomb', 'The file unpacks to an unusual size, so it was not opened.');
    packed += e.csize;
    total += e.size;
    if (byName.has(e.name)) throw new ReadError('damaged', 'The file holds two parts with the same name, so it was not opened.');
    byName.set(e.name, e);
    entries.push(e);
  }
  if (packed > b.length) throw new ReadError('zip-bomb', 'The parts of the file overlap, so it was not opened.');
  if (total > L.totalBytes) throw new ReadError('too-big', 'The file is too large after unpacking.');

  const lower = new Map(entries.map((e) => [e.name.toLowerCase(), e]));
  const find = (name) => byName.get(name) || lower.get(String(name).toLowerCase());
  function raw(e) {
    if (e.offset + 30 > b.length || v.getUint32(e.offset, true) !== 0x04034b50) throw damaged();
    const start = e.offset + 30 + v.getUint16(e.offset + 26, true) + v.getUint16(e.offset + 28, true);
    if (start + e.csize > b.length) throw damaged();
    return b.subarray(start, start + e.csize);
  }
  async function bytes(name) {
    const e = find(name);
    if (!e) return null;
    const data = raw(e);
    let out;
    if (e.method === 0) out = data;
    else if (e.method === 8) {
      const max = Math.min(L.partBytes, e.size + 1);
      try {
        out = await pump(through(data, new DecompressionStream('deflate-raw')), max, () => new ReadError('zip-bomb', 'A part of the file is larger than the file says, so it was not opened.'));
      } catch (err) {
        throw err instanceof ReadError ? err : damaged();
      }
    } else throw new ReadError('method', 'The file is packed with a method that is not supported.');
    if (out.length !== e.size || crc32(out) !== e.crc) throw damaged();
    return out;
  }
  return {
    entries,
    names: entries.map((e) => e.name),
    has: (name) => !!find(name),
    raw,
    bytes,
    async text(name) {
      const d = await bytes(name);
      return d ? decodeXmlBytes(d) : null;
    },
  };
}

function decodeXmlBytes(d) {
  if (d[0] === 0xff && d[1] === 0xfe) return new TextDecoder('utf-16le').decode(d);
  if (d[0] === 0xfe && d[1] === 0xff) return new TextDecoder('utf-16be').decode(d);
  return new TextDecoder().decode(d);
}

const enc = new TextEncoder();
const toBytes = (x) => (typeof x === 'string' ? enc.encode(x) : x);

async function pack(name, data, time, date, ext) {
  const plain = toBytes(data);
  const squeezed = await pump(through(plain, new CompressionStream('deflate-raw')), Infinity);
  const store = squeezed.length >= plain.length;
  return { name, method: store ? 0 : 8, data: store ? plain : squeezed, size: plain.length, crc: crc32(plain), time, date, ext };
}

function assemble(parts) {
  const names = parts.map((p) => enc.encode(p.name));
  const size = parts.reduce((s, p, i) => s + 30 + 46 + 2 * names[i].length + p.data.length, 22);
  const out = new Uint8Array(size);
  const v = new DataView(out.buffer);
  let at = 0;
  const offs = [];
  parts.forEach((p, i) => {
    offs.push(at);
    v.setUint32(at, 0x04034b50, true);
    v.setUint16(at + 4, 20, true);
    v.setUint16(at + 6, 0x800, true);
    v.setUint16(at + 8, p.method, true);
    v.setUint16(at + 10, p.time, true);
    v.setUint16(at + 12, p.date, true);
    v.setUint32(at + 14, p.crc, true);
    v.setUint32(at + 18, p.data.length, true);
    v.setUint32(at + 22, p.size, true);
    v.setUint16(at + 26, names[i].length, true);
    out.set(names[i], at + 30);
    out.set(p.data, at + 30 + names[i].length);
    at += 30 + names[i].length + p.data.length;
  });
  const cd = at;
  parts.forEach((p, i) => {
    v.setUint32(at, 0x02014b50, true);
    v.setUint16(at + 4, 20, true);
    v.setUint16(at + 6, 20, true);
    v.setUint16(at + 8, 0x800, true);
    v.setUint16(at + 10, p.method, true);
    v.setUint16(at + 12, p.time, true);
    v.setUint16(at + 14, p.date, true);
    v.setUint32(at + 16, p.crc, true);
    v.setUint32(at + 20, p.data.length, true);
    v.setUint32(at + 24, p.size, true);
    v.setUint16(at + 28, names[i].length, true);
    v.setUint32(at + 38, p.ext || 0, true);
    v.setUint32(at + 42, offs[i], true);
    out.set(names[i], at + 46);
    at += 46 + names[i].length;
  });
  v.setUint32(at, 0x06054b50, true);
  v.setUint16(at + 8, parts.length, true);
  v.setUint16(at + 10, parts.length, true);
  v.setUint32(at + 12, at - cd, true);
  v.setUint32(at + 16, cd, true);
  return out;
}

const DOS_1980 = 0x21;

// changes: { partName: new text }. All other parts are copied as they are packed in the original.
export async function repackZip(zip, changes) {
  const parts = [];
  for (const e of zip.entries) {
    if (e.name in changes) parts.push(await pack(e.name, changes[e.name], e.time, e.date, e.ext));
    else parts.push({ name: e.name, method: e.method, data: zip.raw(e), size: e.size, crc: e.crc, time: e.time, date: e.date, ext: e.ext });
  }
  return assemble(parts);
}

export async function makeZip(files) {
  const parts = [];
  for (const [name, data] of files) parts.push(await pack(name, data, 0, DOS_1980, 0));
  return assemble(parts);
}
