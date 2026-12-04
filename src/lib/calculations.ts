import {
  eachWeekOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDay,
  max as maxDate,
  min as minDate,
  parseISO,
  startOfMonth
} from 'date-fns';
import {
  Adjustment,
  MonthSummary,
  PaySettings,
  Shift,
  ShiftPayBreakdown,
  ShiftType,
  SurchargeConfig,
  WeeklyHoursPoint
} from '../types/shift';
import { isCzechHoliday } from './holidays';

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(time: string): number {
  const match = TIME_REGEX.exec(time);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function doesShiftCrossMidnight(startTime: string, endTime: string): boolean {
  return parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime);
}

/** Total raw shift duration in minutes, supporting shifts crossing midnight. */
export function getShiftDurationMinutes(startTime: string, endTime: string): number {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (end <= start) {
    return 24 * 60 - start + end;
  }
  return end - start;
}

/** Paid shift duration in minutes after deducting unpaid break if configured. */
export function getPaidMinutes(
  startTime: string,
  endTime: string,
  breakMinutes: number,
  paidBreak: boolean
): number {
  const raw = getShiftDurationMinutes(startTime, endTime);
  if (paidBreak) return raw;
  return Math.max(0, raw - Math.max(0, breakMinutes));
}

/**
 * Calculates overlap in minutes with the night window (22:00–06:00).
 * Proportional break deduction is applied when breaks are unpaid.
 */
export function getNightMinutes(
  startTime: string,
  endTime: string,
  breakMinutes: number,
  paidBreak: boolean
): number {
  const start = parseTimeToMinutes(startTime);
  let end = parseTimeToMinutes(endTime);
  if (end <= start) {
    end += 24 * 60;
  }

  const nightIntervals: Array<[number, number]> = [
    [0, 6 * 60], // 00:00 - 06:00
    [22 * 60, 30 * 60], // 22:00 - 06:00 next day
    [46 * 60, 48 * 60] // 22:00 - 24:00 next day
  ];

  let overlap = 0;
  for (const [nStart, nEnd] of nightIntervals) {
    const s = Math.max(start, nStart);
    const e = Math.min(end, nEnd);
    if (e > s) {
      overlap += e - s;
    }
  }

  if (paidBreak || overlap === 0) return overlap;
  const raw = end - start;
  if (raw <= 0) return 0;
  const paidRatio = Math.max(0, raw - Math.max(0, breakMinutes)) / raw;
  return Math.round(overlap * paidRatio);
}

export function isWeekendDate(dateStr: string): boolean {
  const day = getDay(parseISO(dateStr));
  return day === 0 || day === 6;
}

function calcSurchargeAmount(minutes: number, hourlyRate: number, config: SurchargeConfig): number {
  if (minutes <= 0 || config.value <= 0) return 0;
  const hours = minutes / 60;
  if (config.mode === 'percent') {
    return hours * hourlyRate * (config.value / 100);
  }
  return hours * config.value;
}

export function calculateShiftPay(shift: Shift, pay: PaySettings): ShiftPayBreakdown {
  const totalMinutes = getShiftDurationMinutes(shift.startTime, shift.endTime);
  const paidMinutes = getPaidMinutes(shift.startTime, shift.endTime, shift.breakMinutes, pay.paidBreak);
  const nightMinutes = getNightMinutes(shift.startTime, shift.endTime, shift.breakMinutes, pay.paidBreak);
  const isWeekend = isWeekendDate(shift.date);
  const isHoliday = isCzechHoliday(shift.date);
  const crossesMidnight = doesShiftCrossMidnight(shift.startTime, shift.endTime);

  const paidHours = paidMinutes / 60;
  const basePay = paidHours * pay.hourlyRate;
  const nightPay = calcSurchargeAmount(nightMinutes, pay.hourlyRate, pay.nightSurcharge);
  const weekendPay = isWeekend ? calcSurchargeAmount(paidMinutes, pay.hourlyRate, pay.weekendSurcharge) : 0;
  const holidayPay = isHoliday ? calcSurchargeAmount(paidMinutes, pay.hourlyRate, pay.holidaySurcharge) : 0;

  return {
    totalMinutes,
    paidMinutes,
    nightMinutes,
    isWeekend,
    isHoliday,
    crossesMidnight,
    basePay,
    nightPay,
    weekendPay,
    holidayPay,
    totalGross: basePay + nightPay + weekendPay + holidayPay
  };
}

