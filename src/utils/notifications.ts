// utils/notifications.ts
import * as Notifications from 'expo-notifications';
import { getActiveSubjects, getReminderSettings, getAppState } from '../db/queries';
import { buildDailyPlan } from './planner';
import type { PlannedSubject } from '../types';

// ─── PERMISSION ───────────────────────────────────────────────────────────────

/**
 * Requests notification permission from the OS.
 * Returns true if granted, false if denied.
 * Safe to call multiple times — will not re-prompt if already decided.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('[StudyMap] Failed to request notification permission:', error);
    return false;
  }
}

// ─── SCHEDULE ─────────────────────────────────────────────────────────────────

/**
 * Schedules (or reschedules) the daily study reminder.
 * Call on:
 *   1. Onboarding Screen 3 completion
 *   2. Settings screen when user changes reminder time
 *   3. Every app launch (to refresh notification content)
 *
 * Why call on every launch?
 * The notification content references the most urgent subject and its readiness %.
 * These change over time. Re-scheduling on each launch keeps the content current.
 */
export async function scheduleDailyReminder(hour: number, minute: number): Promise<void> {
  try {
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) return;

    // Cancel any previously scheduled reminder before creating a new one
    await Notifications.cancelAllScheduledNotificationsAsync();

    const content = buildNotificationContent();

    await Notifications.scheduleNotificationAsync({
      content: {
        title: content.title,
        body: content.body,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
  } catch (error) {
    console.error('[StudyMap] Failed to schedule notification:', error);
    // Do NOT show an error to the user — notification failure is non-critical.
  }
}

/**
 * Re-schedules the reminder using the currently saved settings.
 * Call on every app launch to refresh the notification content.
 */
export async function refreshNotificationContent(): Promise<void> {
  try {
    const mutedUntil = getAppState('reminder_muted_until');
    const today = new Date().toISOString().split('T')[0];
    if (mutedUntil === today) return;

    const settings = getReminderSettings();
    if (!settings.enabled) return;
    await scheduleDailyReminder(settings.hour, settings.minute);
  } catch (error) {
    console.error('[StudyMap] Failed to refresh notification content:', error);
  }
}

/**
 * Cancels all scheduled notifications.
 * Call when user disables reminders in Settings.
 */
export async function cancelReminder(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('[StudyMap] Failed to cancel notifications:', error);
  }
}

// ─── CONTENT GENERATION ───────────────────────────────────────────────────────

interface NotificationContent {
  title: string;
  body: string;
}

function buildNotificationContent(): NotificationContent {
  const subjects = getActiveSubjects();

  if (subjects.length === 0) {
    return {
      title: 'Time to study',
      body: 'Open StudyMap to add your subjects and get your plan.',
    };
  }

  // Use the daily plan to find the most urgent subject with its readiness %
  const plan = buildDailyPlan(subjects);

  if (plan.length === 0) {
    return {
      title: 'All exams are done!',
      body: 'Add new subjects to keep your study plan going.',
    };
  }

  const mostUrgent = plan[0]; // already sorted by urgency in buildDailyPlan()

  return {
    title: `Study time — ${mostUrgent.name}`,
    body: buildBody(mostUrgent),
  };
}

function buildBody(subject: PlannedSubject): string {
  const readiness = subject.readiness_percent;
  const days = subject.days_until_exam;

  if (days === 0) {
    return `${subject.name} exam is TODAY. You've got this.`;
  }
  if (days === 1) {
    return `${subject.name} exam is TOMORROW. Final prep — ${subject.recommended_minutes} min today.`;
  }
  if (readiness === 0) {
    return `${subject.name} — not started yet. ${days} days left. Start today.`;
  }
  if (readiness >= 80) {
    return `${subject.name} is ${readiness}% ready. ${days} days left. Stay sharp.`;
  }

  // Standard case — the Zeigarnik open loop
  return `${subject.name} is ${readiness}% ready. ${days} days until your exam.`;
}

// ─── NOTIFICATION HANDLER ─────────────────────────────────────────────────────

/**
 * Configures how notifications appear when the app is foregrounded.
 * Call once at app startup (in app/_layout.tsx).
 */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false, // silent when app is open
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}
