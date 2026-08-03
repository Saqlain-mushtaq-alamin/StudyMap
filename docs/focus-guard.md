# Focus Guard — Deep Dive

## Overview

Focus Guard is an app-leave detection system that provides gentle accountability when you leave the app during a study session. It does **not** block other apps — it is an honour-system approach framed positively, never punitively.

## Why Not True App Blocking?

### iOS
Apple's sandbox architecture does not allow any third-party app to detect, intercept, or block another app. This is a hard OS-level restriction — not a React Native or Expo limitation.

### Android
True blocking is technically possible via Accessibility Service + `UsageStatsManager`, but requires:
- Ejecting from Expo managed workflow (native Kotlin code)
- Manual user grant of Accessibility permission (~20% opt-in)
- Google Play review scrutiny (can be rejected/removed)
- Fragile — OS updates frequently break overlay/accessibility behaviour

### The Shippable Alternative
Forest, Be Focused, and most successful study-timer apps use the same approach: detect app-leave via `AppState`, show an accountability screen on return. This is what Focus Guard implements.

## Architecture

```
hooks/useFocusGuard.ts
  │
  ├── AppState.addEventListener('change', handler)
  │     ├── 'background'/'inactive' → log leave event
  │     └── 'active' → check duration → show prompt or discard
  │
  ├── State:
  │     ├── pendingPrompt: { eventId, durationSeconds } | null
  │     └── distractionEventIds: number[] (for session attachment)
  │
  └── Returns: { pendingPrompt, dismissPrompt, allEventIds }

components/FocusGuardPrompt.tsx
  │
  └── Modal with 3 options:
        ├── "I got distracted" → self_reported = 'distraction'
        ├── "Just a quick check" → self_reported = 'brief_check'
        └── "Something came up" → self_reported = 'emergency'
```

## Flow

```
1. Session starts → useFocusGuard mounts
   └── Reads focus_guard_enabled preference
   └── If disabled: returns immediately (zero overhead)

2. User backgrounds the app
   └── AppState → 'background'
   └── leftAtRef = Date.now()
   └── logDistractionLeave() → event ID saved

3. User returns to app
   └── AppState → 'active'
   └── Calculate awaySeconds = (now - leftAtRef) / 1000
   └── If awaySeconds >= threshold (default 10s):
   │     └── logDistractionReturn(eventId, null)
   │     └── Set pendingPrompt → modal shown
   └── If awaySeconds < threshold:
         └── logDistractionReturn(eventId, 'brief_check')
         └── Discard (too brief to count)

4. User selects reason in modal
   └── dismissPrompt(reason)
   └── logDistractionReturn(eventId, reason)
   └── Clear pendingPrompt

5. Session ends → handleStop()
   └── Pass eventIds to /session-end as JSON param
   └── attachDistractionEventsToSession(sessionId, eventIds)

6. Session-end screen
   └── Fetch distraction events for this session
   └── Show non-judgemental summary
```

## Database Tables

### distraction_apps

Self-declared list of distracting apps. **Not a device scan.**

| Column | Type | Description |
|---|---|---|
| id | INTEGER | Primary key |
| label | TEXT | App name (e.g. "Instagram") |
| category | TEXT | social/games/video/messaging/other |
| is_active | INTEGER | 1=selected, 0=removed |
| created_at | TEXT | Local datetime |

### distraction_events

Each leave/return cycle during a session.

| Column | Type | Description |
|---|---|---|
| id | INTEGER | Primary key |
| session_id | INTEGER | FK to sessions (nullable until saved) |
| left_at | TEXT | When user left the app |
| returned_at | TEXT | When user returned |
| duration_seconds | INTEGER | How long they were away |
| self_reported | TEXT | User's self-report reason |

## Configuration

### Enable/Disable

- Settings → Focus Guard → Toggle
- Default: disabled
- Enabling with empty distraction list → auto-navigates to setup screen

### Sensitivity

How long the app must be backgrounded before it counts:

| Option | Description |
|---|---|
| 5 seconds | Very sensitive — catches quick switches |
| 10 seconds | Default — filters out notification shade |
| 20 seconds | Moderate — only longer absences |
| 30 seconds | Relaxed — only significant distractions |

### Distraction List

Settings → Focus Guard → My distraction list → Setup screen

Common options pre-populated:
- Instagram, TikTok, Twitter/X (social)
- YouTube, Netflix (video)
- Snapchat, WhatsApp (messaging)
- Mobile games (games)
- Reddit, Facebook (social, not common by default)

Custom apps can be added via text input.

## Session-End Summary

After a session with distraction events:

- **0 distractions reported**: "You left the app X time(s), but stayed on track."
- **1+ distractions reported**: "You got distracted X time(s) this session. That's honest — and honesty is how you improve."

**Framing rules:**
- Never use red/danger colours
- Never use words like "failed" or "broke focus"
- Always supportive — punitive framing causes users to disable the feature

## Edge Cases

| Scenario | Behaviour |
|---|---|
| App killed and relaunched | Session is lost (as before) — no prompt shown |
| Multiple quick switches | Each logged separately; brief ones discarded |
| Focus Guard disabled mid-session | Hook checks `enabledRef` on mount — no overhead |
| AppState listener leak | Cleanup function removes subscription on unmount |
| DB write fails | try/catch — never disrupts the timer |
| No distraction apps selected | Feature still works — leave detection is independent of the app list |
