// Copies a single-threaded Stockfish WASM build from node_modules into public/engine
// and writes engine.json so the app knows which file to load.
import { existsSync, readdirSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';

const dirs = ['node_modules/stockfish/src', 'node_modules/stockfish/bin'];
const out = 'public/engine';
let found = null;

for (const dir of dirs) {
  if (!existsSync(dir)) continue;
  const js = readdirSync(dir)
    .filter((f) => f.endsWith('.js') && f.includes('single') && !f.includes('no-Worker'))
    .sort((a, b) => Number(b.includes('lite')) - Number(a.includes('lite')));
  if (js.length) { found = { dir, file: js[0] }; break; }
}

if (!found) {
  console.warn('[copy-engine] No single-threaded Stockfish build found; computer opponent disabled.');
  process.exit(0);
}

mkdirSync(out, { recursive: true });
const base = found.file.replace(/\.js$/, '');
for (const f of readdirSync(found.dir)) {
  if (f.startsWith(base)) copyFileSync(`${found.dir}/${f}`, `${out}/${f}`);
}
writeFileSync(`${out}/engine.json`, JSON.stringify({ file: found.file }));
console.log(`[copy-engine] Using ${found.file}`);
