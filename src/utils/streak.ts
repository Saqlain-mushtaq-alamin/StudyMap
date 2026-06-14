// utils/streak.ts
import { getStreak, updateStreak, hasMilestoneBeenShown, markMilestoneShown } from '../db/queries';
import { STREAK_MILESTONES } from '../constants/streakMilestones';
import type { StreakRecord, StreakMilestone } from '../types';

/**
 * Called after every successful study session (from session-end screen).
 * Updates streak based on whether this is the first session of the day.
 */
export function updateStreakAfterSession(): void {
  const streak = getStreak();
  const today = getTodayDateString();

  // Already counted today — no change needed
  if (streak.last_study_date === today) return;

  const yesterday = getYesterdayDateString();
  const wasYesterday = streak.last_study_date === yesterday;

  updateStreak({
    current_streak: wasYesterday ? streak.current_streak + 1 : 1,
    // If last study was not yesterday, streak resets to 1 (today counts)
    last_study_date: today,
  });
}

/**
 * Called when user taps "Rest Day" button on Home screen.
 * Returns a result object describing what happened.
 */
export function useRestDay(): { success: boolean; message: string } {
  const streak = getStreak();
  const today  = getTodayDateString();
  const monday = getMondayOfCurrentWeek();

  // Reset rest day counter if we're in a new week
  if (streak.week_start_date !== monday) {
    updateStreak({ rest_days_used_this_week: 0, week_start_date: monday });
    const refreshed = getStreak();
    return applyRestDay(refreshed, today);
  }

  return applyRestDay(streak, today);
}

function applyRestDay(
  streak: StreakRecord,
  today: string
): { success: boolean; message: string } {
  if (streak.last_study_date === today) {
    return { success: false, message: "You already studied today — no rest day needed!" };
  }
  if (streak.rest_days_used_this_week >= 1) {
    return { success: false, message: "You've already used your rest day this week." };
  }

  const yesterday = getYesterdayDateString();
  const streakWasAlive = streak.last_study_date === yesterday;

  updateStreak({
    last_study_date: today,
    rest_days_used_this_week: streak.rest_days_used_this_week + 1,
    // Streak continues if it was alive, resets to 1 if it had already broken
    current_streak: streakWasAlive ? streak.current_streak : Math.max(streak.current_streak, 1),
  });

  return { success: true, message: "Rest day taken. See you tomorrow. 🌙" };
}

/**
 * Called on app launch each day.
 * If last_study_date is not yesterday and not today, and no rest day was used,
 * the streak should be reset.
 * Call this once from _layout.tsx on app start.
 */
export function checkAndDecayStreak(): void {
  const streak = getStreak();
  if (!streak.last_study_date) return; // never studied

  const today     = getTodayDateString();
  const yesterday = getYesterdayDateString();

  if (streak.last_study_date === today || streak.last_study_date === yesterday) return;
  // Streak is alive or was maintained by a rest day yesterday — no action needed

  // More than 1 day gap — streak is broken
  updateStreak({ current_streak: 0 });
}

// ─── DATE HELPERS ─────────────────────────────────────────────────────────────

function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0]; // "YYYY-MM-DD"
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

function getMondayOfCurrentWeek(): string {
  const d = new Date();
  const day = d.getDay(); // 0 = Sunday, 1 = Monday...
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}

// ─── MILESTONES (Phase 2) ───────────────────────────────────────────────────────

/**
 * Call this immediately after updateStreakAfterSession().
 * Returns the milestone object if the current streak hits a milestone
 * that hasn't been shown yet. Returns null otherwise.
 *
 * The caller (session-end screen) is responsible for showing the celebration.
 */
export function checkForMilestone(currentStreak: number): StreakMilestone | null {
  const milestone = STREAK_MILESTONES.find(m => m.day === currentStreak);
  if (!milestone) return null;
  if (hasMilestoneBeenShown(milestone.day)) return null;

  markMilestoneShown(milestone.day);
  return milestone;
}
