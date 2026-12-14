import { Flame, Shield, Volume2, VolumeX, Coins } from 'lucide-react';
import { motion } from 'framer-motion';
import { COSMETICS_CATALOG } from '../config/economy';
import { getRankInfo, getStreakMultiplier } from '../engine/gameEngine';
import type { Wallet } from '../types';

interface TopHudProps {
  wallet: Wallet;
  soundEnabled: boolean;
  sickPaused: boolean;
  onToggleSound: () => void;
}

export function TopHud({ wallet, soundEnabled, sickPaused, onToggleSound }: TopHudProps) {
  const rank = getRankInfo(wallet.lifetimeCoins);
  const mult = getStreakMultiplier(wallet.streak);
  const equippedTitle = COSMETICS_CATALOG.find((c) => c.id === wallet.equipped.title)?.name;

  return (
    <header className="sticky top-0 z-30 border-b border-cyan-500/20 bg-[#070B19]/90 backdrop-blur-md px-4 pt-3 pb-2.5">
      <div className="mx-auto max-w-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl" aria-hidden="true">
              {rank.current.badge}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-bold text-cyan-300 truncate">
                  Lv.{rank.current.level} {rank.current.title}
                </span>
                {equippedTitle && (
                  <span className="rounded bg-fuchsia-500/20 border border-fuchsia-400/40 px-1.5 py-0.5 text-[10px] font-semibold text-fuchsia-300 truncate">
                    {equippedTitle}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                  <motion.div
                    className="h-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-lime-400"
                    initial={false}
                    animate={{ width: `${rank.progressPct}%` }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                  />
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {wallet.lifetimeCoins} XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums ${
                sickPaused
                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                  : 'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-300'
              }`}
              title={sickPaused ? 'Streak frozen (Recovery Pause)' : `Streak multiplier x${mult}`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{wallet.streak}d</span>
              {mult > 1 && <span className="text-[10px] text-lime-300">×{mult}</span>}
            </div>

            <div
              className="flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-2 py-1 text-xs font-bold text-cyan-300 tabular-nums"
              title="Streak Shields"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{wallet.shields}</span>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-lime-400/40 bg-lime-500/15 px-2.5 py-1 text-xs font-bold text-lime-300 tabular-nums">
              <Coins className="h-3.5 w-3.5" />
              <span>{wallet.coins}</span>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="rounded-full border border-slate-700 bg-slate-900/80 p-1.5 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300 transition-colors"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
