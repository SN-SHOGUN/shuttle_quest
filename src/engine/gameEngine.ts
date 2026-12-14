import { COSMETICS_CATALOG, ECONOMY_CONFIG, type RankTier } from '../config/economy';
import type {
  ChestReward,
  Day,
  GameState,
  Quest,
  Wallet,
} from '../types';

export interface ToggleQuestResult {
  state: GameState;
  coinsEarned: number;
  sessionCleared: boolean;
  perfectDay: boolean;
  chestReward?: ChestReward;
  weeklyBossCleared: boolean;
  finalBossCleared: boolean;
}

export function getLocalTodayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime();
  const b = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export function getStreakMultiplier(streak: number): number {
  for (const tier of ECONOMY_CONFIG.streakMultipliers) {
    if (streak >= tier.minDays) {
      return tier.multiplier;
    }
  }
  return 1.0;
}

export function getRankInfo(lifetimeCoins: number): {
  current: RankTier;
  next: RankTier | null;
  progressPct: number;
} {
  const ranks = ECONOMY_CONFIG.ranks;
  let current = ranks[0];
  let next: RankTier | null = ranks[1] ?? null;

  for (let i = 0; i < ranks.length; i++) {
    if (lifetimeCoins >= ranks[i].minLifetimeCoins) {
      current = ranks[i];
      next = ranks[i + 1] ?? null;
    }
  }

  if (!next) {
    return { current, next: null, progressPct: 100 };
  }

  const span = next.minLifetimeCoins - current.minLifetimeCoins;
  const gained = lifetimeCoins - current.minLifetimeCoins;
  const progressPct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  return { current, next, progressPct };
}

export function getActiveQuestsForDay(day: Day): Quest[] {
  if (!day.badDayMode) {
    return day.quests;
  }
  const exercises = day.quests
    .filter((q) => q.type === 'exercise')
    .slice(0, ECONOMY_CONFIG.badDayLiftCount);
  const food = day.quests.filter((q) => q.type === 'food');
  return [...exercises, ...food];
}

export function isDayComplete(day: Day): boolean {
  const active = getActiveQuestsForDay(day);
  return active.length > 0 && active.every((q) => q.done);
}

export function getWeekCompletionStats(
  days: Record<string, Day>,
  week: number
): { completed: number; total: number; ratio: number } {
  const weekDays = Object.values(days).filter((d) => d.week === week);
  let completed = 0;
  let total = 0;
  for (const d of weekDays) {
    const active = getActiveQuestsForDay(d);
    total += active.length;
    completed += active.filter((q) => q.done).length;
  }
  return {
    completed,
    total,
    ratio: total > 0 ? completed / total : 0,
  };
}

export function evaluateStreakAndShields(
  state: GameState,
  todayIso: string
): { state: GameState; notice?: string } {
  let wallet: Wallet = { ...state.wallet };
  let notice: string | undefined;

  // 1. Automatic free streak shield every 7 days
  const shieldAnchor = wallet.lastFreeShieldGrantDate || state.settings.startDate;
  if (shieldAnchor && diffDaysIso(shieldAnchor, todayIso) >= ECONOMY_CONFIG.freeShieldIntervalDays) {
    if (wallet.shields < ECONOMY_CONFIG.maxStreakShields) {
      wallet.shields += 1;
      notice = 'Free weekly Streak Shield granted!';
    }
    wallet.lastFreeShieldGrantDate = todayIso;
  }

  // 2. If paused due to sick/injured, streak is frozen
  if (state.settings.sickOrInjuredPaused) {
    return {
      state: { ...state, wallet },
      notice,
    };
  }

  // 3. Check missed days since lastActiveDate
  if (wallet.lastActiveDate && wallet.streak > 0) {
    const gap = diffDaysIso(wallet.lastActiveDate, todayIso);
    if (gap > 1) {
      if (wallet.shields > 0) {
        wallet.shields -= 1;
        // Advance lastActiveDate to yesterday so the shield covers the missed gap
        const yesterday = new Date(`${todayIso}T00:00:00Z`);
        yesterday.setUTCDate(yesterday.getUTCDate() - 1);
        wallet.lastActiveDate = yesterday.toISOString().slice(0, 10);
        notice = 'Streak Shield absorbed a missed day — streak saved!';
      } else {
        wallet.streak = 0;
        notice = 'Streak reset after a missed day — coins & levels stay safe!';
      }
    }
  }

  return {
    state: { ...state, wallet },
    notice,
  };
}

