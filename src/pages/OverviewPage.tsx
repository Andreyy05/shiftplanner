import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { cs } from 'date-fns/locale';
import { CalendarPlus, Clock, Copy, Layers, Printer, TrendingUp } from 'lucide-react';
import { Adjustment, MonthSummary, PaySettings, Shift } from '../types/shift';
import { formatCZK, formatMinutesToHours, getPaidMinutes } from '../lib/calculations';
import { calculateRecentMonthsComparison, formatMonthShiftsAsText, getShiftsInWeek } from '../lib/uxHelpers';
import { SHIFT_TYPE_LIST, SHIFT_TYPE_META } from '../lib/shiftTypes';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { PrintableReport } from '../components/PrintableReport';
import { Card } from '../components/ios/Card';
import { Button } from '../components/ios/Button';
import { GroupedList } from '../components/ios/GroupedList';
import { ListRow } from '../components/ios/ListRow';
import { SegmentedControl } from '../components/ios/SegmentedControl';
import { triggerHaptic } from '../components/ios/haptics';

interface OverviewPageProps {
  currentMonth: Date;
  onChangeMonth: (month: Date) => void;
  shifts: Shift[];
  adjustments: Adjustment[];
  paySettings: PaySettings;
  summary: MonthSummary;
  onAddFirstShift: () => void;
  onCopiedText?: () => void;
}

interface BarDatum {
  label: string;
  value: number;
  detail?: string;
}

