import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Clock, Layers, TrendingUp } from 'lucide-react';
import { MonthSummary } from '../types/shift';
import { SHIFT_TYPE_LIST, SHIFT_TYPE_META } from '../lib/shiftTypes';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { Card } from '../components/ios/Card';
import { GroupedList } from '../components/ios/GroupedList';
import { ListRow } from '../components/ios/ListRow';

interface OverviewPageProps {
  currentMonth: Date;
  onChangeMonth: (month: Date) => void;
  summary: MonthSummary;
  paidBreak: boolean;
}

export function OverviewPage({
  currentMonth,
  onChangeMonth,
  summary,
  paidBreak
}: OverviewPageProps) {
  return (
    <div className="space-y-5">
      <MonthSwitcher currentMonth={currentMonth} onChangeMonth={onChangeMonth} />

      {/* Apple Health / Fitness Style Summary Cards */}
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

      {/* Recharts Weekly Hours */}
      <Card className="p-4">
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="text-ios-headline text-ios-label">Hodiny po týdnech</h3>
          <span className="text-ios-caption text-ios-secondary">
            {paidBreak ? 'Včetně pauz' : 'Bez neplacených pauz'}
          </span>
        </div>

        {summary.shiftCount === 0 ? (
          <div className="h-44 flex items-center justify-center text-ios-subhead text-ios-secondary">
            V tomto měsíci zatím nejsou žádné směny.
          </div>
        ) : (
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
                  fill="var(--ios-blue)"
                  radius={[8, 8, 8, 8]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Breakdown by Shift Type */}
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
    </div>
  );
}