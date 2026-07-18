// __tests__/setup.ts
// Global mocks applied before every test file.

// ─── Silence non-critical logs in tests ────────────────────────────────────────
global.console.warn  = jest.fn();
global.console.error = jest.fn();

// ─── Mock expo-sqlite (DB tests use in-memory DB directly) ────────────────────
jest.mock('expo-sqlite', () => ({
  openDatabaseSync: jest.fn(() => ({
    execSync:    jest.fn(),
    runSync:     jest.fn(() => ({ lastInsertRowId: 1, changes: 1 })),
    getFirstSync: jest.fn(() => null),
    getAllSync:   jest.fn(() => []),
  })),
}));

// ─── Mock expo-keep-awake ─────────────────────────────────────────────────────
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn().mockResolvedValue(undefined),
  deactivateKeepAwake:    jest.fn(),
}));

// ─── Mock expo-notifications ──────────────────────────────────────────────────
jest.mock('expo-notifications', () => ({
  getPermissionsAsync:                 jest.fn().mockResolvedValue({ status: 'granted' }),
  requestPermissionsAsync:             jest.fn().mockResolvedValue({ status: 'granted' }),
  scheduleNotificationAsync:           jest.fn().mockResolvedValue('notification-id'),
  cancelAllScheduledNotificationsAsync:jest.fn().mockResolvedValue(undefined),
  setNotificationHandler:              jest.fn(),
  SchedulableTriggerInputTypes:        { DAILY: 'daily' },
}));

// ─── Mock react-native-purchases ─────────────────────────────────────────────
jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    setLogLevel:        jest.fn(),
    configure:          jest.fn(),
    getCustomerInfo:    jest.fn().mockResolvedValue({ entitlements: { active: {} } }),
    getOfferings:       jest.fn().mockResolvedValue({ current: null }),
    purchasePackage:    jest.fn(),
    restorePurchases:   jest.fn(),
  },
  LOG_LEVEL: { DEBUG: 'DEBUG' },
}));

// ─── Mock expo-constants ────────────────────────────────────────────────────
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    executionEnvironment: 'storeClient',
  },
}));

// ─── Mock expo-modules-core ─────────────────────────────────────────────────
jest.mock('expo-modules-core', () => ({
  __esModule: true,
  default: {
    Platform: {
      OS: 'ios',
      select: jest.fn((obj: any) => obj.ios ?? obj.default),
    },
  },
  Platform: {
    OS: 'ios',
    select: jest.fn((obj: any) => obj.ios ?? obj.default),
  },
}));

// ─── Mock react-native AccessibilityInfo ─────────────────────────────────────
jest.mock('react-native/Libraries/Utilities/Platform', () => ({
  OS: 'ios',
  select: jest.fn(obj => obj.ios ?? obj.default),
}));

// ─── Mock @sentry/react-native ───────────────────────────────────────────────
jest.mock('@sentry/react-native', () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    wrap: jest.fn((component: any) => component),
    captureException: jest.fn(),
    setContext: jest.fn(),
  },
}));

// ─── Mock expo-store-review ──────────────────────────────────────────────────
jest.mock('expo-store-review', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  requestReview:    jest.fn().mockResolvedValue(undefined),
}));
