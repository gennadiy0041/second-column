// The words of the four demo folders: questions, options, approvals and verdicts. demo-words.json keeps them, and switch.test.js
// compares. Written by "node tests/said.js" when somebody changes the words on purpose.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDesk } from '../src/core/index.js';
import { encoder } from './model.js';

const root = fileURLToPath(new URL('../demo/', import.meta.url));
export const FILE = fileURLToPath(new URL('./demo-words.json', import.meta.url));
// In folder A a person takes the English amount, 30%, and a letter for clause 4.3. In the others the first option.
const TAKE = { A: ['a', 'edit', 'letter'] };

export async function words() {
  const all = {};
  for (const [mode, model] of [['with the model', encoder], ['without the model', null]]) for (const k of 'ABCD') {
    const dir = root + readdirSync(root).find((n) => n.startsWith(`${k}-`));
    const desk = openDesk({ files: readdirSync(dir).map((name) => ({ name, bytes: new Uint8Array(readFileSync(`${dir}/${name}`)) })), now: '2027-01-03T10:00:00Z', encoder: model });
    const said = [];
    let n = 0;
    const s = await desk.run(desk.start('sign'), { decide: (st) => {
      const e = st.log.at(-1);
      if (st.waiting.type === 'fix') { const f = st.fixes.find((x) => x.id === st.waiting.id); said.push({ approve: e.title, type: f.type, changes: (f.edits ?? []).length }); return desk.approve(st, f.id, true); }
      const q = st.questions.find((x) => x.id === st.waiting.id);
      const o = TAKE[k] ? q.options.find((x) => x.id === TAKE[k][n]) : q.options[0];
      n++;
      said.push({ question: q.text, options: q.options.map((x) => `${x.id}: ${x.label}`), answer: o?.id });
      return desk.answer(st, q.id, o?.id);
    } });
    said.push({ verdict: s.sheet.verdictText, open: s.sheet.open.map((x) => x.title), files: s.outputs.map((x) => x.name) });
    all[`${k}, ${mode}`] = said;
  }
  return all;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(FILE, `${JSON.stringify(await words(), null, 1)}\n`);
