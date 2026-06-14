import { useState, useRef, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, ANIMATION } from '../constants/theme';
import { useRestDay } from '../utils/streak';
import { getStreak, hasStudiedToday } from '../db/queries';

interface RestDayButtonProps {
  onUsed: () => void; // callback — parent refreshes streak badge
}

export function RestDayButton({ onUsed }: RestDayButtonProps) {
  const [usedMessage, setUsedMessage] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const streak = getStreak();
  const restDaysLeft = 1 - streak.rest_days_used_this_week;
  const alreadyStudiedToday = hasStudiedToday();

  useEffect(() => {
    if (!usedMessage) return;
    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: ANIMATION.normal,
        useNativeDriver: true,
      }).start(() => setUsedMessage(null));
    }, 2000);
    return () => clearTimeout(timer);
  }, [usedMessage]);

  // Don't show if already studied today — no need for rest day
  if (alreadyStudiedToday && !usedMessage) return null;

  // Don't show if rest day already used this week (and we're not mid success-message)
  if (restDaysLeft <= 0 && !usedMessage) return null;

  function handlePress() {
    const result = useRestDay();
    if (result.success) {
      setUsedMessage('🌙  Rest day taken.\nSee you tomorrow. Your streak is safe.');
      onUsed();
    } else {
      setUsedMessage(result.message);
    }
  }

  if (usedMessage) {
    return (
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        <Text style={styles.successText}>{usedMessage}</Text>
      </Animated.View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <Pressable
        style={styles.container}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel="Use your rest day — your streak will be protected"
      >
        <Ionicons name="moon-outline" size={20} color={COLORS.restDayText} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Take a rest day</Text>
          <Text style={styles.subtitle}>Your streak stays safe · {restDaysLeft} left this week</Text>
        </View>
      </Pressable>
      <Text style={styles.hint}>
        Rest is part of the science. Memory consolidates during downtime.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: SPACING.sm,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.restDayBg,
    borderWidth: 0.5,
    borderColor: COLORS.restDayBorder,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    minHeight: 44,
  },
  title: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.restDayText,
  },
  subtitle: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.restDayText,
    marginTop: 2,
  },
  hint: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.xs,
  },
  successText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.restDayText,
    lineHeight: 20,
  },
});
