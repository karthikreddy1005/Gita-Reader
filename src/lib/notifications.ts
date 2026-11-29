/**
 * Local daily reading reminders & Android lock-screen Shloka card.
 *
 * All notifications are scheduled locally on-device with `expo-notifications`
 * (no push server required). Channels set `lockscreenVisibility: PUBLIC` so
 * reminders and the pinned daily Shloka remain readable on the lock screen.
 */

import {
  AndroidImportance,
  AndroidNotificationPriority,
  AndroidNotificationVisibility,
  PermissionStatus,
  SchedulableTriggerInputTypes,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { getChapter, getVerseOfTheDay, resolveTranslation } from '@/data';
import type { TranslationId } from '@/constants/settings-options';
import { translate } from '@/i18n';
import { getStreakInfo } from '@/lib/habits';
import { ShlokaLockScreenNotification } from '@/widgets/shloka-notification';

export const DAILY_REMINDER_ID = 'daily-gita-reminder';
export const DAILY_CHANNEL_ID = 'daily-shloka';
export const LOCK_SCREEN_CHANNEL_ID = 'shloka-pin';
export const LOCK_SCREEN_NOTIFICATION_ID = 'shloka-of-the-day';

let handlerConfigured = false;

export function configureNotificationHandler() {
  if (handlerConfigured || Platform.OS === 'web') return;
  handlerConfigured = true;
  try {
    setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Ignore in environments where the native module is unavailable.
  }
}

export async function ensureNotificationChannels(language: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync(DAILY_CHANNEL_ID, {
    name: translate('notif.channelName', language),
    description: translate('notif.channelDesc', language),
    importance: AndroidImportance.HIGH,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    enableVibrate: true,
    sound: 'default',
  });
  await setNotificationChannelAsync(LOCK_SCREEN_CHANNEL_ID, {
    name: translate('settings.lockScreenTitle', language),
    description: translate('settings.lockScreenSubtitleOff', language),
    importance: AndroidImportance.LOW,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    enableVibrate: false,
    sound: null,
  });
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const existing = await getPermissionsAsync();
  if (existing.granted || existing.status === PermissionStatus.GRANTED) {
    return true;
  }
  const requested = await requestPermissionsAsync();
  return requested.granted || requested.status === PermissionStatus.GRANTED;
}

export type ReminderSyncOptions = {
  enabled: boolean;
  hour: number;
  minute: number;
  language: string;
  translationId: TranslationId;
  dailyGoal: number;
  dailyReads: Record<string, string[]>;
};

function buildReminderContent(opts: Omit<ReminderSyncOptions, 'enabled' | 'hour' | 'minute'>) {
  const daily = getVerseOfTheDay();
  const resolved = resolveTranslation(daily, opts.translationId);
  const snippetRaw = (resolved?.text ?? daily.iast).replace(/\s+/g, ' ').trim();
  const snippet = snippetRaw.length > 90 ? `${snippetRaw.slice(0, 87)}…` : snippetRaw;
  const streak = getStreakInfo(opts.dailyReads, opts.dailyGoal);

  const title = translate('notif.dailyTitle', opts.language, { ref: daily.ref });
  const body =
    streak.remainingToday > 0
      ? translate('notif.dailyBodyGoalPending', opts.language, {
          snippet,
          remaining: streak.remainingToday,
        })
      : translate('notif.dailyBodyFallback', opts.language, { ref: daily.ref });

  return {
    title,
    body,
    data: { chapter: daily.chapter, verse: daily.verse, ref: daily.ref },
  };
}

export async function syncDailyReminder(
  opts: ReminderSyncOptions
): Promise<{ scheduled: boolean; permissionGranted: boolean }> {
  if (Platform.OS === 'web') {
    return { scheduled: false, permissionGranted: false };
  }

  try {
    await cancelScheduledNotificationAsync(DAILY_REMINDER_ID);
  } catch {
    // No existing reminder with that identifier.
  }

  if (!opts.enabled) {
    return { scheduled: false, permissionGranted: true };
  }

  const granted = await ensureNotificationPermission();
  if (!granted) {
    return { scheduled: false, permissionGranted: false };
  }

  await ensureNotificationChannels(opts.language);
  const content = buildReminderContent(opts);

  await scheduleNotificationAsync({
    identifier: DAILY_REMINDER_ID,
    content: {
      title: content.title,
      body: content.body,
      data: content.data,
      sound: 'default',
      priority: AndroidNotificationPriority.HIGH,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour: opts.hour,
      minute: opts.minute,
      channelId: Platform.OS === 'android' ? DAILY_CHANNEL_ID : undefined,
    },
  });

  return { scheduled: true, permissionGranted: true };
}

export async function sendTestReminderNotification(
  opts: Omit<ReminderSyncOptions, 'enabled' | 'hour' | 'minute'>
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const granted = await ensureNotificationPermission();
  if (!granted) return false;

  await ensureNotificationChannels(opts.language);
  const content = buildReminderContent(opts);

  await scheduleNotificationAsync({
    content: {
      title: content.title,
      body: content.body,
      data: content.data,
      sound: 'default',
      priority: AndroidNotificationPriority.HIGH,
    },
    trigger: Platform.OS === 'android' ? { channelId: DAILY_CHANNEL_ID } : null,
  });
  return true;
}

export async function syncLockScreenShloka(opts: {
  enabled: boolean;
  language: string;
  translationId: TranslationId;
  dailyGoal: number;
  dailyReads: Record<string, string[]>;
}): Promise<boolean> {
  if (Platform.OS !== 'android') return false;

  if (!opts.enabled) {
    try {
      await ShlokaLockScreenNotification.cancelAll();
    } catch {
      // Ignore if native notification is absent.
    }
    return false;
  }

  const granted = await ensureNotificationPermission();
  if (!granted) return false;

  await ensureNotificationChannels(opts.language);

  const daily = getVerseOfTheDay();
  const chapter = getChapter(daily.chapter);
  const resolved = resolveTranslation(daily, opts.translationId);
  const streak = getStreakInfo(opts.dailyReads, opts.dailyGoal);

  const title = translate('notif.lockScreenTitle', opts.language, { ref: daily.ref });
  const devanagari = daily.devanagari.replace(/\n+/g, ' · ');
  const translation = (resolved?.text ?? daily.iast).replace(/\s+/g, ' ').trim();
  const meta = translate('notif.lockScreenMeta', opts.language, {
    chapter: chapter?.transliteration ?? `Chapter ${daily.chapter}`,
    today: streak.todayCount,
    goal: streak.goal,
    streak: streak.currentStreak,
  });

  try {
    await ShlokaLockScreenNotification.post(
      { title, devanagari, translation, meta },
      {
        id: LOCK_SCREEN_NOTIFICATION_ID,
        channelId: LOCK_SCREEN_CHANNEL_ID,
        title,
        text: translation || devanagari,
        ongoing: true,
        autoCancel: false,
        alertOnlyOnce: true,
        color: '#3D63F0',
        url: `gitareader://chapter/${daily.chapter}?verse=${daily.verse}`,
      }
    );
    return true;
  } catch {
    return false;
  }
}
