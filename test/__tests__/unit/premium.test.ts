// __tests__/unit/premium.test.ts
// Tests RevenueCat integration layer — all network calls are mocked.

import { isPremiumCached, refreshPremiumStatus, purchasePackage, restorePurchases } from '../../utils/premium';
import Purchases from 'react-native-purchases';

// ─── Mocks ────────────────────────────────────────────────────────────────────
const mockGetCached = jest.fn<boolean, []>();
const mockSetCached = jest.fn();

jest.mock('../../db/queries', () => ({
  getCachedPremiumStatus: () => mockGetCached(),
  setCachedPremiumStatus: (...args: any[]) => mockSetCached(...args),
}));

jest.mock('../../constants/offerings', () => ({
  RC_CONFIG: {
    IOS_API_KEY:     'test-ios-key',
    ANDROID_API_KEY: 'test-android-key',
    ENTITLEMENT_ID:  'premium',
  },
}));

const mockPurchases = Purchases as jest.Mocked<typeof Purchases>;

beforeEach(() => {
  mockGetCached.mockReset();
  mockSetCached.mockReset();
  (mockPurchases as any).getCustomerInfo  = jest.fn();
  (mockPurchases as any).getOfferings     = jest.fn();
  (mockPurchases as any).purchasePackage  = jest.fn();
  (mockPurchases as any).restorePurchases = jest.fn();
});

// ─── isPremiumCached ──────────────────────────────────────────────────────────
describe('isPremiumCached', () => {
  it('✓ returns true when cache says premium', () => {
    mockGetCached.mockReturnValue(true);
    expect(isPremiumCached()).toBe(true);
  });

  it('✓ returns false when cache says not premium', () => {
    mockGetCached.mockReturnValue(false);
    expect(isPremiumCached()).toBe(false);
  });

  it('✓ returns false (not true) when DB throws', () => {
    mockGetCached.mockImplementation(() => { throw new Error('DB error'); });
    expect(isPremiumCached()).toBe(false);
  });
});

// ─── refreshPremiumStatus ─────────────────────────────────────────────────────
describe('refreshPremiumStatus', () => {
  it('✓ returns true and caches true when entitlement is active', async () => {
    (Purchases as any).getCustomerInfo = jest.fn().mockResolvedValue({
      entitlements: { active: { premium: { isActive: true } } },
    });
    const result = await refreshPremiumStatus();
    expect(result).toBe(true);
    expect(mockSetCached).toHaveBeenCalledWith(true);
  });

  it('✓ returns false and caches false when no entitlement', async () => {
    (Purchases as any).getCustomerInfo = jest.fn().mockResolvedValue({
      entitlements: { active: {} },
    });
    const result = await refreshPremiumStatus();
    expect(result).toBe(false);
    expect(mockSetCached).toHaveBeenCalledWith(false);
  });

  it('✓ falls back to cached value when network call throws', async () => {
    (Purchases as any).getCustomerInfo = jest.fn().mockRejectedValue(new Error('Network error'));
    mockGetCached.mockReturnValue(true); // user was previously premium
    const result = await refreshPremiumStatus();
    // Must NOT flip to false on network error
    expect(result).toBe(true);
    expect(mockSetCached).not.toHaveBeenCalled();
  });
});

// ─── purchasePackage ─────────────────────────────────────────────────────────
describe('purchasePackage', () => {
  const mockPkg = {
    identifier:  '$rc_lifetime',
    packageType: 'LIFETIME',
    product: {
      identifier:   'com.test.premium',
      title:        'StudyMap Premium',
      description:  'One-time unlock',
      price:        2.99,
      priceString:  '$2.99',
      currencyCode: 'USD',
    },
  };

  it('✓ returns { success: true } on successful purchase', async () => {
    (Purchases as any).getOfferings = jest.fn().mockResolvedValue({
      current: { availablePackages: [{ identifier: '$rc_lifetime', product: {} }] },
    });
    (Purchases as any).purchasePackage = jest.fn().mockResolvedValue({});
    (Purchases as any).getCustomerInfo = jest.fn().mockResolvedValue({
      entitlements: { active: { premium: {} } },
    });

    const result = await purchasePackage(mockPkg);
    expect(result.success).toBe(true);
  });

  it('✓ returns { success: false, cancelled: true } when user cancels', async () => {
    (Purchases as any).getOfferings = jest.fn().mockResolvedValue({
      current: { availablePackages: [{ identifier: '$rc_lifetime' }] },
    });
    (Purchases as any).purchasePackage = jest.fn().mockRejectedValue({
      userCancelled: true,
      message: 'User cancelled',
    });

    const result = await purchasePackage(mockPkg);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.cancelled).toBe(true);
  });

  it('✓ returns { success: false, cancelled: false } on real error', async () => {
    (Purchases as any).getOfferings = jest.fn().mockResolvedValue({
      current: { availablePackages: [{ identifier: '$rc_lifetime' }] },
    });
    (Purchases as any).purchasePackage = jest.fn().mockRejectedValue({
      userCancelled: false,
      message: 'Payment failed',
    });

    const result = await purchasePackage(mockPkg);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.cancelled).toBe(false);
      expect(result.error).toBe('Payment failed');
    }
  });

  it('✓ returns error when package not found in offering', async () => {
    (Purchases as any).getOfferings = jest.fn().mockResolvedValue({
      current: { availablePackages: [] }, // empty — package not found
    });
    const result = await purchasePackage(mockPkg);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toContain('not found');
  });
});

// ─── restorePurchases ─────────────────────────────────────────────────────────
describe('restorePurchases', () => {
  it('✓ returns { success: true, isPremium: true } when entitlement restored', async () => {
    (Purchases as any).restorePurchases = jest.fn().mockResolvedValue({
      entitlements: { active: { premium: {} } },
    });
    const result = await restorePurchases();
    expect(result.success).toBe(true);
    if (result.success) expect(result.isPremium).toBe(true);
  });

  it('✓ returns { success: true, isPremium: false } when nothing to restore', async () => {
    (Purchases as any).restorePurchases = jest.fn().mockResolvedValue({
      entitlements: { active: {} },
    });
    const result = await restorePurchases();
    expect(result.success).toBe(true);
    if (result.success) expect(result.isPremium).toBe(false);
  });

  it('✓ returns { success: false } when network call throws', async () => {
    (Purchases as any).restorePurchases = jest.fn().mockRejectedValue(new Error('Network error'));
    const result = await restorePurchases();
    expect(result.success).toBe(false);
  });
});
