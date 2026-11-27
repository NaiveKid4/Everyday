import { Ionicons } from '@expo/vector-icons';
import { ModuleId } from '../types';

export interface AppModuleMeta {
  id: ModuleId;
  title: string;
  shortTitle: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
  toggleable?: boolean;
  comingSoon?: boolean;
}

/**
 * Central module registry for Everyday.
 * To add a new feature later (e.g., Todo, Countdown, Habit, Sleep),
 * register its metadata here and add its screen in App.tsx.
 */
export const CORE_MODULES: AppModuleMeta[] = [
  {
    id: 'today',
    title: '今日总览',
    shortTitle: '今天',
    description: '一页看清今日花销、运动进度与课程安排',
    icon: 'grid-outline',
    activeIcon: 'grid',
    accentColor: '#007AFF',
  },
  {
    id: 'expense',
    title: '花销记账',
    shortTitle: '花销',
    description: '快速记账、分类占比与近 7 天趋势图',
    icon: 'wallet-outline',
    activeIcon: 'wallet',
    accentColor: '#F97316',
    toggleable: true,
  },
  {
    id: 'exercise',
    title: '运动打卡',
    shortTitle: '运动',
    description: '记录每日运动时长、热量与连续打卡天数',
    icon: 'flame-outline',
    activeIcon: 'flame',
    accentColor: '#10B981',
    toggleable: true,
  },
  {
    id: 'schedule',
    title: '我的课表',
    shortTitle: '课表',
    description: '每天 4 大节（2×45min + 5min课间）清晰排布',
    icon: 'calendar-outline',
    activeIcon: 'calendar',
    accentColor: '#7C3AED',
    toggleable: true,
  },
  {
    id: 'modules',
    title: '扩展与设置',
    shortTitle: '更多',
    description: '管理模块开关、深浅色外观与数据备份',
    icon: 'apps-outline',
    activeIcon: 'apps',
    accentColor: '#6366F1',
  },
];

export interface FutureModuleIdea {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

export const FUTURE_MODULE_IDEAS: FutureModuleIdea[] = [
  {
    id: 'todo',
    title: '待办与作业清单',
    description: '记录每天 DDL、实验报告与复习计划',
    icon: 'checkbox-outline',
    color: '#0EA5E9',
  },
  {
    id: 'countdown',
    title: '考试与假期倒数日',
    description: '四六级、期末周、寒暑假倒计时卡片',
    icon: 'hourglass-outline',
    color: '#EC4899',
  },
  {
    id: 'water',
    title: '喝水与作息打卡',
    description: '每日饮水目标与早睡早起习惯追踪',
    icon: 'water-outline',
    color: '#06B6D4',
  },
  {
    id: 'notes',
    title: '随手记 / 灵感便签',
    description: '课堂要点、日常备忘随时记下来',
    icon: 'document-text-outline',
    color: '#F59E0B',
  },
];
