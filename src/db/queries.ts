// db/queries.ts
// THE ONLY FILE ALLOWED TO CONTAIN SQL.
// All other files import from here.

import { db } from './schema';
import type { Subject, Session, StreakRecord, Difficulty } from '../types';
import { SUBJECT_COLORS } from '../constants/theme';

// ─── SUBJECTS ─────────────────────────────────────────────────────────────────

export function getAllSubjects(): Subject[] {
  return db.getAllSync<Subject>(
    `SELECT * FROM subjects ORDER BY exam_date ASC`
  );
}

export function getSubjectById(id: number): Subject | null {
  return db.getFirstSync<Subject>(
    `SELECT * FROM subjects WHERE id = ?`, [id]
  ) ?? null;
}

export function addSubject(
  name: string,
  examDate: string,
  difficulty: Difficulty
): number {
  const existingCount = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) as count FROM subjects`
  )?.count ?? 0;
  const color = SUBJECT_COLORS[existingCount % SUBJECT_COLORS.length];

  const result = db.runSync(
    `INSERT INTO subjects (name, exam_date, difficulty, color) VALUES (?, ?, ?, ?)`,
    [name, examDate, difficulty, color]
  );
  return result.lastInsertRowId;
}

export function deleteSubject(id: number): void {
  db.runSync(`DELETE FROM subjects WHERE id = ?`, [id]);
  // Sessions are deleted automatically via ON DELETE CASCADE
}

export function updateSubjectName(id: number, name: string): void {
  db.runSync(`UPDATE subjects SET name = ? WHERE id = ?`, [name.trim(), id]);
}

export function updateSubjectExamDate(id: number, examDate: string): void {
  db.runSync(`UPDATE subjects SET exam_date = ? WHERE id = ?`, [examDate, id]);
}

export function updateSubjectDifficulty(id: number, difficulty: Difficulty): void {
  db.runSync(`UPDATE subjects SET difficulty = ? WHERE id = ?`, [difficulty, id]);
}

export function getActiveSubjects(): Subject[] {
  const today = new Date().toISOString().split('T')[0];
  return db.getAllSync<Subject>(
    `SELECT * FROM subjects WHERE exam_date >= ? ORDER BY exam_date ASC`,
    [today]
  );
}

// ─── SESSIONS ─────────────────────────────────────────────────────────────────

export function addSession(
  subjectId: number,
  durationSeconds: number,
  note: string | null = null
): number {

  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    console.warn(
      `[StudyMap] Invalid session duration: ${durationSeconds}`
    );
    return -1;
  }

  const result = db.runSync(
    `INSERT INTO sessions (subject_id, duration_seconds, note) VALUES (?, ?, ?)`,
    [subjectId, durationSeconds, note]
  );

  return result.lastInsertRowId;
}
export function updateSessionNote(sessionId: number, note: string | null): void {
  db.runSync(`UPDATE sessions SET note = ? WHERE id = ?`, [note, sessionId]);
}

export function getSessionsForSubject(subjectId: number): Session[] {
  return db.getAllSync<Session>(
    `SELECT * FROM sessions WHERE subject_id = ? ORDER BY studied_at DESC`,
    [subjectId]
  );
}

export function getTotalSecondsForSubject(subjectId: number): number {
  const result = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(duration_seconds), 0) as total
     FROM sessions WHERE subject_id = ?`,
    [subjectId]
  );
  return result?.total ?? 0;
}

export function getSessionsWithinDays(
  subjectId: number,
  days: number
): Session[] {
  return db.getAllSync<Session>(
    `SELECT * FROM sessions
     WHERE subject_id = ?
       AND studied_at >= datetime('now', 'localtime', ? || ' days')
     ORDER BY studied_at DESC`,
    [subjectId, `-${days}`]
  );
}

export function getTodaysTotalStudySeconds(): number {
  const result = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(duration_seconds), 0) as total
     FROM sessions
     WHERE date(studied_at) = date('now','localtime')`
  );
  return result?.total ?? 0;
}

export function hasStudiedToday(): boolean {
  const result = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) as count FROM sessions
     WHERE date(studied_at) = date('now','localtime')`
  );
  return (result?.count ?? 0) > 0;
}

// ─── STREAK ───────────────────────────────────────────────────────────────────

export function getStreak(): StreakRecord {
  return db.getFirstSync<StreakRecord>(
    `SELECT * FROM streak WHERE id = 1`
  ) as StreakRecord;
}

export function updateStreak(record: Partial<StreakRecord>): void {
  const fields = Object.keys(record)
    .filter(k => k !== 'id')
    .map(k => `${k} = ?`)
    .join(', ');
  const values = Object.keys(record)
    .filter(k => k !== 'id')
    .map(k => (record as any)[k]);
  db.runSync(`UPDATE streak SET ${fields} WHERE id = 1`, values);
}

