import { useState } from 'react';
import { Info, Plus } from 'lucide-react';
import { Adjustment, AdjustmentKind, MonthSummary, PaySettings } from '../types/shift';
import { formatCZK } from '../lib/calculations';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { Card } from '../components/ios/Card';
import { GroupedList } from '../components/ios/GroupedList';
import { ListRow } from '../components/ios/ListRow';
import { SegmentedControl } from '../components/ios/SegmentedControl';
import { Button } from '../components/ios/Button';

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
    <div className="space-y-5">
      <MonthSwitcher currentMonth={currentMonth} onChangeMonth={onChangeMonth} />

      {/* Apple Wallet / Health Hero Card */}
      <Card className="p-5">
        <p className="text-ios-footnote font-semibold uppercase tracking-wide text-ios-blue">
          Odhad čisté výplaty
        </p>
        <p className="text-[34px] leading-tight font-bold tracking-tight text-ios-label mt-1">
          {formatCZK(summary.estimatedNetPay)}
        </p>
        <div className="mt-4 pt-3 ios-hairline-t flex items-center justify-between text-ios-footnote text-ios-secondary">
          <span>
            Hrubá: <strong className="text-ios-label">{formatCZK(summary.grossPay)}</strong>
          </span>
          <span>
            Sazba: <strong className="text-ios-label">{paySettings.hourlyRate} Kč/h</strong>
          </span>
        </div>
      </Card>

      {/* Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-ios-card bg-ios-orange/12 px-4 py-3 text-ios-footnote text-ios-label">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-ios-orange" strokeWidth={2} />
        <p>
          <strong>Orientační odhad:</strong> Výpočet je pouze orientační (srážka {paySettings.taxRatePercent} %). Skutečná mzda se může lišit.
        </p>
      </div>

      {/* Breakdown */}
      <GroupedList header="Rozpis výpočtu">
        <ListRow label="Základní mzda" value={formatCZK(summary.grossBasePay)} />
        <ListRow label="Noční příplatek (22:00–06:00)" value={formatCZK(summary.grossNightPay)} />
        <ListRow label="Víkendový příplatek" value={formatCZK(summary.grossWeekendPay)} />
        <ListRow label="Sváteční příplatek" value={formatCZK(summary.grossHolidayPay)} />
        <ListRow
          label={`Odhad daně (${paySettings.taxRatePercent} %)`}
          value={<span className="text-ios-red">−{formatCZK(summary.estimatedTax)}</span>}
        />
        {summary.bonusesTotal > 0 && (
          <ListRow
            label="Bonusy"
            value={<span className="text-ios-green">+{formatCZK(summary.bonusesTotal)}</span>}
          />
        )}
        {summary.advancesTotal > 0 && (
          <ListRow
            label="Vyplacené zálohy"
            value={<span className="text-ios-red">−{formatCZK(summary.advancesTotal)}</span>}
          />
        )}
        {summary.deductionsTotal > 0 && (
          <ListRow
            label="Ostatní srážky"
            value={<span className="text-ios-red">−{formatCZK(summary.deductionsTotal)}</span>}
          />
        )}
      </GroupedList>

      {/* Add Adjustment */}
      <form onSubmit={handleAdd} className="space-y-3">
        <div className="px-4 text-ios-footnote uppercase tracking-wide text-ios-secondary">
          Zálohy, bonusy a srážky
        </div>

        <SegmentedControl
          ariaLabel="Typ položky"
          value={kind}
          onChange={setKind}
          options={[
            { id: 'bonus', label: 'Bonus' },
            { id: 'advance', label: 'Záloha' },
            { id: 'deduction', label: 'Srážka' }
          ]}
        />

        <GroupedList>
          <ListRow
            label="Částka (Kč)"
            rightControl={
              <input
                type="number"
                min={1}
                step={1}
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-28 bg-transparent text-right text-ios-body text-ios-label placeholder:text-ios-tertiary focus:outline-none"
              />
            }
          />
          <div className="px-4 py-2.5 bg-ios-card">
            <input
              type="text"
              placeholder="Poznámka (nepovinné)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={80}
              className="w-full bg-transparent text-ios-body text-ios-label placeholder:text-ios-tertiary focus:outline-none min-h-[28px]"
            />
          </div>
        </GroupedList>

        <Button type="submit" variant="tinted" className="w-full">
          <Plus className="w-4 h-4" strokeWidth={2} />
          Přidat položku
        </Button>
      </form>

      {monthAdjustments.length > 0 && (
        <GroupedList header="Položky v měsíci" footer="Přejetím doleva položku smažete.">
          {monthAdjustments.map((adj) => (
            <ListRow
              key={adj.id}
              label={adj.note}
              subtitle={KIND_LABELS[adj.kind]}
              onSwipeDelete={() => onDeleteAdjustment(adj.id)}
              value={
                <span className={adj.kind === 'bonus' ? 'text-ios-green font-semibold' : 'text-ios-red font-semibold'}>
                  {adj.kind === 'bonus' ? '+' : '−'}
                  {formatCZK(adj.amount)}
                </span>
              }
            />
          ))}
        </GroupedList>
      )}
    </div>
  );
}