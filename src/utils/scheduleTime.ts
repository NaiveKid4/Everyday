import { BigPeriodIndex, PeriodConfig } from '../types';
import { pad2 } from './date';

export const SMALL_SESSION_MINUTES = 45;
export const SMALL_BREAK_MINUTES = 5;

export interface ComputedPeriodSlot {
  period: BigPeriodIndex;
  title: string;
  subLabel: string;
  firstStart: string;
  firstEnd: string;
  secondStart: string;
  secondEnd: string;
  fullRange: string;
  startMinutes: number;
  endMinutes: number;
}

export function parseTimeToMinutes(timeStr: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return 8 * 60;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return h * 60 + m;
}

export function minutesToTimeString(totalMinutes: number): string {
  const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

/**
 * Computes the two 45-minute sub-sessions separated by a 5-minute break
 * for a given big period start time.
 */
export function computePeriodSlot(config: PeriodConfig): ComputedPeriodSlot {
  const startMinutes = parseTimeToMinutes(config.startTime);
  const firstEndMin = startMinutes + SMALL_SESSION_MINUTES;
  const secondStartMin = firstEndMin + SMALL_BREAK_MINUTES;
  const secondEndMin = secondStartMin + SMALL_SESSION_MINUTES;

  const firstStart = minutesToTimeString(startMinutes);
  const firstEnd = minutesToTimeString(firstEndMin);
  const secondStart = minutesToTimeString(secondStartMin);
  const secondEnd = minutesToTimeString(secondEndMin);

  const subStart = (config.period - 1) * 2 + 1;
  const subEnd = subStart + 1;

  return {
    period: config.period,
    title: `第${config.period}大节`,
    subLabel: `${subStart}-${subEnd}节`,
    firstStart,
    firstEnd,
    secondStart,
    secondEnd,
    fullRange: `${firstStart}-${secondEnd}`,
    startMinutes,
    endMinutes: secondEndMin,
  };
}

export function getCourseLiveStatus(
  slot: ComputedPeriodSlot,
  now: Date = new Date()
): 'ongoing' | 'upcoming' | 'done' {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (nowMinutes >= slot.startMinutes && nowMinutes <= slot.endMinutes) {
    return 'ongoing';
  }
  if (nowMinutes < slot.startMinutes) {
    return 'upcoming';
  }
  return 'done';
}

export const DEFAULT_PERIOD_CONFIGS: PeriodConfig[] = [
  { period: 1, startTime: '08:30' },
  { period: 2, startTime: '10:20' },
  { period: 3, startTime: '14:00' },
  { period: 4, startTime: '15:50' },
];

/**
 * Checks whether a given week number matches a WakeUp-style weekRange string.
 * Supports formats like: "6-19", "10、13", "12", "1-16周", "5-14单", "6-16双", "5,12".
 */
export function matchesWeek(weekRange: string, week: number): boolean {
  if (!weekRange || !weekRange.trim()) return true;
  const cleaned = weekRange.replace(/周/g, '').trim();
  const segments = cleaned.split(/[、,，;；\s]+/).filter(Boolean);
  if (segments.length === 0) return true;

  for (const seg of segments) {
    const isOddOnly = seg.includes('单');
    const isEvenOnly = seg.includes('双');
    const core = seg.replace(/[单双()（）]/g, '');

    if (core.includes('-')) {
      const [startStr, endStr] = core.split('-');
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      if (Number.isFinite(start) && Number.isFinite(end)) {
        if (week >= start && week <= end) {
          if (isOddOnly && week % 2 === 0) continue;
          if (isEvenOnly && week % 2 !== 0) continue;
          return true;
        }
      }
    } else {
      const single = parseInt(core, 10);
      if (Number.isFinite(single) && single === week) {
        return true;
      }
    }
  }
  return false;
}
