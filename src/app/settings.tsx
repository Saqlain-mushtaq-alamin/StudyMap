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
  getFocusGuardEnabled,
  getActiveDistractionApps,
  getFocusGuardThresholdSeconds,
  getQuietHours,
  setAppState,
  getAppState,
} from '../db/queries';
import {
  scheduleDailyReminder,
  cancelReminder,
  requestNotificationPermission,
} from '../utils/notifications';
import { adjustReminderForQuietHours } from '../utils/quietHours';
import { restorePurchases } from '../utils/premium';
import { usePremium } from '../hooks/usePremium';
import { formatMinutes } from '../utils/weeklyStats';
import { Linking } from 'react-native';

const GOAL_OPTIONS = [60, 90, 120, 150, 180];
const SENSITIVITY_OPTIONS = [5, 10, 20, 30];

function formatHour(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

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
  const [confirmationText, setConfirmationText] = useState<string | null>(null);

  const [quietHoursEnabled, setQuietHoursEnabled] = useState(false);
  const [quietStart, setQuietStart] = useState(22);
  const [quietEnd, setQuietEnd] = useState(7);
  const [showQuietStartPicker, setShowQuietStartPicker] = useState(false);
  const [showQuietEndPicker, setShowQuietEndPicker] = useState(false);

  const [focusGuardEnabled, setFocusGuardEnabled] = useState(false);
  const [distractionAppCount, setDistractionAppCount] = useState(0);
  const [sensitivity, setSensitivity] = useState(10);
  const [showSensitivityPicker, setShowSensitivityPicker] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const reminder = getReminderSettings();
      setReminderEnabled(reminder.enabled);
      setReminderHour(reminder.hour);
      setReminderMinute(reminder.minute);
      setPomodoroEnabled(getPomodoroEnabled());
      setDailyGoal(getDailyStudyGoalMinutes());

      const qh = getQuietHours();
      setQuietHoursEnabled(qh.enabled);
      setQuietStart(qh.start);
      setQuietEnd(qh.end);

      setFocusGuardEnabled(getFocusGuardEnabled());
      setDistractionAppCount(getActiveDistractionApps().length);
      setSensitivity(getFocusGuardThresholdSeconds());
    }, [])
  );

  function showConfirmation(message: string) {
    setConfirmationText(message);
    setTimeout(() => setConfirmationText(null), 1500);
  }

  async function handleReminderToggle(enabled: boolean) {
    if (enabled) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Notifications are off in phone settings',
          'To get study reminders, enable notifications for StudyMap in your phone settings.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open settings', onPress: () => Linking.openSettings() },
          ]
        );
        return;
      }
      setReminderEnabled(true);
      setPref('reminder_enabled', 'true');
      const adjusted = adjustReminderForQuietHours(reminderHour, reminderMinute);
      await scheduleDailyReminder(adjusted.hour, adjusted.minute);
      showConfirmation('Daily reminder on');
    } else {
      setReminderEnabled(false);
      setPref('reminder_enabled', 'false');
      await cancelReminder();
      showConfirmation('Daily reminder off');
    }
  }

  async function handleReminderTimeChange(hour: number, minute: number) {
    setReminderHour(hour);
    setReminderMinute(minute);
    setPref('reminder_hour', String(hour));
    setPref('reminder_minute', String(minute));

    if (reminderEnabled) {
      const adjusted = adjustReminderForQuietHours(hour, minute);
      await scheduleDailyReminder(adjusted.hour, adjusted.minute);
    }

    if (hour >= 22) {
      setWarning('Late-night studying reduces memory consolidation. Consider an earlier time.');
    } else {
      setWarning(null);
    }
  }

  async function handleQuietHoursToggle(enabled: boolean) {
    setQuietHoursEnabled(enabled);
    setPref('quiet_hours_enabled', String(enabled));
    if (enabled && reminderEnabled) {
      const adjusted = adjustReminderForQuietHours(reminderHour, reminderMinute);
      await scheduleDailyReminder(adjusted.hour, adjusted.minute);
    }
  }

  async function handleQuietHoursChange(type: 'start' | 'end', hour: number) {
    if (type === 'start') {
      setQuietStart(hour);
      setPref('quiet_hours_start', String(hour));
    } else {
      setQuietEnd(hour);
      setPref('quiet_hours_end', String(hour));
    }
    if (reminderEnabled) {
      const adjusted = adjustReminderForQuietHours(reminderHour, reminderMinute);
      await scheduleDailyReminder(adjusted.hour, adjusted.minute);
    }
  }

  async function handleMuteToday() {
    const todaysDate = new Date().toISOString().split('T')[0];
    setAppState('reminder_muted_until', todaysDate);
    await cancelReminder();
    showConfirmation('Muted for today — resumes tomorrow');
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

  function handleFocusGuardToggle(enabled: boolean) {
    setFocusGuardEnabled(enabled);
    setPref('focus_guard_enabled', String(enabled));
    if (enabled && distractionAppCount === 0) {
      router.push('/focus-guard-setup');
    }
  }

  function handleSensitivityChange(seconds: number) {
    setSensitivity(seconds);
    setPref('focus_guard_threshold_seconds', String(seconds));
    setShowSensitivityPicker(false);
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
      {confirmationText && (
        <View style={styles.confirmationBanner}>
          <Text style={styles.confirmationText}>{confirmationText}</Text>
        </View>
      )}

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

      <View style={styles.row}>
        <Text style={styles.rowLabel}>Quiet hours</Text>
        <Switch value={quietHoursEnabled} onValueChange={handleQuietHoursToggle} />
      </View>
      {quietHoursEnabled && (
        <>
          <Pressable style={styles.row} onPress={() => setShowQuietStartPicker(true)}>
            <Text style={styles.rowLabel}>Start</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowValue}>{formatHour(quietStart)}</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
            </View>
          </Pressable>
          <Pressable style={styles.row} onPress={() => setShowQuietEndPicker(true)}>
            <Text style={styles.rowLabel}>End</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowValue}>{formatHour(quietEnd)}</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
            </View>
          </Pressable>
          <Text style={styles.subtext}>
            No reminders between {formatHour(quietStart)} and {formatHour(quietEnd)}
          </Text>
        </>
      )}

      {showQuietStartPicker && (
        <DateTimePicker
          value={(() => { const d = new Date(); d.setHours(quietStart, 0, 0, 0); return d; })()}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, selectedDate) => {
            if (Platform.OS !== 'ios') setShowQuietStartPicker(false);
            if (selectedDate) handleQuietHoursChange('start', selectedDate.getHours());
          }}
        />
      )}
      {showQuietStartPicker && Platform.OS === 'ios' && (
        <Pressable style={styles.doneLink} onPress={() => setShowQuietStartPicker(false)}>
          <Text style={styles.doneLinkText}>Done</Text>
        </Pressable>
      )}

      {showQuietEndPicker && (
        <DateTimePicker
          value={(() => { const d = new Date(); d.setHours(quietEnd, 0, 0, 0); return d; })()}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, selectedDate) => {
            if (Platform.OS !== 'ios') setShowQuietEndPicker(false);
            if (selectedDate) handleQuietHoursChange('end', selectedDate.getHours());
          }}
        />
      )}
      {showQuietEndPicker && Platform.OS === 'ios' && (
        <Pressable style={styles.doneLink} onPress={() => setShowQuietEndPicker(false)}>
          <Text style={styles.doneLinkText}>Done</Text>
        </Pressable>
      )}

      <Pressable style={styles.row} onPress={handleMuteToday} disabled={!reminderEnabled}>
        <Text style={[styles.rowLabel, !reminderEnabled && { opacity: 0.5 }]}>Mute today</Text>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
      </Pressable>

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

      <Text style={styles.sectionHeader}>FOCUS GUARD</Text>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowLabel}>Focus Guard</Text>
          <Text style={styles.rowSubtext}>Get a gentle check-in if you leave the app during a study session.</Text>
        </View>
        <Switch value={focusGuardEnabled} onValueChange={handleFocusGuardToggle} />
      </View>

      <Pressable
        style={styles.row}
        onPress={() => router.push('/focus-guard-setup')}
      >
        <Text style={styles.rowLabel}>My distraction list</Text>
        <View style={styles.rowRight}>
          <Text style={styles.rowValue}>{distractionAppCount} apps</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
        </View>
      </Pressable>

      <Pressable style={styles.row} onPress={() => setShowSensitivityPicker(!showSensitivityPicker)}>
        <Text style={styles.rowLabel}>Sensitivity</Text>
        <View style={styles.rowRight}>
          <Text style={styles.rowValue}>{sensitivity} sec</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textHint} />
        </View>
      </Pressable>
      {showSensitivityPicker && (
        <View style={styles.goalOptions}>
          {SENSITIVITY_OPTIONS.map((secs) => (
            <Pressable
              key={secs}
              style={[styles.goalOption, sensitivity === secs && styles.goalOptionSelected]}
              onPress={() => handleSensitivityChange(secs)}
            >
              <Text style={[styles.goalOptionText, sensitivity === secs && styles.goalOptionTextSelected]}>
                {secs}s
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <Text style={styles.sectionHeader}>ACCOUNT</Text>
      {isPremium ? (
        <View style={styles.row}>
          <Text style={styles.rowLabel}>StudyMap Premium</Text>
          <Text style={[styles.rowValue, { color: COLORS.primary, fontWeight: '700' }]}>Active {'\u2713'}</Text>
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
  subtext: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.xs,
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
  confirmationBanner: {
    backgroundColor: COLORS.primary + '15',
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
    alignItems: 'center',
  },
  confirmationText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
});
