import { Share } from 'react-native';

import { SEED_VERSES } from '@/data/corpus';
import {
  PLAY_STORE_URL,
  WEB_SHARE_URL,
  buildAppInviteMessage,
  buildVerseDeepLink,
  buildVerseShareMessage,
  buildVerseShareUrl,
  parseIncomingVerseUrl,
  shareApp,
} from '@/lib/share';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('share URL builders', () => {
  it('builds custom-scheme and web share links for verses', () => {
    expect(buildVerseDeepLink('2.47')).toBe('gitareader://chapter/2?verse=47');
    expect(buildVerseShareUrl('2.47')).toBe(`${WEB_SHARE_URL}?v=2.47`);
  });

  it('parses both web share links and custom-scheme links', () => {
    expect(parseIncomingVerseUrl(`${WEB_SHARE_URL}?v=2.47`)).toEqual({
      chapter: 2,
      verse: 47,
    });
    expect(parseIncomingVerseUrl('gitareader://chapter/12?verse=13')).toEqual({
      chapter: 12,
      verse: 13,
    });
    expect(parseIncomingVerseUrl('https://example.com/unknown')).toBeNull();
  });
});

describe('share messages', () => {
  const verse = SEED_VERSES.find((candidate) => candidate.ref === '2.47') ?? SEED_VERSES[0];

  it('includes Sanskrit, translation, citation, and acquisition deep link', () => {
    const msg = buildVerseShareMessage({
      verse,
      translationText: verse.translations.editorial,
      language: 'en',
    });

    expect(msg).toContain(verse.devanagari);
    expect(msg).toContain(`— Bhagavad Gita ${verse.ref}`);
    expect(msg).toContain(buildVerseShareUrl(verse.ref));
  });

  it('highlights active streak when inviting friends', () => {
    const msg = buildAppInviteMessage({ language: 'en', streakDays: 5 });
    expect(msg).toContain('5-day');
    expect(msg).toContain(WEB_SHARE_URL);
    expect(msg).toContain(PLAY_STORE_URL);
  });

  it('opens the native Share sheet for app invites', async () => {
    const spy = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });

    await shareApp({ language: 'hi', streakDays: 2, source: 'home' });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0][0].message)).toContain(WEB_SHARE_URL);
  });
});
