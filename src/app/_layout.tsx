import { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { initDatabase } from '../db/schema';
import { getAppState } from '../db/queries';
import { checkAndDecayStreak } from '../utils/streak';
import { configureNotificationHandler, refreshNotificationContent } from '../utils/notifications';

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    // Step 0: Configure how notifications behave when app is foregrounded
    configureNotificationHandler();

    // Step 1: Initialise database (safe to call multiple times — uses IF NOT EXISTS)
    initDatabase();

    // Step 1b: Decay streak if a day was missed without a rest day
    checkAndDecayStreak();

    // Step 2: Check onboarding status
    const hasOnboarded = getAppState('has_completed_onboarding');
    if (hasOnboarded === '0') {
      // Use setTimeout to let the layout mount first
      setTimeout(() => router.replace('/onboarding'), 100);
    } else {
      // Existing user — refresh notification with current most-urgent subject
      refreshNotificationContent();
    }
  }, []);

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="onboarding"
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen name="session" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
      <Stack.Screen name="session-end" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
      <Stack.Screen name="add-subject" options={{ presentation: 'modal', title: 'Add Subject' }} />
      <Stack.Screen name="subject/[id]" options={{ title: 'Subject Detail' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings', headerBackTitle: 'Back' }} />
    </Stack>
  );
}
