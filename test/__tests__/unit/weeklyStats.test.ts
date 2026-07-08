// __tests__/unit/weeklyStats.test.ts
// Tests the weekly stats builder and formatting helpers.

import { formatMinutes, weekLabel, getInsight } from '../../utils/weeklyStats';
import type { DailyBar } from '../../types';

// ─── formatMinutes ────────────────────────────────────────────────────────────
describe('formatMinutes', () => {
  it('✓ 0 → "0m"',       () => expect(formatMinutes(0)).toBe('0m'));
  it('✓ 30 → "30m"',     () => expect(formatMinutes(30)).toBe('30m'));
  it('✓ 60 → "1h"',      () => expect(formatMinutes(60)).toBe('1h'));
  it('✓ 65 → "1h 5m"',   () => expect(formatMinutes(65)).toBe('1h 5m'));
  it('✓ 120 → "2h"',     () => expect(formatMinutes(120)).toBe('2h'));
  it('✓ 180 → "3h"',     () => expect(formatMinutes(180)).toBe('3h'));
  it('✓ 90 → "1h 30m"',  () => expect(formatMinutes(90)).toBe('1h 30m'));
});

// ─── weekLabel ────────────────────────────────────────────────────────────────
describe('weekLabel', () => {
  it('✓ 0 → "This week"',    () => expect(weekLabel(0)).toBe('This week'));
  it('✓ 1 → "Last week"',    () => expect(weekLabel(1)).toBe('Last week'));
  it('✓ 2 → "2 weeks ago"',  () => expect(weekLabel(2)).toBe('2 weeks ago'));
  it('✓ 4 → "4 weeks ago"',  () => expect(weekLabel(4)).toBe('4 weeks ago'));
});

// ─── getInsight ───────────────────────────────────────────────────────────────
describe('getInsight', () => {
  function makeBar(label: string, minutes: number, isToday = false): DailyBar {
    return { date: '2025-01-01', label, totalMinutes: minutes, isToday };
  }

  it('✓ returns "No sessions" message when all bars are 0', () => {
    const bars = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(l => makeBar(l, 0));
    expect(getInsight(bars)).toContain('No study');
  });

  it('✓ identifies the correct best day', () => {
    const bars = [
      makeBar('Mon',  30),
      makeBar('Tue',  90),
      makeBar('Wed',  10),
      makeBar('Thu',  60),
      makeBar('Fri',   0),
      makeBar('Sat',   0),
      makeBar('Sun',  45),
    ];
    const insight = getInsight(bars);
    expect(insight).toContain('Tuesday');
  });

  it('✓ identifies Monday as best day correctly', () => {
    const bars = [
      makeBar('Mon', 120),
      makeBar('Tue',  30),
      makeBar('Wed',  20),
      makeBar('Thu',  10),
      makeBar('Fri',   5),
      makeBar('Sat',   0),
      makeBar('Sun',   0),
    ];
    expect(getInsight(bars)).toContain('Monday');
  });
});
