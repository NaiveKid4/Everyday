import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useApp } from '../store/AppContext';
import { confirmAction, showNotice } from '../utils/dialog';
import { Card } from '../components/Card';
import { COURSE_COLORS } from '../theme/theme';
import { BigPeriodIndex, CourseItem, DayOfWeek, PeriodConfig } from '../types';
import { DAY_LABELS, getTodayDayOfWeek } from '../utils/date';
import {
  computePeriodSlot,
  matchesWeek,
  SMALL_BREAK_MINUTES,
  SMALL_SESSION_MINUTES,
} from '../utils/scheduleTime';

const WEEKDAYS: DayOfWeek[] = [1, 2, 3, 4, 5];
const ALL_DAYS: DayOfWeek[] = [1, 2, 3, 4, 5, 6, 7];
const PERIODS: BigPeriodIndex[] = [1, 2, 3, 4];
const ROW_HEIGHT = 114;
const ROW_GAP = 6;

function isSameCourseBlock(a?: CourseItem, b?: CourseItem): boolean {
  if (!a || !b) return false;
  return (
    a.name === b.name &&
    a.location === b.location &&
    a.teacher === b.teacher &&
    a.weekRange === b.weekRange
  );
}

export function ScheduleScreen() {
  const { data, theme, upsertCourse, deleteCourse, updateSettings, updatePeriodConfigs } =
    useApp();
  const todayDow = getTodayDayOfWeek();

  const [courseModalVisible, setCourseModalVisible] = useState(false);
  const [timeModalVisible, setTimeModalVisible] = useState(false);
  const [showAllWeeks, setShowAllWeeks] = useState(false);

  const currentWeek = data.settings.currentWeek ?? 12;
  const gridOpacity = useRef(new Animated.Value(1)).current;
  const gridTranslateX = useRef(new Animated.Value(0)).current;

  const animateGridTransition = (direction: number) => {
    gridOpacity.setValue(0.2);
    gridTranslateX.setValue(direction * 22);
    Animated.parallel([
      Animated.timing(gridOpacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(gridTranslateX, {
        toValue: 0,
        speed: 22,
        bounciness: 4,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [teacher, setTeacher] = useState('');
  const [weekRange, setWeekRange] = useState('1-16周');
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(1);
  const [period, setPeriod] = useState<BigPeriodIndex>(1);
  const [color, setColor] = useState(COURSE_COLORS[0]);

  const [draftTimes, setDraftTimes] = useState<Record<BigPeriodIndex, string>>({
    1: '08:00',
    2: '10:00',
    3: '14:00',
    4: '16:00',
  });

  const hasWeekendCourse = useMemo(
    () => data.courses.some((c) => c.dayOfWeek === 6 || c.dayOfWeek === 7),
    [data.courses]
  );
  const showWeekend = data.settings.showWeekendInSchedule || hasWeekendCourse;
  const visibleDays = showWeekend ? ALL_DAYS : WEEKDAYS;

  const computedSlots = useMemo(
    () => data.settings.periodConfigs.map((cfg) => computePeriodSlot(cfg)),
    [data.settings.periodConfigs]
  );

  const visibleCourses = useMemo(() => {
    if (showAllWeeks) return data.courses;
    return data.courses.filter((c) => matchesWeek(c.weekRange, currentWeek));
  }, [data.courses, showAllWeeks, currentWeek]);

  const courseGridMap = useMemo(() => {
    const map = new Map<string, CourseItem[]>();
    for (const c of visibleCourses) {
      const key = `${c.dayOfWeek}-${c.period}`;
      const list = map.get(key) ?? [];
      list.push(c);
      map.set(key, list);
    }
    return map;
  }, [visibleCourses]);

  const changeWeek = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    setShowAllWeeks(false);
    const next = Math.min(20, Math.max(1, currentWeek + delta));
    if (next !== currentWeek) {
      animateGridTransition(delta > 0 ? 1 : -1);
      updateSettings({ currentWeek: next });
    }
  };

  const openAddForSlot = (d: DayOfWeek, p: BigPeriodIndex) => {
    Haptics.selectionAsync().catch(() => {});
    const existingList = courseGridMap.get(`${d}-${p}`);
    const existing = existingList?.[0];
    if (existing) {
      setEditingId(existing.id);
      setName(existing.name);
      setLocation(existing.location);
      setTeacher(existing.teacher);
      setWeekRange(existing.weekRange);
      setDayOfWeek(existing.dayOfWeek);
      setPeriod(existing.period);
      setColor(existing.color);
    } else {
      setEditingId(undefined);
      setName('');
      setLocation('');
      setTeacher('');
      setWeekRange('1-19');
      setDayOfWeek(d);
      setPeriod(p);
      setColor(COURSE_COLORS[(d + p) % COURSE_COLORS.length]);
    }
    setCourseModalVisible(true);
  };

  const openTimeSettings = () => {
    const next: Record<BigPeriodIndex, string> = {
      1: '08:00',
      2: '10:00',
      3: '14:00',
      4: '16:00',
    };
    for (const cfg of data.settings.periodConfigs) {
      next[cfg.period] = cfg.startTime;
    }
    setDraftTimes(next);
    setTimeModalVisible(true);
  };

  const handleSaveTimes = () => {
    const configs: PeriodConfig[] = PERIODS.map((p) => {
      const raw = draftTimes[p].trim();
      if (!/^\d{1,2}:\d{2}$/.test(raw)) {
        return { period: p, startTime: data.settings.periodConfigs[p - 1].startTime };
      }
      return { period: p, startTime: raw };
    });
    updatePeriodConfigs(configs);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setTimeModalVisible(false);
  };

  const handleSaveCourse = () => {
    if (!name.trim()) {
      showNotice('请填写课程名称');
      return;
    }
    upsertCourse({
      id: editingId,
      name: name.trim(),
      location: location.trim(),
      teacher: teacher.trim(),
      weekRange: weekRange.trim() || '1-19',
      dayOfWeek,
      period,
      color,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setCourseModalVisible(false);
  };

  const handleDeleteCourse = () => {
    if (!editingId) return;
    confirmAction(
      '删除这门课程？',
      name,
      () => {
        deleteCourse(editingId);
        setCourseModalVisible(false);
      },
      '删除'
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>我的课表</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              每天 4 大节 · 每节 2×{SMALL_SESSION_MINUTES} 分钟（课间 {SMALL_BREAK_MINUTES} 分钟）
            </Text>
          </View>
          <Pressable
            onPress={() => openAddForSlot(todayDow <= 5 ? todayDow : 1, 1)}
            style={[styles.addBtn, { backgroundColor: theme.purple }]}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addBtnText}>加课</Text>
          </Pressable>
        </View>

        {/* Week Switcher Bar */}
        <View style={styles.weekBarRow}>
          <View
            style={[
              styles.weekStepper,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Pressable onPress={() => changeWeek(-1)} style={styles.weekArrowBtn}>
              <Ionicons name="chevron-back" size={16} color={theme.text} />
            </Pressable>
            <Pressable
              onPress={() => setShowAllWeeks(false)}
              style={styles.weekCenterBtn}
            >
              <Text style={[styles.weekTitleText, { color: theme.text }]}>
                {showAllWeeks ? '全部周次' : `第 ${currentWeek} 周`}
              </Text>
            </Pressable>
            <Pressable onPress={() => changeWeek(1)} style={styles.weekArrowBtn}>
              <Ionicons name="chevron-forward" size={16} color={theme.text} />
            </Pressable>
          </View>

          <Pressable
            onPress={() => setShowAllWeeks((v) => !v)}
            style={[
              styles.toolChip,
              {
                backgroundColor: showAllWeeks ? theme.purple : theme.card,
                borderColor: showAllWeeks ? theme.purple : theme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.toolChipText,
                { color: showAllWeeks ? '#FFFFFF' : theme.text },
              ]}
            >
              {showAllWeeks ? '看本周' : '看全部'}
            </Text>
          </Pressable>
        </View>

        {/* Action Chips */}
        <View style={styles.toolbarRow}>
          <Pressable
            onPress={openTimeSettings}
            style={[
              styles.toolChip,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Ionicons name="time-outline" size={15} color={theme.primary} />
            <Text style={[styles.toolChipText, { color: theme.text }]}>
              自定义上课时间
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              updateSettings({ showWeekendInSchedule: !data.settings.showWeekendInSchedule })
            }
            style={[
              styles.toolChip,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Ionicons name="calendar-outline" size={15} color={theme.purple} />
            <Text style={[styles.toolChipText, { color: theme.text }]}>
              {showWeekend ? '显示全周 (7天)' : '仅看工作日 (5天)'}
            </Text>
          </Pressable>
        </View>

        {/* Timetable Card */}
        <Card padding={10} style={styles.gridCard}>
          {/* Day Headers */}
          <View style={styles.gridRow}>
            <View style={styles.timeColHeader}>
              <Text style={[styles.timeHeaderText, { color: theme.textMuted }]}>节次</Text>
            </View>
            {visibleDays.map((d) => {
              const isToday = d === todayDow;
              return (
                <View
                  key={d}
                  style={[
                    styles.dayHeaderCell,
                    isToday && { backgroundColor: theme.primarySoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayHeaderText,
                      { color: isToday ? theme.primary : theme.textSecondary },
                    ]}
                  >
                    {DAY_LABELS[d]}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* 4 Big Period Columns (Time Axis + Day Columns with Merged Spans) */}
          <Animated.View
            style={[
              styles.gridColumnsWrap,
              {
                opacity: gridOpacity,
                transform: [{ translateX: gridTranslateX }],
              },
            ]}
          >
            {/* Left Time Axis Column */}
            <View style={styles.timeAxisCol}>
              {computedSlots.map((slot) => (
                <View
                  key={slot.period}
                  style={[
                    styles.timeCol,
                    {
                      height: ROW_HEIGHT,
                      backgroundColor: theme.cardSubtle,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.periodNum, { color: theme.text }]}>
                    第{slot.period}节
                  </Text>
                  <Text style={[styles.subNum, { color: theme.textMuted }]}>
                    {slot.subLabel}
                  </Text>
                  <Text style={[styles.timeRange, { color: theme.textSecondary }]}>
                    {slot.firstStart}
                  </Text>
                  <Text style={[styles.timeRangeSub, { color: theme.textMuted }]}>
                    {slot.firstEnd}
                  </Text>
                  <View style={[styles.breakLine, { backgroundColor: theme.border }]} />
                  <Text style={[styles.timeRange, { color: theme.textSecondary }]}>
                    {slot.secondStart}
                  </Text>
                  <Text style={[styles.timeRangeSub, { color: theme.textMuted }]}>
                    {slot.secondEnd}
                  </Text>
                </View>
              ))}
            </View>

            {/* Day Columns */}
            {visibleDays.map((d) => {
              const isToday = d === todayDow;
              const blocks: React.ReactNode[] = [];
              let pIdx = 0;

              while (pIdx < PERIODS.length) {
                const p = PERIODS[pIdx];
                const cellCourses = courseGridMap.get(`${d}-${p}`) ?? [];
                const course = cellCourses[0];
                const extraCount = cellCourses.length - 1;

                // Check how many consecutive periods belong to the exact same course block
                let span = 1;
                if (course) {
                  while (pIdx + span < PERIODS.length) {
                    const nextP = PERIODS[pIdx + span];
                    const nextCourse = (courseGridMap.get(`${d}-${nextP}`) ?? [])[0];
                    if (isSameCourseBlock(course, nextCourse)) {
                      span++;
                    } else {
                      break;
                    }
                  }
                }

                const blockHeight = ROW_HEIGHT * span + ROW_GAP * (span - 1);
                const startSlot = computedSlots[pIdx];
                const endSlot = computedSlots[pIdx + span - 1];
                const spanTimeRange =
                  startSlot && endSlot
                    ? `${startSlot.firstStart}-${endSlot.secondEnd}`
                    : '';

                blocks.push(
                  <Pressable
                    key={`${d}-${p}`}
                    onPress={() => openAddForSlot(d, p)}
                    style={[
                      styles.cell,
                      {
                        height: blockHeight,
                        backgroundColor: course
                          ? `${course.color}1E`
                          : isToday
                          ? `${theme.primary}08`
                          : theme.cardSubtle,
                        borderColor: course ? `${course.color}66` : theme.border,
                      },
                    ]}
                  >
                    {course ? (
                      <View
                        style={[
                          styles.courseCellInner,
                          span > 1 && styles.mergedCellInner,
                        ]}
                      >
                        <View
                          style={[
                            styles.courseColorBar,
                            { backgroundColor: course.color },
                          ]}
                        />
                        <Text
                          numberOfLines={span > 1 ? 4 : 3}
                          style={[styles.cellCourseName, { color: theme.text }]}
                        >
                          {course.name}
                        </Text>
                        {span > 1 && spanTimeRange ? (
                          <Text
                            numberOfLines={1}
                            style={[styles.cellCourseTime, { color: theme.textSecondary }]}
                          >
                            {spanTimeRange}
                          </Text>
                        ) : null}
                        {course.location ? (
                          <Text
                            numberOfLines={2}
                            style={[styles.cellCourseLoc, { color: theme.textSecondary }]}
                          >
                            @{course.location}
                          </Text>
                        ) : null}
                        {course.teacher && span > 1 ? (
                          <Text
                            numberOfLines={1}
                            style={[styles.cellCourseWeek, { color: theme.textSecondary }]}
                          >
                            {course.teacher}
                          </Text>
                        ) : null}
                        {course.weekRange ? (
                          <Text
                            numberOfLines={1}
                            style={[styles.cellCourseWeek, { color: theme.textMuted }]}
                          >
                            {course.weekRange}周{extraCount > 0 ? ` +${extraCount}` : ''}
                          </Text>
                        ) : null}
                      </View>
                    ) : (
                      <Ionicons
                        name="add"
                        size={14}
                        color={theme.border}
                        style={{ opacity: 0.8 }}
                      />
                    )}
                  </Pressable>
                );

                pIdx += span;
              }

              return (
                <View key={d} style={styles.dayCol}>
                  {blocks}
                </View>
              );
            })}
          </Animated.View>
        </Card>

        {/* Hint */}
        <Text style={[styles.hintText, { color: theme.textMuted }]}>
          提示：点击任意空格可直接添加课程，点击已有课程可编辑或删除。
        </Text>
      </ScrollView>

      {/* Add / Edit Course Modal */}
      <Modal
        visible={courseModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCourseModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={[styles.modalSheet, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editingId ? '编辑课程' : '添加课程'}
              </Text>
              <Pressable onPress={() => setCourseModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={theme.textMuted} />
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>课程名称</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="比如：高等数学、数据结构..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  color: theme.text,
                  backgroundColor: theme.cardSubtle,
                  borderColor: theme.border,
                },
              ]}
            />

            <View style={styles.twoColRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>教室</Text>
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="教一 204"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.textInput,
                    {
                      color: theme.text,
                      backgroundColor: theme.cardSubtle,
                      borderColor: theme.border,
                    },
                  ]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>老师</Text>
                <TextInput
                  value={teacher}
                  onChangeText={setTeacher}
                  placeholder="选填"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.textInput,
                    {
                      color: theme.text,
                      backgroundColor: theme.cardSubtle,
                      borderColor: theme.border,
                    },
                  ]}
                />
              </View>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              上课周数（如 6-19 或 10、13）
            </Text>
            <TextInput
              value={weekRange}
              onChangeText={setWeekRange}
              placeholder="如 6-19"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  color: theme.text,
                  backgroundColor: theme.cardSubtle,
                  borderColor: theme.border,
                },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>星期</Text>
            <View style={styles.pillRow}>
              {ALL_DAYS.map((d) => {
                const active = dayOfWeek === d;
                return (
                  <Pressable
                    key={d}
                    onPress={() => setDayOfWeek(d)}
                    style={[
                      styles.smallPill,
                      {
                        backgroundColor: active ? theme.purple : theme.cardSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: active ? '#FFFFFF' : theme.textSecondary,
                      }}
                    >
                      {DAY_LABELS[d]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              第几大节 (每大节含 2 小节)
            </Text>
            <View style={styles.pillRow}>
              {PERIODS.map((p) => {
                const active = period === p;
                const slot = computedSlots[p - 1];
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPeriod(p)}
                    style={[
                      styles.periodPill,
                      {
                        backgroundColor: active ? theme.purple : theme.cardSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: active ? '#FFFFFF' : theme.text,
                      }}
                    >
                      第{p}节
                    </Text>
                    <Text
                      style={{
                        fontSize: 10,
                        color: active ? 'rgba(255,255,255,0.85)' : theme.textMuted,
                      }}
                    >
                      {slot?.firstStart}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>卡片颜色</Text>
            <View style={styles.colorRow}>
              {COURSE_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  style={[
                    styles.colorDot,
                    {
                      backgroundColor: c,
                      borderWidth: color === c ? 3 : 0,
                      borderColor: theme.text,
                    },
                  ]}
                />
              ))}
            </View>

            <View style={styles.modalActions}>
              {editingId ? (
                <Pressable
                  onPress={handleDeleteCourse}
                  style={[styles.deleteBtn, { backgroundColor: theme.dangerSoft }]}
                >
                  <Ionicons name="trash-outline" size={18} color={theme.danger} />
                </Pressable>
              ) : null}
              <Pressable
                onPress={handleSaveCourse}
                style={[styles.saveBtn, { flex: 1, backgroundColor: theme.purple }]}
              >
                <Text style={styles.saveBtnText}>保存课程</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Period Start Time Settings Modal */}
      <Modal
        visible={timeModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setTimeModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={[styles.modalSheet, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                设置每大节开始时间
              </Text>
              <Pressable onPress={() => setTimeModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={theme.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.timeDesc, { color: theme.textMuted }]}>
              只需填写每大节的开始时间（如 08:00），系统会自动按「45分钟 + 5分钟课间 + 45分钟」计算两小节时间。
            </Text>

            <View style={{ gap: 10, marginTop: 12 }}>
              {PERIODS.map((p) => {
                const preview = computePeriodSlot({
                  period: p,
                  startTime: draftTimes[p],
                });
                return (
                  <View
                    key={p}
                    style={[
                      styles.timeSettingRow,
                      { backgroundColor: theme.cardSubtle },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.timeSettingTitle, { color: theme.text }]}>
                        第 {p} 大节 ({preview.subLabel})
                      </Text>
                      <Text style={[styles.timeSettingPreview, { color: theme.textMuted }]}>
                        {preview.firstStart}-{preview.firstEnd} / {preview.secondStart}-
                        {preview.secondEnd}
                      </Text>
                    </View>
                    <TextInput
                      value={draftTimes[p]}
                      onChangeText={(txt) =>
                        setDraftTimes((prev) => ({ ...prev, [p]: txt }))
                      }
                      placeholder="08:00"
                      placeholderTextColor={theme.textMuted}
                      style={[
                        styles.timeInput,
                        {
                          color: theme.text,
                          backgroundColor: theme.card,
                          borderColor: theme.border,
                        },
                      ]}
                    />
                  </View>
                );
              })}
            </View>

            <Pressable
              onPress={handleSaveTimes}
              style={[styles.saveBtn, { marginTop: 18, backgroundColor: theme.primary }]}
            >
              <Text style={styles.saveBtnText}>保存作息时间</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 110,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  toolbarRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  weekBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  weekStepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  weekArrowBtn: {
    width: 34,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  weekCenterBtn: {
    flex: 1,
    alignItems: 'center',
  },
  weekTitleText: {
    fontSize: 14,
    fontWeight: '800',
  },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  toolChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  gridCard: {
    gap: 6,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeColHeader: {
    width: 48,
    alignItems: 'center',
  },
  timeHeaderText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dayHeaderCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 10,
  },
  dayHeaderText: {
    fontSize: 12,
    fontWeight: '700',
  },
  gridColumnsWrap: {
    flexDirection: 'row',
    gap: 4,
  },
  timeAxisCol: {
    width: 48,
    gap: ROW_GAP,
  },
  dayCol: {
    flex: 1,
    gap: ROW_GAP,
  },
  timeCol: {
    width: 48,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  periodNum: {
    fontSize: 11,
    fontWeight: '800',
  },
  subNum: {
    fontSize: 9,
    marginBottom: 4,
  },
  timeRange: {
    fontSize: 9,
    fontWeight: '700',
  },
  timeRangeSub: {
    fontSize: 9,
  },
  breakLine: {
    width: 20,
    height: 1,
    marginVertical: 3,
  },
  cell: {
    width: '100%',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  courseCellInner: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-start',
  },
  mergedCellInner: {
    justifyContent: 'center',
  },
  courseColorBar: {
    width: 18,
    height: 3,
    borderRadius: 2,
    marginBottom: 4,
  },
  cellCourseName: {
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 14,
  },
  cellCourseTime: {
    fontSize: 9,
    fontWeight: '600',
    marginTop: 4,
  },
  cellCourseLoc: {
    fontSize: 9,
    marginTop: 3,
    lineHeight: 12,
  },
  cellCourseWeek: {
    fontSize: 8,
    marginTop: 2,
  },
  hintText: {
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    paddingBottom: 34,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 6,
  },
  textInput: {
    fontSize: 15,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  smallPill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  periodPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
  },
  colorRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  deleteBtn: {
    width: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  timeDesc: {
    fontSize: 12,
    lineHeight: 18,
  },
  timeSettingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    gap: 10,
  },
  timeSettingTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  timeSettingPreview: {
    fontSize: 11,
    marginTop: 2,
  },
  timeInput: {
    width: 78,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
