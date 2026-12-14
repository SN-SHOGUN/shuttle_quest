import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { ECONOMY_CONFIG } from '../config/economy';
import type { Day, DayTargets, Quest } from '../types';

export interface RawPlanRow {
  Day?: string;
  Session?: string;
  Done?: string;
  Steps?: string;
  Food?: string;
  'What to do'?: string;
  'Weight (kg)'?: string | number;
  'Waist (cm)'?: string | number;
  Notes?: string;
  Week?: string | number;
  Phase?: string;
  [key: string]: unknown;
}

function getField(row: Record<string, unknown>, target: string): string {
  const lower = target.toLowerCase();
  for (const key of Object.keys(row)) {
    if (key.trim().toLowerCase() === lower) {
      const val = row[key];
      return val === null || val === undefined ? '' : String(val).trim();
    }
  }
  return '';
}

function isTruthyCell(val: string): boolean {
  const v = val.trim().toLowerCase();
  return ['yes', 'y', 'true', '1', 'done', 'x', '✓', '✔'].includes(v);
}

function parseDateString(raw: string, index: number, baseStartDate: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  // Only parse explicit full dates with a 4-digit year; otherwise anchor sequentially from baseStartDate
  if (trimmed && /\d{4}/.test(trimmed) && !/^(day\s*)?\d+$/i.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getUTCFullYear();
      const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
      const d = String(parsed.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }
  return addDays(baseStartDate, index);
}

export function addDays(isoDate: string, daysToAdd: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + daysToAdd);
  return d.toISOString().slice(0, 10);
}

function parseTargetsLine(line: string): DayTargets {
  const stepsMatch = line.match(/steps\s*[:\-]?\s*([0-9.,–\-kK+]+)/i);
  const kcalMatch = line.match(/([0-9,]+)\s*kcal/i);
  const proteinMatch = line.match(/([0-9]+)\s*g\s*protein/i);
  const waterMatch = line.match(/([0-9.]+)\s*L\s*water/i);

  const rawKcal = kcalMatch ? Number(kcalMatch[1].replace(/,/g, '')) : ECONOMY_CONFIG.minKcalFloor;
  // Never allow calorie target below configured safety floor
  const safeKcal = Math.max(
    Number.isFinite(rawKcal) ? rawKcal : ECONOMY_CONFIG.minKcalFloor,
    ECONOMY_CONFIG.minKcalFloor
  );

  return {
    steps: stepsMatch ? stepsMatch[1].trim() : '8–10k',
    kcal: safeKcal,
    proteinG: proteinMatch ? Number(proteinMatch[1]) : ECONOMY_CONFIG.defaultProteinG,
    waterL: waterMatch ? Number(waterMatch[1]) : ECONOMY_CONFIG.defaultWaterL,
    raw: line.trim(),
  };
}

export interface ParsedExercise {
  label: string;
  setsReps: string;
  raw: string;
}

export function parseExerciseLine(line: string): ParsedExercise {
  const withoutNumber = line.replace(/^\d+[\.\)]\s*/, '').trim();
  // Match trailing sets×reps like "2×6–10", "3x12-15", "2×10/leg", "35 min", "1×time trial"
  const setsMatch = withoutNumber.match(
    /\s+(\d+\s*[×x]\s*(?:[\d–\-]+(?:\/\w+)?|time\s+trial)|\d+\s*min)$/i
  );
  if (setsMatch) {
    const setsReps = setsMatch[1].trim();
    const label = withoutNumber.slice(0, setsMatch.index).trim();
    return { label: label || withoutNumber, setsReps, raw: withoutNumber };
  }
  return { label: withoutNumber, setsReps: 'Complete', raw: withoutNumber };
}

export function parseWhatToDo(text: string): {
  effortCue: string;
  exercises: ParsedExercise[];
  targets: DayTargets;
} {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      effortCue: '',
      exercises: [],
      targets: {
        steps: '8–10k',
        kcal: ECONOMY_CONFIG.minKcalFloor,
        proteinG: ECONOMY_CONFIG.defaultProteinG,
        waterL: ECONOMY_CONFIG.defaultWaterL,
      },
    };
  }

  const cueLines: string[] = [];
  const exercises: ParsedExercise[] = [];
  let targets: DayTargets = {
    steps: '8–10k',
    kcal: ECONOMY_CONFIG.minKcalFloor,
    proteinG: ECONOMY_CONFIG.defaultProteinG,
    waterL: ECONOMY_CONFIG.defaultWaterL,
  };

  lines.forEach((line) => {
    const isNumbered = /^\d+[\.\)]\s+/.test(line);
    const isTargetLine =
      /kcal/i.test(line) || (/steps/i.test(line) && line.includes('|'));

    if (isTargetLine) {
      targets = parseTargetsLine(line);
    } else if (isNumbered) {
      exercises.push(parseExerciseLine(line));
    } else {
      cueLines.push(line);
    }
  });

  return { effortCue: cueLines.join(' '), exercises, targets };
}

