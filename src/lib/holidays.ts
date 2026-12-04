import { addDays, format, parseISO } from 'date-fns';

const FIXED_CZECH_HOLIDAYS = new Set([
  '01-01', // Den obnovy samostatného českého státu / Nový rok
  '05-01', // Svátek práce
  '05-08', // Den vítězství
  '07-05', // Den slovanských věrozvěstů Cyrila a Metoděje
  '07-06', // Den upálení mistra Jana Husa
  '09-28', // Den české státnosti
  '10-28', // Den vzniku samostatného československého státu
  '11-17', // Den boje za svobodu a demokracii
  '12-24', // Štědrý den
  '12-25', // 1. svátek vánoční
  '12-26' // 2. svátek vánoční
]);

/** Computes Easter Sunday for a given year using the Meeus/Jones/Butcher algorithm. */
function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/** Returns true if the YYYY-MM-DD date is a Czech public holiday. */
export function isCzechHoliday(dateStr: string): boolean {
  const mmdd = dateStr.slice(5, 10);
  if (FIXED_CZECH_HOLIDAYS.has(mmdd)) {
    return true;
  }

  const date = parseISO(dateStr);
  const year = date.getFullYear();
  if (Number.isNaN(year)) return false;

  const easterSunday = getEasterSunday(year);
  const goodFriday = format(addDays(easterSunday, -2), 'yyyy-MM-dd');
  const easterMonday = format(addDays(easterSunday, 1), 'yyyy-MM-dd');

  return dateStr === goodFriday || dateStr === easterMonday;
}