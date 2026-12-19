// Usage: node make-blind.mjs <setName> <id,id,...> <versionA> <versionB> <reps>
// Copies each case's review files into runs/blind-<set>/<id>.<label>.txt with version info removed,
// in a per-case order that varies by case index; writes the key to runs/blind-<set>-key.json (not for judges).
import fs from 'node:fs';
const BASE = new URL('.', import.meta.url).pathname;
const [set, idsArg, vA, vB, repsArg] = process.argv.slice(2);
const ids = idsArg.split(','); const reps = Number(repsArg);
const LABELS = 'ABCDEFGH'.split('');
const dir = `${BASE}runs/blind-${set}`; fs.mkdirSync(dir, { recursive: true });
const key = {};
ids.forEach((id, idx) => {
  const runs = [];
  for (const v of [vA, vB]) for (let r = 1; r <= reps; r++) runs.push({ v, r });
  // deterministic shuffle: rotate by index, and reverse on odd indexes
  let order = runs.map((_, i) => runs[(i + idx) % runs.length]);
  if (idx % 2) order = order.reverse();
  key[id] = {};
  order.forEach((run, i) => {
    const src = fs.readFileSync(`${BASE}runs/${run.v}/${id}.rep${run.r}.review.txt`, 'utf8');
    const body = src.replace(/^Case [^\n]*\n/, `Case ${id}, run ${LABELS[i]}\n`);
    if (/\bv\d\b/.test(body.split('\n')[0])) throw new Error('version leaked');
    fs.writeFileSync(`${dir}/${id}.${LABELS[i]}.txt`, body);
    key[id][LABELS[i]] = `${run.v}.rep${run.r}`;
  });
});
fs.writeFileSync(`${BASE}runs/blind-${set}-key.json`, JSON.stringify(key, null, 1));
console.log(`wrote blind files for ${ids.length} cases to ${dir}`);
