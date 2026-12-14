import { useRef, useState } from 'react';
import {
  Calendar,
  Download,
  FileSpreadsheet,
  HeartPulse,
  RotateCcw,
  Sliders,
  Upload,
  Volume2,
} from 'lucide-react';
import { ECONOMY_CONFIG } from '../config/economy';
import type { GameState } from '../types';
import { exportBackupJson } from '../utils/storage';

interface SettingsScreenProps {
  state: GameState;
  onImportPlan: (file: File) => Promise<void>;
  onImportForms: (file: File) => Promise<void>;
  onReanchorStart: (date: string) => void;
  onToggleSickPause: () => void;
  onToggleSound: () => void;
  onRestoreBackup: (file: File) => Promise<void>;
  onResetSample: () => Promise<void>;
}

export function SettingsScreen({
  state,
  onImportPlan,
  onImportForms,
  onReanchorStart,
  onToggleSickPause,
  onToggleSound,
  onRestoreBackup,
  onResetSample,
}: SettingsScreenProps) {
  const planInputRef = useRef<HTMLInputElement>(null);
  const formsInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [startDateInput, setStartDateInput] = useState(state.settings.startDate);

  const handleDownloadBackup = () => {
    const json = exportBackupJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shuttlequest-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* CSV / XLSX Import */}
      <section className="neon-card rounded-2xl p-4 space-y-3">
        <h2 className="font-display text-base font-bold text-cyan-300 flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5" /> Import Plan & History
        </h2>
        <p className="text-xs text-slate-400">
          Import your exported <code className="text-cyan-300">plan.csv</code> or <code className="text-cyan-300">.xlsx</code>, or import past completions from a Google Forms/Sheets responses CSV.
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <input
            ref={planInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportPlan(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => planInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
          >
            <Upload className="h-4 w-4" /> Import Plan (.csv / .xlsx)
          </button>

          <input
            ref={formsInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportForms(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => formsInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/15 px-3 py-2.5 text-xs font-bold text-fuchsia-200 hover:bg-fuchsia-500/25"
          >
            <Upload className="h-4 w-4" /> Import Forms Responses (.csv)
          </button>
        </div>
      </section>

      {/* Start Date & Forgiveness Controls */}
      <section className="neon-card rounded-2xl p-4 space-y-4">
        <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
          <Calendar className="h-5 w-5 text-lime-300" /> Schedule & Recovery
        </h2>

        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-white">Plan Start Date (Day 1)</p>
            <p className="text-[11px] text-slate-400">Re-anchors all 63 days sequentially.</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDateInput}
              onChange={(e) => setStartDateInput(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => onReanchorStart(startDateInput)}
              className="rounded-lg bg-lime-500 px-3 py-1.5 text-xs font-bold text-slate-950"
            >
              Apply
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
          <div className="flex items-center gap-2.5">
            <HeartPulse className="h-5 w-5 text-amber-400" />
            <div>
              <p className="text-xs font-semibold text-white">Sick or Injured Pause</p>
              <p className="text-[11px] text-slate-400">Freezes your streak with zero penalty.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleSickPause}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
              state.settings.sickOrInjuredPaused
                ? 'bg-amber-500 text-slate-950'
                : 'border border-slate-700 bg-slate-900 text-slate-300'
            }`}
          >
            {state.settings.sickOrInjuredPaused ? 'Paused (On)' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-5 w-5 text-cyan-300" />
            <div>
              <p className="text-xs font-semibold text-white">Arcade Sound Effects</p>
              <p className="text-[11px] text-slate-400">Coin pops, session fanfare & chest chimes.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
              state.settings.soundEnabled
                ? 'bg-cyan-500 text-slate-950'
                : 'border border-slate-700 bg-slate-900 text-slate-300'
            }`}
          >
            {state.settings.soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        </div>
      </section>

      {/* Economy Config Overview */}
      <section className="neon-card rounded-2xl p-4 space-y-2">
        <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
          <Sliders className="h-5 w-5 text-fuchsia-300" /> Economy Config
        </h2>
        <p className="text-[11px] text-slate-400">
          Configured in <code className="text-cyan-300">src/config/economy.ts</code>. Calorie floor is locked at ≥{ECONOMY_CONFIG.minKcalFloor} kcal.
        </p>
        <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
          <div className="rounded-xl bg-slate-900/80 p-2.5">
            <span className="text-slate-400">Exercise:</span>{' '}
            <strong className="text-lime-300">+{ECONOMY_CONFIG.exerciseCoins}</strong>
          </div>
          <div className="rounded-xl bg-slate-900/80 p-2.5">
            <span className="text-slate-400">Session Clear:</span>{' '}
            <strong className="text-lime-300">+{ECONOMY_CONFIG.sessionClearBonus}</strong>
          </div>
          <div className="rounded-xl bg-slate-900/80 p-2.5">
            <span className="text-slate-400">Steps / Food:</span>{' '}
            <strong className="text-lime-300">+{ECONOMY_CONFIG.stepsCoins} / +{ECONOMY_CONFIG.foodCoins}</strong>
          </div>
          <div className="rounded-xl bg-slate-900/80 p-2.5">
            <span className="text-slate-400">Perfect / PR:</span>{' '}
            <strong className="text-lime-300">+{ECONOMY_CONFIG.perfectDayBonus} / +{ECONOMY_CONFIG.prBonus}</strong>
          </div>
          <div className="rounded-xl bg-slate-900/80 p-2.5">
            <span className="text-slate-400">Weekly Boss:</span>{' '}
            <strong className="text-fuchsia-300">+{ECONOMY_CONFIG.weeklyBossBonus} (≥80%)</strong>
          </div>
          <div className="rounded-xl bg-slate-900/80 p-2.5">
            <span className="text-slate-400">Cheat / Shield:</span>{' '}
            <strong className="text-cyan-300">{ECONOMY_CONFIG.cheatMealTokenPrice} / {ECONOMY_CONFIG.streakShieldPrice}</strong>
          </div>
        </div>
      </section>

      {/* Backup & Reset */}
      <section className="neon-card rounded-2xl p-4 space-y-2.5">
        <h2 className="font-display text-base font-bold text-white">Backup & Data</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50"
          >
            <Download className="h-4 w-4 text-cyan-300" /> Export JSON Backup
          </button>

          <input
            ref={backupInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onRestoreBackup(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-lime-400/50"
          >
            <Upload className="h-4 w-4 text-lime-300" /> Restore JSON
          </button>

          <button
            type="button"
            onClick={onResetSample}
            className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/50"
          >
            <RotateCcw className="h-4 w-4" /> Reset Sample Plan
          </button>
        </div>
      </section>
    </div>
  );
}