function rollChestReward(
  wallet: Wallet,
  rng: () => number = Math.random
): ChestReward {
  const unownedCosmetics = COSMETICS_CATALOG.filter(
    (c) => c.price > 0 && !wallet.inventory.includes(c.id)
  );

  if (unownedCosmetics.length > 0 && rng() < ECONOMY_CONFIG.chestCosmeticChance) {
    const idx = Math.floor(rng() * unownedCosmetics.length);
    const picked = unownedCosmetics[idx];
    return {
      type: 'cosmetic',
      cosmeticId: picked.id,
      label: `Unlocked ${picked.name}!`,
    };
  }

  const span = ECONOMY_CONFIG.chestMaxCoins - ECONOMY_CONFIG.chestMinCoins + 1;
  const amount = ECONOMY_CONFIG.chestMinCoins + Math.floor(rng() * span);
  return {
    type: 'coins',
    amount,
    label: `+${amount} Bonus Coins`,
  };
}

export function toggleQuest(
  state: GameState,
  date: string,
  questId: string,
  rng: () => number = Math.random
): ToggleQuestResult {
  const day = state.days[date];
  if (!day) {
    return {
      state,
      coinsEarned: 0,
      sessionCleared: false,
      perfectDay: false,
      weeklyBossCleared: false,
      finalBossCleared: false,
    };
  }

  const targetQuest = day.quests.find((q) => q.id === questId);
  if (!targetQuest) {
    return {
      state,
      coinsEarned: 0,
      sessionCleared: false,
      perfectDay: false,
      weeklyBossCleared: false,
      finalBossCleared: false,
    };
  }

  const nextDone = !targetQuest.done;
  const updatedQuests = day.quests.map((q) =>
    q.id === questId ? { ...q, done: nextDone } : q
  );
  let updatedDay: Day = { ...day, quests: updatedQuests };
  let wallet: Wallet = {
    ...state.wallet,
    inventory: [...state.wallet.inventory],
  };

  let coinsEarned = 0;
  let sessionCleared = false;
  let perfectDay = false;
  let chestReward: ChestReward | undefined;
  let weeklyBossCleared = false;
  let finalBossCleared = false;

  const mult = getStreakMultiplier(wallet.streak);

  if (nextDone) {
    // Planned cheat or unplanned off-plan meal gives 0 food coins
    const questCoins =
      targetQuest.plannedCheat || targetQuest.unplannedOffPlan
        ? 0
        : Math.round(targetQuest.coins * mult);

    coinsEarned += questCoins;

    // Check Session Clear bonus (all exercise quests done)
    const exerciseQuests = updatedQuests.filter((q) => q.type === 'exercise');
    if (
      exerciseQuests.length > 0 &&
      exerciseQuests.every((q) => q.done) &&
      !updatedDay.sessionClearBonusAwarded
    ) {
      coinsEarned += Math.round(ECONOMY_CONFIG.sessionClearBonus * mult);
      updatedDay.sessionClearBonusAwarded = true;
      sessionCleared = true;
    }

    // Check Perfect Day (all active quests done, respecting Bad Day Mode)
    const activeQuests = getActiveQuestsForDay(updatedDay);
    if (
      activeQuests.length > 0 &&
      activeQuests.every((q) => q.done) &&
      !updatedDay.perfectDayBonusAwarded
    ) {
      if (wallet.lastActiveDate !== date) {
        wallet.streak += 1;
        wallet.lastActiveDate = date;
      }
      coinsEarned += Math.round(ECONOMY_CONFIG.perfectDayBonus * mult);
      updatedDay.perfectDayBonusAwarded = true;
      perfectDay = true;

      if (!updatedDay.chestOpened) {
        chestReward = rollChestReward(wallet, rng);
        updatedDay.chestOpened = true;
        updatedDay.chestReward = chestReward;
        if (chestReward.type === 'coins' && chestReward.amount) {
          coinsEarned += chestReward.amount;
        } else if (chestReward.type === 'cosmetic' && chestReward.cosmeticId) {
          if (!wallet.inventory.includes(chestReward.cosmeticId)) {
            wallet.inventory.push(chestReward.cosmeticId);
          }
        }
      }
    }

    // Check Weekly Boss (Sunday check-in & >=80% week completion)
    const updatedDaysMap = { ...state.days, [date]: updatedDay };
    if (updatedDay.isWeeklyCheckDay && !updatedDay.weeklyBossAwarded) {
      const checkQuest = updatedQuests.find((q) => q.type === 'checkin');
      if (checkQuest?.done) {
        const weekStats = getWeekCompletionStats(updatedDaysMap, updatedDay.week);
        if (weekStats.ratio >= ECONOMY_CONFIG.weeklyBossThreshold) {
          coinsEarned += ECONOMY_CONFIG.weeklyBossBonus;
          updatedDay.weeklyBossAwarded = true;
          weeklyBossCleared = true;
        }
      }
    }

    // Check Final Boss (Day 63 retest)
    if (
      updatedDay.isFinalRetest &&
      isDayComplete(updatedDay) &&
      !updatedDay.finalBossAwarded
    ) {
      coinsEarned += ECONOMY_CONFIG.finalBossBonus;
      updatedDay.finalBossAwarded = true;
      finalBossCleared = true;
    }

    wallet.coins += coinsEarned;
    wallet.lifetimeCoins += coinsEarned;
  } else {
    // Unchecking a quest: deduct only its base quest coins (never penalize below 0)
    const refund =
      targetQuest.plannedCheat || targetQuest.unplannedOffPlan
        ? 0
        : Math.round(targetQuest.coins * mult);
    wallet.coins = Math.max(0, wallet.coins - refund);
    wallet.lifetimeCoins = Math.max(0, wallet.lifetimeCoins - refund);
  }

  return {
    state: {
      ...state,
      days: {
        ...state.days,
        [date]: updatedDay,
      },
      wallet,
      lastUpdatedAt: new Date().toISOString(),
    },
    coinsEarned,
    sessionCleared,
    perfectDay,
    chestReward,
    weeklyBossCleared,
    finalBossCleared,
  };
}

