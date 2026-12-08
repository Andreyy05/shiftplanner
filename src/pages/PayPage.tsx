import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { cs } from 'date-fns/locale';
import { ChevronDown, Info, Plus, Printer, Wallet } from 'lucide-react';
import { Adjustment, AdjustmentKind, MonthSummary, PaySettings, Shift } from '../types/shift';
import { formatCZK } from '../lib/calculations';
import { calculateWeekPaySummary, getContributingShifts } from '../lib/uxHelpers';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { PrintableReport } from '../components/PrintableReport';
import { Card } from '../components/ios/Card';
import { GroupedList } from '../components/ios/GroupedList';
import { ListRow } from '../components/ios/ListRow';
import { SegmentedControl } from '../components/ios/SegmentedControl';
import { Button } from '../components/ios/Button';
import { triggerHaptic } from '../components/ios/haptics';

interface PayPageProps {
  currentMonth: Date;
  onChangeMonth: (month: Date) => void;
  monthKey: string;
  shifts: Shift[];
  summary: MonthSummary;
  paySettings: PaySettings;
  adjustments: Adjustment[];
  onAddAdjustment: (adj: Omit<Adjustment, 'id' | 'createdAt'>) => void;
  onDeleteAdjustment: (id: string) => void;
  onAddFirstShift: () => void;
}

const KIND_LABELS: Record<AdjustmentKind, string> = {
  bonus: 'Bonus / prémie',
  advance: 'Záloha',
  deduction: 'Srážka'
};

type PayScope = 'month' | 'week';
type SurchargeCategory = 'night' | 'weekend' | 'holiday';

