import React, { useEffect, useMemo, useState } from 'react';
import {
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
import { getShortcutUrlTemplate } from '../utils/workoutSync';
import { Card } from '../components/Card';
import { MiniBarChart } from '../components/MiniBarChart';
import { ProgressBar } from '../components/ProgressBar';
import { EmptyState } from '../components/EmptyState';
import { WORKOUT_TYPES } from '../theme/theme';
import { WorkoutItem, WorkoutTypeId } from '../types';
import {
  calculateStreakDays,
  formatDateKey,
  formatShortDate,
  getLastNDays,
  getOffsetDateKey,
} from '../utils/date';

const WORKOUT_KEYS = Object.keys(WORKOUT_TYPES) as WorkoutTypeId[];

interface ExerciseScreenProps {
  openAddSignal?: number;
}

export function ExerciseScreen({ openAddSignal = 0 }: ExerciseScreenProps) {
  const { data, theme, addWorkout, deleteWorkout, updateSettings } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [syncGuideVisible, setSyncGuideVisible] = useState(false);

  const [type, setType] = useState<WorkoutTypeId>('run');
  const [durationInput, setDurationInput] = useState('30');
  const [distanceInput, setDistanceInput] = useState('');
  const [note, setNote] = useState('');
  const [dateInput, setDateInput] = useState(formatDateKey());
  const [goalInput, setGoalInput] = useState(String(data.settings.weeklyExerciseGoalMin));

  useEffect(() => {
    if (openAddSignal > 0) {
      setDateInput(formatDateKey());
      setModalVisible(true);
    }
  }, [openAddSignal]);

  const { weekMin, weekKcal, weekSessions, streak } = useMemo(() => {
    const last7Set = new Set<string>();
    for (let i = 0; i < 7; i++) {
      last7Set.add(getOffsetDateKey(-i));
    }
    let min = 0;
    let kcal = 0;
    let sessions = 0;
    for (const w of data.workouts) {
      if (last7Set.has(w.date)) {
        min += w.durationMin;
        kcal += w.calories;
        sessions++;
      }
    }
    return {
      weekMin: min,
      weekKcal: kcal,
      weekSessions: sessions,
      streak: calculateStreakDays(data.workouts.map((w) => w.date)),
    };
  }, [data.workouts]);

  const last7ChartData = useMemo(() => {
    const days = getLastNDays(7);
    const map = new Map<string, number>();
    for (const w of data.workouts) {
      map.set(w.date, (map.get(w.date) ?? 0) + w.durationMin);
    }
    return days.map((d) => ({
      label: d.label,
      value: map.get(d.dateKey) ?? 0,
      isHighlight: d.isToday,
    }));
  }, [data.workouts]);

  const handleSaveWorkout = () => {
    const duration = parseInt(durationInput, 10);
    if (!Number.isFinite(duration) || duration <= 0) {
      showNotice('请输入有效时长', '运动时长需要大于 0 分钟');
      return;
    }
    const meta = WORKOUT_TYPES[type];
    const distance =
      meta.hasDistance && distanceInput.trim()
        ? parseFloat(distanceInput.replace(/,/g, '.'))
        : undefined;
    const calories = Math.round(duration * meta.kcalPerMin);
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())
      ? dateInput.trim()
      : formatDateKey();

    addWorkout({
      type,
      durationMin: duration,
      distanceKm: distance && Number.isFinite(distance) && distance > 0 ? distance : undefined,
      calories,
      note: note.trim(),
      date: cleanDate,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setDistanceInput('');
    setNote('');
    setModalVisible(false);
  };

  const handleDelete = (item: WorkoutItem) => {
    confirmAction(
      '删除这条运动记录？',
      `${WORKOUT_TYPES[item.type].label} · ${item.durationMin} 分钟`,
      () => deleteWorkout(item.id),
      '删除'
    );
  };

  const handleSaveGoal = () => {
    const val = parseInt(goalInput, 10);
    if (!Number.isFinite(val) || val <= 0) {
      showNotice('请输入有效目标', '每周运动目标需要大于 0 分钟');
      return;
    }
    updateSettings({ weeklyExerciseGoalMin: val });
    setGoalModalVisible(false);
  };

  const goalRatio =
    data.settings.weeklyExerciseGoalMin > 0
      ? weekMin / data.settings.weeklyExerciseGoalMin
      : 0;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>运动打卡</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              坚持动起来，记录每一次进步
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => setSyncGuideVisible(true)}
              style={[
                styles.syncBtn,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Ionicons name="heart-outline" size={16} color={theme.danger} />
              <Text style={[styles.syncBtnText, { color: theme.text }]}>健康同步</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setDateInput(formatDateKey());
                setModalVisible(true);
              }}
              style={[styles.addBtn, { backgroundColor: theme.success }]}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
              <Text style={styles.addBtnText}>记运动</Text>
            </Pressable>
          </View>
        </View>

        {/* Top Stats Row */}
        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>连续打卡</Text>
            <Text style={[styles.statValue, { color: theme.success }]}>
              {streak}
              <Text style={[styles.statUnit, { color: theme.textSecondary }]}> 天</Text>
            </Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>近 7 天消耗</Text>
            <Text style={[styles.statValue, { color: theme.warning }]}>
              {weekKcal}
              <Text style={[styles.statUnit, { color: theme.textSecondary }]}> kcal</Text>
            </Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>近 7 天次数</Text>
            <Text style={[styles.statValue, { color: theme.primary }]}>
              {weekSessions}
              <Text style={[styles.statUnit, { color: theme.textSecondary }]}> 次</Text>
            </Text>
          </Card>
        </View>

        {/* Weekly Goal Card */}
        <Card style={styles.sectionCard}>
          <View style={styles.goalHeader}>
            <View>
              <Text style={[styles.cardTitle, { color: theme.text }]}>本周运动目标</Text>
              <Text style={[styles.goalSub, { color: theme.textMuted }]}>
                已完成 {weekMin} / {data.settings.weeklyExerciseGoalMin} 分钟
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setGoalInput(String(data.settings.weeklyExerciseGoalMin));
                setGoalModalVisible(true);
              }}
              style={[styles.goalChip, { backgroundColor: theme.cardSubtle }]}
            >
              <Text style={[styles.goalChipText, { color: theme.textSecondary }]}>
                修改目标
              </Text>
            </Pressable>
          </View>
          <ProgressBar progress={goalRatio} color={theme.success} height={10} />
        </Card>

        {/* 7-Day Bar Chart */}
        <Card style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>近 7 天运动时长 (分钟)</Text>
          <MiniBarChart data={last7ChartData} color={theme.success} unit="m" />
        </Card>

        {/* History List */}
        <Card style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>运动记录</Text>
          {data.workouts.length === 0 ? (
            <EmptyState
              icon="fitness-outline"
              title="还没有运动记录"
              subtitle="点击右上角「记运动」开启今天的打卡吧"
            />
          ) : (
            <View style={{ gap: 10 }}>
              {data.workouts.map((item) => {
                const meta = WORKOUT_TYPES[item.type];
                return (
                  <Pressable
                    key={item.id}
                    onLongPress={() => handleDelete(item)}
                    style={[styles.workoutRow, { backgroundColor: theme.cardSubtle }]}
                  >
                    <View
                      style={[
                        styles.workoutIcon,
                        { backgroundColor: `${meta.color}20` },
                      ]}
                    >
                      <Ionicons
                        name={meta.icon as keyof typeof Ionicons.glyphMap}
                        size={20}
                        color={meta.color}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.workoutTitle, { color: theme.text }]}>
                        {meta.label}
                        {item.distanceKm ? ` · ${item.distanceKm} km` : ''}
                      </Text>
                      <Text style={[styles.workoutSub, { color: theme.textMuted }]}>
                        {formatShortDate(item.date)}
                        {item.note ? ` · ${item.note}` : ' · 长按可删除'}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.workoutMin, { color: theme.success }]}>
                        {item.durationMin} 分钟
                      </Text>
                      <Text style={[styles.workoutKcal, { color: theme.textMuted }]}>
                        {item.calories} kcal
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </Card>
      </ScrollView>

      {/* Add Workout Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={[styles.modalSheet, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>记录一次运动</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={theme.textMuted} />
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>运动类型</Text>
            <View style={styles.typeGrid}>
              {WORKOUT_KEYS.map((key) => {
                const meta = WORKOUT_TYPES[key];
                const active = type === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setType(key)}
                    style={[
                      styles.typeChip,
                      {
                        backgroundColor: active ? `${meta.color}22` : theme.cardSubtle,
                        borderColor: active ? meta.color : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons
                      name={meta.icon as keyof typeof Ionicons.glyphMap}
                      size={16}
                      color={active ? meta.color : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.typeChipText,
                        { color: active ? meta.color : theme.textSecondary },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.twoColRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  时长 (分钟)
                </Text>
                <TextInput
                  value={durationInput}
                  onChangeText={setDurationInput}
                  keyboardType="number-pad"
                  placeholder="30"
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
              {WORKOUT_TYPES[type].hasDistance && (
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                    距离 (公里，选填)
                  </Text>
                  <TextInput
                    value={distanceInput}
                    onChangeText={setDistanceInput}
                    keyboardType="decimal-pad"
                    placeholder="如 3.5"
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
              )}
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>备注</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="比如：操场夜跑、健身房练背..."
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

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              日期 (YYYY-MM-DD)
            </Text>
            <TextInput
              value={dateInput}
              onChangeText={setDateInput}
              placeholder={formatDateKey()}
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

            <Pressable
              onPress={handleSaveWorkout}
              style={[styles.saveBtn, { backgroundColor: theme.success }]}
            >
              <Text style={styles.saveBtnText}>完成打卡</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Goal Modal */}
      <Modal
        visible={goalModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setGoalModalVisible(false)}
      >
        <View style={styles.centerBackdrop}>
          <View style={[styles.dialogCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              设置每周运动目标 (分钟)
            </Text>
            <TextInput
              value={goalInput}
              onChangeText={setGoalInput}
              keyboardType="number-pad"
              placeholder="例如 180"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  marginTop: 14,
                  color: theme.text,
                  backgroundColor: theme.cardSubtle,
                  borderColor: theme.border,
                },
              ]}
            />
            <View style={styles.dialogActions}>
              <Pressable
                onPress={() => setGoalModalVisible(false)}
                style={[styles.dialogBtn, { backgroundColor: theme.cardSubtle }]}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>取消</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveGoal}
                style={[styles.dialogBtn, { backgroundColor: theme.success }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>保存</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      {/* Apple Health Shortcut Guide Modal */}
      <Modal
        visible={syncGuideVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSyncGuideVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                同步 Apple 健康数据
              </Text>
              <Pressable onPress={() => setSyncGuideVisible(false)}>
                <Ionicons name="close-circle" size={26} color={theme.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.guideIntro, { color: theme.textSecondary }]}>
              在 iPhone 自带的「快捷指令」App 中新建一条指令，即可 1 秒把苹果「健身 / 健康」的今日运动数据自动填入 Everyday：
            </Text>
            <View style={[styles.guideBox, { backgroundColor: theme.cardSubtle }]}>
              <Text style={[styles.guideStep, { color: theme.text }]}>
                1. 添加操作「查找健康样本」→ 类型选「锻炼分钟数」，开始日期选「今天」，分组方式选「天」。
              </Text>
              <Text style={[styles.guideStep, { color: theme.text }]}>
                2. 再添加一个「查找健康样本」→ 类型选「动态能量」(单位千卡)，同样选「今天」。
              </Text>
              <Text style={[styles.guideStep, { color: theme.text }]}>
                3. 添加操作「URL」，粘贴下方地址模板，并把方括号里的文字替换成上面查到的结果：
              </Text>
              <TextInput
                value={getShortcutUrlTemplate()}
                editable={false}
                multiline
                selectTextOnFocus
                style={[
                  styles.urlPreview,
                  {
                    color: theme.primary,
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              />
              <Text style={[styles.guideStep, { color: theme.text }]}>
                4. 最后添加操作「打开 URL」，运行后就会自动把今天的数据同步进 Everyday（同一天多次运行会自动更新，不重复）！
              </Text>
            </View>
            <Pressable
              onPress={() => {
                const tpl = getShortcutUrlTemplate();
                if (
                  Platform.OS === 'web' &&
                  typeof navigator !== 'undefined' &&
                  navigator.clipboard?.writeText
                ) {
                  navigator.clipboard.writeText(tpl).catch(() => {});
                  showNotice('已复制链接模板', '去 iPhone「快捷指令」里粘贴即可');
                }
                setSyncGuideVisible(false);
              }}
              style={[styles.saveBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.saveBtnText}>复制链接模板并关闭</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 110,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  syncBtnText: {
    fontSize: 13,
    fontWeight: '600',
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
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
  },
  statUnit: {
    fontSize: 11,
    fontWeight: '500',
  },
  sectionCard: {
    gap: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalSub: {
    fontSize: 12,
    marginTop: 2,
  },
  goalChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  goalChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  workoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
  },
  workoutIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  workoutSub: {
    fontSize: 11,
    marginTop: 2,
  },
  workoutMin: {
    fontSize: 15,
    fontWeight: '800',
  },
  workoutKcal: {
    fontSize: 11,
    marginTop: 2,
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
    marginBottom: 12,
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
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  typeChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  textInput: {
    fontSize: 15,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  saveBtn: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialogCard: {
    width: '100%',
    borderRadius: 20,
    padding: 20,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  dialogBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  guideIntro: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  guideBox: {
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  guideStep: {
    fontSize: 12,
    lineHeight: 18,
  },
  urlPreview: {
    fontSize: 11,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
  },
});
