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

export function updateSessionNote(sessionId: number, note: string): void {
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
