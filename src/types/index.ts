export type ThemePreference = 'system' | 'light' | 'dark';

export type ModuleId = 'today' | 'expense' | 'exercise' | 'schedule' | 'modules';

export type ExpenseCategoryId =
  | 'food'
  | 'drink'
  | 'transport'
  | 'shopping'
  | 'study'
  | 'entertainment'
  | 'life'
  | 'other';

export interface ExpenseItem {
  id: string;
  amount: number;
  category: ExpenseCategoryId;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export type WorkoutTypeId =
  | 'run'
  | 'gym'
  | 'walk'
  | 'ball'
  | 'cycle'
  | 'swim'
  | 'stretch';

export interface WorkoutItem {
  id: string;
  type: WorkoutTypeId;
  durationMin: number;
  distanceKm?: number;
  calories: number;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = Mon ... 7 = Sun
export type BigPeriodIndex = 1 | 2 | 3 | 4; // 4 big periods per day

export interface PeriodConfig {
  period: BigPeriodIndex;
  startTime: string; // HH:MM e.g. "08:00"
}

export interface CourseItem {
  id: string;
  name: string;
  location: string;
  teacher: string;
  dayOfWeek: DayOfWeek;
  period: BigPeriodIndex;
  weekRange: string; // e.g. "1-16周"
  color: string;
}

export interface AppSettings {
  theme: ThemePreference;
  monthlyBudget: number;
  weeklyExerciseGoalMin: number;
  enabledModules: {
    expense: boolean;
    exercise: boolean;
    schedule: boolean;
  };
  periodConfigs: PeriodConfig[];
  showWeekendInSchedule: boolean;
  currentWeek: number;
}

export interface AppData {
  version: number;
  expenses: ExpenseItem[];
  workouts: WorkoutItem[];
  courses: CourseItem[];
  settings: AppSettings;
}
