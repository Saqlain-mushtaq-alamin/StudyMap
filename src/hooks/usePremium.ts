// hooks/usePremium.ts — 🆕 New file

import { useState, useEffect } from 'react';
import { isPremiumCached, refreshPremiumStatus, fetchOffering } from '../utils/premium';
import type { PremiumState } from '../types';

/**
 * React hook for premium status.
 *
 * Usage in any component:
 *   const { isPremium, isLoading, offering } = usePremium();
 *
 * - isPremium: immediate answer from local cache (never blocks render)
 * - isLoading: true while the background RevenueCat check is running
 * - offering:  the current purchase offering (used to show price on paywall)
 *
 * The hook does NOT block rendering. It renders immediately with the cached
 * value, then silently updates if RevenueCat returns a different answer.
 *
 * The component using this hook will re-render once when isLoading flips
 * to false and the authoritative isPremium value is confirmed.
 */
export function usePremium(): PremiumState {
  const [state, setState] = useState<PremiumState>({
    isPremium: isPremiumCached(), // instant — no network
    isLoading: true,
    offering:  null,
  });

  useEffect(() => {
    let mounted = true;

    async function check() {
      // Run both in parallel — RevenueCat makes two separate network calls
      const [isPremium, offering] = await Promise.all([
        refreshPremiumStatus(),
        fetchOffering(),
      ]);

      if (mounted) {
        setState({ isPremium, isLoading: false, offering });
      }
    }

    check();
    return () => { mounted = false; };
  }, []);

  return state;
}
