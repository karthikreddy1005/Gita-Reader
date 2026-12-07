import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { getVerse } from '@/data';
import { READING_THEMES } from '@/constants/reading-themes';
import {
  APP_LANGUAGES,
  SCRIPT_MODES,
  TEXT_SIZES,
  TRANSLATIONS,
} from '@/constants/settings-options';
import { FontFamily, Radius, Space } from '@/constants/theme';
import { useReadingTheme } from '@/hooks/use-reading-theme';
import { formatTime12h, useT } from '@/i18n';
import { DAILY_GOAL_OPTIONS } from '@/lib/habits';
import { tapFeedback } from '@/lib/haptics';
import { sendTestReminderNotification, syncDailyReminder } from '@/lib/notifications';
import { useLibrary } from '@/store/library';
import { useSettings } from '@/store/settings';

import { OptionRow } from './option-row';
import { Sheet } from './sheet';

type SheetProps = { visible: boolean; onClose: () => void };

// ---------------------------------------------------------------------------
// Daily reading goal
// ---------------------------------------------------------------------------

export function DailyGoalSheet({ visible, onClose }: SheetProps) {
  const { dailyGoal, setDailyGoal } = useSettings();
  const { colors } = useReadingTheme();
  const t = useT();

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('sheet.dailyGoalTitle')}
      subtitle={t('sheet.dailyGoalSubtitle')}>
      {DAILY_GOAL_OPTIONS.map((option) => (
        <OptionRow
          key={option.verses}
          title={
            option.verses === 1
              ? t('sheet.dailyGoalOne')
              : t('sheet.dailyGoalOption', { verses: option.verses })
          }
          subtitle={option.subtitle}
          selected={dailyGoal === option.verses}
          leading={<Text style={[styles.badge, { color: colors.accent }]}>{option.label}</Text>}
          onPress={() => {
            setDailyGoal(option.verses);
            onClose();
          }}
        />
      ))}
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Daily reminder & lock-screen notification
// ---------------------------------------------------------------------------

const REMINDER_PRESETS: { hour: number; minute: number }[] = [
  { hour: 6, minute: 0 },
  { hour: 7, minute: 30 },
  { hour: 9, minute: 0 },
  { hour: 18, minute: 0 },
  { hour: 21, minute: 0 },
];

