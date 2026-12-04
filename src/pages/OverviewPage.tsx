import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Clock3, Layers, TrendingUp } from 'lucide-react';
import { MonthSummary } from '../types/shift';
import { SHIFT_TYPE_LIST, SHIFT_TYPE_META } from '../lib/shiftTypes';
import { MonthSwitcher } from '../components/MonthSwitcher';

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
    <div className="space-y-4">
      <MonthSwitcher currentMonth={currentMonth} onChangeMonth={onChangeMonth} />

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            <Clock3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Celkem</span>
          </div>
          <p className="text-xl font-bold">{summary.totalHours} h</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Směn</span>
          </div>
          <p className="text-xl font-bold">{summary.shiftCount}</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Průměr</span>
          </div>
          <p className="text-xl font-bold">{summary.averageHoursPerShift} h</p>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
        {paidBreak
          ? 'Pauzy jsou nastaveny jako placené (započítány do hodin).'
          : 'Neplacené pauzy jsou automaticky odečteny z odpracované doby.'}
      </p>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
        <h2 className="text-sm font-bold mb-3">Odpracované hodiny po týdnech</h2>
        {summary.shiftCount === 0 ? (
          <div className="h-48 flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
            V tomto měsíci zatím nejsou žádné směny.
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.weeklyHours} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="weekLabel" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} unit="h" />
                <Tooltip
                  formatter={(value: number) => [`${value} h`, 'Odpracováno']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: 'none',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="hours" fill="#2563eb" radius={[8, 8, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
        <h2 className="text-sm font-bold mb-3">Rozdělení podle typu směny</h2>
        <div className="space-y-2.5">
          {SHIFT_TYPE_LIST.map((t) => {
            const hours = Math.round(summary.hoursByType[t] * 100) / 100;
            const pct = summary.totalHours > 0 ? Math.round((hours / summary.totalHours) * 100) : 0;
            const meta = SHIFT_TYPE_META[t];
            return (
              <div key={t}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className={`w-2.5 h-2.5 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </span>
                  <span className="font-semibold">
                    {hours} h ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${meta.dotClass} transition-all duration-300`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}