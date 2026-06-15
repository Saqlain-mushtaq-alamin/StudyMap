// utils/planner.ts
import { SCIENCE } from '../constants/science';
import { calcReadiness } from './readiness';
import { getDailyStudyGoalMinutes } from '../db/queries';
import type { Subject, PlannedSubject } from '../types';

/**
 * Builds today's recommended study plan.
 *
 * Algorithm (step by step):
 *
 * 1. Filter out subjects whose exam has already passed.
 * 2. For each subject, calculate urgency score:
 *      urgency = (difficulty_weight × 100) / days_until_exam
 *    Higher urgency = needs more time today.
 * 3. Distribute MAX_DAILY_STUDY_MINUTES proportionally by urgency.
 * 4. Apply caps:
 *    a. No subject > MAX_SUBJECT_MINUTES_PER_DAY (90 min) — spaced repetition
 *    b. No subject > MAX_SUBJECT_FRACTION of daily total (75%) — interleaving
 * 5. Remove subjects with < MIN_SUBJECT_MINUTES (15 min) allocated — not worth listing
 * 6. Sort by urgency descending (most urgent first in the list)
 * 7. Return enriched PlannedSubject array
 *
 * Pure function — no side effects, no DB calls.
 * Accepts pre-fetched subjects as input.
 */
export function buildDailyPlan(subjects: Subject[]): PlannedSubject[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Step 1: Filter to active subjects only
  const active = subjects.filter(s => {
    const examDate = new Date(s.exam_date);
    examDate.setHours(0, 0, 0, 0);
    return examDate >= today;
  });

  if (active.length === 0) return [];

  // Step 2: Score each subject
  const scored = active.map(subject => {
    const examDate = new Date(subject.exam_date);
    examDate.setHours(0, 0, 0, 0);
    const daysUntilExam = Math.max(
      Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
      1 // minimum 1 to avoid division by zero
    );
    const difficultyWeight = SCIENCE.DIFFICULTY_WEIGHT[subject.difficulty] ?? 1.5;
    const urgencyScore = (difficultyWeight * 100) / daysUntilExam;

    return { subject, daysUntilExam, urgencyScore };
  });

  // Step 3: Calculate proportional allocation
  const totalUrgency = scored.reduce((sum, s) => sum + s.urgencyScore, 0);
  const totalMinutes = Math.min(
    getDailyStudyGoalMinutes(),
    SCIENCE.MAX_DAILY_STUDY_MINUTES // hard cap never exceeded regardless of setting
  );

  const allocated = scored.map(({ subject, daysUntilExam, urgencyScore }) => {
    let minutes = Math.round((urgencyScore / totalUrgency) * totalMinutes);

    // Step 4a: Cap at max per subject per day
    minutes = Math.min(minutes, SCIENCE.MAX_SUBJECT_MINUTES_PER_DAY);

    // Step 4b: Cap at max fraction of total daily time
    const maxFromFraction = Math.floor(totalMinutes * SCIENCE.MAX_SUBJECT_FRACTION);
    minutes = Math.min(minutes, maxFromFraction);

    // Round to nearest 5 minutes for cleaner display
    minutes = Math.round(minutes / 5) * 5;

    return {
      ...subject,
      days_until_exam: daysUntilExam,
      recommended_minutes: minutes,
      readiness_percent: calcReadiness(subject), // calls db via utils/readiness.ts
      urgency_score: urgencyScore,
    } as PlannedSubject;
  });

  // Step 5: Remove subjects below minimum threshold
  const filtered = allocated.filter(
    s => s.recommended_minutes >= SCIENCE.MIN_SUBJECT_MINUTES
  );

  // Step 6: Sort by urgency descending
  filtered.sort((a, b) => b.urgency_score - a.urgency_score);

  return filtered;
}

/**
 * Returns the subject with the nearest exam date.
 * Used for the prominent countdown on the Home screen.
 */
export function getNearestExam(subjects: Subject[]): Subject | null {
  const today = new Date();
  const active = subjects.filter(s => new Date(s.exam_date) >= today);
  if (active.length === 0) return null;
  return active.reduce((nearest, s) =>
    new Date(s.exam_date) < new Date(nearest.exam_date) ? s : nearest
  );
}

/**
 * Returns true if student has studied enough today (hit daily limit).
 * Used to show the "You've hit your optimal daily limit" message.
 */
export function hasHitDailyLimit(totalStudiedSecondsToday: number): boolean {
  return totalStudiedSecondsToday >= SCIENCE.MAX_DAILY_STUDY_MINUTES * 60;
}
