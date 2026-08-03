# Database Schema

**Database:** `studymap_v1.db` (SQLite via expo-sqlite)
**Location:** `src/db/schema.ts` (schema) + `src/db/queries.ts` (all queries)

## Tables

### subjects

Core table — each row is a subject/course with an upcoming exam.

```sql
CREATE TABLE IF NOT EXISTS subjects (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL CHECK(length(name) >= 1 AND length(name) <= 60),
  exam_date   TEXT    NOT NULL,
  difficulty  TEXT    NOT NULL DEFAULT 'medium'
                      CHECK(difficulty IN ('easy','medium','hard')),
  color       TEXT    NOT NULL DEFAULT '#5DCAA5',
  created_at  TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);
```

### sessions

Each study session linked to a subject.

```sql
CREATE TABLE IF NOT EXISTS sessions (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_id       INTEGER NOT NULL,
  duration_seconds INTEGER NOT NULL CHECK(duration_seconds > 0),
  note             TEXT,
  studied_at       TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
);
```

### streak

Singleton row (id=1) tracking current streak state.

```sql
CREATE TABLE IF NOT EXISTS streak (
  id                        INTEGER PRIMARY KEY CHECK(id = 1),
  current_streak            INTEGER NOT NULL DEFAULT 0,
  last_study_date           TEXT,
  rest_days_used_this_week  INTEGER NOT NULL DEFAULT 0,
  week_start_date           TEXT
);
```

### preferences

Key-value store for app settings.

```sql
CREATE TABLE IF NOT EXISTS preferences (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

**Known keys:**

| Key | Default | Description |
|---|---|---|
| `pomodoro_mode_enabled` | `false` | Pomodoro timer mode |
| `daily_study_goal_minutes` | `180` | Daily study target |
| `reminder_enabled` | `true` | Daily reminder on/off |
| `reminder_hour` | `19` | Reminder hour (0-23) |
| `reminder_minute` | `0` | Reminder minute (0-59) |
| `focus_guard_enabled` | `false` | Focus Guard feature |
| `focus_guard_threshold_seconds` | `10` | Seconds before leave counts |
| `quiet_hours_enabled` | `false` | Quiet hours on/off |
| `quiet_hours_start` | `22` | Quiet hours start hour |
| `quiet_hours_end` | `7` | Quiet hours end hour |

### app_state

Key-value store for transient app state.

```sql
CREATE TABLE IF NOT EXISTS app_state (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

**Known keys:**

| Key | Description |
|---|---|
| `has_completed_onboarding` | `'0'` or `'1'` |
| `daily_reminder_hour` | Legacy reminder hour |
| `daily_reminder_minute` | Legacy reminder minute |
| `last_rating_prompt_date` | ISO date string |
| `reminder_muted_until` | ISO date (mute today) |

### distraction_apps

User's self-declared list of distracting apps/categories.

```sql
CREATE TABLE IF NOT EXISTS distraction_apps (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  label      TEXT    NOT NULL,
  category   TEXT    NOT NULL,
  is_active  INTEGER NOT NULL DEFAULT 1,
  created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);
```

**Categories:** `social`, `games`, `video`, `messaging`, `other`

### distraction_events

Logs each time the user leaves the app during an active session.

```sql
CREATE TABLE IF NOT EXISTS distraction_events (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id        INTEGER,
  left_at           TEXT    NOT NULL,
  returned_at       TEXT,
  duration_seconds  INTEGER,
  self_reported     TEXT,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);
```

**self_reported values:** `distraction`, `brief_check`, `emergency`, or NULL

### streak_milestones_shown

Tracks which milestone celebrations have been shown.

```sql
CREATE TABLE IF NOT EXISTS streak_milestones_shown (
  milestone INTEGER PRIMARY KEY
);
```

### exam_cycles / archived_subjects / archived_sessions

Premium archive tables — snapshot of subjects and sessions at exam cycle completion.

### purchase_cache

RevenueCat purchase state cache.

```sql
CREATE TABLE IF NOT EXISTS purchase_cache (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

## Key Query Functions

| Function | Purpose |
|---|---|
| `getAllSubjects()` | All subjects ordered by exam date |
| `getActiveSubjects()` | Subjects with exam >= today |
| `addSession()` | Save a study session |
| `getWeeklyTotals()` | Daily totals for a given week |
| `getStreak()` | Current streak record |
| `getPref()` / `setPref()` | Read/write preferences |
| `getAppState()` / `setAppState()` | Read/write app state |
| `getActiveDistractionApps()` | User's selected distraction apps |
| `logDistractionLeave()` | Log app background event |
| `logDistractionReturn()` | Complete a distraction event |
| `getDistractionEventsForSession()` | Events for a specific session |
| `getFocusGuardEnabled()` | Check if Focus Guard is active |
| `getQuietHours()` | Get quiet hours settings |

## Performance Indexes

```sql
CREATE INDEX IF NOT EXISTS idx_sessions_studied_at ON sessions (studied_at);
CREATE INDEX IF NOT EXISTS idx_subjects_exam_date ON subjects (exam_date);
```
