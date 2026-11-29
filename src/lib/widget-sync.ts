/**
 * Pushes the latest Shloka of the Day, daily goal progress, and streak count
 * to the native Android/iOS home-screen widget.
 */

import { Platform } from 'react-native';

import type { TranslationId } from '@/constants/settings-options';
import { getChapter, getVerseOfTheDay, resolveTranslation } from '@/data';
import { translate } from '@/i18n';
import { getStreakInfo } from '@/lib/habits';
import { ShlokaWidget } from '@/widgets/shloka-widget';

export function syncShlokaWidget(opts: {
  language: string;
  translationId: TranslationId;
  dailyGoal: number;
  dailyReads: Record<string, string[]>;
}): void {
  if (Platform.OS === 'web') return;

  try {
    const daily = getVerseOfTheDay();
    const chapter = getChapter(daily.chapter);
    const resolved = resolveTranslation(daily, opts.translationId);
    const streak = getStreakInfo(opts.dailyReads, opts.dailyGoal);

    ShlokaWidget.updateSnapshot({
      refText: daily.ref,
      chapterTitle: chapter?.transliteration ?? `Chapter ${daily.chapter}`,
      devanagari: daily.devanagari.replace(/\n+/g, ' '),
      translation: (resolved?.text ?? daily.iast).replace(/\s+/g, ' ').trim(),
      todayCount: streak.todayCount,
      dailyGoal: streak.goal,
      streakDays: streak.currentStreak,
      streakLabel:
        streak.currentStreak > 0
          ? translate('home.bestStreak', opts.language, { count: streak.currentStreak }).replace(
              /^.*:\s*/,
              ''
            )
          : `${streak.todayCount}/${streak.goal}`,
      progressLabel: `${streak.todayCount}/${streak.goal}`,
    });
  } catch {
    // Ignore when running without the native widget module (e.g. Expo Go / Jest).
  }
}
