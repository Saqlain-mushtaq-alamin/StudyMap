// __tests__/unit/streak.test.ts
// Tests streak update, decay, rest day, and milestone logic.

import { updateStreakAfterSession, checkAndDecayStreak, useRestDay, checkForMilestone } from '../../utils/streak';

// ─── Mocks ────────────────────────────────────────────────────────────────────
const mockGetStreak   = jest.fn();
const mockUpdateStreak = jest.fn();
const mockHasMilestone = jest.fn();
const mockMarkMilestone = jest.fn();

jest.mock('../../db/queries', () => ({
  getStreak:             (...args: any[]) => mockGetStreak(...args),
  updateStreak:          (...args: any[]) => mockUpdateStreak(...args),
  hasMilestoneBeenShown: (...args: any[]) => mockHasMilestone(...args),
  markMilestoneShown:    (...args: any[]) => mockMarkMilestone(...args),
}));

jest.mock('../../constants/streakMilestones', () => ({
  STREAK_MILESTONES: [
    { day: 3,  emoji: '🌱', title: '3-Day Streak!',  message: 'Three days in.' },
    { day: 7,  emoji: '🔥', title: 'One Full Week!',  message: 'Seven days.' },
    { day: 30, emoji: '🌟', title: 'One Month!',      message: 'Thirty days.' },
  ],
}));

function todayStr()     { return new Date().toISOString().split('T')[0]; }
function yesterdayStr() { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().split('T')[0]; }
function twoDaysAgo()   { const d = new Date(); d.setDate(d.getDate() - 2); return d.toISOString().split('T')[0]; }
function mondayOfWeek() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}

beforeEach(() => {
  mockGetStreak.mockReset();
  mockUpdateStreak.mockReset();
  mockHasMilestone.mockReset();
  mockMarkMilestone.mockReset();
});

// ─── updateStreakAfterSession ─────────────────────────────────────────────────
describe('updateStreakAfterSession', () => {
  it('✓ increments streak when last study was yesterday', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 5, last_study_date: yesterdayStr(),
      rest_days_used_this_week: 0, week_start_date: null,
    });
    updateStreakAfterSession();
    expect(mockUpdateStreak).toHaveBeenCalledWith(expect.objectContaining({
      current_streak: 6,
      last_study_date: todayStr(),
    }));
  });

  it('✓ resets streak to 1 when last study was 2+ days ago', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 10, last_study_date: twoDaysAgo(),
      rest_days_used_this_week: 0, week_start_date: null,
    });
    updateStreakAfterSession();
    expect(mockUpdateStreak).toHaveBeenCalledWith(expect.objectContaining({
      current_streak: 1,
    }));
  });

  it('✓ does NOT update if already studied today (idempotent)', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 5, last_study_date: todayStr(),
      rest_days_used_this_week: 0, week_start_date: null,
    });
    updateStreakAfterSession();
    expect(mockUpdateStreak).not.toHaveBeenCalled();
  });

  it('✓ starts streak at 1 for brand new user (null last_study_date)', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 0, last_study_date: null,
      rest_days_used_this_week: 0, week_start_date: null,
    });
    updateStreakAfterSession();
    expect(mockUpdateStreak).toHaveBeenCalledWith(expect.objectContaining({
      current_streak: 1,
    }));
  });
});

// ─── checkAndDecayStreak ──────────────────────────────────────────────────────
describe('checkAndDecayStreak', () => {
  it('✓ resets streak to 0 when last study was 2+ days ago', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 8, last_study_date: twoDaysAgo(),
      rest_days_used_this_week: 0, week_start_date: null,
    });
    checkAndDecayStreak();
    expect(mockUpdateStreak).toHaveBeenCalledWith({ current_streak: 0 });
  });

  it('✓ does NOT decay when studied today', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 3, last_study_date: todayStr(),
      rest_days_used_this_week: 0, week_start_date: null,
    });
    checkAndDecayStreak();
    expect(mockUpdateStreak).not.toHaveBeenCalled();
  });

  it('✓ does NOT decay when studied yesterday (still alive)', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 3, last_study_date: yesterdayStr(),
      rest_days_used_this_week: 0, week_start_date: null,
    });
    checkAndDecayStreak();
    expect(mockUpdateStreak).not.toHaveBeenCalled();
  });

  it('✓ does nothing when never studied (null last_study_date)', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 0, last_study_date: null,
      rest_days_used_this_week: 0, week_start_date: null,
    });
    checkAndDecayStreak();
    expect(mockUpdateStreak).not.toHaveBeenCalled();
  });
});

// ─── useRestDay ───────────────────────────────────────────────────────────────
describe('useRestDay', () => {
  it('✓ succeeds and preserves streak when studied yesterday', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 5, last_study_date: yesterdayStr(),
      rest_days_used_this_week: 0, week_start_date: mondayOfWeek(),
    });
    const result = useRestDay();
    expect(result.success).toBe(true);
    expect(mockUpdateStreak).toHaveBeenCalledWith(expect.objectContaining({
      last_study_date: todayStr(),
      rest_days_used_this_week: 1,
    }));
  });

  it('✓ blocked when rest day already used this week', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 5, last_study_date: yesterdayStr(),
      rest_days_used_this_week: 1, week_start_date: mondayOfWeek(),
    });
    const result = useRestDay();
    expect(result.success).toBe(false);
    expect(mockUpdateStreak).not.toHaveBeenCalled();
  });

  it('✓ blocked when already studied today (no rest day needed)', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 3, last_study_date: todayStr(),
      rest_days_used_this_week: 0, week_start_date: mondayOfWeek(),
    });
    const result = useRestDay();
    expect(result.success).toBe(false);
  });

  it('✓ result has a human-readable message', () => {
    mockGetStreak.mockReturnValue({
      id: 1, current_streak: 3, last_study_date: yesterdayStr(),
      rest_days_used_this_week: 0, week_start_date: mondayOfWeek(),
    });
    const result = useRestDay();
    expect(typeof result.message).toBe('string');
    expect(result.message.length).toBeGreaterThan(5);
  });
});

// ─── checkForMilestone ────────────────────────────────────────────────────────
describe('checkForMilestone', () => {
  it('✓ returns milestone object when streak hits a milestone day', () => {
    mockHasMilestone.mockReturnValue(false);
    const result = checkForMilestone(7);
    expect(result).not.toBeNull();
    expect(result?.day).toBe(7);
    expect(result?.emoji).toBe('🔥');
  });

  it('✓ returns null for non-milestone streak days', () => {
    mockHasMilestone.mockReturnValue(false);
    expect(checkForMilestone(4)).toBeNull();
    expect(checkForMilestone(8)).toBeNull();
    expect(checkForMilestone(15)).toBeNull();
  });

  it('✓ returns null if milestone already shown (no repeat)', () => {
    mockHasMilestone.mockReturnValue(true); // already shown
    expect(checkForMilestone(7)).toBeNull();
  });

  it('✓ marks milestone as shown after returning it', () => {
    mockHasMilestone.mockReturnValue(false);
    checkForMilestone(3);
    expect(mockMarkMilestone).toHaveBeenCalledWith(3);
  });

  it('✓ does NOT mark milestone if returning null (non-milestone day)', () => {
    mockHasMilestone.mockReturnValue(false);
    checkForMilestone(10); // not a milestone
    expect(mockMarkMilestone).not.toHaveBeenCalled();
  });
});
