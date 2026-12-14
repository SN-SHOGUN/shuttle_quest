import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parsePlanCsv, parseWhatToDo, reanchorDays } from '../planParser';
import { importGoogleFormsCsv } from '../formsImporter';
import type { Day } from '../../types';

describe('planParser', () => {
  it('imports sample-plan.csv into exactly 63 days from 2026-12-14 to 2027-02-14', () => {
    const csvPath = path.resolve(process.cwd(), 'public/sample-plan.csv');
    const csvText = fs.readFileSync(csvPath, 'utf8');
    const days = parsePlanCsv(csvText);

    expect(days).toHaveLength(63);
    expect(days[0].date).toBe('2026-12-14');
    expect(days[0].week).toBe(1);
    expect(days[0].isMeasureDay).toBe(true);

    expect(days[62].date).toBe('2027-02-14');
    expect(days[62].week).toBe(9);
    expect(days[62].isFinalRetest).toBe(true);
    expect(days[62].isWeeklyCheckDay).toBe(true);
  });

  it('parses multi-line What to do with effort cue, numbered exercises, and targets', () => {
    const sampleText = [
      'RPE 8 — full depth, brace hard',
      '1. Hack squat or leg press 2×6–10',
      '2. Romanian deadlift 2×6–10',
      'Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water',
    ].join('\n');

    const parsed = parseWhatToDo(sampleText);
    expect(parsed.effortCue).toBe('RPE 8 — full depth, brace hard');
    expect(parsed.exercises).toHaveLength(2);
    expect(parsed.exercises[0]).toEqual({
      label: 'Hack squat or leg press',
      setsReps: '2×6–10',
      raw: 'Hack squat or leg press 2×6–10',
    });
    expect(parsed.targets.kcal).toBe(2300);
    expect(parsed.targets.proteinG).toBe(170);
    expect(parsed.targets.waterL).toBe(3);
    expect(parsed.targets.steps).toBe('8–10k');
  });

  it('never allows calorie target below the safety floor (2300 kcal)', () => {
    const parsed = parseWhatToDo('Steps 8–10k | 1,400 kcal | 170 g protein | 3 L water');
    expect(parsed.targets.kcal).toBe(2300);
  });

  it('reanchors all 63 days when start date changes', () => {
    const csvPath = path.resolve(process.cwd(), 'public/sample-plan.csv');
    const days = parsePlanCsv(fs.readFileSync(csvPath, 'utf8'));
    const map: Record<string, Day> = {};
    days.forEach((d) => {
      map[d.date] = d;
    });

    const reanchored = reanchorDays(map, '2027-01-04');
    const keys = Object.keys(reanchored).sort();
    expect(keys).toHaveLength(63);
    expect(keys[0]).toBe('2027-01-04');
    expect(reanchored['2027-01-04'].quests[0].date).toBe('2027-01-04');
  });
});

describe('formsImporter', () => {
  it('imports Google Forms checkbox responses as past completions', () => {
    const csvPath = path.resolve(process.cwd(), 'public/sample-plan.csv');
    const days = parsePlanCsv(fs.readFileSync(csvPath, 'utf8'));
    const dayMap: Record<string, Day> = {};
    days.forEach((d) => {
      dayMap[d.date] = d;
    });

    const formsCsv = [
      'Timestamp,Completed Quests,Weight (kg),Waist (cm)',
      '2026-12-14 20:15:00,"Workout, Steps, Food, Weigh-in",82.4,86.5',
    ].join('\n');

    const res = importGoogleFormsCsv(formsCsv, dayMap);
    expect(res.matchedDays).toBe(1);
    expect(res.questsCompleted).toBeGreaterThanOrEqual(4);
    const dec14 = res.updatedDays['2026-12-14'];
    expect(dec14.measurements?.weightKg).toBe(82.4);
    expect(dec14.measurements?.waistCm).toBe(86.5);
    expect(dec14.quests.filter((q) => q.type === 'exercise').every((q) => q.done)).toBe(true);
    expect(dec14.quests.find((q) => q.type === 'food')?.done).toBe(true);
  });
});
