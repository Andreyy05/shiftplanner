import { addDays, endOfWeek, format, parseISO, startOfWeek, subMonths } from 'date-fns';
import { cs } from 'date-fns/locale';
import { Adjustment, PaySettings, Shift } from '../types/shift';
import {
  calculateShiftPay,
  doesShiftCrossMidnight,
  getPaidMinutes,
  calculateMonthSummary,
  parseTimeToMinutes
} from './calculations';

/** Builds an inclusive list of YYYY-MM-DD strings between two dates (any order). */
export function buildDateRange(startDateStr: string, endDateStr: string): string[] {
  const a = parseISO(startDateStr);
  const b = parseISO(endDateStr);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return [];

  const [from, to] = a <= b ? [a, b] : [b, a];
  const result: string[] = [];
  let cursor = from;
  let guard = 0;
  while (cursor <= to && guard < 62) {
    result.push(format(cursor, 'yyyy-MM-dd'));
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return result;
}

/** Adds minutes to an HH:mm time string, wrapping around 24 hours. */
export function addMinutesToTime(timeStr: string, deltaMinutes: number): string {
  const total = (parseTimeToMinutes(timeStr) + deltaMinutes + 24 * 60) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Formats shift duration in Czech, e.g. "10,5 h, přes půlnoc". */
export function formatDurationCzech(minutes: number, crossesMidnight: boolean): string {
  const hours = Math.round((minutes / 60) * 10) / 10;
  const formatted = String(hours).replace('.', ',');
  return crossesMidnight ? `${formatted} h, přes půlnoc` : `${formatted} h`;
}

/** Returns shifts belonging to the week containing weekLabel or matching start/end dates. */
export function getShiftsInWeek(shifts: Shift[], month: string, weekIndex: number): Shift[] {
  const monthShifts = shifts.filter((s) => s.date.startsWith(`${month}-`));
  if (monthShifts.length === 0) return [];
  const monthStart = parseISO(`${month}-01`);
  const firstWeekStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const targetStart = addDays(firstWeekStart, weekIndex * 7);
  const targetEnd = endOfWeek(targetStart, { weekStartsOn: 1 });
  const startStr = format(targetStart, 'yyyy-MM-dd');
  const endStr = format(targetEnd, 'yyyy-MM-dd');

  return monthShifts
    .filter((s) => s.date >= startStr && s.date <= endStr)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
}

/** Returns shifts in a given month that contributed to night, weekend, or holiday surcharges. */
export function getContributingShifts(
  shifts: Shift[],
  month: string,
  pay: PaySettings,
  category: 'night' | 'weekend' | 'holiday'
): Shift[] {
  return shifts
    .filter((s) => s.date.startsWith(`${month}-`))
    .filter((s) => {
      const b = calculateShiftPay(s, pay);
      if (category === 'night') return b.nightPay > 0;
      if (category === 'weekend') return b.weekendPay > 0;
      return b.holidayPay > 0;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Summarizes current week hours and pay for the PayPage "Za týden" toggle. */
export function calculateWeekPaySummary(
  shifts: Shift[],
  pay: PaySettings,
  referenceDate: Date = new Date()
) {
  const wStart = format(startOfWeek(referenceDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
  const wEnd = format(endOfWeek(referenceDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
  const weekShifts = shifts.filter((s) => s.date >= wStart && s.date <= wEnd);

  let basePay = 0;
  let nightPay = 0;
  let weekendPay = 0;
  let holidayPay = 0;
  let paidMinutes = 0;

  for (const s of weekShifts) {
    const b = calculateShiftPay(s, pay);
    basePay += b.basePay;
    nightPay += b.nightPay;
    weekendPay += b.weekendPay;
    holidayPay += b.holidayPay;
    paidMinutes += getPaidMinutes(s.startTime, s.endTime, s.breakMinutes, pay.paidBreak);
  }

  const grossPay = Math.round(basePay + nightPay + weekendPay + holidayPay);
  const estimatedTax = Math.round(grossPay * (Math.max(0, Math.min(100, pay.taxRatePercent)) / 100));

  return {
    weekLabel: `${format(parseISO(wStart), 'd.M.')}–${format(parseISO(wEnd), 'd.M.')}`,
    shiftCount: weekShifts.length,
    totalHours: Math.round((paidMinutes / 60) * 100) / 100,
    grossBasePay: Math.round(basePay),
    grossNightPay: Math.round(nightPay),
    grossWeekendPay: Math.round(weekendPay),
    grossHolidayPay: Math.round(holidayPay),
    grossPay,
    estimatedTax,
    estimatedNetPay: Math.round(grossPay - estimatedTax),
    crossesMidnightCount: weekShifts.filter((s) => doesShiftCrossMidnight(s.startTime, s.endTime)).length
  };
}

const LAST_SHIFT_KEY = 'shift_planner_last_shift_v1';

export interface LastShiftDefaults {
  startTime: string;
  endTime: string;
  breakMinutes: number;
  type: Shift['type'];
}

export function loadLastShiftDefaults(): LastShiftDefaults | null {
  try {
    const raw = localStorage.getItem(LAST_SHIFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LastShiftDefaults;
  } catch {
    return null;
  }
}

export function saveLastShiftDefaults(defaults: LastShiftDefaults): void {
  try {
    localStorage.setItem(LAST_SHIFT_KEY, JSON.stringify(defaults));
  } catch {
    // Ignore storage quota errors
  }
}


export interface MonthlyComparisonPoint {
  monthKey: string;
  label: string;
  hours: number;
  netPay: number;
  shifts: number;
}

/** Computes hours and estimated net pay for the last N months ending at referenceMonth. */
export function calculateRecentMonthsComparison(
  shifts: Shift[],
  adjustments: Adjustment[],
  pay: PaySettings,
  referenceMonth: Date,
  monthsCount: 6 | 12 = 6
): MonthlyComparisonPoint[] {
  const result: MonthlyComparisonPoint[] = [];
  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = subMonths(referenceMonth, i);
    const monthKey = format(d, 'yyyy-MM');
    const summary = calculateMonthSummary(monthKey, shifts, adjustments, pay);
    result.push({
      monthKey,
      label: format(d, 'LLL', { locale: cs }),
      hours: summary.totalHours,
      netPay: summary.estimatedNetPay,
      shifts: summary.shiftCount
    });
  }
  return result;
}
/** Formats a month's shifts into a clean Czech plain-text summary for WhatsApp/Messenger. */
export function formatMonthShiftsAsText(month: string, shifts: Shift[], referenceMonth: Date): string {
  const monthShifts = [...shifts]
    .filter((s) => s.date.startsWith(`${month}-`))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const title = format(referenceMonth, 'LLLL yyyy', { locale: cs });
  const header = `Rozpis směn – ${title.charAt(0).toUpperCase() + title.slice(1)}`;

  if (monthShifts.length === 0) {
    return `${header}\nZatím žádné směny.`;
  }

  const lines = monthShifts.map((s) => {
    const dayStr = format(parseISO(s.date), 'EEE d. M.', { locale: cs });
    const notePart = s.note ? ` (${s.note})` : '';
    return `• ${dayStr}: ${s.startTime}–${s.endTime}${notePart}`;
  });

  return [header, ...lines].join('\n');
}
