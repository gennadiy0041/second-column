// The tokenizer of multilingual-e5-small (XLM-RoBERTa, unigram) as a small module: normalise, split at spaces, find the best path.
// It follows the package "tokenizers" step by step, so the ids are the same. Data: model/tokenizer-en-ar.json.gz.
// Text never becomes a special piece: "<s>" in a document stays plain text.

const SPACE = '\u2581';
const bytesOf = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const utf8 = new TextEncoder();
const text8 = new TextDecoder();

// The map of characters: a double array of 32-bit units, then the replacements, each closed by a zero byte.
function charMap(b64) {
  const raw = bytesOf(b64);
  const view = new DataView(raw.buffer);
  const size = view.getUint32(0, true);
  const unit = new Uint32Array(size / 4);
  for (let i = 0; i < unit.length; i++) unit[i] = view.getUint32(4 + 4 * i, true);
  const out = raw.subarray(4 + size);
  const offset = (u) => (u >>> 10) << ((u & 512) >>> 6);
  // The shortest entry that this text begins with, or null
  return (text) => {
    const b = utf8.encode(text);
    let pos = offset(unit[0]);
    for (const c of b) {
      if (!c) break;
      pos ^= c;
      const u = unit[pos];
      if ((u & 0x800000ff) >>> 0 !== c) return null;
      pos ^= offset(u);
      if ((u >>> 8) & 1) {
        const from = unit[pos] & 0x7fffffff;
        let to = from;
        while (out[to]) to++;
        return text8.decode(out.subarray(from, to));
      }
    }
    return null;
  };
}

const clusters = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
function* parts(text) {
  if (clusters) { for (const x of clusters.segment(text)) yield x.segment; return; }
  yield* text.match(/\r\n|\P{M}\p{M}*|\p{M}+/gu) ?? [];
}

export function createTokenizer(data) {
  const pieces = data.pieces.split('\n');
  const score = new Float64Array(bytesOf(data.scores64).buffer);
  if (score.length !== pieces.length) throw new Error('The tokenizer file is damaged');
  const ids = new Map();
  let longest = 1;
  pieces.forEach((p, i) => { if (i > 3) { ids.set(p, i); if (p.length > longest) longest = p.length; } });
  const map = charMap(data.charsmap);
  const plain = new Map(); // characters that were looked up before

  const swap = (x) => { let r = plain.get(x); if (r === undefined) { r = map(x); plain.set(x, r); } return r; };
  function normalise(text) {
    let out = '';
    for (const g of parts(text)) {
      if (g.length === 1 && g >= ' ' && g <= '~') { out += g; continue; }
      const whole = utf8.encode(g).length < 6 ? swap(g) : null;
      if (whole !== null) { out += whole; continue; }
      for (const c of g) out += swap(c) ?? c;
    }
    return out.replace(/ {2,}/g, ' ');
  }

  // One word -> ids. The path with the highest sum of scores wins.
  function word(w, to) {
    const n = w.length;
    const best = new Float64Array(n + 1);
    const from = new Int32Array(n + 1).fill(-1);
    const id = new Int32Array(n + 1);
    for (let s = 0; s < n;) {
      const step = w.codePointAt(s) > 0xffff ? 2 : 1;
      let single = false;
      for (let e = s + step; e <= n && e - s <= longest; e++) {
        const k = ids.get(w.slice(s, e));
        if (k === undefined) continue;
        const v = best[s] + score[k];
        if (from[e] < 0 || v > best[e]) { best[e] = v; from[e] = s; id[e] = k; }
        if (e - s === step) single = true;
      }
      if (!single) {
        const e = s + step;
        const v = best[s] + data.unkScore;
        if (from[e] < 0 || v > best[e]) { best[e] = v; from[e] = s; id[e] = data.unk; }
      }
      s += step;
    }
    const back = [];
    for (let e = n; e > 0; e = from[e]) if (id[e] !== data.unk || back[back.length - 1] !== data.unk) back.push(id[e]); // unknown letters side by side are one piece
    for (let i = back.length - 1; i >= 0; i--) to.push(back[i]);
  }

  // -> ids with the first and the last special piece, at most `limit` of them
  return function encode(text, limit = 512) {
    const out = [];
    let t = normalise(String(text)).replaceAll(' ', SPACE);
    if (t && !t.startsWith(SPACE)) t = SPACE + t;
    for (const w of t.match(/\u2581?[^\u2581]+|\u2581/g) ?? []) word(w, out);
    if (out.length > limit - 2) out.length = limit - 2;
    return [data.cls, ...out, data.sep];
  };
}
