// __tests__/unit/insights.test.ts
// Tests the study pattern insights calculations.

import { getBestHourInsight, getBestDayInsight, getStreakInsight } from '../../utils/insights';
import type { InsightData } from '../../types';

function makeInsightData(overrides: Partial<InsightData> = {}): InsightData {
  return {
    bestHour:              19,
    bestDayOfWeek:         1, // Monday
    bestHourLabel:         '7 PM – 8 PM',
    bestDayLabel:          'Monday',
    longestStreak:         10,
    currentStreakVsBest:   'below',
    hourlyData:            [],
    dayOfWeekData:         [],
    ...overrides,
  };
}

// ─── getBestHourInsight ───────────────────────────────────────────────────────
describe('getBestHourInsight', () => {
  it('✓ prompts to study more when fewer than 5 sessions', () => {
    const insight = getBestHourInsight(makeInsightData(), 4);
    expect(insight).toContain('5 more');
  });

  it('✓ returns best hour label when enough sessions', () => {
    const insight = getBestHourInsight(makeInsightData({ bestHourLabel: '7 PM – 8 PM' }), 10);
    expect(insight).toContain('7 PM – 8 PM');
  });

  it('✓ warns about late-night study (hour >= 22)', () => {
    const insight = getBestHourInsight(
      makeInsightData({ bestHour: 23, bestHourLabel: '11 PM – 12 AM' }), 10
    );
    expect(insight).toContain('memory consolidation');
  });

  it('✓ no late-night warning for normal hours', () => {
    const insight = getBestHourInsight(makeInsightData({ bestHour: 18 }), 10);
    expect(insight).not.toContain('memory consolidation');
  });

  it('✓ returns fallback when bestHour is null', () => {
    const insight = getBestHourInsight(makeInsightData({ bestHour: null }), 10);
    expect(typeof insight).toBe('string');
    expect(insight.length).toBeGreaterThan(0);
  });
});

// ─── getBestDayInsight ────────────────────────────────────────────────────────
describe('getBestDayInsight', () => {
  it('✓ prompts to study more when fewer than 7 sessions', () => {
    const insight = getBestDayInsight(makeInsightData(), 6);
    expect(insight).toContain('7 more');
  });

  it('✓ names the best day when enough sessions', () => {
    const insight = getBestDayInsight(makeInsightData({ bestDayLabel: 'Thursday' }), 10);
    expect(insight).toContain('Thursday');
  });

  it('✓ returns fallback when bestDayOfWeek is null', () => {
    const insight = getBestDayInsight(makeInsightData({ bestDayOfWeek: null, bestDayLabel: 'No data yet' }), 10);
    expect(typeof insight).toBe('string');
  });
});

// ─── getStreakInsight ─────────────────────────────────────────────────────────
describe('getStreakInsight', () => {
  it('✓ motivates when longestStreak is 0', () => {
    const insight = getStreakInsight(makeInsightData({ longestStreak: 0 }));
    expect(insight).toContain('today');
  });

  it('✓ celebrates personal best match', () => {
    const insight = getStreakInsight(makeInsightData({
      longestStreak: 14,
      currentStreakVsBest: 'equal',
    }));
    expect(insight).toContain('14');
  });

  it('✓ shows new personal best message when above', () => {
    const insight = getStreakInsight(makeInsightData({
      longestStreak: 15,
      currentStreakVsBest: 'above',
    }));
    expect(insight.toLowerCase()).toContain('best');
  });

  it('✓ shows previous best and motivates to beat it when below', () => {
    const insight = getStreakInsight(makeInsightData({
      longestStreak: 21,
      currentStreakVsBest: 'below',
    }));
    expect(insight).toContain('21');
  });
});
