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
import { Card } from '../components/Card';
import { MiniBarChart } from '../components/MiniBarChart';
import { ProgressBar } from '../components/ProgressBar';
import { EmptyState } from '../components/EmptyState';
import { EXPENSE_CATEGORIES } from '../theme/theme';
import { ExpenseCategoryId, ExpenseItem } from '../types';
import {
  formatDateKey,
  formatMonthKey,
  formatShortDate,
  getLastNDays,
} from '../utils/date';

const CATEGORY_KEYS = Object.keys(EXPENSE_CATEGORIES) as ExpenseCategoryId[];

interface ExpenseScreenProps {
  openAddSignal?: number;
}

export function ExpenseScreen({ openAddSignal = 0 }: ExpenseScreenProps) {
  const { data, theme, addExpense, deleteExpense, updateSettings } = useApp();
  const [range, setRange] = useState<'today' | 'month'>('month');
  const [modalVisible, setModalVisible] = useState(false);
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);

  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategoryId>('food');
  const [note, setNote] = useState('');
  const [dateInput, setDateInput] = useState(formatDateKey());
  const [budgetInput, setBudgetInput] = useState(String(data.settings.monthlyBudget));

  useEffect(() => {
    if (openAddSignal > 0) {
      setDateInput(formatDateKey());
      setModalVisible(true);
    }
  }, [openAddSignal]);

  const todayKey = formatDateKey();
  const monthKey = formatMonthKey();

  const filteredExpenses = useMemo(() => {
    return data.expenses.filter((e) =>
      range === 'today' ? e.date === todayKey : e.date.startsWith(monthKey)
    );
  }, [data.expenses, range, todayKey, monthKey]);

  const totalAmount = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  const monthTotal = useMemo(
    () =>
      data.expenses
        .filter((e) => e.date.startsWith(monthKey))
        .reduce((sum, e) => sum + e.amount, 0),
    [data.expenses, monthKey]
  );

  const last7ChartData = useMemo(() => {
    const days = getLastNDays(7);
    const sumMap = new Map<string, number>();
    for (const e of data.expenses) {
      sumMap.set(e.date, (sumMap.get(e.date) ?? 0) + e.amount);
    }
    return days.map((d) => ({
      label: d.label,
      value: sumMap.get(d.dateKey) ?? 0,
      isHighlight: d.isToday,
    }));
  }, [data.expenses]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<ExpenseCategoryId, number>();
    for (const e of filteredExpenses) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    }
    return Array.from(map.entries())
      .map(([cat, amount]) => ({
        category: cat,
        amount,
        ratio: totalAmount > 0 ? amount / totalAmount : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses, totalAmount]);

  const groupedExpenses = useMemo(() => {
    const groups = new Map<string, ExpenseItem[]>();
    for (const e of filteredExpenses) {
      const list = groups.get(e.date) ?? [];
      list.push(e);
      groups.set(e.date, list);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredExpenses]);

  const handleSaveExpense = () => {
    const parsed = parseFloat(amountInput.replace(/,/g, '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      showNotice('请输入有效金额', '金额需要大于 0 哦');
      return;
    }
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())
      ? dateInput.trim()
      : formatDateKey();

    addExpense({
      amount: Math.round(parsed * 100) / 100,
      category,
      note: note.trim(),
      date: cleanDate,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setAmountInput('');
    setNote('');
    setModalVisible(false);
  };

  const handleDelete = (item: ExpenseItem) => {
    confirmAction(
      '删除这笔花销？',
      `${EXPENSE_CATEGORIES[item.category].label} ¥${item.amount.toFixed(2)}`,
      () => deleteExpense(item.id),
      '删除'
    );
  };

  const handleSaveBudget = () => {
    const val = parseInt(budgetInput, 10);
    if (!Number.isFinite(val) || val <= 0) {
      showNotice('请输入有效预算', '预算金额需要大于 0');
      return;
    }
    updateSettings({ monthlyBudget: val });
    setBudgetModalVisible(false);
  };

  const budgetRatio =
    data.settings.monthlyBudget > 0 ? monthTotal / data.settings.monthlyBudget : 0;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>花销记账</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              直观掌握每一笔支出
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setDateInput(formatDateKey());
              setModalVisible(true);
            }}
            style={[styles.addBtn, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addBtnText}>记一笔</Text>
          </Pressable>
        </View>

        {/* Range Segmented Control */}
        <View style={[styles.segmentWrap, { backgroundColor: theme.cardSubtle }]}>
          <Pressable
            onPress={() => setRange('today')}
            style={[
              styles.segmentBtn,
              range === 'today' && { backgroundColor: theme.card },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                { color: range === 'today' ? theme.text : theme.textMuted },
              ]}
            >
              今天
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setRange('month')}
            style={[
              styles.segmentBtn,
              range === 'month' && { backgroundColor: theme.card },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                { color: range === 'month' ? theme.text : theme.textMuted },
              ]}
            >
              本月总览
            </Text>
          </Pressable>
        </View>

        {/* Summary Card */}
        <Card style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                {range === 'today' ? '今日共支出' : '本月共支出'}
              </Text>
              <Text style={[styles.summaryAmount, { color: theme.text }]}>
                ¥{totalAmount.toFixed(2)}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setBudgetInput(String(data.settings.monthlyBudget));
                setBudgetModalVisible(true);
              }}
              style={[styles.budgetChip, { backgroundColor: theme.cardSubtle }]}
            >
              <Text style={[styles.budgetChipText, { color: theme.textSecondary }]}>
                月预算 ¥{data.settings.monthlyBudget}
              </Text>
              <Ionicons name="create-outline" size={14} color={theme.textMuted} />
            </Pressable>
          </View>
          <ProgressBar
            progress={budgetRatio}
            color={budgetRatio > 0.9 ? theme.danger : theme.warning}
            height={8}
          />
          <Text style={[styles.budgetHint, { color: theme.textMuted }]}>
            {monthTotal <= data.settings.monthlyBudget
              ? `本月剩余可用预算 ¥${(data.settings.monthlyBudget - monthTotal).toFixed(1)}`
              : `已超出本月预算 ¥${(monthTotal - data.settings.monthlyBudget).toFixed(1)}`}
          </Text>
        </Card>

        {/* 7-Day Trend Bar Chart */}
        <Card style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>近 7 天花销趋势</Text>
          <MiniBarChart
            data={last7ChartData}
            color={theme.warning}
            formatValue={(v) => (v >= 100 ? `${Math.round(v)}` : v.toFixed(0))}
          />
        </Card>

        {/* Category Breakdown */}
        {categoryBreakdown.length > 0 && (
          <Card style={styles.sectionCard}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              {range === 'today' ? '今日分类占比' : '本月分类占比'}
            </Text>
            <View style={{ gap: 12 }}>
              {categoryBreakdown.map((item) => {
                const meta = EXPENSE_CATEGORIES[item.category];
                return (
                  <View key={item.category} style={{ gap: 6 }}>
                    <View style={styles.catRow}>
                      <View style={styles.catLeft}>
                        <View
                          style={[
                            styles.catDot,
                            { backgroundColor: `${meta.color}22` },
                          ]}
                        >
                          <Ionicons
                            name={meta.icon as keyof typeof Ionicons.glyphMap}
                            size={14}
                            color={meta.color}
                          />
                        </View>
                        <Text style={[styles.catName, { color: theme.text }]}>
                          {meta.label}
                        </Text>
                        <Text style={[styles.catPct, { color: theme.textMuted }]}>
                          {Math.round(item.ratio * 100)}%
                        </Text>
                      </View>
                      <Text style={[styles.catAmount, { color: theme.text }]}>
                        ¥{item.amount.toFixed(2)}
                      </Text>
                    </View>
                    <ProgressBar progress={item.ratio} color={meta.color} height={6} />
                  </View>
                );
              })}
            </View>
          </Card>
        )}

        {/* Grouped Expense List */}
        <Card style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>账单明细</Text>
          {groupedExpenses.length === 0 ? (
            <EmptyState
              icon="receipt-outline"
              title="暂时还没有花销记录"
              subtitle="点击右上角「记一笔」开始记录吧"
            />
          ) : (
            <View style={{ gap: 16 }}>
              {groupedExpenses.map(([dateKey, items]) => {
                const dayTotal = items.reduce((s, i) => s + i.amount, 0);
                return (
                  <View key={dateKey} style={{ gap: 8 }}>
                    <View style={styles.groupHeader}>
                      <Text style={[styles.groupDate, { color: theme.textSecondary }]}>
                        {formatShortDate(dateKey)}
                      </Text>
                      <Text style={[styles.groupSum, { color: theme.textMuted }]}>
                        小计 ¥{dayTotal.toFixed(2)}
                      </Text>
                    </View>
                    {items.map((item) => {
                      const meta = EXPENSE_CATEGORIES[item.category];
                      return (
                        <Pressable
                          key={item.id}
                          onLongPress={() => handleDelete(item)}
                          style={[
                            styles.expenseRow,
                            { backgroundColor: theme.cardSubtle },
                          ]}
                        >
                          <View
                            style={[
                              styles.expenseIcon,
                              { backgroundColor: `${meta.color}20` },
                            ]}
                          >
                            <Ionicons
                              name={meta.icon as keyof typeof Ionicons.glyphMap}
                              size={18}
                              color={meta.color}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.expenseTitle, { color: theme.text }]}>
                              {item.note || meta.label}
                            </Text>
                            <Text style={[styles.expenseSub, { color: theme.textMuted }]}>
                              {meta.label} · 长按可删除
                            </Text>
                          </View>
                          <Text style={[styles.expenseAmount, { color: theme.text }]}>
                            -¥{item.amount.toFixed(2)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          )}
        </Card>
      </ScrollView>

      {/* Add Expense Modal */}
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
              <Text style={[styles.modalTitle, { color: theme.text }]}>记一笔花销</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={theme.textMuted} />
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>金额 (元)</Text>
            <TextInput
              value={amountInput}
              onChangeText={setAmountInput}
              placeholder="0.00"
              placeholderTextColor={theme.textMuted}
              keyboardType="decimal-pad"
              autoFocus
              style={[
                styles.amountInput,
                {
                  color: theme.text,
                  backgroundColor: theme.cardSubtle,
                  borderColor: theme.border,
                },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>分类</Text>
            <View style={styles.catGrid}>
              {CATEGORY_KEYS.map((key) => {
                const meta = EXPENSE_CATEGORIES[key];
                const active = category === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setCategory(key)}
                    style={[
                      styles.catChip,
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
                        styles.catChipText,
                        { color: active ? meta.color : theme.textSecondary },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>备注</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="比如：二食堂午饭、瑞幸咖啡..."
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
              onPress={handleSaveExpense}
              style={[styles.saveBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.saveBtnText}>保存记录</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Budget Modal */}
      <Modal
        visible={budgetModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setBudgetModalVisible(false)}
      >
        <View style={styles.centerBackdrop}>
          <View style={[styles.dialogCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>设置每月预算</Text>
            <TextInput
              value={budgetInput}
              onChangeText={setBudgetInput}
              keyboardType="number-pad"
              placeholder="例如 1500"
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
                onPress={() => setBudgetModalVisible(false)}
                style={[styles.dialogBtn, { backgroundColor: theme.cardSubtle }]}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>取消</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveBudget}
                style={[styles.dialogBtn, { backgroundColor: theme.primary }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>保存</Text>
              </Pressable>
            </View>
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
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  summaryCard: {
    gap: 12,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryAmount: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
    marginTop: 2,
  },
  budgetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  budgetChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  budgetHint: {
    fontSize: 12,
  },
  sectionCard: {
    gap: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  catRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catDot: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    fontSize: 14,
    fontWeight: '600',
  },
  catPct: {
    fontSize: 12,
  },
  catAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupDate: {
    fontSize: 13,
    fontWeight: '700',
  },
  groupSum: {
    fontSize: 12,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
  },
  expenseIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  expenseSub: {
    fontSize: 11,
    marginTop: 2,
  },
  expenseAmount: {
    fontSize: 15,
    fontWeight: '700',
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
    marginBottom: 14,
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
  amountInput: {
    fontSize: 28,
    fontWeight: '800',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  textInput: {
    fontSize: 15,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  catChipText: {
    fontSize: 13,
    fontWeight: '600',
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
});