export function PayPage({
  currentMonth,
  onChangeMonth,
  monthKey,
  shifts,
  summary,
  paySettings,
  adjustments,
  onAddAdjustment,
  onDeleteAdjustment,
  onAddFirstShift
}: PayPageProps) {
  const [scope, setScope] = useState<PayScope>('month');
  const [expandedCategory, setExpandedCategory] = useState<SurchargeCategory | null>(null);
  const [kind, setKind] = useState<AdjustmentKind>('bonus');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const weekSummary = useMemo(
    () => calculateWeekPaySummary(shifts, paySettings, new Date()),
    [shifts, paySettings]
  );

  const contributingShifts = useMemo(() => {
    if (!expandedCategory) return [];
    return getContributingShifts(shifts, monthKey, paySettings, expandedCategory);
  }, [shifts, monthKey, paySettings, expandedCategory]);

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

  const activeNet = scope === 'month' ? summary.estimatedNetPay : weekSummary.estimatedNetPay;
  const activeGross = scope === 'month' ? summary.grossPay : weekSummary.grossPay;
  const activeBase = scope === 'month' ? summary.grossBasePay : weekSummary.grossBasePay;
  const activeNight = scope === 'month' ? summary.grossNightPay : weekSummary.grossNightPay;
  const activeWeekend = scope === 'month' ? summary.grossWeekendPay : weekSummary.grossWeekendPay;
  const activeHoliday = scope === 'month' ? summary.grossHolidayPay : weekSummary.grossHolidayPay;
  const activeTax = scope === 'month' ? summary.estimatedTax : weekSummary.estimatedTax;

  const toggleCategory = (cat: SurchargeCategory) => {
    triggerHaptic(6);
    setExpandedCategory((prev) => (prev === cat ? null : cat));
  };

  return (
    <>
      <div className="no-print space-y-5">
        <MonthSwitcher currentMonth={currentMonth} onChangeMonth={onChangeMonth} />

        <SegmentedControl
          ariaLabel="Období výpočtu"
          value={scope}
          onChange={(next) => {
            setScope(next);
            setExpandedCategory(null);
          }}
          options={[
            { id: 'month', label: 'Za měsíc' },
            { id: 'week', label: `Za týden (${weekSummary.weekLabel})` }
          ]}
        />

        {scope === 'month' && summary.shiftCount === 0 && monthAdjustments.length === 0 ? (
          <Card className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-ios-blue/12 text-ios-blue flex items-center justify-center mx-auto">
              <Wallet className="w-7 h-7" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <h3 className="text-ios-headline text-ios-label">Zatím nulový odhad výplaty</h3>
              <p className="text-ios-subhead text-ios-secondary">
                Přidejte první směnu v tomto měsíci pro výpočet mzdy a příplatků.
              </p>
            </div>
            <Button variant="primary" className="w-full" onClick={onAddFirstShift}>
              Přidat první směnu
            </Button>
          </Card>
        ) : (
          <>
            <Card className="p-5">
              <p className="text-ios-footnote font-semibold uppercase tracking-wide text-ios-blue">
                {scope === 'month' ? 'Odhad čisté výplaty (měsíc)' : 'Odhad čisté výplaty (týden)'}
              </p>
              <p className="text-[34px] leading-tight font-bold tracking-tight text-ios-label mt-1">
                {formatCZK(activeNet)}
              </p>
              <div className="mt-4 pt-3 ios-hairline-t flex items-center justify-between text-ios-footnote text-ios-secondary">
                <span>
                  Hrubá: <strong className="text-ios-label">{formatCZK(activeGross)}</strong>
                </span>
                <span>
                  Sazba: <strong className="text-ios-label">{paySettings.hourlyRate} Kč/h</strong>
                </span>
              </div>
            </Card>

            <div className="flex items-start gap-2.5 rounded-ios-card bg-ios-orange/12 px-4 py-3 text-ios-footnote text-ios-label">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-ios-orange" strokeWidth={2} />
              <p>
                <strong>Orientační odhad:</strong> Výpočet je pouze orientační (srážka {paySettings.taxRatePercent} %). Skutečná mzda se může lišit.
              </p>
            </div>

            <GroupedList
              header="Rozpis výpočtu"
              footer={scope === 'month' ? 'Klepnutím na příplatek zobrazíte započítané směny.' : undefined}
            >
              <ListRow label="Základní mzda" value={formatCZK(activeBase)} />
              <ListRow
                label="Noční příplatek (22:00–06:00)"
                onClick={scope === 'month' ? () => toggleCategory('night') : undefined}
                value={
                  <span className="inline-flex items-center gap-1">
                    {formatCZK(activeNight)}
                    {scope === 'month' && activeNight > 0 && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          expandedCategory === 'night' ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </span>
                }
              />
              <ListRow
                label="Víkendový příplatek"
                onClick={scope === 'month' ? () => toggleCategory('weekend') : undefined}
                value={
                  <span className="inline-flex items-center gap-1">
                    {formatCZK(activeWeekend)}
                    {scope === 'month' && activeWeekend > 0 && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          expandedCategory === 'weekend' ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </span>
                }
              />
              <ListRow
                label="Sváteční příplatek"
                onClick={scope === 'month' ? () => toggleCategory('holiday') : undefined}
                value={
                  <span className="inline-flex items-center gap-1">
                    {formatCZK(activeHoliday)}
                    {scope === 'month' && activeHoliday > 0 && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          expandedCategory === 'holiday' ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </span>
                }
              />
              <ListRow
                label={`Odhad daně (${paySettings.taxRatePercent} %)`}
                value={<span className="text-ios-red">−{formatCZK(activeTax)}</span>}
              />
              {scope === 'month' && summary.bonusesTotal > 0 && (
                <ListRow
                  label="Bonusy"
                  value={<span className="text-ios-green">+{formatCZK(summary.bonusesTotal)}</span>}
                />
              )}
              {scope === 'month' && summary.advancesTotal > 0 && (
                <ListRow
                  label="Vyplacené zálohy"
                  value={<span className="text-ios-red">−{formatCZK(summary.advancesTotal)}</span>}
                />
              )}
              {scope === 'month' && summary.deductionsTotal > 0 && (
                <ListRow
                  label="Ostatní srážky"
                  value={<span className="text-ios-red">−{formatCZK(summary.deductionsTotal)}</span>}
                />
              )}
            </GroupedList>

            {scope === 'month' && expandedCategory && (
              <GroupedList
                header={
                  expandedCategory === 'night'
                    ? 'Směny s nočním příplatkem'
                    : expandedCategory === 'weekend'
                    ? 'Směny o víkendu'
                    : 'Směny ve svátek'
                }
              >
                {contributingShifts.length === 0 ? (
                  <ListRow label="Žádné směny v této kategorii" />
                ) : (
                  contributingShifts.map((s) => (
                    <ListRow
                      key={s.id}
                      label={format(parseISO(s.date), 'EEEE d. M.', { locale: cs })}
                      value={`${s.startTime}–${s.endTime}`}
                    />
                  ))
                )}
              </GroupedList>
            )}

            <Button variant="tinted" className="w-full" onClick={() => window.print()}>
              <Printer className="w-4 h-4" strokeWidth={1.75} />
              Vytisknout / uložit PDF
            </Button>
          </>
        )}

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
                  inputMode="numeric"
                  enterKeyHint="done"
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
                enterKeyHint="done"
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

      <PrintableReport
        currentMonth={currentMonth}
        shifts={shifts}
        summary={summary}
        paySettings={paySettings}
      />
    </>
  );
}