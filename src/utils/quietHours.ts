import { getQuietHours } from '../db/queries';

/**
 * Returns true if the given hour (0–23) falls inside the user's quiet hours.
 * Handles overnight ranges correctly (e.g. 22 → 7 spans midnight).
 */
export function isWithinQuietHours(hour: number): boolean {
  const { enabled, start, end } = getQuietHours();
  if (!enabled) return false;

  if (start < end) {
    return hour >= start && hour < end;
  }
  return hour >= start || hour < end;
}

/**
 * Call before scheduling a reminder — shifts the reminder time forward
 * to just after quiet hours end, if it would otherwise fire during quiet hours.
 */
export function adjustReminderForQuietHours(hour: number, minute: number): { hour: number; minute: number } {
  if (!isWithinQuietHours(hour)) return { hour, minute };

  const { end } = getQuietHours();
  return { hour: end, minute: 0 };
}
