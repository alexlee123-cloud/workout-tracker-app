import { DayOfWeek } from '@/lib/types';

// The days in order, plus short labels for the screen.
export const DAYS: DayOfWeek[] = [
    'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY',
];

export const DAY_LABELS: Record<DayOfWeek, string> = {
    MONDAY: 'Mon',
    TUESDAY: 'Tue',
    WEDNESDAY: 'Wed',
    THURSDAY: 'Thu',
    FRIDAY: 'Fri',
    SATURDAY: 'Sat',
    SUNDAY: 'Sun',
};

// A date as "YYYY-MM-DD" in the phone's own time zone (toISOString would use UTC and can be a day off).
export function toIsoDate(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// "2026-12-04" -> "Fri, Dec 4". Built from parts so it isn't shifted by time zones.
export function formatIsoDate(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(y, (m || 1) - 1, d || 1);
    return isNaN(date.getTime()) ? iso : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
