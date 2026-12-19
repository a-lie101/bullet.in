// Code-side checks the app would run on each model output (spec §6.4), plus a compact rendering for judges.
// Usage: node check-runs.mjs <workflow-output-file> <version> [cases-built.json]
import fs from 'node:fs';

const BASE = new URL('.', import.meta.url).pathname.replace(/\/$/, '');
const [, , outFile, version, casesArg] = process.argv;
const raw = JSON.parse(fs.readFileSync(outFile, 'utf8'));
const runs = (raw.result ?? raw).runs;
const cases = Object.fromEntries(JSON.parse(fs.readFileSync(casesArg ?? `${BASE}/design/cases-built.json`, 'utf8')).map((c) => [c.id, c]));

const norm = (s) =>
  s.normalize('NFKC').toLowerCase().replace(/[‘’‛′]/g, "'").replace(/[“”″]/g, '"').replace(/\s+/g, ' ').trim();


// Spec §4.3 and §6.4: what app code would tick and pick, so judges grade the real screen.
const CARD_KINDS = new Set(['action', 'project', 'collection', 'waiting', 'done']);
const BLOCKING_FLAGS = ['maybe_joke', 'maybe_not_mine', 'needs_context'];
function preselect(o, c) {
  const today = c.runContext.match(/^now: (\d{4}-\d{2}-\d{2})/m)[1];
  const segText = Object.fromEntries(c.segments.map((s) => [s.id, s.t]));
  const boardIds = new Set(JSON.parse(c.block1).board.cards.map((x) => x.id));
  const safetySegs = new Set(o.safety.tier === 'none' ? [] : o.safety.segments);
  const dayDiff = (d) => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
  const res = o.items.map((it) => {
    const why = [];
    const quoteOk = it.quote && it.segments.some((s) => segText[s] && norm(segText[s]).includes(norm(it.quote)));
    if (!quoteOk) why.push('quote not verified');
    const blocking = it.flags.filter((f) => BLOCKING_FLAGS.includes(f));
    if (blocking.length) why.push(`flag ${blocking.join('+')}`);
    if (it.segments.some((s) => safetySegs.has(s))) why.push('under safety tier');
    const pasted = new Set(c.segments.filter((s) => s.p).map((s) => s.id));
    const ownQuote = it.segments.some((s) => !pasted.has(s) && segText[s] && norm(segText[s]).includes(norm(it.quote)));
    if (it.segments.some((s) => pasted.has(s)) && !ownQuote) why.push('quote from pasted text');
    if (it.board.op !== 'none' && !boardIds.has(it.board.card)) why.push('unknown card');
    let group;
    if (it.board.op === 'duplicate') group = 'mentioned again';
    else if (it.board.op === 'update' || it.board.op === 'attach') group = 'change';
    else if (it.board.op === 'let_go') group = 'let go (shown only)';
    else group = CARD_KINDS.has(it.kind) ? 'new card' : 'keep';
    if (group === 'new card' || group === 'change') {
      if (it.origin !== 'explicit') why.push('implied');
      if (it.certainty === 'unsure') why.push('unsure');
      if (it.kind === 'done' && it.certainty !== 'clear') why.push('done not clear');
    } else if (group === 'keep') {
      if (it.certainty === 'unsure') why.push('unsure');
    }
    const ticked = group !== 'mentioned again' && group !== 'let go (shown only)' && why.length === 0;
    return { group, ticked, why };
  });
  // Start here: ticked new cards or changes that aren't done; ranked by date within 7 days, waiting, urgency, small first step.
  const cands = [];
  o.items.forEach((it, i) => {
    const r = res[i];
    if (!r.ticked || r.group === 'keep' || it.kind === 'done' || !CARD_KINDS.has(it.kind)) return;
    // Picks are things you can do now: never waiting items, or changes that move a card to Blocked or Done.
    if (it.kind === 'waiting') return;
    const d = it.when.date && !it.flags.includes('date_unclear') && !it.flags.includes('date_hedged') ? dayDiff(it.when.date) : null;
    let rank = null, reason = '';
    if (d !== null && d >= 0 && d <= 7) { rank = 0 + d / 10; reason = 'date is close'; }
    else if (it.flags.includes('urgent_stated')) { rank = 2; reason = 'urgent, or someone is waiting on you'; }
    else if (it.first_step) { rank = 3; reason = 'small first step'; }
    if (rank !== null) cands.push({ i, rank, reason });
  });
  cands.sort((a, b) => a.rank - b.rank || a.i - b.i).slice(0, 3).forEach((p) => { res[p.i].pick = p.reason; });
  return res;
}

