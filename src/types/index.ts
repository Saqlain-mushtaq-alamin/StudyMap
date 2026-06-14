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
