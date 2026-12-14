import { motion } from 'framer-motion';
import { Crown, Gift, Sparkles } from 'lucide-react';
import type { ChestReward } from '../types';

export function ChestRewardModal({
  reward,
  onClose,
}: {
  reward: ChestReward;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="neon-card w-full max-w-sm rounded-3xl border-lime-400/50 p-6 text-center neon-glow-lime"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-500/20 text-lime-300">
          <Gift className="h-9 w-9" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-lime-300">
          PERFECT DAY CHEST!
        </h2>
        <p className="mt-2 text-sm text-slate-200 flex items-center justify-center gap-1.5">
          <Sparkles className="h-4 w-4 text-fuchsia-300" />
          <span>{reward.label}</span>
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-lime-400 py-3 font-display text-sm font-bold text-slate-950 hover:bg-lime-300"
        >
          Collect Reward
        </button>
      </motion.div>
    </div>
  );
}

export function FinaleModal({
  lifetimeCoins,
  onClose,
}: {
  lifetimeCoins: number;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="neon-card w-full max-w-sm rounded-3xl border-fuchsia-400/60 p-6 text-center neon-glow-magenta"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-fuchsia-500/20 text-fuchsia-300">
          <Crown className="h-10 w-10" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-fuchsia-300">
          9-WEEK CAMPAIGN COMPLETE!
        </h2>
        <p className="mt-2 text-sm text-slate-200">
          You showed up, conquered the Final Retest, and finished with{' '}
          <strong className="text-lime-300">{lifetimeCoins} lifetime XP</strong>!
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-lime-400 py-3 font-display text-sm font-bold text-slate-950"
        >
          Celebrate & Continue
        </button>
      </motion.div>
    </div>
  );
}
