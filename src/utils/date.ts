import { DayOfWeek } from '../types';

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatMonthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function getOffsetDateKey(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return formatDateKey(d);
}

export function getLastNDays(n: number): { dateKey: string; label: string; isToday: boolean }[] {
  const result: { dateKey: string; label: string; isToday: boolean }[] = [];
  const weekLabels = ['日', '一', '二', '三', '四', '五', '六'];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    result.push({
      dateKey: formatDateKey(d),
      label: i === 0 ? '今天' : `周${weekLabels[d.getDay()]}`,
      isToday: i === 0,
    });
  }
  return result;
}

export function getTodayDayOfWeek(): DayOfWeek {
  const day = new Date().getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return (day === 0 ? 7 : day) as DayOfWeek;
}

export const DAY_LABELS: Record<DayOfWeek, string> = {
  1: '周一',
  2: '周二',
  3: '周三',
  4: '周四',
  5: '周五',
  6: '周六',
  7: '周日',
};

export function formatFriendlyHeaderDate(date: Date = new Date()): string {
  const weekNames = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  return `${date.getMonth() + 1}月${date.getDate()}日 · ${weekNames[date.getDay()]}`;
}

export function formatShortDate(dateKey: string): string {
  const today = formatDateKey();
  const yesterday = getOffsetDateKey(-1);
  if (dateKey === today) return '今天';
  if (dateKey === yesterday) return '昨天';
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${Number(parts[1])}月${Number(parts[2])}日`;
}

export function calculateStreakDays(dateKeys: string[]): number {
  const uniqueDates = new Set(dateKeys);
  if (uniqueDates.size === 0) return 0;

  let streak = 0;
  let offset = 0;
  // If no workout today yet, check if streak is alive from yesterday
  if (!uniqueDates.has(getOffsetDateKey(0))) {
    if (!uniqueDates.has(getOffsetDateKey(-1))) {
      return 0;
    }
    offset = -1;
  }

  while (uniqueDates.has(getOffsetDateKey(offset))) {
    streak++;
    offset--;
  }
  return streak;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了，注意休息';
  if (hour < 11) return '早安，元气满满';
  if (hour < 14) return '中午好，记得按时吃饭';
  if (hour < 18) return '下午好，专注当下';
  return '晚上好，复盘一下今天吧';
}
