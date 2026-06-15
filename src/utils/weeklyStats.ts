// utils/weeklyStats.ts
import type { DailyBar, WeeklyStatsData } from '../types';
import {
  getWeeklyTotals,
  getAllTimeStudySeconds,
  getTotalSessionCount,
  getBestWeekSeconds,
  getPerSubjectWeeklySeconds,
  getActiveSubjects,
} from '../db/queries';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Builds the full weekly stats data object for the stats screen.
 * weeksBack=0 = current week, weeksBack=1 = last week, etc.
 */
export function buildWeeklyStats(weeksBack: number = 0): WeeklyStatsData {
  const rawTotals = getWeeklyTotals(weeksBack);
  const todayStr = new Date().toISOString().split('T')[0];

  const totalsMap = new Map(rawTotals.map(r => [r.date, r.total_seconds]));

  const monday = getMondayDate(weeksBack);
  const bars: DailyBar[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    return {
      date: dateStr,
      label: DAY_LABELS[i],
      totalMinutes: Math.round((totalsMap.get(dateStr) ?? 0) / 60),
      isToday: dateStr === todayStr,
    };
  });

  const perSubjectRaw = getPerSubjectWeeklySeconds();
  const subjects = getActiveSubjects();
  const subjectColors = new Map(subjects.map(s => [s.id, s.color]));

  return {
    bars,
    totalMinutesThisWeek: bars.reduce((sum, b) => sum + b.totalMinutes, 0),
    totalMinutesAllTime: Math.round(getAllTimeStudySeconds() / 60),
    totalSessionsAllTime: getTotalSessionCount(),
    bestWeekMinutes: Math.round(getBestWeekSeconds() / 60),
    perSubject: perSubjectRaw.map(ps => ({
      subject_id: ps.subject_id,
      subject_name: ps.subject_name,
      totalMinutesThisWeek: Math.round(ps.total_seconds / 60),
      color: subjectColors.get(ps.subject_id) ?? '#5DCAA5',
    })),
  };
}

function getMondayDate(weeksBack: number): Date {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) - weeksBack * 7;
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Formats minutes into a human-readable string.
 * 65 → "1h 5m"
 * 30 → "30m"
 * 0  → "0m"
 */
export function formatMinutes(minutes: number): string {
  if (minutes === 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Returns a human label for how far back the displayed week is.
 */
export function weekLabel(weeksBack: number): string {
  if (weeksBack === 0) return 'This week';
  if (weeksBack === 1) return 'Last week';
  return `${weeksBack} weeks ago`;
}

const FULL_DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Generates a one-line insight about the displayed week's data.
 */
export function getInsight(bars: DailyBar[]): string {
  const bestDay = bars.reduce((best, b) => (b.totalMinutes > best.totalMinutes ? b : best), bars[0]);
  if (bestDay.totalMinutes === 0) return 'No study sessions recorded this week yet.';

  const dayIndex = DAY_LABELS.indexOf(bestDay.label);
  return `You studied most this week on ${FULL_DAY_NAMES[dayIndex]}.`;
}
