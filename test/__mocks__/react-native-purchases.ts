// __mocks__/react-native-purchases.ts

const Purchases = {
  configure: jest.fn(),
  setLogLevel: jest.fn(),
  getCustomerInfo: jest.fn().mockResolvedValue({ entitlements: { active: {} } }),
  getOfferings: jest.fn().mockResolvedValue({ current: null }),
  purchasePackage: jest.fn(),
  restorePurchases: jest.fn(),
};
export default Purchases;
export const LOG_LEVEL = { DEBUG: 'DEBUG', INFO: 'INFO' };
