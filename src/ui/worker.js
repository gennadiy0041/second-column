import { createHands } from './hands.js';
import { MODEL } from './config.js';

// The language model works for the page in its own worker. A step of the agent sends its texts there and waits for the vectors.
const asked = new Map();
let k = 0;
const encoder = !MODEL ? null : { embed: (texts) => new Promise((yes, no) => { asked.set(++k, { yes, no }); postMessage({ ask: k, texts }); }) };

const call = createHands({ encoder });
let queue = Promise.resolve();
onmessage = (e) => {
  const { n, op, args, rules, told } = e.data;
  if (told) {
    const w = asked.get(told);
    asked.delete(told);
    if (e.data.error !== undefined) w?.no(new Error(e.data.error)); else w?.yes(e.data.vectors);
    return;
  }
  queue = queue.then(async () => {
    try { postMessage({ n, ok: await call(op, args, rules) }); } catch (err) { postMessage({ n, error: String(err?.message ?? err) }); }
  });
};
postMessage({ ready: true });
