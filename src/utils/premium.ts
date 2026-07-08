// utils/premium.ts — 🆕 New file

import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import { Platform } from 'react-native';
import { RC_CONFIG } from '../constants/offerings';
import { setCachedPremiumStatus, getCachedPremiumStatus } from '../db/queries';
import type { PurchasePackage, PurchaseOffering } from '../types';

// ─── INITIALISE ───────────────────────────────────────────────────────────────

/**
 * Call once on app launch from app/_layout.tsx.
 * Safe to call multiple times — Purchases SDK ignores subsequent configure calls.
 * Initialised BEFORE initDatabase() so RevenueCat's background network calls
 * begin as early as possible, maximising the chance a response is ready by
 * the time the user reaches the paywall.
 */
import Constants from "expo-constants";

export function initialisePurchases() {
  const isExpoGo =
    Constants.executionEnvironment === "storeClient";

  if (isExpoGo) {
    console.log("Skipping RevenueCat in Expo Go");
    return;
  }

  try {
    if (__DEV__) {
      Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    }

    const apiKey =
      Platform.OS === "ios"
        ? RC_CONFIG.IOS_API_KEY
        : RC_CONFIG.ANDROID_API_KEY;

    Purchases.configure({ apiKey });
  } catch (e) {
    console.error(e);
  }
}
// ─── ENTITLEMENT CHECK ────────────────────────────────────────────────────────

/**
 * Returns the locally-cached premium status.
 * Never hits the network — instant, works offline.
 *
 * Strategy:
 *   1. Return cached value immediately so UI never blocks on network.
 *   2. Background refresh via refreshPremiumStatus() updates the cache.
 *
 * This means the app always shows the correct state within one launch,
 * and never shows a loading spinner for premium status.
 */
export function isPremiumCached(): boolean {
  try {
    return getCachedPremiumStatus();
  } catch (error) {
    console.error('[StudyMap] getCachedPremiumStatus failed:', error);
    return false;
  }
}

/**
 * Async version — queries RevenueCat for the authoritative answer.
 * Updates the local cache with the result.
 * Call on launch and after any purchase/restore.
 */
export async function refreshPremiumStatus(): Promise<boolean> {
  try {
    const info = await Purchases.getCustomerInfo();
    const active = info.entitlements.active[RC_CONFIG.ENTITLEMENT_ID];
    const isPremium = active !== undefined && active !== null;
    setCachedPremiumStatus(isPremium);
    return isPremium;
  } catch (error) {
    console.error('[StudyMap] RevenueCat getCustomerInfo failed:', error);
    // On error, return cached value — do NOT flip to false
    return getCachedPremiumStatus();
  }
}

// ─── FETCH OFFERING ───────────────────────────────────────────────────────────

/**
 * Fetches the current offering from RevenueCat.
 * Returns null if offline or if RevenueCat returns no offerings.
 * Maps the SDK's raw types to our clean PurchaseOffering type.
 */
export async function fetchOffering(): Promise<PurchaseOffering | null> {
  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current) return null;

    return {
      identifier:        current.identifier,
      serverDescription: current.serverDescription,
      availablePackages: current.availablePackages.map(pkg => ({
        identifier:  pkg.identifier,
        packageType: pkg.packageType,
        product: {
          identifier:   pkg.product.identifier,
          title:        pkg.product.title,
          description:  pkg.product.description,
          price:        pkg.product.price,
          priceString:  pkg.product.priceString,
          currencyCode: pkg.product.currencyCode,
        },
      })),
    };
  } catch (error) {
    console.error('[StudyMap] RevenueCat getOfferings failed:', error);
    return null;
  }
}

// ─── PURCHASE ─────────────────────────────────────────────────────────────────

export type PurchaseResult =
  | { success: true }
  | { success: false; cancelled: boolean; error: string };

/**
 * Initiates a purchase for the given package.
 * The native OS purchase dialog is shown automatically by the SDK.
 * Returns a typed result — never throws.
 *
 * ⚠️ App Store Rule: purchasePackage must be reachable from a visible button.
 * Never trigger a purchase programmatically without user intent.
 */
export async function purchasePackage(pkg: PurchasePackage): Promise<PurchaseResult> {
  try {
    // RevenueCat SDK expects its own package type — look it up from live offerings
    const offerings = await Purchases.getOfferings();
    const rawPkg = offerings.current?.availablePackages.find(
      p => p.identifier === pkg.identifier
    );

    if (!rawPkg) {
      return { success: false, cancelled: false, error: 'Package not found in current offering' };
    }

    await Purchases.purchasePackage(rawPkg);
    await refreshPremiumStatus(); // update local cache immediately after purchase
    return { success: true };
  } catch (error: any) {
    // userCancelled is a documented field in RevenueCat errors
    const cancelled = error?.userCancelled === true;
    return {
      success:   false,
      cancelled,
      error:     error?.message ?? 'Unknown purchase error',
    };
  }
}

// ─── RESTORE ─────────────────────────────────────────────────────────────────

export type RestoreResult =
  | { success: true; isPremium: boolean }
  | { success: false; error: string };

/**
 * Restores previous purchases.
 * ⚠️ Required by Apple — App Store Review Guideline 3.1.1.
 * Must be accessible from the paywall screen AND from Settings.
 */
export async function restorePurchases(): Promise<RestoreResult> {
  try {
    const info = await Purchases.restorePurchases();
    const active = info.entitlements.active[RC_CONFIG.ENTITLEMENT_ID];
    const isPremium = active !== undefined && active !== null;
    setCachedPremiumStatus(isPremium);
    return { success: true, isPremium };
  } catch (error: any) {
    return { success: false, error: error?.message ?? 'Restore failed' };
  }
}
