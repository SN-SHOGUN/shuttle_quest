import fs from 'node:fs';
import path from 'node:path';

const START = new Date('2026-12-14T00:00:00Z');
const TOTAL_DAYS = 63;

function formatDate(d) {
  return d.toISOString().slice(0, 10);
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (s.includes('"') || s.includes(',') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

const TEMPLATES = {
  upperA: {
    session: 'Upper A — Push/Pull Power',
    cue: 'RPE 8 — controlled 2s eccentric, leave 1–2 reps in reserve',
    exercises: [
      '1. Incline dumbbell press 3×6–10',
      '2. Chest-supported row 3×8–12',
      '3. Overhead dumbbell press 2×8–10',
      '4. Lat pulldown (wide grip) 3×8–12',
      '5. Lateral raises 3×12–15',
    ],
    targets: 'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
  },
  lowerA: {
    session: 'Lower A — Quad Focus',
    cue: 'RPE 8 — full depth, brace hard before every rep',
    exercises: [
      '1. Hack squat or leg press 2×6–10',
      '2. Romanian deadlift 2×6–10',
      '3. Seated leg curl 3×10–12',
      '4. Walking lunges 2×10/leg',
      '5. Standing calf raise 3×12–15',
    ],
    targets: 'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
  },
  cardio: {
    session: 'Badminton / Zone 2 Cardio + Core',
    cue: 'RPE 6–7 — steady nasal/conversational pace, crisp footwork',
    exercises: [
      '1. Zone 2 incline walk or badminton footwork 35 min',
      '2. Hanging knee raises 3×12–15',
      '3. Pallof press 2×12/side',
    ],
    targets: 'Steps 10–12k | 2,300 kcal | 170 g protein | 3 L water',
  },
  upperB: {
    session: 'Upper B — Hypertrophy & Arms',
    cue: 'RPE 8–9 — chase clean mind-muscle connection',
    exercises: [
      '1. Flat barbell or machine press 3×8–10',
      '2. Single-arm cable row 3×10–12',
      '3. Cable flyes 2×12–15',
      '4. Face pulls 3×15',
      '5. EZ-bar curl 2×10–12',
      '6. Overhead triceps extension 2×10–12',
    ],
    targets: 'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
  },
  lowerB: {
    session: 'Lower B — Posterior Chain',
    cue: 'RPE 8 — hinge cleanly, zero lower-back rounding',
    exercises: [
      '1. Trap bar or RDL 3×6–8',
      '2. Bulgarian split squat 2×8–10/leg',
      '3. Leg extension 3×12–15',
      '4. Lying leg curl 2×10–12',
      '5. Seated calf raise 3×12–15',
    ],
    targets: 'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
  },
  rest: {
    session: 'Rest & Recovery',
    cue: 'Recovery focus — light walk, mobility, and hit protein',
    exercises: [],
    targets: 'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
  },
  sunday: {
    session: 'Rest + Weekly Check-in',
    cue: 'Sunday reset — review week, prep meals, log weekly check',
    exercises: [],
    targets: 'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
  },
  deloadUpper: {
    session: 'Deload Upper — Rest Camp',
    cue: 'RPE 6 — 60% working weights, crisp technique, recover joints',
    exercises: [
      '1. Incline dumbbell press 2×8',
      '2. Chest-supported row 2×10',
      '3. Lateral raises 2×12',
    ],
    targets: 'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
  },
  deloadLower: {
    session: 'Deload Lower — Rest Camp',
    cue: 'RPE 6 — light crisp reps, leave 4+ reps in reserve',
    exercises: [
      '1. Hack squat or leg press 2×8',
      '2. Romanian deadlift 2×8',
      '3. Standing calf raise 2×12',
    ],
    targets: 'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
  },
  retest: {
    session: 'Final Retest — Championship Day',
    cue: 'RPE 9.5 — warm up thoroughly and test 9-week benchmarks!',
    exercises: [
      '1. Incline dumbbell press (1RM/top set test) 1×5–8',
      '2. Hack squat or leg press (top set test) 1×6–10',
      '3. Chest-supported row (top set test) 1×8–10',
      '4. 2km shuttle/cardio benchmark 1×time trial',
    ],
    targets: 'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
  },
};

const rows = [
  ['Day', 'Session', 'Done', 'Steps', 'Food', 'What to do', 'Weight (kg)', 'Waist (cm)', 'Notes', 'Week', 'Phase'],
];

for (let i = 0; i < TOTAL_DAYS; i++) {
  const d = new Date(START.getTime() + i * 86400000);
  const dateStr = formatDate(d);
  const week = Math.floor(i / 7) + 1;
  const dow = i % 7; // 0=Mon .. 6=Sun

  let phase = 'Foundation Cut';
  if (week >= 3 && week <= 4) phase = 'Momentum Build';
  else if (week === 5) phase = 'Deload Camp';
  else if (week >= 6 && week <= 8) phase = 'Peak & Shred';
  else if (week === 9) phase = 'Final Boss & Retest';

  let tpl;
  if (i === TOTAL_DAYS - 1) {
    tpl = TEMPLATES.retest;
  } else if (week === 5) {
    if (dow === 0 || dow === 3) tpl = TEMPLATES.deloadUpper;
    else if (dow === 1 || dow === 4) tpl = TEMPLATES.deloadLower;
    else if (dow === 2) tpl = TEMPLATES.cardio;
    else if (dow === 6) tpl = TEMPLATES.sunday;
    else tpl = TEMPLATES.rest;
  } else {
    if (dow === 0) tpl = TEMPLATES.upperA;
    else if (dow === 1) tpl = TEMPLATES.lowerA;
    else if (dow === 2) tpl = TEMPLATES.cardio;
    else if (dow === 3) tpl = TEMPLATES.upperB;
    else if (dow === 4) tpl = TEMPLATES.lowerB;
    else if (dow === 5) tpl = TEMPLATES.rest;
    else tpl = TEMPLATES.sunday;
  }

  const isMeasureDay = i === 0 || i === 14 || i === 28 || i === 42 || i === 56 || i === 62;
  const notesParts = [];
  if (isMeasureDay) notesParts.push('Measure day: waist, hips & progress photos');
  if (dow === 6) notesParts.push('Weekly check');
  if (i === 62) notesParts.push('Final Retest');

  const whatToDoLines = [tpl.cue, ...tpl.exercises, tpl.targets].join('\n');

  rows.push([
    dateStr,
    tpl.session,
    '',
    '',
    '',
    whatToDoLines,
    '',
    '',
    notesParts.join(' | '),
    `Week ${week}`,
    phase,
  ]);
}

const csvContent = rows.map((r) => r.map(csvEscape).join(',')).join('\n') + '\n';
const outPath = path.resolve('public/sample-plan.csv');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, csvContent, 'utf8');
console.log(`Wrote ${rows.length - 1} days to ${outPath}`);
