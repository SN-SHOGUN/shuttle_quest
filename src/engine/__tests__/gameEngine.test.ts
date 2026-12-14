import { describe, expect, it } from 'vitest';
import { ECONOMY_CONFIG } from '../../config/economy';
import type { Day, GameState } from '../../types';
import {
  buyCheatMealToken,
  buyStreakShield,
  evaluateStreakAndShields,
  getStreakMultiplier,
  logExerciseSet,
  redeemCheatMealToken,
  toggleBadDayMode,
  toggleQuest,
} from '../gameEngine';

function makeTestDay(date: string, week = 1): Day {
  return {
    date,
    dayNumber: 1,
    week,
    phase: 'Foundation Cut',
    session: 'Upper A',
    quests: [
      { id: `${date}-ex-1`, date, type: 'exercise', label: 'Incline DB Press', detail: '3×8', coins: 10, done: false },
      { id: `${date}-ex-2`, date, type: 'exercise', label: 'Row', detail: '3×10', coins: 10, done: false },
      { id: `${date}-ex-3`, date, type: 'exercise', label: 'Lateral Raise', detail: '3×12', coins: 10, done: false },
      { id: `${date}-steps`, date, type: 'steps', label: 'Hit Steps', detail: '8-10k', coins: 30, done: false },
      { id: `${date}-food`, date, type: 'food', label: 'Hit Food', detail: '2300 kcal', coins: 60, done: false },
      { id: `${date}-weighin`, date, type: 'weighin', label: 'Weigh-In', detail: 'kg', coins: 10, done: false },
    ],
  };
}

function makeBaseState(days: Record<string, Day> = { '2026-12-14': makeTestDay('2026-12-14') }): GameState {
  return {
    version: 1,
    days,
    wallet: {
      coins: 0,
      lifetimeCoins: 0,
      streak: 0,
      shields: 0,
      inventory: ['theme-arcade-navy', 'outfit-starter-jersey', 'racket-carbon-lite', 'shuttle-nylon'],
      purchases: [],
      lastFreeShieldGrantDate: '2026-12-14',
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
      startDate: '2026-12-14',
      soundEnabled: true,
      sickOrInjuredPaused: false,
      minKcalTarget: ECONOMY_CONFIG.minKcalFloor,
      proteinTargetG: ECONOMY_CONFIG.defaultProteinG,
      waterTargetL: ECONOMY_CONFIG.defaultWaterL,
    },
    lastUpdatedAt: '2026-12-14T00:00:00Z',
  };
}

describe('gameEngine - coins, multipliers, chests & PRs', () => {
  it('applies streak multiplier tiers: 1.0, 1.1 at 3d, 1.25 at 7d, 1.5 at 14d+', () => {
    expect(getStreakMultiplier(0)).toBe(1.0);
    expect(getStreakMultiplier(2)).toBe(1.0);
    expect(getStreakMultiplier(3)).toBe(1.1);
    expect(getStreakMultiplier(7)).toBe(1.25);
    expect(getStreakMultiplier(14)).toBe(1.5);
    expect(getStreakMultiplier(30)).toBe(1.5);
  });

  it('awards exercise coins, session clear (+40), perfect day (+50), and chest reward', () => {
    let state = makeBaseState();
    const date = '2026-12-14';
    const rngCoins = () => 0.99; // forces coin chest reward

    // Complete 3 exercises -> session clear bonus on 3rd
    state = toggleQuest(state, date, `${date}-ex-1`, rngCoins).state;
    state = toggleQuest(state, date, `${date}-ex-2`, rngCoins).state;
    const sessionRes = toggleQuest(state, date, `${date}-ex-3`, rngCoins);
    expect(sessionRes.sessionCleared).toBe(true);
    expect(sessionRes.coinsEarned).toBe(10 + 40);

    // Complete remaining quests -> perfect day + chest
    state = toggleQuest(sessionRes.state, date, `${date}-steps`, rngCoins).state;
    state = toggleQuest(state, date, `${date}-food`, rngCoins).state;
    const finalRes = toggleQuest(state, date, `${date}-weighin`, rngCoins);

    expect(finalRes.perfectDay).toBe(true);
    expect(finalRes.chestReward).toBeDefined();
    expect(finalRes.state.wallet.streak).toBe(1);
    expect(finalRes.state.wallet.coins).toBeGreaterThanOrEqual(
      30 + 40 + 30 + 60 + 10 + 50 + ECONOMY_CONFIG.chestMinCoins
    );
  });

  it('awards +20 PR bonus when logging a new best top set', () => {
    const state = makeBaseState();
    const res1 = logExerciseSet(state, '2026-12-14', '2026-12-14-ex-1', 60, 8);
    expect(res1.isNewPR).toBe(true);
    expect(res1.prBonusCoins).toBe(20);

    const res2 = logExerciseSet(res1.state, '2026-12-14', '2026-12-14-ex-1', 55, 8);
    expect(res2.isNewPR).toBe(false);
    expect(res2.prBonusCoins).toBe(0);
  });

  it('Bad Day Mode completes full streak day with first 2 lifts + food quest', () => {
    let state = toggleBadDayMode(makeBaseState(), '2026-12-14');
    const rngCoins = () => 0.99;
    state = toggleQuest(state, '2026-12-14', '2026-12-14-ex-1', rngCoins).state;
    state = toggleQuest(state, '2026-12-14', '2026-12-14-ex-2', rngCoins).state;
    const res = toggleQuest(state, '2026-12-14', '2026-12-14-food', rngCoins);

    expect(res.perfectDay).toBe(true);
    expect(res.state.wallet.streak).toBe(1);
  });
});

