import { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, AccessibilityInfo } from 'react-native';
import { COLORS, FONT_SIZE } from '../constants/theme';
import type { DailyBar } from '../types';

interface WeeklyChartProps {
  bars: DailyBar[];
  accentColor?: string;
}

export function WeeklyChart({ bars, accentColor = COLORS.primary }: WeeklyChartProps) {
  const maxMinutes = Math.max(...bars.map(b => b.totalMinutes), 1);

  return (
    <View style={styles.row}>
      {bars.map((bar, i) => (
        <BarColumn key={bar.date} bar={bar} maxMinutes={maxMinutes} accentColor={accentColor} index={i} />
      ))}
    </View>
  );
}

interface BarColumnProps {
  bar: DailyBar;
  maxMinutes: number;
  accentColor: string;
  index: number;
}

function BarColumn({ bar, maxMinutes, accentColor, index }: BarColumnProps) {
  const heightPercent = bar.totalMinutes / maxMinutes;
  const animatedHeight = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (reduceMotion) {
        animatedHeight.setValue(heightPercent);
        return;
      }
      Animated.timing(animatedHeight, {
        toValue: heightPercent,
        duration: 500,
        delay: index * 40,
        useNativeDriver: false,
      }).start();
    }).catch(() => {
      Animated.timing(animatedHeight, {
        toValue: heightPercent,
        duration: 500,
        delay: index * 40,
        useNativeDriver: false,
      }).start();
    });
  }, [heightPercent]);

  return (
    <View style={styles.column}>
      <View style={styles.barTrack}>
        {bar.totalMinutes > 0 && (
          <Animated.View
            style={[
              styles.bar,
              {
                backgroundColor: bar.isToday ? accentColor : accentColor + '66',
                height: animatedHeight.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
            accessibilityLabel={`${bar.label}: ${bar.totalMinutes} minutes studied`}
          />
        )}
      </View>
      <Text style={[styles.dayLabel, bar.isToday && styles.dayLabelToday]}>{bar.label}</Text>
      {bar.totalMinutes > 0 && <Text style={styles.minuteLabel}>{bar.totalMinutes}m</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 120,
    gap: 6,
  },
  column: {
    flex: 1,
    alignItems: 'center',
  },
  barTrack: {
    width: '80%',
    height: 90,
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderRadius: 4,
    minHeight: 4,
  },
  dayLabel: {
    fontSize: FONT_SIZE.xs,
    marginTop: 4,
    color: COLORS.textSecondary,
  },
  dayLabelToday: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  minuteLabel: {
    fontSize: 10,
    color: COLORS.textHint,
  },
});
