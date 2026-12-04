import { useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { Plus } from 'lucide-react';
import { Shift, ShiftPreset } from './types/shift';
import { calculateMonthSummary } from './lib/calculations';
import { DuplicateStrategy } from './lib/quickAdd';
import { useShifts } from './hooks/useShifts';
import { NavBar } from './components/ios/NavBar';
import { TabBar, TabId } from './components/ios/TabBar';
import { Toast } from './components/ios/Toast';
import { ShiftSheet } from './components/ShiftSheet';
import { QuickAddSheet } from './components/QuickAddSheet';
import { PresetModal } from './components/PresetModal';
import { CopyShiftModal } from './components/CopyShiftModal';
import { CalendarPage } from './pages/CalendarPage';
import { OverviewPage } from './pages/OverviewPage';
import { PayPage } from './pages/PayPage';
import { SettingsPage } from './pages/SettingsPage';
import { triggerHaptic } from './components/ios/haptics';

const TAB_TITLES: Record<TabId, string> = {
  calendar: 'Kalendář',
  overview: 'Přehled',
  pay: 'Výplata',
  settings: 'Nastavení'
};

export function App() {
  const {
    shifts,
    presets,
    adjustments,
    settings,
    upsertShift,
    deleteShift,
    copyShiftToDates,
    quickAddPreset,
    restoreShifts,
    upsertPreset,
    deletePreset,
    addAdjustment,
    deleteAdjustment,
    updatePaySettings,
    updateSettings,
    exportJSON,
    importJSON,
    exportMonthCSV,
    clearAllData
  } = useShifts();

  const [activeTab, setActiveTab] = useState<TabId>('calendar');
  const [currentMonth, setCurrentMonth] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => format(new Date(), 'yyyy-MM-dd'));
  const [editorDate, setEditorDate] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [copySourceShift, setCopySourceShift] = useState<Shift | null>(null);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [toastState, setToastState] = useState<{
    message: string;
    undoSnapshot: Shift[];
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setNavCollapsed(window.scrollY > 28);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showUndoToast = (count: number, undoSnapshot: Shift[]) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToastState({
      message: count > 1 ? `Přidáno ${count} směn` : 'Směna přidána',
      undoSnapshot
    });
    toastTimerRef.current = window.setTimeout(() => {
      setToastState(null);
    }, 5000);
  };

  const handleQuickAdd = (
    preset: ShiftPreset,
    dates: string[],
    strategy: DuplicateStrategy
  ) => {
    const snapshot = quickAddPreset(preset, dates, strategy);
    showUndoToast(dates.length, snapshot);
  };

  const monthKey = format(currentMonth, 'yyyy-MM');

  const summary = useMemo(
    () => calculateMonthSummary(monthKey, shifts, adjustments, settings.pay),
    [monthKey, shifts, adjustments, settings.pay]
  );

  const editorDayShifts = useMemo(
    () => (editorDate ? shifts.filter((s) => s.date === editorDate) : []),
    [shifts, editorDate]
  );

  const standardPreset = useMemo(
    () => presets.find((p) => p.id === 'preset-standard') ?? presets[0],
    [presets]
  );

  return (
    <div
      className="min-h-[100dvh] bg-ios-bg text-ios-label"
      style={{ paddingBottom: 'calc(5.25rem + env(safe-area-inset-bottom))' }}
    >
      <NavBar
        title={TAB_TITLES[activeTab]}
        collapsed={navCollapsed}
        rightAction={
          activeTab === 'calendar' ? (
            <button
              type="button"
              aria-label="Vlastní směna"
              onClick={() => {
                triggerHaptic(8);
                setEditorDate(selectedDate);
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-end text-ios-blue active:opacity-50"
            >
              <Plus className="w-6 h-6" strokeWidth={2} />
            </button>
          ) : null
        }
      />

      <main
        className="mx-auto max-w-lg px-4 pt-2"
        style={{
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))'
        }}
      >
        {activeTab === 'calendar' && (
          <CalendarPage
            currentMonth={currentMonth}
            onChangeMonth={setCurrentMonth}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onOpenShiftEditor={(dateStr) => setEditorDate(dateStr)}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
            onQuickAddPreset={(preset, dateStr) => handleQuickAdd(preset, [dateStr], 'add')}
            standardPreset={standardPreset}
            onDeleteShift={deleteShift}
            shifts={shifts}
            summary={summary}
            paidBreak={settings.pay.paidBreak}
          />
        )}

        {activeTab === 'overview' && (
          <OverviewPage
            currentMonth={currentMonth}
            onChangeMonth={setCurrentMonth}
            summary={summary}
            paidBreak={settings.pay.paidBreak}
          />
        )}

        {activeTab === 'pay' && (
          <PayPage
            currentMonth={currentMonth}
            onChangeMonth={setCurrentMonth}
            monthKey={monthKey}
            summary={summary}
            paySettings={settings.pay}
            adjustments={adjustments}
            onAddAdjustment={addAdjustment}
            onDeleteAdjustment={deleteAdjustment}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={settings}
            monthKey={monthKey}
            onUpdatePay={updatePaySettings}
            onUpdateSettings={updateSettings}
            onOpenPresets={() => setPresetsOpen(true)}
            onExportJSON={exportJSON}
            onImportJSON={importJSON}
            onExportCSV={exportMonthCSV}
            onClearAll={clearAllData}
          />
        )}
      </main>

      <Toast
        message={toastState?.message ?? null}
        actionLabel="Zpět"
        onAction={() => {
          if (toastState) {
            restoreShifts(toastState.undoSnapshot);
            setToastState(null);
          }
        }}
      />

      <TabBar activeTab={activeTab} onChange={setActiveTab} />

      <QuickAddSheet
        isOpen={quickAddOpen}
        initialDate={selectedDate}
        shifts={shifts}
        presets={presets}
        onClose={() => setQuickAddOpen(false)}
        onQuickAdd={handleQuickAdd}
        onOpenCustom={(dateStr) => setEditorDate(dateStr)}
      />

      <ShiftSheet
        isOpen={editorDate !== null}
        date={editorDate}
        existingShifts={editorDayShifts}
        presets={presets}
        paidBreak={settings.pay.paidBreak}
        onClose={() => setEditorDate(null)}
        onSave={upsertShift}
        onDelete={deleteShift}
        onCopy={(shift) => {
          setEditorDate(null);
          setCopySourceShift(shift);
        }}
        onOpenPresets={() => setPresetsOpen(true)}
      />

      <PresetModal
        isOpen={presetsOpen}
        presets={presets}
        onClose={() => setPresetsOpen(false)}
        onSavePreset={upsertPreset}
        onDeletePreset={deletePreset}
      />

      <CopyShiftModal
        sourceShift={copySourceShift}
        initialMonth={currentMonth}
        onClose={() => setCopySourceShift(null)}
        onConfirm={copyShiftToDates}
      />
    </div>
  );
}

export default App;