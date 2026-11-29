import { APP_LANGUAGES } from '@/constants/settings-options';
import { DICTIONARIES, formatTime12h, translate } from '@/i18n';
import { en } from '@/i18n/translations/en';

describe('Indian language localisation', () => {
  it('marks all 10 Indian languages plus English as available', () => {
    const ids = APP_LANGUAGES.map((lang) => lang.id);
    expect(ids).toEqual(['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa']);
    expect(APP_LANGUAGES.every((lang) => lang.available)).toBe(true);
  });

  it('provides every translation key across all 10 dictionaries', () => {
    const expectedKeys = Object.keys(en).sort();
    for (const lang of APP_LANGUAGES) {
      const dict = DICTIONARIES[lang.id];
      expect(Object.keys(dict).sort()).toEqual(expectedKeys);
      for (const key of expectedKeys) {
        expect(dict[key as keyof typeof dict].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('interpolates parameters and falls back cleanly to English', () => {
    expect(translate('home.dailyGoalEdit', 'hi', { goal: 5 })).toContain('5');
    expect(translate('home.title', 'unknown-lang')).toBe('Bhagavad Gita');
  });

  it('formats 12-hour reminder times cleanly', () => {
    expect(formatTime12h(0, 5)).toBe('12:05 AM');
    expect(formatTime12h(7, 30)).toBe('7:30 AM');
    expect(formatTime12h(12, 0)).toBe('12:00 PM');
    expect(formatTime12h(21, 15)).toBe('9:15 PM');
  });
});
