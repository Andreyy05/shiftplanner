import { addDays, format, parseISO } from 'date-fns';
import { Shift } from '../types/shift';
import { doesShiftCrossMidnight } from './calculations';
import { SHIFT_TYPE_META } from './shiftTypes';

function escapeICSText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatICSDateTime(dateStr: string, timeStr: string): string {
  return `${dateStr.replace(/-/g, '')}T${timeStr.replace(':', '')}00`;
}

/** Generates an RFC 5545 .ics calendar file for all shifts in the given YYYY-MM month. */
export function exportMonthToICS(month: string, shifts: Shift[]): string {
  const monthShifts = [...shifts]
    .filter((s) => s.date.startsWith(`${month}-`))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const nowStamp = format(new Date(), "yyyyMMdd'T'HHmmss'Z'");
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shift Planner//CZ//1.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  for (const shift of monthShifts) {
    const crossesMidnight = doesShiftCrossMidnight(shift.startTime, shift.endTime);
    const endDateStr = crossesMidnight
      ? format(addDays(parseISO(shift.date), 1), 'yyyy-MM-dd')
      : shift.date;

    const typeLabel = SHIFT_TYPE_META[shift.type].label;
    const summary = escapeICSText(`Směna (${typeLabel}) ${shift.startTime}–${shift.endTime}`);
    const descParts = [`Typ: ${typeLabel}`, `Pauza: ${shift.breakMinutes} min`];
    if (shift.note) descParts.push(`Poznámka: ${shift.note}`);
    const description = escapeICSText(descParts.join('\n'));

    lines.push(
      'BEGIN:VEVENT',
      `UID:${shift.id}@shift-planner.local`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${formatICSDateTime(shift.date, shift.startTime)}`,
      `DTEND:${formatICSDateTime(endDateStr, shift.endTime)}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}