export function ReminderSheet({ visible, onClose }: SheetProps) {
  const {
    reminderEnabled,
    reminderHour,
    reminderMinute,
    appLanguage,
    translationId,
    dailyGoal,
    setReminderEnabled,
    setReminderTime,
  } = useSettings();
  const dailyReads = useLibrary((state) => state.dailyReads);
  const { colors } = useReadingTheme();
  const t = useT();

  const applyReminder = async (enabled: boolean, hour: number, minute: number) => {
    const result = await syncDailyReminder({
      enabled,
      hour,
      minute,
      language: appLanguage,
      translationId,
      dailyGoal,
      dailyReads,
    });
    if (enabled && !result.permissionGranted) {
      setReminderEnabled(false);
      Alert.alert(t('sheet.reminderPermissionTitle'), t('sheet.reminderPermissionBody'));
      return;
    }
    setReminderEnabled(enabled);
  };

  const shiftMinutes = (delta: number) => {
    tapFeedback();
    const total = (reminderHour * 60 + reminderMinute + delta + 1440) % 1440;
    const nextHour = Math.floor(total / 60);
    const nextMinute = total % 60;
    setReminderTime(nextHour, nextMinute);
    if (reminderEnabled) {
      applyReminder(true, nextHour, nextMinute).catch(() => {});
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('sheet.reminderTitle')}
      subtitle={t('sheet.reminderSubtitle')}>
      <View
        style={[
          styles.toggleCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <View style={styles.toggleText}>
          <Text style={[styles.toggleTitle, { color: colors.text }]}>
            {t('sheet.reminderToggle')}
          </Text>
          <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
            {t('sheet.reminderToggleSub')}
          </Text>
        </View>
        <Switch
          value={reminderEnabled}
          onValueChange={(next) => {
            tapFeedback();
            applyReminder(next, reminderHour, reminderMinute).catch(() => {});
          }}
          trackColor={{ false: colors.surfaceAlt, true: colors.accent }}
          thumbColor="#FFFFFF"
        />
      </View>

      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>
        {t('sheet.reminderTimeLabel')}
      </Text>

      <View
        style={[
          styles.timeBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Earlier 15 minutes"
          onPress={() => shiftMinutes(-15)}
          style={({ pressed }) => [
            styles.stepBtn,
            { backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.65 : 1 },
          ]}>
          <Ionicons name="remove" size={18} color={colors.text} />
        </Pressable>

        <Text style={[styles.timeValue, { color: colors.text }]}>
          {formatTime12h(reminderHour, reminderMinute)}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Later 15 minutes"
          onPress={() => shiftMinutes(15)}
          style={({ pressed }) => [
            styles.stepBtn,
            { backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.65 : 1 },
          ]}>
          <Ionicons name="add" size={18} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.presetRow}>
        {REMINDER_PRESETS.map((preset) => {
          const active = preset.hour === reminderHour && preset.minute === reminderMinute;
          return (
            <Pressable
              key={`${preset.hour}:${preset.minute}`}
              accessibilityRole="button"
              onPress={() => {
                tapFeedback();
                setReminderTime(preset.hour, preset.minute);
                if (reminderEnabled) {
                  applyReminder(true, preset.hour, preset.minute).catch(() => {});
                }
              }}
              style={({ pressed }) => [
                styles.presetChip,
                {
                  backgroundColor: active ? colors.accentSoft : colors.surface,
                  borderColor: active ? colors.accent : colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}>
              <Text
                style={[
                  styles.presetLabel,
                  { color: active ? colors.accent : colors.textSecondary },
                ]}>
                {formatTime12h(preset.hour, preset.minute)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={async () => {
          tapFeedback();
          const sent = await sendTestReminderNotification({
            language: appLanguage,
            translationId,
            dailyGoal,
            dailyReads,
          });
          if (sent) {
            Alert.alert(t('sheet.reminderTitle'), t('sheet.reminderTestSent'));
          } else {
            Alert.alert(t('sheet.reminderPermissionTitle'), t('sheet.reminderPermissionBody'));
          }
        }}
        style={({ pressed }) => [
          styles.testBtn,
          { backgroundColor: colors.accentSoft, opacity: pressed ? 0.7 : 1 },
        ]}>
        <Ionicons name="notifications-outline" size={16} color={colors.accent} />
        <Text style={[styles.testBtnLabel, { color: colors.accent }]}>
          {t('sheet.reminderSendTest')}
        </Text>
      </Pressable>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Reading theme
// ---------------------------------------------------------------------------

function ThemeSwatch({ colors }: { colors: [string, string, string] }) {
  return (
    <View style={[styles.swatch, { backgroundColor: colors[0] }]}>
      <View style={styles.swatchDots}>
        {colors.map((color) => (
          <View key={color} style={[styles.swatchDot, { backgroundColor: color }]} />
        ))}
      </View>
    </View>
  );
}

export function ThemeSheet({ visible, onClose }: SheetProps) {
  const t = useT();
  const { themeId, setTheme } = useSettings();

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('picker.themeTitle')}
      subtitle={t('picker.themeSubtitle')}>
      {READING_THEMES.map((theme) => (
        <OptionRow
          key={theme.id}
          title={theme.name}
          subtitle={theme.subtitle}
          selected={themeId === theme.id}
          leading={<ThemeSwatch colors={theme.preview.dots} />}
          onPress={() => {
            setTheme(theme.id);
            onClose();
          }}
        />
      ))}
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Text size
// ---------------------------------------------------------------------------

export function TextSizeSheet({ visible, onClose }: SheetProps) {
  const t = useT();
  const { textSizeId, setTextSize } = useSettings();
  const { colors, scale } = useReadingTheme();
  const preview = getVerse('2.47');

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('picker.textSizeTitle')}
      subtitle={t('picker.textSizeSubtitle')}>
      {TEXT_SIZES.map((size) => (
        <OptionRow
          key={size.id}
          title={size.name}
          subtitle={`${size.subtitle} · ${size.label}`}
          selected={textSizeId === size.id}
          leading={
            <Text style={[styles.aa, { color: colors.text, fontSize: 13 + size.factor * 6 }]}>
              Aa
            </Text>
          }
          onPress={() => {
            setTextSize(size.id);
            onClose();
          }}
        />
      ))}

      {preview ? (
        <View style={[styles.preview, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={[styles.previewLabel, { color: colors.textTertiary }]}>
            {t('picker.samplePreview')}
          </Text>
          <Text
            style={[
              styles.previewText,
              { color: colors.text, fontSize: 17.5 * scale, lineHeight: 27 * scale },
            ]}>
            {preview.translations.editorial}
          </Text>
          <Text style={[styles.previewRef, { color: colors.textSecondary }]}>
            {t('picker.verseRefAttribution', { ref: preview.ref })}
          </Text>
        </View>
      ) : null}
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Translation
// ---------------------------------------------------------------------------

export function TranslationSheet({ visible, onClose }: SheetProps) {
  const t = useT();
  const { translationId, setTranslation } = useSettings();
  const { colors } = useReadingTheme();

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('picker.translationTitle')}
      subtitle={t('picker.translationSubtitle')}>
      {TRANSLATIONS.map((translation) => (
        <OptionRow
          key={translation.id}
          title={translation.name}
          subtitle={
            translation.year
              ? `${translation.subtitle} · ${translation.year}`
              : translation.subtitle
          }
          selected={translationId === translation.id}
          leading={
            <Text style={[styles.badge, { color: colors.accent }]}>{translation.badge}</Text>
          }
          onPress={() => {
            setTranslation(translation.id);
            onClose();
          }}
        />
      ))}
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------

export function ScriptSheet({ visible, onClose }: SheetProps) {
  const t = useT();
  const { scriptMode, setScriptMode } = useSettings();
  const { colors } = useReadingTheme();

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('picker.scriptTitle')}
      subtitle={t('picker.scriptSubtitle')}>
      {SCRIPT_MODES.map((mode) => (
        <OptionRow
          key={mode.id}
          title={mode.name}
          subtitle={mode.subtitle}
          selected={scriptMode === mode.id}
          leading={
            <Text
              style={[
                styles.badge,
                {
                  color: colors.accent,
                  fontFamily:
                    mode.id === 'iast' ? FontFamily.serifItalic : FontFamily.devanagariMedium,
                  fontSize: mode.id === 'iast' ? 15 : 13,
                },
              ]}>
              {mode.id === 'iast' ? 'Aa' : mode.id === 'devanagari' ? 'देव' : 'द/A'}
            </Text>
          }
          onPress={() => {
            setScriptMode(mode.id);
            onClose();
          }}
        />
      ))}
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// App language
// ---------------------------------------------------------------------------

export function AppLanguageSheet({ visible, onClose }: SheetProps) {
  const { appLanguage, setAppLanguage } = useSettings();
  const { colors } = useReadingTheme();
  const t = useT();
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();
  const languages = needle
    ? APP_LANGUAGES.filter(
        (language) =>
          language.name.toLowerCase().includes(needle) ||
          language.nativeName.includes(query.trim()) ||
          language.code.toLowerCase().includes(needle)
      )
    : APP_LANGUAGES;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('sheet.languageTitle')}
      subtitle={t('sheet.languageSubtitle')}>
      <View
        style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search" size={16} color={colors.textTertiary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('sheet.languageSearch')}
          placeholderTextColor={colors.textTertiary}
          style={[styles.searchInput, { color: colors.text }]}
          autoCorrect={false}
        />
      </View>

      {languages.map((language) => (
        <OptionRow
          key={language.id}
          title={language.nativeName}
          subtitle={language.name}
          selected={appLanguage === language.id}
          disabled={!language.available}
          leading={
            <Text
              style={[
                styles.badge,
                { color: language.available ? colors.accent : colors.textTertiary },
              ]}>
              {language.code}
            </Text>
          }
          onPress={() => {
            setAppLanguage(language.id);
            onClose();
          }}
        />
      ))}

      {languages.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>
          {t('sheet.languageEmpty', { query: query.trim() })}
        </Text>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  swatch: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDots: { flexDirection: 'row', gap: 3 },
  swatchDot: { width: 5, height: 5, borderRadius: 3 },
  aa: { fontFamily: FontFamily.uiBold, letterSpacing: -0.5 },
  badge: {
    fontFamily: FontFamily.uiBold,
    fontSize: 13,
    letterSpacing: 0.4,
  },
  preview: {
    marginTop: Space.md,
    padding: Space.lg,
    borderRadius: Radius.lg,
    gap: Space.sm,
  },
  previewLabel: {
    fontFamily: FontFamily.uiSemibold,
    fontSize: 10.5,
    letterSpacing: 1.1,
  },
  previewText: { fontFamily: FontFamily.serif },
  previewRef: { fontFamily: FontFamily.uiMedium, fontSize: 12 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
    height: 46,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.xs,
  },
  searchInput: { flex: 1, fontFamily: FontFamily.ui, fontSize: 15, paddingVertical: 0 },
  empty: {
    fontFamily: FontFamily.ui,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: Space.lg,
  },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  toggleText: { flex: 1, gap: 2 },
  toggleTitle: { fontFamily: FontFamily.uiSemibold, fontSize: 15.5 },
  toggleSub: { fontFamily: FontFamily.ui, fontSize: 12.5 },
  groupLabel: {
    fontFamily: FontFamily.uiSemibold,
    fontSize: 11,
    letterSpacing: 1,
    marginTop: Space.sm,
  },
  timeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Space.md,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeValue: { fontFamily: FontFamily.uiBold, fontSize: 22, letterSpacing: -0.4 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  presetChip: {
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  presetLabel: { fontFamily: FontFamily.uiSemibold, fontSize: 12.5 },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    paddingVertical: Space.md,
    borderRadius: Radius.md,
    marginTop: Space.xs,
  },
  testBtnLabel: { fontFamily: FontFamily.uiSemibold, fontSize: 14 },
});
