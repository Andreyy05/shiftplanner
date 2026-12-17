import { useRef, useState } from 'react';
import { CalendarArrowUp, Cloud, CloudOff, Download, FileSpreadsheet, LogOut, RefreshCw, SlidersHorizontal, Trash2, Upload } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import type { SyncStatus } from '../hooks/useCloudSync';
import { Button } from '../components/ios/Button';
import { AppSettings, PaySettings, SurchargeConfig, ThemeMode } from '../types/shift';
import { GroupedList } from '../components/ios/GroupedList';
import { ListRow } from '../components/ios/ListRow';
import { Switch } from '../components/ios/Switch';
import { SegmentedControl } from '../components/ios/SegmentedControl';
import { ActionSheet } from '../components/ios/ActionSheet';
import { exportMonthToICS } from '../lib/icsExport';

interface SettingsPageProps {
  settings: AppSettings;
  monthKey: string;
  onUpdatePay: (patch: Partial<PaySettings>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenPresets: () => void;
  onExportJSON: () => string;
  onImportJSON: (raw: string) => void;
  onExportCSV: (month: string) => string;
  shifts: import('../types/shift').Shift[];
  onClearAll: () => void;
  cloud: {
    configured: boolean;
    user: User | null;
    syncStatus: SyncStatus;
    lastSyncedAt: string | null;
    syncError: string | null;
    onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
    onSignUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirmation: boolean }>;
    onSignOut: () => Promise<void>;
    onSyncNow: () => Promise<void>;
  };
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function SettingsPage({
  settings,
  monthKey,
  onUpdatePay,
  onUpdateSettings,
  onOpenPresets,
  onExportJSON,
  onImportJSON,
  onExportCSV,
  shifts,
  onClearAll,
  cloud
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authFeedback, setAuthFeedback] = useState<string | null>(null);

  const { pay } = settings;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportJSON(text);
      setStatusMessage('Data byla úspěšně importována.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Chyba při importu souboru.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div className="rounded-ios-row bg-ios-blue/12 px-4 py-3 text-ios-footnote font-medium text-ios-blue">
          {statusMessage}
        </div>
      )}

      {/* Pay Settings */}
      <GroupedList
        header="Mzda"
        footer="Nastavení slouží pouze pro orientační výpočet čisté výplaty."
      >
        <ListRow
          label="Hodinová sazba (Kč)"
          rightControl={
            <input
              type="number"
              min={0}
              step={5}
              value={pay.hourlyRate}
              onChange={(e) => onUpdatePay({ hourlyRate: Math.max(0, Number(e.target.value)) })}
              className="w-24 bg-transparent text-right text-ios-body text-ios-secondary focus:text-ios-label focus:outline-none"
            />
          }
        />
        <ListRow
          label="Odhad daně / odvodů (%)"
          rightControl={
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={pay.taxRatePercent}
              onChange={(e) =>
                onUpdatePay({ taxRatePercent: Math.max(0, Math.min(100, Number(e.target.value))) })
              }
              className="w-20 bg-transparent text-right text-ios-body text-ios-secondary focus:text-ios-label focus:outline-none"
            />
          }
        />
        <ListRow
          label="Placená pauza"
          subtitle={pay.paidBreak ? 'Zapnuto: pauza se započítává do mzdy' : 'Vypnuto: pauza se odečítá z odpracované doby'}
          rightControl={
            <Switch
              checked={pay.paidBreak}
              onChange={(checked) => onUpdatePay({ paidBreak: checked })}
              ariaLabel="Placená pauza"
            />
          }
        />
      </GroupedList>

      {/* Surcharges */}
      <GroupedList header="Příplatky">
        <SurchargeRow
          label="Noční (22:00–06:00)"
          value={pay.nightSurcharge}
          onChange={(next) => onUpdatePay({ nightSurcharge: next })}
        />
        <SurchargeRow
          label="Víkend"
          value={pay.weekendSurcharge}
          onChange={(next) => onUpdatePay({ weekendSurcharge: next })}
        />
        <SurchargeRow
          label="Státní svátek"
          value={pay.holidaySurcharge}
          onChange={(next) => onUpdatePay({ holidaySurcharge: next })}
        />
      </GroupedList>

