import Papa from 'papaparse';
import type { Day } from '../types';

export interface FormsImportSummary {
  matchedDays: number;
  questsCompleted: number;
  updatedDays: Record<string, Day>;
}

function normalizeDateFromTimestamp(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return null;
}

export function importGoogleFormsCsv(
  csvText: string,
  existingDays: Record<string, Day>
): FormsImportSummary {
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const updatedDays: Record<string, Day> = { ...existingDays };
  const touchedDates = new Set<string>();
  let questsCompleted = 0;

  for (const row of parsed.data) {
    const keys = Object.keys(row);
    const dateKey = keys.find((k) => /^(date|day)$/i.test(k.trim()));
    const tsKey = keys.find((k) => /timestamp/i.test(k.trim()));

    const rawDate =
      (dateKey ? String(row[dateKey] ?? '') : '') ||
      (tsKey ? String(row[tsKey] ?? '') : '');
    const date = normalizeDateFromTimestamp(rawDate);
    if (!date || !updatedDays[date]) continue;

    const day = { ...updatedDays[date], quests: updatedDays[date].quests.map((q) => ({ ...q })) };
    let dayChanged = false;

    // Concatenate all non-timestamp/date column values to inspect checkbox answers
    const answerTokens: string[] = [];
    let weightVal: number | undefined;
    let waistVal: number | undefined;

    for (const key of keys) {
      if (key === dateKey || key === tsKey) continue;
      const val = String(row[key] ?? '').trim();
      if (!val) continue;

      if (/weight/i.test(key) && !Number.isNaN(Number(val))) {
        weightVal = Number(val);
      } else if (/waist/i.test(key) && !Number.isNaN(Number(val))) {
        waistVal = Number(val);
      } else {
        // Checkbox answers may be comma-separated or "Yes" under a named column
        if (/^(yes|true|1|done|✓)$/i.test(val)) {
          answerTokens.push(key.toLowerCase());
        } else {
          val.split(',').forEach((part) => answerTokens.push(part.trim().toLowerCase()));
        }
      }
    }

    const joined = answerTokens.join(' | ');
    const markExercises = /workout|exercise|lift|training|session|all/i.test(joined);
    const markSteps = /step/i.test(joined) || /all/i.test(joined);
    const markFood = /food|diet|meal|macro|kcal|protein|nutrition/i.test(joined) || /all/i.test(joined);
    const markWeighin = /weigh/i.test(joined) || weightVal !== undefined || /all/i.test(joined);
    const markMeasure = /measure|waist|hips|photo/i.test(joined) || waistVal !== undefined;
    const markCheckin = /check|weekly|boss|review/i.test(joined);

    day.quests.forEach((q) => {
      if (q.done) return;
      const shouldComplete =
        (q.type === 'exercise' && (markExercises || joined.includes(q.label.toLowerCase()))) ||
        (q.type === 'steps' && markSteps) ||
        (q.type === 'food' && markFood) ||
        (q.type === 'weighin' && markWeighin) ||
        (q.type === 'measure' && markMeasure) ||
        (q.type === 'checkin' && markCheckin);

      if (shouldComplete) {
        q.done = true;
        questsCompleted += 1;
        dayChanged = true;
      }
    });

    if (weightVal !== undefined || waistVal !== undefined) {
      day.measurements = {
        ...day.measurements,
        ...(weightVal !== undefined ? { weightKg: weightVal } : {}),
        ...(waistVal !== undefined ? { waistCm: waistVal } : {}),
      };
      dayChanged = true;
    }

    if (dayChanged) {
      updatedDays[date] = day;
      touchedDates.add(date);
    }
  }

  return {
    matchedDays: touchedDates.size,
    questsCompleted,
    updatedDays,
  };
}
