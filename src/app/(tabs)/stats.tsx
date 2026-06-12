import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../../constants/theme';
import { getStreak, getTodaysTotalStudySeconds } from '../../db/queries';
import { useRestDay } from '../../utils/streak';

function formatHours(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export default function StatsScreen() {
  const [streak, setStreak] = useState(0);
  const [restDaysUsed, setRestDaysUsed] = useState(0);
  const [todaySeconds, setTodaySeconds] = useState(0);

  const load = useCallback(() => {
    const record = getStreak();
    setStreak(record.current_streak);
    setRestDaysUsed(record.rest_days_used_this_week);
    setTodaySeconds(getTodaysTotalStudySeconds());
  }, []);

  useFocusEffect(load);

  function handleRestDay() {
    const result = useRestDay();
    Alert.alert(result.success ? 'Rest day taken' : 'Rest day', result.message);
    load();
  }

  return (
    <View style={styles.container}>
      <View style={styles.streakCard}>
        <Ionicons name="flame" size={40} color={COLORS.warning} />
        <Text style={styles.streakNumber}>{streak}</Text>
        <Text style={styles.streakLabel}>
          {streak === 1 ? 'day streak' : 'day streak'}
        </Text>
      </View>

      <View style={styles.statRow}>
        <Text style={styles.statLabel}>Studied today</Text>
        <Text style={styles.statValue}>{formatHours(todaySeconds)}</Text>
      </View>

      <View style={styles.statRow}>
        <Text style={styles.statLabel}>Rest days used this week</Text>
        <Text style={styles.statValue}>{restDaysUsed} / 1</Text>
      </View>

      <Pressable
        style={[styles.restButton, restDaysUsed >= 1 && styles.restButtonDisabled]}
        onPress={handleRestDay}
        disabled={restDaysUsed >= 1}
      >
        <Ionicons name="moon-outline" size={18} color={restDaysUsed >= 1 ? COLORS.textHint : '#FFFFFF'} />
        <Text style={[styles.restButtonText, restDaysUsed >= 1 && { color: COLORS.textHint }]}>
          {restDaysUsed >= 1 ? 'Rest day used this week' : 'Take a Rest Day'}
        </Text>
      </Pressable>

      <Text style={styles.hint}>
        One Rest Day per week keeps your streak alive without studying. Streaks rebuild easily —
        missing a day without a Rest Day resets to 0, never punishes you for life happening.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
  },
  streakCard: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  streakNumber: {
    fontSize: 48,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  streakLabel: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  statLabel: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
  },
  statValue: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  restButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
    marginTop: SPACING.lg,
  },
  restButtonDisabled: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  restButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
  },
  hint: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    lineHeight: 20,
  },
});
