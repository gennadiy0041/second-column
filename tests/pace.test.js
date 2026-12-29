// The first minute: at normal speed the first question comes within about 12 seconds, and the clean folder ends within about 20.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDesk } from '../src/core/index.js';
import { pace } from '../src/ui/pace.js';
import { toneOf } from '../src/ui/log.js';
import { encoder } from './model.js';

const root = fileURLToPath(new URL('../demo/', import.meta.url));
const folder = (k) => { const dir = root + readdirSync(root).find((n) => n.startsWith(k + '-')); return readdirSync(dir).map((name) => ({ name, bytes: new Uint8Array(readFileSync(`${dir}/${name}`)) })); };

// The pauses until the first question or the end, without the time of the work itself
async function pauses(k, speed = 'normal') {
  const desk = openDesk({ files: folder(k), encoder });
  let s = desk.start(k === 'B' ? 'pay' : 'sign');
  const all = [];
  while (!s.done && !s.waiting) { const r = await desk.next(s); s = r.state; all.push({ ms: pace(r.event, s, toneOf(r.event, s), speed), tone: toneOf(r.event, s), type: r.event.type, tool: r.event.tool }); }
  return { all, sum: all.reduce((a, x) => a + x.ms, 0) / 1000 };
}

test('the first question or the end comes in time, and what matters stays longer', async () => {
  for (const [k, most] of [['A', 10.5], ['B', 10.5], ['C', 10.5], ['D', 17]]) {
    const r = await pauses(k);
    assert.ok(r.sum <= most && r.sum >= 5, `${k}: ${r.sum}`);
    const plain = r.all.filter((x) => ['look', 'act'].includes(x.type) && x.tone !== 'conflict' && x.tool !== 'pair the clauses with the language model');
    assert.ok(plain.every((x) => x.ms <= 400), k);
    for (const x of r.all) if (x.tone === 'conflict' || x.type === 'plan' || x.tool === 'pair the clauses with the language model') assert.ok(x.ms >= 900, `${k} ${x.type}`);
  }
});

test('fast is a quarter, and no pauses is zero', async () => {
  const [n, f, z] = [await pauses('B'), await pauses('B', 'fast'), await pauses('B', 'none')];
  assert.ok(Math.abs(f.sum - n.sum / 4) < 0.1 && z.sum === 0);
});
