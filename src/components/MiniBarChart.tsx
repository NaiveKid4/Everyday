import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../store/AppContext';

export interface BarDatum {
  label: string;
  value: number;
  isHighlight?: boolean;
}

interface MiniBarChartProps {
  data: BarDatum[];
  color: string;
  unit?: string;
  height?: number;
  formatValue?: (v: number) => string;
}

export function MiniBarChart({
  data,
  color,
  unit = '',
  height = 112,
  formatValue,
}: MiniBarChartProps) {
  const { theme } = useApp();
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const animValues = useRef(data.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    // Ensure array length matches
    while (animValues.length < data.length) {
      animValues.push(new Animated.Value(0));
    }
    const animations = data.map((item, idx) => {
      const ratio = item.value > 0 ? Math.max(0.08, item.value / maxVal) : 0.04;
      const targetHeight = Math.round(ratio * (height - 22));
      return Animated.timing(animValues[idx], {
        toValue: targetHeight,
        duration: 420,
        delay: idx * 35,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      });
    });
    Animated.parallel(animations).start();
  }, [data, maxVal, height, animValues]);

  return (
    <View style={styles.container}>
      <View style={[styles.barsRow, { height }]}>
        {data.map((item, idx) => {
          const display =
            item.value > 0
              ? formatValue
                ? formatValue(item.value)
                : `${Math.round(item.value)}${unit}`
              : '';
          const barHeight = animValues[idx] ?? new Animated.Value(4);
          return (
            <View key={`${item.label}-${idx}`} style={styles.col}>
              <Text
                numberOfLines={1}
                style={[
                  styles.valueText,
                  {
                    color: item.isHighlight ? color : theme.textMuted,
                    fontWeight: item.isHighlight ? '600' : '400',
                  },
                ]}
              >
                {display}
              </Text>
              <View style={styles.barTrack}>
                <Animated.View
                  style={[
                    styles.bar,
                    {
                      height: barHeight,
                      backgroundColor:
                        item.value === 0
                          ? theme.border
                          : item.isHighlight
                          ? color
                          : `${color}66`,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
      <View style={styles.labelsRow}>
        {data.map((item, idx) => (
          <Text
            key={`lbl-${item.label}-${idx}`}
            style={[
              styles.labelText,
              {
                color: item.isHighlight ? theme.text : theme.textMuted,
                fontWeight: item.isHighlight ? '600' : '400',
              },
            ]}
          >
            {item.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  valueText: {
    fontSize: 10,
    marginBottom: 4,
    height: 14,
  },
  barTrack: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '68%',
    maxWidth: 26,
    borderRadius: 8,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  labelText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
  },
});
