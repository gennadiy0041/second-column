import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../serve.js', import.meta.url));
const run = (port) => spawn(process.execPath, [FILE, String(port)], { stdio: ['ignore', 'pipe', 'pipe'] });

test('the local server gives the page and nothing else, and says when the port is in use', async () => {
  const port = 20000 + (process.pid % 20000);
  const a = run(port);
  try {
    await once(a.stdout, 'data');
    const status = async (p) => (await fetch(`http://127.0.0.1:${port}${p}`)).status;
    for (const p of ['/', '/index.html', '/src/ui/app.js', '/src/ui/worker.js', '/src/model/worker.js', '/model/tokenizer-en-ar.json.gz', '/demo/D-clean-folder/Purchasing%20rules.docx']) assert.equal(await status(p), 200, p);
    for (const p of ['/.git/config', '/pitch/PITCH.md', '/tests/folders.js', '/BRIEF.md', '/src/..%2f.git/config', '/src/']) assert.equal(await status(p), 404, p);
    const b = run(port);
    let said = '';
    b.stderr.on('data', (x) => { said += x; });
    const [code] = await once(b, 'close');
    assert.equal(code, 1);
    assert.match(said, /in use/);
    assert.doesNotMatch(said, /at Server/);
  } finally { a.kill(); await once(a, 'close'); }
});
