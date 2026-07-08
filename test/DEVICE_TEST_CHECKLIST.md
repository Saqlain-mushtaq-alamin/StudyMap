# StudyMap — Manual Device Test Checklist
Run every item below on a **real device** (not the simulator) before any release.
Check each box as you complete it. If a test fails, note what happened in the "Notes" column.

---

## How to read this document

- **✅ PASS** — Works as expected
- **❌ FAIL** — Broken. File a bug before releasing.
- **⚠️  PARTIAL** — Works but behaviour is unexpected. Investigate.

---

## 1. Fresh Install

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 1.1 | Install app cold (no previous data) | Onboarding Screen 1 appears immediately. No crash. | ⬜ | |
| 1.2 | Tap through all 4 onboarding screens | Each screen advances correctly. Reminder time picker works. | ⬜ | |
| 1.3 | Complete onboarding — arrives at Today tab | Today tab shows "Nothing to study yet" empty state. | ⬜ | |
| 1.4 | Delete app and reinstall | Onboarding shows again. All previous data is gone (expected). | ⬜ | |

---

## 2. Adding Subjects

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 2.1 | Add a subject with exam **1 day away** | Appears on Today screen. URGENT badge visible. Card border is red. | ⬜ | |
| 2.2 | Add a subject with exam **90 days away** | Appears on Today screen. No URGENT badge. Green/blue border. | ⬜ | |
| 2.3 | Add a subject with today's date as exam date | Accepted or shown as 0 days. Does not crash. | ⬜ | |
| 2.4 | Try to add a subject with a **past date** | Blocked — error message "Exam date cannot be in the past". | ⬜ | |
| 2.5 | Try to add a subject with a **blank name** | Blocked — error message shown. | ⬜ | |
| 2.6 | Add exactly **5 subjects** (free user) | All 5 appear on Exams tab. Slot counter shows "0 slots remaining". | ⬜ | |
| 2.7 | Try to add a **6th subject** (free user) | Paywall appears instead of Add Subject form. | ⬜ | |
| 2.8 | Close paywall (free user) | Returns to Exams tab. App does not get stuck. | ⬜ | |

---

## 3. Session Timer

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 3.1 | Tap "Study X min" on a subject card | Session screen opens with subject name and countdown goal. | ⬜ | |
| 3.2 | Lock the phone mid-session (30+ seconds in) | Timer continues running in background. Screen stays on (keep-awake). | ⬜ | |
| 3.3 | Come back after 2 minutes | Timer shows elapsed time correctly (not reset). | ⬜ | |
| 3.4 | Let timer run to **25:00** | Subtle Pomodoro cue appears ("25 minutes reached"). | ⬜ | |
| 3.5 | Dismiss Pomodoro cue | Cue disappears. Timer continues. | ⬜ | |
| 3.6 | Tap **"← Cancel"** before 60 seconds | Session discarded without confirmation. Goes back. | ⬜ | |
| 3.7 | Tap **"← Cancel"** after 60 seconds | Confirmation alert: "Abandon session? Your Xs of study will not be saved." | ⬜ | |
| 3.8 | Tap **"■ Stop & Save"** before 60 seconds | Alert: "Study sessions under 1 minute aren't saved." Returns to home. | ⬜ | |
| 3.9 | Tap **"■ Stop & Save"** after 5 minutes | Session End screen opens showing correct duration. | ⬜ | |

---

## 4. Pomodoro Mode

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 4.1 | Enable Pomodoro mode in Settings | Settings toggle saves. | ⬜ | |
| 4.2 | Start a session in Pomodoro mode | Circular SVG ring shows instead of plain timer. Phase = FOCUS. | ⬜ | |
| 4.3 | Wait for 25:00 FOCUS phase to complete | Short break phase starts automatically. Background turns blue. | ⬜ | |
| 4.4 | Tap "Skip break" | Returns to FOCUS phase immediately. | ⬜ | |
| 4.5 | Complete 4 Pomodoros | Long break (20 min) starts. Phase label = LONG BREAK. Purple background. | ⬜ | |
| 4.6 | Tap "Stop & Save" mid-Pomodoro | Only elapsed FOCUS time is saved (break time excluded). | ⬜ | |

---

