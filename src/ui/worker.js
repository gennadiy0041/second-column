import { createHands } from './hands.js';

const call = createHands();
let queue = Promise.resolve();
onmessage = (e) => {
  const { n, op, args, rules } = e.data;
  queue = queue.then(async () => {
    try { postMessage({ n, ok: await call(op, args, rules) }); } catch (err) { postMessage({ n, error: String(err?.message ?? err) }); }
  });
};
postMessage({ ready: true });