function LightweightBarChart({
  items,
  selectedIndex,
  onSelect,
  accentColor = 'var(--ios-blue)',
  heightClass = 'h-44'
}: {
  items: BarDatum[];
  selectedIndex: number | null;
  onSelect?: (index: number) => void;
  accentColor?: string;
  heightClass?: string;
}) {
  const maxVal = Math.max(1, ...items.map((item) => item.value));

  return (
    <div className={`w-full ${heightClass} flex flex-col justify-end select-none`}>
      <div className="relative flex-1 flex items-end gap-1.5 pt-5 pb-1">
        {/* Subtle horizontal reference lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-5 bottom-1 flex flex-col justify-between"
        >
          <div className="border-t border-dashed border-ios-separator/45" />
          <div className="border-t border-dashed border-ios-separator/35" />
          <div className="border-t border-ios-separator/45" />
        </div>

        {items.map((item, index) => {
          const isSelected = selectedIndex === null || selectedIndex === index;
          const pct = item.value > 0 ? Math.max(6, Math.round((item.value / maxVal) * 100)) : 2;
          return (
            <button
              key={`${item.label}-${index}`}
              type="button"
              onClick={() => {
                triggerHaptic(6);
                onSelect?.(index);
              }}
              aria-label={`${item.label}: ${item.value} h`}
              className="relative z-10 flex-1 h-full flex flex-col items-center justify-end group focus:outline-none"
            >
              <span
                className={`mb-1 text-[10px] font-medium tabular-nums transition-opacity ${
                  selectedIndex === index
                    ? 'text-ios-label opacity-100'
                    : item.value > 0
                      ? 'text-ios-secondary opacity-85'
                      : 'opacity-0'
                }`}
              >
                {item.value > 0 ? `${item.value}h` : ''}
              </span>
              <div className="w-full flex-1 flex items-end justify-center">
                <div
                  style={{
                    height: `${pct}%`,
                    backgroundColor:
                      item.value > 0
                        ? isSelected
                          ? accentColor
                          : 'var(--ios-fill)'
                        : 'var(--ios-fill)'
                  }}
                  className="w-full max-w-[28px] rounded-md transition-all duration-200 group-active:scale-95"
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 pt-1.5">
        {items.map((item, index) => (
          <span
            key={`lbl-${item.label}-${index}`}
            className={`flex-1 truncate text-center text-[10px] tabular-nums ${
              selectedIndex === index ? 'font-semibold text-ios-label' : 'text-ios-secondary'
            }`}
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function OverviewPage({
  currentMonth,
  onChangeMonth,
  shifts,
  adjustments,
  paySettings,
  summary,
  onAddFirstShift,
  onCopiedText
}: OverviewPageProps) {
  const [selectedWeekIdx, setSelectedWeekIdx] = useState<number | null>(null);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);
  const [compareRange, setCompareRange] = useState<'6' | '12'>('6');

  const paidBreak = paySettings.paidBreak;

  const selectedWeekShifts = useMemo(() => {
    if (selectedWeekIdx === null) return [];
    return getShiftsInWeek(shifts, summary.month, selectedWeekIdx);
  }, [shifts, summary.month, selectedWeekIdx]);

  const comparisonData = useMemo(
    () =>
      calculateRecentMonthsComparison(
        shifts,
        adjustments,
        paySettings,
        currentMonth,
        compareRange === '12' ? 12 : 6
      ),
    [shifts, adjustments, paySettings, currentMonth, compareRange]
  );

  const weeklyBarItems: BarDatum[] = useMemo(
    () =>
      summary.weeklyHours.map((w) => ({
        label: w.weekLabel,
        value: w.hours
      })),
    [summary.weeklyHours]
  );

  const comparisonBarItems: BarDatum[] = useMemo(
    () =>
      comparisonData.map((m) => ({
        label: m.label,
        value: m.hours,
        detail: `${m.hours} h · ${formatCZK(m.netPay)}`
      })),
    [comparisonData]
  );

  const activeComparison =
    selectedMonthIdx !== null ? comparisonData[selectedMonthIdx] ?? null : null;

  const hasAnyShifts = shifts.length > 0;

  return (
    <>
      <div className="no-print space-y-5">
        <MonthSwitcher
          currentMonth={currentMonth}
          onChangeMonth={(next) => {
            setSelectedWeekIdx(null);
            onChangeMonth(next);
          }}
        />

        {summary.shiftCount === 0 ? (
          <Card className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-ios-blue/12 text-ios-blue flex items-center justify-center mx-auto">
              <CalendarPlus className="w-7 h-7" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <h3 className="text-ios-headline text-ios-label">Zatím tu nejsou žádné směny</h3>
              <p className="text-ios-subhead text-ios-secondary">
                Přidejte svou první směnu a přehled hodin se automaticky spočítá.
              </p>
            </div>
            <Button variant="primary" className="w-full" onClick={onAddFirstShift}>
              Přidat první směnu
            </Button>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2.5">
              <Card className="p-3.5">
                <div className="flex items-center gap-1 text-ios-caption font-semibold text-ios-blue mb-1.5">
                  <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Hodin</span>
                </div>
                <p className="text-[24px] leading-tight font-bold tracking-tight text-ios-label">
                  {summary.totalHours}
                </p>
              </Card>

              <Card className="p-3.5">
                <div className="flex items-center gap-1 text-ios-caption font-semibold text-ios-green mb-1.5">
                  <Layers className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Směn</span>
                </div>
                <p className="text-[24px] leading-tight font-bold tracking-tight text-ios-label">
                  {summary.shiftCount}
                </p>
              </Card>

              <Card className="p-3.5">
                <div className="flex items-center gap-1 text-ios-caption font-semibold text-ios-orange mb-1.5">
                  <TrendingUp className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Průměr</span>
                </div>
                <p className="text-[24px] leading-tight font-bold tracking-tight text-ios-label">
                  {summary.averageHoursPerShift} h
                </p>
              </Card>
            </div>

            <Card className="p-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-ios-headline text-ios-label">Hodiny po týdnech</h3>
                <span className="text-ios-caption text-ios-secondary">
                  {paidBreak ? 'Včetně pauz' : 'Klepněte na sloupec'}
                </span>
              </div>

              <LightweightBarChart
                items={weeklyBarItems}
                selectedIndex={selectedWeekIdx}
                onSelect={(index) =>
                  setSelectedWeekIdx((prev) => (prev === index ? null : index))
                }
                accentColor="var(--ios-blue)"
                heightClass="h-44"
              />
            </Card>

            {selectedWeekIdx !== null && (
              <GroupedList
                header={`Směny v týdnu ${summary.weeklyHours[selectedWeekIdx]?.weekLabel ?? ''}`}
              >
                {selectedWeekShifts.length === 0 ? (
                  <ListRow label="V tomto týdnu nejsou žádné směny" />
                ) : (
                  selectedWeekShifts.map((s) => {
                    const meta = SHIFT_TYPE_META[s.type];
                    const mins = getPaidMinutes(s.startTime, s.endTime, s.breakMinutes, paidBreak);
                    return (
                      <ListRow
                        key={s.id}
                        leftIcon={<span className={`block w-[4px] h-7 rounded-full ${meta.barColor}`} />}
                        label={format(parseISO(s.date), 'EEEE d. M.', { locale: cs })}
                        subtitle={`${s.startTime}–${s.endTime} · ${meta.label}`}
                        value={formatMinutesToHours(mins)}
                      />
                    );
                  })
                )}
              </GroupedList>
            )}

            <GroupedList header="Podle typu směny">
              {SHIFT_TYPE_LIST.map((t) => {
                const hours = Math.round(summary.hoursByType[t] * 100) / 100;
                const pct = summary.totalHours > 0 ? Math.round((hours / summary.totalHours) * 100) : 0;
                const meta = SHIFT_TYPE_META[t];
                return (
                  <ListRow
                    key={t}
                    leftIcon={
                      <span
                        className="block w-3 h-3 rounded-full"
                        style={{ backgroundColor: meta.dotColor }}
                      />
                    }
                    label={meta.label}
                    value={`${hours} h (${pct} %)`}
                  />
                );
              })}
            </GroupedList>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="tinted"
                size="md"
                onClick={async () => {
                  const text = formatMonthShiftsAsText(summary.month, shifts, currentMonth);
                  try {
                    await navigator.clipboard.writeText(text);
                    onCopiedText?.();
                  } catch {
                    // Fallback if clipboard unavailable
                  }
                }}
              >
                <Copy className="w-4 h-4" strokeWidth={1.75} />
                Zkopírovat text
              </Button>
              <Button variant="tinted" size="md" onClick={() => window.print()}>
                <Printer className="w-4 h-4" strokeWidth={1.75} />
                Uložit PDF
              </Button>
            </div>
          </>
        )}

        {/* 6 / 12 Months Comparison */}
        {hasAnyShifts && (
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-ios-headline text-ios-label">Porovnání měsíců</h3>
                {activeComparison && (
                  <p className="text-ios-caption text-ios-secondary">
                    {activeComparison.label}: {activeComparison.hours} h ·{' '}
                    {formatCZK(activeComparison.netPay)}
                  </p>
                )}
              </div>
              <div className="w-36">
                <SegmentedControl
                  ariaLabel="Období porovnání"
                  value={compareRange}
                  onChange={(next) => {
                    setSelectedMonthIdx(null);
                    setCompareRange(next);
                  }}
                  options={[
                    { id: '6', label: '6 měs.' },
                    { id: '12', label: '12 měs.' }
                  ]}
                />
              </div>
            </div>

            <LightweightBarChart
              items={comparisonBarItems}
              selectedIndex={selectedMonthIdx}
              onSelect={(index) =>
                setSelectedMonthIdx((prev) => (prev === index ? null : index))
              }
              accentColor="var(--ios-indigo)"
              heightClass="h-40"
            />
          </Card>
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