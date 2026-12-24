import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AdBanner } from '@/components/ad-banner';
import { DailyGoalSheet, ReminderSheet } from '@/components/pickers';
import { ProgressBar } from '@/components/progress-bar';
import { ScreenShell, useScreenContentPadding } from '@/components/screen-shell';
import { VerseCard } from '@/components/verse-card';
import { CHAPTERS, TOTAL_VERSES, VERSES, getChapter, getVerseOfTheDay } from '@/data';
import { FontFamily, Radius, Space } from '@/constants/theme';
import { useReadingTheme } from '@/hooks/use-reading-theme';
import { formatTime12h, useT, type TranslationKey } from '@/i18n';
import { formatShortDate } from '@/lib/format';
import { getStreakInfo } from '@/lib/habits';
import { tapFeedback } from '@/lib/haptics';
import { shareApp } from '@/lib/share';
import { useLibrary } from '@/store/library';
import { useSettings } from '@/store/settings';

type HomeSheet = 'goal' | 'reminder' | null;

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useReadingTheme();
  const contentPadding = useScreenContentPadding(true);
  const t = useT();

  const isPremium = useSettings((state) => state.isPremium);
  const appLanguage = useSettings((state) => state.appLanguage);
  const dailyGoal = useSettings((state) => state.dailyGoal);
  const reminderEnabled = useSettings((state) => state.reminderEnabled);
  const reminderHour = useSettings((state) => state.reminderHour);
  const reminderMinute = useSettings((state) => state.reminderMinute);

  const lastRead = useLibrary((state) => state.lastRead);
  const dailyReads = useLibrary((state) => state.dailyReads);
  const readCount = useLibrary((state) => Object.keys(state.read).length);
  const highlightCount = useLibrary((state) => Object.keys(state.highlights).length);
  const bookmarkCount = useLibrary((state) => Object.keys(state.bookmarks).length);

  const [sheet, setSheet] = useState<HomeSheet>(null);

  // Recomputed only when the screen mounts; a day boundary mid-session is not
  // worth a timer that would re-render the whole feed.
  const daily = useMemo(() => getVerseOfTheDay(), []);
  const streak = useMemo(() => getStreakInfo(dailyReads, dailyGoal), [dailyReads, dailyGoal]);

  const continueChapter = lastRead ? getChapter(lastRead.chapter) : undefined;
  const overallProgress = readCount / TOTAL_VERSES;

  return (
    <ScreenShell
      title={t('home.title')}
      subtitle={t('home.subtitle', { chapters: CHAPTERS.length, verses: TOTAL_VERSES })}
      right={
        isPremium ? (
          <View style={[styles.crownPill, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name="star" size={12} color={colors.gold} />
            <Text style={[styles.crownText, { color: colors.gold }]}>PRO</Text>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Unlock premium"
            onPress={() => {
              tapFeedback();
              router.push('/subscription');
            }}
            style={({ pressed }) => [
              styles.crownButton,
              {
                borderColor: `${colors.gold}66`,
                backgroundColor: `${colors.gold}14`,
                opacity: pressed ? 0.6 : 1,
              },
            ]}>
            <Ionicons name="star" size={16} color={colors.gold} />
          </Pressable>
        )
      }>
      <ScrollView
        contentContainerStyle={[styles.content, contentPadding]}
        showsVerticalScrollIndicator={false}>
        {/* Daily Habit & Goal ---------------------------------------------- */}
        <View
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.habitTopRow}>
            <View style={styles.streakBadge}>
              <Ionicons
                name={streak.currentStreak > 0 ? 'flame' : 'flame-outline'}
                size={16}
                color={streak.currentStreak > 0 ? colors.gold : colors.textTertiary}
              />
              <Text style={[styles.streakText, { color: colors.text }]}>
                {streak.currentStreak > 0
                  ? t('home.streakCount', { count: streak.currentStreak })
                  : t('home.streakZero')}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                tapFeedback();
                setSheet('goal');
              }}
              style={({ pressed }) => [
                styles.goalChip,
                { backgroundColor: colors.accentSoft, opacity: pressed ? 0.7 : 1 },
              ]}>
              <Text style={[styles.goalChipText, { color: colors.accent }]}>
                {t('home.dailyGoalEdit', { goal: streak.goal })}
              </Text>
            </Pressable>
          </View>

          <View style={styles.habitProgressBlock}>
            <View style={styles.habitMetaRow}>
              <Text
                style={[
                  styles.habitStatus,
                  { color: streak.goalMetToday ? colors.gold : colors.textSecondary },
                ]}>
                {streak.goalMetToday
                  ? t('home.dailyGoalMet')
                  : t('home.dailyGoalRemaining', { remaining: streak.remainingToday })}
              </Text>
              <Text style={[styles.habitCounter, { color: colors.text }]}>
                {t('home.dailyGoalTodayCount', { count: streak.todayCount, goal: streak.goal })}
              </Text>
            </View>

            <ProgressBar
              value={streak.progress}
              height={8}
              tint={streak.goalMetToday ? colors.gold : colors.accent}
            />
          </View>

          {/* 7-day habit strip */}
          <View style={styles.weekRow}>
            {streak.last7Days.map((day) => {
              const weekdayKey = `weekday.short.${day.weekdayIndex}` as TranslationKey;
              return (
                <View key={day.dateKey} style={styles.weekDay}>
                  <View
                    style={[
                      styles.dayCircle,
                      {
                        backgroundColor: day.met
                          ? colors.accent
                          : day.count > 0
                            ? colors.accentSoft
                            : colors.surfaceAlt,
                        borderColor: day.isToday ? colors.accent : 'transparent',
                        borderWidth: day.isToday ? 1.5 : 0,
                      },
                    ]}>
                    {day.met ? (
                      <Ionicons name="checkmark" size={14} color={colors.accentText} />
                    ) : (
                      <Text
                        style={[
                          styles.dayCount,
                          { color: day.count > 0 ? colors.accent : colors.textTertiary },
                        ]}>
                        {day.count > 0 ? day.count : '·'}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.dayLabel,
                      {
                        color: day.isToday ? colors.text : colors.textTertiary,
                        fontFamily: day.isToday ? FontFamily.uiBold : FontFamily.uiMedium,
                      },
                    ]}>
                    {t(weekdayKey)}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={[styles.habitFooter, { borderTopColor: colors.hairline }]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                tapFeedback();
                setSheet('reminder');
              }}
              style={({ pressed }) => [styles.reminderLink, { opacity: pressed ? 0.65 : 1 }]}>
              <Ionicons
                name={reminderEnabled ? 'notifications' : 'notifications-outline'}
                size={15}
                color={reminderEnabled ? colors.accent : colors.textSecondary}
              />
              <Text
                style={[
                  styles.reminderLinkText,
                  { color: reminderEnabled ? colors.accent : colors.textSecondary },
                ]}>
                {reminderEnabled
                  ? t('home.reminderSet', { time: formatTime12h(reminderHour, reminderMinute) })
                  : t('home.reminderOff')}
              </Text>
            </Pressable>

            <Text style={[styles.bestStreak, { color: colors.textTertiary }]}>
              {t('home.bestStreak', { count: streak.bestStreak })}
            </Text>
          </View>
        </View>

        {/* Continue reading ------------------------------------------------- */}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            tapFeedback();
            if (lastRead)
              router.push({
                pathname: '/chapter/[number]',
                params: { number: String(lastRead.chapter), verse: String(lastRead.verse) },
              });
            else router.push({ pathname: '/chapter/[number]', params: { number: '1' } });
          }}
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.75 : 1,
            },
          ]}>
          <View style={styles.cardTopRow}>
            <Text style={[styles.eyebrow, { color: colors.textTertiary }]}>
              {lastRead ? t('home.continueReading') : t('home.beginHere')}
            </Text>
            <Ionicons name="arrow-forward" size={15} color={colors.accent} />
          </View>

          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {continueChapter ? continueChapter.transliteration : getChapter(1)?.transliteration}
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
            {continueChapter
              ? `${t('home.chapterNum', { number: continueChapter.number })} · ${continueChapter.english}`
              : getChapter(1)?.english}
          </Text>

          <View style={styles.progressBlock}>
            <ProgressBar
              value={
                continueChapter && lastRead && continueChapter.verseCount > 0
                  ? lastRead.verse / continueChapter.verseCount
                  : 0
              }
            />
            <Text style={[styles.caption, { color: colors.textTertiary }]}>
              {lastRead
                ? t('home.verseProgress', {
                    verse: lastRead.verse,
                    total: continueChapter?.verseCount ?? 0,
                  })
                : t('home.versesReadCount', { read: readCount, total: TOTAL_VERSES })}
            </Text>
          </View>
        </Pressable>

        {/* Guided Study Plans ---------------------------------------------- */}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            tapFeedback();
            router.push('/plans');
          }}
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.78 : 1,
            },
          ]}>
          <View style={styles.cardTopRow}>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>GUIDED STUDY PLANS</Text>
            <Ionicons name="arrow-forward" size={15} color={colors.accent} />
          </View>
          <Text style={[styles.cardTitle, { color: colors.text, fontSize: 19 }]}>
            Calm, Purpose, Focus & Healing
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
            6 multi-day paths with explanations, audio chanting & reflection journal
          </Text>
        </Pressable>

        {/* Shloka of the day ----------------------------------------------- */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('home.shlokaOfTheDay')}
          </Text>
          <Text style={[styles.sectionMeta, { color: colors.textTertiary }]}>
            {formatShortDate()}
          </Text>
        </View>

        <VerseCard verse={daily} />

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            tapFeedback();
            router.push({
              pathname: '/chapter/[number]',
              params: { number: String(daily.chapter), verse: String(daily.verse) },
            });
          }}
          style={({ pressed }) => [
            styles.textButton,
            { backgroundColor: colors.accentSoft, opacity: pressed ? 0.7 : 1 },
          ]}>
          <Text style={[styles.textButtonLabel, { color: colors.accent }]}>
            {t('home.readInContext')}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.accent} />
        </Pressable>

        {/* Progress -------------------------------------------------------- */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('home.yourProgress')}
          </Text>
        </View>

        <View
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{readCount}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                {t('home.statRead')}
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.hairline }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{highlightCount}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                {t('home.statHighlighted')}
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.hairline }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{bookmarkCount}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                {t('home.statSaved')}
              </Text>
            </View>
          </View>

          <ProgressBar value={overallProgress} height={8} />
          <Text style={[styles.caption, { color: colors.textTertiary }]}>
            {t('home.percentOfGita', { percent: Math.round(overallProgress * 100) })}
          </Text>
        </View>

        {/* Shortcuts ------------------------------------------------------- */}
        <View style={styles.shortcutRow}>
          <Shortcut
            icon="color-wand-outline"
            label={t('home.highlights')}
            count={highlightCount}
            onPress={() => router.push('/highlights')}
          />
          <Shortcut
            icon="bookmark-outline"
            label={t('home.saved')}
            count={bookmarkCount}
            onPress={() => router.push('/highlights?tab=bookmarks')}
          />
        </View>

        {/* Share & user acquisition ---------------------------------------- */}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            tapFeedback();
            shareApp({
              language: appLanguage,
              streakDays: streak.currentStreak,
              source: 'home',
            }).catch(() => {});
          }}
          style={({ pressed }) => [
            styles.inviteCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.75 : 1,
            },
          ]}>
          <View style={[styles.inviteIcon, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name="share-social-outline" size={18} color={colors.accent} />
          </View>
          <View style={styles.inviteText}>
            <Text style={[styles.inviteTitle, { color: colors.text }]}>{t('share.appTitle')}</Text>
            <Text style={[styles.inviteSub, { color: colors.textSecondary }]}>
              {t('share.appSubtitle')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
        </Pressable>

        <AdBanner placement="home" />

        {VERSES.length < TOTAL_VERSES ? (
          <View
            style={[styles.note, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="information-circle-outline" size={16} color={colors.textTertiary} />
            <Text style={[styles.noteText, { color: colors.textTertiary }]}>
              {t('home.corpusNote', { loaded: VERSES.length, total: TOTAL_VERSES })}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <DailyGoalSheet visible={sheet === 'goal'} onClose={() => setSheet(null)} />
      <ReminderSheet visible={sheet === 'reminder'} onClose={() => setSheet(null)} />
    </ScreenShell>
  );
}

function Shortcut({
  icon,
  label,
  count,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  count: number;
  onPress: () => void;
}) {
  const { colors } = useReadingTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.shortcut,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <Ionicons name={icon} size={19} color={colors.accent} />
      <Text style={[styles.shortcutLabel, { color: colors.text }]}>{label}</Text>
      <Text style={[styles.shortcutCount, { color: colors.textTertiary }]}>{count}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { gap: Space.md },
  card: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.lg,
    gap: Space.sm,
  },
  habitTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  streakText: {
    fontFamily: FontFamily.uiBold,
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  goalChip: {
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  goalChipText: {
    fontFamily: FontFamily.uiSemibold,
    fontSize: 11.5,
  },
  habitProgressBlock: { gap: 6, marginTop: Space.xs },
  habitMetaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Space.sm,
  },
  habitStatus: { fontFamily: FontFamily.uiMedium, fontSize: 12.5, flex: 1 },
  habitCounter: { fontFamily: FontFamily.uiSemibold, fontSize: 12.5 },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Space.sm,
  },
  weekDay: { alignItems: 'center', gap: 5 },
  dayCircle: {
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCount: { fontFamily: FontFamily.uiSemibold, fontSize: 11.5 },
  dayLabel: { fontSize: 11 },
  habitFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Space.xs,
    paddingTop: Space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  reminderLink: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reminderLinkText: { fontFamily: FontFamily.uiSemibold, fontSize: 12.5 },
  bestStreak: { fontFamily: FontFamily.uiMedium, fontSize: 11.5 },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontFamily: FontFamily.uiSemibold,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  cardTitle: {
    fontFamily: FontFamily.serifMedium,
    fontSize: 24,
    letterSpacing: -0.3,
    marginTop: Space.xs,
  },
  cardSubtitle: { fontFamily: FontFamily.ui, fontSize: 13.5 },
  progressBlock: { marginTop: Space.sm, gap: 6 },
  caption: { fontFamily: FontFamily.ui, fontSize: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: Space.lg,
    marginBottom: Space.xs,
  },
  sectionTitle: {
    fontFamily: FontFamily.uiBold,
    fontSize: 19,
    letterSpacing: -0.4,
  },
  sectionMeta: { fontFamily: FontFamily.uiMedium, fontSize: 12.5 },
  textButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: Space.md,
    borderRadius: Radius.md,
  },
  textButtonLabel: { fontFamily: FontFamily.uiSemibold, fontSize: 14 },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Space.md,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontFamily: FontFamily.uiBold, fontSize: 22, letterSpacing: -0.6 },
  statLabel: { fontFamily: FontFamily.ui, fontSize: 11.5 },
  statDivider: { width: StyleSheet.hairlineWidth, height: 26 },
  shortcutRow: { flexDirection: 'row', gap: Space.md, marginTop: Space.xs },
  shortcut: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    padding: Space.lg,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  shortcutLabel: { fontFamily: FontFamily.uiSemibold, fontSize: 14, flex: 1 },
  shortcutCount: { fontFamily: FontFamily.uiSemibold, fontSize: 13 },
  inviteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  inviteIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteText: { flex: 1, gap: 2 },
  inviteTitle: { fontFamily: FontFamily.uiSemibold, fontSize: 14.5 },
  inviteSub: { fontFamily: FontFamily.ui, fontSize: 12 },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.sm,
    padding: Space.md,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: Space.md,
  },
  noteText: { flex: 1, fontFamily: FontFamily.ui, fontSize: 12, lineHeight: 17 },
  crownButton: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  crownText: { fontFamily: FontFamily.uiBold, fontSize: 11, letterSpacing: 0.6 },
});
