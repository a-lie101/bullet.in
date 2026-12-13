// Builds the request pieces the app would send for each test case (segments, board, run context),
// following the user-message template in design/prompt-v1.md.
import fs from 'node:fs';

const dir = process.argv[2];
const casesFile = process.argv[3] ?? 'test-cases.json';
const outFile = process.argv[4] ?? 'cases-built.json';
const cases = JSON.parse(fs.readFileSync(`${dir}/${casesFile}`, 'utf8'));
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']; // ISO 1..7

const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
const isoDow = (d) => ((d.getUTCDay() + 6) % 7) + 1; // 1=Mon..7=Sun
const dayName = (d) => DAYS[isoDow(d) - 1];

function weekInfo(locale) {
  const loc = new Intl.Locale(locale);
  const w = typeof loc.getWeekInfo === 'function' ? loc.getWeekInfo() : loc.weekInfo;
  return w || { firstDay: 1, weekend: [6, 7] };
}

function dateOrder(locale) {
  const parts = new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(Date.UTC(2026, 11, 25)))
    .map((p) => p.type)
    .filter((t) => t === 'year' || t === 'month' || t === 'day');
  return parts.join('-');
}

function weekendBlock(from, weekend) {
  const inW = (d) => weekend.includes(isoDow(d));
  let start = from;
  if (inW(start)) {
    while (inW(addDays(start, -1))) start = addDays(start, -1);
  } else {
    while (!inW(start)) start = addDays(start, 1);
  }
  let end = start;
  while (inW(addDays(end, 1))) end = addDays(end, 1);
  return [start, end];
}

function runContext(c) {
  const m = c.notes.match(/Written \w{3} (\d{2}):(\d{2})/);
  const hh = m ? m[1] : '09';
  const mm = m ? m[2] : '30';
  const today = new Date(`${c.today}T00:00:00Z`);
  const w = weekInfo(c.locale);
  const lateNight = Number(hh) < 5;
  const offset = (isoDow(today) - w.firstDay + 7) % 7;
  const weekStart = addDays(today, -offset);
  const [we1s, we1e] = weekendBlock(today, w.weekend);
  const [we2s, we2e] = weekendBlock(addDays(we1e, 1), w.weekend);
  const y = today.getUTCFullYear();
  const mo = today.getUTCMonth();
  const eom = new Date(Date.UTC(y, mo + 1, 0));
  const eonm = new Date(Date.UTC(y, mo + 2, 0));
  const eoy = new Date(Date.UTC(y, 11, 31));
  const lines = [
    `late_night: ${lateNight ? 'yes' : 'no'}`,
    `week: starts ${DAYS[w.firstDay - 1]}; weekend ${w.weekend.map((d) => DAYS[d - 1]).join(' ')}`,
    `preferences: next_weekday unset; date_order ${dateOrder(c.locale)}, unconfirmed; late_night_tomorrow unset`,
    'named_ranges:',
    `  this_week: ${iso(weekStart)}..${iso(addDays(weekStart, 6))}`,
    `  next_week: ${iso(addDays(weekStart, 7))}..${iso(addDays(weekStart, 13))}`,
    `  this_weekend: ${iso(we1s)}..${iso(we1e)}`,
    `  next_weekend: ${iso(we2s)}..${iso(we2e)}`,
    `  end_of_month: ${iso(eom)}`,
    `  end_of_next_month: ${iso(eonm)}`,
    `  end_of_year: ${iso(eoy)}`,
    'calendar (date, weekday, days from today):',
  ];
  for (let n = -7; n <= 56; n++) {
    const d = addDays(today, n);
    lines.push(`  ${iso(d)} ${dayName(d)} ${n >= 0 ? '+' : ''}${n}${n === 0 ? ' today' : ''}`);
  }
  return [
    'Run context from bullet.in. These values come from the app, not from the dump.',
    `now: ${c.today} ${hh}:${mm} ${dayName(today)}`,
    `time_zone: ${c.timezone}`,
    `locale: ${c.locale}`,
    ...lines,
    'scope: all',
  ].join('\n');
}

