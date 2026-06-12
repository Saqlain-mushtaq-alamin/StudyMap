import { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';

interface ReadinessBarProps {
  percent: number;       // 0–100, target value
  prevPercent?: number;  // starting value to animate from
  animated?: boolean;
  showLabel?: boolean;
  color?: string;
}

function getReadinessColor(percent: number): string {
  if (percent <= 25) return COLORS.readinessRed;
  if (percent <= 50) return COLORS.readinessAmber;
  if (percent <= 79) return COLORS.readinessBlue;
  return COLORS.readinessGreen;
}

export function ReadinessBar({
  percent,
  prevPercent = 0,
  animated = true,
  showLabel = true,
  color,
}: ReadinessBarProps) {
  const animatedWidth = useRef(new Animated.Value(prevPercent)).current;

  useEffect(() => {
    if (!animated) {
      animatedWidth.setValue(percent);
      return;
    }
    Animated.timing(animatedWidth, {
      toValue: percent,
      duration: 1000,
      useNativeDriver: false, // width cannot use native driver
    }).start();
  }, [percent, animated]);

  const fillColor = color ?? getReadinessColor(percent);

  return (
    <View>
      {showLabel && (
        <View style={styles.labelRow}>
          <Text style={styles.label}>Exam readiness</Text>
          <Text style={styles.percent}>{percent}%</Text>
        </View>
      )}
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            {
              backgroundColor: fillColor,
              width: animatedWidth.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
                extrapolate: 'clamp',
              }),
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  label: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
  },
  percent: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  track: {
    height: 10,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
});
