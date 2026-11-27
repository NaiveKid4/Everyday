import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useApp } from '../store/AppContext';
import { Card } from '../components/Card';
import { ProgressBar } from '../components/ProgressBar';
import { ScalePressable } from '../components/ScalePressable';
import {
  calculateStreakDays,
  DAY_LABELS,
  formatDateKey,
  formatFriendlyHeaderDate,
  formatMonthKey,
  getGreeting,
  getOffsetDateKey,
  getTodayDayOfWeek,
} from '../utils/date';
import { computePeriodSlot, getCourseLiveStatus, matchesWeek } from '../utils/scheduleTime';
import { ModuleId } from '../types';
import { EXPENSE_CATEGORIES, WORKOUT_TYPES } from '../theme/theme';

interface TodayScreenProps {
  onNavigate: (tab: ModuleId) => void;
  onQuickAddExpense: () => void;
  onQuickAddWorkout: () => void;
}

export function TodayScreen({
  onNavigate,
  onQuickAddExpense,
  onQuickAddWorkout,
}: TodayScreenProps) {
  const { data, theme } = useApp();
  const todayKey = formatDateKey();
  const monthKey = formatMonthKey();
  const todayDow = getTodayDayOfWeek();

  const { todayExpenseTotal, monthExpenseTotal, todayExpenseCount, latestExpense } =
    useMemo(() => {
      let todaySum = 0;
      let monthSum = 0;
      let todayCnt = 0;
      for (const e of data.expenses) {
        if (e.date === todayKey) {
          todaySum += e.amount;
          todayCnt++;
        }
        if (e.date.startsWith(monthKey)) {
          monthSum += e.amount;
        }
      }
      return {
        todayExpenseTotal: todaySum,
        monthExpenseTotal: monthSum,
        todayExpenseCount: todayCnt,
        latestExpense: data.expenses[0],
      };
    }, [data.expenses, todayKey, monthKey]);

  const { todayWorkoutMin, todayWorkoutKcal, weeklyWorkoutMin, streakDays } = useMemo(() => {
    const last7Set = new Set<string>();
    for (let i = 0; i < 7; i++) {
      last7Set.add(getOffsetDateKey(-i));
    }
    let todayMin = 0;
    let todayKcal = 0;
    let weekMin = 0;
    for (const w of data.workouts) {
      if (w.date === todayKey) {
        todayMin += w.durationMin;
        todayKcal += w.calories;
      }
      if (last7Set.has(w.date)) {
        weekMin += w.durationMin;
      }
    }
    return {
      todayWorkoutMin: todayMin,
      todayWorkoutKcal: todayKcal,
      weeklyWorkoutMin: weekMin,
      streakDays: calculateStreakDays(data.workouts.map((w) => w.date)),
    };
  }, [data.workouts, todayKey]);

  const slotMap = useMemo(() => {
    const map = new Map<number, ReturnType<typeof computePeriodSlot>>();
    for (const cfg of data.settings.periodConfigs) {
      map.set(cfg.period, computePeriodSlot(cfg));
    }
    return map;
  }, [data.settings.periodConfigs]);

  const currentWeek = data.settings.currentWeek ?? 13;

  const todayCourses = useMemo(() => {
    return data.courses
      .filter((c) => c.dayOfWeek === todayDow && matchesWeek(c.weekRange, currentWeek))
      .sort((a, b) => a.period - b.period);
  }, [data.courses, todayDow, currentWeek]);

  const budgetRatio =
    data.settings.monthlyBudget > 0 ? monthExpenseTotal / data.settings.monthlyBudget : 0;
  const exerciseGoalRatio =
    data.settings.weeklyExerciseGoalMin > 0
      ? weeklyWorkoutMin / data.settings.weeklyExerciseGoalMin
      : 0;

  const tapFeedback = () => {
    Haptics.selectionAsync().catch(() => {});
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.dateText, { color: theme.textMuted }]}>
            {formatFriendlyHeaderDate()}
          </Text>
          <Text style={[styles.brandTitle, { color: theme.text }]}>Everyday</Text>
          <Text style={[styles.greetingText, { color: theme.textSecondary }]}>
            {getGreeting()}
          </Text>
        </View>
        <Pressable
          onPress={() => {
            tapFeedback();
            onNavigate('modules');
          }}
          style={[
            styles.avatarBtn,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Ionicons name="sparkles-outline" size={20} color={theme.primary} />
        </Pressable>
      </View>

      {/* Quick Action Pills */}
      <View style={styles.quickRow}>
        {data.settings.enabledModules.expense && (
          <ScalePressable
            wrapperStyle={{ flex: 1 }}
            onPress={() => {
              tapFeedback();
              onQuickAddExpense();
            }}
            style={[styles.quickBtn, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.quickBtnPrimaryText}>记一笔花销</Text>
          </ScalePressable>
        )}
        {data.settings.enabledModules.exercise && (
          <ScalePressable
            wrapperStyle={{ flex: 1 }}
            onPress={() => {
              tapFeedback();
              onQuickAddWorkout();
            }}
            style={[
              styles.quickBtn,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                borderWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            <Ionicons name="flame-outline" size={18} color={theme.success} />
            <Text style={[styles.quickBtnSecondaryText, { color: theme.text }]}>
              记录运动
            </Text>
          </ScalePressable>
        )}
      </View>

      {/* 2-Column Summary Cards */}
      <View style={styles.metricsRow}>
        {data.settings.enabledModules.expense && (
          <ScalePressable
            wrapperStyle={{ flex: 1 }}
            onPress={() => {
              tapFeedback();
              onNavigate('expense');
            }}
          >
            <Card style={styles.metricCard}>
              <View style={styles.metricHeader}>
                <View style={[styles.iconBadge, { backgroundColor: theme.warningSoft }]}>
                  <Ionicons name="wallet-outline" size={18} color={theme.warning} />
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </View>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                今日花销
              </Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>
                ¥{todayExpenseTotal.toFixed(1)}
              </Text>
              <Text style={[styles.metricFoot, { color: theme.textMuted }]}>
                {todayExpenseCount > 0 ? `今日共 ${todayExpenseCount} 笔` : '今天还没有花销'}
              </Text>
            </Card>
          </ScalePressable>
        )}

        {data.settings.enabledModules.exercise && (
          <ScalePressable
            wrapperStyle={{ flex: 1 }}
            onPress={() => {
              tapFeedback();
              onNavigate('exercise');
            }}
          >
            <Card style={styles.metricCard}>
              <View style={styles.metricHeader}>
                <View style={[styles.iconBadge, { backgroundColor: theme.successSoft }]}>
                  <Ionicons name="flame-outline" size={18} color={theme.success} />
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </View>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                今日运动
              </Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>
                {todayWorkoutMin}
                <Text style={[styles.metricUnit, { color: theme.textSecondary }]}> 分钟</Text>
              </Text>
              <Text style={[styles.metricFoot, { color: theme.textMuted }]}>
                {todayWorkoutKcal > 0
                  ? `约消耗 ${todayWorkoutKcal} 千卡`
                  : `已连续打卡 ${streakDays} 天`}
              </Text>
            </Card>
          </ScalePressable>
        )}
      </View>

      {/* Today's Class Schedule Card */}
      {data.settings.enabledModules.schedule && (
        <Card style={styles.sectionCard}>
          <Pressable
            style={styles.sectionHeader}
            onPress={() => {
              tapFeedback();
              onNavigate('schedule');
            }}
          >
            <View style={styles.sectionTitleRow}>
              <View style={[styles.dot, { backgroundColor: theme.purple }]} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                今日课表 · 第{currentWeek}周 {DAY_LABELS[todayDow]}
              </Text>
            </View>
            <View style={styles.sectionLink}>
              <Text style={[styles.sectionLinkText, { color: theme.primary }]}>
                查看全周
              </Text>
              <Ionicons name="chevron-forward" size={14} color={theme.primary} />
            </View>
          </Pressable>

          {todayCourses.length === 0 ? (
            <View style={[styles.emptyInline, { backgroundColor: theme.cardSubtle }]}>
              <Ionicons name="sunny-outline" size={20} color={theme.warning} />
              <Text style={[styles.emptyInlineText, { color: theme.textSecondary }]}>
                今天没有排课，自由安排学习或运动吧！
              </Text>
            </View>
          ) : (
            <View style={styles.courseList}>
              {todayCourses.map((course) => {
                const slot = slotMap.get(course.period);
                const status = slot ? getCourseLiveStatus(slot) : 'upcoming';
                const statusLabel =
                  status === 'ongoing'
                    ? '上课中'
                    : status === 'upcoming'
                    ? '待上课'
                    : '已结束';
                const statusColor =
                  status === 'ongoing'
                    ? theme.success
                    : status === 'upcoming'
                    ? theme.primary
                    : theme.textMuted;
                return (
                  <View
                    key={course.id}
                    style={[
                      styles.courseRow,
                      {
                        backgroundColor: theme.cardSubtle,
                        borderLeftColor: course.color,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={styles.courseNameRow}>
                        <Text style={[styles.courseName, { color: theme.text }]}>
                          {course.name}
                        </Text>
                        <View
                          style={[
                            styles.statusPill,
                            { backgroundColor: `${statusColor}1A` },
                          ]}
                        >
                          <Text style={[styles.statusText, { color: statusColor }]}>
                            {statusLabel}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.courseMeta, { color: theme.textSecondary }]}>
                        {slot
                          ? `${slot.title}（${slot.firstStart}-${slot.firstEnd} / ${slot.secondStart}-${slot.secondEnd}）`
                          : `第${course.period}大节`}
                      </Text>
                      <Text style={[styles.courseMeta, { color: theme.textMuted }]}>
                        {[course.location, course.teacher].filter(Boolean).join(' · ') ||
                          '未填写教室'}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </Card>
      )}

      {/* Monthly Budget & Weekly Exercise Progress Card */}
      <Card style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.dot, { backgroundColor: theme.primary }]} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>近期目标进度</Text>
          </View>
        </View>

        {data.settings.enabledModules.expense && (
          <View style={styles.goalBlock}>
            <View style={styles.goalRow}>
              <Text style={[styles.goalLabel, { color: theme.textSecondary }]}>
                本月预算使用
              </Text>
              <Text style={[styles.goalValue, { color: theme.text }]}>
                ¥{monthExpenseTotal.toFixed(0)} / ¥{data.settings.monthlyBudget}
              </Text>
            </View>
            <ProgressBar
              progress={budgetRatio}
              color={budgetRatio > 0.9 ? theme.danger : theme.warning}
              height={9}
            />
          </View>
        )}

        {data.settings.enabledModules.exercise && (
          <View style={[styles.goalBlock, { marginTop: 14 }]}>
            <View style={styles.goalRow}>
              <Text style={[styles.goalLabel, { color: theme.textSecondary }]}>
                近 7 天运动时长
              </Text>
              <Text style={[styles.goalValue, { color: theme.text }]}>
                {weeklyWorkoutMin} / {data.settings.weeklyExerciseGoalMin} 分钟
              </Text>
            </View>
            <ProgressBar
              progress={exerciseGoalRatio}
              color={theme.success}
              height={9}
            />
          </View>
        )}
      </Card>

      {/* Latest Activity Snapshot */}
      {(latestExpense || data.workouts[0]) && (
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <View style={[styles.dot, { backgroundColor: theme.success }]} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>最近记录</Text>
            </View>
          </View>
          <View style={{ gap: 10 }}>
            {latestExpense && data.settings.enabledModules.expense && (
              <View style={styles.recentItem}>
                <View
                  style={[
                    styles.recentIcon,
                    {
                      backgroundColor: `${EXPENSE_CATEGORIES[latestExpense.category].color}1F`,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      EXPENSE_CATEGORIES[latestExpense.category]
                        .icon as keyof typeof Ionicons.glyphMap
                    }
                    size={18}
                    color={EXPENSE_CATEGORIES[latestExpense.category].color}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.recentTitle, { color: theme.text }]}>
                    {latestExpense.note || EXPENSE_CATEGORIES[latestExpense.category].label}
                  </Text>
                  <Text style={[styles.recentSub, { color: theme.textMuted }]}>
                    {EXPENSE_CATEGORIES[latestExpense.category].label} · {latestExpense.date}
                  </Text>
                </View>
                <Text style={[styles.recentAmount, { color: theme.text }]}>
                  -¥{latestExpense.amount.toFixed(2)}
                </Text>
              </View>
            )}

            {data.workouts[0] && data.settings.enabledModules.exercise && (
              <View style={styles.recentItem}>
                <View
                  style={[
                    styles.recentIcon,
                    {
                      backgroundColor: `${WORKOUT_TYPES[data.workouts[0].type].color}1F`,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      WORKOUT_TYPES[data.workouts[0].type]
                        .icon as keyof typeof Ionicons.glyphMap
                    }
                    size={18}
                    color={WORKOUT_TYPES[data.workouts[0].type].color}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.recentTitle, { color: theme.text }]}>
                    {data.workouts[0].note || WORKOUT_TYPES[data.workouts[0].type].label}
                  </Text>
                  <Text style={[styles.recentSub, { color: theme.textMuted }]}>
                    {WORKOUT_TYPES[data.workouts[0].type].label} · {data.workouts[0].date}
                  </Text>
                </View>
                <Text style={[styles.recentAmount, { color: theme.success }]}>
                  {data.workouts[0].durationMin} 分钟
                </Text>
              </View>
            )}
          </View>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 110,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  greetingText: {
    fontSize: 13,
    marginTop: 2,
  },
  avatarBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 16,
  },
  quickBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  quickBtnSecondaryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    gap: 6,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  metricUnit: {
    fontSize: 13,
    fontWeight: '500',
  },
  metricFoot: {
    fontSize: 11,
  },
  sectionCard: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sectionLinkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 14,
  },
  emptyInlineText: {
    fontSize: 13,
    flex: 1,
  },
  courseList: {
    gap: 10,
  },
  courseRow: {
    borderLeftWidth: 4,
    borderRadius: 14,
    padding: 12,
  },
  courseNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  courseName: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  courseMeta: {
    fontSize: 12,
    marginTop: 4,
  },
  goalBlock: {
    gap: 8,
  },
  goalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalLabel: {
    fontSize: 13,
  },
  goalValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recentIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  recentSub: {
    fontSize: 11,
    marginTop: 2,
  },
  recentAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
});