// ─── APP STATE ────────────────────────────────────────────────────────────────

export function getAppState(key: string): string | null {
  const result = db.getFirstSync<{ value: string }>(
    `SELECT value FROM app_state WHERE key = ?`, [key]
  );
  return result?.value ?? null;
}

export function setAppState(key: string, value: string): void {
  db.runSync(
    `INSERT OR REPLACE INTO app_state (key, value) VALUES (?, ?)`,
    [key, value]
  );
}

// ─── PREFERENCES (Phase 2) ─────────────────────────────────────────────────────

export function getPref(key: string): string | null {
  const result = db.getFirstSync<{ value: string }>(
    `SELECT value FROM preferences WHERE key = ?`, [key]
  );
  return result?.value ?? null;
}

export function setPref(key: string, value: string): void {
  db.runSync(
    `INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)`,
    [key, value]
  );
}

export function getPomodoroEnabled(): boolean {
  return getPref('pomodoro_mode_enabled') === 'true';
}

export function getDailyStudyGoalMinutes(): number {
  const val = getPref('daily_study_goal_minutes');
  const parsed = val ? parseInt(val, 10) : 180;
  if (isNaN(parsed)) {
    console.warn('[StudyMap] daily_study_goal_minutes preference is not a valid integer. Defaulting to 180.');
    return 180;
  }
  return parsed;
}

export function getReminderSettings(): { enabled: boolean; hour: number; minute: number } {
  return {
    enabled: getPref('reminder_enabled') === 'true',
    hour:    parseInt(getPref('reminder_hour') ?? '19', 10),
    minute:  parseInt(getPref('reminder_minute') ?? '0', 10),
  };
}

// ─── WEEKLY STATS (Phase 2) ─────────────────────────────────────────────────────

export interface DailyTotal {
  date: string;           // "YYYY-MM-DD"
  total_seconds: number;
}

export function getWeeklyTotals(weeksBack: number = 0): DailyTotal[] {
  const startOfWeek = getMonday(weeksBack);
  const endOfWeek   = getSunday(weeksBack);

  return db.getAllSync<DailyTotal>(
    `SELECT date(studied_at) as date,
            SUM(duration_seconds) as total_seconds
     FROM sessions
     WHERE date(studied_at) BETWEEN ? AND ?
     GROUP BY date(studied_at)
     ORDER BY date ASC`,
    [startOfWeek, endOfWeek]
  );
}

export function getAllTimeStudySeconds(): number {
  const result = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(duration_seconds), 0) as total FROM sessions`
  );
  return result?.total ?? 0;
}

export function getTotalSessionCount(): number {
  const result = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) as count FROM sessions`
  );
  return result?.count ?? 0;
}

export function getBestWeekSeconds(): number {
  const result = db.getFirstSync<{ best: number }>(`
    SELECT MAX(week_total) as best FROM (
      SELECT SUM(duration_seconds) as week_total
      FROM sessions
      GROUP BY strftime('%Y-%W', studied_at)
    )
  `);
  return result?.best ?? 0;
}

export function getPerSubjectWeeklySeconds(): Array<{ subject_id: number; subject_name: string; total_seconds: number }> {
  const startOfWeek = getMonday(0);
  return db.getAllSync(
    `SELECT s.subject_id,
            sub.name as subject_name,
            SUM(s.duration_seconds) as total_seconds
     FROM sessions s
     JOIN subjects sub ON s.subject_id = sub.id
     WHERE date(s.studied_at) >= ?
     GROUP BY s.subject_id
     ORDER BY total_seconds DESC`,
    [startOfWeek]
  );
}

// ─── STREAK MILESTONES (Phase 2) ────────────────────────────────────────────────

export function hasMilestoneBeenShown(milestone: number): boolean {
  const result = db.getFirstSync<{ milestone: number }>(
    `SELECT milestone FROM streak_milestones_shown WHERE milestone = ?`, [milestone]
  );
  return result !== null && result !== undefined;
}

export function markMilestoneShown(milestone: number): void {
  db.runSync(
    `INSERT OR IGNORE INTO streak_milestones_shown (milestone) VALUES (?)`,
    [milestone]
  );
}

// ─── DATE HELPERS (private) ─────────────────────────────────────────────────────

function getMonday(weeksBack: number): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) - weeksBack * 7;
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split('T')[0];
}

function getSunday(weeksBack: number): string {
  const monday = new Date(getMonday(weeksBack));
  monday.setDate(monday.getDate() + 6);
  return monday.toISOString().split('T')[0];
}
