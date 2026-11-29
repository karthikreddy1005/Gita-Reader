/**
 * User-acquisition sharing and deep-link routing.
 *
 * Every shared verse and app invite includes a web deep link that routes
 * existing readers straight to the verse (`gitareader://chapter/X?verse=Y`)
 * and sends new users to the Play Store install page.
 */

import { Share } from 'react-native';

import type { Verse } from '@/data';
import { parseRef } from '@/constants/chapters';
import { translate } from '@/i18n';
import { trackEvent } from '@/lib/analytics';

export const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=app.gitareader.mobile&referrer=utm_source%3Dshare%26utm_medium%3Dapp';

export const WEB_SHARE_URL = 'https://karthikreddy1005.github.io/gitareader/';

export function buildVerseDeepLink(ref: string): string {
  const parsed = parseRef(ref);
  if (!parsed) return 'gitareader://';
  return `gitareader://chapter/${parsed.chapter}?verse=${parsed.verse}`;
}

export function buildVerseShareUrl(ref: string): string {
  const parsed = parseRef(ref);
  if (!parsed) return WEB_SHARE_URL;
  return `${WEB_SHARE_URL}?v=${parsed.chapter}.${parsed.verse}`;
}

export function buildAppShareUrl(source = 'invite'): string {
  return `${WEB_SHARE_URL}?utm_source=${encodeURIComponent(source)}`;
}

/**
 * Extracts a `{ chapter, verse }` target from either custom-scheme URLs
 * (`gitareader://chapter/2?verse=47`) or web deep links
 * (`https://karthikreddy1005.github.io/gitareader/?v=2.47`).
 */
export function parseIncomingVerseUrl(
  rawUrl: string
): { chapter: number; verse?: number } | null {
  try {
    const url = new URL(rawUrl);
    const vParam = url.searchParams.get('v');
    if (vParam) {
      const parsed = parseRef(vParam);
      if (parsed) return parsed;
    }

    const fullPath = `${url.host}${url.pathname}`;
    const chapterMatch = /\/?chapter\/(\d{1,2})/.exec(fullPath);
    if (chapterMatch) {
      const chapter = Number(chapterMatch[1]);
      if (chapter >= 1 && chapter <= 18) {
        const verseParam = url.searchParams.get('verse');
        const verse = verseParam ? Number(verseParam) : undefined;
        return Number.isFinite(verse) && verse! > 0 ? { chapter, verse } : { chapter };
      }
    }
  } catch {
    // Ignore malformed URLs.
  }
  return null;
}

export function buildVerseShareMessage({
  verse,
  translationText,
  language,
}: {
  verse: Verse;
  translationText?: string | null;
  language: string;
}): string {
  const lines = [verse.devanagari, '', verse.iast];
  if (translationText) lines.push('', translationText);
  lines.push(
    '',
    `— Bhagavad Gita ${verse.ref}`,
    '',
    translate('share.verseCta', language),
    buildVerseShareUrl(verse.ref)
  );
  return lines.join('\n');
}

export function buildAppInviteMessage({
  language,
  streakDays = 0,
}: {
  language: string;
  streakDays?: number;
}): string {
  const lead =
    streakDays > 0
      ? translate('share.appMessageStreak', language, { streak: streakDays })
      : translate('share.appMessage', language);

  return [
    lead,
    buildAppShareUrl('invite'),
    `${translate('share.playStoreLabel', language)} ${PLAY_STORE_URL}`,
  ].join('\n');
}

export function shareVerse({
  verse,
  translationText,
  language,
}: {
  verse: Verse;
  translationText?: string | null;
  language: string;
}): Promise<void> {
  const message = buildVerseShareMessage({ verse, translationText, language });
  trackEvent('share_verse', { ref: verse.ref });
  return Share.share({ message, url: buildVerseShareUrl(verse.ref) }).then(
    () => undefined,
    () => undefined
  );
}

export function shareApp({
  language,
  streakDays = 0,
  source = 'invite',
}: {
  language: string;
  streakDays?: number;
  source?: string;
}): Promise<void> {
  const message = buildAppInviteMessage({ language, streakDays });
  trackEvent('share_app', { source, streak_days: streakDays });
  return Share.share({ message, url: buildAppShareUrl(source) }).then(
    () => undefined,
    () => undefined
  );
}
