/**
 * User-selectable preferences and the option lists the pickers render.
 */

export type TextSizeId = 'small' | 'medium' | 'large' | 'xlarge';

export type TextSizeOption = {
  id: TextSizeId;
  name: string;
  subtitle: string;
  /** Multiplier applied to reading + body type. Titles stay fixed so layout holds. */
  factor: number;
  label: string;
};

export const TEXT_SIZES: TextSizeOption[] = [
  { id: 'small', name: 'Small', subtitle: 'Compact size', factor: 0.88, label: '88%' },
  { id: 'medium', name: 'Medium', subtitle: 'Standard default', factor: 1, label: '100%' },
  { id: 'large', name: 'Large', subtitle: 'Enhanced readability', factor: 1.14, label: '114%' },
  {
    id: 'xlarge',
    name: 'Extra Large',
    subtitle: 'Maximum visibility',
    factor: 1.28,
    label: '128%',
  },
];

export const DEFAULT_TEXT_SIZE: TextSizeId = 'medium';

export function getTextSize(id: string | undefined): TextSizeOption {
  return TEXT_SIZES.find((size) => size.id === id) ?? TEXT_SIZES[1];
}

// ---------------------------------------------------------------------------
// Translations
//
// Every entry here must be public domain or clearly attributed with verified
// rights. Sanskrit is PD by age; Arnold/Telang/Wilkins are 18th/19th century
// global PD; Shri Purohit Swami (1935, d. 1941) is PD in India (since 2001) and
// the UK (since 2011; US term ends Jan 2031). Anything still under active
// commercial copyright (Prabhupada/BBT, Gita Press, Radhakrishnan, Sivananda)
// must not be added without a licence.
// ---------------------------------------------------------------------------

export type TranslationId = 'editorial' | 'purohit' | 'arnold' | 'telang' | 'wilkins' | 'none';

export type TranslationOption = {
  id: TranslationId;
  name: string;
  subtitle: string;
  year?: number;
  badge: string;
};

export const TRANSLATIONS: TranslationOption[] = [
  {
    id: 'editorial',
    name: 'Plain English',
    subtitle: 'Curated modern draft (43 key verses; others use Purohit Swami)',
    badge: 'EN',
  },
  {
    id: 'purohit',
    name: 'Shri Purohit Swami',
    subtitle: 'The Geeta — all 700 verses (PD in India & UK)',
    year: 1935,
    badge: 'EN',
  },
  {
    id: 'arnold',
    name: 'Edwin Arnold',
    subtitle: 'The Song Celestial — verse rendering',
    year: 1885,
    badge: 'EN',
  },
  {
    id: 'telang',
    name: 'K. T. Telang',
    subtitle: 'Sacred Books of the East — prose',
    year: 1882,
    badge: 'EN',
  },
  {
    id: 'wilkins',
    name: 'Charles Wilkins',
    subtitle: 'The first English translation',
    year: 1785,
    badge: 'EN',
  },
  {
    id: 'none',
    name: 'Sanskrit only',
    subtitle: 'Devanagari and transliteration, no translation',
    badge: 'SA',
  },
];

export const DEFAULT_TRANSLATION: TranslationId = 'purohit';

export function getTranslation(id: string | undefined): TranslationOption {
  return TRANSLATIONS.find((t) => t.id === id) ?? TRANSLATIONS[0];
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------

export type ScriptMode = 'devanagari' | 'iast' | 'both';

export const SCRIPT_MODES: { id: ScriptMode; name: string; subtitle: string }[] = [
  { id: 'both', name: 'Devanagari + IAST', subtitle: 'Original with romanised transliteration' },
  { id: 'devanagari', name: 'Devanagari only', subtitle: 'देवनागरी' },
  { id: 'iast', name: 'IAST only', subtitle: 'Roman transliteration with diacritics' },
];

export const DEFAULT_SCRIPT_MODE: ScriptMode = 'both';

// ---------------------------------------------------------------------------
// App language
// ---------------------------------------------------------------------------

export type AppLanguageId = 'en' | 'hi' | 'bn' | 'ta' | 'te' | 'mr' | 'gu' | 'kn' | 'ml' | 'pa';

export type AppLanguageOption = {
  id: AppLanguageId;
  name: string;
  nativeName: string;
  code: string;
  available: boolean;
};

export const APP_LANGUAGES: AppLanguageOption[] = [
  { id: 'en', name: 'English', nativeName: 'English', code: 'EN', available: true },
  { id: 'hi', name: 'Hindi', nativeName: 'हिन्दी', code: 'HI', available: true },
  { id: 'bn', name: 'Bengali', nativeName: 'বাংলা', code: 'BN', available: true },
  { id: 'ta', name: 'Tamil', nativeName: 'தமிழ்', code: 'TA', available: true },
  { id: 'te', name: 'Telugu', nativeName: 'తెలుగు', code: 'TE', available: true },
  { id: 'mr', name: 'Marathi', nativeName: 'मराठी', code: 'MR', available: true },
  { id: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', code: 'GU', available: true },
  { id: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', code: 'KN', available: true },
  { id: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', code: 'ML', available: true },
  { id: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', code: 'PA', available: true },
];

export const DEFAULT_APP_LANGUAGE: AppLanguageId = 'en';

export function isSupportedLanguage(id: string | null | undefined): id is AppLanguageId {
  return Boolean(id && APP_LANGUAGES.some((lang) => lang.id === id));
}

export function getAppLanguage(id: string | undefined): AppLanguageOption {
  return APP_LANGUAGES.find((l) => l.id === id) ?? APP_LANGUAGES[0];
}
