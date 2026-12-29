// Packs the .wasm of onnxruntime-web 1.31.1 (npm package, folder dist). node pack_runtime.mjs <dist folder> <output folder>
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
const [, , dist, out] = process.argv;
copyFileSync(join(dist, 'ort.wasm.bundle.min.mjs'), join(out, 'ort.wasm.bundle.min.js')); // not changed, only the ending of the name: some servers do not know .mjs
writeFileSync(join(out, 'ort-wasm-simd-threaded.wasm.gz'), gzipSync(readFileSync(join(dist, 'ort-wasm-simd-threaded.wasm')), { level: 9 }));
