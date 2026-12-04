import { describe, expect, it } from 'vitest';
import {
  calculateMonthSummary,
  calculateShiftPay,
  getNightMinutes,
  getPaidMinutes,
  getShiftDurationMinutes,
  validateShiftInput
} from '../calculations';
import { DEFAULT_PAY_SETTINGS } from '../storage';
import { Shift } from '../../types/shift';

describe('shift duration and break calculations', () => {
  it('calculates standard daytime shift duration and deducts unpaid break', () => {
    expect(getShiftDurationMinutes('11:30', '22:00')).toBe(630);
    expect(getPaidMinutes('11:30', '22:00', 30, false)).toBe(600);
    expect(getPaidMinutes('11:30', '22:00', 30, true)).toBe(630);
  });

  it('handles shifts crossing midnight accurately', () => {
    expect(getShiftDurationMinutes('22:00', '06:00')).toBe(480);
    expect(getPaidMinutes('22:00', '06:00', 30, false)).toBe(450);
    expect(getShiftDurationMinutes('18:00', '02:30')).toBe(510);
  });

  it('computes night minutes (22:00-06:00) for overnight shifts', () => {
    expect(getNightMinutes('22:00', '06:00', 0, true)).toBe(480);
    expect(getNightMinutes('18:00', '02:00', 0, true)).toBe(240);
    expect(getNightMinutes('08:00', '16:00', 30, false)).toBe(0);
  });
});

describe('pay and month summary calculations', () => {
  it('calculates base pay + night + weekend surcharges', () => {
    const saturdayNight: Shift = {
      id: '1',
      date: '2026-12-05', // Saturday
      startTime: '22:00',
      endTime: '06:00',
      breakMinutes: 30,
      type: 'night',
      note: ''
    };
    const pay = {
      ...DEFAULT_PAY_SETTINGS,
      hourlyRate: 200,
      paidBreak: false,
      nightSurcharge: { mode: 'percent' as const, value: 10 },
      weekendSurcharge: { mode: 'fixed' as const, value: 50 },
      holidaySurcharge: { mode: 'percent' as const, value: 100 }
    };

    const result = calculateShiftPay(saturdayNight, pay);
    // 7.5 paid hours * 200 = 1500
    expect(result.basePay).toBe(1500);
    // 7.5h night * 200 * 10% = 150
    expect(result.nightPay).toBe(150);
    // 7.5h weekend * 50 = 375
    expect(result.weekendPay).toBe(375);
    expect(result.totalGross).toBe(2025);
  });

  it('aggregates monthly summary including adjustments and net estimate', () => {
    const shifts: Shift[] = [
      {
        id: '1',
        date: '2026-12-01', // Tuesday
        startTime: '08:00',
        endTime: '16:30',
        breakMinutes: 30,
        type: 'morning',
        note: ''
      },
      {
        id: '2',
        date: '2026-12-02', // Wednesday
        startTime: '08:00',
        endTime: '16:30',
        breakMinutes: 30,
        type: 'morning',
        note: ''
      }
    ];
    const summary = calculateMonthSummary(
      '2026-12',
      shifts,
      [
        { id: 'a1', month: '2026-12', kind: 'bonus', amount: 1000, note: 'Prémie', createdAt: '' },
        { id: 'a2', month: '2026-12', kind: 'advance', amount: 500, note: 'Záloha', createdAt: '' }
      ],
      { ...DEFAULT_PAY_SETTINGS, hourlyRate: 200, taxRatePercent: 15 }
    );

    expect(summary.shiftCount).toBe(2);
    expect(summary.totalHours).toBe(16);
    expect(summary.averageHoursPerShift).toBe(8);
    expect(summary.grossPay).toBe(3200);
    expect(summary.estimatedTax).toBe(480);
    expect(summary.estimatedNetPay).toBe(3200 - 480 + 1000 - 500);
  });
});

describe('shift input validation', () => {
  it('rejects invalid break or invalid time format', () => {
    expect(
      validateShiftInput({ date: '2026-12-01', startTime: '08:00', endTime: '16:00', breakMinutes: 480 })
    ).not.toBeNull();
    expect(
      validateShiftInput({ date: '2026-12-01', startTime: '25:00', endTime: '16:00', breakMinutes: 30 })
    ).not.toBeNull();
    expect(
      validateShiftInput({ date: '2026-12-01', startTime: '11:30', endTime: '22:00', breakMinutes: 30 })
    ).toBeNull();
  });
});