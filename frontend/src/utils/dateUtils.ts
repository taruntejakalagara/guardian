/**
 * Returns the last day of the month for a given date.
 */
export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

/**
 * Returns the number of days between two dates (always positive).
 */
export function differenceInDays(dateA: Date, dateB: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.ceil(Math.abs(dateA.getTime() - dateB.getTime()) / msPerDay);
}

/**
 * Returns current month as "YYYY-MM".
 */
export function currentMonthString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Formats a Date to "Jan 31" display string.
 */
export function formatShortDate(date: Date): string {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

/**
 * Formats a Date to "January 31, 2026" display string.
 */
export function formatLongDate(date: Date): string {
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/**
 * Formats a time as "2:30 PM".
 */
export function formatTime(date: Date): string {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${String(minutes).padStart(2, '0')} ${ampm}`;
}

/**
 * Returns true if a date is within N days from now.
 */
export function isWithinDays(date: Date, days: number): boolean {
  const now = new Date();
  const threshold = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return date >= now && date <= threshold;
}

/**
 * Returns true if a date is in the past.
 */
export function isExpired(date: Date): boolean {
  return date < new Date();
}
