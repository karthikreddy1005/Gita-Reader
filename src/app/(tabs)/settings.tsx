import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppLanguageSheet,
  DailyGoalSheet,
  ReminderSheet,
  ScriptSheet,
  TextSizeSheet,
  ThemeSheet,
  TranslationSheet,
} from '@/components/pickers';
import { ScreenShell, useScreenContentPadding } from '@/components/screen-shell';
import { SectionLabel, SettingsGroup, SettingsRow } from '@/components/settings-row';
import { CHAPTERS, TOTAL_VERSES, VERSES } from '@/data';
import { getTheme } from '@/constants/reading-themes';
import { getAppLanguage, getTextSize, getTranslation } from '@/constants/settings-options';
import { FontFamily, Radius, Space } from '@/constants/theme';
import { useReadingTheme } from '@/hooks/use-reading-theme';
import { formatTime12h, useT } from '@/i18n';
import { showPrivacyOptions, useAdsReady } from '@/lib/ads';
import { getStreakInfo } from '@/lib/habits';
import { tapFeedback } from '@/lib/haptics';
import { ensureNotificationPermission, syncLockScreenShloka } from '@/lib/notifications';
import { shareApp } from '@/lib/share';
import { useLibrary } from '@/store/library';
import { useSettings } from '@/store/settings';

type SheetName =
  | 'goal'
  | 'reminder'
  | 'theme'
  | 'textSize'
  | 'translation'
  | 'script'
  | 'language'
  | null;

