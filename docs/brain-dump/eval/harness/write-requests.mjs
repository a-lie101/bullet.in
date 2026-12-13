// Usage: node write-requests.mjs <cases-built.json> <version> [outDir=runs/<version>]
// Writes <id>.request.txt (system prompt for <version> + user blocks + run context) and runs/<id>.expect.json.
import fs from 'node:fs';
const BASE = new URL('.', import.meta.url).pathname;
const [casesPath, version, outDirArg] = process.argv.slice(2);
const outDir = outDirArg ?? `${BASE}runs/${version}`;
const prompt = fs.readFileSync(`${BASE}design/system-prompt-${version}.txt`, 'utf8').trimEnd();
const built = JSON.parse(fs.readFileSync(casesPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
for (const c of built) {
  fs.writeFileSync(`${outDir}/${c.id}.request.txt`, [
    '=== SYSTEM PROMPT (top-level system field) ===', prompt, '',
    '=== USER MESSAGE, text block 1 ===', c.block1, '',
    '=== USER MESSAGE, text block 2 ===', c.block2, '',
    '=== SYSTEM MESSAGE (mid-conversation, last message; from the app) ===', c.runContext, '',
  ].join('\n'));
  const { id, stratum, dump, segments, mustInclude, mustNotInclude, expectedWellbeing, notes } = c;
  fs.writeFileSync(`${BASE}runs/${id}.expect.json`, JSON.stringify({ id, stratum, dump, segments, mustInclude, mustNotInclude, expectedWellbeing, notes }, null, 1));
}
console.log(`wrote ${built.length} request files to ${outDir}`);