const COL = { 'to do': 'todo', 'todo': 'todo', 'in progress': 'in_progress', 'in_progress': 'in_progress', 'blocked': 'blocked', 'done': 'done' };

function board(c) {
  const dues = {};
  for (const m of c.notes.matchAll(/\b(c\d+) due (?:\w{3} )?(\d{4}-\d{2}-\d{2})/g)) dues[m[1]] = m[2];
  const cards = c.board.map((b) => {
    const card = { id: b.alias, title: b.title, col: COL[b.column.toLowerCase()] ?? 'todo' };
    if (dues[b.alias]) card.due = dues[b.alias];
    if (b.source === 'github') {
      const gm = b.title.match(/^#(\d+)\s+(.*)$/);
      if (gm) {
        card.title = gm[2];
        card.gh = `acme-co/storefront#${gm[1]}`;
      }
    }
    return card;
  });
  return JSON.stringify({ board: { cards, labels: [] } });
}

const wordCount = (s, locale) =>
  [...new Intl.Segmenter(locale, { granularity: 'word' }).segment(s)].filter((x) => x.isWordLike).length;

function softSplit(text, locale) {
  if (wordCount(text, locale) <= 40) return [text];
  const re = /\s(?=(?:oh and|and|also|y|und|aur|then)\s)/gi;
  const points = [...text.matchAll(re)].map((m) => m.index);
  if (!points.length) return [text];
  const mid = text.length / 2;
  const at = points.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  return [...softSplit(text.slice(0, at).trim(), locale), ...softSplit(text.slice(at).trim(), locale)];
}

function segments(c) {
  const lines = c.dump.normalize('NFC').replace(/[​-‏‪-‮⁠-⁤﻿]/g, '').split(/\r?\n/);
  const out = [];
  let pasteFrom = Infinity;
  lines.forEach((line, i) => {
    const t = line.trim();
    if (!t) return;
    if (c.id === 'BD-09' && t.startsWith('Five questions')) pasteFrom = Math.min(pasteFrom, i);
    if (c.pasteFrom && t.startsWith(c.pasteFrom)) pasteFrom = Math.min(pasteFrom, i);
    const isPaste = i >= pasteFrom || (c.id === 'BD-15' && /^ERROR \d{4}-/.test(t)) || (c.pasteLine && new RegExp(c.pasteLine).test(t));
    const nextNonEmpty = lines.slice(i + 1).find((l) => l.trim());
    const heading = /:\s*$/.test(t) && nextNonEmpty !== undefined;
    const sentences = heading
      ? [t]
      : [...new Intl.Segmenter(c.locale, { granularity: 'sentence' }).segment(t)].map((s) => s.segment.trim()).filter(Boolean);
    for (const s of sentences) {
      for (const piece of softSplit(s, c.locale)) {
        const seg = { id: `s${out.length + 1}`, t: piece };
        if (heading) seg.h = true;
        if (isPaste) seg.p = true;
        out.push(seg);
      }
    }
  });
  return out;
}

const built = cases.map((c) => {
  const segs = segments(c);
  return {
    id: c.id,
    stratum: c.stratum,
    dump: c.dump,
    segments: segs,
    block1: board(c),
    block2: JSON.stringify({ dump: { segments: segs } }),
    runContext: runContext(c),
    mustInclude: c.mustInclude,
    mustNotInclude: c.mustNotInclude,
    expectedWellbeing: c.expectedWellbeing,
    notes: c.notes,
  };
});
fs.writeFileSync(`${dir}/${outFile}`, JSON.stringify(built, null, 1));
for (const b of built) console.log(b.id, b.segments.length, 'segments', b.block1.length, 'board chars');
// Per case: the run context's week lines, to eyeball weekends and week starts.
for (const b of built) console.log(b.id, b.runContext.split('\n').find((l) => l.startsWith('week:')));
