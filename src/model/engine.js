// The sentence model itself: ids in, one vector per text out. The same code runs in the worker of the page and in Node.
// Mean of the last layer over the real pieces, then length 1, as the authors of multilingual-e5 describe it.
import { createTokenizer } from './tokenizer.js';

const DIM = 384;
export const LIMIT = 256; // pieces of one text that are read; a longer clause is cut

export async function createEngine({ ort, wasm, model, tokenizer, limit = LIMIT }) {
  // One thread: a page without COOP and COEP headers has no shared memory. The .wasm is given as bytes, so nothing else is fetched.
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  if (wasm) ort.env.wasm.wasmBinary = wasm;
  const encode = createTokenizer(tokenizer);
  const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableMemPattern: false, enableCpuMemArena: false });
  ort.env.wasm.wasmBinary = undefined;

  // The int8 layers take their scale from the whole batch, so a text would get a slightly different vector next to other texts.
  // One text at a time gives the same vector every time, and with one thread it is not slower.
  async function one(text) {
    const ids = encode('query: ' + text, limit);
    const n = ids.length;
    const dims = [1, n];
    const t = (f) => new ort.Tensor('int64', BigInt64Array.from({ length: n }, f), dims);
    const out = await session.run({ input_ids: t((_, i) => BigInt(ids[i])), attention_mask: t(() => 1n), token_type_ids: t(() => 0n) });
    const h = out.last_hidden_state.data;
    const v = new Float32Array(DIM);
    for (let i = 0; i < h.length; i++) v[i % DIM] += h[i];
    let s = 0;
    for (const x of v) s += x * x;
    s = Math.sqrt(s) || 1;
    for (let i = 0; i < DIM; i++) v[i] /= s;
    out.last_hidden_state.dispose?.();
    return v;
  }
  return { one, encode, close: () => session.release() };
}
