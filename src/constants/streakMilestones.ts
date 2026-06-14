import type { StreakMilestone } from '../types';

export const STREAK_MILESTONES: StreakMilestone[] = [
  {
    day: 3,
    emoji: '🌱',
    title: '3-Day Streak!',
    message: 'Three days in. A habit is starting to form. The hardest part is behind you.',
  },
  {
    day: 7,
    emoji: '🔥',
    title: 'One Full Week!',
    message: "Seven days straight. Research shows habits start to become automatic at this point. You're on your way.",
  },
  {
    day: 14,
    emoji: '⚡',
    title: 'Two Weeks Strong',
    message: 'Fourteen days. Your brain is physically changing — neural pathways for this habit are being reinforced.',
  },
  {
    day: 21,
    emoji: '🏆',
    title: '21 Days — Habit Locked In',
    message: 'The old "21 days to form a habit" myth has some truth to it. You\'re consistent. This is who you are now.',
  },
  {
    day: 30,
    emoji: '🌟',
    title: "One Month. That's Exceptional.",
    message: "Thirty days. Most students quit in the first week. You didn't. Your exam results will reflect this.",
  },
];

// Variable messages for non-milestone days (randomly selected)
export const DAILY_STREAK_MESSAGES: string[] = [
  'Consistency is the difference between students who pass and students who cram.',
  'Every session you complete shifts the odds in your favour.',
  "You showed up again. That's the whole game.",
  "Small sessions every day beat marathon cramming sessions. You're doing it right.",
  "Your future self is grateful for what you're doing today.",
  'Another day. Another step closer to exam day confidence.',
  "The forgetting curve doesn't stand a chance against your consistency.",
  'Spaced repetition in action. Your brain is building long-term memory.',
  "Most people start with good intentions. You're one of the ones who follows through.",
  "Showing up on the days you don't feel like it — that's where the real gains happen.",
  "Your streak is evidence. Evidence that you're serious about this.",
  'One more day of distributed practice. This is exactly what the research recommends.',
];
