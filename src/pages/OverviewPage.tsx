import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { cs } from 'date-fns/locale';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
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

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.weeklyHours} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="2 4"
                      vertical={false}
                      stroke="var(--ios-separator)"
                      strokeOpacity={0.45}
                    />
                    <XAxis
                      dataKey="weekLabel"
                      tick={{ fontSize: 11, fill: 'var(--ios-secondary-label)' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--ios-secondary-label)' }}
                      tickLine={false}
                      axisLine={false}
                      unit="h"
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--ios-fill)' }}
                      formatter={(value: number) => [`${value} h`, 'Odpracováno']}
                      contentStyle={{
                        backgroundColor: 'var(--ios-elevated)',
                        color: 'var(--ios-label)',
                        borderRadius: '12px',
                        border: '0.5px solid var(--ios-separator)',
                        fontSize: '13px'
                      }}
                    />
                    <Bar
                      dataKey="hours"
                      radius={[8, 8, 8, 8]}
                      maxBarSize={32}
                      onClick={(_, index) => {
                        triggerHaptic(6);
                        setSelectedWeekIdx((prev) => (prev === index ? null : index));
                      }}
                      className="cursor-pointer"
                    >
                      {summary.weeklyHours.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            selectedWeekIdx === null || selectedWeekIdx === index
                              ? 'var(--ios-blue)'
                              : 'var(--ios-fill)'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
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
              <h3 className="text-ios-headline text-ios-label">Porovnání měsíců</h3>
              <div className="w-36">
                <SegmentedControl
                  ariaLabel="Období porovnání"
                  value={compareRange}
                  onChange={setCompareRange}
                  options={[
                    { id: '6', label: '6 měs.' },
                    { id: '12', label: '12 měs.' }
                  ]}
                />
              </div>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="2 4"
                    vertical={false}
                    stroke="var(--ios-separator)"
                    strokeOpacity={0.45}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: 'var(--ios-secondary-label)' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--ios-secondary-label)' }}
                    tickLine={false}
                    axisLine={false}
                    unit="h"
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--ios-fill)' }}
                    formatter={(value: number, _name, item) => [
                      `${value} h · ${formatCZK(item.payload.netPay)}`,
                      'Měsíc'
                    ]}
                    contentStyle={{
                      backgroundColor: 'var(--ios-elevated)',
                      color: 'var(--ios-label)',
                      borderRadius: '12px',
                      border: '0.5px solid var(--ios-separator)',
                      fontSize: '12px'
                    }}
                  />
                  <Bar
                    dataKey="hours"
                    fill="var(--ios-indigo)"
                    radius={[6, 6, 6, 6]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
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