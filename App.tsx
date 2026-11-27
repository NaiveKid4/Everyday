import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AppProvider, useApp } from './src/store/AppContext';
import { CORE_MODULES } from './src/modules/registry';
import { ModuleId } from './src/types';
import { TodayScreen } from './src/screens/TodayScreen';
import { ExpenseScreen } from './src/screens/ExpenseScreen';
import { ExerciseScreen } from './src/screens/ExerciseScreen';
import { ScheduleScreen } from './src/screens/ScheduleScreen';
import { ModulesScreen } from './src/screens/ModulesScreen';
import { consumeHealthSyncFromUrl } from './src/utils/workoutSync';
import { showNotice } from './src/utils/dialog';

const MemoTodayScreen = React.memo(TodayScreen);
const MemoExpenseScreen = React.memo(ExpenseScreen);
const MemoExerciseScreen = React.memo(ExerciseScreen);
const MemoScheduleScreen = React.memo(ScheduleScreen);
const MemoModulesScreen = React.memo(ModulesScreen);

function useWebNativePolish(bgColor: string) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    const styleId = 'everyday-ios-polish';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      html, body, #root {
        height: 100%;
        overflow: hidden;
        overscroll-behavior: none;
        background-color: ${bgColor};
        -webkit-tap-highlight-color: transparent;
        -webkit-font-smoothing: antialiased;
        touch-action: manipulation;
      }
      * {
        -webkit-tap-highlight-color: transparent;
      }
      [data-everyday-pager="true"] {
        scroll-snap-type: x mandatory;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
      }
      [data-everyday-pager="true"]::-webkit-scrollbar {
        display: none;
      }
      [data-everyday-page="true"] {
        scroll-snap-align: start;
        scroll-snap-stop: always;
      }
    `;
  }, [bgColor]);
}

function EverydayShell() {
  const { data, theme, isLoaded, addWorkout, upsertDailyHealthWorkout } = useApp();
  const { width: windowWidth } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<ModuleId>('today');
  const [expenseAddSignal, setExpenseAddSignal] = useState(0);
  const [workoutAddSignal, setWorkoutAddSignal] = useState(0);
  const [tabBarWidth, setTabBarWidth] = useState(0);

  useWebNativePolish(theme.bg);

  const visibleTabs = useMemo(() => {
    return CORE_MODULES.filter((mod) => {
      if (!mod.toggleable) return true;
      const key = mod.id as 'expense' | 'exercise' | 'schedule';
      return data.settings.enabledModules[key];
    });
  }, [data.settings.enabledModules]);

  const currentTab: ModuleId = visibleTabs.some((t) => t.id === activeTab)
    ? activeTab
    : 'today';
  const activeIndex = Math.max(
    0,
    visibleTabs.findIndex((t) => t.id === currentTab)
  );

  const pagerRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const activeTabRef = useRef<ModuleId>(currentTab);
  const programmaticTargetRef = useRef<number | null>(null);
  const programmaticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeTabRef.current = currentTab;
  }, [currentTab]);

  // Sync pager position on viewport resize
  useEffect(() => {
    if (windowWidth <= 0) return;
    pagerRef.current?.scrollTo({
      x: activeIndex * windowWidth,
      animated: false,
    });
    scrollX.setValue(activeIndex * windowWidth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowWidth]);

  useEffect(() => {
    if (!isLoaded) return;
    const payload = consumeHealthSyncFromUrl();
    if (!payload) return;

    const record = {
      type: payload.type,
      durationMin: payload.durationMin,
      distanceKm: payload.distanceKm,
      calories: payload.calories,
      note: payload.note,
      date: payload.date,
    };

    if (payload.isDailySummary) {
      upsertDailyHealthWorkout(record);
    } else {
      addWorkout(record);
    }
    const exerciseIdx = visibleTabs.findIndex((t) => t.id === 'exercise');
    if (exerciseIdx >= 0) {
      setActiveTab('exercise');
      pagerRef.current?.scrollTo({
        x: exerciseIdx * windowWidth,
        animated: true,
      });
    }
    showNotice(
      'Apple 健康同步成功',
      `已自动记录：${record.durationMin} 分钟 · ${record.calories} 千卡${
        record.distanceKm ? ` · ${record.distanceKm} 公里` : ''
      }`
    );
  }, [isLoaded, addWorkout, upsertDailyHealthWorkout, visibleTabs, windowWidth]);

  const handleSelectTab = useCallback(
    (tab: ModuleId) => {
      const targetIdx = visibleTabs.findIndex((t) => t.id === tab);
      if (targetIdx < 0) return;

      Haptics.selectionAsync().catch(() => {});

      const targetX = targetIdx * windowWidth;
      programmaticTargetRef.current = targetX;
      if (programmaticTimerRef.current) {
        clearTimeout(programmaticTimerRef.current);
      }
      programmaticTimerRef.current = setTimeout(() => {
        programmaticTargetRef.current = null;
      }, 480);

      setActiveTab(tab);
      pagerRef.current?.scrollTo({
        x: targetX,
        animated: true,
      });
    },
    [visibleTabs, windowWidth]
  );

  const handlePagerScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      scrollX.setValue(x);

      // Ignore intermediate tab changes during programmatic tab-bar scroll
      if (programmaticTargetRef.current !== null) {
        if (Math.abs(x - programmaticTargetRef.current) < 4) {
          programmaticTargetRef.current = null;
        }
        return;
      }

      if (windowWidth > 0) {
        const nearest = Math.round(x / windowWidth);
        const clamped = Math.max(0, Math.min(visibleTabs.length - 1, nearest));
        const nextTab = visibleTabs[clamped]?.id;
        if (nextTab && nextTab !== activeTabRef.current) {
          activeTabRef.current = nextTab;
          setActiveTab(nextTab);
        }
      }
    },
    [scrollX, visibleTabs, windowWidth]
  );

  const handleQuickAddExpense = useCallback(() => {
    handleSelectTab('expense');
    setExpenseAddSignal((n) => n + 1);
  }, [handleSelectTab]);

  const handleQuickAddWorkout = useCallback(() => {
    handleSelectTab('exercise');
    setWorkoutAddSignal((n) => n + 1);
  }, [handleSelectTab]);

  const handleTabBarLayout = useCallback((e: LayoutChangeEvent) => {
    setTabBarWidth(e.nativeEvent.layout.width);
  }, []);

  const slotWidth =
    tabBarWidth > 0 && visibleTabs.length > 0
      ? (tabBarWidth - 16) / visibleTabs.length
      : 0;

  const pillTranslateX =
    windowWidth > 0 && slotWidth > 0 && visibleTabs.length > 1
      ? scrollX.interpolate({
          inputRange: visibleTabs.map((_, i) => i * windowWidth),
          outputRange: visibleTabs.map((_, i) => i * slotWidth + 5),
          extrapolate: 'clamp',
        })
      : 5;

  return (
    <SafeAreaView
      style={[styles.safeRoot, { backgroundColor: theme.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />

      {/* Persistent Horizontal Swipeable Pager */}
      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        scrollEventThrottle={16}
        onScroll={handlePagerScroll}
        style={styles.pager}
        contentContainerStyle={styles.pagerContent}
        {...(Platform.OS === 'web' ? ({ dataSet: { everydayPager: 'true' } } as object) : {})}
      >
        {visibleTabs.map((tab) => (
          <View
            key={tab.id}
            style={[styles.pageContainer, { width: windowWidth }]}
            {...(Platform.OS === 'web' ? ({ dataSet: { everydayPage: 'true' } } as object) : {})}
          >
            {tab.id === 'today' && (
              <MemoTodayScreen
                onNavigate={handleSelectTab}
                onQuickAddExpense={handleQuickAddExpense}
                onQuickAddWorkout={handleQuickAddWorkout}
              />
            )}
            {tab.id === 'expense' && (
              <MemoExpenseScreen openAddSignal={expenseAddSignal} />
            )}
            {tab.id === 'exercise' && (
              <MemoExerciseScreen openAddSignal={workoutAddSignal} />
            )}
            {tab.id === 'schedule' && <MemoScheduleScreen />}
            {tab.id === 'modules' && <MemoModulesScreen />}
          </View>
        ))}
      </ScrollView>

      {/* Floating Frosted-Glass iOS Tab Bar */}
      <SafeAreaView
        edges={['bottom']}
        style={[
          styles.tabBarWrapper,
          {
            backgroundColor: theme.tabBarBg,
            borderTopColor: theme.border,
          },
          Platform.OS === 'web'
            ? ({
                backdropFilter: 'blur(24px) saturate(180%)',
                WebkitBackdropFilter: 'blur(24px) saturate(180%)',
              } as object)
            : null,
        ]}
      >
        <View style={styles.tabBarInner} onLayout={handleTabBarLayout}>
          {slotWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.activePill,
                {
                  width: Math.max(44, slotWidth - 10),
                  backgroundColor: theme.primarySoft,
                  transform: [{ translateX: pillTranslateX }],
                },
              ]}
            />
          )}

          {visibleTabs.map((tab) => {
            const focused = currentTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => handleSelectTab(tab.id)}
                style={styles.tabItem}
              >
                <Ionicons
                  name={focused ? tab.activeIcon : tab.icon}
                  size={21}
                  color={focused ? theme.primary : theme.textMuted}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: focused ? theme.primary : theme.textMuted,
                      fontWeight: focused ? '700' : '500',
                    },
                  ]}
                >
                  {tab.shortTitle}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <EverydayShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
  },
  pager: {
    flex: 1,
  },
  pagerContent: {
    flexGrow: 1,
  },
  pageContainer: {
    flex: 1,
    height: '100%',
  },
  tabBarWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabBarInner: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 6,
    paddingBottom: 6,
    paddingHorizontal: 8,
  },
  activePill: {
    position: 'absolute',
    left: 8,
    top: 5,
    bottom: 5,
    borderRadius: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 10,
    marginTop: 2,
  },
});
