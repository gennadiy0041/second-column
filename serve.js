// A small server for this folder: node serve.js [port]. The page needs one, because browsers do not load modules from file://.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const port = Number(process.argv[2]) || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.gz': 'application/gzip' };

// The page needs these and nothing else: not .git, not tests, not drafts.
const open = (path) => /^\/(?:index\.html|(?:src|demo|docs|model)\/.+|LICENSE)$/.test(path) && !/\/\./.test(path);

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const want = path === '/' ? '/index.html' : path;
    const file = resolve(join(root, want));
    if (!open(want) || !open(file.slice(root.length).split(sep).join('/')) || !file.startsWith(root + sep)) throw new Error('outside');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); }
});
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Try another one: node serve.js ${port + 1}` : `The server did not start: ${e.message}`);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => console.log(`Second Column: http://localhost:${port}/`));
