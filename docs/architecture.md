# Architecture Overview

## Application Layers

```
┌─────────────────────────────────────────────────────┐
│                    UI Layer                          │
│  app/ (screens) + components/ (reusable widgets)    │
├─────────────────────────────────────────────────────┤
│                  State Layer                        │
│  React state + hooks/ (usePremium, useFocusGuard)   │
├─────────────────────────────────────────────────────┤
│                  Logic Layer                        │
│  utils/ (planner, readiness, streak, insights)      │
├─────────────────────────────────────────────────────┤
│                  Data Layer                         │
│  db/schema.ts + db/queries.ts (SQLite)              │
├─────────────────────────────────────────────────────┤
│                  Platform Layer                     │
│  expo-notifications, expo-keep-awake, RevenueCat    │
└─────────────────────────────────────────────────────┘
```

## Routing (Expo Router v6)

File-based routing. Every `.tsx` file in `src/app/` becomes a route.

| File | Route | Type |
|---|---|---|
| `app/(tabs)/index.tsx` | `/` (Today) | Tab |
| `app/(tabs)/exams.tsx` | `/exams` | Tab |
| `app/(tabs)/stats.tsx` | `/stats` | Tab |
| `app/session.tsx` | `/session` | Full-screen modal |
| `app/session-end.tsx` | `/session-end` | Full-screen modal |
| `app/settings.tsx` | `/settings` | Stack screen |
| `app/focus-guard-setup.tsx` | `/focus-guard-setup` | Stack screen |
| `app/add-subject.tsx` | `/add-subject` | Modal |
| `app/subject/[id].tsx` | `/subject/:id` | Stack screen |
| `app/onboarding.tsx` | `/onboarding` | Stack (no gesture) |
| `app/paywall.tsx` | `/paywall` | Modal |
| `app/archive.tsx` | `/archive` | Stack screen |

## App Launch Flow

```
_layout.tsx useEffect
  ├── 1. initialisePurchases()         (RevenueCat, async background)
  ├── 2. configureNotificationHandler() (foreground notification display)
  ├── 3. initDatabase()                 (SQLite tables, safe to call multiple times)
  ├── 4. checkAndDecayStreak()          (decay if day missed without rest)
  ├── 5. Check onboarding status
  │     ├── has_completed_onboarding === '0' → /onboarding
  │     └── else → refreshNotificationContent() + refreshPremiumStatus()
  └── 6. Render Stack navigator
```

## Session Flow

```
Today Screen → Tap Subject Card → /session
  │
  ├── Timer starts (standard or Pomodoro)
  ├── Keep-awake activated
  ├── useFocusGuard hook watches AppState
  │     └── Background > 10s → log event → on return → show prompt
  │
  ├── User taps "Stop & Save"
  │     └── Navigate to /session-end with params
  │
  └── /session-end
        ├── Save session to DB
        ├── Attach distraction events (if any)
        ├── Update streak
        ├── Calculate readiness
        ├── Check milestone
        ├── Maybe request rating
        └── Show summary + note input
```

## Database Strategy

Single SQLite database (`studymap_v1.db`) with all tables created via `execSync` in `initDatabase()`. All queries live in `db/queries.ts` — no other file is allowed to contain SQL.

Key patterns:
- **Key-value tables** (`preferences`, `app_state`, `purchase_cache`) for settings
- **Relational tables** (`subjects`, `sessions`) with foreign keys + cascade delete
- **Archive tables** for premium exam cycle snapshots

## Monetization Architecture

```
RevenueCat SDK
  ├── initialisePurchases()     — called on app start (background)
  ├── refreshPremiumStatus()    — async cache update
  ├── usePremium() hook         — provides { isPremium, isLoading, offering }
  └── restorePurchases()        — manual restore flow

Free tier: 5 active subjects
Premium ($2.99 lifetime): Unlimited + Heatmap + Insights + Archive + Custom Plan
```

## Error Handling

- **DB errors**: Logged to console, never shown to user (non-critical)
- **Notification failures**: Silent — reminder failure should not interrupt study
- **Focus Guard logging**: Wrapped in try/catch — never disrupts the timer
- **Sentry**: Catches unhandled errors in production (sampled at 20%)

## File Conventions

| Directory | Purpose | Rules |
|---|---|---|
| `app/` | Screens only | One component per file, default export |
| `components/` | Reusable UI | Named exports, pure presentational |
| `constants/` | Static config | No side effects |
| `hooks/` | React hooks | Must clean up subscriptions |
| `db/` | Database | Only `queries.ts` contains SQL |
| `utils/` | Pure functions | No React dependencies |
| `types/` | TypeScript types | Interfaces + re-exports |
