import { useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { Adjustment, AdjustmentKind, MonthSummary, PaySettings } from '../types/shift';
import { formatCZK } from '../lib/calculations';
import { MonthSwitcher } from '../components/MonthSwitcher';

interface PayPageProps {
  currentMonth: Date;
  onChangeMonth: (month: Date) => void;
  monthKey: string;
  summary: MonthSummary;
  paySettings: PaySettings;
  adjustments: Adjustment[];
  onAddAdjustment: (adj: Omit<Adjustment, 'id' | 'createdAt'>) => void;
  onDeleteAdjustment: (id: string) => void;
}

const KIND_LABELS: Record<AdjustmentKind, string> = {
  bonus: 'Bonus / prémie',
  advance: 'Záloha',
  deduction: 'Srážka'
};

export function PayPage({
  currentMonth,
  onChangeMonth,
  monthKey,
  summary,
  paySettings,
  adjustments,
  onAddAdjustment,
  onDeleteAdjustment
}: PayPageProps) {
  const [kind, setKind] = useState<AdjustmentKind>('bonus');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const monthAdjustments = adjustments.filter((a) => a.month === monthKey);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    onAddAdjustment({
      month: monthKey,
      kind,
      amount: Math.round(numeric),
      note: note.trim() || KIND_LABELS[kind]
    });
    setAmount('');
    setNote('');
  };

  return (
    <div className="space-y-4">
      <MonthSwitcher currentMonth={currentMonth} onChangeMonth={onChangeMonth} />

      <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-3 text-xs text-amber-900 dark:text-amber-200">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <p>
          <strong>Orientační výpočet:</strong> Uvedené částky jsou pouze odhad na základě zadané sazby a daně ({paySettings.taxRatePercent} %). Skutečná výplata se může lišit.
        </p>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-5 shadow-md">
        <p className="text-xs font-medium text-blue-100">Odhad čisté výplaty</p>
        <p className="text-3xl font-extrabold tracking-tight mt-0.5">
          {formatCZK(summary.estimatedNetPay)}
        </p>
        <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-xs text-blue-100">
          <span>Hrubá mzda: <strong className="text-white">{formatCZK(summary.grossPay)}</strong></span>
          <span>Sazba: <strong className="text-white">{paySettings.hourlyRate} Kč/h</strong></span>
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-sm">
        <h2 className="font-bold text-sm mb-1">Rozpis výpočtu</h2>
        <Row label="Základní mzda" value={formatCZK(summary.grossBasePay)} />
        <Row label="Noční příplatek (22:00–06:00)" value={formatCZK(summary.grossNightPay)} />
        <Row label="Víkendový příplatek" value={formatCZK(summary.grossWeekendPay)} />
        <Row label="Sváteční příplatek" value={formatCZK(summary.grossHolidayPay)} />
        <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-2">
          <Row label={`Odhad srážky/daně (${paySettings.taxRatePercent} %)`} value={`−${formatCZK(summary.estimatedTax)}`} muted />
          {summary.bonusesTotal > 0 && (
            <Row label="Bonusy" value={`+${formatCZK(summary.bonusesTotal)}`} positive />
          )}
          {summary.advancesTotal > 0 && (
            <Row label="Vyplacené zálohy" value={`−${formatCZK(summary.advancesTotal)}`} muted />
          )}
          {summary.deductionsTotal > 0 && (
            <Row label="Ostatní srážky" value={`−${formatCZK(summary.deductionsTotal)}`} muted />
          )}
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <h2 className="font-bold text-sm">Zálohy, bonusy a srážky</h2>
        <form onSubmit={handleAdd} className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {(['bonus', 'advance', 'deduction'] as AdjustmentKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`min-h-[44px] rounded-xl text-xs font-semibold border transition ${
                  kind === k
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                }`}
              >
                {k === 'bonus' ? '+ Bonus' : k === 'advance' ? '− Záloha' : '− Srážka'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              step={1}
              placeholder="Částka (Kč)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
            <input
              type="text"
              placeholder="Poznámka"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={80}
              className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold text-sm active:scale-[0.99] transition"
          >
            <Plus className="w-4 h-4" />
            Přidat položku
          </button>
        </form>

        {monthAdjustments.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {monthAdjustments.map((adj) => (
              <div
                key={adj.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold">{adj.note}</p>
                  <p className="text-slate-500 dark:text-slate-400">{KIND_LABELS[adj.kind]}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-bold ${
                      adj.kind === 'bonus'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {adj.kind === 'bonus' ? '+' : '−'}
                    {formatCZK(adj.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteAdjustment(adj.id)}
                    aria-label="Smazat položku"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  muted = false,
  positive = false
}: {
  label: string;
  value: string;
  muted?: boolean;
  positive?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="text-slate-600 dark:text-slate-400">{label}</span>
      <span
        className={`font-semibold ${
          positive
            ? 'text-emerald-600 dark:text-emerald-400'
            : muted
            ? 'text-rose-600 dark:text-rose-400'
            : ''
        }`}
      >
        {value}
      </span>
    </div>
  );
}