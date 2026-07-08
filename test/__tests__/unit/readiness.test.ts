// __tests__/unit/readiness.test.ts
// Tests the readiness % calculation — drives the readiness bar everywhere in the app.

import { calcReadiness } from '../../utils/readiness';
import type { Subject, Session } from '../../types';

// ─── Mocks ────────────────────────────────────────────────────────────────────
const mockGetSessions = jest.fn<Session[], [number]>();

jest.mock('../../db/queries', () => ({
  getSessionsForSubject: (id: number) => mockGetSessions(id),
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────
function makeSubject(daysUntilExam: number, difficulty: 'easy' | 'medium' | 'hard' = 'medium'): Subject {
  const d = new Date();
  d.setDate(d.getDate() + daysUntilExam);
  return {
    id:         1,
    name:       'Test',
    exam_date:  d.toISOString().split('T')[0],
    difficulty,
    color:      '#5DCAA5',
    created_at: new Date().toISOString(),
  };
}

function makeSession(daysAgo: number, durationMinutes: number): Session {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return {
    id:               1,
    subject_id:       1,
    duration_seconds: durationMinutes * 60,
    note:             null,
    studied_at:       d.toISOString(),
  };
}

beforeEach(() => mockGetSessions.mockReset());

// ─── Tests ────────────────────────────────────────────────────────────────────
describe('calcReadiness', () => {
  it('✓ returns 0 when no sessions', () => {
    mockGetSessions.mockReturnValue([]);
    expect(calcReadiness(makeSubject(30))).toBe(0);
  });

  it('✓ never exceeds 100', () => {
    // 999 sessions of 120 minutes each
    const sessions = Array.from({ length: 999 }, () => makeSession(0, 120));
    mockGetSessions.mockReturnValue(sessions);
    expect(calcReadiness(makeSubject(30))).toBe(100);
  });

  it('✓ recent session (today) counts at full weight (1.0)', () => {
    mockGetSessions.mockReturnValue([makeSession(0, 30)]);
    const subject = makeSubject(10, 'medium'); // target = 10 * 30 = 300 min
    const readiness = calcReadiness(subject);
    // 30 min × 1.0 / 300 min = 10%
    expect(readiness).toBe(10);
  });

  it('✓ session 10 days ago counts at 70% weight', () => {
    mockGetSessions.mockReturnValue([makeSession(10, 100)]);
    const subject = makeSubject(10, 'medium'); // target = 300 min
    const readiness = calcReadiness(subject);
    // 100 × 0.70 / 300 = 23.3% → rounds to 23
    expect(readiness).toBe(23);
  });

  it('✓ session 20 days ago counts at 40% weight', () => {
    mockGetSessions.mockReturnValue([makeSession(20, 100)]);
    const subject = makeSubject(10, 'medium'); // target = 300 min
    const readiness = calcReadiness(subject);
    // 100 × 0.40 / 300 = 13.3% → rounds to 13
    expect(readiness).toBe(13);
  });

  it('✓ session 40 days ago counts at 10% weight', () => {
    mockGetSessions.mockReturnValue([makeSession(40, 100)]);
    const subject = makeSubject(10, 'medium');
    const readiness = calcReadiness(subject);
    // 100 × 0.10 / 300 = 3.3% → rounds to 3
    expect(readiness).toBe(3);
  });

  it('✓ hard subject has higher target than easy (same days, same study time)', () => {
    const session = [makeSession(0, 60)];
    mockGetSessions.mockReturnValue(session);

    const hardSubject = makeSubject(10, 'hard');
    const easySubject = makeSubject(10, 'easy');

    // Hard target = 10 × 45 = 450 min → 60/450 = 13%
    // Easy target = 10 × 20 = 200 min → 60/200 = 30%
    const hardReadiness = calcReadiness(hardSubject);
    const easyReadiness = calcReadiness(easySubject);

    expect(hardReadiness).toBeLessThan(easyReadiness);
  });

  it('✓ readiness decreases when sessions get older (forgetting curve)', () => {
    // Two snapshots: subject with a recent session vs same session now 20 days old
    const recentSession = [makeSession(1, 60)];
    const oldSession    = [makeSession(20, 60)];
    const subject = makeSubject(30, 'medium');

    mockGetSessions.mockReturnValue(recentSession);
    const recentReadiness = calcReadiness(subject);

    mockGetSessions.mockReturnValue(oldSession);
    const oldReadiness = calcReadiness(subject);

    expect(recentReadiness).toBeGreaterThan(oldReadiness);
  });

  it('✓ multiple sessions sum their weighted minutes', () => {
    mockGetSessions.mockReturnValue([
      makeSession(0, 30),   // 30 × 1.0 = 30
      makeSession(0, 30),   // 30 × 1.0 = 30 → total 60
    ]);
    const subject = makeSubject(10, 'medium'); // target 300 min
    const readiness = calcReadiness(subject);
    // 60 / 300 = 20%
    expect(readiness).toBe(20);
  });

  it('✓ uses minimum 1 day for daysUntilExam (no division by zero)', () => {
    mockGetSessions.mockReturnValue([makeSession(0, 30)]);
    const subject = makeSubject(0, 'medium'); // exam is today
    expect(() => calcReadiness(subject)).not.toThrow();
  });
});
