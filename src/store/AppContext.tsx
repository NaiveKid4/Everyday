import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppData,
  AppSettings,
  CourseItem,
  ExpenseItem,
  PeriodConfig,
  WorkoutItem,
} from '../types';
import { AppTheme, darkTheme, lightTheme } from '../theme/theme';
import { DEFAULT_PERIOD_CONFIGS } from '../utils/scheduleTime';
import { IMPORTED_COURSES } from '../data/importedCourses';

const STORAGE_KEY = '@everyday_app_data_v4';
const PREV_STORAGE_KEY = '@everyday_app_data_v3';

function createInitialData(): AppData {
  return {
    version: 1,
    expenses: [],
    workouts: [],
    courses: IMPORTED_COURSES,
    settings: {
      theme: 'system',
      monthlyBudget: 1500,
      weeklyExerciseGoalMin: 180,
      enabledModules: {
        expense: true,
        exercise: true,
        schedule: true,
      },
      periodConfigs: DEFAULT_PERIOD_CONFIGS,
      showWeekendInSchedule: false,
      currentWeek: 12,
    },
  };
}

interface AppContextValue {
  data: AppData;
  theme: AppTheme;
  isLoaded: boolean;
  addExpense: (item: Omit<ExpenseItem, 'id' | 'createdAt'>) => void;
  deleteExpense: (id: string) => void;
  addWorkout: (item: Omit<WorkoutItem, 'id' | 'createdAt'>) => void;
  upsertDailyHealthWorkout: (item: Omit<WorkoutItem, 'id' | 'createdAt'>) => void;
  deleteWorkout: (id: string) => void;
  upsertCourse: (item: Omit<CourseItem, 'id'> & { id?: string }) => void;
  deleteCourse: (id: string) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  updatePeriodConfigs: (configs: PeriodConfig[]) => void;
  exportDataJson: () => string;
  importDataJson: (raw: string) => { ok: boolean; error?: string };
  resetDemoData: () => void;
  clearAllRecords: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [data, setData] = useState<AppData>(() => createInitialData());
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(async (raw) => {
        if (!active) return;
        const defaults = createInitialData();
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as Partial<AppData>;
            setData({
              version: 1,
              expenses: Array.isArray(parsed.expenses) ? parsed.expenses : defaults.expenses,
              workouts: Array.isArray(parsed.workouts) ? parsed.workouts : defaults.workouts,
              courses: Array.isArray(parsed.courses) ? parsed.courses : defaults.courses,
              settings: {
                ...defaults.settings,
                ...(parsed.settings ?? {}),
                enabledModules: {
                  ...defaults.settings.enabledModules,
                  ...(parsed.settings?.enabledModules ?? {}),
                },
                periodConfigs:
                  parsed.settings?.periodConfigs?.length === 4
                    ? parsed.settings.periodConfigs
                    : DEFAULT_PERIOD_CONFIGS,
                currentWeek:
                  typeof parsed.settings?.currentWeek === 'number'
                    ? parsed.settings.currentWeek
                    : defaults.settings.currentWeek,
              },
            });
          } catch {
            // Keep defaults if storage is corrupted
          }
          return;
        }
        // Migrate any existing v3 expenses/workouts/courses while applying exact period times & week 12
        const prevRaw = await AsyncStorage.getItem(PREV_STORAGE_KEY).catch(() => null);
        if (!active || !prevRaw) return;
        try {
          const prev = JSON.parse(prevRaw) as Partial<AppData>;
          setData({
            ...defaults,
            expenses: Array.isArray(prev.expenses) ? prev.expenses : [],
            workouts: Array.isArray(prev.workouts) ? prev.workouts : [],
            courses:
              Array.isArray(prev.courses) && prev.courses.length > 0
                ? prev.courses
                : defaults.courses,
            settings: {
              ...defaults.settings,
              ...(prev.settings ?? {}),
              enabledModules: {
                ...defaults.settings.enabledModules,
                ...(prev.settings?.enabledModules ?? {}),
              },
              periodConfigs: DEFAULT_PERIOD_CONFIGS,
              currentWeek: defaults.settings.currentWeek,
            },
          });
        } catch {
          // ignore
        }
      })
      .finally(() => {
        if (active) setIsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, isLoaded]);

  const theme = useMemo<AppTheme>(() => {
    const pref = data.settings.theme;
    const useDark = pref === 'dark' || (pref === 'system' && systemScheme === 'dark');
    return useDark ? darkTheme : lightTheme;
  }, [data.settings.theme, systemScheme]);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      theme,
      isLoaded,
      addExpense: (item) => {
        const newItem: ExpenseItem = {
          ...item,
          id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: Date.now(),
        };
        setData((prev) => ({
          ...prev,
          expenses: [newItem, ...prev.expenses],
        }));
      },
      deleteExpense: (id) => {
        setData((prev) => ({
          ...prev,
          expenses: prev.expenses.filter((e) => e.id !== id),
        }));
      },
      addWorkout: (item) => {
        const newItem: WorkoutItem = {
          ...item,
          id: `wk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: Date.now(),
        };
        setData((prev) => ({
          ...prev,
          workouts: [newItem, ...prev.workouts],
        }));
      },
      upsertDailyHealthWorkout: (item) => {
        const dailyId = `apple-health-${item.date}`;
        const updatedItem: WorkoutItem = {
          ...item,
          id: dailyId,
          createdAt: Date.now(),
        };
        setData((prev) => {
          const exists = prev.workouts.some((w) => w.id === dailyId);
          return {
            ...prev,
            workouts: exists
              ? prev.workouts.map((w) => (w.id === dailyId ? updatedItem : w))
              : [updatedItem, ...prev.workouts],
          };
        });
      },
      deleteWorkout: (id) => {
        setData((prev) => ({
          ...prev,
          workouts: prev.workouts.filter((w) => w.id !== id),
        }));
      },
      upsertCourse: (item) => {
        setData((prev) => {
          if (item.id) {
            return {
              ...prev,
              courses: prev.courses.map((c) =>
                c.id === item.id ? ({ ...item, id: item.id } as CourseItem) : c
              ),
            };
          }
          const newCourse: CourseItem = {
            ...item,
            id: `crs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          };
          return {
            ...prev,
            courses: [...prev.courses, newCourse],
          };
        });
      },
      deleteCourse: (id) => {
        setData((prev) => ({
          ...prev,
          courses: prev.courses.filter((c) => c.id !== id),
        }));
      },
      updateSettings: (partial) => {
        setData((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            ...partial,
            enabledModules: partial.enabledModules
              ? { ...prev.settings.enabledModules, ...partial.enabledModules }
              : prev.settings.enabledModules,
          },
        }));
      },
      updatePeriodConfigs: (configs) => {
        setData((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            periodConfigs: configs,
          },
        }));
      },
      exportDataJson: () => JSON.stringify(data, null, 2),
      importDataJson: (raw) => {
        try {
          const parsed = JSON.parse(raw) as Partial<AppData>;
          if (!parsed || typeof parsed !== 'object') {
            return { ok: false, error: '备份内容不是有效的 JSON 格式' };
          }
          const defaults = createInitialData();
          setData({
            version: 1,
            expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
            workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
            courses: Array.isArray(parsed.courses) ? parsed.courses : [],
            settings: {
              ...defaults.settings,
              ...(parsed.settings ?? {}),
              enabledModules: {
                ...defaults.settings.enabledModules,
                ...(parsed.settings?.enabledModules ?? {}),
              },
              periodConfigs:
                parsed.settings?.periodConfigs?.length === 4
                  ? parsed.settings.periodConfigs
                  : DEFAULT_PERIOD_CONFIGS,
            },
          });
          return { ok: true };
        } catch {
          return { ok: false, error: '解析失败，请确认粘贴的是完整的 Everyday 备份 JSON' };
        }
      },
      resetDemoData: () => {
        setData(createInitialData());
      },
      clearAllRecords: () => {
        setData((prev) => ({
          ...prev,
          expenses: [],
          workouts: [],
          courses: [],
        }));
      },
    }),
    [data, theme, isLoaded]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
