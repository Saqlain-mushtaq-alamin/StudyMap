// jest.config.js
module.exports = {
  rootDir: '..',
  preset: 'jest-expo',
  testMatch: [
    '<rootDir>/test/__tests__/unit/**/*.test.ts',
    '<rootDir>/test/__tests__/unit/**/*.test.tsx',
    '<rootDir>/test/__tests__/integration/**/*.test.ts',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)',
  ],
  moduleNameMapper: {
    '^\\.\\./\\.\\./utils/(.*)$': '<rootDir>/src/utils/$1',
    '^\\.\\./\\.\\./db/(.*)$': '<rootDir>/src/db/$1',
    '^\\.\\./\\.\\./types$': '<rootDir>/src/types',
    '^\\.\\./\\.\\./constants/(.*)$': '<rootDir>/src/constants/$1',
  },
  setupFiles: ['<rootDir>/test/__tests__/setup.ts'],
  collectCoverageFrom: [
    'src/utils/**/*.ts',
    'src/db/queries.ts',
    'src/constants/**/*.ts',
    '!**/*.d.ts',
  ],
  coverageThreshold: {
    global: {
      branches:   70,
      functions:  80,
      lines:      80,
      statements: 80,
    },
  },
};
