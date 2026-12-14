import localforage from 'localforage';
import { ECONOMY_CONFIG } from '../config/economy';
import type { Day, GameState } from '../types';
import { parsePlanCsv } from './planParser';

const STORAGE_KEY = 'shuttlequest_game_state_v1';

localforage.config({
  name: 'ShuttleQuestDB',
  storeName: 'game_state',
  description: 'Offline-first 9-week fitness RPG state',
});

export function createInitialGameState(daysList: Day[] = []): GameState {
  const days: Record<string, Day> = {};
  daysList.forEach((d) => {
    days[d.date] = d;
  });

  return {
    version: 1,
    days,
    wallet: {
      coins: 0,
      lifetimeCoins: 0,
      streak: 0,
      shields: 0,
      inventory: [
        'theme-arcade-navy',
        'outfit-starter-jersey',
        'racket-carbon-lite',
        'shuttle-nylon',
      ],
      purchases: [],
      lastFreeShieldGrantDate: ECONOMY_CONFIG.defaultStartDate,
      equipped: {
        theme: 'theme-arcade-navy',
        outfit: 'outfit-starter-jersey',
        racket: 'racket-carbon-lite',
        shuttle: 'shuttle-nylon',
        title: '',
      },
    },
    cheatMealLogs: [],
    unplannedMealLogs: [],
    liftPRs: {},
    settings: {
      startDate: ECONOMY_CONFIG.defaultStartDate,
      soundEnabled: true,
      sickOrInjuredPaused: false,
      minKcalTarget: ECONOMY_CONFIG.minKcalFloor,
      proteinTargetG: ECONOMY_CONFIG.defaultProteinG,
      waterTargetL: ECONOMY_CONFIG.defaultWaterL,
    },
    lastUpdatedAt: new Date().toISOString(),
  };
}

export async function loadGameState(): Promise<GameState> {
  const saved = await localforage.getItem<GameState>(STORAGE_KEY);
  if (saved && saved.days && Object.keys(saved.days).length > 0) {
    return saved;
  }

  // First-run: bootstrap from bundled sample-plan.csv so the app works immediately offline/online
  try {
    const resp = await fetch('./sample-plan.csv');
    if (resp.ok) {
      const csvText = await resp.text();
      const daysList = parsePlanCsv(csvText, ECONOMY_CONFIG.defaultStartDate);
      const initial = createInitialGameState(daysList);
      await saveGameState(initial);
      return initial;
    }
  } catch {
    // Fallback to empty state if offline before cache
  }

  return createInitialGameState([]);
}

export async function saveGameState(state: GameState): Promise<void> {
  await localforage.setItem(STORAGE_KEY, state);
}

export function exportBackupJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function parseBackupJson(jsonText: string): GameState {
  const parsed = JSON.parse(jsonText) as GameState;
  if (!parsed || typeof parsed !== 'object' || !parsed.days || !parsed.wallet) {
    throw new Error('Invalid ShuttleQuest backup JSON.');
  }
  return parsed;
}
