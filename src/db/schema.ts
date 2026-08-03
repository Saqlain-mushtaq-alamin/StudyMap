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

    -- Phase 3 additions
    CREATE TABLE IF NOT EXISTS exam_cycles (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      archived_at TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS archived_subjects (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      cycle_id      INTEGER NOT NULL,
      original_id   INTEGER,
      name          TEXT    NOT NULL,
      exam_date     TEXT    NOT NULL,
      difficulty    TEXT    NOT NULL,
      color         TEXT    NOT NULL,
      total_seconds INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (cycle_id) REFERENCES exam_cycles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS archived_sessions (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      archived_subject_id INTEGER NOT NULL,
      duration_seconds    INTEGER NOT NULL,
      note                TEXT,
      studied_at          TEXT    NOT NULL,
      FOREIGN KEY (archived_subject_id) REFERENCES archived_subjects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS purchase_cache (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    INSERT OR IGNORE INTO purchase_cache (key, value) VALUES ('is_premium', 'false');
    INSERT OR IGNORE INTO purchase_cache (key, value) VALUES ('last_verified_at', '');

    -- Phase 5: Focus Guard & Notification Control
    CREATE TABLE IF NOT EXISTS distraction_apps (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      label      TEXT    NOT NULL,
      category   TEXT    NOT NULL,
      is_active  INTEGER NOT NULL DEFAULT 1,
      created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS distraction_events (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id        INTEGER,
      left_at           TEXT    NOT NULL,
      returned_at       TEXT,
      duration_seconds  INTEGER,
      self_reported     TEXT,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    INSERT OR IGNORE INTO preferences (key, value) VALUES ('focus_guard_enabled', 'false');
    INSERT OR IGNORE INTO preferences (key, value) VALUES ('focus_guard_threshold_seconds', '10');
    INSERT OR IGNORE INTO preferences (key, value) VALUES ('quiet_hours_enabled', 'false');
    INSERT OR IGNORE INTO preferences (key, value) VALUES ('quiet_hours_start', '22');
    INSERT OR IGNORE INTO preferences (key, value) VALUES ('quiet_hours_end', '7');

    -- Phase 4: Performance indexes
    CREATE INDEX IF NOT EXISTS idx_sessions_studied_at
      ON sessions (studied_at);
    CREATE INDEX IF NOT EXISTS idx_subjects_exam_date
      ON subjects (exam_date);
  `);
}

export { db };
