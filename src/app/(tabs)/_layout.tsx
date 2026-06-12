import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { getAppState } from '../../db/queries';
import { checkAndDecayStreak } from '../../utils/streak';
import { initDatabase } from '../../db/schema';

export default function RootLayout() {
  useEffect(() => {
    // Step 1: Initialise database (safe to call multiple times — uses IF NOT EXISTS)
    initDatabase();

    // Step 1b: Decay streak if a day was missed without a rest day
    checkAndDecayStreak();

    // Step 2: Check onboarding status
    const hasOnboarded = getAppState('has_completed_onboarding');
    if (hasOnboarded === '0') {
      // In Phase 2, redirect to onboarding screen
      // For MVP, skip onboarding and go straight to tabs
    }
  }, []);

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="session" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
      <Stack.Screen name="session-end" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
      <Stack.Screen name="add-subject" options={{ presentation: 'modal', title: 'Add Subject' }} />
      <Stack.Screen name="subject/[id]" options={{ title: 'Subject Detail' }} />
    </Stack>
  );
}
