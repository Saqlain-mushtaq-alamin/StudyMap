// app/paywall.tsx — 🆕 New file
// Apple / Google compliant paywall.
// Single CTA + restore link. Price pulled live from RevenueCat.

import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import { PREMIUM_FEATURES, PAYWALL_COPY, RC_CONFIG } from '../constants/offerings';
import { fetchOffering, purchasePackage, restorePurchases } from '../utils/premium';
import { Analytics } from '../utils/analytics';
import type { PurchasePackage, PurchaseOffering } from '../types';

const HEADLINE_BY_TRIGGER: Record<string, string> = {
  subject_limit: 'You\'ve filled your free slots',
  stats_insights: 'Unlock your study insights',
  custom_plan:   'Take control of your plan',
  archive:       'Access your exam archive',
  default:       'Unlock the full StudyMap',
};

export default function PaywallScreen() {
  const router = useRouter();
  const { trigger } = useLocalSearchParams<{ trigger?: string }>();

  const [offering, setOffering] = useState<PurchaseOffering | null>(null);
  const [isLoadingOffering, setIsLoadingOffering] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const openedAt = useRef(Date.now());

  useEffect(() => {
    Analytics.paywallViewed(trigger ?? 'default');
    fetchOffering()
      .then(setOffering)
      .catch(err => console.error('[StudyMap] fetchOffering failed on paywall:', err))
      .finally(() => setIsLoadingOffering(false));

    return () => {
      // Log how long the paywall was open when it unmounts
      // (approximate — doesn't fire on force-quit)
    };
  }, []);

  const headline = HEADLINE_BY_TRIGGER[trigger ?? 'default'] ?? HEADLINE_BY_TRIGGER.default;

  // Pick the first available package (lifetime or only package)
  const pkg: PurchasePackage | null =
    offering?.availablePackages.find(p => p.identifier === '$rc_lifetime') ??
    offering?.availablePackages[0] ??
    null;

  async function handlePurchase() {
    if (!pkg) {
      Alert.alert('Store unavailable', 'Could not load pricing. Check your connection and try again.');
      return;
    }

    Analytics.paywallPurchaseTapped(pkg.product.identifier, pkg.product.price);
    setIsPurchasing(true);
    try {
      const result = await purchasePackage(pkg);
      if (result.success) {
        Analytics.paywallPurchaseSuccess(pkg.product.identifier);
        router.back();
      } else if (result.cancelled) {
        Analytics.paywallPurchaseCancelled();
      } else {
        Analytics.paywallPurchaseFailed(result.error);
        Alert.alert('Purchase failed', result.error);
      }
    } finally {
      setIsPurchasing(false);
    }
  }

  async function handleRestore() {
    Analytics.paywallRestoreTapped();
    setIsRestoring(true);
    try {
      const result = await restorePurchases();
      if (!result.success) {
        Alert.alert('Restore failed', result.error);
        return;
      }
      if (result.isPremium) {
        Analytics.paywallRestoreSuccess();
        Alert.alert(
          'Purchases restored',
          'Your premium access has been restored.',
          [{ text: 'Thanks', onPress: () => router.back() }]
        );
      } else {
        Analytics.paywallRestoreNotFound();
        Alert.alert(
          'Nothing to restore',
          'We could not find a previous purchase on this Apple ID.'
        );
      }
    } finally {
      setIsRestoring(false);
    }
  }

  function handleDismiss() {
    const secondsOpen = (Date.now() - openedAt.current) / 1000;
    Analytics.paywallDismissed(trigger ?? 'default', secondsOpen);
    router.back();
  }

  const priceString = pkg?.product.priceString ?? null;
  const buttonLabel = isPurchasing
    ? 'Processing…'
    : isLoadingOffering
    ? 'Loading…'
    : `Unlock StudyMap — ${priceString ?? '…'} one-time`;

  return (
    <View style={styles.container}>
      {/* Close button */}
      <Pressable
        style={styles.closeButton}
        onPress={handleDismiss}
        accessibilityLabel="Close paywall"
      >
        <Ionicons name="close" size={24} color={COLORS.textSecondary} />
      </Pressable>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Social proof */}
        <View style={styles.socialRow}>
          <Text style={styles.socialText}>
            {PAYWALL_COPY.STUDENT_COUNT} students · {PAYWALL_COPY.RATING} ({PAYWALL_COPY.RATING_COUNT})
          </Text>
        </View>

        {/* Headline */}
        <Text style={styles.headline}>{headline}</Text>
        <Text style={styles.subheadline}>
          One payment. Everything unlocked. No subscription ever.
        </Text>

        {/* Feature list */}
        <View style={styles.featureList}>
          {PREMIUM_FEATURES.map((feature, i) => (
            <View key={i} style={styles.featureRow}>
              <Text style={styles.featureEmoji}>{feature.emoji}</Text>
              <Text style={styles.featureText}>{feature.text}</Text>
            </View>
          ))}
        </View>

        {/* Free tier reminder */}
        <Text style={styles.freeNote}>
          Everything you've set up stays — this just unlocks the rest.
        </Text>
      </ScrollView>

      {/* CTA */}
      <View style={styles.footer}>
        <Pressable
          style={[styles.ctaButton, (isPurchasing || isLoadingOffering) && styles.ctaButtonDisabled]}
          onPress={handlePurchase}
          disabled={isPurchasing || isLoadingOffering}
          accessibilityRole="button"
          accessibilityLabel={buttonLabel}
        >
          {isPurchasing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.ctaButtonText}>{buttonLabel}</Text>
          )}
        </Pressable>

        {/* Restore purchases — required by App Store Review Guideline 3.1.1 */}
        <Pressable
          onPress={handleRestore}
          disabled={isRestoring}
          style={styles.restoreButton}
          accessibilityRole="button"
          accessibilityLabel="Restore previous purchases"
        >
          <Text style={styles.restoreText}>
            {isRestoring ? 'Restoring…' : 'Restore previous purchase'}
          </Text>
        </Pressable>

        <Text style={styles.legalText}>
          Payment charged to your App Store / Google Play account. No recurring charges.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  closeButton: {
    position: 'absolute',
    top: SPACING.lg,
    right: SPACING.lg,
    zIndex: 10,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    padding: SPACING.lg,
    paddingTop: SPACING.xl * 2,
    paddingBottom: SPACING.xl,
  },
  socialRow: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  socialText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
  },
  headline: {
    fontSize: FONT_SIZE.xl + 4,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subheadline: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
    lineHeight: 22,
  },
  featureList: {
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  featureEmoji: {
    fontSize: 22,
    width: 28,
    textAlign: 'center',
  },
  featureText: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  freeNote: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  ctaButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  ctaButtonDisabled: {
    opacity: 0.6,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    textAlign: 'center',
    paddingHorizontal: SPACING.sm,
  },
  restoreButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  legalText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textHint,
    textAlign: 'center',
    marginTop: SPACING.xs,
    lineHeight: 16,
  },
});
