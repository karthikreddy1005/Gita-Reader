/**
 * Lightweight, compile-time-checked Indian language localisation.
 *
 * All 10 languages in `APP_LANGUAGES` are bundled offline with zero async
 * loading delay, and TypeScript guarantees every language defines every key.
 */

import type { AppLanguageId } from '@/constants/settings-options';
import { useSettings } from '@/store/settings';

import { bn } from './translations/bn';
import { en, type TranslationDict, type TranslationKey } from './translations/en';
import { gu } from './translations/gu';
import { hi } from './translations/hi';
import { kn } from './translations/kn';
import { ml } from './translations/ml';
import { mr } from './translations/mr';
import { pa } from './translations/pa';
import { ta } from './translations/ta';
import { te } from './translations/te';

export type { TranslationKey, TranslationDict };

const DICTIONARIES: Record<AppLanguageId, TranslationDict> = {
  en,
  hi,
  bn,
  ta,
  te,
  mr,
  gu,
  kn,
  ml,
  pa,
};

function resolveDict(lang: string | undefined): TranslationDict {
  if (lang && lang in DICTIONARIES) {
    return DICTIONARIES[lang as AppLanguageId];
  }
  return en;
}

export function translate(
  key: TranslationKey,
  lang: string | undefined = 'en',
  params?: Record<string, string | number>
): string {
  const dict = resolveDict(lang);
  let template = dict[key] ?? en[key] ?? key;
  if (!params) return template;

  for (const [paramKey, value] of Object.entries(params)) {
    template = template.replaceAll(`{${paramKey}}`, String(value));
  }
  return template;
}

export function useT() {
  const appLanguage = useSettings((state) => state.appLanguage);
  return (key: TranslationKey, params?: Record<string, string | number>) =>
    translate(key, appLanguage, params);
}

export function formatTime12h(hour: number, minute: number): string {
  const h = ((hour % 24) + 24) % 24;
  const m = Math.max(0, Math.min(59, Math.floor(minute)));
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export { DICTIONARIES };