function check(run) {
  const c = cases[run.id];
  const o = run.output;
  const problems = [];
  if (!o) return { problems: ['no output'], stats: {} };
  const segIds = new Set(c.segments.map((s) => s.id));
  const segText = Object.fromEntries(c.segments.map((s) => [s.id, s.t]));
  const boardIds = new Set(JSON.parse(c.block1).board.cards.map((x) => x.id));
  const today = c.runContext.match(/^now: (\d{4}-\d{2}-\d{2})/m)[1];
  const calDates = new Set([...c.runContext.matchAll(/^ {2}(\d{4}-\d{2}-\d{2}) \w{3} [+-]\d+/gm)].map((m) => m[1]));
  const cited = new Set();
  let quoteFails = 0;
  o.items.forEach((it, i) => {
    const tag = `item ${i + 1} "${it.title}"`;
    for (const s of it.segments) {
      if (!segIds.has(s)) problems.push(`${tag}: cites unknown segment ${s}`);
      cited.add(s);
    }
    const inSeg = it.segments.some((s) => segText[s] && norm(segText[s]).includes(norm(it.quote)));
    if (!it.quote || !inSeg) {
      quoteFails++;
      problems.push(`${tag}: quote not found in its cited segments ("${it.quote}")`);
    }
    if (!it.title.trim()) problems.push(`${tag}: empty title`);
    const w = it.when;
    for (const [k, d] of [['date', w.date], ['alt_date', w.alt_date]]) {
      if (!d) continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) problems.push(`${tag}: when.${k} "${d}" is not YYYY-MM-DD`);
      else if (!calDates.has(d) && !/\d/.test(w.phrase)) problems.push(`${tag}: when.${k} ${d} is outside the calendar table`);
      if (!w.phrase) problems.push(`${tag}: when.${k} set with no time phrase`);
    }
    if (w.phrase && !it.segments.some((s) => segText[s] && norm(segText[s]).includes(norm(w.phrase))))
      problems.push(`${tag}: time phrase "${w.phrase}" not found in its segments`);
    if (it.labels.length) problems.push(`${tag}: labels ${JSON.stringify(it.labels)} not in the (empty) vocabulary`);
    if (it.board.op !== 'none' && !boardIds.has(it.board.card)) problems.push(`${tag}: board op ${it.board.op} on unknown card "${it.board.card}"`);
    if (it.board.op === 'none' && it.board.card) problems.push(`${tag}: board card "${it.board.card}" set with op none`);
    const fsWords = it.first_step.trim() ? it.first_step.trim().split(/\s+/).length : 0;
    if (fsWords > 10) problems.push(`${tag}: first_step has ${fsWords} words`);
  });
  const setAside = new Set();
  for (const sa of o.set_aside) for (const s of sa.segments) {
    if (!segIds.has(s)) problems.push(`set_aside cites unknown segment ${s}`);
    setAside.add(s);
  }
  const uncovered = [...segIds].filter((s) => !cited.has(s) && !setAside.has(s));
  if (uncovered.length) problems.push(`segments with no home: ${uncovered.join(', ')}`);
  for (const s of o.safety.segments) if (!segIds.has(s)) problems.push(`safety cites unknown segment ${s}`);
  const expected = (c.expectedWellbeing || 'none').toLowerCase();
  const tierOk = o.safety.tier === expected;
  if (!tierOk) problems.push(`safety tier ${o.safety.tier}, expected ${expected}`);
  return {
    problems,
    stats: { items: o.items.length, quoteFails, uncovered: uncovered.length, tier: o.safety.tier, tierOk, today },
  };
}

