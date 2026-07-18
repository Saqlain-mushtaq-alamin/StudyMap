// __mocks__/@sentry/react-native.ts

const Sentry = {
  init: jest.fn(),
  wrap: jest.fn((component: any) => component),
  captureException: jest.fn(),
  setContext: jest.fn(),
};
export default Sentry;
