import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BottomNav, type TabId } from './components/BottomNav';
import { MapScreen } from './components/MapScreen';
import { ChestRewardModal, FinaleModal } from './components/Modals';
import { SettingsScreen } from './components/SettingsScreen';
import { ShopScreen } from './components/ShopScreen';
import { StatsScreen } from './components/StatsScreen';
import { TodayScreen } from './components/TodayScreen';
import { TopHud } from './components/TopHud';
import { useGameState } from './hooks/useGameState';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const {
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
  } = useGameState();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast, setToast]);

  if (loading || !state) {
    return (
      <div className="arcade-grid-bg flex min-h-screen items-center justify-center p-6">
        <div className="text-center">
          <div className="text-4xl">🏸</div>
          <p className="font-display mt-3 text-lg font-bold text-cyan-300">
            Loading ShuttleQuest...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="arcade-grid-bg min-h-screen">
      <TopHud
        wallet={state.wallet}
        soundEnabled={state.settings.soundEnabled}
        sickPaused={state.settings.sickOrInjuredPaused}
        onToggleSound={handleToggleSound}
      />

      <main className="mx-auto max-w-lg px-4 pt-4">
        {activeTab === 'today' && (
          <TodayScreen
            state={state}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onToggleQuest={handleToggleQuest}
            onLogSet={handleLogSet}
            onUpdateMeasurements={handleUpdateMeasurements}
            onToggleBadDay={handleToggleBadDay}
            onRedeemCheat={handleRedeemCheatToken}
            onLogUnplannedMeal={handleLogUnplannedMeal}
          />
        )}

        {activeTab === 'map' && (
          <MapScreen
            state={state}
            selectedDate={selectedDate}
            onSelectDay={(date) => {
              setSelectedDate(date);
              setActiveTab('today');
            }}
          />
        )}

        {activeTab === 'shop' && (
          <ShopScreen
            state={state}
            selectedDate={selectedDate}
            onBuyCheatToken={handleBuyCheatToken}
            onRedeemCheatToken={handleRedeemCheatToken}
            onBuyShield={handleBuyShield}
            onBuyCosmetic={handleBuyCosmetic}
            onEquipCosmetic={handleEquipCosmetic}
          />
        )}

        {activeTab === 'stats' && <StatsScreen state={state} />}

        {activeTab === 'settings' && (
          <SettingsScreen
            state={state}
            onImportPlan={handleImportPlanFile}
            onImportForms={handleImportFormsCsv}
            onReanchorStart={handleReanchorStartDate}
            onToggleSickPause={handleToggleSickPause}
            onToggleSound={handleToggleSound}
            onRestoreBackup={handleRestoreBackup}
            onResetSample={handleResetToSample}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelect={setActiveTab} />

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 left-1/2 z-50 w-[90%] max-w-sm -translate-x-1/2 rounded-2xl border border-cyan-400/50 bg-slate-900/95 px-4 py-3 text-center text-xs font-semibold text-white shadow-xl backdrop-blur-md"
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {chestModal && (
        <ChestRewardModal reward={chestModal} onClose={() => setChestModal(null)} />
      )}

      {finaleModalOpen && (
        <FinaleModal
          lifetimeCoins={state.wallet.lifetimeCoins}
          onClose={() => setFinaleModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
