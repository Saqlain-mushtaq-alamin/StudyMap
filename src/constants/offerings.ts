// constants/offerings.ts — 🆕 New file
// RevenueCat API keys are public-facing (not secret). Safe to commit to git.

export const RC_CONFIG = {
  IOS_API_KEY:     'appl_XXXXXXXXXXXXXXXXXXXXXXXXXXXX',  // replace with real key
  ANDROID_API_KEY: 'goog_XXXXXXXXXXXXXXXXXXXXXXXXXXXX',  // replace with real key
  ENTITLEMENT_ID:  'premium',
  OFFERING_ID:     'default',
};

// Social proof copy — update without a release by changing this constant
export const PAYWALL_COPY = {
  STUDENT_COUNT: '2,400+',
  RATING:        '4.8★',
  RATING_COUNT:  '120 ratings',
};

// Premium feature bullet points shown on paywall
export const PREMIUM_FEATURES = [
  { emoji: '📊', text: 'Heatmap calendar — see your full study history at a glance' },
  { emoji: '🧠', text: 'Study insights — discover when your brain works best' },
  { emoji: '🎛️', text: 'Custom plan — adjust today\'s sessions your way' },
  { emoji: '🗂️', text: 'Exam archive — save and review past exam cycles' },
  { emoji: '∞',  text: 'Unlimited subjects — no cap on active exams' },
];

export const FREE_SUBJECT_LIMIT = 5;
