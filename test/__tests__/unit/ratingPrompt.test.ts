// __tests__/unit/ratingPrompt.test.ts
// Tests the in-app rating prompt logic.

import { maybeRequestRating } from '../../utils/ratingPrompt';

const mockGetAppState = jest.fn();
const mockSetAppState = jest.fn();
const mockGetTotalSessionCount = jest.fn();
const mockIsAvailable = jest.fn();
const mockRequestReview = jest.fn();

jest.mock('../../db/queries', () => ({
  getAppState: (...args: any[]) => mockGetAppState(...args),
  setAppState: (...args: any[]) => mockSetAppState(...args),
  getTotalSessionCount: (...args: any[]) => mockGetTotalSessionCount(...args),
}));

jest.mock('expo-store-review', () => ({
  isAvailableAsync: (...args: any[]) => mockIsAvailable(...args),
  requestReview: (...args: any[]) => mockRequestReview(...args),
}));

beforeEach(() => {
  mockGetAppState.mockReset();
  mockSetAppState.mockReset();
  mockGetTotalSessionCount.mockReset();
  mockIsAvailable.mockReset();
  mockRequestReview.mockReset();
  mockGetTotalSessionCount.mockReturnValue(10);
  mockIsAvailable.mockResolvedValue(true);
  mockRequestReview.mockResolvedValue(undefined);
});

describe('maybeRequestRating', () => {
  it('✓ does nothing when readiness < 60', async () => {
    await maybeRequestRating(50, 5);
    expect(mockRequestReview).not.toHaveBeenCalled();
  });

  it('✓ does nothing when streak < 3', async () => {
    await maybeRequestRating(80, 2);
    expect(mockRequestReview).not.toHaveBeenCalled();
  });

  it('✓ does nothing when total sessions < 5', async () => {
    mockGetTotalSessionCount.mockReturnValue(3);
    await maybeRequestRating(80, 5);
    expect(mockRequestReview).not.toHaveBeenCalled();
  });

  it('✓ does nothing when last prompted < 60 days ago', async () => {
    const today = new Date().toISOString().split('T')[0];
    mockGetAppState.mockReturnValue(today);
    await maybeRequestRating(80, 5);
    expect(mockRequestReview).not.toHaveBeenCalled();
  });

  it('✓ shows review when all conditions met and no previous prompt', async () => {
    mockGetAppState.mockReturnValue(null);
    await maybeRequestRating(80, 5);
    expect(mockRequestReview).toHaveBeenCalled();
    expect(mockSetAppState).toHaveBeenCalledWith(
      'last_rating_prompt_date',
      expect.any(String)
    );
  });

  it('✓ shows review when last prompted > 60 days ago', async () => {
    const oldDate = new Date();
    oldDate.setDate(oldDate.getDate() - 61);
    mockGetAppState.mockReturnValue(oldDate.toISOString().split('T')[0]);
    await maybeRequestRating(80, 5);
    expect(mockRequestReview).toHaveBeenCalled();
  });

  it('✓ does nothing when store review is not available', async () => {
    mockGetAppState.mockReturnValue(null);
    mockIsAvailable.mockResolvedValue(false);
    await maybeRequestRating(80, 5);
    expect(mockRequestReview).not.toHaveBeenCalled();
  });

  it('✓ does nothing when readiness is exactly 60 but streak is 2', async () => {
    await maybeRequestRating(60, 2);
    expect(mockRequestReview).not.toHaveBeenCalled();
  });

  it('✓ works when readiness is exactly 60 and streak is 3', async () => {
    mockGetAppState.mockReturnValue(null);
    await maybeRequestRating(60, 3);
    expect(mockRequestReview).toHaveBeenCalled();
  });
});