describe('gameEngine - shields, forgiveness, and cheat meal weekly cap', () => {
  it('consumes a streak shield on missed day without losing coins or streak', () => {
    const state = makeBaseState();
    state.wallet.coins = 500;
    state.wallet.streak = 5;
    state.wallet.shields = 1;
    state.wallet.lastActiveDate = '2026-12-14';

    // Jump to 2026-12-16 (missed 2026-12-15)
    const evaluated = evaluateStreakAndShields(state, '2026-12-16');
    expect(evaluated.state.wallet.streak).toBe(5);
    expect(evaluated.state.wallet.shields).toBe(0);
    expect(evaluated.state.wallet.coins).toBe(500);
  });

  it('freezes streak when sick or injured pause is enabled', () => {
    const state = makeBaseState();
    state.wallet.streak = 6;
    state.wallet.lastActiveDate = '2026-12-14';
    state.settings.sickOrInjuredPaused = true;

    const evaluated = evaluateStreakAndShields(state, '2026-12-20');
    expect(evaluated.state.wallet.streak).toBe(6);
  });

  it('grants 1 free streak shield automatically every 7 days', () => {
    const state = makeBaseState();
    state.wallet.shields = 0;
    state.wallet.lastFreeShieldGrantDate = '2026-12-14';

    const evaluated = evaluateStreakAndShields(state, '2026-12-21');
    expect(evaluated.state.wallet.shields).toBe(1);
  });

  it('enforces max 1 streak shield held when buying from shop', () => {
    const state = makeBaseState();
    state.wallet.coins = 1000;
    const first = buyStreakShield(state, '2026-12-14');
    expect(first.ok).toBe(true);
    expect(first.state.wallet.shields).toBe(1);

    const second = buyStreakShield(first.state, '2026-12-14');
    expect(second.ok).toBe(false);
  });

  it('enforces 1 cheat meal token purchase/redemption per rolling 7 days', () => {
    const state = makeBaseState();
    state.wallet.coins = 3000;

    const buy1 = buyCheatMealToken(state, '2026-12-14');
    expect(buy1.ok).toBe(true);
    expect(buy1.state.wallet.coins).toBe(2000);

    // Redeem on 2026-12-15
    const redeem1 = redeemCheatMealToken(buy1.state, '2026-12-15', 'Pizza slice');
    expect(redeem1.ok).toBe(true);
    const foodQuest = redeem1.state.days['2026-12-15']?.quests.find((q) => q.type === 'food');
    expect(foodQuest).toBeUndefined(); // not in baseState, let's test on 2026-12-14

    // Try buying again 3 days later (within 7 days) -> blocked
    const buy2 = buyCheatMealToken(redeem1.state, '2026-12-18');
    expect(buy2.ok).toBe(false);

    // Try buying 7 days after redemption (2026-12-22) -> allowed
    const buy3 = buyCheatMealToken(redeem1.state, '2026-12-22');
    expect(buy3.ok).toBe(true);
  });
});
