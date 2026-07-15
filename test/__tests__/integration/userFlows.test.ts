// __tests__/integration/userFlows.test.ts
// Tests complete user flows end-to-end through the business logic layer
// (no UI rendering — uses utils + db query functions directly with mocked DB).

// ─── Mocks ────────────────────────────────────────────────────────────────────

// In-memory store that simulates the SQLite database for integration tests.
const mockStore = {
  subjects:  new Map<number, any>(),
  sessions:  new Map<number, any>(),
  streak:    { id: 1, current_streak: 0, last_study_date: null as string | null,
               rest_days_used_this_week: 0, week_start_date: null as string | null },
  milestones: new Set<number>(),
  nextSubjectId: 1,
  nextSessionId: 1,
};

function reset() {
  mockStore.subjects.clear();
  mockStore.sessions.clear();
  mockStore.streak = { id: 1, current_streak: 0, last_study_date: null,
                   rest_days_used_this_week: 0, week_start_date: null };
  mockStore.milestones.clear();
  mockStore.nextSubjectId = 1;
  mockStore.nextSessionId = 1;
}

function futureDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}
function pastDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
}

jest.mock('../../db/queries', () => ({
  getAllSubjects:          () => Array.from(mockStore.subjects.values()),
  getActiveSubjects:       () => Array.from(mockStore.subjects.values()).filter(s => s.exam_date >= new Date().toISOString().split('T')[0]),
  getSubjectById:          (id: number) => mockStore.subjects.get(id) ?? null,
  getActiveSubjectCount:   () => Array.from(mockStore.subjects.values()).filter(s => s.exam_date >= new Date().toISOString().split('T')[0]).length,
  addSubject:              (name: string, examDate: string, difficulty: string) => {
    const id = mockStore.nextSubjectId++;
    mockStore.subjects.set(id, { id, name, exam_date: examDate, difficulty, color: '#5DCAA5', created_at: new Date().toISOString() });
    return id;
  },
  deleteSubject:           (id: number) => { mockStore.subjects.delete(id); },
  addSession:              (subjectId: number, durationSeconds: number, note: string | null) => {
    const id = mockStore.nextSessionId++;
    mockStore.sessions.set(id, { id, subject_id: subjectId, duration_seconds: durationSeconds, note, studied_at: new Date().toISOString() });
    return id;
  },
  getSessionsForSubject:   (id: number) => Array.from(mockStore.sessions.values()).filter(s => s.subject_id === id),
  getTotalSecondsForSubject:(id: number) => Array.from(mockStore.sessions.values()).filter(s => s.subject_id === id).reduce((sum, s) => sum + s.duration_seconds, 0),
  getTodaysTotalStudySeconds: () => Array.from(mockStore.sessions.values()).reduce((sum, s) => sum + s.duration_seconds, 0),
  hasStudiedToday:         () => mockStore.sessions.size > 0,
  getStreak:               () => ({ ...mockStore.streak }),
  updateStreak:            (updates: any) => { Object.assign(mockStore.streak, updates); },
  hasMilestoneBeenShown:   (m: number) => mockStore.milestones.has(m),
  markMilestoneShown:      (m: number) => mockStore.milestones.add(m),
  getDailyStudyGoalMinutes:() => 180,
  getCachedPremiumStatus:  () => false,
  setCachedPremiumStatus:  jest.fn(),
}));

jest.mock('../../utils/readiness', () => ({
  calcReadiness: (subject: any) => {
    const sessions = Array.from(mockStore.sessions.values()).filter(s => s.subject_id === subject.id);
    return sessions.length > 0 ? 25 : 0;
  },
}));

jest.mock('../../constants/streakMilestones', () => ({
  STREAK_MILESTONES: [
    { day: 3,  emoji: '🌱', title: '3 days!',   message: '' },
    { day: 7,  emoji: '🔥', title: '1 week!',   message: '' },
    { day: 30, emoji: '🌟', title: '1 month!',  message: '' },
  ],
}));

// Import after mocks are set up
import { buildDailyPlan, hasHitDailyLimit } from '../../utils/planner';
import { updateStreakAfterSession, checkAndDecayStreak, useRestDay, checkForMilestone } from '../../utils/streak';

beforeEach(reset);

// ─── Flow 1: Fresh install → add subject → see plan ──────────────────────────
describe('Flow: Fresh install — add subject — see plan', () => {
  it('✓ plan is empty before any subjects are added', () => {
    const plan = buildDailyPlan([]);
    expect(plan).toHaveLength(0);
  });

  it('✓ plan shows subject after it is added', () => {
    const { addSubject, getActiveSubjects } = require('../../db/queries');
    addSubject('Biology', futureDate(30), 'medium');
    const plan = buildDailyPlan(getActiveSubjects());
    expect(plan).toHaveLength(1);
    expect(plan[0].name).toBe('Biology');
  });

  it('✓ past-exam subject does NOT appear in plan', () => {
    const { addSubject, getActiveSubjects } = require('../../db/queries');
    addSubject('Old Exam', pastDate(1), 'easy');   // exam was yesterday
    addSubject('New Exam', futureDate(10), 'easy'); // upcoming
    const plan = buildDailyPlan(getActiveSubjects());
    expect(plan).toHaveLength(1);
    expect(plan[0].name).toBe('New Exam');
  });
});

