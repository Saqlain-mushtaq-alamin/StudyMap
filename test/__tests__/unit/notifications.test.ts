// __tests__/unit/notifications.test.ts
// Tests notification scheduling and permission handling.

import { requestNotificationPermission, scheduleDailyReminder, cancelReminder } from '../../utils/notifications';
import * as Notifications from 'expo-notifications';

// ─── Mocks ────────────────────────────────────────────────────────────────────
jest.mock('../../db/queries', () => ({
  getReminderSettings: () => ({ enabled: true, hour: 19, minute: 0 }),
  getActiveSubjects:   () => [],
}));

jest.mock('../../utils/planner', () => ({
  buildDailyPlan:  () => [],
  getNearestExam:  () => null,
}));

const mockGetPerms     = Notifications.getPermissionsAsync     as jest.Mock;
const mockRequestPerms = Notifications.requestPermissionsAsync as jest.Mock;
const mockSchedule     = Notifications.scheduleNotificationAsync as jest.Mock;
const mockCancel       = Notifications.cancelAllScheduledNotificationsAsync as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockGetPerms.mockResolvedValue({ status: 'granted' });
  mockRequestPerms.mockResolvedValue({ status: 'granted' });
  mockSchedule.mockResolvedValue('notification-id');
  mockCancel.mockResolvedValue(undefined);
});

// ─── requestNotificationPermission ───────────────────────────────────────────
describe('requestNotificationPermission', () => {
  it('✓ returns true when already granted', async () => {
    mockGetPerms.mockResolvedValue({ status: 'granted' });
    const result = await requestNotificationPermission();
    expect(result).toBe(true);
    expect(mockRequestPerms).not.toHaveBeenCalled();
  });

  it('✓ requests permission when not yet decided', async () => {
    mockGetPerms.mockResolvedValue({ status: 'undetermined' });
    mockRequestPerms.mockResolvedValue({ status: 'granted' });
    const result = await requestNotificationPermission();
    expect(result).toBe(true);
    expect(mockRequestPerms).toHaveBeenCalled();
  });

  it('✓ returns false when denied', async () => {
    mockGetPerms.mockResolvedValue({ status: 'denied' });
    mockRequestPerms.mockResolvedValue({ status: 'denied' });
    const result = await requestNotificationPermission();
    expect(result).toBe(false);
  });

  it('✓ returns false and does not throw when SDK throws', async () => {
    mockGetPerms.mockRejectedValue(new Error('SDK error'));
    const result = await requestNotificationPermission();
    expect(result).toBe(false);
  });
});

// ─── scheduleDailyReminder ────────────────────────────────────────────────────
describe('scheduleDailyReminder', () => {
  it('✓ cancels existing notifications before scheduling new one', async () => {
    await scheduleDailyReminder(19, 0);
    expect(mockCancel).toHaveBeenCalled();
    expect(mockSchedule).toHaveBeenCalled();
  });

  it('✓ schedules with correct hour and minute', async () => {
    await scheduleDailyReminder(8, 30);
    expect(mockSchedule).toHaveBeenCalledWith(
      expect.objectContaining({
        trigger: expect.objectContaining({ hour: 8, minute: 30 }),
      })
    );
  });

  it('✓ does not throw when permission denied', async () => {
    mockGetPerms.mockResolvedValue({ status: 'denied' });
    mockRequestPerms.mockResolvedValue({ status: 'denied' });
    await expect(scheduleDailyReminder(19, 0)).resolves.not.toThrow();
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('✓ does not throw when SDK throws', async () => {
    mockSchedule.mockRejectedValue(new Error('Schedule error'));
    await expect(scheduleDailyReminder(19, 0)).resolves.not.toThrow();
  });
});

// ─── cancelReminder ──────────────────────────────────────────────────────────
describe('cancelReminder', () => {
  it('✓ calls cancelAllScheduledNotificationsAsync', async () => {
    await cancelReminder();
    expect(mockCancel).toHaveBeenCalled();
  });

  it('✓ does not throw when SDK throws', async () => {
    mockCancel.mockRejectedValue(new Error('Cancel error'));
    await expect(cancelReminder()).resolves.not.toThrow();
  });
});
