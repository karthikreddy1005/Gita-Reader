import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  DAILY_REMINDER_ID,
  sendTestReminderNotification,
  syncDailyReminder,
  syncLockScreenShloka,
} from '@/lib/notifications';
import { ShlokaLockScreenNotification } from '@/widgets/shloka-notification';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('syncDailyReminder', () => {
  it('cancels existing reminders and schedules a daily repeating trigger when enabled', async () => {
    const res = await syncDailyReminder({
      enabled: true,
      hour: 7,
      minute: 30,
      language: 'en',
      translationId: 'editorial',
      dailyGoal: 3,
      dailyReads: {},
    });

    expect(res).toEqual({ scheduled: true, permissionGranted: true });
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(DAILY_REMINDER_ID);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: DAILY_REMINDER_ID,
        trigger: expect.objectContaining({
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 7,
          minute: 30,
        }),
      })
    );
  });

  it('cancels and skips scheduling when disabled', async () => {
    const res = await syncDailyReminder({
      enabled: false,
      hour: 7,
      minute: 30,
      language: 'hi',
      translationId: 'editorial',
      dailyGoal: 3,
      dailyReads: {},
    });

    expect(res).toEqual({ scheduled: false, permissionGranted: true });
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(DAILY_REMINDER_ID);
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('reports permissionGranted: false when permission is denied', async () => {
    jest
      .spyOn(Notifications, 'getPermissionsAsync')
      .mockResolvedValueOnce({ granted: false, status: Notifications.PermissionStatus.DENIED } as never);
    jest
      .spyOn(Notifications, 'requestPermissionsAsync')
      .mockResolvedValueOnce({ granted: false, status: Notifications.PermissionStatus.DENIED } as never);

    const res = await syncDailyReminder({
      enabled: true,
      hour: 8,
      minute: 0,
      language: 'en',
      translationId: 'editorial',
      dailyGoal: 3,
      dailyReads: {},
    });

    expect(res).toEqual({ scheduled: false, permissionGranted: false });
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('sends an immediate test notification', async () => {
    const ok = await sendTestReminderNotification({
      language: 'te',
      translationId: 'editorial',
      dailyGoal: 3,
      dailyReads: {},
    });

    expect(ok).toBe(true);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });
});

describe('syncLockScreenShloka', () => {
  it('posts a custom lock-screen notification on Android when enabled and cancels when disabled', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });

    const posted = await syncLockScreenShloka({
      enabled: true,
      language: 'en',
      translationId: 'editorial',
      dailyGoal: 3,
      dailyReads: {},
    });

    expect(posted).toBe(true);
    expect(ShlokaLockScreenNotification.post).toHaveBeenCalledTimes(1);

    const off = await syncLockScreenShloka({
      enabled: false,
      language: 'en',
      translationId: 'editorial',
      dailyGoal: 3,
      dailyReads: {},
    });

    expect(off).toBe(false);
    expect(ShlokaLockScreenNotification.cancelAll).toHaveBeenCalledTimes(1);

    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });
});
