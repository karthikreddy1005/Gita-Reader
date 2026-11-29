/**
 * Reading preferences, daily goal, reminder schedule, and app language.
 * Persisted to AsyncStorage so the app opens in exactly the theme, language,
 * and habit setup the reader left it in — no flash of defaults.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_THEME_ID, type ReadingThemeId } from '@/constants/reading-themes';
import {
  DEFAULT_APP_LANGUAGE,
  DEFAULT_SCRIPT_MODE,
  DEFAULT_TEXT_SIZE,
  DEFAULT_TRANSLATION,
  isSupportedLanguage,
  type AppLanguageId,
  type ScriptMode,
  type TextSizeId,
  type TranslationId,
} from '@/constants/settings-options';
import {
  DEFAULT_DAILY_GOAL,
  DEFAULT_REMINDER_HOUR,
  DEFAULT_REMINDER_MINUTE,
} from '@/lib/habits';

export function detectDeviceLanguage(): AppLanguageId {
  try {
    const code = getLocales()[0]?.languageCode?.toLowerCase();
    if (isSupportedLanguage(code)) return code;
  } catch {
    // Ignore when native module is unavailable.
  }
  return DEFAULT_APP_LANGUAGE;
}

type SettingsState = {
  themeId: ReadingThemeId;
  textSizeId: TextSizeId;
  translationId: TranslationId;
  scriptMode: ScriptMode;
  appLanguage: string;
  /** True once the user explicitly chooses a language (or first-run detection settles). */
  languageInitialized: boolean;
  dailyGoal: number;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  lockScreenVerseEnabled: boolean;
  isPremium: boolean;
  /** User's choice to share anonymous usage and crash data. */
  analyticsEnabled: boolean;
  /** Epoch ms until which ads stay off, earned by watching a rewarded ad. */
  adFreeUntil: number;
  /** False until AsyncStorage has been read; the UI holds the splash until then. */
  hydrated: boolean;

  setTheme: (id: ReadingThemeId) => void;
  setTextSize: (id: TextSizeId) => void;
  setTranslation: (id: TranslationId) => void;
  setScriptMode: (mode: ScriptMode) => void;
  setAppLanguage: (id: string) => void;
  setDailyGoal: (verses: number) => void;
  setReminderEnabled: (enabled: boolean) => void;
  setReminderTime: (hour: number, minute: number) => void;
  setLockScreenVerseEnabled: (enabled: boolean) => void;
  setPremium: (value: boolean) => void;
  setAnalyticsEnabled: (value: boolean) => void;
  setAdFreeUntil: (value: number) => void;
  setHydrated: (value: boolean) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      themeId: DEFAULT_THEME_ID,
      textSizeId: DEFAULT_TEXT_SIZE,
      translationId: DEFAULT_TRANSLATION,
      scriptMode: DEFAULT_SCRIPT_MODE,
      appLanguage: DEFAULT_APP_LANGUAGE,
      languageInitialized: false,
      dailyGoal: DEFAULT_DAILY_GOAL,
      reminderEnabled: false,
      reminderHour: DEFAULT_REMINDER_HOUR,
      reminderMinute: DEFAULT_REMINDER_MINUTE,
      lockScreenVerseEnabled: false,
      isPremium: false,
      analyticsEnabled: true,
      adFreeUntil: 0,
      hydrated: false,

      setTheme: (themeId) => set({ themeId }),
      setTextSize: (textSizeId) => set({ textSizeId }),
      setTranslation: (translationId) => set({ translationId }),
      setScriptMode: (scriptMode) => set({ scriptMode }),
      setAppLanguage: (appLanguage) => set({ appLanguage, languageInitialized: true }),
      setDailyGoal: (verses) =>
        set({ dailyGoal: Math.max(1, Math.min(100, Math.round(verses) || DEFAULT_DAILY_GOAL)) }),
      setReminderEnabled: (reminderEnabled) => set({ reminderEnabled }),
      setReminderTime: (hour, minute) =>
        set({
          reminderHour: Math.max(0, Math.min(23, Math.floor(hour))),
          reminderMinute: Math.max(0, Math.min(59, Math.floor(minute))),
        }),
      setLockScreenVerseEnabled: (lockScreenVerseEnabled) => set({ lockScreenVerseEnabled }),
      setPremium: (isPremium) => set({ isPremium }),
      setAnalyticsEnabled: (analyticsEnabled) => set({ analyticsEnabled }),
      setAdFreeUntil: (adFreeUntil) => set({ adFreeUntil }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: 'gita-settings',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      // `hydrated` is runtime state; persisting it would come back as `true`
      // before storage has actually been read on the next launch.
      partialize: ({ hydrated: _hydrated, ...rest }) => rest,
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (!state.languageInitialized) {
          const detected = detectDeviceLanguage();
          useSettings.setState({ appLanguage: detected, languageInitialized: true });
        }
        state.setHydrated(true);
      },
    }
  )
);
