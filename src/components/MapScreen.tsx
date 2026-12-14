import { Crown, Flame, Tent, Check, Lock } from 'lucide-react';
import { getActiveQuestsForDay, getLocalTodayIso, getWeekCompletionStats, isDayComplete } from '../engine/gameEngine';
import type { Day, GameState } from '../types';

interface MapScreenProps {
  state: GameState;
  selectedDate: string;
  onSelectDay: (date: string) => void;
}

export function MapScreen({ state, selectedDate, onSelectDay }: MapScreenProps) {
  const todayIso = getLocalTodayIso();
  const allDays = Object.values(state.days).sort((a, b) => a.dayNumber - b.dayNumber);

  const weeksMap = new Map<number, Day[]>();
  for (const d of allDays) {
    const list = weeksMap.get(d.week) ?? [];
    list.push(d);
    weeksMap.set(d.week, list);
  }
  const weeks = Array.from(weeksMap.entries()).sort((a, b) => a[0] - b[0]);

  return (
    <div className="space-y-4 pb-24">
      <div className="neon-card rounded-2xl p-4">
        <h1 className="font-display text-lg font-bold text-cyan-300">9-Week Campaign Map</h1>
        <p className="mt-1 text-xs text-slate-400">
          Tap any day node to jump to its quests. Clear ≥80% of a week’s quests to defeat the Sunday Weekly Boss (+100 🪙).
        </p>
      </div>

      {weeks.map(([weekNum, days]) => {
        const phase = days[0]?.phase ?? `Week ${weekNum}`;
        const isDeload = /deload/i.test(phase);
        const isFinalWorld = weekNum === 9;
        const stats = getWeekCompletionStats(state.days, weekNum);
        const pct = Math.round(stats.ratio * 100);

        return (
          <section
            key={weekNum}
            className={`neon-card rounded-2xl p-4 ${
              isDeload
                ? 'border-lime-400/40 bg-lime-950/15'
                : isFinalWorld
                  ? 'border-fuchsia-400/50 bg-fuchsia-950/20'
                  : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isDeload ? (
                  <Tent className="h-5 w-5 text-lime-300" />
                ) : isFinalWorld ? (
                  <Crown className="h-5 w-5 text-fuchsia-300" />
                ) : (
                  <Flame className="h-5 w-5 text-cyan-300" />
                )}
                <div>
                  <h2 className="font-display text-sm font-bold text-white">
                    World {weekNum}: {phase}
                    {isDeload && ' (Rest Camp)'}
                    {isFinalWorld && ' (Final Boss)'}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {stats.completed}/{stats.total} quests • {pct}% cleared
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  pct >= 80
                    ? 'bg-lime-500/20 text-lime-300 border border-lime-400/40'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {pct >= 80 ? 'Boss Cleared' : 'Boss: 80%'}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {days.map((d) => {
                const active = getActiveQuestsForDay(d);
                const doneCount = active.filter((q) => q.done).length;
                const complete = isDayComplete(d);
                const isFuture = d.date > todayIso;
                const isSelected = d.date === selectedDate;
                const isToday = d.date === todayIso;

                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => onSelectDay(d.date)}
                    title={`${d.date} — ${d.session}`}
                    className={`relative flex flex-col items-center justify-center rounded-xl border py-2 px-1 transition-all ${
                      isSelected
                        ? 'border-cyan-300 bg-cyan-500/25 ring-2 ring-cyan-400/40'
                        : complete
                          ? 'border-lime-400/50 bg-lime-500/20 text-lime-200'
                          : doneCount > 0
                            ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                            : 'border-slate-700/80 bg-slate-900/70 text-slate-300'
                    } ${isFuture ? 'opacity-45' : 'opacity-100'}`}
                  >
                    <span className="font-display text-xs font-bold tabular-nums">
                      D{d.dayNumber}
                    </span>
                    <span className="mt-0.5 text-[9px] text-slate-400 truncate max-w-full">
                      {d.session.split(' ')[0]}
                    </span>
                    <div className="mt-1">
                      {complete ? (
                        <Check className="h-3.5 w-3.5 text-lime-300" />
                      ) : isFuture ? (
                        <Lock className="h-3 w-3 text-slate-500" />
                      ) : (
                        <span className="text-[9px] tabular-nums text-slate-400">
                          {doneCount}/{active.length}
                        </span>
                      )}
                    </div>
                    {isToday && (
                      <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-fuchsia-400 shadow-[0_0_8px_#e879f9]" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
