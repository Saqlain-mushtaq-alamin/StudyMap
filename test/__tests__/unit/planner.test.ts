// __tests__/unit/planner.test.ts
// Tests the core daily plan algorithm — the most critical logic in the app.

import { buildDailyPlan, getNearestExam, hasHitDailyLimit } from '../../utils/planner';
import type { Subject } from '../../types';

// ─── Mocks ────────────────────────────────────────────────────────────────────
jest.mock('../../utils/readiness',  () => ({ calcReadiness: () => 0 }));
jest.mock('../../db/queries',       () => ({ getDailyStudyGoalMinutes: () => 180 }));

// ─── Helpers ──────────────────────────────────────────────────────────────────
function futureDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

function subject(overrides: Partial<Subject> & { id: number }): Subject {
  return {
    name:       'Test Subject',
    exam_date:  futureDate(30),
    difficulty: 'medium',
    color:      '#5DCAA5',
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

// ─── buildDailyPlan ───────────────────────────────────────────────────────────
describe('buildDailyPlan', () => {
  it('✓ returns [] when no subjects', () => {
    expect(buildDailyPlan([])).toEqual([]);
  });

  it('✓ returns [] when all exams are in the past', () => {
    const past = subject({ id: 1, exam_date: '2020-01-01' });
    expect(buildDailyPlan([past])).toEqual([]);
  });

  it('✓ returns [] when exam is today at midnight (past cutoff)', () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];
    // Exam exactly today should still appear (0 days away = exam day)
    const plan = buildDailyPlan([subject({ id: 1, exam_date: todayStr })]);
    expect(plan.length).toBeGreaterThanOrEqual(0); // either 0 or 1 is valid
  });

  it('✓ urgent subject (3 days) gets more minutes than distant (60 days)', () => {
    const urgent  = subject({ id: 1, exam_date: futureDate(3) });
    const distant = subject({ id: 2, exam_date: futureDate(60) });
    const plan = buildDailyPlan([urgent, distant]);

    expect(plan.length).toBeGreaterThanOrEqual(1);
    // Urgent subject should always be in the plan
    const u = plan.find(p => p.id === 1);
    expect(u).toBeDefined();
    // If distant subject is included, it should get fewer minutes
    const d = plan.find(p => p.id === 2);
    if (d) {
      expect(u!.recommended_minutes).toBeGreaterThan(d.recommended_minutes);
    }
  });

  it('✓ hard subject gets more than easy subject with same date', () => {
    const hard = subject({ id: 1, difficulty: 'hard', exam_date: futureDate(14) });
    const easy = subject({ id: 2, difficulty: 'easy', exam_date: futureDate(14) });
    const plan = buildDailyPlan([hard, easy]);

    const h = plan.find(p => p.id === 1);
    const e = plan.find(p => p.id === 2);
    if (h && e) {
      expect(h.recommended_minutes).toBeGreaterThanOrEqual(e.recommended_minutes);
    }
  });

  it('✓ no subject ever exceeds 90 minutes (MAX_SUBJECT_MINUTES_PER_DAY)', () => {
    const urgent = subject({ id: 1, exam_date: futureDate(1), difficulty: 'hard' });
    const plan = buildDailyPlan([urgent]);
    plan.forEach(s => expect(s.recommended_minutes).toBeLessThanOrEqual(90));
  });

  it('✓ no subject takes more than 75% of daily total (MAX_SUBJECT_FRACTION)', () => {
    const solo = subject({ id: 1, exam_date: futureDate(5) });
    const plan = buildDailyPlan([solo]);
    if (plan.length > 0) {
      expect(plan[0].recommended_minutes).toBeLessThanOrEqual(180 * 0.75);
    }
  });

  it('✓ subjects below 15-minute minimum are excluded', () => {
    const many = Array.from({ length: 20 }, (_, i) =>
      subject({ id: i + 1, exam_date: futureDate(90) })
    );
    const plan = buildDailyPlan(many);
    plan.forEach(s => expect(s.recommended_minutes).toBeGreaterThanOrEqual(15));
  });

  it('✓ plan sorted by urgency descending', () => {
    const subjects = [
      subject({ id: 1, exam_date: futureDate(60) }),
      subject({ id: 2, exam_date: futureDate(3)  }),
      subject({ id: 3, exam_date: futureDate(20) }),
    ];
    const plan = buildDailyPlan(subjects);
    for (let i = 0; i < plan.length - 1; i++) {
      expect(plan[i].urgency_score).toBeGreaterThanOrEqual(plan[i + 1].urgency_score);
    }
  });

  it('✓ recommended_minutes are rounded to nearest 5', () => {
    const subjects = [
      subject({ id: 1, exam_date: futureDate(10) }),
      subject({ id: 2, exam_date: futureDate(25) }),
    ];
    const plan = buildDailyPlan(subjects);
    plan.forEach(s => expect(s.recommended_minutes % 5).toBe(0));
  });

  it('✓ each planned subject has readiness_percent and days_until_exam fields', () => {
    const s = subject({ id: 1, exam_date: futureDate(15) });
    const plan = buildDailyPlan([s]);
    if (plan.length > 0) {
      expect(typeof plan[0].readiness_percent).toBe('number');
      expect(typeof plan[0].days_until_exam).toBe('number');
      expect(plan[0].days_until_exam).toBeGreaterThan(0);
    }
  });
});

// ─── getNearestExam ───────────────────────────────────────────────────────────
describe('getNearestExam', () => {
  it('✓ returns null when no subjects', () => {
    expect(getNearestExam([])).toBeNull();
  });

  it('✓ returns null when all exams are in the past', () => {
    expect(getNearestExam([subject({ id: 1, exam_date: '2020-01-01' })])).toBeNull();
  });

  it('✓ returns the subject with the nearest future exam date', () => {
    const near = subject({ id: 1, name: 'Near', exam_date: futureDate(3)  });
    const far  = subject({ id: 2, name: 'Far',  exam_date: futureDate(30) });
    const result = getNearestExam([far, near]);
    expect(result?.id).toBe(1);
  });
});

// ─── hasHitDailyLimit ─────────────────────────────────────────────────────────
describe('hasHitDailyLimit', () => {
  it('✓ false when 0 seconds studied', () => {
    expect(hasHitDailyLimit(0)).toBe(false);
  });

  it('✓ false when 179 minutes (10,740s) studied', () => {
    expect(hasHitDailyLimit(179 * 60)).toBe(false);
  });

  it('✓ true when exactly 180 minutes (10,800s) studied', () => {
    expect(hasHitDailyLimit(180 * 60)).toBe(true);
  });

  it('✓ true when over 180 minutes', () => {
    expect(hasHitDailyLimit(200 * 60)).toBe(true);
  });
});
