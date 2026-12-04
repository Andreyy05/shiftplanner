import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Shift } from './types/shift';
import { calculateMonthSummary } from './lib/calculations';
import { useShifts } from './hooks/useShifts';
import { BottomNav, TabId } from './components/BottomNav';
import { ShiftSheet } from './components/ShiftSheet';
import { PresetModal } from './components/PresetModal';
import { CopyShiftModal } from './components/CopyShiftModal';
import { CalendarPage } from './pages/CalendarPage';
import { OverviewPage } from './pages/OverviewPage';
import { PayPage } from './pages/PayPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const {
    shifts,
    presets,
    adjustments,
    settings,
    upsertShift,
    deleteShift,
    copyShiftToDates,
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
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [copySourceShift, setCopySourceShift] = useState<Shift | null>(null);

  const monthKey = format(currentMonth, 'yyyy-MM');

  const summary = useMemo(
    () => calculateMonthSummary(monthKey, shifts, adjustments, settings.pay),
    [monthKey, shifts, adjustments, settings.pay]
  );

  const selectedDayShifts = useMemo(
    () => (selectedDate ? shifts.filter((s) => s.date === selectedDate) : []),
    [shifts, selectedDate]
  );

  return (
    <div className="min-h-screen pb-24">
      <main className="mx-auto max-w-lg px-4 pt-4">
        {activeTab === 'calendar' && (
          <CalendarPage
            currentMonth={currentMonth}
            onChangeMonth={setCurrentMonth}
            shifts={shifts}
            summary={summary}
            onSelectDay={(dateStr) => setSelectedDate(dateStr)}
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

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      <ShiftSheet
        isOpen={selectedDate !== null}
        date={selectedDate}
        existingShifts={selectedDayShifts}
        presets={presets}
        paidBreak={settings.pay.paidBreak}
        onClose={() => setSelectedDate(null)}
        onSave={upsertShift}
        onDelete={deleteShift}
        onCopy={(shift) => {
          setSelectedDate(null);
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