export default function SettingsScreen() {
  const router = useRouter();
  const { colors } = useReadingTheme();
  const contentPadding = useScreenContentPadding(true);
  const t = useT();

  const settings = useSettings();
  const privacyOptionsRequired = useAdsReady((state) => state.privacyOptionsRequired);
  const resetLibrary = useLibrary((state) => state.reset);
  const dailyReads = useLibrary((state) => state.dailyReads);
  const readCount = useLibrary((state) => Object.keys(state.read).length);
  const highlightCount = useLibrary((state) => Object.keys(state.highlights).length);
  const bookmarkCount = useLibrary((state) => Object.keys(state.bookmarks).length);

  const [sheet, setSheet] = useState<SheetName>(null);

  const theme = getTheme(settings.themeId);
  const textSize = getTextSize(settings.textSizeId);
  const translation = getTranslation(settings.translationId);
  const appLanguage = getAppLanguage(settings.appLanguage);
  const streak = useMemo(
    () => getStreakInfo(dailyReads, settings.dailyGoal),
    [dailyReads, settings.dailyGoal]
  );

  const scriptLabel =
    settings.scriptMode === 'both' ? 'द+A' : settings.scriptMode === 'iast' ? 'IAST' : 'देव';

  const onToggleLockScreenShloka = async () => {
    const next = !settings.lockScreenVerseEnabled;
    if (next) {
      const granted = await ensureNotificationPermission();
      if (!granted) {
        Alert.alert(t('sheet.reminderPermissionTitle'), t('sheet.reminderPermissionBody'));
        return;
      }
    }
    settings.setLockScreenVerseEnabled(next);
    await syncLockScreenShloka({
      enabled: next,
      language: settings.appLanguage,
      translationId: settings.translationId,
      dailyGoal: settings.dailyGoal,
      dailyReads,
    });
  };

  return (
    <ScreenShell title={t('settings.title')} subtitle={t('settings.subtitle')}>
      <ScrollView
        contentContainerStyle={[styles.content, contentPadding]}
        showsVerticalScrollIndicator={false}>
        {/* Profile --------------------------------------------------------- */}
        <View
          style={[styles.profile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.avatarLetter, { color: colors.accent }]}>गी</Text>
          </View>
          <View style={styles.profileText}>
            <Text style={[styles.profileName, { color: colors.text }]}>
              {t('settings.readerName')}
            </Text>
            <Text style={[styles.profileMeta, { color: colors.textSecondary }]}>
              {t('settings.profileMeta', {
                read: readCount,
                highlights: highlightCount,
                bookmarks: bookmarkCount,
              })}
            </Text>
          </View>
        </View>

        {/* Premium --------------------------------------------------------- */}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            tapFeedback();
            router.push('/subscription');
          }}
          style={({ pressed }) => [
            styles.premium,
            {
              backgroundColor: `${colors.gold}0F`,
              borderColor: `${colors.gold}80`,
              opacity: pressed ? 0.75 : 1,
            },
          ]}>
          <View style={[styles.premiumIcon, { backgroundColor: `${colors.gold}1F` }]}>
            <Ionicons name="star" size={18} color={colors.gold} />
          </View>

          <View style={styles.premiumText}>
            <View style={styles.premiumTitleRow}>
              <Text style={[styles.premiumTitle, { color: colors.text }]}>
                {settings.isPremium ? t('settings.premiumActive') : t('settings.unlockPremium')}
              </Text>
              <View style={[styles.proBadge, { backgroundColor: colors.gold }]}>
                <Text style={[styles.proBadgeText, { color: '#1A1206' }]}>PRO</Text>
              </View>
            </View>
            <Text style={[styles.premiumSubtitle, { color: colors.textSecondary }]}>
              {settings.isPremium ? t('settings.premiumThanks') : t('settings.premiumPitch')}
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={17} color={colors.gold} />
        </Pressable>

        {/* Habits & Notifications ------------------------------------------ */}
        <SectionLabel>{t('settings.sectionHabits')}</SectionLabel>
        <SettingsGroup>
          <SettingsRow
            icon="compass-outline"
            title="Guided Study Plans"
            subtitle="6 multi-day paths for calm, focus, duty & grief"
            value="6 plans"
            onPress={() => router.push('/plans')}
          />
          <SettingsRow
            icon="flame-outline"
            title={t('settings.dailyGoalTitle')}
            subtitle={t('settings.dailyGoalSubtitle', {
              verses: settings.dailyGoal,
              streak: streak.currentStreak,
            })}
            value={t('settings.dailyGoalValue', { verses: settings.dailyGoal })}
            onPress={() => setSheet('goal')}
          />
          <SettingsRow
            icon="notifications-outline"
            title={t('settings.reminderTitle')}
            subtitle={
              settings.reminderEnabled
                ? t('settings.reminderSubtitleOn', {
                    time: formatTime12h(settings.reminderHour, settings.reminderMinute),
                  })
                : t('settings.reminderSubtitleOff')
            }
            value={
              settings.reminderEnabled
                ? formatTime12h(settings.reminderHour, settings.reminderMinute)
                : t('common.off')
            }
            onPress={() => setSheet('reminder')}
          />
          {Platform.OS === 'android' ? (
            <SettingsRow
              icon="phone-portrait-outline"
              title={t('settings.lockScreenTitle')}
              subtitle={
                settings.lockScreenVerseEnabled
                  ? t('settings.lockScreenSubtitleOn')
                  : t('settings.lockScreenSubtitleOff')
              }
              value={settings.lockScreenVerseEnabled ? t('common.on') : t('common.off')}
              showChevron={false}
              onPress={() => {
                onToggleLockScreenShloka().catch(() => {});
              }}
            />
          ) : null}
          <SettingsRow
            icon="apps-outline"
            title={t('settings.widgetTitle')}
            subtitle={t('settings.widgetSubtitle')}
            onPress={() => Alert.alert(t('sheet.widgetGuideTitle'), t('sheet.widgetGuideBody'))}
          />
          <SettingsRow
            icon="share-social-outline"
            title={t('share.appTitle')}
            subtitle={t('share.appSubtitle')}
            last
            onPress={() => {
              shareApp({
                language: settings.appLanguage,
                streakDays: streak.currentStreak,
                source: 'settings',
              }).catch(() => {});
            }}
          />
        </SettingsGroup>

        {/* Settings -------------------------------------------------------- */}
        <View style={styles.sectionGap}>
          <SectionLabel>{t('settings.sectionReading')}</SectionLabel>
        </View>
        <SettingsGroup>
          <SettingsRow
            icon="bookmark-outline"
            title={t('settings.savedTitle')}
            subtitle={t('settings.savedSubtitle', { count: highlightCount + bookmarkCount })}
            onPress={() => router.push('/highlights')}
          />
          <SettingsRow
            icon="color-palette-outline"
            title={t('settings.themeTitle')}
            subtitle={theme.isLight ? t('settings.themeLight') : t('settings.themeDark')}
            value={theme.name.split(' / ')[0]}
            onPress={() => setSheet('theme')}
          />
          <SettingsRow
            icon="language-outline"
            title={t('settings.translationTitle')}
            subtitle={translation.name}
            value={translation.badge}
            onPress={() => setSheet('translation')}
          />
          <SettingsRow
            icon="text-outline"
            title={t('settings.scriptTitle')}
            subtitle={t('settings.scriptSubtitle')}
            value={scriptLabel}
            onPress={() => setSheet('script')}
          />
          <SettingsRow
            icon="globe-outline"
            title={t('settings.languageTitle')}
            subtitle={appLanguage.nativeName}
            value={appLanguage.code}
            onPress={() => setSheet('language')}
          />
          <SettingsRow
            icon="resize-outline"
            title={t('settings.textSizeTitle')}
            subtitle={textSize.subtitle}
            value={textSize.name.split(' ')[0]}
            onPress={() => setSheet('textSize')}
          />
          {privacyOptionsRequired ? (
            <SettingsRow
              icon="shield-checkmark-outline"
              title={t('settings.privacyTitle')}
              subtitle={t('settings.privacySubtitle')}
              onPress={() => {
                showPrivacyOptions().catch(() => {});
              }}
            />
          ) : null}
          <SettingsRow
            icon="analytics-outline"
            title={t('settings.analyticsTitle')}
            subtitle={t('settings.analyticsSubtitle')}
            value={settings.analyticsEnabled ? t('common.on') : t('common.off')}
            onPress={() => settings.setAnalyticsEnabled(!settings.analyticsEnabled)}
          />
          <SettingsRow
            icon="star-outline"
            title={t('settings.rateTitle')}
            last
            onPress={() => Alert.alert(t('settings.rateTitle'), t('settings.rateMessage'))}
          />
        </SettingsGroup>

        {/* Content --------------------------------------------------------- */}
        <View style={styles.sectionGap}>
          <SectionLabel>{t('settings.sectionContent')}</SectionLabel>
        </View>
        <SettingsGroup>
          <SettingsRow
            icon="library-outline"
            title={t('settings.corpusTitle')}
            subtitle={t('settings.corpusSubtitle', { loaded: VERSES.length, total: TOTAL_VERSES })}
            showChevron={false}
          />
          <SettingsRow
            icon="list-outline"
            title={t('settings.chaptersTitle')}
            subtitle={t('settings.chaptersSubtitle', { count: CHAPTERS.length })}
            showChevron={false}
            last
          />
        </SettingsGroup>

        {/* Local data ------------------------------------------------------ */}
        <View style={styles.sectionGap}>
          <SectionLabel>{t('settings.sectionDevice')}</SectionLabel>
        </View>
        <SettingsGroup>
          <SettingsRow
            icon="trash-outline"
            title={t('settings.clearTitle')}
            subtitle={t('settings.clearSubtitle')}
            showChevron={false}
            last
            onPress={() =>
              Alert.alert(t('settings.clearConfirmTitle'), t('settings.clearConfirmBody'), [
                { text: t('common.cancel'), style: 'cancel' },
                {
                  text: t('settings.clearConfirmButton'),
                  style: 'destructive',
                  onPress: () => {
                    resetLibrary();
                    Alert.alert(t('settings.clearedTitle'), t('settings.clearedBody'));
                  },
                },
              ])
            }
          />
        </SettingsGroup>

        <Text style={[styles.version, { color: colors.textTertiary }]}>
          Gita Reader {Constants.expoConfig?.version ?? '1.0.0'}
        </Text>
      </ScrollView>

      <DailyGoalSheet visible={sheet === 'goal'} onClose={() => setSheet(null)} />
      <ReminderSheet visible={sheet === 'reminder'} onClose={() => setSheet(null)} />
      <ThemeSheet visible={sheet === 'theme'} onClose={() => setSheet(null)} />
      <TextSizeSheet visible={sheet === 'textSize'} onClose={() => setSheet(null)} />
      <TranslationSheet visible={sheet === 'translation'} onClose={() => setSheet(null)} />
      <ScriptSheet visible={sheet === 'script'} onClose={() => setSheet(null)} />
      <AppLanguageSheet visible={sheet === 'language'} onClose={() => setSheet(null)} />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: { gap: Space.md },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.lg,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontFamily: FontFamily.devanagariSemibold, fontSize: 20 },
  profileText: { flex: 1, gap: 3 },
  profileName: { fontFamily: FontFamily.uiBold, fontSize: 19, letterSpacing: -0.4 },
  profileMeta: { fontFamily: FontFamily.ui, fontSize: 12.5 },
  premium: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radius.xl,
    borderWidth: 1,
  },
  premiumIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumText: { flex: 1, gap: 3 },
  premiumTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  premiumTitle: { fontFamily: FontFamily.uiBold, fontSize: 16.5, letterSpacing: -0.3 },
  proBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  proBadgeText: { fontFamily: FontFamily.uiBold, fontSize: 10, letterSpacing: 0.6 },
  premiumSubtitle: { fontFamily: FontFamily.ui, fontSize: 12.5 },
  sectionGap: { marginTop: Space.lg },
  version: {
    fontFamily: FontFamily.ui,
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: Space.xl,
  },
});
