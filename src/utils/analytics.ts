// utils/analytics.ts — 🆕 New file
// Thin, typed event logging layer.
//
// Designed to be instrumenting-library-agnostic:
// Swap the underlying implementation (PostHog, Mixpanel, Firebase, Amplitude)
// by changing only the `send()` function below.
// All call sites use the typed event wrappers — zero import changes needed.
//
// Privacy:
//   - No PII ever logged (no names, emails, notes content).
//   - Subject names are NOT logged — only counts and identifiers.
//   - Events are fire-and-forget; failures are silently swallowed.

// ─── TYPES ────────────────────────────────────────────────────────────────────

type EventName =
  // Paywall
  | 'paywall_viewed'
  | 'paywall_purchase_tapped'
  | 'paywall_purchase_success'
  | 'paywall_purchase_cancelled'
  | 'paywall_purchase_failed'
  | 'paywall_restore_tapped'
  | 'paywall_restore_success'
  | 'paywall_restore_not_found'
  | 'paywall_dismissed'
  // Session
  | 'session_started'
  | 'session_completed'
  | 'session_cancelled'
  | 'session_too_short'
  // Onboarding
  | 'onboarding_screen_viewed'
  | 'onboarding_completed'
  // Subjects
  | 'subject_added'
  | 'subject_deleted'
  // Streak
  | 'streak_milestone_reached'
  | 'rest_day_taken'
  // Premium
  | 'premium_feature_attempted'
  | 'archive_cycle_created'
  | 'plan_override_saved';

type EventProperties = Record<string, string | number | boolean>;

// ─── SEND ─────────────────────────────────────────────────────────────────────

/**
 * Replace this function's body with your chosen analytics SDK.
 *
 * PostHog example:
 *   import PostHog from 'posthog-react-native';
 *   PostHog.capture(name, properties);
 *
 * Firebase example:
 *   import analytics from '@react-native-firebase/analytics';
 *   analytics().logEvent(name, properties);
 */
function send(name: EventName, properties?: EventProperties): void {
  try {
    if (__DEV__) {
      // Log to console in development — easy to verify events are firing correctly
      console.log(`[Analytics] ${name}`, properties ?? {});
    }
    // TODO: replace with your analytics SDK call
    // Example: analytics().logEvent(name, properties);
  } catch (error) {
    // Never let analytics failures affect the user
  }
}

// ─── TYPED EVENT HELPERS ──────────────────────────────────────────────────────

export const Analytics = {
  // Paywall events
  paywallViewed(trigger: string) {
    send('paywall_viewed', { trigger });
  },
  paywallPurchaseTapped(productId: string, priceUsd: number) {
    send('paywall_purchase_tapped', { product_id: productId, price_usd: priceUsd });
  },
  paywallPurchaseSuccess(productId: string) {
    send('paywall_purchase_success', { product_id: productId });
  },
  paywallPurchaseCancelled() {
    send('paywall_purchase_cancelled');
  },
  paywallPurchaseFailed(errorMessage: string) {
    send('paywall_purchase_failed', { error: errorMessage.substring(0, 100) });
  },
  paywallRestoreTapped() {
    send('paywall_restore_tapped');
  },
  paywallRestoreSuccess() {
    send('paywall_restore_success');
  },
  paywallRestoreNotFound() {
    send('paywall_restore_not_found');
  },
  paywallDismissed(trigger: string, secondsOpen: number) {
    send('paywall_dismissed', { trigger, seconds_open: Math.round(secondsOpen) });
  },

  // Session events
  sessionStarted(subjectId: number, recommendedMinutes: number, pomodoroEnabled: boolean) {
    send('session_started', {
      subject_id:           subjectId,
      recommended_minutes:  recommendedMinutes,
      pomodoro_enabled:     pomodoroEnabled,
    });
  },
  sessionCompleted(subjectId: number, durationSeconds: number, hasNote: boolean) {
    send('session_completed', {
      subject_id:       subjectId,
      duration_seconds: durationSeconds,
      has_note:         hasNote,
    });
  },
  sessionCancelled(subjectId: number, elapsedSeconds: number) {
    send('session_cancelled', { subject_id: subjectId, elapsed_seconds: elapsedSeconds });
  },
  sessionTooShort(subjectId: number, durationSeconds: number) {
    send('session_too_short', { subject_id: subjectId, duration_seconds: durationSeconds });
  },

  // Onboarding
  onboardingScreenViewed(screenNumber: number) {
    send('onboarding_screen_viewed', { screen: screenNumber });
  },
  onboardingCompleted(reminderHour: number) {
    send('onboarding_completed', { reminder_hour: reminderHour });
  },

  // Subjects
  subjectAdded(difficulty: string, daysUntilExam: number) {
    send('subject_added', { difficulty, days_until_exam: daysUntilExam });
  },
  subjectDeleted() {
    send('subject_deleted');
  },

  // Streak
  streakMilestoneReached(days: number) {
    send('streak_milestone_reached', { days });
  },
  restDayTaken(currentStreak: number) {
    send('rest_day_taken', { current_streak: currentStreak });
  },

  // Premium features
  premiumFeatureAttempted(featureName: string) {
    send('premium_feature_attempted', { feature: featureName });
  },
  archiveCycleCreated(subjectCount: number) {
    send('archive_cycle_created', { subject_count: subjectCount });
  },
  planOverrideSaved(skippedCount: number, adjustedCount: number) {
    send('plan_override_saved', { skipped: skippedCount, adjusted: adjustedCount });
  },
};
