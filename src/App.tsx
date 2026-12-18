import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Cloud, Plus, RefreshCw } from 'lucide-react';
import { Shift, ShiftPreset } from './types/shift';
import { calculateMonthSummary } from './lib/calculations';
import { DuplicateStrategy } from './lib/quickAdd';
import { useShifts } from './hooks/useShifts';
import { useCloudSync } from './hooks/useCloudSync';
import { NavBar } from './components/ios/NavBar';
import { TabBar, TabId } from './components/ios/TabBar';
import { Toast } from './components/ios/Toast';
import { KeyboardToolbar } from './components/ios/KeyboardToolbar';
import { DayDetailSheet } from './components/DayDetailSheet';
import { ShiftSheet } from './components/ShiftSheet';
import { QuickAddSheet } from './components/QuickAddSheet';
import { PresetModal } from './components/PresetModal';
import { CopyShiftModal } from './components/CopyShiftModal';
import { OnboardingModal } from './components/OnboardingModal';
import { CloudAuthSheet } from './components/CloudAuthSheet';
import { AuthGateScreen } from './components/AuthGateScreen';
import { CalendarPage } from './pages/CalendarPage';
const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
import { PayPage } from './pages/PayPage';
import { SettingsPage } from './pages/SettingsPage';
import { triggerHaptic } from './components/ios/haptics';

const TAB_TITLES: Record<TabId, string> = {
  calendar: 'Kalendář',
  overview: 'Přehled',
  pay: 'Výplata',
  settings: 'Nastavení'
};

const SESSION_TAB_KEY = 'shift_planner_session_tab';
const SESSION_MONTH_KEY = 'shift_planner_session_month';
const ONBOARDING_KEY = 'shift_planner_onboarding_done';
const OFFLINE_GUEST_KEY = 'shift_planner_offline_guest';

