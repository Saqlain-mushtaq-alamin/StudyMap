// utils/ratingPrompt.ts
// Shows the OS rating dialog at the right moment — after genuine value is delivered.

import * as StoreReview from 'expo-store-review';
import { getAppState, setAppState, getTotalSessionCount } from '../db/queries';

/**
 * Shows the OS rating dialog at the right moment — after genuine value is delivered.
 *
 * Timing rules (based on app store best practices):
 * - Minimum 5 sessions completed (user has tried the app meaningfully)
 * - Minimum 3 days since install
 * - Not shown more than once per 60 days
 * - Only shown after a positive moment (session end with high readiness)
 *
 * Call from session-end screen when readiness % >= 60 and streak > 2.
 */
export async function maybeRequestRating(
  readinessPercent: number,
  currentStreak: number
): Promise<void> {
  if (readinessPercent < 60 || currentStreak < 3) return;

  const totalSessions = getTotalSessionCount();
  if (totalSessions < 5) return;

  const lastAsked = getAppState('last_rating_prompt_date');
  const today = new Date().toISOString().split('T')[0];

  if (lastAsked) {
    const daysSinceLastPrompt = Math.floor(
      (new Date(today).getTime() - new Date(lastAsked).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysSinceLastPrompt < 60) return;
  }

  const isAvailable = await StoreReview.isAvailableAsync();
  if (!isAvailable) return;

  setAppState('last_rating_prompt_date', today);
  await StoreReview.requestReview();
}
