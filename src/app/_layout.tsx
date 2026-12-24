import {
  EBGaramond_400Regular,
  EBGaramond_400Regular_Italic,
  EBGaramond_500Medium,
} from '@expo-google-fonts/eb-garamond';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  NotoSerifDevanagari_400Regular,
  NotoSerifDevanagari_500Medium,
  NotoSerifDevanagari_600SemiBold,
} from '@expo-google-fonts/noto-serif-devanagari';
import { useFonts } from 'expo-font';
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useReadingTheme } from '@/hooks/use-reading-theme';
import { startAds, useAdsReady } from '@/lib/ads';
import { syncPremiumEntitlement } from '@/lib/billing';
import { startFullScreenAds } from '@/lib/full-screen-ads';
import {
  isTelemetryAllowed,
  screenNameFromSegments,
  setTelemetryEnabled,
  trackScreen,
} from '@/lib/analytics';
import {
  configureNotificationHandler,
  syncDailyReminder,
  syncLockScreenShloka,
} from '@/lib/notifications';
import { parseIncomingVerseUrl } from '@/lib/share';
import { syncShlokaWidget } from '@/lib/widget-sync';
import { useLibrary } from '@/store/library';
import { useSettings } from '@/store/settings';

SplashScreen.preventAutoHideAsync();
configureNotificationHandler();

export default function RootLayout() {
  const router = useRouter();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    EBGaramond_400Regular,
    EBGaramond_400Regular_Italic,
    EBGaramond_500Medium,
    NotoSerifDevanagari_400Regular,
    NotoSerifDevanagari_500Medium,
    NotoSerifDevanagari_600SemiBold,
  });

  const settingsHydrated = useSettings((state) => state.hydrated);
  const libraryHydrated = useLibrary((state) => state.hydrated);
  const { colors, isLight } = useReadingTheme();

  // If a font fails to load we still show the app — unreadable Devanagari is
  // worse than a slightly wrong font, but a blank screen is worse than both.
  const ready = (fontsLoaded || Boolean(fontError)) && settingsHydrated && libraryHydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    startAds();
    startFullScreenAds();
    void syncPremiumEntitlement();
  }, []);

  const analyticsEnabled = useSettings((state) => state.analyticsEnabled);
  const consentResolved = useAdsReady((state) => state.consentResolved);
  const consentRequired = useAdsReady((state) => state.privacyOptionsRequired);
  const appLanguage = useSettings((state) => state.appLanguage);
  const translationId = useSettings((state) => state.translationId);
  const dailyGoal = useSettings((state) => state.dailyGoal);
  const reminderEnabled = useSettings((state) => state.reminderEnabled);
  const reminderHour = useSettings((state) => state.reminderHour);
  const reminderMinute = useSettings((state) => state.reminderMinute);
  const lockScreenVerseEnabled = useSettings((state) => state.lockScreenVerseEnabled);
  const dailyReads = useLibrary((state) => state.dailyReads);
  const segments = useSegments();
  const screenName = screenNameFromSegments(segments);

  // Telemetry stays off until consent for this launch is known.
  useEffect(() => {
    if (!settingsHydrated || !consentResolved) return;
    let cancelled = false;
    isTelemetryAllowed(analyticsEnabled, consentRequired).then((allowed) => {
      if (!cancelled) setTelemetryEnabled(allowed);
    });
    return () => {
      cancelled = true;
    };
  }, [settingsHydrated, consentResolved, consentRequired, analyticsEnabled]);

  useEffect(() => {
    if (ready) trackScreen(screenName);
  }, [ready, screenName]);

  // Keep the home-screen widget, lock-screen Shloka, and daily reminder fresh.
  useEffect(() => {
    if (!ready) return;
    syncShlokaWidget({ language: appLanguage, translationId, dailyGoal, dailyReads });

    if (lockScreenVerseEnabled) {
      syncLockScreenShloka({
        enabled: true,
        language: appLanguage,
        translationId,
        dailyGoal,
        dailyReads,
      }).catch(() => {});
    }

    if (reminderEnabled) {
      syncDailyReminder({
        enabled: true,
        hour: reminderHour,
        minute: reminderMinute,
        language: appLanguage,
        translationId,
        dailyGoal,
        dailyReads,
      }).catch(() => {});
    }
  }, [
    ready,
    appLanguage,
    translationId,
    dailyGoal,
    dailyReads,
    reminderEnabled,
    reminderHour,
    reminderMinute,
    lockScreenVerseEnabled,
  ]);

  // Open the verse when a user taps a daily reminder notification.
  useEffect(() => {
    if (!ready) return;

    const navigateFromResponse = (response: Notifications.NotificationResponse | null) => {
      const data = response?.notification.request.content.data as
        | { chapter?: unknown; verse?: unknown }
        | undefined;
      if (data && typeof data.chapter === 'number') {
        router.push({
          pathname: '/chapter/[number]',
          params: {
            number: String(data.chapter),
            ...(typeof data.verse === 'number' ? { verse: String(data.verse) } : {}),
          },
        });
      }
    };

    Notifications.getLastNotificationResponseAsync()
      .then((last) => {
        if (last) navigateFromResponse(last);
      })
      .catch(() => {});

    const sub = Notifications.addNotificationResponseReceivedListener(navigateFromResponse);
    return () => sub.remove();
  }, [ready, router]);

  // Handle web & custom-scheme deep links (e.g. ?v=2.47 from shared links).
  useEffect(() => {
    if (!ready) return;

    const handleUrl = (url: string | null | undefined) => {
      if (!url) return;
      const target = parseIncomingVerseUrl(url);
      if (target) {
        router.push({
          pathname: '/chapter/[number]',
          params: {
            number: String(target.chapter),
            ...(target.verse ? { verse: String(target.verse) } : {}),
          },
        });
      }
    };

    Linking.getInitialURL()
      .then(handleUrl)
      .catch(() => {});

    const sub = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    return () => sub.remove();
  }, [ready, router]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style={isLight ? 'dark' : 'light'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="chapter/[number]" />
        <Stack.Screen name="highlights" />
        <Stack.Screen
          name="subscription"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