      {/* Presets */}
      <GroupedList header="Šablony">
        <ListRow
          label="Rychlé šablony směn"
          leftIcon={<SlidersHorizontal className="w-5 h-5 text-ios-blue" strokeWidth={1.75} />}
          chevron
          onClick={onOpenPresets}
        />
      </GroupedList>

      {/* Appearance */}
      <section className="space-y-1.5">
        <h2 className="px-4 text-ios-footnote uppercase tracking-wide text-ios-secondary">
          Vzhled
        </h2>
        <SegmentedControl
          ariaLabel="Vzhled aplikace"
          value={settings.theme}
          onChange={(theme: ThemeMode) => onUpdateSettings({ theme })}
          options={[
            { id: 'system', label: 'Systém' },
            { id: 'light', label: 'Světlý' },
            { id: 'dark', label: 'Tmavý' }
          ]}
        />
      </section>

      {/* Data & Export */}
      <GroupedList header="Záloha a export">
        <ListRow
          label={`Export do kalendáře ${monthKey} (.ics)`}
          leftIcon={<CalendarArrowUp className="w-5 h-5 text-ios-orange" strokeWidth={1.75} />}
          chevron
          onClick={() => {
            downloadFile(exportMonthToICS(monthKey, shifts), `smeny-${monthKey}.ics`, 'text/calendar;charset=utf-8');
            setStatusMessage(`Kalendář .ics pro ${monthKey} stažen.`);
          }}
        />
        <ListRow
          label="Exportovat zálohu (JSON)"
          leftIcon={<Download className="w-5 h-5 text-ios-blue" strokeWidth={1.75} />}
          chevron
          onClick={() => {
            downloadFile(onExportJSON(), `shift-planner-zaloha-${monthKey}.json`, 'application/json');
            setStatusMessage('JSON záloha stažena.');
          }}
        />
        <ListRow
          label="Importovat zálohu (JSON)"
          leftIcon={<Upload className="w-5 h-5 text-ios-blue" strokeWidth={1.75} />}
          chevron
          onClick={() => fileInputRef.current?.click()}
        />
        <ListRow
          label={`Export měsíce ${monthKey} (CSV)`}
          leftIcon={<FileSpreadsheet className="w-5 h-5 text-ios-green" strokeWidth={1.75} />}
          chevron
          onClick={() => {
            downloadFile(onExportCSV(monthKey), `smeny-${monthKey}.csv`, 'text/csv;charset=utf-8');
            setStatusMessage(`CSV pro ${monthKey} staženo.`);
          }}
        />
      </GroupedList>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Cloud Sync (Supabase) */}
      <GroupedList
        header="Cloud synchronizace (Supabase)"
        footer={
          cloud.configured
            ? 'Směny jsou vždy uložené lokálně v telefonu i zálohované pod vaším účtem.'
            : 'Pro zapnutí cloud syncu nastavte VITE_SUPABASE_URL a VITE_SUPABASE_ANON_KEY a spusťte migraci 001_shift_planner.sql.'
        }
      >
        {!cloud.configured ? (
          <ListRow
            label="Lokální režim (offline)"
            subtitle="Supabase klíče nejsou nastaveny"
            leftIcon={<CloudOff className="w-5 h-5 text-ios-secondary" strokeWidth={1.75} />}
          />
        ) : cloud.user ? (
          <>
            <ListRow
              label={cloud.user.email ?? 'Přihlášený účet'}
              subtitle={
                cloud.syncStatus === 'syncing'
                  ? 'Synchronizuji…'
                  : cloud.syncStatus === 'error'
                    ? cloud.syncError ?? 'Chyba synchronizace'
                    : cloud.lastSyncedAt
                      ? `Synchronizováno ${new Date(cloud.lastSyncedAt).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}`
                      : 'Připojeno'
              }
              leftIcon={<Cloud className="w-5 h-5 text-ios-green" strokeWidth={1.75} />}
            />
            <ListRow
              label="Synchronizovat teď"
              leftIcon={<RefreshCw className="w-5 h-5 text-ios-blue" strokeWidth={1.75} />}
              chevron
              onClick={() => void cloud.onSyncNow()}
            />
            <ListRow
              label="Odhlásit se z cloudu"
              leftIcon={<LogOut className="w-5 h-5 text-ios-orange" strokeWidth={1.75} />}
              onClick={() => void cloud.onSignOut()}
            />
          </>
        ) : (
          <div className="p-4 space-y-3">
            <input
              type="email"
              autoComplete="email"
              placeholder="E-mail"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              className="w-full rounded-ios-row bg-ios-fill px-3.5 py-2.5 text-ios-body text-ios-label placeholder:text-ios-secondary focus:outline-none"
            />
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Heslo (min. 6 znaků)"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              className="w-full rounded-ios-row bg-ios-fill px-3.5 py-2.5 text-ios-body text-ios-label placeholder:text-ios-secondary focus:outline-none"
            />
            {authFeedback && (
              <p className="text-ios-footnote text-ios-blue">{authFeedback}</p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="primary"
                size="md"
                disabled={authLoading || !authEmail.trim() || authPassword.length < 6}
                onClick={async () => {
                  setAuthLoading(true);
                  setAuthFeedback(null);
                  const res = await cloud.onSignIn(authEmail.trim(), authPassword);
                  setAuthLoading(false);
                  if (res.error) setAuthFeedback(res.error);
                  else setAuthPassword('');
                }}
              >
                Přihlásit
              </Button>
              <Button
                variant="tinted"
                size="md"
                disabled={authLoading || !authEmail.trim() || authPassword.length < 6}
                onClick={async () => {
                  setAuthLoading(true);
                  setAuthFeedback(null);
                  const res = await cloud.onSignUp(authEmail.trim(), authPassword);
                  setAuthLoading(false);
                  if (res.error) setAuthFeedback(res.error);
                  else if (res.needsConfirmation)
                    setAuthFeedback('Účet vytvořen. Potvrďte e-mail ve své schránce.');
                  else setAuthPassword('');
                }}
              >
                Registrace
              </Button>
            </div>
          </div>
        )}
      </GroupedList>

      {/* Destructive */}
      <GroupedList>
        <ListRow
          label="Smazat všechna data"
          destructive
          leftIcon={<Trash2 className="w-5 h-5 text-ios-red" strokeWidth={1.75} />}
          onClick={() => setConfirmClearOpen(true)}
        />
      </GroupedList>

      <ActionSheet
        isOpen={confirmClearOpen}
        title="Smazat všechna data?"
        message="Tato akce nevratně odstraní všechny uložené směny, šablony i nastavení."
        destructiveLabel="Smazat vše"
        onConfirm={() => {
          onClearAll();
          setConfirmClearOpen(false);
          setStatusMessage('Všechna data byla smazána.');
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}

function SurchargeRow({
  label,
  value,
  onChange
}: {
  label: string;
  value: SurchargeConfig;
  onChange: (next: SurchargeConfig) => void;
}) {
  return (
    <ListRow
      label={label}
      rightControl={
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            step={1}
            value={value.value}
            onChange={(e) => onChange({ ...value, value: Math.max(0, Number(e.target.value)) })}
            className="w-16 bg-ios-fill rounded-lg px-2 py-1 text-right text-ios-body text-ios-label"
          />
          <button
            type="button"
            onClick={() =>
              onChange({ ...value, mode: value.mode === 'percent' ? 'fixed' : 'percent' })
            }
            className="min-w-[52px] min-h-[34px] rounded-lg bg-ios-blue/12 text-ios-blue text-ios-footnote font-semibold"
          >
            {value.mode === 'percent' ? '%' : 'Kč/h'}
          </button>
        </div>
      }
    />
  );
}