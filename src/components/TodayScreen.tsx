import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BatteryLow,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Dumbbell,
  Footprints,
  Gift,
  HeartPulse,
  Scale,
  Sparkles,
  Trophy,
  Utensils,
  Ruler,
  ClipboardCheck,
} from 'lucide-react';
import { getActiveQuestsForDay, getLocalTodayIso, getStreakMultiplier } from '../engine/gameEngine';
import type { Day, GameState, Quest } from '../types';

interface TodayScreenProps {
  state: GameState;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onToggleQuest: (date: string, questId: string) => void;
  onLogSet: (date: string, questId: string, weightKg: number, reps: number) => void;
  onUpdateMeasurements: (
    date: string,
    m: { weightKg?: number; waistCm?: number; hipsCm?: number; photosTaken?: boolean }
  ) => void;
  onToggleBadDay: (date: string) => void;
  onRedeemCheat: (date: string, description: string) => void;
  onLogUnplannedMeal: (date: string, description: string) => void;
}

function getQuestIcon(type: Quest['type']) {
  switch (type) {
    case 'exercise':
      return Dumbbell;
    case 'steps':
      return Footprints;
    case 'food':
      return Utensils;
    case 'weighin':
      return Scale;
    case 'measure':
      return Ruler;
    case 'checkin':
      return ClipboardCheck;
  }
}

