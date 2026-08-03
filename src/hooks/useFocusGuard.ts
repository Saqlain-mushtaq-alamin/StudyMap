import { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  logDistractionLeave,
  logDistractionReturn,
  getFocusGuardEnabled,
  getFocusGuardThresholdSeconds,
} from '../db/queries';

interface FocusGuardState {
  pendingPrompt: { eventId: number; durationSeconds: number } | null;
  distractionEventIds: number[];
}

/**
 * Call from the active session screen (app/session.tsx).
 * Watches AppState while a session is active. When the app is backgrounded
 * for longer than the configured threshold, logs a distraction event and
 * — on return — signals the session screen to show the Focus Guard re-entry prompt.
 */
export function useFocusGuard(): {
  pendingPrompt: FocusGuardState['pendingPrompt'];
  dismissPrompt: (reason: 'distraction' | 'brief_check' | 'emergency') => void;
  allEventIds: number[];
} {
  const [state, setState] = useState<FocusGuardState>({
    pendingPrompt: null,
    distractionEventIds: [],
  });

  const currentEventIdRef = useRef<number | null>(null);
  const leftAtRef          = useRef<number | null>(null);
  const enabledRef         = useRef(getFocusGuardEnabled());
  const thresholdRef       = useRef(getFocusGuardThresholdSeconds());

  useEffect(() => {
    if (!enabledRef.current) return;

    function handleAppStateChange(nextState: AppStateStatus) {
      try {
        if (nextState === 'background' || nextState === 'inactive') {
          leftAtRef.current = Date.now();
          const eventId = logDistractionLeave();
          currentEventIdRef.current = eventId;

        } else if (nextState === 'active' && leftAtRef.current !== null) {
          const awaySeconds = Math.round((Date.now() - leftAtRef.current) / 1000);
          const eventId = currentEventIdRef.current;

          if (eventId !== null) {
            if (awaySeconds >= thresholdRef.current) {
              logDistractionReturn(eventId, null);
              setState(prev => ({
                pendingPrompt: { eventId, durationSeconds: awaySeconds },
                distractionEventIds: [...prev.distractionEventIds, eventId],
              }));
            } else {
              logDistractionReturn(eventId, 'brief_check');
            }
          }

          leftAtRef.current = null;
          currentEventIdRef.current = null;
        }
      } catch (error) {
        console.error('[StudyMap] Focus Guard logging failed:', error);
      }
    }

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, []);

  function dismissPrompt(reason: 'distraction' | 'brief_check' | 'emergency') {
    if (!state.pendingPrompt) return;
    logDistractionReturn(state.pendingPrompt.eventId, reason);
    setState(prev => ({ ...prev, pendingPrompt: null }));
  }

  return {
    pendingPrompt: state.pendingPrompt,
    dismissPrompt,
    allEventIds: state.distractionEventIds,
  };
}
