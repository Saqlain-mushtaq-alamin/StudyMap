# Development Setup

## Prerequisites

- **Node.js** 18 or later
- **npm** (comes with Node)
- **Expo CLI**: `npm install -g expo-cli`
- For iOS: **Xcode** 15+ + CocoaPods
- For Android: **Android Studio** + Android SDK 34+
- For physical devices: **Expo Go** app (iOS/Android)

## Quick Start

```bash
# 1. Clone the repository
git clone <repo-url>
cd studymap

# 2. Install dependencies
npm install

# 3. Start the dev server
npx expo start
```

## Environment Setup

### iOS (macOS only)

```bash
# Install CocoaPods if not already installed
sudo gem install cocoapods

# Install iOS dependencies
cd ios && pod install && cd ..

# Run on iOS simulator
npx expo run:ios
```

### Android

```bash
# Ensure ANDROID_HOME is set in your shell profile
#通常: export ANDROID_HOME=$HOME/Library/Android/sdk (macOS)
# or: export ANDROID_HOME=$HOME/Android/Sdk (Linux)

# Run on Android emulator
npx expo run:android
```

### Web

```bash
npx expo start --web
```

## Project Configuration

### RevenueCat (Optional — for premium features)

Replace placeholder API keys in `src/constants/offerings.ts`:

```typescript
export const RC_CONFIG = {
  IOS_API_KEY:     'appl_YOUR_IOS_KEY',
  ANDROID_API_KEY: 'goog_YOUR_ANDROID_KEY',
  ENTITLEMENT_ID:  'premium',
  OFFERING_ID:     'default',
};
```

### Sentry (Optional — for error tracking)

Replace DSN in `src/app/_layout.tsx`:

```typescript
Sentry.init({
  dsn: 'https://YOUR_KEY@o0.ingest.sentry.io/0',
  tracesSampleRate: 0.2,
  debug: __DEV__,
  enabled: !__DEV__,
});
```

## Available Scripts

| Script | Description |
|---|---|
| `npm start` | Start Expo dev server |
| `npm run android` | Run on Android |
| `npm run ios` | Run on iOS |
| `npm run web` | Run on web |
| `npm test` | Run all tests |
| `npm run test:unit` | Unit tests only |
| `npm run test:integration` | Integration tests only |
| `npm run test:coverage` | Tests with coverage |
| `npm run lint` | Run ESLint |

## Database

The app uses **expo-sqlite** — a local SQLite database. No server required.

- Database file: `studymap_v1.db`
- Created automatically on first launch
- All tables created via `initDatabase()` in `src/db/schema.ts`
- Safe to call multiple times (uses `IF NOT EXISTS`)

### Resetting the Database

Use the "Clear all data" option in Settings, or delete the app from the simulator/device.

## Testing

Tests use **Jest** with `jest-expo` preset.

```bash
# Run all tests
npm test

# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Test Structure

```
test/
├── __tests__/
│   ├── unit/           # Pure function tests
│   │   ├── planner.test.ts
│   │   ├── readiness.test.ts
│   │   ├── streak.test.ts
│   │   └── ...
│   └── integration/    # DB + integration tests
├── jest.config.js      # Jest configuration
└── setup.js            # Test setup (mocks)
```

## Building for Production

### EAS Build (Recommended)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure

# Build for iOS
eas build --platform ios

# Build for Android
eas build --platform android
```

### Local Build

```bash
# iOS (requires Xcode)
npx expo run:ios --configuration Release

# Android (requires Android Studio)
npx expo run:android --variant release
```

## Troubleshooting

### Metro bundler issues

```bash
# Clear Metro cache
npx expo start --clear

# Reset npm cache
npm cache clean --force
npm install
```

### iOS build failures

```bash
cd ios
pod deintegrate
pod install
cd ..
npx expo run:ios
```

### Database migration

The app uses `CREATE TABLE IF NOT EXISTS` — adding new tables is safe. For schema changes to existing tables, you would need to add migration logic in `initDatabase()`.
