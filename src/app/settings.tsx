import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Switch, Pressable, Alert, ScrollView, Platform } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import { db } from '../db/schema';
import {
  getPref,
  setPref,
  getReminderSettings,
  getPomodoroEnabled,
  getDailyStudyGoalMinutes,
} from '../db/queries';
import { scheduleDailyReminder, cancelReminder } from '../utils/notifications';
import { restorePurchases } from '../utils/premium';
import { usePremium } from '../hooks/usePremium';
import { formatMinutes } from '../utils/weeklyStats';

const GOAL_OPTIONS = [60, 90, 120, 150, 180];

export default function SettingsScreen() {
  const router = useRouter();
  const { isPremium } = usePremium();

  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderHour, setReminderHour] = useState(19);
  const [reminderMinute, setReminderMinute] = useState(0);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [pomodoroEnabled, setPomodoroEnabled] = useState(false);
  const [dailyGoal, setDailyGoal] = useState(180);
  const [showGoalPicker, setShowGoalPicker] = useState(false);

  const [warning, setWarning] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const reminder = getReminderSettings();
      setReminderEnabled(reminder.enabled);
      setReminderHour(reminder.hour);
      setReminderMinute(reminder.minute);
      setPomodoroEnabled(getPomodoroEnabled());
      setDailyGoal(getDailyStudyGoalMinutes());
    }, [])
  );

  async function handleReminderToggle(enabled: boolean) {
    setReminderEnabled(enabled);
    setPref('reminder_enabled', String(enabled));
    if (enabled) {
      await scheduleDailyReminder(reminderHour, reminderMinute);
    } else {
      await cancelReminder();
    }
  }

  async function handleReminderTimeChange(hour: number, minute: number) {
    setReminderHour(hour);
    setReminderMinute(minute);
    setPref('reminder_hour', String(hour));
    setPref('reminder_minute', String(minute));

    if (reminderEnabled) {
      await scheduleDailyReminder(hour, minute);
    }

    if (hour >= 22) {
      setWarning('Late-night studying reduces memory consolidation. Consider an earlier time.');
    } else {
      setWarning(null);
    }
  }

  function handlePomodoroToggle(enabled: boolean) {
    setPomodoroEnabled(enabled);
    setPref('pomodoro_mode_enabled', String(enabled));
  }

  function handleGoalChange(minutes: number) {
    setDailyGoal(minutes);
    setPref('daily_study_goal_minutes', String(minutes));
    setShowGoalPicker(false);
  }

  async function handleRestore() {
    const result = await restorePurchases();
    if (!result.success) {
      Alert.alert('Restore failed', result.error);
      return;
    }
    if (result.isPremium) {
      Alert.alert('Purchases restored', 'Your premium access has been restored.');
    } else {
      Alert.alert('Nothing to restore', 'No previous purchase found on this account.');
    }
  }

  function handleClearData() {
    Alert.alert(
      'Clear all data?',
      'This will permanently delete all subjects, sessions, and your streak. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: async () => {
            try {
              db.execSync(`
                DELETE FROM sessions;
                DELETE FROM subjects;
                UPDATE streak SET current_streak = 0, last_study_date = NULL,
                  rest_days_used_this_week = 0, week_start_date = NULL;
                DELETE FROM streak_milestones_shown;
                UPDATE preferences SET value = '180' WHERE key = 'daily_study_goal_minutes';
                UPDATE app_state SET value = '0' WHERE key = 'has_completed_onboarding';
              `);
              await cancelReminder();
              router.replace('/onboarding');
            } catch (error) {
              console.error('[StudyMap] Failed to clear data:', error);
              Alert.alert('Error', 'Something went wrong while clearing data. Please try again.');
            }
          },
        },
      ]
    );
  }

  const reminderTimeLabel = formatTime(reminderHour, reminderMinute);
  const reminderDate = new Date();
  reminderDate.setHours(reminderHour, reminderMinute, 0, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: SPACING.md }}>
      <Text style={styles.sectionHeader}>STUDY REMINDERS</Text>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Daily reminder</Text>
        <Switch value={reminderEnabled} onValueChange={handleReminderToggle} />
      </View>
      <Pressable
        style={[styles.row, !reminderEnabled && styles.rowDisabled]}
        onPress={() => reminderEnabled && setShowTimePicker(true)}
        disabled={!reminderEnabled}
      >
        <Text style={styles.rowLabel}>Reminder time</Text>
        <View style={styles.rowRight}>
          <Text style={styles.rowValue}>{reminderTimeLabel}</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
        </View>
      </Pressable>
      {warning && <Text style={styles.warning}>{warning}</Text>}

      {showTimePicker && (
        <DateTimePicker
          value={reminderDate}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, selectedDate) => {
            if (Platform.OS !== 'ios') setShowTimePicker(false);
            if (selectedDate) {
              handleReminderTimeChange(selectedDate.getHours(), selectedDate.getMinutes());
            }
          }}
        />
      )}
      {showTimePicker && Platform.OS === 'ios' && (
        <Pressable style={styles.doneLink} onPress={() => setShowTimePicker(false)}>
          <Text style={styles.doneLinkText}>Done</Text>
        </Pressable>
      )}

      <Text style={styles.sectionHeader}>STUDY PREFERENCES</Text>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowLabel}>Pomodoro mode</Text>
          <Text style={styles.rowSubtext}>25 min focus · 5 min break</Text>
        </View>
        <Switch value={pomodoroEnabled} onValueChange={handlePomodoroToggle} />
      </View>

      <Pressable style={styles.row} onPress={() => setShowGoalPicker(!showGoalPicker)}>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowLabel}>Daily study goal</Text>
          <Text style={styles.rowSubtext}>Recommended: 3 hours max</Text>
        </View>
        <View style={styles.rowRight}>
          <Text style={styles.rowValue}>{formatMinutes(dailyGoal)}</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
        </View>
      </Pressable>
      {showGoalPicker && (
        <View style={styles.goalOptions}>
          {GOAL_OPTIONS.map((minutes) => (
            <Pressable
              key={minutes}
              style={[styles.goalOption, dailyGoal === minutes && styles.goalOptionSelected]}
              onPress={() => handleGoalChange(minutes)}
            >
              <Text style={[styles.goalOptionText, dailyGoal === minutes && styles.goalOptionTextSelected]}>
                {formatMinutes(minutes)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <Text style={styles.sectionHeader}>ACCOUNT</Text>
      {isPremium ? (
        <View style={styles.row}>
          <Text style={styles.rowLabel}>StudyMap Premium</Text>
          <Text style={[styles.rowValue, { color: COLORS.primary, fontWeight: '700' }]}>Active ✓</Text>
        </View>
      ) : (
        <Pressable
          style={styles.row}
          onPress={() => router.push({ pathname: '/paywall', params: { trigger: 'settings' } })}
        >
          <Text style={[styles.rowLabel, { color: COLORS.primary }]}>Upgrade to Premium</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
        </Pressable>
      )}
      <Pressable style={styles.row} onPress={() => router.push('/archive')}>
        <Text style={styles.rowLabel}>Exam Archive</Text>
        <View style={styles.rowRight}>
          {!isPremium && <Text style={styles.rowValue}>Premium</Text>}
          <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
        </View>
      </Pressable>
      <Pressable style={styles.row} onPress={handleRestore}>
        <Text style={styles.rowLabel}>Restore previous purchase</Text>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
      </Pressable>

      <Text style={styles.sectionHeader}>DATA</Text>
      <Pressable style={styles.row} onPress={handleClearData}>
        <Text style={[styles.rowLabel, { color: COLORS.danger }]}>Clear all data</Text>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
      </Pressable>

      <Text style={styles.sectionHeader}>ABOUT</Text>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Version</Text>
        <Text style={styles.rowValue}>1.0.0</Text>
      </View>
    </ScrollView>
  );
}

function formatTime(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  sectionHeader: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 1,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.xs,
  },
  rowDisabled: {
    opacity: 0.5,
  },
  rowLabel: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  rowSubtext: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  rowValue: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
  },
  warning: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.warning,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  doneLink: {
    alignItems: 'flex-end',
    marginBottom: SPACING.sm,
  },
  doneLinkText: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.primary,
  },
  goalOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  goalOption: {
    minHeight: 40,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalOptionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  goalOptionText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  goalOptionTextSelected: {
    color: '#FFFFFF',
  },
});
