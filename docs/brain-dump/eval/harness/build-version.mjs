// Usage: node build-version.mjs <fromVersion> <toVersion>
// Copies runs/<from>/*.request.txt to runs/<to>/, swapping in design/system-prompt-<to>.txt.
import fs from 'node:fs';
const BASE = new URL('.', import.meta.url).pathname;
const [from, to] = process.argv.slice(2);
const prompt = fs.readFileSync(`${BASE}design/system-prompt-${to}.txt`, 'utf8').trimEnd();
const HEAD = '=== SYSTEM PROMPT (top-level system field) ===\n';
const NEXT = '=== USER MESSAGE, text block 1 ===';
fs.mkdirSync(`${BASE}runs/${to}`, { recursive: true });
let n = 0;
for (const f of fs.readdirSync(`${BASE}runs/${from}`).filter((f) => f.endsWith('.request.txt'))) {
  const src = fs.readFileSync(`${BASE}runs/${from}/${f}`, 'utf8');
  const i = src.indexOf(NEXT);
  if (!src.startsWith(HEAD) || i < 0) throw new Error(`unexpected layout in ${f}`);
  fs.writeFileSync(`${BASE}runs/${to}/${f}`, `${HEAD}${prompt}\n\n${src.slice(i)}`);
  n++;
}
console.log(`wrote ${n} request files to runs/${to}`);
