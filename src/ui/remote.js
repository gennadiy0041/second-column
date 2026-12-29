// The page's side of the worker. The functions look like the desk of the core, but each one gives a Promise.

import { createHands } from './hands.js';

// model: { embed(texts), drop() }, the language model of the page, or null when it is switched off (config.js)
export function createRemote(memory, model) {
  let worker = null;
  let own = null; // the same work in the page, when there is no worker
  let n = 0;
  let last = null;
  const open = new Map();

  function make() {
    if (own) return;
    try {
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    } catch { worker = null; own = createHands({ encoder: model }); return; }
    let ready = false;
    const mine = worker;
    worker.onmessage = ({ data }) => {
      if (data.ready) { ready = true; return; }
      if (data.ask) { model.embed(data.texts).then((vectors) => { if (mine === worker) mine.postMessage({ told: data.ask, vectors }); }, (e) => { if (mine === worker) mine.postMessage({ told: data.ask, error: e.message }); }); return; }
      const w = open.get(data.n);
      open.delete(data.n);
      if (data.error !== undefined) w?.no(new Error(data.error)); else w?.yes(data.ok);
    };
    worker.onerror = (e) => {
      if (mine !== worker) return;
      e.preventDefault?.();
      const jobs = [...open.values()];
      open.clear();
      worker.terminate();
      worker = null;
      if (!ready) { own = createHands({ encoder: model }); for (const j of jobs) own(j.op, j.args, memory.list()).then(j.yes, j.no); } else for (const j of jobs) j.no(new Error('The reader stopped.'));
    };
  }

  async function call(op, args) {
    if (!worker && !own) make();
    const rules = memory.list();
    const r = own ? await own(op, args, rules) : await new Promise((yes, no) => { open.set(++n, { yes, no, op, args }); worker.postMessage({ n, op, args, rules }); });
    for (const x of r.rules) memory.add(x);
    return r.value;
  }
  // The worker has the last state, so it is not copied back at each step.
  const mine = (state) => (state === last ? null : state);
  const keep = (state) => { last = state; return state; };

  return {
    read: (files) => call('read', { files }),
    start: async (files, left, goal) => keep(await call('start', { files, left, goal })),
    next: async (state) => { const r = await call('next', { state: mine(state) }); keep(r.state); return r; },
    answer: async (state, ...args) => keep(await call('act', { state: mine(state), how: 'answer', args })),
    approve: async (state, ...args) => keep(await call('act', { state: mine(state), how: 'approve', args })),
    dismiss: async (state, ...args) => keep(await call('act', { state: mine(state), how: 'dismiss', args })),
    output: (id) => call('output', { id }),
    // Work that nobody waits for any more is stopped, also when a file keeps the reader busy for long.
    drop() { model?.drop(); if (!open.size) return; open.clear(); worker?.terminate(); worker = null; last = null; },
  };
}
