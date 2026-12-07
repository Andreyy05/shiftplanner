import { format, parseISO } from 'date-fns';
import { cs } from 'date-fns/locale';
import { MonthSummary, PaySettings, Shift } from '../types/shift';
import { calculateShiftPay, formatCZK, formatMinutesToHours } from '../lib/calculations';
import { SHIFT_TYPE_META } from '../lib/shiftTypes';

interface PrintableReportProps {
  currentMonth: Date;
  shifts: Shift[];
  summary: MonthSummary;
  paySettings: PaySettings;
}

export function PrintableReport({
  currentMonth,
  shifts,
  summary,
  paySettings
}: PrintableReportProps) {
  const monthTitle = format(currentMonth, 'LLLL yyyy', { locale: cs });
  const monthShifts = [...shifts]
    .filter((s) => s.date.startsWith(`${summary.month}-`))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  return (
    <div className="print-only text-black bg-white space-y-4">
      <div className="border-b border-gray-300 pb-3 flex items-baseline justify-between">
        <div>
          <h1 className="text-2xl font-bold capitalize">Výkaz směn – {monthTitle}</h1>
          <p className="text-xs text-gray-600">
            Vygenerováno aplikací Shift Planner · {paySettings.paidBreak ? 'Placené pauzy' : 'Neplacené pauzy odečteny'}
          </p>
        </div>
        <div className="text-right text-sm">
          <div>Celkem: <strong>{summary.totalHours} h</strong> ({summary.shiftCount} směn)</div>
          <div>Hrubá: <strong>{formatCZK(summary.grossPay)}</strong> · Odhad čisté: <strong>{formatCZK(summary.estimatedNetPay)}</strong></div>
        </div>
      </div>

      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-gray-400">
            <th className="py-1.5 pr-2">Datum</th>
            <th className="py-1.5 pr-2">Čas</th>
            <th className="py-1.5 pr-2">Typ</th>
            <th className="py-1.5 pr-2">Pauza</th>
            <th className="py-1.5 pr-2">Odpracováno</th>
            <th className="py-1.5 pr-2 text-right">Hrubá</th>
            <th className="py-1.5 pl-2">Poznámka</th>
          </tr>
        </thead>
        <tbody>
          {monthShifts.map((shift) => {
            const b = calculateShiftPay(shift, paySettings);
            return (
              <tr key={shift.id} className="border-b border-gray-200">
                <td className="py-1.5 pr-2">{format(parseISO(shift.date), 'EEE d. M. yyyy', { locale: cs })}</td>
                <td className="py-1.5 pr-2">{shift.startTime}–{shift.endTime}</td>
                <td className="py-1.5 pr-2">{SHIFT_TYPE_META[shift.type].label}</td>
                <td className="py-1.5 pr-2">{shift.breakMinutes} min</td>
                <td className="py-1.5 pr-2">{formatMinutesToHours(b.paidMinutes)}</td>
                <td className="py-1.5 pr-2 text-right">{formatCZK(b.totalGross)}</td>
                <td className="py-1.5 pl-2 text-gray-600">{shift.note || '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="text-[11px] text-gray-500 pt-2">
        Poznámka: Finanční částky jsou pouze orientační odhad (daň/odvody {paySettings.taxRatePercent} %).
      </p>
    </div>
  );
}