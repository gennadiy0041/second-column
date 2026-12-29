// The page's side of the language model: loads it in the background, shows how far it is, and answers the agent.
// The agent waits for the model while the download moves. A person can go on without it.

import { $ } from './el.js';
import { createEncoder } from '../model/encoder.js';

const SIZE = 46; // MB, the three files in the folder "model"
const mb = (n) => (n / 1e6).toFixed(0);
export const LINES = { failed: 'The language model did not load.', stopped: 'The language model stopped.', skipped: 'You went on without the language model.' };

// On a very slow or a paid connection, or on a small device, the model is loaded when a paper needs it and not before.
// The browser only guesses the speed, and "3g" is often a good line with a slow answer, so that one loads early.
export function loadsEarly(nav = navigator) {
  const c = nav.connection ?? {};
  return !c.saveData && c.type !== 'cellular' && !/^(?:slow-)?2g$/.test(c.effectiveType ?? '') && !(nav.deviceMemory < 4);
}

export function createModel({ tell = () => {} } = {}) {
  const early = loadsEarly();
  const encoder = createEncoder({ onState: draw });
  let jobs = []; // { stop, read, all }: what the agent waits for
  let skip = false; // "Go on without it" holds for the whole run
  let late = 0;

  function draw(s = encoder.state) {
    const part = s.got ? `${mb(s.got)} of ${mb(s.all)} MB` : 'loading';
    $('model-line').textContent = `Language model: ${{ off: early ? 'loading' : `${SIZE} MB, loads when it is needed`, loading: part, starting: 'starting', ready: 'ready', failed: 'not loaded' }[s.phase]}`;
    $('model-line').dataset.phase = s.phase;
    const j = jobs[0];
    if (j) $('wait-say').textContent = s.phase === 'ready' ? `The language model reads the clauses${j.all ? `: ${j.read} of ${j.all}` : ''}.` : s.phase === 'starting' ? 'The agent waits for the language model. It starts now.' : `The agent waits for the language model${s.got ? `: ${part}` : ''}.`;
  }
  function box(on) {
    clearTimeout(late);
    if (!on) { $('wait').hidden = true; return; }
    const open = () => { if (!jobs.length) return; draw(); $('wait').hidden = false; tell('The agent waits for the language model. You can go on without it.'); };
    // A short piece of work needs no message.
    if (encoder.state.phase === 'ready') late = setTimeout(open, 900); else open();
  }
  const end = (j) => { jobs = jobs.filter((x) => x !== j); if (!jobs.length) box(false); };

  // texts -> vectors, for the step of the agent
  function embed(texts) {
    if (skip) return Promise.reject(new Error(LINES.skipped));
    return new Promise((resolve, reject) => {
      const j = { read: 0, all: 0, stop: (why) => { end(j); reject(new Error(why)); } };
      jobs.push(j);
      const work = encoder.embed(texts, { onProgress: (read, all) => { Object.assign(j, { read, all }); draw(); } });
      box(true);
      work.then((v) => { end(j); resolve(v); }, () => { end(j); reject(new Error(encoder.state.ms === null ? LINES.failed : LINES.stopped)); });
    });
  }

  $('skip-model').addEventListener('click', () => { skip = true; for (const j of [...jobs]) j.stop(LINES.skipped); });
  draw();
  return {
    embed,
    early() { if (early) encoder.start().catch(() => {}); },
    // The clauses of a folder that was opened: the model reads them while the person chooses the goal, so the agent waits less.
    // This is no reason to load the model on a slow or a paid connection, or to try again after a failure.
    ahead(texts) { if (encoder.state.phase !== 'failed' && (early || encoder.state.phase === 'ready')) encoder.ahead(texts); },
    // A new run asks again, also after a failure.
    fresh() { this.drop(); skip = false; if (encoder.state.phase === 'failed') encoder.start().catch(() => {}); },
    drop() { for (const j of [...jobs]) j.stop(LINES.stopped); },
    state: encoder.state,
  };
}
