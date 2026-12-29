// The work with the files: reading and every step of the agent. It runs in a worker (worker.js), so the page does not stop
// on a large file. When a browser gives no worker, the page calls the same functions itself.
//
// call(op, args) -> { value, rules }   rules: the rules that this call has added

import { openDesk, readFile, createMemory } from '../core/index.js';
import { textsAhead } from '../core/pairing.js';

// encoder: the language model of the page, { embed(texts) }. It stands in the page, so a new folder does not load it again.
export function createHands({ encoder = null } = {}) {
  let desk = null;
  let last = null; // the state that was sent to the page. The page sends null when it still has the same one.
  // The rules live in the page. Each call brings them and takes back the new ones.
  let rules = createMemory();
  const memory = { list: () => rules.list(), add: (r) => rules.add(r), remove: (id) => rules.remove(id), clear: () => rules.clear() };

  const ops = {
    async read({ files }) {
      const names = Object.values(openDesk({ files }).start('sign').files).map((f) => f.name); // the desk gives two files with one name different names
      const docs = [];
      for (let i = 0; i < files.length; i++) docs.push(await readFile({ name: names[i], bytes: files[i].bytes }));
      return { names, docs, ahead: encoder ? docs.flatMap(textsAhead) : [] };
    },
    start({ files, left, goal }) {
      desk = openDesk({ files, left, memory, encoder });
      return (last = desk.start(goal));
    },
    async next({ state }) {
      const r = await desk.next(state ?? last);
      last = r.state;
      return r;
    },
    act({ state, how, args }) { return (last = desk[how](state ?? last, ...args)); },
    output({ id }) { return desk?.output(id) ?? null; },
  };
  return async function call(op, args, known = []) {
    let json = JSON.stringify(known);
    rules = createMemory({ getItem: () => json, setItem: (_, v) => { json = v; } });
    const value = await ops[op](args);
    return { value, rules: rules.list().filter((r) => !known.some((k) => k.id === r.id)) };
  };
}