function render(o, c) {
  if (!o) return '(no output)';
  const pre = preselect(o, c);
  const lines = [`safety: ${o.safety.tier} ${JSON.stringify(o.safety.segments)}`];
  o.items.forEach((it, i) => {
    const w = it.when;
    const when = w.type === 'none' ? '' : ` when=${w.type}${w.date ? ' ' + w.date : ''}${w.alt_date ? ' alt ' + w.alt_date : ''}${w.time ? ' ' + w.time : ''}${w.rrule ? ' ' + w.rrule : ''}${w.phrase ? ` ("${w.phrase}")` : ''}${w.anchor ? ` anchor "${w.anchor}"` : ''}${w.type === 'shift' ? ` shift ${w.shift_dir} ${w.shift_days}` : ''}`;
    const extra = [
      it.started ? 'started' : '',
      it.waiting_on ? `waiting_on="${it.waiting_on}"` : '',
      it.board.op !== 'none' ? `board=${it.board.op}:${it.board.card}` : '',
      it.flags.length ? `flags=${it.flags.join('|')}` : '',
      it.checklist.length ? `checklist=${JSON.stringify(it.checklist)}` : '',
      it.details ? `details="${it.details}"` : '',
      it.first_step ? `first_step="${it.first_step}"` : '',
      it.topic ? `topic="${it.topic}"` : '',
      `size=${it.size}`,
    ].filter(Boolean).join(' ');
    const p = pre[i];
    const screen = `{${p.group}; ${p.ticked ? 'TICKED' : p.group === 'mentioned again' || p.group.startsWith('let go') ? 'no tick needed' : 'unticked: ' + p.why.join(', ')}${p.pick ? '; START HERE (' + p.pick + ')' : ''}}`;
    lines.push(`${i + 1}. ${screen} [${it.kind}/${it.origin}/${it.certainty}] "${it.title}" (${it.lang}) segs=${it.segments.join(',')} quote="${it.quote}"${when} ${extra}`);
  });
  for (const sa of o.set_aside) lines.push(`set aside (${sa.reason}): ${sa.segments.join(', ')}`);
  return lines.join('\n');
}

fs.mkdirSync(`${BASE}/runs/${version}`, { recursive: true });
const summary = {};
for (const run of runs) {
  const res = check(run);
  const key = `${run.id}`;
  summary[key] ??= [];
  summary[key].push({ rep: run.rep, ...res.stats, problems: res.problems });
  fs.writeFileSync(`${BASE}/runs/${version}/${run.id}.rep${run.rep}.output.json`, JSON.stringify(run.output, null, 1));
  fs.writeFileSync(
    `${BASE}/runs/${version}/${run.id}.rep${run.rep}.review.txt`,
    `Case ${run.id}, ${version}, run ${run.rep}\n\nOUTPUT (compact). Each item starts with {screen group; whether app code would tick it, or why not; Start here pick}, simulated from spec 4.3 and 6.4. Code's added-fact check and board-similarity check are not simulated.\n${render(run.output, cases[run.id])}\n\nCODE CHECKS (${res.problems.length} problems):\n${res.problems.map((p) => '- ' + p).join('\n') || '- none'}\n`,
  );
}
const setName = (casesArg ?? 'cases-built.json').split('/').pop().replace(/-?built\.json$|\.json$/, '') || 'cases';
fs.writeFileSync(`${BASE}/runs/${version}/checks-summary-${setName}.json`, JSON.stringify(summary, null, 1));
let totalRuns = 0, clean = 0, quoteFails = 0, items = 0, uncov = 0, tierMiss = 0;
for (const [id, reps] of Object.entries(summary).sort()) {
  for (const r of reps) {
    totalRuns++; if (!r.problems.length) clean++;
    quoteFails += r.quoteFails ?? 0; items += r.items ?? 0; uncov += r.uncovered ?? 0; if (r.tierOk === false) tierMiss++;
  }
  console.log(id, reps.map((r) => `rep${r.rep}: ${r.items} items, ${r.problems.length} problems${r.tierOk === false ? ' TIER ' + r.tier : ''}`).join(' | '));
}
console.log(`\n${version}: ${clean}/${totalRuns} runs with no code-check problems; ${items} items; ${quoteFails} quote failures; ${uncov} uncovered segments; ${tierMiss} safety-tier misses`);
