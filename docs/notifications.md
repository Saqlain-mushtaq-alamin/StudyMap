# Notification System

## Overview

StudyMap sends a daily study reminder with dynamically generated content based on your most urgent subject. The system handles OS permission states, quiet hours, and one-day muting.

## Architecture

```
utils/notifications.ts
  │
  ├── requestNotificationPermission()
  │     └── Check/request OS notification permission
  │
  ├── scheduleDailyReminder(hour, minute)
  │     ├── Cancel previous notifications
  │     ├── Build dynamic content (most urgent subject)
  │     └── Schedule daily trigger
  │
  ├── refreshNotificationContent()
  │     ├── Check mute flag
  │     ├── Check quiet hours
  │     └── Re-schedule with current data
  │
  └── cancelReminder()
        └── Cancel all scheduled notifications
```

## Notification Content

Dynamically generated from your most urgent subject:

| Readiness | Days Left | Body Text |
|---|---|---|
| Any | 0 | "{Subject} exam is TODAY. You've got this." |
| Any | 1 | "{Subject} exam is TOMORROW. Final prep — X min today." |
| 0% | Any | "{Subject} — not started yet. X days left. Start today." |
| 80%+ | Any | "{Subject} is {X}% ready. X days left. Stay sharp." |
| Other | Any | "{Subject} is {X}% ready. X days until your exam." |
| No subjects | — | "Open StudyMap to add your subjects and get your plan." |
| All exams done | — | "Add new subjects to keep your study plan going." |

## Permission Handling

### Normal Flow
1. On toggle ON → `requestNotificationPermission()`
2. If granted → schedule reminder
3. If denied → show alert with "Open settings" option

### Permission Denied Alert
```
Title: "Notifications are off in phone settings"
Body: "To get study reminders, enable notifications for StudyMap in your phone settings."
Buttons: [Not now] [Open settings → Linking.openSettings()]
```

If denied, the toggle stays visually OFF — no silent mismatch.

## Quiet Hours

**File:** `utils/quietHours.ts`

Suppresses reminders during configured hours.

### Configuration
- **Start hour** (default: 22 = 10 PM)
- **End hour** (default: 7 = 7 AM)

### Overnight Range Handling

```typescript
// 10 PM to 7 AM spans midnight
if (start < end) {
  // Same-day range (e.g. 9 AM to 5 PM)
  return hour >= start && hour < end;
}
// Overnight range (e.g. 10 PM to 7 AM)
return hour >= start || hour < end;
```

### Reminder Adjustment

If a scheduled reminder falls within quiet hours, it shifts to just after quiet hours end:

```typescript
// Reminder at 22:00, quiet hours 22-7
// → Reminder shifts to 07:00
```

## Mute Today

One-tap to suppress today's reminder:

1. Sets `reminder_muted_until` in `app_state` to today's ISO date
2. Cancels currently scheduled notifications
3. `refreshNotificationContent()` checks this flag on every app launch
4. If muted date matches today → skip scheduling
5. Tomorrow the flag is stale → reminder auto-resumes

## Lifecycle

### App Launch
```
_layout.tsx → useEffect
  └── refreshNotificationContent()
        ├── Check mute flag
        ├── Check if enabled
        └── scheduleDailyReminder() with current most-urgent subject
```

### Settings Change
```
Settings → Toggle ON
  └── requestPermission() → scheduleDailyReminder()

Settings → Time changed
  └── scheduleDailyReminder(newHour, newMinute)

Settings → Quiet hours changed
  └── Adjust reminder time if needed → reschedule

Settings → Mute today
  └── Set mute flag → cancelReminder()
```

## Platform Notes

### iOS
- Permission prompt shown once; subsequent calls return current status
- Notifications appear as banners when app is foregrounded (configurable)
- `shouldShowAlert: true, shouldPlaySound: false` when app is open

### Android
- Permission granted by default on most devices
- Notifications appear in system tray
- Channel configuration may be needed for Android 13+

## Error Handling

All notification operations are wrapped in try/catch:

```typescript
try {
  await scheduleDailyReminder(hour, minute);
} catch (error) {
  console.error('[StudyMap] Failed to schedule notification:', error);
  // Do NOT show error to user — notification failure is non-critical
}
```

Notification failures are **never** shown to the user — they are logged for debugging only.
