// The language model for the page: { start, embed(texts) -> Promise<Float32Array[]>, close, state }. The work is done in a worker.
// Vectors are kept, so a text that comes again costs nothing.

const BATCH = 16;
const STILL = 20000; // ms without one new byte: the download does not move any more
const SILENT = 60000; // ms without an answer while a text is read

// make: starts the worker. It is given from outside in the tests.
export function createEncoder({ onState = () => {}, make = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), still = STILL, silent = SILENT } = {}) {
  const kept = new Map(); // text -> vector
  const open = new Map(); // id -> { todo, resolve, reject }
  let w = null;
  let ready = null;
  let next = 1;
  let clock = 0;
  let watch = () => {};
  const state = { phase: 'off', got: 0, all: 0, ms: null, why: null }; // phase: off, loading, starting, ready, failed
  const say = (x) => { Object.assign(state, x); onState(state); };
  const drop = (why) => { for (const o of open.values()) o.reject(new Error(why)); open.clear(); };

  // After a failure the next call tries again.
  function start() {
    if (ready) return ready;
    let stopped = null;
    const p = new Promise((resolve, reject) => {
      const stop = (why) => { clearTimeout(clock); w?.terminate(); w = null; ready = null; stopped = why; say({ phase: 'failed', why }); drop(why); reject(new Error(why)); };
      try { w = make(); } catch (e) { stop(String(e?.message ?? e)); return; }
      const mine = w;
      watch = () => {
        clearTimeout(clock);
        const load = ['loading', 'starting'].includes(state.phase);
        if (load || open.size) clock = setTimeout(() => stop(load ? 'the download stopped' : 'the model did not answer'), state.phase === 'loading' ? still : silent);
      };
      say({ phase: 'loading', got: 0, all: 0, why: null });
      watch();
      w.onerror = (e) => { e.preventDefault?.(); if (mine === w) stop(e.message || 'the worker did not start'); };
      w.onmessage = ({ data: m }) => {
        if (mine !== w) return;
        const o = open.get(m.id);
        if (m.type === 'load') say({ got: m.got, all: m.all, phase: m.got >= m.all ? 'starting' : 'loading' });
        else if (m.type === 'ready') { say({ phase: 'ready', ms: m.ms }); resolve(); }
        else if (m.type === 'error') { stop(m.why); return; }
        else if (m.type === 'vector') { if (o) kept.set(o.todo[m.i], m.v); }
        else if (m.type === 'done') { open.delete(m.id); o?.resolve(); }
        else if (m.type === 'failed') { open.delete(m.id); o?.reject(new Error(m.why)); }
        watch();
      };
    });
    p.catch(() => {});
    if (stopped === null) ready = p;
    return p;
  }

  // onProgress(done, all): how many of the texts are read
  async function embed(texts, { onProgress = () => {} } = {}) {
    const todo = [...new Set(texts)].filter((t) => !kept.has(t));
    if (todo.length) await start();
    for (let i = 0; i < todo.length; i += BATCH) {
      const part = todo.slice(i, i + BATCH);
      const id = next++;
      if (!w) throw new Error(state.why ?? 'the model was closed');
      await new Promise((resolve, reject) => { open.set(id, { todo: part, resolve, reject }); w.postMessage({ id, texts: part }); watch(); });
      onProgress(Math.min(todo.length, i + BATCH), todo.length);
    }
    return texts.map((t) => kept.get(t));
  }

  // Closes the worker and gives its memory back. The next call starts it again.
  function close() { clearTimeout(clock); w?.terminate(); w = null; ready = null; drop('the model was closed'); say({ phase: 'off', why: null }); }
  return { embed, start, close, state };
}
