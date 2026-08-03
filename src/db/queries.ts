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

// ─── PURCHASE CACHE (Phase 3) ─────────────────────────────────────────────────

export function getCachedPremiumStatus(): boolean {
  const result = db.getFirstSync<{ value: string }>(
    `SELECT value FROM purchase_cache WHERE key = 'is_premium'`
  );
  return result?.value === 'true';
}

export function setCachedPremiumStatus(isPremium: boolean): void {
  db.runSync(
    `UPDATE purchase_cache SET value = ? WHERE key = 'is_premium'`,
    [String(isPremium)]
  );
  db.runSync(
    `UPDATE purchase_cache SET value = ? WHERE key = 'last_verified_at'`,
    [new Date().toISOString()]
  );
}

// ─── SUBJECT LIMIT (Phase 3) ──────────────────────────────────────────────────

export function getActiveSubjectCount(): number {
  const today = new Date().toISOString().split('T')[0];
  const result = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) as count FROM subjects WHERE exam_date >= ?`, [today]
  );
  return result?.count ?? 0;
}

// ─── ARCHIVE (Phase 3) ────────────────────────────────────────────────────────

export interface ExamCycle {
  id: number;
  name: string;
  archived_at: string;
  subject_count?: number;
  total_hours?: number;
}

export function getAllCycles(): ExamCycle[] {
  return db.getAllSync<ExamCycle>(`
    SELECT
      c.id,
      c.name,
      c.archived_at,
      COUNT(s.id)                             AS subject_count,
      ROUND(SUM(s.total_seconds) / 3600.0, 1) AS total_hours
    FROM exam_cycles c
    LEFT JOIN archived_subjects s ON s.cycle_id = c.id
    GROUP BY c.id
    ORDER BY c.archived_at DESC
  `);
}

export function getCycleById(cycleId: number): ExamCycle | null {
  return db.getFirstSync<ExamCycle>(
    `SELECT * FROM exam_cycles WHERE id = ?`, [cycleId]
  ) ?? null;
}

export function getArchivedSubjectsForCycle(cycleId: number) {
  return db.getAllSync(
    `SELECT * FROM archived_subjects WHERE cycle_id = ? ORDER BY exam_date ASC`,
    [cycleId]
  );
}

export function getArchivedSessionsForSubject(archivedSubjectId: number) {
  return db.getAllSync(
    `SELECT * FROM archived_sessions
     WHERE archived_subject_id = ?
     ORDER BY studied_at DESC`,
    [archivedSubjectId]
  );
}

export function createCycle(name: string): number {
  const result = db.runSync(
    `INSERT INTO exam_cycles (name) VALUES (?)`, [name.trim()]
  );
  return result.lastInsertRowId;
}

export function archiveSubjectIntoCycle(
  cycleId: number,
  subject: { id: number; name: string; exam_date: string; difficulty: string; color: string }
): number {
  const totalResult = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(duration_seconds), 0) as total FROM sessions WHERE subject_id = ?`,
    [subject.id]
  );
  const totalSeconds = totalResult?.total ?? 0;

  const archivedSubjectResult = db.runSync(
    `INSERT INTO archived_subjects
       (cycle_id, original_id, name, exam_date, difficulty, color, total_seconds)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [cycleId, subject.id, subject.name, subject.exam_date, subject.difficulty, subject.color, totalSeconds]
  );
  const archivedSubjectId = archivedSubjectResult.lastInsertRowId;

  const sessions = db.getAllSync<{ duration_seconds: number; note: string | null; studied_at: string }>(
    `SELECT duration_seconds, note, studied_at FROM sessions WHERE subject_id = ?`,
    [subject.id]
  );

  for (const session of sessions) {
    db.runSync(
      `INSERT INTO archived_sessions (archived_subject_id, duration_seconds, note, studied_at)
       VALUES (?, ?, ?, ?)`,
      [archivedSubjectId, session.duration_seconds, session.note, session.studied_at]
    );
  }

  return archivedSubjectId;
}

export function deleteCycle(cycleId: number): void {
  db.runSync(`DELETE FROM exam_cycles WHERE id = ?`, [cycleId]);
}

// ─── PREMIUM INSIGHTS (Phase 3) ───────────────────────────────────────────────

export interface HourlyStudyTotal {
  hour: number;
  total_minutes: number;
}

export interface DayOfWeekTotal {
  day_of_week: number;
  label: string;
  total_minutes: number;
}

export interface DailyStudyEntry {
  date: string;
  total_minutes: number;
}

export function getHourlyStudyTotals(): HourlyStudyTotal[] {
  return db.getAllSync<HourlyStudyTotal>(`
    SELECT
      CAST(strftime('%H', studied_at) AS INTEGER) AS hour,
      ROUND(SUM(duration_seconds) / 60.0)         AS total_minutes
    FROM sessions
    GROUP BY hour
    ORDER BY hour ASC
  `);
}

export function getDayOfWeekTotals(): DayOfWeekTotal[] {
  const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const raw = db.getAllSync<{ day_of_week: number; total_minutes: number }>(`
    SELECT
      CAST(strftime('%w', studied_at) AS INTEGER) AS day_of_week,
      ROUND(SUM(duration_seconds) / 60.0)         AS total_minutes
    FROM sessions
    GROUP BY day_of_week
    ORDER BY day_of_week ASC
  `);
  return raw.map(r => ({
    ...r,
    label: DAY_LABELS[r.day_of_week] ?? '?',
  }));
}

export function getAllDailyTotals(): DailyStudyEntry[] {
  return db.getAllSync<DailyStudyEntry>(`
    SELECT
      date(studied_at)                    AS date,
      ROUND(SUM(duration_seconds) / 60.0) AS total_minutes
    FROM sessions
    GROUP BY date(studied_at)
    ORDER BY date ASC
  `);
}

export function getLongestStreak(): number {
  const dates = db.getAllSync<{ date: string }>(
    `SELECT DISTINCT date(studied_at) AS date FROM sessions ORDER BY date ASC`
  ).map(r => r.date);

  if (dates.length === 0) return 0;

  let longest = 1;
  let current = 1;

  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    const diff = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));

    if (diff === 1) {
      current++;
      longest = Math.max(longest, current);
    } else {
      current = 1;
    }
  }

  return longest;
}

// ─── DISTRACTION APPS (self-declared list) ───────────────────────────────────

export interface DistractionApp {
  id: number;
  label: string;
  category: string;
  is_active: number;
  created_at: string;
}

export function getActiveDistractionApps(): DistractionApp[] {
  return db.getAllSync<DistractionApp>(
    `SELECT * FROM distraction_apps WHERE is_active = 1 ORDER BY label ASC`
  );
}

export function addDistractionApp(label: string, category: string): number {
  const result = db.runSync(
    `INSERT INTO distraction_apps (label, category) VALUES (?, ?)`,
    [label.trim(), category]
  );
  return result.lastInsertRowId;
}

export function removeDistractionApp(id: number): void {
  db.runSync(`UPDATE distraction_apps SET is_active = 0 WHERE id = ?`, [id]);
}

export function setDistractionAppList(
  apps: Array<{ label: string; category: string }>
): void {
  db.withTransactionSync(() => {
    db.runSync(`UPDATE distraction_apps SET is_active = 0`);
    for (const app of apps) {
      const existing = db.getFirstSync<{ id: number }>(
        `SELECT id FROM distraction_apps WHERE label = ?`, [app.label]
      );
      if (existing) {
        db.runSync(`UPDATE distraction_apps SET is_active = 1 WHERE id = ?`, [existing.id]);
      } else {
        db.runSync(
          `INSERT INTO distraction_apps (label, category, is_active) VALUES (?, ?, 1)`,
          [app.label, app.category]
        );
      }
    }
  });
}

// ─── DISTRACTION EVENTS ───────────────────────────────────────────────────────

export interface DistractionEvent {
  id: number;
  session_id: number | null;
  left_at: string;
  returned_at: string | null;
  duration_seconds: number | null;
  self_reported: string | null;
}

export function logDistractionLeave(): number {
  const result = db.runSync(
    `INSERT INTO distraction_events (left_at) VALUES (datetime('now','localtime'))`
  );
  return result.lastInsertRowId;
}

export function logDistractionReturn(
  eventId: number,
  selfReported: string | null
): void {
  const event = db.getFirstSync<{ left_at: string }>(
    `SELECT left_at FROM distraction_events WHERE id = ?`, [eventId]
  );
  if (!event) return;

  const leftAt = new Date(event.left_at);
  const now = new Date();
  const durationSeconds = Math.round((now.getTime() - leftAt.getTime()) / 1000);

  db.runSync(
    `UPDATE distraction_events
     SET returned_at = datetime('now','localtime'), duration_seconds = ?, self_reported = ?
     WHERE id = ?`,
    [durationSeconds, selfReported, eventId]
  );
}

export function attachDistractionEventsToSession(sessionId: number, eventIds: number[]): void {
  db.withTransactionSync(() => {
    for (const id of eventIds) {
      db.runSync(`UPDATE distraction_events SET session_id = ? WHERE id = ?`, [sessionId, id]);
    }
  });
}

export function getDistractionEventsForSession(sessionId: number): DistractionEvent[] {
  return db.getAllSync<DistractionEvent>(
    `SELECT * FROM distraction_events WHERE session_id = ? ORDER BY left_at ASC`,
    [sessionId]
  );
}

// ─── FOCUS GUARD PREFERENCES ──────────────────────────────────────────────────

export function getFocusGuardEnabled(): boolean {
  return getPref('focus_guard_enabled') === 'true';
}

export function getFocusGuardThresholdSeconds(): number {
  return parseInt(getPref('focus_guard_threshold_seconds') ?? '10', 10);
}

// ─── QUIET HOURS ──────────────────────────────────────────────────────────────

export function getQuietHours(): { enabled: boolean; start: number; end: number } {
  return {
    enabled: getPref('quiet_hours_enabled') === 'true',
    start:   parseInt(getPref('quiet_hours_start') ?? '22', 10),
    end:     parseInt(getPref('quiet_hours_end')   ?? '7',  10),
  };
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
