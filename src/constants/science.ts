export const SCIENCE = {
  // Difficulty multipliers — harder subjects need more time per day
  // Based on cognitive load theory (Sweller, 1988)
  DIFFICULTY_WEIGHT: {
    easy:   1.0,
    medium: 1.5,
    hard:   2.0,
  } as Record<string, number>,

  // Maximum daily study time in minutes (Burnout prevention)
  MAX_DAILY_STUDY_MINUTES: 180,

  // Max minutes per subject per day (Spaced repetition principle)
  MAX_SUBJECT_MINUTES_PER_DAY: 90,

  // Max fraction of daily time any one subject can take (Interleaving principle)
  MAX_SUBJECT_FRACTION: 0.75,

  // Minimum recommended minutes per subject (below this, skip for today)
  MIN_SUBJECT_MINUTES: 15,

  // Recency decay weights for readiness calculation
  // Sessions in the last 7 days = full credit
  // Older sessions = partial credit (forgetting curve)
  RECENCY_WEIGHTS: {
    days_0_to_7:   1.0,
    days_8_to_14:  0.70,
    days_15_to_30: 0.40,
    days_31_plus:  0.10,
  },

  // Target study minutes per day to be "ready" — per difficulty per day
  // A student who follows this every day from signup will hit 100% on exam day
  READINESS_TARGET_MINUTES_PER_DAY: {
    easy:   20,
    medium: 30,
    hard:   45,
  } as Record<string, number>,

  // Pomodoro — subtle visual pulse at this elapsed time (seconds)
  POMODORO_PULSE_AT_SECONDS: 25 * 60, // 25 minutes

  // Late night threshold — warn if study session after this hour
  LATE_NIGHT_HOUR: 22, // 10 PM

  // Pomodoro mode — phase durations
  POMODORO: {
    STUDY_SECONDS: 25 * 60,       // 25 minutes
    SHORT_BREAK_SECONDS: 5 * 60,  // 5 minutes
    LONG_BREAK_SECONDS: 20 * 60,  // 20 minutes after 4 Pomodoros
    LONG_BREAK_AFTER: 4,          // number of Pomodoros before long break
  },
};
