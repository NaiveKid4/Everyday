import { ExpenseCategoryId, WorkoutTypeId } from '../types';

export interface AppTheme {
  isDark: boolean;
  bg: string;
  card: string;
  cardSubtle: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  purple: string;
  purpleSoft: string;
  tabBarBg: string;
  shadowColor: string;
}

export const lightTheme: AppTheme = {
  isDark: false,
  bg: '#F3F5F9',
  card: '#FFFFFF',
  cardSubtle: '#F7F8FA',
  border: '#E8ECF2',
  text: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#9CA3AF',
  primary: '#007AFF',
  primarySoft: '#EAF3FF',
  success: '#16A34A',
  successSoft: '#E8F8EE',
  warning: '#EA580C',
  warningSoft: '#FFF2E8',
  danger: '#E11D48',
  dangerSoft: '#FFEBF0',
  purple: '#7C3AED',
  purpleSoft: '#F3EDFF',
  tabBarBg: 'rgba(255, 255, 255, 0.96)',
  shadowColor: '#0F172A',
};

export const darkTheme: AppTheme = {
  isDark: true,
  bg: '#0B0F17',
  card: '#151B26',
  cardSubtle: '#1D2534',
  border: '#242E40',
  text: '#F9FAFB',
  textSecondary: '#B6C0D0',
  textMuted: '#6B778D',
  primary: '#3B9BFF',
  primarySoft: '#162842',
  success: '#22C55E',
  successSoft: '#132D20',
  warning: '#FB923C',
  warningSoft: '#352214',
  danger: '#FB7185',
  dangerSoft: '#381721',
  purple: '#A78BFA',
  purpleSoft: '#251C3D',
  tabBarBg: 'rgba(21, 27, 38, 0.96)',
  shadowColor: '#000000',
};

export const EXPENSE_CATEGORIES: Record<
  ExpenseCategoryId,
  { label: string; icon: string; color: string }
> = {
  food: { label: '餐饮', icon: 'restaurant-outline', color: '#F97316' },
  drink: { label: '饮品零食', icon: 'cafe-outline', color: '#EC4899' },
  transport: { label: '交通出行', icon: 'bus-outline', color: '#0EA5E9' },
  shopping: { label: '日用购物', icon: 'bag-handle-outline', color: '#8B5CF6' },
  study: { label: '学习资料', icon: 'book-outline', color: '#2563EB' },
  entertainment: { label: '娱乐社交', icon: 'game-controller-outline', color: '#10B981' },
  life: { label: '生活缴费', icon: 'flash-outline', color: '#EAB308' },
  other: { label: '其他', icon: 'ellipsis-horizontal-circle-outline', color: '#6B7280' },
};

export const WORKOUT_TYPES: Record<
  WorkoutTypeId,
  { label: string; icon: string; color: string; kcalPerMin: number; hasDistance: boolean }
> = {
  run: { label: '跑步', icon: 'walk-outline', color: '#10B981', kcalPerMin: 10, hasDistance: true },
  gym: { label: '力量健身', icon: 'barbell-outline', color: '#F97316', kcalPerMin: 7, hasDistance: false },
  walk: { label: '快走散步', icon: 'footsteps-outline', color: '#0EA5E9', kcalPerMin: 4.5, hasDistance: true },
  ball: { label: '球类运动', icon: 'basketball-outline', color: '#EF4444', kcalPerMin: 8.5, hasDistance: false },
  cycle: { label: '骑行', icon: 'bicycle-outline', color: '#8B5CF6', kcalPerMin: 8, hasDistance: true },
  swim: { label: '游泳', icon: 'water-outline', color: '#06B6D4', kcalPerMin: 9.5, hasDistance: true },
  stretch: { label: '瑜伽拉伸', icon: 'body-outline', color: '#EC4899', kcalPerMin: 3.5, hasDistance: false },
};

export const COURSE_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#F97316', // Orange
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#EAB308', // Amber
  '#EF4444', // Rose
];
