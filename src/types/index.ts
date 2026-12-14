export type QuestType =
  | 'exercise'
  | 'steps'
  | 'food'
  | 'weighin'
  | 'measure'
  | 'checkin';

export interface Quest {
  id: string;
  date: string; // YYYY-MM-DD
  type: QuestType;
  label: string;
  detail: string;
  coins: number;
  done: boolean;
  setsReps?: string;
  plannedCheat?: boolean;
  unplannedOffPlan?: boolean;
  loggedWeightKg?: number;
  loggedReps?: number;
  isPR?: boolean;
}

export interface DayTargets {
  steps?: string;
  kcal?: number;
  proteinG?: number;
  waterL?: number;
  raw?: string;
}

export interface ChestReward {
  type: 'coins' | 'cosmetic';
  amount?: number;
  cosmeticId?: string;
  label: string;
}

export interface DayMeasurements {
  weightKg?: number;
  waistCm?: number;
  hipsCm?: number;
  photosTaken?: boolean;
}

export interface Day {
  date: string; // YYYY-MM-DD
  dayNumber: number; // 1..63
  week: number; // 1..9
  phase: string;
  session: string;
  effortCue?: string;
  targets?: DayTargets;
  notes?: string;
  quests: Quest[];
  badDayMode?: boolean;
  chestOpened?: boolean;
  chestReward?: ChestReward;
  sessionClearBonusAwarded?: boolean;
  perfectDayBonusAwarded?: boolean;
  weeklyBossAwarded?: boolean;
  finalBossAwarded?: boolean;
  measurements?: DayMeasurements;
  isMeasureDay?: boolean;
  isWeeklyCheckDay?: boolean;
  isFinalRetest?: boolean;
}

export interface PurchaseRecord {
  id: string;
  itemId: string;
  itemName: string;
  cost: number;
  purchasedAt: string; // ISO timestamp
  date: string; // YYYY-MM-DD
}

export interface EquippedCosmetics {
  theme: string;
  outfit: string;
  racket: string;
  shuttle: string;
  title: string;
}

export interface Wallet {
  coins: number;
  lifetimeCoins: number;
  streak: number;
  shields: number;
  inventory: string[];
  purchases: PurchaseRecord[];
  lastActiveDate?: string;
  lastFreeShieldGrantDate?: string;
  equipped: EquippedCosmetics;
}

export interface CheatMealLog {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  tokenId: string;
  redeemedAt: string; // ISO timestamp
}

export interface UnplannedMealLog {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  loggedAt: string; // ISO timestamp
}

export interface LiftPR {
  exerciseKey: string;
  exerciseLabel: string;
  weightKg: number;
  reps: number;
  estimated1RM: number;
  date: string;
}

export interface AppSettings {
  startDate: string; // YYYY-MM-DD, default 2026-12-14
  soundEnabled: boolean;
  sickOrInjuredPaused: boolean;
  sickOrInjuredSince?: string;
  minKcalTarget: number;
  proteinTargetG: number;
  waterTargetL: number;
}

export interface GameState {
  version: number;
  days: Record<string, Day>; // keyed by YYYY-MM-DD
  wallet: Wallet;
  cheatMealLogs: CheatMealLog[];
  unplannedMealLogs: UnplannedMealLog[];
  liftPRs: Record<string, LiftPR>;
  settings: AppSettings;
  lastUpdatedAt: string;
}
