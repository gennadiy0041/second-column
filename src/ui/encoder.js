// The place for the sentence model (multilingual-e5-small, int8, 118 MB, MIT). It is not part of this version yet.
//
// To switch it on:
// 1. add a module, for example src/ui/model.js, that exports
//      load({ onProgress(share 0..1) }) -> Promise<{ embed(texts: string[]) -> Promise<Float32Array[]> }>
//    embed() adds the prefix of the model ("query: ") itself;
// 2. set MODULE to './model.js';
// 3. add the addresses of the model to the Content-Security-Policy in index.html.

import { setEncoder, hasEncoder } from '../core/index.js';

export const MODULE = null;
export const ready = () => MODULE !== null;

const TEXT = {
  off: '',
  missing: 'Not available yet. The model is not part of this version. The agent works without it and writes on the sign sheet that the meaning was not compared.',
  on: 'On. The agent compares the meaning of the clauses from the next start.',
};

let busy = false;
// say(text, state) shows the state. loader is for tests; without it the module above is used.
export async function turnOn(say, loader = null) {
  if (hasEncoder()) { say(TEXT.on, 'on'); return true; }
  if (busy) return false;
  if (!loader && !ready()) { say(TEXT.missing, 'missing'); return false; }
  busy = true;
  try {
    say('Loading the model: 0%', 'loading');
    const load = loader ?? (await import(MODULE)).load;
    const model = await load({ onProgress: (x) => say(`Loading the model: ${Math.round(Math.min(1, Math.max(0, x)) * 100)}%`, 'loading') });
    setEncoder(model);
    say(TEXT.on, 'on');
    return true;
  } catch (e) {
    say(`The model was not loaded: ${e?.message ?? e}. The agent works without it.`, 'failed');
    return false;
  } finally { busy = false; }
}
