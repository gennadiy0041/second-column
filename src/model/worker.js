// The worker of the language model: takes its files from this site, starts the engine and answers with vectors.
// In: { id, texts }. Out: { type: 'load', got, all }, { type: 'ready', ms }, { type: 'error', why }, { type: 'vector', id, i, v },
// { type: 'done', id }, { type: 'failed', id, why }.
import './stay.js'; // must stay the first line
import * as ort from '../../model/ort.wasm.bundle.min.js';
import { createEngine } from './engine.js';

const FILES = [['ort-wasm-simd-threaded.wasm.gz', 3827372], ['e5-small-en-ar.onnx.gz', 41491362], ['tokenizer-en-ar.json.gz', 913840]];
const ALL = FILES.reduce((s, f) => s + f[1], 0);
const t0 = performance.now();
let got = 0;

// The browser keeps the three files, so the next visit does not load them again. Another version of a file needs another name of the store.
const STORE = 'e5-small-en-ar-1';
async function store() {
  try {
    for (const k of await caches.keys()) if (k.startsWith('e5-small-en-ar-') && k !== STORE) await caches.delete(k);
    return await caches.open(STORE);
  } catch { return null; } // a private window or no space: the files are loaded each time
}

async function take([name], keep) {
  const url = new URL(`../../model/${name}`, import.meta.url);
  const had = await keep?.match(url).catch(() => null);
  const r = had ?? await fetch(url);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const parts = [];
  for (const reader = r.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    postMessage({ type: 'load', got: Math.min(got, ALL), all: ALL });
  }
  const blob = new Blob(parts);
  // A server can unpack a .gz file on the way. Then the bytes are plain already.
  const plain = !(parts[0]?.[0] === 0x1f && (parts[0][1] ?? 0x8b) === 0x8b);
  const read = async () => new Uint8Array(await (plain ? blob : new Response(blob.stream().pipeThrough(new DecompressionStream('gzip')))).arrayBuffer());
  let bytes;
  try { bytes = await read(); } catch { await keep?.delete(url); throw new Error(`${name} is damaged`); }
  if (!had) await keep?.put(url, new Response(blob)).catch(() => {});
  return bytes;
}

const engine = (async () => {
  const keep = await store();
  const [wasm, model, tok] = await Promise.all(FILES.map((f) => take(f, keep)));
  const e = await createEngine({ ort, wasm, model, tokenizer: JSON.parse(new TextDecoder().decode(tok)) });
  postMessage({ type: 'ready', ms: Math.round(performance.now() - t0) });
  return e;
})();
engine.catch((e) => postMessage({ type: 'error', why: String(e?.message ?? e) }));

let line = Promise.resolve();
onmessage = ({ data }) => {
  line = line.then(async () => {
    try {
      const e = await engine;
      for (let i = 0; i < data.texts.length; i++) { const v = await e.one(data.texts[i]); postMessage({ type: 'vector', id: data.id, i, v }, [v.buffer]); }
      postMessage({ type: 'done', id: data.id });
    } catch (e) { postMessage({ type: 'failed', id: data.id, why: String(e?.message ?? e) }); }
  });
};
