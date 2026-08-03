export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Subject {
  id: number;
  name: string;
  exam_date: string;
  difficulty: Difficulty;
  color: string;
  created_at: string;
}

export interface Session {
  id: number;
  subject_id: number;
  duration_seconds: number;
  note: string | null;
  studied_at: string;
}

export interface StreakRecord {
  id: 1;
  current_streak: number;
  last_study_date: string | null;
  rest_days_used_this_week: number;
  week_start_date: string | null;
}

export interface PlannedSubject extends Subject {
  days_until_exam: number;
  recommended_minutes: number;
  readiness_percent: number;
  urgency_score: number;
}

export interface WeeklySessionSummary {
  subject_id: number;
  subject_name: string;
  total_minutes_this_week: number;
  weighted_minutes: number;
}

// ─── Phase 2 additions ──────────────────────────────────────────────────────────

export interface Preference {
  key: string;
  value: string;
}

export interface ReminderSettings {
  enabled: boolean;
  hour: number;     // 0–23
  minute: number;   // 0–59
}

export interface DailyBar {
  date: string;           // "YYYY-MM-DD" — the day label
  label: string;          // "Mon", "Tue", etc. — display label
  totalMinutes: number;   // from sessions that day
  isToday: boolean;
}

export interface WeeklyStatsData {
  bars: DailyBar[];                 // 7 bars, Mon–Sun
  totalMinutesThisWeek: number;
  totalMinutesAllTime: number;
  totalSessionsAllTime: number;
  bestWeekMinutes: number;          // personal best week total
  perSubject: Array<{
    subject_id: number;
    subject_name: string;
    totalMinutesThisWeek: number;
    color: string;                  // from subjects table
  }>;
}

export interface PomodoroState {
  phase: 'study' | 'short_break' | 'long_break';
  pomodoroCount: number;            // how many study blocks completed this session
  phaseSeconds: number;             // seconds elapsed in current phase
  phaseDurationSeconds: number;     // total seconds in current phase
}

export interface StreakMilestone {
  day: number;         // e.g. 7, 14, 30
  emoji: string;
  title: string;
  message: string;
}

export interface OnboardingAnswers {
  reminderHour: number;
  reminderMinute: number;
  dailyGoalMinutes: number;
}

// ─── Phase 3 additions ──────────────────────────────────────────────────────────

export interface PremiumEntitlement {
  isActive: boolean;
  willRenew: boolean;           // always false for one-time purchases
  expirationDate: string | null;
  productIdentifier: string;
}

export interface PurchaseOffering {
  identifier: string;
  serverDescription: string;
  availablePackages: PurchasePackage[];
}

export interface PurchasePackage {
  identifier: string;           // '$rc_lifetime'
  packageType: string;
  product: {
    identifier: string;         // 'com.yourname.studymap.premium'
    title: string;
    description: string;
    price: number;              // 2.99
    priceString: string;        // '$2.99' — localised by the store
    currencyCode: string;
  };
}

export interface PremiumState {
  isPremium: boolean;
  isLoading: boolean;           // true while RevenueCat is being queried
  offering: PurchaseOffering | null;
}

export interface ExamCycle {
  id: number;
  name: string;
  archived_at: string;
  subject_count: number;
  total_hours: number;
}

export interface ArchiveSubjectSnapshot {
  id: number;
  cycle_id: number;
  original_id: number | null;
  name: string;
  exam_date: string;
  difficulty: string;
  color: string;
  total_seconds: number;
}

export interface PlanOverride {
  subjectId: number;
  adjustedMinutes: number;  // 0 = skip
  isSkipped: boolean;
}

export interface InsightData {
  bestHour: number | null;
  bestDayOfWeek: number | null;
  bestHourLabel: string;
  bestDayLabel: string;
  longestStreak: number;
  currentStreakVsBest: 'equal' | 'below' | 'above';
  hourlyData: import('../db/queries').HourlyStudyTotal[];
  dayOfWeekData: import('../db/queries').DayOfWeekTotal[];
}

// Re-export from db/queries for use in components
export type { HourlyStudyTotal, DayOfWeekTotal, DailyStudyEntry } from '../db/queries';

// ─── Phase 5 additions (Focus Guard & Notification Control) ────────────────────

export type DistractionCategory = 'social' | 'games' | 'video' | 'messaging' | 'other';

export interface DistractionAppOption {
  label:    string;
  category: DistractionCategory;
  icon:     string;
  isCommon: boolean;
}

export interface ActiveDistractionEvent {
  id:      number;
  leftAt:  Date;
}

export type SelfReportReason = 'distraction' | 'brief_check' | 'emergency';

export interface QuietHoursSettings {
  enabled: boolean;
  start:   number;  // 0–23
  end:     number;  // 0–23
}
