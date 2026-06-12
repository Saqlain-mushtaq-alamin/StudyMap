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
