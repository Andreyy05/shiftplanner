import { describe, expect, it } from 'vitest';
import {
  calculateMonthSummary,
  calculateShiftPay,
  getNightMinutes,
  getPaidMinutes,
  getShiftDurationMinutes,
  validateShiftInput
} from '../calculations';
import { applyPresetToDates, getHighlightedPresetId } from '../quickAdd';
import {
  addMinutesToTime,
  buildDateRange,
  formatDurationCzech,
  getContributingShifts
} from '../uxHelpers';
import { createDefaultData, DEFAULT_PAY_SETTINGS, DEFAULT_PRESETS } from '../storage';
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
      date: '2026-12-05',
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
    expect(result.basePay).toBe(1500);
    expect(result.nightPay).toBe(150);
    expect(result.weekendPay).toBe(375);
    expect(result.totalGross).toBe(2025);
  });

  it('aggregates monthly summary including adjustments and net estimate', () => {
    const shifts: Shift[] = [
      {
        id: '1',
        date: '2026-12-01',
        startTime: '08:00',
        endTime: '16:30',
        breakMinutes: 30,
        type: 'morning',
        note: ''
      },
      {
        id: '2',
        date: '2026-12-02',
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
      validateShiftInput({ date: '2026-12-01', startTime: '11:30', endTime: '22:00', breakMinutes: 0 })
    ).toBeNull();
  });
});

describe('quick-add and unpaid-break defaults', () => {
  it('defaults to unpaid breaks (paidBreak: false) for new users and reset data', () => {
    expect(DEFAULT_PAY_SETTINGS.paidBreak).toBe(false);
    expect(createDefaultData().settings.pay.paidBreak).toBe(false);
  });

  it('provides Standard 11:30–22:00 preset with 0 min break and Odpolední (afternoon) type', () => {
    const standard = DEFAULT_PRESETS.find((p) => p.id === 'preset-standard');
    expect(standard).toBeDefined();
    expect(standard?.startTime).toBe('11:30');
    expect(standard?.endTime).toBe('22:00');
    expect(standard?.breakMinutes).toBe(0);
    expect(standard?.type).toBe('afternoon');
    expect(getHighlightedPresetId(DEFAULT_PRESETS, [])).toBe('preset-standard');
  });

  it('creates Standard shift via quick-add and handles duplicates (replace vs add)', () => {
    const standard = DEFAULT_PRESETS[0];
    let counter = 0;
    const nextId = () => `id-${++counter}`;

    const initial = applyPresetToDates([], standard, ['2026-12-10'], 'add', nextId);
    expect(initial).toHaveLength(1);
    expect(initial[0]).toMatchObject({
      date: '2026-12-10',
      startTime: '11:30',
      endTime: '22:00',
      breakMinutes: 0,
      type: 'afternoon'
    });

    const morning = DEFAULT_PRESETS[1];
    const replaced = applyPresetToDates(initial, morning, ['2026-12-10'], 'replace', nextId);
    expect(replaced).toHaveLength(1);
    expect(replaced[0].type).toBe('morning');

    const addedSecond = applyPresetToDates(initial, morning, ['2026-12-10'], 'add', nextId);
    expect(addedSecond).toHaveLength(2);
  });
});

describe('UX range selection and time helpers', () => {
  it('builds inclusive date ranges in both forward and backward directions', () => {
    expect(buildDateRange('2026-12-03', '2026-12-05')).toEqual([
      '2026-12-03',
      '2026-12-04',
      '2026-12-05'
    ]);
    expect(buildDateRange('2026-12-05', '2026-12-03')).toEqual([
      '2026-12-03',
      '2026-12-04',
      '2026-12-05'
    ]);
  });

  it('adds minutes to time wrapping around midnight and formats Czech duration', () => {
    expect(addMinutesToTime('23:30', 60)).toBe('00:30');
    expect(addMinutesToTime('11:30', 30)).toBe('12:00');
    expect(formatDurationCzech(630, false)).toBe('10,5 h');
    expect(formatDurationCzech(480, true)).toBe('8 h, přes půlnoc');
  });

  it('finds contributing shifts for night, weekend, and holiday surcharges', () => {
    const shifts: Shift[] = [
      { id: '1', date: '2026-12-04', startTime: '08:00', endTime: '16:00', breakMinutes: 0, type: 'morning', note: '' },
      { id: '2', date: '2026-12-05', startTime: '22:00', endTime: '06:00', breakMinutes: 0, type: 'night', note: '' },
      { id: '3', date: '2026-12-24', startTime: '10:00', endTime: '18:00', breakMinutes: 0, type: 'custom', note: '' }
    ];
    expect(getContributingShifts(shifts, '2026-12', DEFAULT_PAY_SETTINGS, 'night').map((s) => s.id)).toEqual(['2']);
    expect(getContributingShifts(shifts, '2026-12', DEFAULT_PAY_SETTINGS, 'weekend').map((s) => s.id)).toEqual(['2']);
    expect(getContributingShifts(shifts, '2026-12', DEFAULT_PAY_SETTINGS, 'holiday').map((s) => s.id)).toEqual(['3']);
  });
});