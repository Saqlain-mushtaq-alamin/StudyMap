// utils/readiness.ts
import { SCIENCE } from '../constants/science';
import { getSessionsForSubject } from '../db/queries';
import type { Subject } from '../types';

/**
 * Calculates readiness percentage (0–100) for a subject.
 *
 * Formula:
 *   - Retrieve all sessions for this subject
 *   - Apply recency weight per session (more recent = more credit)
 *   - Sum weighted minutes
 *   - Divide by target total minutes (days_until_exam × target_per_day)
 *   - Cap at 100
 *
 * Why readiness can decrease:
 *   Older sessions carry less weight. If a student hasn't studied in 2 weeks,
 *   their older sessions now have 40% weight instead of 100%. This reflects
 *   the forgetting curve and is honest and motivating.
 */
export function calcReadiness(subject: Subject): number {
  const today = new Date();
  const examDate = new Date(subject.exam_date);
  const daysUntilExam = Math.max(
    Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
    1
  );

  const targetMinutesPerDay = SCIENCE.READINESS_TARGET_MINUTES_PER_DAY[subject.difficulty] ?? 30;
  const targetTotalMinutes = daysUntilExam * targetMinutesPerDay;

  // Fetch all sessions and calculate weighted minutes
  const allSessions = getSessionsForSubject(subject.id);
  let weightedMinutes = 0;

  for (const session of allSessions) {
    const sessionDate = new Date(session.studied_at);
    const daysAgo = Math.floor(
      (today.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const sessionMinutes = session.duration_seconds / 60;

    let weight: number;
    if      (daysAgo <= 7)  weight = SCIENCE.RECENCY_WEIGHTS.days_0_to_7;
    else if (daysAgo <= 14) weight = SCIENCE.RECENCY_WEIGHTS.days_8_to_14;
    else if (daysAgo <= 30) weight = SCIENCE.RECENCY_WEIGHTS.days_15_to_30;
    else                    weight = SCIENCE.RECENCY_WEIGHTS.days_31_plus;

    weightedMinutes += sessionMinutes * weight;
  }

  const percent = Math.round((weightedMinutes / targetTotalMinutes) * 100);
  return Math.min(percent, 100); // cap at 100%
}
