import { useState } from 'react';
import { Pizza, Shield, Sparkles, Check, Shirt } from 'lucide-react';
import { COSMETICS_CATALOG, ECONOMY_CONFIG } from '../config/economy';
import { getCheatMealCooldownStatus, getLocalTodayIso } from '../engine/gameEngine';
import type { GameState } from '../types';

interface ShopScreenProps {
  state: GameState;
  selectedDate: string;
  onBuyCheatToken: () => void;
  onRedeemCheatToken: (date: string, description: string) => void;
  onBuyShield: () => void;
  onBuyCosmetic: (id: string) => void;
  onEquipCosmetic: (id: string) => void;
}

export function ShopScreen({
  state,
  selectedDate,
  onBuyCheatToken,
  onRedeemCheatToken,
  onBuyShield,
  onBuyCosmetic,
  onEquipCosmetic,
}: ShopScreenProps) {
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [redeemDesc, setRedeemDesc] = useState('');

  const todayIso = getLocalTodayIso();
  const cheatCooldown = getCheatMealCooldownStatus(state, todayIso);
  const holdsCheatToken = state.wallet.inventory.includes('cheat-meal-token');

  const equippedOutfit = COSMETICS_CATALOG.find((c) => c.id === state.wallet.equipped.outfit);
  const equippedRacket = COSMETICS_CATALOG.find((c) => c.id === state.wallet.equipped.racket);
  const equippedShuttle = COSMETICS_CATALOG.find((c) => c.id === state.wallet.equipped.shuttle);
  const equippedTheme = COSMETICS_CATALOG.find((c) => c.id === state.wallet.equipped.theme);

  return (
    <div className="space-y-5 pb-24">
      {/* Avatar & Loadout Card */}
      <section className="neon-card rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 text-2xl"
            style={{
              borderColor: equippedTheme?.accentColor ?? '#22D3EE',
              backgroundColor: 'rgba(15, 23, 42, 0.9)',
            }}
          >
            🏸
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-1.5">
              <Shirt className="h-4 w-4 text-cyan-300" /> Active Loadout
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Kit: <span className="text-cyan-300">{equippedOutfit?.name}</span> • Racket:{' '}
              <span className="text-fuchsia-300">{equippedRacket?.name}</span> • Shuttle:{' '}
              <span className="text-lime-300">{equippedShuttle?.name}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Core Powerups */}
      <section className="space-y-3">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-cyan-300">
          Powerups & Rewards
        </h2>

        {/* Cheat Meal Token */}
        <div className="neon-card rounded-2xl p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-300">
                <Pizza className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-white">Cheat Meal Token</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Covers one meal (never a whole day). Hard cap: 1 purchase or redemption per rolling 7 days.
                </p>
                {!cheatCooldown.allowed && cheatCooldown.reason && (
                  <p className="mt-1.5 text-[11px] font-semibold text-amber-300">
                    {cheatCooldown.reason}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            {holdsCheatToken && (
              <button
                type="button"
                onClick={() => setRedeemOpen(true)}
                className="rounded-xl bg-fuchsia-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-fuchsia-400"
              >
                Redeem Held Token
              </button>
            )}
            <button
              type="button"
              disabled={!cheatCooldown.allowed || state.wallet.coins < ECONOMY_CONFIG.cheatMealTokenPrice}
              onClick={onBuyCheatToken}
              className="rounded-xl border border-fuchsia-400/50 bg-fuchsia-500/20 px-4 py-2 text-xs font-bold text-fuchsia-200 disabled:opacity-40 hover:bg-fuchsia-500/30"
            >
              Buy ({ECONOMY_CONFIG.cheatMealTokenPrice} 🪙)
            </button>
          </div>
        </div>

        {/* Streak Shield */}
        <div className="neon-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-white">Streak Shield</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Absorbs 1 missed day automatically. Max 1 held (plus 1 free every 7 days).
                </p>
                <p className="mt-1 text-[11px] font-semibold text-cyan-300">
                  Held: {state.wallet.shields}/{ECONOMY_CONFIG.maxStreakShields}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={
                state.wallet.shields >= ECONOMY_CONFIG.maxStreakShields ||
                state.wallet.coins < ECONOMY_CONFIG.streakShieldPrice
              }
              onClick={onBuyShield}
              className="shrink-0 rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-4 py-2 text-xs font-bold text-cyan-200 disabled:opacity-40 hover:bg-cyan-500/30"
            >
              Buy ({ECONOMY_CONFIG.streakShieldPrice} 🪙)
            </button>
          </div>
        </div>
      </section>

      {/* Cosmetics Catalog */}
      <section className="space-y-3">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-lime-300 flex items-center gap-1.5">
          <Sparkles className="h-4 w-4" /> Cosmetics & Gear
        </h2>

        <div className="grid grid-cols-1 gap-2.5">
          {COSMETICS_CATALOG.map((item) => {
            const owned = state.wallet.inventory.includes(item.id);
            const equipped = state.wallet.equipped[item.category] === item.id;

            return (
              <div
                key={item.id}
                className="neon-card flex items-center justify-between gap-3 rounded-2xl p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-4 w-4 shrink-0 rounded-full"
                    style={{ backgroundColor: item.accentColor }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-white truncate">{item.name}</p>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate">{item.description}</p>
                  </div>
                </div>

                {owned ? (
                  <button
                    type="button"
                    disabled={equipped}
                    onClick={() => onEquipCosmetic(item.id)}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1 ${
                      equipped
                        ? 'bg-lime-500/20 text-lime-300 border border-lime-400/40'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {equipped && <Check className="h-3.5 w-3.5" />}
                    {equipped ? 'Equipped' : 'Equip'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={state.wallet.coins < item.price}
                    onClick={() => onBuyCosmetic(item.id)}
                    className="shrink-0 rounded-xl border border-lime-400/40 bg-lime-500/15 px-3 py-1.5 text-xs font-bold text-lime-300 disabled:opacity-40 hover:bg-lime-500/25"
                  >
                    {item.price} 🪙
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {redeemOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="neon-card w-full max-w-sm rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-fuchsia-300">Redeem Cheat Meal Token</h2>
            <p className="mt-1 text-xs text-slate-400">
              Logging for {selectedDate}. What & when is this meal?
            </p>
            <input
              type="text"
              placeholder="e.g. Saturday burger & fries"
              value={redeemDesc}
              onChange={(e) => setRedeemDesc(e.target.value)}
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRedeemOpen(false)}
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-400"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (redeemDesc.trim()) {
                    onRedeemCheatToken(selectedDate, redeemDesc.trim());
                    setRedeemDesc('');
                    setRedeemOpen(false);
                  }
                }}
                className="rounded-xl bg-fuchsia-500 px-4 py-2 text-xs font-bold text-slate-950"
              >
                Confirm Redemption
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