## 5. Session End Screen

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 5.1 | Stop a valid session | Session End screen shows: ✓ icon, subject name, duration, motivation message. | ⬜ | |
| 5.2 | Readiness bar animates on load | Bar fills from previous % to new % smoothly (1 second). | ⬜ | |
| 5.3 | Readiness % is higher after session than before | Confirmed. If not, check calcReadiness(). | ⬜ | |
| 5.4 | Type a note and tap Done | Note saved. Visible in Subject Detail under that session. | ⬜ | |
| 5.5 | Tap "Skip — I'll recall it mentally" | Note left blank. Done still works. | ⬜ | |
| 5.6 | Tap Done | Returns to Today (Home) tab. Not to Session screen. | ⬜ | |
| 5.7 | Session on day 3 of streak | Milestone modal appears: "🌱 3-Day Streak!" | ⬜ | |
| 5.8 | Tap "Keep it going" on milestone | Modal dismisses. Arrive at Today tab. | ⬜ | |
| 5.9 | Milestone does NOT show twice on day 3 | If you somehow trigger it again, modal does NOT reappear. | ⬜ | |

---

## 6. Streak & Rest Day

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 6.1 | Study 2 days in a row | Streak badge on Home shows 2. | ⬜ | |
| 6.2 | Tap **"Take a Rest Day"** on Today tab | Success message: "Rest day taken. See you tomorrow." Streak unchanged. | ⬜ | |
| 6.3 | Tap "Take a Rest Day" again in the **same week** | Blocked: "You've already used your rest day this week." | ⬜ | |
| 6.4 | After rest day — tap Rest Day again the next day | Blocked (only 1 per week). | ⬜ | |
| 6.5 | Skip study and rest day — check next day | Streak resets to 0. | ⬜ | |
| 6.6 | Stats tab shows correct streak number | Matches badge on Home. | ⬜ | |

---

## 7. Stats Screen

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 7.1 | Open Stats with no sessions | Empty state shown: "No study sessions yet" with CTA. | ⬜ | |
| 7.2 | Open Stats after 3+ sessions | Weekly chart shows bars for days studied. | ⬜ | |
| 7.3 | Tap "←" week nav | Previous week's data shown. Label changes to "Last week". | ⬜ | |
| 7.4 | Tap "→" week nav | Returns to current week. Forward button disables. | ⬜ | |
| 7.5 | Records grid shows correct values | All-time, streak, best week, sessions count. | ⬜ | |
| 7.6 | Free user — Deep Insights section shows upgrade prompt | 🔒 with "Unlock the full StudyMap" button. | ⬜ | |
| 7.7 | Premium user — Deep Insights shows heatmap + cards | Heatmap visible. 3 InsightCards visible. | ⬜ | |

---

## 8. Subject Detail Screen

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 8.1 | Tap a subject on Exams tab | Detail screen opens with name, difficulty, countdown, readiness bar. | ⬜ | |
| 8.2 | Tap ⋮ (options) → Edit subject name | Modal opens. Save updates name on screen. | ⬜ | |
| 8.3 | Try to save a blank name | Blocked: error message shown. | ⬜ | |
| 8.4 | Tap ⋮ → Change exam date | Date picker opens. Save updates date. | ⬜ | |
| 8.5 | Try to set a past exam date | Blocked: error message shown. | ⬜ | |
| 8.6 | Tap ⋮ → Change difficulty | Difficulty buttons shown. Save updates difficulty. | ⬜ | |
| 8.7 | Tap session row to expand | Session date and duration visible. Note shown if present. | ⬜ | |
| 8.8 | Tap "Delete Subject" | Confirmation alert appears. | ⬜ | |
| 8.9 | Confirm delete | Subject gone from Exams and Today tabs. All sessions deleted. | ⬜ | |
| 8.10 | Tap "Why does this number change?" | Tooltip text expands beneath readiness bar. | ⬜ | |

---

## 9. Settings Screen

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 9.1 | Toggle daily reminder OFF | Switch updates. No notification scheduled. | ⬜ | |
| 9.2 | Change reminder time to 8:00 AM | New time saved. Notification rescheduled. | ⬜ | |
| 9.3 | Set time to 10:30 PM | Late-night warning text appears below time row. | ⬜ | |
| 9.4 | Enable Pomodoro mode | Toggle saves. Session screen uses Pomodoro timer. | ⬜ | |
| 9.5 | Change daily study goal to 90 min | Goal picker saves. Plan on Home shows updated total. | ⬜ | |
| 9.6 | Tap "Restore previous purchase" (no prior purchase) | Alert: "No previous purchase found on this account." | ⬜ | |
| 9.7 | Clear all data → confirm | Returns to onboarding. All subjects and sessions gone. | ⬜ | |

---

