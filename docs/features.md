# Feature Guide

## Study Timer

### Standard Mode
- Counts up from 0, displays as MM:SS
- Animated pulse at 25 minutes (subtle Pomodoro cue)
- Keep-awake keeps screen on during session

### Pomodoro Mode
- 25 min study → 5 min break → repeat
- After 4 cycles: 20 min long break
- SVG ring animation shows phase progress
- Phase dots indicate current position in cycle
- Background colour changes per phase

### Session Rules
- Minimum 60 seconds to save (shorter sessions are discarded)
- Sessions saved to `sessions` table with subject_id, duration, optional note
- Streak updated after each valid session

## Daily Plan Algorithm

**File:** `src/utils/planner.ts`

1. **Filter**: Only active subjects (exam_date >= today)
2. **Score**: `urgency = (difficulty_weight * 100) / days_until_exam`
   - easy=1.0, medium=1.5, hard=2.0
3. **Distribute**: Daily goal minutes split proportionally by urgency
4. **Cap**: Max 90 min/subject, max 75% of daily total
5. **Prune**: Remove subjects < 15 min
6. **Sort**: Urgency descending

**Edge cases:**
- Exam today (0 days) → maximum urgency
- Exam tomorrow (1 day) → high urgency
- No subjects → empty plan, "Add subjects" prompt

## Readiness Calculation

**File:** `src/utils/readiness.ts`

Readiness = how prepared you are for a specific subject's exam.

**Formula:**
```
target_minutes = readiness_target_minutes_per_day × days_until_exam
weighted_minutes = Σ(session_duration × recency_weight)
readiness = (weighted_minutes / target_minutes) × 100, capped at 100%
```

**Recency weights:**
| Days ago | Weight |
|---|---|
| 0-7 | 100% |
| 8-14 | 70% |
| 15-30 | 40% |
| 31+ | 10% |

**Daily targets by difficulty:**
| Difficulty | Minutes/day |
|---|---|
| Easy | 20 |
| Medium | 30 |
| Hard | 45 |

## Streak System

**File:** `src/utils/streak.ts`

- Incremented when you study (any subject, any duration)
- Decays if you miss a day (unless rest day used)
- 2 rest days per week (auto-granted)
- Milestones at 3, 7, 14, 21, 30 days with celebratory modal

**State** (singleton row in `streak` table):
- `current_streak` — consecutive days studied
- `last_study_date` — ISO date of last session
- `rest_days_used_this_week` — count used
- `week_start_date` — ISO date of Monday

## Focus Guard

**File:** `hooks/useFocusGuard.ts` + `components/FocusGuardPrompt.tsx`

- Watches AppState during active sessions
- Background > threshold (default 10s) = distraction event logged
- On return: modal with 3 self-report options
- Events attached to session on save
- Non-judgemental summary on session-end screen

See [Focus Guard Deep-Dive](focus-guard.md) for full details.

## Notification System

**File:** `utils/notifications.ts`

- Daily reminder scheduled via expo-notifications
- Content dynamically generated from most urgent subject
- Permission handling with OS fallback prompt
- Quiet hours support
- Mute today (one-day pause)

See [Notification System](notifications.md) for full details.

## Settings Screen

**File:** `app/settings.tsx`

### Sections:
1. **Study Reminders** — Toggle, time picker, quiet hours, mute today
2. **Study Preferences** — Pomodoro toggle, daily goal picker
3. **Focus Guard** — Toggle, distraction list, sensitivity
4. **Account** — Premium status, restore purchases, exam archive
5. **Data** — Clear all data (with confirmation)
6. **About** — Version

## Premium Features

| Feature | Free | Premium |
|---|---|---|
| Active subjects | 5 max | Unlimited |
| Heatmap calendar | - | Full history |
| Study insights | - | Best hour/day/streak |
| Custom plan | - | Adjust today's sessions |
| Exam archive | - | Save & review past cycles |