export function calculateMonthSummary(
  month: string,
  shifts: Shift[],
  adjustments: Adjustment[],
  pay: PaySettings
): MonthSummary {
  const monthShifts = shifts.filter((s) => s.date.startsWith(`${month}-`));
  const monthAdjustments = adjustments.filter((a) => a.month === month);

  let totalPaidMinutes = 0;
  let grossBasePay = 0;
  let grossNightPay = 0;
  let grossWeekendPay = 0;
  let grossHolidayPay = 0;

  const hoursByType: Record<ShiftType, number> = {
    morning: 0,
    afternoon: 0,
    night: 0,
    custom: 0
  };

  for (const shift of monthShifts) {
    const breakdown = calculateShiftPay(shift, pay);
    totalPaidMinutes += breakdown.paidMinutes;
    grossBasePay += breakdown.basePay;
    grossNightPay += breakdown.nightPay;
    grossWeekendPay += breakdown.weekendPay;
    grossHolidayPay += breakdown.holidayPay;
    hoursByType[shift.type] += breakdown.paidMinutes / 60;
  }

  const totalHours = Math.round((totalPaidMinutes / 60) * 100) / 100;
  const shiftCount = monthShifts.length;
  const averageHoursPerShift = shiftCount > 0 ? Math.round((totalHours / shiftCount) * 100) / 100 : 0;

  // Weekly hours breakdown for Recharts
  const monthStart = startOfMonth(parseISO(`${month}-01`));
  const monthEnd = endOfMonth(monthStart);
  const weeks = eachWeekOfInterval({ start: monthStart, end: monthEnd }, { weekStartsOn: 1 });

  const weeklyHours: WeeklyHoursPoint[] = weeks.map((weekStart) => {
    const clampedStart = maxDate([weekStart, monthStart]);
    const clampedEnd = minDate([endOfWeek(weekStart, { weekStartsOn: 1 }), monthEnd]);
    const startStr = format(clampedStart, 'yyyy-MM-dd');
    const endStr = format(clampedEnd, 'yyyy-MM-dd');

    const weekShifts = monthShifts.filter((s) => s.date >= startStr && s.date <= endStr);
    const weekMinutes = weekShifts.reduce(
      (acc, s) => acc + getPaidMinutes(s.startTime, s.endTime, s.breakMinutes, pay.paidBreak),
      0
    );

    return {
      weekLabel: `${format(clampedStart, 'd.')}–${format(clampedEnd, 'd.M.')}`,
      hours: Math.round((weekMinutes / 60) * 100) / 100,
      shifts: weekShifts.length
    };
  });

  const grossPay = Math.round(grossBasePay + grossNightPay + grossWeekendPay + grossHolidayPay);
  const taxRate = Math.max(0, Math.min(100, pay.taxRatePercent)) / 100;
  const estimatedTax = Math.round(grossPay * taxRate);

  const bonusesTotal = monthAdjustments
    .filter((a) => a.kind === 'bonus')
    .reduce((sum, a) => sum + a.amount, 0);
  const advancesTotal = monthAdjustments
    .filter((a) => a.kind === 'advance')
    .reduce((sum, a) => sum + a.amount, 0);
  const deductionsTotal = monthAdjustments
    .filter((a) => a.kind === 'deduction')
    .reduce((sum, a) => sum + a.amount, 0);

  const estimatedNetPay = Math.round(grossPay - estimatedTax + bonusesTotal - advancesTotal - deductionsTotal);

  return {
    month,
    totalHours,
    totalPaidMinutes,
    shiftCount,
    averageHoursPerShift,
    weeklyHours,
    hoursByType,
    grossBasePay: Math.round(grossBasePay),
    grossNightPay: Math.round(grossNightPay),
    grossWeekendPay: Math.round(grossWeekendPay),
    grossHolidayPay: Math.round(grossHolidayPay),
    grossPay,
    estimatedTax,
    bonusesTotal,
    advancesTotal,
    deductionsTotal,
    estimatedNetPay
  };
}

export function formatMinutesToHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function formatCZK(amount: number): string {
  return new Intl.NumberFormat('cs-CZ', {
    style: 'currency',
    currency: 'CZK',
    maximumFractionDigits: 0
  }).format(Math.round(amount));
}

export function validateShiftInput(input: {
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
}): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return 'Neplatné datum směny.';
  }
  if (!TIME_REGEX.test(input.startTime) || !TIME_REGEX.test(input.endTime)) {
    return 'Čas musí být ve formátu HH:MM (24h).';
  }
  if (!Number.isFinite(input.breakMinutes) || input.breakMinutes < 0 || input.breakMinutes > 720) {
    return 'Pauza musí být mezi 0 a 720 minutami.';
  }
  const duration = getShiftDurationMinutes(input.startTime, input.endTime);
  if (duration <= 0 || duration > 24 * 60) {
    return 'Délka směny musí být kladná (max 24 hodin).';
  }
  if (input.breakMinutes >= duration) {
    return 'Pauza nemůže být delší nebo stejná jako celá směna.';
  }
  return null;
}