## 10. Paywall & Purchase (use Sandbox / test accounts)

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 10.1 | Open paywall from subject limit | Context headline: "You've filled your free slots" | ⬜ | |
| 10.2 | Open paywall from Stats insights | Context headline: "Unlock your study insights" | ⬜ | |
| 10.3 | Price shown on CTA button | Real localised price from RevenueCat/StoreKit (e.g. "$2.99") | ⬜ | |
| 10.4 | Tap purchase → OS sheet appears | Native App Store / Google Play sheet opens. | ⬜ | |
| 10.5 | Complete Sandbox purchase | Paywall closes. Premium features immediately accessible. | ⬜ | |
| 10.6 | Kill and relaunch app after purchase | Still premium. (Cached in SQLite.) | ⬜ | |
| 10.7 | Tap ✕ to close paywall without purchasing | Returns to previous screen. No crash. | ⬜ | |
| 10.8 | Cancel iOS purchase sheet | Paywall remains open. No error alert. (Cancelled silently.) | ⬜ | |
| 10.9 | Restore Purchases on a fresh install (with prior purchase) | Alert: "Your premium access has been restored." | ⬜ | |

---

## 11. Notifications

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 11.1 | First launch after onboarding | OS permission dialog appears (iOS) or notification registered (Android). | ⬜ | |
| 11.2 | Set reminder to 1–2 minutes from now | Wait. Notification fires. Notification body mentions most urgent subject. | ⬜ | |
| 11.3 | Tap notification | App opens to Today tab (default deep link). | ⬜ | |
| 11.4 | Disable reminder in Settings, then wait | Notification does NOT fire. | ⬜ | |
| 11.5 | Change reminder time from Settings | Next day — notification fires at the new time. | ⬜ | |

---

## 12. Exam Archive (Premium only)

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 12.1 | Free user taps Archive in Settings | Archive screen shows gate: "Unlock the Archive →" | ⬜ | |
| 12.2 | Premium user — tap + FAB | New cycle name modal opens. | ⬜ | |
| 12.3 | Create a cycle, select subjects | Subjects archived. Removed from active plan. | ⬜ | |
| 12.4 | Tap cycle to expand | Archived subjects listed with hours. | ⬜ | |
| 12.5 | Delete a cycle → confirm | Cycle and all archived subjects permanently deleted. | ⬜ | |

---

## 13. Plan Override (Premium only)

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 13.1 | Free user — "Adjust" button is NOT shown on Home | Correct — button only shows for premium users. | ⬜ | |
| 13.2 | Premium user — "🎛️ Adjust" button visible on Home | Visible when plan has subjects. | ⬜ | |
| 13.3 | Tap Adjust — sheet opens | Override sheet shows all planned subjects with stepper. | ⬜ | |
| 13.4 | Increase a subject by 10 min | Stepper shows new value. Total minutes updates. | ⬜ | |
| 13.5 | Skip a subject | Row greys out. Minutes shows "Skip". Total decreases. | ⬜ | |
| 13.6 | Total exceeds 180 min | Over-capacity warning shown in red. | ⬜ | |
| 13.7 | Tap "Reset to auto-plan" | All values return to original recommendations. | ⬜ | |
| 13.8 | Tap "Save plan" | Sheet closes. Skipped subjects gone from plan. Adjusted minutes shown. | ⬜ | |
| 13.9 | Kill app and reopen | Override resets. Auto-plan restored. (Expected — overrides are session-only.) | ⬜ | |

---

## 14. Edge Cases

| # | Test | Expected result | Status | Notes |
|---|------|----------------|--------|-------|
| 14.1 | Open app with **no internet connection** | App works fully offline. No crash or loading spinner. | ⬜ | |
| 14.2 | Open app offline after previous purchase | Still shows as premium (cached). | ⬜ | |
| 14.3 | Add 0 subjects → open Stats | Empty state shown. No crash. | ⬜ | |
| 14.4 | Subject with exam exactly today | Shown as "Exam today" in ExamCountdown. ExamCountdown shows red. | ⬜ | |
| 14.5 | Study exactly 1 minute (60 seconds) | Session saves. Not rejected. | ⬜ | |
| 14.6 | Study 59 seconds | Session rejected: "under 1 minute" alert. | ⬜ | |
| 14.7 | Reduce motion enabled (device accessibility) | No animations play. Bars and charts still show correctly. | ⬜ | |
| 14.8 | Very long subject name (60 chars) | Displayed without overflow. Truncated with ellipsis if needed. | ⬜ | |

---

## Sign-off

| Role | Name | Device | OS version | Date | Signed |
|------|------|--------|-----------|------|--------|
| Developer | | iPhone 15 / Pixel 8 | iOS 17 / Android 14 | | ⬜ |
| Beta tester 1 | | | | | ⬜ |
| Beta tester 2 | | | | | ⬜ |

**Release blocked until all critical items (sections 1-9) are ✅ PASS.**

Sections 10-14 must be ✅ or ⚠️ PARTIAL (no ❌ FAIL) before going live.
