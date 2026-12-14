import { useCallback, useEffect, useState } from 'react';
import { ECONOMY_CONFIG } from '../config/economy';
import {
  buyCheatMealToken,
  buyCosmeticItem,
  buyStreakShield,
  equipCosmeticItem,
  evaluateStreakAndShields,
  getLocalTodayIso,
  logExerciseSet,
  logUnplannedOffPlanMeal,
  redeemCheatMealToken,
  toggleBadDayMode,
  toggleQuest,
} from '../engine/gameEngine';
import type { ChestReward, Day, GameState } from '../types';
import { fireConfetti, playTone, triggerHaptic } from '../utils/feedback';
import { importGoogleFormsCsv } from '../utils/formsImporter';
import { parsePlanCsv, parsePlanXlsx, reanchorDays } from '../utils/planParser';
import {
  createInitialGameState,
  loadGameState,
  parseBackupJson,
  saveGameState,
} from '../utils/storage';

export interface ToastNotice {
  id: number;
  message: string;
  tone: 'cyan' | 'lime' | 'magenta' | 'amber';
}

export function useGameState() {
  const [state, setState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalTodayIso());
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [chestModal, setChestModal] = useState<ChestReward | null>(null);
  const [finaleModalOpen, setFinaleModalOpen] = useState(false);

  const showToast = useCallback(
    (message: string, tone: ToastNotice['tone'] = 'cyan') => {
      setToast({ id: Date.now(), message, tone });
    },
    []
  );

  useEffect(() => {
    let mounted = true;
    loadGameState().then((loaded) => {
      if (!mounted) return;
      const today = getLocalTodayIso();
      const evaluated = evaluateStreakAndShields(loaded, today);
      setState(evaluated.state);

      // Auto-select today if it's within the plan, otherwise clamp to first or last day
      const dates = Object.keys(evaluated.state.days).sort();
      if (dates.length > 0) {
        if (evaluated.state.days[today]) {
          setSelectedDate(today);
        } else if (today < dates[0]) {
          setSelectedDate(dates[0]);
        } else {
          setSelectedDate(dates[dates.length - 1]);
        }
      }

      if (evaluated.notice) {
        showToast(evaluated.notice, 'amber');
      }
      saveGameState(evaluated.state);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [showToast]);

  const commitState = useCallback((next: GameState) => {
    setState(next);
    saveGameState(next);
  }, []);

  const handleToggleQuest = useCallback(
    (date: string, questId: string) => {
      if (!state) return;
      const res = toggleQuest(state, date, questId);
      commitState(res.state);

      if (res.coinsEarned > 0) {
        triggerHaptic(18);
        playTone('coin', state.settings.soundEnabled);
      }

      if (res.sessionCleared) {
        triggerHaptic([20, 30, 35]);
        playTone('session', state.settings.soundEnabled);
        fireConfetti('session');
        showToast(`Session Cleared! +${ECONOMY_CONFIG.sessionClearBonus} bonus`, 'lime');
      }

      if (res.chestReward) {
        setTimeout(() => {
          playTone('chest', state.settings.soundEnabled);
          setChestModal(res.chestReward!);
        }, 320);
      }

      if (res.weeklyBossCleared) {
        showToast(`Weekly Boss Defeated! +${ECONOMY_CONFIG.weeklyBossBonus} coins!`, 'magenta');
      }

      if (res.finalBossCleared) {
        fireConfetti('finale');
        setFinaleModalOpen(true);
      }
    },
    [state, commitState, showToast]
  );

  const handleLogSet = useCallback(
    (date: string, questId: string, weightKg: number, reps: number) => {
      if (!state) return;
      const res = logExerciseSet(state, date, questId, weightKg, reps);
      commitState(res.state);
      if (res.isNewPR) {
        triggerHaptic([25, 25, 40]);
        playTone('pr', state.settings.soundEnabled);
        showToast(`NEW PR! +${res.prBonusCoins} bonus coins!`, 'magenta');
      } else {
        showToast('Set logged!', 'cyan');
      }
    },
    [state, commitState, showToast]
  );

  const handleUpdateMeasurements = useCallback(
    (
      date: string,
      measurements: { weightKg?: number; waistCm?: number; hipsCm?: number; photosTaken?: boolean }
    ) => {
      if (!state || !state.days[date]) return;
      const day = state.days[date];
      const next: GameState = {
        ...state,
        days: {
          ...state.days,
          [date]: {
            ...day,
            measurements: {
              ...day.measurements,
              ...measurements,
            },
          },
        },
        lastUpdatedAt: new Date().toISOString(),
      };
      commitState(next);
      showToast('Measurements saved!', 'lime');
    },
    [state, commitState, showToast]
  );

  const handleToggleBadDay = useCallback(
    (date: string) => {
      if (!state) return;
      const next = toggleBadDayMode(state, date);
      commitState(next);
      const active = next.days[date]?.badDayMode;
      showToast(
        active
          ? 'Bad Day Mode ON — First 2 lifts + Food = Full Streak Day!'
          : 'Full Day Mode restored.',
        'amber'
      );
    },
    [state, commitState, showToast]
  );

  const handleToggleSickPause = useCallback(() => {
    if (!state) return;
    const paused = !state.settings.sickOrInjuredPaused;
    const next: GameState = {
      ...state,
      settings: {
        ...state.settings,
        sickOrInjuredPaused: paused,
        sickOrInjuredSince: paused ? getLocalTodayIso() : undefined,
      },
      lastUpdatedAt: new Date().toISOString(),
    };
    commitState(next);
    showToast(
      paused ? 'Streak frozen for recovery. Rest up!' : 'Welcome back! Streak unfrozen.',
      'amber'
    );
  }, [state, commitState, showToast]);

  const handleBuyCheatToken = useCallback(() => {
    if (!state) return;
    const res = buyCheatMealToken(state, getLocalTodayIso());
    if (!res.ok) {
      showToast(res.error || 'Cannot buy token', 'amber');
      return;
    }
    playTone('shop', state.settings.soundEnabled);
    commitState(res.state);
    showToast('Cheat Meal Token added to Inventory!', 'magenta');
  }, [state, commitState, showToast]);

  const handleRedeemCheatToken = useCallback(
    (date: string, description: string) => {
      if (!state) return;
      const res = redeemCheatMealToken(state, date, description);
      if (!res.ok) {
        showToast(res.error || 'Cannot redeem token', 'amber');
        return;
      }
      playTone('shop', state.settings.soundEnabled);
      commitState(res.state);
      showToast('Planned cheat meal logged! Enjoy guilt-free.', 'magenta');
    },
    [state, commitState, showToast]
  );

  const handleLogUnplannedMeal = useCallback(
    (date: string, description: string) => {
      if (!state) return;
      const next = logUnplannedOffPlanMeal(state, date, description);
      commitState(next);
      showToast('Logged honestly — 0 penalty. Back on track next meal!', 'cyan');
    },
    [state, commitState, showToast]
  );

  const handleBuyShield = useCallback(() => {
    if (!state) return;
    const res = buyStreakShield(state, getLocalTodayIso());
    if (!res.ok) {
      showToast(res.error || 'Cannot buy shield', 'amber');
      return;
    }
    playTone('shop', state.settings.soundEnabled);
    commitState(res.state);
    showToast('Streak Shield equipped!', 'cyan');
  }, [state, commitState, showToast]);

  const handleBuyCosmetic = useCallback(
    (cosmeticId: string) => {
      if (!state) return;
      const res = buyCosmeticItem(state, cosmeticId, getLocalTodayIso());
      if (!res.ok) {
        showToast(res.error || 'Cannot buy item', 'amber');
        return;
      }
      playTone('shop', state.settings.soundEnabled);
      commitState(res.state);
      showToast('Cosmetic unlocked & equipped!', 'lime');
    },
    [state, commitState, showToast]
  );

  const handleEquipCosmetic = useCallback(
    (cosmeticId: string) => {
      if (!state) return;
      const next = equipCosmeticItem(state, cosmeticId);
      commitState(next);
      showToast('Equipped!', 'cyan');
    },
    [state, commitState, showToast]
  );

  const handleImportPlanFile = useCallback(
    async (file: File) => {
      if (!state) return;
      const ext = file.name.split('.').pop()?.toLowerCase();
      let daysList: Day[] = [];
      if (ext === 'xlsx' || ext === 'xls') {
        const buf = await file.arrayBuffer();
        daysList = parsePlanXlsx(buf, state.settings.startDate);
      } else {
        const text = await file.text();
        daysList = parsePlanCsv(text, state.settings.startDate);
      }

      if (daysList.length === 0) {
        showToast('No valid plan rows found in file.', 'amber');
        return;
      }

      const daysMap: Record<string, Day> = {};
      daysList.forEach((d) => {
        daysMap[d.date] = d;
      });

      const next: GameState = {
        ...state,
        days: daysMap,
        lastUpdatedAt: new Date().toISOString(),
      };
      commitState(next);
      setSelectedDate(daysList[0].date);
      showToast(`Imported ${daysList.length} days from ${file.name}!`, 'lime');
    },
    [state, commitState, showToast]
  );

  const handleImportFormsCsv = useCallback(
    async (file: File) => {
      if (!state) return;
      const text = await file.text();
      const summary = importGoogleFormsCsv(text, state.days);
      const next: GameState = {
        ...state,
        days: summary.updatedDays,
        lastUpdatedAt: new Date().toISOString(),
      };
      commitState(next);
      showToast(
        `Forms import: ${summary.matchedDays} days, ${summary.questsCompleted} quests marked done.`,
        'lime'
      );
    },
    [state, commitState, showToast]
  );

  const handleReanchorStartDate = useCallback(
    (newStartDate: string) => {
      if (!state || !/^\d{4}-\d{2}-\d{2}$/.test(newStartDate)) return;
      const reanchored = reanchorDays(state.days, newStartDate);
      const next: GameState = {
        ...state,
        days: reanchored,
        settings: {
          ...state.settings,
          startDate: newStartDate,
        },
        lastUpdatedAt: new Date().toISOString(),
      };
      commitState(next);
      const dates = Object.keys(reanchored).sort();
      if (dates.length > 0) setSelectedDate(dates[0]);
      showToast(`Plan re-anchored to start ${newStartDate}.`, 'cyan');
    },
    [state, commitState, showToast]
  );

  const handleToggleSound = useCallback(() => {
    if (!state) return;
    commitState({
      ...state,
      settings: {
        ...state.settings,
        soundEnabled: !state.settings.soundEnabled,
      },
    });
  }, [state, commitState]);

  const handleRestoreBackup = useCallback(
    async (file: File) => {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      commitState(parsed);
      showToast('Backup restored!', 'lime');
    },
    [commitState, showToast]
  );

  const handleResetToSample = useCallback(async () => {
    const resp = await fetch('./sample-plan.csv');
    const csvText = await resp.text();
    const daysList = parsePlanCsv(csvText, ECONOMY_CONFIG.defaultStartDate);
    const fresh = createInitialGameState(daysList);
    commitState(fresh);
    setSelectedDate(daysList[0]?.date ?? ECONOMY_CONFIG.defaultStartDate);
    showToast('Reset to 9-week sample plan!', 'cyan');
  }, [commitState, showToast]);

  return {
    state,
    loading,
    selectedDate,
    setSelectedDate,
    toast,
    setToast,
    chestModal,
    setChestModal,
    finaleModalOpen,
    setFinaleModalOpen,
    handleToggleQuest,
    handleLogSet,
    handleUpdateMeasurements,
    handleToggleBadDay,
    handleToggleSickPause,
    handleBuyCheatToken,
    handleRedeemCheatToken,
    handleLogUnplannedMeal,
    handleBuyShield,
    handleBuyCosmetic,
    handleEquipCosmetic,
    handleImportPlanFile,
    handleImportFormsCsv,
    handleReanchorStartDate,
    handleToggleSound,
    handleRestoreBackup,
    handleResetToSample,
  };
}
