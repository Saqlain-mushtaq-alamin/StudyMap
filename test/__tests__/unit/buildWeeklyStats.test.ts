// __tests__/unit/buildWeeklyStats.test.ts
// Tests the buildWeeklyStats function.

import { buildWeeklyStats } from '../../utils/weeklyStats';

const mockWeeklyTotals = jest.fn();
const mockAllTime = jest.fn();
const mockSessionCount = jest.fn();
const mockBestWeek = jest.fn();
const mockPerSubject = jest.fn();
const mockActiveSubjects = jest.fn();

jest.mock('../../db/queries', () => ({
  getWeeklyTotals: (...args: any[]) => mockWeeklyTotals(...args),
  getAllTimeStudySeconds: (...args: any[]) => mockAllTime(...args),
  getTotalSessionCount: (...args: any[]) => mockSessionCount(...args),
  getBestWeekSeconds: (...args: any[]) => mockBestWeek(...args),
  getPerSubjectWeeklySeconds: (...args: any[]) => mockPerSubject(...args),
  getActiveSubjects: (...args: any[]) => mockActiveSubjects(...args),
}));

beforeEach(() => {
  mockWeeklyTotals.mockReturnValue([]);
  mockAllTime.mockReturnValue(0);
  mockSessionCount.mockReturnValue(0);
  mockBestWeek.mockReturnValue(0);
  mockPerSubject.mockReturnValue([]);
  mockActiveSubjects.mockReturnValue([]);
});

describe('buildWeeklyStats', () => {
  it('✓ returns correct structure with empty data', () => {
    const stats = buildWeeklyStats(0);
    expect(stats.bars).toHaveLength(7);
    expect(stats.totalMinutesThisWeek).toBe(0);
    expect(stats.totalMinutesAllTime).toBe(0);
    expect(stats.totalSessionsAllTime).toBe(0);
    expect(stats.bestWeekMinutes).toBe(0);
    expect(stats.perSubject).toEqual([]);
  });

  it('✓ calculates totalMinutesThisWeek from bars', () => {
    // Use actual dates within the current week (Mon-Sun)
    const today = new Date();
    const day = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - day + (day === 0 ? -6 : 1));
    const tuesday = new Date(monday);
    tuesday.setDate(monday.getDate() + 1);

    const monStr = monday.toISOString().split('T')[0];
    const tueStr = tuesday.toISOString().split('T')[0];

    mockWeeklyTotals.mockReturnValue([
      { date: monStr, total_seconds: 1800 },
      { date: tueStr, total_seconds: 3600 },
    ]);
    const stats = buildWeeklyStats(0);
    expect(stats.totalMinutesThisWeek).toBe(90); // (1800 + 3600) / 60
  });

  it('✓ converts allTimeStudySeconds to minutes', () => {
    mockAllTime.mockReturnValue(7200); // 2 hours
    const stats = buildWeeklyStats(0);
    expect(stats.totalMinutesAllTime).toBe(120);
  });

  it('✓ passes through totalSessionsAllTime', () => {
    mockSessionCount.mockReturnValue(42);
    const stats = buildWeeklyStats(0);
    expect(stats.totalSessionsAllTime).toBe(42);
  });

  it('✓ converts bestWeekSeconds to minutes', () => {
    mockBestWeek.mockReturnValue(5400); // 90 min
    const stats = buildWeeklyStats(0);
    expect(stats.bestWeekMinutes).toBe(90);
  });

  it('✓ maps perSubject data with colors', () => {
    mockActiveSubjects.mockReturnValue([
      { id: 1, color: '#FF0000' },
      { id: 2, color: '#00FF00' },
    ]);
    mockPerSubject.mockReturnValue([
      { subject_id: 1, subject_name: 'Math', total_seconds: 1800 },
      { subject_id: 2, subject_name: 'Science', total_seconds: 900 },
    ]);
    const stats = buildWeeklyStats(0);
    expect(stats.perSubject).toHaveLength(2);
    expect(stats.perSubject[0].color).toBe('#FF0000');
    expect(stats.perSubject[0].totalMinutesThisWeek).toBe(30);
    expect(stats.perSubject[1].color).toBe('#00FF00');
    expect(stats.perSubject[1].totalMinutesThisWeek).toBe(15);
  });

  it('✓ uses default color when subject not found', () => {
    mockActiveSubjects.mockReturnValue([]);
    mockPerSubject.mockReturnValue([
      { subject_id: 99, subject_name: 'Unknown', total_seconds: 600 },
    ]);
    const stats = buildWeeklyStats(0);
    expect(stats.perSubject[0].color).toBe('#5DCAA5');
  });

  it('✓ bars have isToday flag set correctly', () => {
    const today = new Date().toISOString().split('T')[0];
    mockWeeklyTotals.mockReturnValue([
      { date: today, total_seconds: 600 },
    ]);
    const stats = buildWeeklyStats(0);
    const todayBar = stats.bars.find(b => b.date === today);
    expect(todayBar?.isToday).toBe(true);
  });
});
