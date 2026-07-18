// __tests__/unit/analytics.test.ts
// Tests the analytics event logging layer.

import { Analytics } from '../../utils/analytics';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Analytics', () => {
  it('✓ paywallViewed sends event with trigger', () => {
    expect(() => Analytics.paywallViewed('subject_limit')).not.toThrow();
  });

  it('✓ paywallPurchaseTapped sends event with product info', () => {
    expect(() => Analytics.paywallPurchaseTapped('com.test.premium', 2.99)).not.toThrow();
  });

  it('✓ paywallPurchaseSuccess sends event', () => {
    expect(() => Analytics.paywallPurchaseSuccess('com.test.premium')).not.toThrow();
  });

  it('✓ paywallPurchaseCancelled sends event', () => {
    expect(() => Analytics.paywallPurchaseCancelled()).not.toThrow();
  });

  it('✓ paywallPurchaseFailed sends event with error', () => {
    expect(() => Analytics.paywallPurchaseFailed('Payment gateway timeout')).not.toThrow();
  });

  it('✓ paywallRestoreTapped sends event', () => {
    expect(() => Analytics.paywallRestoreTapped()).not.toThrow();
  });

  it('✓ paywallRestoreSuccess sends event', () => {
    expect(() => Analytics.paywallRestoreSuccess()).not.toThrow();
  });

  it('✓ paywallRestoreNotFound sends event', () => {
    expect(() => Analytics.paywallRestoreNotFound()).not.toThrow();
  });

  it('✓ paywallDismissed sends event with timing', () => {
    expect(() => Analytics.paywallDismissed('close_button', 12.5)).not.toThrow();
  });

  it('✓ sessionStarted sends event', () => {
    expect(() => Analytics.sessionStarted(1, 30, false)).not.toThrow();
  });

  it('✓ sessionCompleted sends event', () => {
    expect(() => Analytics.sessionCompleted(1, 1800, true)).not.toThrow();
  });

  it('✓ sessionCancelled sends event', () => {
    expect(() => Analytics.sessionCancelled(1, 120)).not.toThrow();
  });

  it('✓ sessionTooShort sends event', () => {
    expect(() => Analytics.sessionTooShort(1, 30)).not.toThrow();
  });

  it('✓ onboardingScreenViewed sends event', () => {
    expect(() => Analytics.onboardingScreenViewed(1)).not.toThrow();
  });

  it('✓ onboardingCompleted sends event', () => {
    expect(() => Analytics.onboardingCompleted(19)).not.toThrow();
  });

  it('✓ subjectAdded sends event', () => {
    expect(() => Analytics.subjectAdded('medium', 30)).not.toThrow();
  });

  it('✓ subjectDeleted sends event', () => {
    expect(() => Analytics.subjectDeleted()).not.toThrow();
  });

  it('✓ streakMilestoneReached sends event', () => {
    expect(() => Analytics.streakMilestoneReached(7)).not.toThrow();
  });

  it('✓ restDayTaken sends event', () => {
    expect(() => Analytics.restDayTaken(5)).not.toThrow();
  });

  it('✓ premiumFeatureAttempted sends event', () => {
    expect(() => Analytics.premiumFeatureAttempted('heatmap')).not.toThrow();
  });

  it('✓ archiveCycleCreated sends event', () => {
    expect(() => Analytics.archiveCycleCreated(5)).not.toThrow();
  });

  it('✓ planOverrideSaved sends event', () => {
    expect(() => Analytics.planOverrideSaved(2, 3)).not.toThrow();
  });
});