export function toggleBadDayMode(state: GameState, date: string): GameState {
  const day = state.days[date];
  if (!day) return state;
  return {
    ...state,
    days: {
      ...state.days,
      [date]: {
        ...day,
        badDayMode: !day.badDayMode,
      },
    },
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function logExerciseSet(
  state: GameState,
  date: string,
  questId: string,
  weightKg: number,
  reps: number
): { state: GameState; isNewPR: boolean; prBonusCoins: number } {
  const day = state.days[date];
  if (!day) return { state, isNewPR: false, prBonusCoins: 0 };

  const quest = day.quests.find((q) => q.id === questId);
  if (!quest) return { state, isNewPR: false, prBonusCoins: 0 };

  const exerciseKey = quest.label.trim().toLowerCase();
  const estimated1RM = reps > 1 ? Number((weightKg * (1 + reps / 30)).toFixed(2)) : weightKg;
  const existingPR = state.liftPRs[exerciseKey];
  const isNewPR = !existingPR || estimated1RM > existingPR.estimated1RM;

  let prBonusCoins = 0;
  let wallet = { ...state.wallet };
  const liftPRs = { ...state.liftPRs };

  if (isNewPR) {
    prBonusCoins = Math.round(ECONOMY_CONFIG.prBonus * getStreakMultiplier(wallet.streak));
    wallet.coins += prBonusCoins;
    wallet.lifetimeCoins += prBonusCoins;
    liftPRs[exerciseKey] = {
      exerciseKey,
      exerciseLabel: quest.label,
      weightKg,
      reps,
      estimated1RM,
      date,
    };
  }

  const updatedQuests = day.quests.map((q) =>
    q.id === questId
      ? {
          ...q,
          loggedWeightKg: weightKg,
          loggedReps: reps,
          isPR: q.isPR || isNewPR,
        }
      : q
  );

  return {
    state: {
      ...state,
      days: {
        ...state.days,
        [date]: {
          ...day,
          quests: updatedQuests,
        },
      },
      wallet,
      liftPRs,
      lastUpdatedAt: new Date().toISOString(),
    },
    isNewPR,
    prBonusCoins,
  };
}

export function getCheatMealCooldownStatus(
  state: GameState,
  nowDateIso: string
): { allowed: boolean; reason?: string; daysRemaining: number } {
  const hasTokenInInventory = state.wallet.inventory.includes('cheat-meal-token');

  const recentPurchase = state.wallet.purchases
    .filter((p) => p.itemId === 'cheat-meal-token')
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  const recentRedemption = [...state.cheatMealLogs].sort((a, b) =>
    b.date.localeCompare(a.date)
  )[0];

  const latestDate = [recentPurchase?.date, recentRedemption?.date]
    .filter((d): d is string => Boolean(d))
    .sort((a, b) => b.localeCompare(a))[0];

  if (latestDate) {
    const elapsed = diffDaysIso(latestDate, nowDateIso);
    if (elapsed < ECONOMY_CONFIG.cheatMealCooldownDays) {
      const daysRemaining = ECONOMY_CONFIG.cheatMealCooldownDays - elapsed;
      return {
        allowed: false,
        daysRemaining,
        reason: `Weekly cap: 1 cheat meal per ${ECONOMY_CONFIG.cheatMealCooldownDays} days (${daysRemaining}d left).`,
      };
    }
  }

  if (hasTokenInInventory) {
    return {
      allowed: false,
      daysRemaining: 0,
      reason: 'You already hold a Cheat Meal Token. Redeem it before buying another.',
    };
  }

  return { allowed: true, daysRemaining: 0 };
}

export function buyCheatMealToken(
  state: GameState,
  nowDateIso: string
): { ok: boolean; state: GameState; error?: string } {
  const cooldown = getCheatMealCooldownStatus(state, nowDateIso);
  if (!cooldown.allowed) {
    return { ok: false, state, error: cooldown.reason };
  }

  if (state.wallet.coins < ECONOMY_CONFIG.cheatMealTokenPrice) {
    return {
      ok: false,
      state,
      error: `Need ${ECONOMY_CONFIG.cheatMealTokenPrice} coins.`,
    };
  }

  const nowIso = new Date().toISOString();
  return {
    ok: true,
    state: {
      ...state,
      wallet: {
        ...state.wallet,
        coins: state.wallet.coins - ECONOMY_CONFIG.cheatMealTokenPrice,
        inventory: [...state.wallet.inventory, 'cheat-meal-token'],
        purchases: [
          ...state.wallet.purchases,
          {
            id: `pur-${Date.now()}`,
            itemId: 'cheat-meal-token',
            itemName: 'Cheat Meal Token',
            cost: ECONOMY_CONFIG.cheatMealTokenPrice,
            purchasedAt: nowIso,
            date: nowDateIso,
          },
        ],
      },
      lastUpdatedAt: nowIso,
    },
  };
}

export function redeemCheatMealToken(
  state: GameState,
  date: string,
  description: string
): { ok: boolean; state: GameState; error?: string } {
  const tokenIdx = state.wallet.inventory.indexOf('cheat-meal-token');
  if (tokenIdx === -1) {
    return { ok: false, state, error: 'No Cheat Meal Token in inventory.' };
  }

  const recentRedemption = [...state.cheatMealLogs].sort((a, b) =>
    b.date.localeCompare(a.date)
  )[0];
  if (recentRedemption) {
    const elapsed = diffDaysIso(recentRedemption.date, date);
    if (elapsed < ECONOMY_CONFIG.cheatMealCooldownDays) {
      return {
        ok: false,
        state,
        error: `Weekly cap: already redeemed a cheat meal ${elapsed}d ago.`,
      };
    }
  }

  const nextInventory = [...state.wallet.inventory];
  nextInventory.splice(tokenIdx, 1);

  const day = state.days[date];
  const updatedDays = { ...state.days };
  if (day) {
    updatedDays[date] = {
      ...day,
      quests: day.quests.map((q) =>
        q.type === 'food'
          ? {
              ...q,
              done: true,
              plannedCheat: true,
              detail: `Planned cheat meal: ${description}`,
            }
          : q
      ),
    };
  }

  const nowIso = new Date().toISOString();
  return {
    ok: true,
    state: {
      ...state,
      days: updatedDays,
      wallet: {
        ...state.wallet,
        inventory: nextInventory,
      },
      cheatMealLogs: [
        ...state.cheatMealLogs,
        {
          id: `cheat-${Date.now()}`,
          date,
          description,
          tokenId: 'cheat-meal-token',
          redeemedAt: nowIso,
        },
      ],
      lastUpdatedAt: nowIso,
    },
  };
}

export function logUnplannedOffPlanMeal(
  state: GameState,
  date: string,
  description: string
): GameState {
  const day = state.days[date];
  const updatedDays = { ...state.days };
  if (day) {
    updatedDays[date] = {
      ...day,
      quests: day.quests.map((q) =>
        q.type === 'food'
          ? {
              ...q,
              done: true,
              unplannedOffPlan: true,
              detail: `Logged off-plan meal: ${description} (0 coins, no penalty)`,
            }
          : q
      ),
    };
  }

  const nowIso = new Date().toISOString();
  return {
    ...state,
    days: updatedDays,
    unplannedMealLogs: [
      ...state.unplannedMealLogs,
      {
        id: `unplanned-${Date.now()}`,
        date,
        description,
        loggedAt: nowIso,
      },
    ],
    lastUpdatedAt: nowIso,
  };
}

export function buyStreakShield(
  state: GameState,
  nowDateIso: string
): { ok: boolean; state: GameState; error?: string } {
  if (state.wallet.shields >= ECONOMY_CONFIG.maxStreakShields) {
    return {
      ok: false,
      state,
      error: `Max ${ECONOMY_CONFIG.maxStreakShields} Streak Shield held at a time.`,
    };
  }
  if (state.wallet.coins < ECONOMY_CONFIG.streakShieldPrice) {
    return {
      ok: false,
      state,
      error: `Need ${ECONOMY_CONFIG.streakShieldPrice} coins.`,
    };
  }

  const nowIso = new Date().toISOString();
  return {
    ok: true,
    state: {
      ...state,
      wallet: {
        ...state.wallet,
        coins: state.wallet.coins - ECONOMY_CONFIG.streakShieldPrice,
        shields: state.wallet.shields + 1,
        purchases: [
          ...state.wallet.purchases,
          {
            id: `pur-${Date.now()}`,
            itemId: 'streak-shield',
            itemName: 'Streak Shield',
            cost: ECONOMY_CONFIG.streakShieldPrice,
            purchasedAt: nowIso,
            date: nowDateIso,
          },
        ],
      },
      lastUpdatedAt: nowIso,
    },
  };
}

export function buyCosmeticItem(
  state: GameState,
  cosmeticId: string,
  nowDateIso: string
): { ok: boolean; state: GameState; error?: string } {
  const item = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
  if (!item) return { ok: false, state, error: 'Item not found.' };
  if (state.wallet.inventory.includes(cosmeticId)) {
    return { ok: false, state, error: 'Already owned.' };
  }
  if (state.wallet.coins < item.price) {
    return { ok: false, state, error: `Need ${item.price} coins.` };
  }

  const nowIso = new Date().toISOString();
  return {
    ok: true,
    state: {
      ...state,
      wallet: {
        ...state.wallet,
        coins: state.wallet.coins - item.price,
        inventory: [...state.wallet.inventory, item.id],
        equipped: {
          ...state.wallet.equipped,
          [item.category]: item.id,
        },
        purchases: [
          ...state.wallet.purchases,
          {
            id: `pur-${Date.now()}`,
            itemId: item.id,
            itemName: item.name,
            cost: item.price,
            purchasedAt: nowIso,
            date: nowDateIso,
          },
        ],
      },
      lastUpdatedAt: nowIso,
    },
  };
}

export function equipCosmeticItem(state: GameState, cosmeticId: string): GameState {
  const item = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
  if (!item || !state.wallet.inventory.includes(cosmeticId)) return state;
  return {
    ...state,
    wallet: {
      ...state.wallet,
      equipped: {
        ...state.wallet.equipped,
        [item.category]: item.id,
      },
    },
    lastUpdatedAt: new Date().toISOString(),
  };
}
