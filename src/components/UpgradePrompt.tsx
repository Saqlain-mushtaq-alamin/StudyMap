// components/UpgradePrompt.tsx — 🆕 New file
// Shown in place of premium content for free users.
// trigger = context string passed to paywall so it can show a relevant headline.

import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';

interface UpgradePromptProps {
  trigger: string;
  previewLabel?: string; // e.g. "Heatmap calendar + 2 more insights"
}

export function UpgradePrompt({ trigger, previewLabel }: UpgradePromptProps) {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Blurred preview placeholder */}
      <View style={styles.previewMask}>
        <View style={styles.mockBar} />
        <View style={[styles.mockBar, { width: '70%', opacity: 0.5 }]} />
        <View style={[styles.mockBar, { width: '85%', opacity: 0.3 }]} />
      </View>

      <View style={styles.overlay}>
        <Text style={styles.lockEmoji}>🔒</Text>
        {previewLabel && <Text style={styles.previewLabel}>{previewLabel}</Text>}
        <Pressable
          style={styles.button}
          onPress={() => router.push({ pathname: '/paywall', params: { trigger } })}
          accessibilityRole="button"
          accessibilityLabel="Unlock the full StudyMap"
        >
          <Text style={styles.buttonText}>Unlock the full StudyMap →</Text>
        </Pressable>
        <Text style={styles.price}>One-time · $2.99</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  previewMask: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    gap: SPACING.sm,
    opacity: 0.35,
  },
  mockBar: {
    height: 14,
    width: '100%',
    backgroundColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    backgroundColor: 'rgba(255,255,255,0.88)',
  },
  lockEmoji: {
    fontSize: 28,
    marginBottom: SPACING.xs,
  },
  previewLabel: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.lg,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: FONT_SIZE.base,
  },
  price: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
  },
});
