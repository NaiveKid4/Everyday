import { Platform } from 'react-native';
import { WorkoutTypeId } from '../types';
import { WORKOUT_TYPES } from '../theme/theme';
import { formatDateKey } from './date';

export interface ParsedHealthSyncPayload {
  type: WorkoutTypeId;
  durationMin: number;
  calories: number;
  distanceKm?: number;
  note: string;
  date: string;
  isDailySummary: boolean;
}

function normalizeWorkoutType(raw: string | null): WorkoutTypeId {
  if (!raw) return 'run';
  const val = raw.trim().toLowerCase();
  if (val in WORKOUT_TYPES) return val as WorkoutTypeId;
  if (val.includes('跑') || val.includes('run')) return 'run';
  if (val.includes('力量') || val.includes('健身') || val.includes('strength') || val.includes('gym')) {
    return 'gym';
  }
  if (val.includes('走') || val.includes('步') || val.includes('walk')) return 'walk';
  if (val.includes('球') || val.includes('ball') || val.includes('badminton') || val.includes('basketball')) {
    return 'ball';
  }
  if (val.includes('骑') || val.includes('cycle') || val.includes('bike')) return 'cycle';
  if (val.includes('游') || val.includes('swim')) return 'swim';
  if (val.includes('瑜伽') || val.includes('拉伸') || val.includes('yoga') || val.includes('stretch')) {
    return 'stretch';
  }
  return 'run';
}

function parseNumberParam(raw: string | null): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d.,-]/g, '').replace(/,/g, '.');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

/**
 * Reads Apple Health / Shortcuts sync parameters from the browser URL on Web.
 * Example URL:
 *   /?syncHealth=1&min=35&kcal=260&km=3.8&type=run
 */
export function consumeHealthSyncFromUrl(): ParsedHealthSyncPayload | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;

  const params = new URLSearchParams(window.location.search);
  const flag = params.get('syncHealth') ?? params.get('importWorkout');
  if (!flag) return null;

  const type = normalizeWorkoutType(params.get('type'));
  const rawMin = parseNumberParam(params.get('min') ?? params.get('duration'));
  const rawKcal = parseNumberParam(params.get('kcal') ?? params.get('calories'));
  const rawKm = parseNumberParam(params.get('km') ?? params.get('distance'));
  const rawSteps = parseNumberParam(params.get('steps'));
  const rawDate = params.get('date');
  const rawNote = params.get('note');
  const mode = params.get('mode') ?? 'daily';

  const durationMin = Math.round(rawMin || (rawSteps > 0 ? rawSteps / 110 : 0));
  const calories = Math.round(
    rawKcal || durationMin * WORKOUT_TYPES[type].kcalPerMin
  );
  const distanceKm = rawKm > 0 ? Math.round(rawKm * 100) / 100 : undefined;

  // Clean query string so refreshing won't re-trigger
  try {
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    window.history.replaceState({}, '', cleanUrl);
  } catch {
    // ignore
  }

  if (durationMin <= 0 && calories <= 0 && !distanceKm) {
    return null;
  }

  const date =
    rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim())
      ? rawDate.trim()
      : formatDateKey();

  const noteParts: string[] = [];
  if (rawNote?.trim()) {
    noteParts.push(rawNote.trim());
  } else {
    noteParts.push('来自 Apple 健康自动同步');
  }
  if (rawSteps > 0) {
    noteParts.push(`${Math.round(rawSteps)} 步`);
  }

  return {
    type,
    durationMin: Math.max(1, durationMin),
    calories: Math.max(1, calories),
    distanceKm,
    note: noteParts.join(' · '),
    date,
    isDailySummary: mode !== 'append',
  };
}

export function getShortcutUrlTemplate(): string {
  const base =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`.replace(/\/$/, '')
      : 'http://192.168.1.3:8088';
  return `${base}/?syncHealth=1&min=[锻炼分钟]&kcal=[动态能量]&km=[步行跑步距离]`;
}