export function App() {
  const {
    data,
    replaceData,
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

  const cloud = useCloudSync(data, replaceData);

  const handleCloudSignOut = async () => {
    try {
      localStorage.removeItem(OFFLINE_GUEST_KEY);
    } catch {
      // Ignore
    }
    setOfflineGuest(false);
    await cloud.signOut();
  };

  const [activeTab, setActiveTab] = useState<TabId>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_TAB_KEY) as TabId | null;
      return saved && saved in TAB_TITLES ? saved : 'calendar';
    } catch {
      return 'calendar';
    }
  });

  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_MONTH_KEY);
      if (saved) {
        const parsed = parseISO(`${saved}-01`);
        if (!Number.isNaN(parsed.getTime())) return parsed;
      }
    } catch {
      // Ignore
    }
    return new Date();
  });

  const [selectedDate, setSelectedDate] = useState<string>(() => format(new Date(), 'yyyy-MM-dd'));
  const [dayDetailDate, setDayDetailDate] = useState<string | null>(null);
  const [editorState, setEditorState] = useState<{ date: string; shift?: Shift | null } | null>(null);
  const [quickAddState, setQuickAddState] = useState<{ open: boolean; rangeDates?: string[] }>({
    open: false
  });
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [authSheetOpen, setAuthSheetOpen] = useState(false);
  const [offlineGuest, setOfflineGuest] = useState(() => {
    try {
      return localStorage.getItem(OFFLINE_GUEST_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [copySourceShift, setCopySourceShift] = useState<Shift | null>(null);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(() => {
    try {
      return !localStorage.getItem(ONBOARDING_KEY) && shifts.length === 0;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const action = params.get('action');
      const tab = params.get('tab') as TabId | null;
      let handled = false;
      if (tab && tab in TAB_TITLES) {
        setActiveTab(tab);
        handled = true;
      }
      if (action === 'add') {
        setActiveTab('calendar');
        setQuickAddState({ open: true });
        handled = true;
      }
      if (handled) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

  const [toastState, setToastState] = useState<{
    message: string;
    undoSnapshot?: Shift[];
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_TAB_KEY, activeTab);
    } catch {
      // Ignore
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_MONTH_KEY, format(currentMonth, 'yyyy-MM'));
    } catch {
      // Ignore
    }
  }, [currentMonth]);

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

  const showUndoToast = (message: string, undoSnapshot?: Shift[]) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToastState({ message, undoSnapshot });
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
    showUndoToast(dates.length > 1 ? `Přidáno ${dates.length} směn` : 'Směna přidána', snapshot);
  };

  const handleSaveShift = (shiftInput: Omit<Shift, 'id'> & { id?: string }) => {
    const isEdit = Boolean(shiftInput.id);
    const snapshot = upsertShift(shiftInput);
    showUndoToast(isEdit ? 'Směna upravena' : 'Směna přidána', snapshot);
  };

  const handleDeleteShift = (id: string) => {
    const snapshot = deleteShift(id);
    showUndoToast('Směna smazána', snapshot);
  };

  const handleCopyShiftToDates = (source: Shift, targetDates: string[]) => {
    const snapshot = copyShiftToDates(source, targetDates);
    showUndoToast(
      targetDates.length === 1 ? 'Směna zkopírována' : `Zkopírováno na ${targetDates.length} dnů`,
      snapshot
    );
  };

  const monthKey = format(currentMonth, 'yyyy-MM');

  const summary = useMemo(
    () => calculateMonthSummary(monthKey, shifts, adjustments, settings.pay),
    [monthKey, shifts, adjustments, settings.pay]
  );

  const dayDetailShifts = useMemo(
    () => (dayDetailDate ? shifts.filter((s) => s.date === dayDetailDate) : []),
    [shifts, dayDetailDate]
  );

  const standardPreset = useMemo(
    () => presets.find((p) => p.id === 'preset-standard') ?? presets[0],
    [presets]
  );

  const finishOnboarding = (firstPreset?: ShiftPreset) => {
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // Ignore
    }
    setOnboardingOpen(false);
    if (firstPreset) {
      handleQuickAdd(firstPreset, [format(new Date(), 'yyyy-MM-dd')], 'add');
    }
  };

  if (cloud.configured && cloud.authLoading) {
    return (
      <div className="min-h-[100dvh] bg-ios-bg text-ios-label flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-ios-blue/30 border-t-ios-blue animate-spin" />
        <p className="text-ios-footnote text-ios-secondary">Načítám účet…</p>
      </div>
    );
  }

  if (cloud.configured && !cloud.user && !offlineGuest) {
    return (
      <AuthGateScreen
        onSignIn={cloud.signIn}
        onSignUp={cloud.signUp}
        onSignInWithMagicLink={cloud.signInWithMagicLink}
        onContinueOffline={() => {
          try {
            localStorage.setItem(OFFLINE_GUEST_KEY, '1');
          } catch {
            // Ignore
          }
          setOfflineGuest(true);
        }}
      />
    );
  }

  return (
    <div
      className="min-h-[100dvh] bg-ios-bg text-ios-label"
      style={{ paddingBottom: 'calc(6.5rem + env(safe-area-inset-bottom))' }}
    >
      <NavBar
        title={TAB_TITLES[activeTab]}
        collapsed={navCollapsed}
        leftAction={
          cloud.configured ? (
            <button
              type="button"
              aria-label={cloud.user ? 'Cloud účet a synchronizace' : 'Přihlásit se'}
              onClick={() => {
                triggerHaptic(6);
                setAuthSheetOpen(true);
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-ios-subhead font-medium text-ios-blue active:opacity-50"
            >
              {cloud.syncStatus === 'syncing' ? (
                <RefreshCw className="w-4 h-4 animate-spin" strokeWidth={2} />
              ) : (
                <Cloud
                  className={`w-4 h-4 ${cloud.user ? 'text-ios-green' : 'text-ios-blue'}`}
                  strokeWidth={2}
                />
              )}
              {!cloud.user && <span>Přihlásit</span>}
            </button>
          ) : undefined
        }
        rightAction={
          activeTab === 'calendar' ? (
            <button
              type="button"
              aria-label="Přidat směnu"
              onClick={() => {
                triggerHaptic(8);
                setQuickAddState({ open: true });
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-end text-ios-blue active:opacity-50"
            >
              <Plus className="w-6 h-6" strokeWidth={2} />
            </button>
          ) : null
        }
      />

      <main
        className="mx-auto max-w-lg px-4 pt-1"
        style={{
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))'
        }}
      >
        <h1
          className={`text-ios-large-title text-ios-label tracking-tight mb-2 transition-opacity duration-150 ${
            navCollapsed ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {TAB_TITLES[activeTab]}
        </h1>

        {activeTab === 'calendar' && (
          <CalendarPage
            currentMonth={currentMonth}
            onChangeMonth={setCurrentMonth}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onOpenDayDetail={(dateStr) => setDayDetailDate(dateStr)}
            onOpenShiftEditor={(dateStr) => setEditorState({ date: dateStr, shift: null })}
            onOpenQuickAdd={(rangeDates) => setQuickAddState({ open: true, rangeDates })}
            onQuickAddPreset={(preset, dateStr) => handleQuickAdd(preset, [dateStr], 'add')}
            onNavigateTab={setActiveTab}
            standardPreset={standardPreset}
            onDeleteShift={handleDeleteShift}
            shifts={shifts}
            summary={summary}
            paidBreak={settings.pay.paidBreak}
          />
        )}

        {activeTab === 'overview' && (
          <Suspense fallback={<div className="py-12 text-center text-ios-subhead text-ios-secondary">Načítám přehled…</div>}>
            <OverviewPage
            currentMonth={currentMonth}
            onChangeMonth={setCurrentMonth}
            shifts={shifts}
            adjustments={adjustments}
            paySettings={settings.pay}
            summary={summary}
            onAddFirstShift={() => {
                setActiveTab('calendar');
                setQuickAddState({ open: true });
              }}
              onCopiedText={() => showUndoToast('Rozpis zkopírován do schránky')}
            />
          </Suspense>
        )}

        {activeTab === 'pay' && (
          <PayPage
            currentMonth={currentMonth}
            onChangeMonth={setCurrentMonth}
            monthKey={monthKey}
            shifts={shifts}
            summary={summary}
            paySettings={settings.pay}
            adjustments={adjustments}
            onAddAdjustment={addAdjustment}
            onDeleteAdjustment={deleteAdjustment}
            onAddFirstShift={() => {
              setActiveTab('calendar');
              setQuickAddState({ open: true });
            }}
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
            shifts={shifts}
            onClearAll={clearAllData}
            cloud={{
              configured: cloud.configured,
              user: cloud.user,
              syncStatus: cloud.syncStatus,
              lastSyncedAt: cloud.lastSyncedAt,
              syncError: cloud.syncError,
              onSignIn: cloud.signIn,
              onSignUp: cloud.signUp,
              onSignOut: handleCloudSignOut,
              onSyncNow: cloud.syncNow
            }}
          />
        )}
      </main>

      <Toast
        message={toastState?.message ?? null}
        actionLabel={toastState?.undoSnapshot ? 'Zpět' : undefined}
        onAction={
          toastState?.undoSnapshot
            ? () => {
                if (toastState?.undoSnapshot) {
                  restoreShifts(toastState.undoSnapshot);
                  setToastState(null);
                }
              }
            : undefined
        }
      />

      <TabBar activeTab={activeTab} onChange={setActiveTab} />

      <CloudAuthSheet
        isOpen={authSheetOpen}
        onClose={() => setAuthSheetOpen(false)}
        configured={cloud.configured}
        user={cloud.user}
        syncStatus={cloud.syncStatus}
        lastSyncedAt={cloud.lastSyncedAt}
        syncError={cloud.syncError}
        onSignIn={cloud.signIn}
        onSignUp={cloud.signUp}
        onSignInWithMagicLink={cloud.signInWithMagicLink}
        onSignOut={handleCloudSignOut}
        onSyncNow={cloud.syncNow}
      />

      <DayDetailSheet
        isOpen={dayDetailDate !== null}
        date={dayDetailDate}
        shifts={dayDetailShifts}
        paidBreak={settings.pay.paidBreak}
        standardPreset={standardPreset}
        onClose={() => setDayDetailDate(null)}
        onAddShift={(dateStr) => setEditorState({ date: dateStr, shift: null })}
        onQuickAddStandard={(preset, dateStr) => handleQuickAdd(preset, [dateStr], 'add')}
        onEditShift={(shift) => setEditorState({ date: shift.date, shift })}
        onDeleteShift={handleDeleteShift}
      />

      <QuickAddSheet
        isOpen={quickAddState.open}
        initialDate={selectedDate}
        initialMultiDates={quickAddState.rangeDates}
        shifts={shifts}
        presets={presets}
        onClose={() => setQuickAddState({ open: false })}
        onQuickAdd={handleQuickAdd}
        onOpenCustom={(dateStr) => setEditorState({ date: dateStr, shift: null })}
      />

      <ShiftSheet
        isOpen={editorState !== null}
        date={editorState?.date ?? null}
        editingShift={editorState?.shift ?? null}
        allShifts={shifts}
        presets={presets}
        paidBreak={settings.pay.paidBreak}
        onClose={() => setEditorState(null)}
        onSave={handleSaveShift}
        onDelete={handleDeleteShift}
        onCopy={(shift) => {
          setEditorState(null);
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
        onConfirm={handleCopyShiftToDates}
      />

      <KeyboardToolbar />

      <OnboardingModal
        isOpen={onboardingOpen}
        hourlyRate={settings.pay.hourlyRate}
        presets={presets}
        onChangeHourlyRate={(hourlyRate) => updatePaySettings({ hourlyRate })}
        onFinish={finishOnboarding}
      />
    </div>
  );
}

export default App;