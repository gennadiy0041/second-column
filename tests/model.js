// The language model in Node, with the same files as the page.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as ort from '../model/ort.wasm.bundle.min.js';
import { createEngine } from '../src/model/engine.js';

const file = (n) => gunzipSync(readFileSync(new URL(`../model/${n}`, import.meta.url)));
export const openEngine = () => createEngine({ ort, wasm: file('ort-wasm-simd-threaded.wasm.gz'), model: file('e5-small-en-ar.onnx.gz'), tokenizer: JSON.parse(file('tokenizer-en-ar.json.gz')) });

let engine = null;
const kept = new Map();
// The same shape as the encoder of the page: { embed }
export const encoder = {
  texts: 0,
  async embed(texts) {
    engine ??= openEngine();
    const e = await engine;
    for (const t of texts) if (!kept.has(t)) { kept.set(t, await e.one(t)); this.texts++; }
    return texts.map((t) => kept.get(t));
  },
};
