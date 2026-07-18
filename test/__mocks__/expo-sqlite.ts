// __mocks__/expo-sqlite.ts
// Prevents unit tests from touching a real SQLite instance.

export const openDatabaseSync = jest.fn(() => ({
  execSync: jest.fn(),
  runSync: jest.fn(() => ({ lastInsertRowId: 1, changes: 1 })),
  getAllSync: jest.fn(() => []),
  getFirstSync: jest.fn(() => null),
  withTransactionSync: jest.fn((fn: () => void) => fn()),
}));
