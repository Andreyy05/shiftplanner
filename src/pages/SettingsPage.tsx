import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, SlidersHorizontal, Trash2, Upload } from 'lucide-react';
import { AppSettings, PaySettings, SurchargeConfig, ThemeMode } from '../types/shift';

interface SettingsPageProps {
  settings: AppSettings;
  monthKey: string;
  onUpdatePay: (patch: Partial<PaySettings>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenPresets: () => void;
  onExportJSON: () => string;
  onImportJSON: (raw: string) => void;
  onExportCSV: (month: string) => string;
  onClearAll: () => void;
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
  onClearAll
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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
    <div className="space-y-4">
      <h1 className="text-xl font-bold px-1">Nastavení</h1>

      {statusMessage && (
        <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-4 py-2.5 text-xs font-medium text-blue-800 dark:text-blue-200">
          {statusMessage}
        </div>
      )}

      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4">
        <h2 className="text-sm font-bold">Mzda a příplatky</h2>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Hodinová sazba (Kč)
            </span>
            <input
              type="number"
              min={0}
              step={5}
              value={pay.hourlyRate}
              onChange={(e) => onUpdatePay({ hourlyRate: Math.max(0, Number(e.target.value)) })}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-base font-semibold"
            />
          </label>

          <label className="block">
            <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Odhad daně / odvodů (%)
            </span>
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={pay.taxRatePercent}
              onChange={(e) =>
                onUpdatePay({ taxRatePercent: Math.max(0, Math.min(100, Number(e.target.value))) })
              }
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-base font-semibold"
            />
          </label>
        </div>

        <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
          <div>
            <span className="block text-sm font-medium">Placená pauza</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {pay.paidBreak ? 'Pauza se započítává do odpracovaných hodin' : 'Pauza se odečítá'}
            </span>
          </div>
          <input
            type="checkbox"
            checked={pay.paidBreak}
            onChange={(e) => onUpdatePay({ paidBreak: e.target.checked })}
            className="w-5 h-5 accent-blue-600 rounded"
          />
        </label>

        <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <SurchargeRow
            label="Noční příplatek (22:00–06:00)"
            value={pay.nightSurcharge}
            onChange={(next) => onUpdatePay({ nightSurcharge: next })}
          />
          <SurchargeRow
            label="Víkendový příplatek"
            value={pay.weekendSurcharge}
            onChange={(next) => onUpdatePay({ weekendSurcharge: next })}
          />
          <SurchargeRow
            label="Sváteční příplatek"
            value={pay.holidaySurcharge}
            onChange={(next) => onUpdatePay({ holidaySurcharge: next })}
          />
        </div>
      </section>

      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
        <button
          type="button"
          onClick={onOpenPresets}
          className="w-full min-h-[46px] flex items-center justify-between text-sm font-semibold"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Spravovat rychlé šablony směn
          </span>
          <span className="text-xs text-blue-600 dark:text-blue-400">Upravit →</span>
        </button>
      </section>

      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
        <h2 className="text-sm font-bold">Vzhled aplikace</h2>
        <div className="grid grid-cols-3 gap-2">
          {([
            { id: 'system', label: 'Systém' },
            { id: 'light', label: 'Světlý' },
            { id: 'dark', label: 'Tmavý' }
          ] as Array<{ id: ThemeMode; label: string }>).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onUpdateSettings({ theme: t.id })}
              className={`min-h-[44px] rounded-xl text-xs font-semibold border transition ${
                settings.theme === t.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
        <h2 className="text-sm font-bold">Záloha a export dat</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              downloadFile(onExportJSON(), `shift-planner-zaloha-${monthKey}.json`, 'application/json');
              setStatusMessage('JSON záloha stažena.');
            }}
            className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            downloadFile(onExportCSV(monthKey), `smeny-${monthKey}.csv`, 'text/csv;charset=utf-8');
            setStatusMessage(`CSV pro ${monthKey} staženo.`);
          }}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Exportovat měsíc ({monthKey}) do CSV
        </button>
      </section>

      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 p-4">
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl text-red-600 dark:text-red-400 font-semibold text-sm"
          >
            <Trash2 className="w-4 h-4" />
            Smazat všechna data
          </button>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-red-600 dark:text-red-400 text-center">
              Opravdu chcete nevratně smazat všechny směny, šablony a nastavení?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Zrušit
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                  setStatusMessage('Všechna data byla smazána.');
                }}
                className="min-h-[44px] rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Ano, smazat vše
              </button>
            </div>
          </div>
        )}
      </section>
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
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex-1">{label}</span>
      <div className="flex items-center gap-1.5">
        <input
          type="number"
          min={0}
          step={1}
          value={value.value}
          onChange={(e) => onChange({ ...value, value: Math.max(0, Number(e.target.value)) })}
          className="w-20 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-sm text-right font-semibold"
        />
        <button
          type="button"
          onClick={() =>
            onChange({ ...value, mode: value.mode === 'percent' ? 'fixed' : 'percent' })
          }
          className="min-w-[54px] min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
        >
          {value.mode === 'percent' ? '%' : 'Kč/h'}
        </button>
      </div>
    </div>
  );
}