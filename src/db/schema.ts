import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('studymap_v1.db');

export function initDatabase(): void {
  db.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS subjects (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL CHECK(length(name) >= 1 AND length(name) <= 60),
      exam_date   TEXT    NOT NULL,
      difficulty  TEXT    NOT NULL DEFAULT 'medium'
                          CHECK(difficulty IN ('easy','medium','hard')),
      color       TEXT    NOT NULL DEFAULT '#5DCAA5',
      created_at  TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id       INTEGER NOT NULL,
      duration_seconds INTEGER NOT NULL CHECK(duration_seconds > 0),
      note             TEXT,
      studied_at       TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS streak (
      id                        INTEGER PRIMARY KEY CHECK(id = 1),
      current_streak            INTEGER NOT NULL DEFAULT 0,
      last_study_date           TEXT,
      rest_days_used_this_week  INTEGER NOT NULL DEFAULT 0,
      week_start_date           TEXT
    );

    CREATE TABLE IF NOT EXISTS app_state (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    INSERT OR IGNORE INTO streak (id, current_streak) VALUES (1, 0);
    INSERT OR IGNORE INTO app_state (key, value) VALUES ('has_completed_onboarding', '0');
    INSERT OR IGNORE INTO app_state (key, value) VALUES ('daily_reminder_hour', '19');
    INSERT OR IGNORE INTO app_state (key, value) VALUES ('daily_reminder_minute', '0');

    -- Phase 2 additions
    CREATE TABLE IF NOT EXISTS preferences (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS streak_milestones_shown (
      milestone INTEGER PRIMARY KEY
    );

    INSERT OR IGNORE INTO preferences (key, value) VALUES ('pomodoro_mode_enabled', 'false');
    INSERT OR IGNORE INTO preferences (key, value) VALUES ('daily_study_goal_minutes', '180');
    INSERT OR IGNORE INTO preferences (key, value) VALUES ('reminder_enabled', 'true');
    INSERT OR IGNORE INTO preferences (key, value) VALUES ('reminder_hour', '19');
    INSERT OR IGNORE INTO preferences (key, value) VALUES ('reminder_minute', '0');
  `);
}

export { db };
