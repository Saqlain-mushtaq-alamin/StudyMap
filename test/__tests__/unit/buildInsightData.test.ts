// __tests__/unit/buildInsightData.test.ts
// Tests the buildInsightData function that assembles all insight data.

import { buildInsightData } from '../../utils/insights';

const mockHourly = jest.fn();
const mockDayOfWeek = jest.fn();
const mockLongest = jest.fn();
const mockStreak = jest.fn();

jest.mock('../../db/queries', () => ({
  getHourlyStudyTotals: (...args: any[]) => mockHourly(...args),
  getDayOfWeekTotals: (...args: any[]) => mockDayOfWeek(...args),
  getLongestStreak: (...args: any[]) => mockLongest(...args),
  getStreak: (...args: any[]) => mockStreak(...args),
}));

beforeEach(() => {
  mockHourly.mockReset();
  mockDayOfWeek.mockReset();
  mockLongest.mockReset();
  mockStreak.mockReset();
});

describe('buildInsightData', () => {
  it('✓ handles empty data gracefully', () => {
    mockHourly.mockReturnValue([]);
    mockDayOfWeek.mockReturnValue([]);
    mockLongest.mockReturnValue(0);
    mockStreak.mockReturnValue({ current_streak: 0 });

    const data = buildInsightData();
    expect(data.bestHour).toBeNull();
    expect(data.bestDayOfWeek).toBeNull();
    expect(data.bestHourLabel).toBe('No data yet');
    expect(data.bestDayLabel).toBe('No data yet');
    expect(data.longestStreak).toBe(0);
    expect(data.currentStreakVsBest).toBe('equal');
    expect(data.hourlyData).toEqual([]);
    expect(data.dayOfWeekData).toEqual([]);
  });

  it('✓ identifies correct best hour', () => {
    mockHourly.mockReturnValue([
      { hour: 9, total_minutes: 30 },
      { hour: 19, total_minutes: 90 },
      { hour: 14, total_minutes: 45 },
    ]);
    mockDayOfWeek.mockReturnValue([]);
    mockLongest.mockReturnValue(0);
    mockStreak.mockReturnValue({ current_streak: 0 });

    const data = buildInsightData();
    expect(data.bestHour).toBe(19);
    expect(data.bestHourLabel).toContain('7 PM');
  });

  it('✓ identifies correct best day of week', () => {
    mockHourly.mockReturnValue([]);
    mockDayOfWeek.mockReturnValue([
      { day_of_week: 1, label: 'Mon', total_minutes: 60 },
      { day_of_week: 3, label: 'Wed', total_minutes: 120 },
      { day_of_week: 5, label: 'Fri', total_minutes: 45 },
    ]);
    mockLongest.mockReturnValue(5);
    mockStreak.mockReturnValue({ current_streak: 3 });

    const data = buildInsightData();
    expect(data.bestDayOfWeek).toBe(3);
    expect(data.bestDayLabel).toBe('Wednesday');
  });

  it('✓ currentStreakVsBest is "equal" when streaks match', () => {
    mockHourly.mockReturnValue([]);
    mockDayOfWeek.mockReturnValue([]);
    mockLongest.mockReturnValue(10);
    mockStreak.mockReturnValue({ current_streak: 10 });

    expect(buildInsightData().currentStreakVsBest).toBe('equal');
  });

  it('✓ currentStreakVsBest is "below" when current is less', () => {
    mockHourly.mockReturnValue([]);
    mockDayOfWeek.mockReturnValue([]);
    mockLongest.mockReturnValue(10);
    mockStreak.mockReturnValue({ current_streak: 5 });

    expect(buildInsightData().currentStreakVsBest).toBe('below');
  });

  it('✓ currentStreakVsBest is "above" when current exceeds longest', () => {
    mockHourly.mockReturnValue([]);
    mockDayOfWeek.mockReturnValue([]);
    mockLongest.mockReturnValue(3);
    mockStreak.mockReturnValue({ current_streak: 5 });

    expect(buildInsightData().currentStreakVsBest).toBe('above');
  });

  it('✓ labels are correct for known hours', () => {
    mockHourly.mockReturnValue([
      { hour: 0, total_minutes: 10 },
      { hour: 12, total_minutes: 20 },
      { hour: 23, total_minutes: 30 },
    ]);
    mockDayOfWeek.mockReturnValue([]);
    mockLongest.mockReturnValue(0);
    mockStreak.mockReturnValue({ current_streak: 0 });

    const data = buildInsightData();
    expect(data.bestHour).toBe(23);
    expect(data.bestHourLabel).toBe('11 PM – 12 AM');
  });

  it('✓ labels are correct for known days', () => {
    mockHourly.mockReturnValue([]);
    mockDayOfWeek.mockReturnValue([
      { day_of_week: 0, label: 'Sun', total_minutes: 100 },
    ]);
    mockLongest.mockReturnValue(0);
    mockStreak.mockReturnValue({ current_streak: 0 });

    const data = buildInsightData();
    expect(data.bestDayLabel).toBe('Sunday');
  });
});