// ─── Flow 2: Study session → saves → streak increments ───────────────────────
describe('Flow: Study session — save — streak update', () => {
  it('✓ session is saved and appears under subject', () => {
    const { addSubject, addSession, getSessionsForSubject } = require('../../db/queries');
    const subjectId = addSubject('Maths', futureDate(20), 'hard');
    addSession(subjectId, 30 * 60, null); // 30 minutes
    const sessions = getSessionsForSubject(subjectId);
    expect(sessions).toHaveLength(1);
    expect(sessions[0].duration_seconds).toBe(1800);
  });

  it('✓ streak increments from 0 to 1 after first session', () => {
    updateStreakAfterSession();
    expect(mockStore.streak.current_streak).toBe(1);
  });

  it('✓ streak does not double-increment if called twice same day', () => {
    updateStreakAfterSession();
    updateStreakAfterSession(); // second call same day
    expect(mockStore.streak.current_streak).toBe(1);
  });

  it('✓ readiness_percent on plan is 0 before any sessions', () => {
    const { addSubject, getActiveSubjects } = require('../../db/queries');
    addSubject('Physics', futureDate(15), 'medium');
    const plan = buildDailyPlan(getActiveSubjects());
    expect(plan[0].readiness_percent).toBe(0);
  });

  it('✓ readiness_percent is >0 after a session', () => {
    const { addSubject, addSession, getActiveSubjects } = require('../../db/queries');
    const id = addSubject('Chemistry', futureDate(15), 'medium');
    addSession(id, 3600, null); // 1 hour
    const plan = buildDailyPlan(getActiveSubjects());
    expect(plan[0].readiness_percent).toBeGreaterThan(0);
  });
});

// ─── Flow 3: Streak decay when user misses a day ─────────────────────────────
describe('Flow: Streak decay', () => {
  it('✓ streak resets to 0 when user misses 2+ days', () => {
    mockStore.streak.current_streak  = 5;
    mockStore.streak.last_study_date = pastDate(2); // 2 days ago
    checkAndDecayStreak();
    expect(mockStore.streak.current_streak).toBe(0);
  });

  it('✓ streak survives one day gap if rest day was used', () => {
    // Simulate rest day: last_study_date = yesterday (rest day counts as "studied")
    mockStore.streak.current_streak  = 5;
    mockStore.streak.last_study_date = pastDate(1); // yesterday
    checkAndDecayStreak();
    expect(mockStore.streak.current_streak).toBe(5); // untouched
  });
});

// ─── Flow 4: Rest day mechanics ───────────────────────────────────────────────
describe('Flow: Rest day', () => {
  beforeEach(() => {
    // Set up: active streak, last studied yesterday, no rest days used this week
    const monday = new Date();
    monday.setDate(monday.getDate() - monday.getDay() + 1);
    mockStore.streak.current_streak        = 6;
    mockStore.streak.last_study_date       = pastDate(1);
    mockStore.streak.rest_days_used_this_week = 0;
    mockStore.streak.week_start_date       = monday.toISOString().split('T')[0];
  });

  it('✓ rest day succeeds when conditions are met', () => {
    const result = useRestDay();
    expect(result.success).toBe(true);
    expect(mockStore.streak.rest_days_used_this_week).toBe(1);
  });

  it('✓ second rest day in same week is blocked', () => {
    useRestDay(); // first rest day
    const result = useRestDay(); // second — should be blocked
    expect(result.success).toBe(false);
    expect(mockStore.streak.rest_days_used_this_week).toBe(1); // stays at 1
  });

  it('✓ last_study_date set to today after rest day', () => {
    useRestDay();
    expect(mockStore.streak.last_study_date).toBe(new Date().toISOString().split('T')[0]);
  });
});

// ─── Flow 5: Milestone fires correctly ───────────────────────────────────────
describe('Flow: Streak milestones', () => {
  it('✓ milestone fires on day 3', () => {
    const result = checkForMilestone(3);
    expect(result).not.toBeNull();
    expect(result?.day).toBe(3);
  });

  it('✓ milestone fires on day 7', () => {
    const result = checkForMilestone(7);
    expect(result?.day).toBe(7);
  });

  it('✓ milestone does not fire twice (marked shown)', () => {
    checkForMilestone(7); // first time
    const second = checkForMilestone(7); // same streak day
    expect(second).toBeNull();
  });

  it('✓ no milestone on non-milestone days (4, 5, 6, 8, 10)', () => {
    [4, 5, 6, 8, 10, 13, 25].forEach(day => {
      expect(checkForMilestone(day)).toBeNull();
    });
  });
});

// ─── Flow 6: Daily limit ─────────────────────────────────────────────────────
describe('Flow: Daily study limit', () => {
  it('✓ daily limit NOT hit at 179 minutes', () => {
    expect(hasHitDailyLimit(179 * 60)).toBe(false);
  });

  it('✓ daily limit IS hit at exactly 180 minutes', () => {
    expect(hasHitDailyLimit(180 * 60)).toBe(true);
  });
});

// ─── Flow 7: Free subject limit ──────────────────────────────────────────────
describe('Flow: Free user subject limit', () => {
  it('✓ can add up to 5 subjects as free user', () => {
    const { addSubject, getActiveSubjectCount } = require('../../db/queries');
    for (let i = 1; i <= 5; i++) {
      addSubject(`Subject ${i}`, futureDate(i * 5), 'medium');
    }
    expect(getActiveSubjectCount()).toBe(5);
  });

  it('✓ subject count correctly tracks active (not expired) subjects', () => {
    const { addSubject, getActiveSubjectCount } = require('../../db/queries');
    addSubject('Active',  futureDate(10), 'medium');
    addSubject('Expired', pastDate(1),    'medium');
    // Only future exams count as "active"
    expect(getActiveSubjectCount()).toBe(1);
  });
});
