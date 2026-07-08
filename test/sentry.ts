// sentry.ts — 🆕 New file
// Crash reporting setup. Import this file ONCE at the top of app/_layout.tsx.
//
// SETUP STEPS (do these before your first TestFlight / Play Internal build):
//
// Step 1 — Install Sentry:
//   npx expo install @sentry/react-native
//
// Step 2 — Create your project at https://sentry.io
//   → New Project → React Native
//   → Copy your DSN key
//
// Step 3 — Paste your DSN below (replace the placeholder)
//
// Step 4 — Add to app/_layout.tsx (FIRST LINE before all other imports):
//   import './sentry';
//
// Step 5 — (Optional) Add to eas.json for automatic source map upload:
//   "hooks": {
//     "post-build": ["node_modules/@sentry/react-native/scripts/upload-sourcemaps.js"]
//   }
//
// That's it. Every unhandled exception now appears in your Sentry dashboard
// at https://sentry.io with a full stack trace and device context.

import * as Sentry from '@sentry/react-native';

Sentry.init({
  // ⚠️  Replace this with your real DSN from sentry.io → Project Settings → Client Keys
  dsn: 'https://REPLACE_WITH_YOUR_KEY@o0.ingest.sentry.io/0',

  // How many events to capture (1.0 = 100%). Lower in production if you hit limits.
  tracesSampleRate: 1.0,

  // Tag every error with the release version.
  // Expo automatically sets this from app.json's `version` + `buildNumber`.
  // You don't need to set it manually.

  // Enable in development so you can verify Sentry is working.
  // In production, errors are always captured.
  enabled: true,

  // ─── Sentry free tier ───────────────────────────────────────────────────────
  // Free tier = 5,000 errors per month.
  // A new app with <1,000 users will comfortably stay under this limit.
  // If you start seeing errors in volume, add a `beforeSend` filter to
  // suppress known non-critical errors:
  //
  // beforeSend(event) {
  //   if (event.message?.includes('Network request failed')) return null;
  //   return event;
  // },
});

// ─── Manual error reporting helper ────────────────────────────────────────────
// Use this in catch blocks where you want to log an error but not crash:
//
// import { captureError } from './sentry';
// captureError(error, { context: 'session-end', subjectId: '42' });

export function captureError(error: unknown, context?: Record<string, string>): void {
  try {
    if (context) {
      Sentry.setContext('debug', context);
    }
    Sentry.captureException(error);
  } catch {
    // Sentry itself must never cause a crash
  }
}