export function rowsToDays(
  rows: Record<string, unknown>[],
  startDateOverride?: string
): Day[] {
  const baseStart = startDateOverride || ECONOMY_CONFIG.defaultStartDate;
  const nonEmptyRows = rows.filter((r) => {
    const day = getField(r, 'Day');
    const session = getField(r, 'Session');
    const whatToDo = getField(r, 'What to do');
    return Boolean(day || session || whatToDo);
  });

  return nonEmptyRows.map((row, index) => {
    const rawDay = getField(row, 'Day');
    const date = startDateOverride
      ? addDays(startDateOverride, index)
      : parseDateString(rawDay, index, baseStart);

    const session = getField(row, 'Session') || `Day ${index + 1}`;
    const doneAll = isTruthyCell(getField(row, 'Done'));
    const stepsDone = doneAll || isTruthyCell(getField(row, 'Steps'));
    const foodDone = doneAll || isTruthyCell(getField(row, 'Food'));

    const weightRaw = getField(row, 'Weight (kg)');
    const waistRaw = getField(row, 'Waist (cm)');
    const weightKg = weightRaw && !Number.isNaN(Number(weightRaw)) ? Number(weightRaw) : undefined;
    const waistCm = waistRaw && !Number.isNaN(Number(waistRaw)) ? Number(waistRaw) : undefined;

    const notes = getField(row, 'Notes');
    const weekRaw = getField(row, 'Week');
    const weekMatch = weekRaw.match(/\d+/);
    const week = weekMatch ? Number(weekMatch[0]) : Math.floor(index / 7) + 1;
    const phase = getField(row, 'Phase') || `Week ${week}`;
    const whatToDo = getField(row, 'What to do');

    const { effortCue, exercises, targets } = parseWhatToDo(whatToDo);

    const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday
    const isMeasureDay =
      /measure|waist,\s*hips|body scan/i.test(notes) ||
      /measure/i.test(session) ||
      /waist,\s*hips|measure day|body scan/i.test(whatToDo);
    const isWeeklyCheckDay =
      dayOfWeek === 0 || /weekly\s*check/i.test(notes) || /weekly\s*check/i.test(whatToDo);
    const isFinalRetest =
      index === nonEmptyRows.length - 1 || /retest/i.test(session) || /retest/i.test(notes);

    const quests: Quest[] = [];

    if (exercises.length > 0) {
      exercises.forEach((ex, exIdx) => {
        quests.push({
          id: `${date}-ex-${exIdx + 1}`,
          date,
          type: 'exercise',
          label: ex.label,
          detail: effortCue ? `${ex.setsReps} • ${effortCue}` : ex.setsReps,
          setsReps: ex.setsReps,
          coins: ECONOMY_CONFIG.exerciseCoins,
          done: doneAll,
        });
      });
    } else if (/cardio|retest/i.test(session)) {
      quests.push({
        id: `${date}-ex-1`,
        date,
        type: 'exercise',
        label: session,
        detail: effortCue || 'Complete today’s session',
        setsReps: 'Session',
        coins: ECONOMY_CONFIG.exerciseCoins,
        done: doneAll,
      });
    }

    quests.push({
      id: `${date}-steps`,
      date,
      type: 'steps',
      label: 'Hit Steps Target',
      detail: `${targets.steps ?? '8–10k'} steps`,
      coins: ECONOMY_CONFIG.stepsCoins,
      done: stepsDone,
    });

    quests.push({
      id: `${date}-food`,
      date,
      type: 'food',
      label: 'Hit Nutrition Target',
      detail: `${targets.kcal ?? ECONOMY_CONFIG.minKcalFloor} kcal • ${targets.proteinG ?? ECONOMY_CONFIG.defaultProteinG} g protein • ${targets.waterL ?? ECONOMY_CONFIG.defaultWaterL} L water`,
      coins: ECONOMY_CONFIG.foodCoins,
      done: foodDone,
    });

    quests.push({
      id: `${date}-weighin`,
      date,
      type: 'weighin',
      label: 'Morning Weigh-In',
      detail: 'Log morning weight (kg)',
      coins: ECONOMY_CONFIG.weighInCoins,
      done: doneAll || weightKg !== undefined,
    });

    if (isMeasureDay) {
      quests.push({
        id: `${date}-measure`,
        date,
        type: 'measure',
        label: 'Measure Day Check',
        detail: 'Log waist, hips & progress photos',
        coins: ECONOMY_CONFIG.measureCoins,
        done: doneAll || waistCm !== undefined,
      });
    }

    if (isWeeklyCheckDay) {
      quests.push({
        id: `${date}-checkin`,
        date,
        type: 'checkin',
        label: isFinalRetest ? 'Final Retest Check-In' : 'Weekly Boss Check-In',
        detail: isFinalRetest
          ? 'Complete 9-week retest & claim Finale reward!'
          : `Sunday review — +${ECONOMY_CONFIG.weeklyBossBonus} bonus if ≥80% week quests done`,
        coins: ECONOMY_CONFIG.checkInCoins,
        done: doneAll,
      });
    }

    return {
      date,
      dayNumber: index + 1,
      week,
      phase,
      session,
      effortCue,
      targets,
      notes: notes || undefined,
      quests,
      measurements:
        weightKg !== undefined || waistCm !== undefined
          ? { weightKg, waistCm }
          : undefined,
      isMeasureDay,
      isWeeklyCheckDay,
      isFinalRetest,
    };
  });
}

export function parsePlanCsv(csvText: string, startDateOverride?: string): Day[] {
  const result = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });
  return rowsToDays(result.data, startDateOverride);
}

export function parsePlanXlsx(buffer: ArrayBuffer, startDateOverride?: string): Day[] {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });
  return rowsToDays(rows, startDateOverride);
}

export function reanchorDays(days: Record<string, Day>, newStartDate: string): Record<string, Day> {
  const sorted = Object.values(days).sort((a, b) => a.dayNumber - b.dayNumber);
  const result: Record<string, Day> = {};
  sorted.forEach((day, idx) => {
    const newDate = addDays(newStartDate, idx);
    const updatedQuests = day.quests.map((q) => ({
      ...q,
      date: newDate,
      id: q.id.replace(/^\d{4}-\d{2}-\d{2}/, newDate),
    }));
    result[newDate] = {
      ...day,
      date: newDate,
      dayNumber: idx + 1,
      quests: updatedQuests,
    };
  });
  return result;
}
