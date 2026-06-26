// utils/insights.ts — 🆕 New file

import {
  getHourlyStudyTotals,
  getDayOfWeekTotals,
  getLongestStreak,
  getStreak,
} from '../db/queries';
import type { InsightData } from '../types';

const HOUR_LABELS: Record<number, string> = {
  0:  '12 AM – 1 AM',  1:  '1 AM – 2 AM',   2:  '2 AM – 3 AM',
  3:  '3 AM – 4 AM',   4:  '4 AM – 5 AM',   5:  '5 AM – 6 AM',
  6:  '6 AM – 7 AM',   7:  '7 AM – 8 AM',   8:  '8 AM – 9 AM',
  9:  '9 AM – 10 AM', 10: '10 AM – 11 AM', 11: '11 AM – 12 PM',
  12: '12 PM – 1 PM', 13:  '1 PM – 2 PM',  14:  '2 PM – 3 PM',
  15:  '3 PM – 4 PM', 16:  '4 PM – 5 PM',  17:  '5 PM – 6 PM',
  18:  '6 PM – 7 PM', 19:  '7 PM – 8 PM',  20:  '8 PM – 9 PM',
  21:  '9 PM – 10 PM',22: '10 PM – 11 PM', 23: '11 PM – 12 AM',
};

const DAY_FULL_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function buildInsightData(): InsightData {
  const hourlyData    = getHourlyStudyTotals();
  const dayOfWeekData = getDayOfWeekTotals();
  const longestStreak = getLongestStreak();
  const currentStreak = getStreak().current_streak;

  const bestHourEntry = hourlyData.length > 0
    ? hourlyData.reduce((best, h) => h.total_minutes > best.total_minutes ? h : best)
    : null;

  const bestDayEntry = dayOfWeekData.length > 0
    ? dayOfWeekData.reduce((best, d) => d.total_minutes > best.total_minutes ? d : best)
    : null;

  return {
    bestHour:      bestHourEntry?.hour ?? null,
    bestDayOfWeek: bestDayEntry?.day_of_week ?? null,
    bestHourLabel: bestHourEntry ? (HOUR_LABELS[bestHourEntry.hour] ?? 'Unknown') : 'No data yet',
    bestDayLabel:  bestDayEntry  ? (DAY_FULL_LABELS[bestDayEntry.day_of_week] ?? 'Unknown') : 'No data yet',
    longestStreak,
    currentStreakVsBest:
      currentStreak === longestStreak ? 'equal'  :
      currentStreak >  longestStreak  ? 'above'  : 'below',
    hourlyData,
    dayOfWeekData,
  };
}

/**
 * Returns a human-readable insight sentence for the "best hour" card.
 * Requires at least 5 sessions to make a meaningful claim.
 */
export function getBestHourInsight(data: InsightData, totalSessions: number): string {
  if (totalSessions < 5) {
    return 'Study for 5 more sessions to discover your best time of day.';
  }
  if (data.bestHour === null) return 'Not enough data yet.';

  const isLateNight = data.bestHour >= 22 || data.bestHour < 5;
  const suffix = isLateNight
    ? ' (though earlier is better for memory consolidation)'
    : '';

  return `You study most productively around ${data.bestHourLabel}${suffix}.`;
}

export function getBestDayInsight(data: InsightData, totalSessions: number): string {
  if (totalSessions < 7) {
    return 'Study for 7 more sessions to discover your best study day.';
  }
  if (data.bestDayOfWeek === null) return 'Not enough data yet.';
  return `${data.bestDayLabel} is your strongest study day.`;
}

export function getStreakInsight(data: InsightData): string {
  if (data.longestStreak === 0) return 'Start your first streak today.';
  if (data.currentStreakVsBest === 'equal' && data.longestStreak > 1) {
    return `You are matching your personal best streak of ${data.longestStreak} days. Keep going!`;
  }
  if (data.currentStreakVsBest === 'above') {
    return `New personal best — ${data.longestStreak} days. This is your longest streak ever.`;
  }
  return `Your longest streak is ${data.longestStreak} days. You can beat it.`;
}
