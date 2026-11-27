import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../store/AppContext';
import { Card } from '../components/Card';
import { CORE_MODULES, FUTURE_MODULE_IDEAS } from '../modules/registry';
import { ThemePreference } from '../types';
import { confirmAction, showNotice } from '../utils/dialog';

export function ModulesScreen() {
  const {
    data,
    theme,
    updateSettings,
    exportDataJson,
    importDataJson,
    resetDemoData,
    clearAllRecords,
  } = useApp();

  const [importModalVisible, setImportModalVisible] = useState(false);
  const [importText, setImportText] = useState('');
  const [exportModalVisible, setExportModalVisible] = useState(false);
  const [exportText, setExportText] = useState('');

  const handleExport = async () => {
    const json = exportDataJson();
    if (Platform.OS === 'web') {
      setExportText(json);
      setExportModalVisible(true);
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(json).catch(() => {});
      }
      return;
    }
    try {
      await Share.share({
        title: 'Everyday 数据备份',
        message: json,
      });
    } catch {
      setExportText(json);
      setExportModalVisible(true);
    }
  };

  const handleImport = () => {
    if (!importText.trim()) {
      showNotice('请先粘贴备份内容');
      return;
    }
    const res = importDataJson(importText);
    if (!res.ok) {
      showNotice('恢复失败', res.error ?? '格式不正确');
      return;
    }
    setImportText('');
    setImportModalVisible(false);
    showNotice('恢复成功', '你的 Everyday 数据已成功导入！');
  };

  const handleClear = () => {
    confirmAction(
      '清空所有记录？',
      '这会删除所有花销、运动和课表数据（建议先导出备份）。',
      clearAllRecords,
      '确认清空'
    );
  };

  const themeOptions: { key: ThemePreference; label: string }[] = [
    { key: 'system', label: '跟随系统' },
    { key: 'light', label: '浅色' },
    { key: 'dark', label: '深色' },
  ];

  const toggleableModules = CORE_MODULES.filter((m) => m.toggleable);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View>
          <Text style={[styles.title, { color: theme.text }]}>更多与扩展</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            自由组合你的 Everyday 专属功能
          </Text>
        </View>

        {/* Active Modules Management */}
        <Card style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>已启用功能模块</Text>
          <View style={{ gap: 12 }}>
            {toggleableModules.map((mod) => {
              const key = mod.id as 'expense' | 'exercise' | 'schedule';
              const enabled = data.settings.enabledModules[key];
              return (
                <View key={mod.id} style={styles.moduleRow}>
                  <View
                    style={[
                      styles.moduleIcon,
                      { backgroundColor: `${mod.accentColor}1E` },
                    ]}
                  >
                    <Ionicons name={mod.icon} size={20} color={mod.accentColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.moduleTitle, { color: theme.text }]}>
                      {mod.title}
                    </Text>
                    <Text style={[styles.moduleDesc, { color: theme.textMuted }]}>
                      {mod.description}
                    </Text>
                  </View>
                  <Switch
                    value={enabled}
                    onValueChange={(val) =>
                      updateSettings({
                        enabledModules: {
                          ...data.settings.enabledModules,
                          [key]: val,
                        },
                      })
                    }
                    trackColor={{ false: theme.border, true: theme.primary }}
                  />
                </View>
              );
            })}
          </View>
        </Card>

        {/* Future Extension Roadmap */}
        <Card style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>扩展插槽（随时可加）</Text>
            <View style={[styles.badge, { backgroundColor: theme.primarySoft }]}>
              <Text style={[styles.badgeText, { color: theme.primary }]}>模块化架构</Text>
            </View>
          </View>
          <Text style={[styles.sectionHint, { color: theme.textMuted }]}>
            Everyday 已经做好了模块化注册表，以后你想加任何新功能，直接告诉我，我就能无缝挂载到这里：
          </Text>
          <View style={styles.futureGrid}>
            {FUTURE_MODULE_IDEAS.map((idea) => (
              <View
                key={idea.id}
                style={[styles.futureCard, { backgroundColor: theme.cardSubtle }]}
              >
                <View
                  style={[styles.futureIcon, { backgroundColor: `${idea.color}1E` }]}
                >
                  <Ionicons name={idea.icon} size={18} color={idea.color} />
                </View>
                <Text style={[styles.futureTitle, { color: theme.text }]}>
                  {idea.title}
                </Text>
                <Text style={[styles.futureDesc, { color: theme.textMuted }]}>
                  {idea.description}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Appearance */}
        <Card style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>外观主题</Text>
          <View style={[styles.segmentWrap, { backgroundColor: theme.cardSubtle }]}>
            {themeOptions.map((opt) => {
              const active = data.settings.theme === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => updateSettings({ theme: opt.key })}
                  style={[
                    styles.segmentBtn,
                    active && { backgroundColor: theme.card },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: active ? theme.text : theme.textMuted },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Data Backup & Restore */}
        <Card style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>本地数据与备份</Text>
          <Text style={[styles.sectionHint, { color: theme.textMuted }]}>
            当前共有 {data.expenses.length} 条花销、{data.workouts.length} 条运动、
            {data.courses.length} 门课程，全部自动保存在手机本地。
          </Text>
          <View style={styles.actionStack}>
            <Pressable
              onPress={handleExport}
              style={[styles.actionBtn, { backgroundColor: theme.primarySoft }]}
            >
              <Ionicons name="share-outline" size={18} color={theme.primary} />
              <Text style={[styles.actionBtnText, { color: theme.primary }]}>
                导出 JSON 备份（可存到微信/备忘录）
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setImportModalVisible(true)}
              style={[styles.actionBtn, { backgroundColor: theme.cardSubtle }]}
            >
              <Ionicons name="download-outline" size={18} color={theme.text} />
              <Text style={[styles.actionBtnText, { color: theme.text }]}>
                从 JSON 备份恢复数据
              </Text>
            </Pressable>

            <Pressable
              onPress={handleClear}
              style={[styles.actionBtn, { backgroundColor: theme.dangerSoft }]}
            >
              <Ionicons name="trash-outline" size={18} color={theme.danger} />
              <Text style={[styles.actionBtnText, { color: theme.danger }]}>
                清空全部记录
              </Text>
            </Pressable>
          </View>
        </Card>
      </ScrollView>

      {/* Import Modal */}
      <Modal
        visible={importModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setImportModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.card }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>恢复备份数据</Text>
              <Pressable onPress={() => setImportModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={theme.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.sectionHint, { color: theme.textMuted, marginTop: 6 }]}>
              把之前导出的 Everyday JSON 备份粘贴到下方即可恢复：
            </Text>
            <TextInput
              value={importText}
              onChangeText={setImportText}
              multiline
              placeholder='{"version": 1, ...}'
              placeholderTextColor={theme.textMuted}
              style={[
                styles.jsonInput,
                {
                  color: theme.text,
                  backgroundColor: theme.cardSubtle,
                  borderColor: theme.border,
                },
              ]}
            />
            <Pressable
              onPress={handleImport}
              style={[styles.importBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.importBtnText}>确认恢复</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      {/* Export Modal (Web & Fallback) */}
      <Modal
        visible={exportModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setExportModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.card }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>导出备份数据</Text>
              <Pressable onPress={() => setExportModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={theme.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.sectionHint, { color: theme.textMuted, marginTop: 6 }]}>
              请全选并复制下方 JSON 内容，保存到微信收藏或备忘录即可：
            </Text>
            <TextInput
              value={exportText}
              editable={false}
              multiline
              selectTextOnFocus
              style={[
                styles.jsonInput,
                {
                  color: theme.text,
                  backgroundColor: theme.cardSubtle,
                  borderColor: theme.border,
                },
              ]}
            />
            <Pressable
              onPress={() => setExportModalVisible(false)}
              style={[styles.importBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.importBtnText}>完成</Text>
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
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  sectionCard: {
    gap: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionHint: {
    fontSize: 12,
    lineHeight: 18,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  moduleIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  moduleDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  futureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  futureCard: {
    width: '48%',
    padding: 12,
    borderRadius: 14,
    gap: 6,
  },
  futureIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  futureTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  futureDesc: {
    fontSize: 11,
    lineHeight: 15,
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
  actionStack: {
    gap: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  smallDangerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  smallBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  smallBtnText: {
    fontSize: 13,
    fontWeight: '600',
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
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  jsonInput: {
    height: 160,
    marginTop: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    textAlignVertical: 'top',
    fontSize: 12,
  },
  importBtn: {
    marginTop: 14,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  importBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