export function TodayScreen({
  state,
  selectedDate,
  onSelectDate,
  onToggleQuest,
  onLogSet,
  onUpdateMeasurements,
  onToggleBadDay,
  onRedeemCheat,
  onLogUnplannedMeal,
}: TodayScreenProps) {
  const dates = Object.keys(state.days).sort();
  const day: Day | undefined = state.days[selectedDate] ?? state.days[dates[0]];
  const todayIso = getLocalTodayIso();

  const [expandedSetId, setExpandedSetId] = useState<string | null>(null);
  const [setWeight, setSetWeight] = useState('');
  const [setReps, setSetReps] = useState('');
  const [popId, setPopId] = useState<string | null>(null);

  const [weightInput, setWeightInput] = useState('');
  const [waistInput, setWaistInput] = useState('');
  const [hipsInput, setHipsInput] = useState('');

  const [cheatModalOpen, setCheatModalOpen] = useState(false);
  const [cheatDesc, setCheatDesc] = useState('');
  const [offPlanModalOpen, setOffPlanModalOpen] = useState(false);
  const [offPlanDesc, setOffPlanDesc] = useState('');

  if (!day) {
    return (
      <div className="neon-card rounded-2xl p-6 text-center">
        <p className="font-display text-lg font-bold text-cyan-300">No Plan Loaded</p>
        <p className="mt-2 text-sm text-slate-400">
          Head to Settings to import your plan CSV or reset to the 9-week sample plan.
        </p>
      </div>
    );
  }

  const currentIdx = dates.indexOf(day.date);
  const prevDate = currentIdx > 0 ? dates[currentIdx - 1] : null;
  const nextDate = currentIdx < dates.length - 1 ? dates[currentIdx + 1] : null;

  const activeQuests = getActiveQuestsForDay(day);
  const completedCount = activeQuests.filter((q) => q.done).length;
  const progress = activeQuests.length > 0 ? completedCount / activeQuests.length : 0;
  const mult = getStreakMultiplier(state.wallet.streak);
  const hasLifting = day.quests.some((q) => q.type === 'exercise') && !/cardio/i.test(day.session);
  const hasCheatToken = state.wallet.inventory.includes('cheat-meal-token');

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress);

  const handleQuestTap = (q: Quest) => {
    if (!q.done) {
      setPopId(q.id);
      setTimeout(() => setPopId(null), 650);
    }
    onToggleQuest(day.date, q.id);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Sick / Injured Pause Banner */}
      {state.settings.sickOrInjuredPaused && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3.5 text-amber-200">
          <HeartPulse className="h-5 w-5 shrink-0 text-amber-400" />
          <div className="text-xs">
            <p className="font-bold">Recovery Pause Active</p>
            <p className="text-amber-300/80">Your streak is safely frozen. Unpause in Settings when ready.</p>
          </div>
        </div>
      )}

      {/* Day Header & Progress Ring */}
      <section className="neon-card rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!prevDate}
            onClick={() => prevDate && onSelectDate(prevDate)}
            aria-label="Previous day"
            className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-2 text-slate-300 disabled:opacity-30 hover:border-cyan-400/50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="text-center min-w-0 flex-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
              <span>Week {day.week}</span>
              <span>•</span>
              <span>{day.phase}</span>
              <span>•</span>
              <span>Day {day.dayNumber}/63</span>
            </div>
            <h1 className="font-display mt-0.5 text-xl font-bold text-white truncate">
              {day.session}
            </h1>
            <div className="mt-0.5 flex items-center justify-center gap-2 text-xs text-slate-400">
              <span>{day.date}</span>
              {day.date !== todayIso && state.days[todayIso] && (
                <button
                  type="button"
                  onClick={() => onSelectDate(todayIso)}
                  className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/30"
                >
                  Jump to Today
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!nextDate}
            onClick={() => nextDate && onSelectDate(nextDate)}
            aria-label="Next day"
            className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-2 text-slate-300 disabled:opacity-30 hover:border-cyan-400/50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="rgba(30, 41, 59, 0.9)"
                strokeWidth="6"
              />
              <motion.circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke={progress === 1 ? '#A3E635' : '#22D3EE'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                initial={false}
                animate={{ strokeDashoffset: ringOffset }}
                transition={{ duration: 0.4 }}
              />
            </svg>
            <span className="font-display absolute text-xs font-bold text-white tabular-nums">
              {completedCount}/{activeQuests.length}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            {day.effortCue && (
              <p className="text-xs leading-relaxed text-slate-300 line-clamp-3">
                {day.effortCue}
              </p>
            )}
            {day.targets?.raw && (
              <p className="mt-1 text-[11px] font-medium text-cyan-300/90">
                {day.targets.raw}
              </p>
            )}
          </div>
        </div>

        {/* Bad Day Mode Button */}
        {day.quests.some((q) => q.type === 'exercise') && (
          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onToggleBadDay(day.date)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                day.badDayMode
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-amber-400/40'
              }`}
            >
              <BatteryLow className="h-4 w-4 text-amber-400" />
              <span>{day.badDayMode ? 'Bad Day Mode: ON (2 Lifts + Food)' : 'Bad Day Mode'}</span>
            </button>
            <span className="text-[11px] text-slate-400">Counts as full streak day</span>
          </div>
        )}
      </section>

      {/* Lifting Safety Card */}
      {hasLifting && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>
            Sharp joint pain: stop the set. Chest pain, dizziness or fainting: stop and see a doctor.
          </p>
        </div>
      )}

      {/* Chest Opened Banner */}
      {day.chestOpened && day.chestReward && (
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex items-center justify-between rounded-2xl border border-lime-400/50 bg-lime-500/15 p-3.5 neon-glow-lime"
        >
          <div className="flex items-center gap-3">
            <Gift className="h-6 w-6 text-lime-300" />
            <div>
              <p className="font-display text-sm font-bold text-lime-200">Daily Chest Unlocked!</p>
              <p className="text-xs text-lime-300/90">{day.chestReward.label}</p>
            </div>
          </div>
          <Sparkles className="h-5 w-5 text-lime-300" />
        </motion.div>
      )}

      {/* Quest List */}
      <section className="space-y-2.5">
        {activeQuests.map((quest) => {
          const Icon = getQuestIcon(quest.type);
          const coinValue =
            quest.plannedCheat || quest.unplannedOffPlan
              ? 0
              : Math.round(quest.coins * mult);

          return (
            <div
              key={quest.id}
              className={`neon-card relative overflow-hidden rounded-2xl transition-all ${
                quest.done
                  ? 'border-lime-400/40 bg-lime-950/15'
                  : 'hover:border-cyan-400/40'
              }`}
            >
              <div className="flex items-center gap-3 p-3.5">
                <button
                  type="button"
                  onClick={() => handleQuestTap(quest)}
                  aria-label={`Complete ${quest.label}`}
                  className="flex flex-1 items-center gap-3 text-left min-w-0"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      quest.done
                        ? 'border-lime-400/50 bg-lime-500/20 text-lime-300'
                        : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p
                        className={`text-sm font-semibold truncate ${
                          quest.done ? 'text-slate-300 line-through decoration-lime-400/60' : 'text-white'
                        }`}
                      >
                        {quest.label}
                      </p>
                      {quest.isPR && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-fuchsia-500/20 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-300">
                          <Trophy className="h-3 w-3" /> PR
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate">{quest.detail}</p>
                    {quest.loggedWeightKg !== undefined && quest.loggedReps !== undefined && (
                      <p className="mt-0.5 text-[11px] font-medium text-cyan-300">
                        Logged: {quest.loggedWeightKg} kg × {quest.loggedReps} reps
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                        quest.done
                          ? 'bg-lime-500/20 text-lime-300'
                          : 'bg-slate-800 text-cyan-300'
                      }`}
                    >
                      +{coinValue}
                    </span>
                    {quest.done ? (
                      <CheckCircle2 className="h-6 w-6 text-lime-400" />
                    ) : (
                      <Circle className="h-6 w-6 text-slate-600" />
                    )}
                  </div>
                </button>
              </div>

              {/* Coin Pop Floating Animation */}
              <AnimatePresence>
                {popId === quest.id && coinValue > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.8 }}
                    animate={{ opacity: 1, y: -22, scale: 1.1 }}
                    exit={{ opacity: 0, y: -38 }}
                    transition={{ duration: 0.55 }}
                    className="pointer-events-none absolute right-10 top-3 font-display text-sm font-bold text-lime-300 drop-shadow-[0_0_8px_rgba(163,230,53,0.8)]"
                  >
                    +{coinValue} 🪙
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Optional Weight x Reps Logging for Exercises */}
              {quest.type === 'exercise' && (
                <div className="border-t border-slate-800/80 px-3.5 py-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSetId(expandedSetId === quest.id ? null : quest.id)
                    }
                    className="text-[11px] font-semibold text-cyan-300/90 hover:text-cyan-200"
                  >
                    {expandedSetId === quest.id ? 'Hide set log' : 'Log top set (weight × reps for +20 PR bonus)'}
                  </button>

                  {expandedSetId === quest.id && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const w = Number(setWeight);
                        const r = Number(setReps);
                        if (w > 0 && r > 0) {
                          onLogSet(day.date, quest.id, w, r);
                          setSetWeight('');
                          setSetReps('');
                          setExpandedSetId(null);
                        }
                      }}
                      className="mt-2 flex items-center gap-2"
                    >
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        placeholder="kg"
                        value={setWeight}
                        onChange={(e) => setSetWeight(e.target.value)}
                        className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        required
                      />
                      <span className="text-xs text-slate-400">×</span>
                      <input
                        type="number"
                        min="1"
                        placeholder="reps"
                        value={setReps}
                        onChange={(e) => setSetReps(e.target.value)}
                        className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        required
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                      >
                        Save
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Food Quest Extras: Cheat Token or Honest Off-Plan Log */}
              {quest.type === 'food' && !quest.done && (
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 px-3.5 py-2">
                  {hasCheatToken && (
                    <button
                      type="button"
                      onClick={() => setCheatModalOpen(true)}
                      className="rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 px-2.5 py-1 text-[11px] font-semibold text-fuchsia-300 hover:bg-fuchsia-500/25"
                    >
                      Redeem Cheat Token
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOffPlanModalOpen(true)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-slate-500"
                  >
                    Log Off-Plan Meal (No Penalty)
                  </button>
                </div>
              )}

              {/* Weigh-In / Measure Inline Inputs */}
              {(quest.type === 'weighin' || quest.type === 'measure') && (
                <div className="border-t border-slate-800/80 px-3.5 py-2">
                  {quest.type === 'weighin' ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const w = Number(weightInput);
                        if (w > 0) {
                          onUpdateMeasurements(day.date, { weightKg: w });
                          if (!quest.done) onToggleQuest(day.date, quest.id);
                          setWeightInput('');
                        }
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="number"
                        step="0.1"
                        min="30"
                        placeholder={
                          day.measurements?.weightKg
                            ? `${day.measurements.weightKg} kg`
                            : 'Morning weight (kg)'
                        }
                        value={weightInput}
                        onChange={(e) => setWeightInput(e.target.value)}
                        className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:bg-slate-700"
                      >
                        Log kg
                      </button>
                    </form>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const waist = waistInput ? Number(waistInput) : undefined;
                        const hips = hipsInput ? Number(hipsInput) : undefined;
                        onUpdateMeasurements(day.date, {
                          ...(waist ? { waistCm: waist } : {}),
                          ...(hips ? { hipsCm: hips } : {}),
                          photosTaken: true,
                        });
                        if (!quest.done) onToggleQuest(day.date, quest.id);
                      }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="number"
                        step="0.1"
                        placeholder={day.measurements?.waistCm ? `Waist ${day.measurements.waistCm}cm` : 'Waist (cm)'}
                        value={waistInput}
                        onChange={(e) => setWaistInput(e.target.value)}
                        className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white"
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder={day.measurements?.hipsCm ? `Hips ${day.measurements.hipsCm}cm` : 'Hips (cm)'}
                        value={hipsInput}
                        onChange={(e) => setHipsInput(e.target.value)}
                        className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-cyan-500 px-2.5 py-1 text-xs font-bold text-slate-950"
                      >
                        Save & Photos Done
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Redeem Cheat Meal Modal */}
      {cheatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="neon-card w-full max-w-sm rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-fuchsia-300">Redeem Cheat Meal Token</h2>
            <p className="mt-1 text-xs text-slate-400">
              Covers one planned meal (not a whole day). Marks today’s Food quest as planned cheat with 0 penalty.
            </p>
            <input
              type="text"
              placeholder="What & when? (e.g., Wood-fired pizza, Friday dinner)"
              value={cheatDesc}
              onChange={(e) => setCheatDesc(e.target.value)}
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-fuchsia-400 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCheatModalOpen(false)}
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cheatDesc.trim()) {
                    onRedeemCheat(day.date, cheatDesc.trim());
                    setCheatDesc('');
                    setCheatModalOpen(false);
                  }
                }}
                className="rounded-xl bg-fuchsia-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-fuchsia-400"
              >
                Redeem Token
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unplanned Off-Plan Meal Modal */}
      {offPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="neon-card w-full max-w-sm rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-cyan-300">Log Off-Plan Meal</h2>
            <p className="mt-1 text-xs text-slate-400">
              Honesty counts! No punishment and no coins lost — just 0 Food coins today.
            </p>
            <input
              type="text"
              placeholder="What happened? (e.g., Extra dessert at dinner)"
              value={offPlanDesc}
              onChange={(e) => setOffPlanDesc(e.target.value)}
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOffPlanModalOpen(false)}
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onLogUnplannedMeal(day.date, offPlanDesc.trim() || 'Off-plan meal');
                  setOffPlanDesc('');
                  setOffPlanModalOpen(false);
                }}
                className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                Log Honestly
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
