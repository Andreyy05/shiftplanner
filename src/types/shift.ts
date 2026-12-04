export type ShiftType = 'morning' | 'afternoon' | 'night' | 'custom';

export interface Shift {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm (<= startTime means crosses midnight)
  breakMinutes: number;
  type: ShiftType;
  note: string;
}

export interface ShiftPreset {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  type: ShiftType;
}

export type SurchargeMode = 'percent' | 'fixed';

export interface SurchargeConfig {
  mode: SurchargeMode;
  value: number;
}

export interface PaySettings {
  hourlyRate: number;
  paidBreak: boolean;
  taxRatePercent: number;
  nightSurcharge: SurchargeConfig;
  weekendSurcharge: SurchargeConfig;
  holidaySurcharge: SurchargeConfig;
}

export type AdjustmentKind = 'bonus' | 'advance' | 'deduction';

export interface Adjustment {
  id: string;
  month: string; // YYYY-MM
  kind: AdjustmentKind;
  amount: number;
  note: string;
  createdAt: string;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings {
  theme: ThemeMode;
  pay: PaySettings;
}

export interface AppData {
  version: number;
  shifts: Shift[];
  presets: ShiftPreset[];
  adjustments: Adjustment[];
  settings: AppSettings;
}

export interface ShiftPayBreakdown {
  totalMinutes: number;
  paidMinutes: number;
  nightMinutes: number;
  isWeekend: boolean;
  isHoliday: boolean;
  crossesMidnight: boolean;
  basePay: number;
  nightPay: number;
  weekendPay: number;
  holidayPay: number;
  totalGross: number;
}

export interface WeeklyHoursPoint {
  weekLabel: string;
  hours: number;
  shifts: number;
}

export interface MonthSummary {
  month: string; // YYYY-MM
  totalHours: number;
  totalPaidMinutes: number;
  shiftCount: number;
  averageHoursPerShift: number;
  weeklyHours: WeeklyHoursPoint[];
  hoursByType: Record<ShiftType, number>;
  grossBasePay: number;
  grossNightPay: number;
  grossWeekendPay: number;
  grossHolidayPay: number;
  grossPay: number;
  estimatedTax: number;
  bonusesTotal: number;
  advancesTotal: number;
  deductionsTotal: number;
  estimatedNetPay: number;
}