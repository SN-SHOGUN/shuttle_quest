import { Trophy, TrendingDown, Grid } from 'lucide-react';
import { getActiveQuestsForDay } from '../engine/gameEngine';
import type { GameState } from '../types';

interface StatsScreenProps {
  state: GameState;
}

interface MetricPoint {
  date: string;
  value: number;
}

function MetricSparkChart({
  title,
  unit,
  points,
  stroke,
}: {
  title: string;
  unit: string;
  points: MetricPoint[];
  stroke: string;
}) {
  if (points.length === 0) {
    return (
      <div className="neon-card rounded-2xl p-4">
        <h3 className="font-display text-sm font-bold text-white">{title}</h3>
        <p className="mt-2 text-xs text-slate-400">
          No {title.toLowerCase()} entries logged yet. Log them on the Today screen!
        </p>
      </div>
    );
  }

  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal || 1;

  const width = 300;
  const height = 90;
  const pad = 10;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : pad + (idx / (points.length - 1)) * (width - pad * 2);
    const y = height - pad - ((p.value - minVal) / span) * (height - pad * 2);
    return { x, y, ...p };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const latest = points[points.length - 1].value;
  const first = points[0].value;
  const delta = Number((latest - first).toFixed(1));

  return (
    <div className="neon-card rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
          <TrendingDown className="h-4 w-4 text-cyan-300" /> {title}
        </h3>
        <div className="text-right text-xs tabular-nums">
          <span className="font-bold text-white">
            {latest} {unit}
          </span>
          <span className={`ml-2 ${delta <= 0 ? 'text-lime-300' : 'text-amber-300'}`}>
            ({delta > 0 ? `+${delta}` : delta} {unit})
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 h-24 w-full overflow-visible">
        <polyline
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {coords.map((c) => (
          <circle key={c.date} cx={c.x} cy={c.y} r="3.5" fill={stroke} />
        ))}
      </svg>

      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        <span>{points[0].date}</span>
        <span>{points[points.length - 1].date}</span>
      </div>
    </div>
  );
}

export function StatsScreen({ state }: StatsScreenProps) {
  const days = Object.values(state.days).sort((a, b) => a.dayNumber - b.dayNumber);

  const weightPoints: MetricPoint[] = days
    .filter((d) => d.measurements?.weightKg !== undefined)
    .map((d) => ({ date: d.date, value: d.measurements!.weightKg! }));

  const waistPoints: MetricPoint[] = days
    .filter((d) => d.measurements?.waistCm !== undefined)
    .map((d) => ({ date: d.date, value: d.measurements!.waistCm! }));

  const prs = Object.values(state.liftPRs).sort((a, b) => b.estimated1RM - a.estimated1RM);

  const liftLogs = days.flatMap((d) =>
    d.quests
      .filter((q) => q.type === 'exercise' && q.loggedWeightKg !== undefined)
      .map((q) => ({
        date: d.date,
        label: q.label,
        weightKg: q.loggedWeightKg!,
        reps: q.loggedReps ?? 0,
        isPR: Boolean(q.isPR),
      }))
  );

  return (
    <div className="space-y-4 pb-24">
      <MetricSparkChart
        title="Weight Trend"
        unit="kg"
        points={weightPoints}
        stroke="#22D3EE"
      />

      <MetricSparkChart
        title="Waist Trend"
        unit="cm"
        points={waistPoints}
        stroke="#E879F9"
      />

      {/* 63-Day Completion Heatmap */}
      <section className="neon-card rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
            <Grid className="h-4 w-4 text-lime-300" /> 63-Day Completion Heatmap
          </h3>
          <span className="text-[11px] text-slate-400">9 weeks × 7 days</span>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const active = getActiveQuestsForDay(d);
            const done = active.filter((q) => q.done).length;
            const ratio = active.length > 0 ? done / active.length : 0;

            let bg = 'bg-slate-800/80 border-slate-700/60';
            if (ratio === 1) bg = 'bg-lime-400 border-lime-300';
            else if (ratio >= 0.6) bg = 'bg-cyan-400/70 border-cyan-300/70';
            else if (ratio > 0) bg = 'bg-cyan-500/30 border-cyan-400/40';

            return (
              <div
                key={d.date}
                title={`${d.date}: ${done}/${active.length}`}
                className={`aspect-square rounded-md border ${bg}`}
              />
            );
          })}
        </div>
      </section>

      {/* Personal Records */}
      <section className="neon-card rounded-2xl p-4">
        <h3 className="font-display text-sm font-bold text-fuchsia-300 flex items-center gap-1.5">
          <Trophy className="h-4 w-4" /> Personal Records (Est. 1RM)
        </h3>
        {prs.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">
            Log top sets on lifting quests to unlock PRs and earn +20 bonus coins!
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {prs.map((pr) => (
              <div
                key={pr.exerciseKey}
                className="flex items-center justify-between rounded-xl bg-slate-900/80 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-white">{pr.exerciseLabel}</p>
                  <p className="text-[11px] text-slate-400">{pr.date}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-bold text-fuchsia-300">
                    {pr.weightKg} kg × {pr.reps}
                  </p>
                  <p className="text-[10px] text-slate-400">e1RM {pr.estimated1RM} kg</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Lift Log */}
      {liftLogs.length > 0 && (
        <section className="neon-card rounded-2xl p-4">
          <h3 className="font-display text-sm font-bold text-white">Recent Lift Log</h3>
          <div className="mt-2.5 space-y-1.5">
            {liftLogs.slice(-10).reverse().map((log, i) => (
              <div
                key={`${log.date}-${log.label}-${i}`}
                className="flex items-center justify-between text-xs text-slate-300 border-b border-slate-800/60 pb-1.5 last:border-0"
              >
                <span className="truncate pr-2">
                  {log.date} • {log.label}
                </span>
                <span className="shrink-0 font-semibold text-cyan-300 tabular-nums">
                  {log.weightKg} kg × {log.reps} {log.isPR ? '🏆' : ''}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
