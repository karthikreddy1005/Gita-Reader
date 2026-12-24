import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  HIGHLIGHT_LABELS,
  HIGHLIGHT_ORDER,
  type HighlightColorId,
} from '@/constants/reading-themes';
import { FontFamily, Radius, Space } from '@/constants/theme';
import type { Verse } from '@/data';
import { resolveTranslation } from '@/data';
import { useReadingTheme } from '@/hooks/use-reading-theme';
import { useT } from '@/i18n';
import {
  parseWordMeanings,
  speakTranslation,
  stopAudio,
  toggleVerseAudio,
  useAudioState,
} from '@/lib/audio';
import { successFeedback, tapFeedback } from '@/lib/haptics';
import { shareVerse } from '@/lib/share';
import { useLibrary } from '@/store/library';
import { useSettings } from '@/store/settings';

type Props = {
  verse: Verse;
  /** Show the translation-source note under the English text. */
  showMeta?: boolean;
};

export function VerseCard({ verse, showMeta = true }: Props) {
  const { colors, scale } = useReadingTheme();
  const t = useT();

  const translationId = useSettings((state) => state.translationId);
  const scriptMode = useSettings((state) => state.scriptMode);
  const appLanguage = useSettings((state) => state.appLanguage);

  const highlight = useLibrary((state) => state.highlights[verse.ref]);
  const isBookmarked = useLibrary((state) => Boolean(state.bookmarks[verse.ref]));
  const savedNote = useLibrary((state) => state.notes[verse.ref]?.text ?? '');
  const setHighlight = useLibrary((state) => state.setHighlight);
  const clearHighlight = useLibrary((state) => state.clearHighlight);
  const toggleBookmark = useLibrary((state) => state.toggleBookmark);
  const setNote = useLibrary((state) => state.setNote);

  const isActiveAudio = useAudioState((state) => state.activeRef === verse.ref);
  const isPlaying = useAudioState((state) => state.activeRef === verse.ref && state.playing);
  const isLoading = useAudioState((state) => state.activeRef === verse.ref && state.loading);
  const usingSpeech = useAudioState((state) => state.activeRef === verse.ref && state.usingSpeech);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [meaningsOpen, setMeaningsOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [draftNote, setDraftNote] = useState('');

  const translation = resolveTranslation(verse, translationId);
  const showDevanagari = scriptMode !== 'iast';
  const showIast = scriptMode !== 'devanagari';
  const wordGlosses = useMemo(() => parseWordMeanings(verse.wordMeanings), [verse.wordMeanings]);

  const background = highlight ? colors.highlightFill[highlight.color] : colors.surface;

  const onToggleAudio = () => {
    tapFeedback();
    void toggleVerseAudio(verse);
  };

  const onToggleEnglishSpeech = () => {
    tapFeedback();
    if (!translation) return;
    if (isActiveAudio && usingSpeech && isPlaying) {
      void stopAudio();
    } else {
      void speakTranslation(verse, translation.text);
    }
  };

  const onOpenNote = () => {
    tapFeedback();
    if (!noteOpen) setDraftNote(savedNote);
    setNoteOpen((open) => !open);
  };

  const onSaveNote = () => {
    setNote(verse.ref, draftNote);
    setNoteOpen(false);
    successFeedback();
  };

  const onPickColor = (color: HighlightColorId) => {
    setHighlight(verse.ref, color);
    setPaletteOpen(false);
    successFeedback();
  };

  const onShare = () => {
    tapFeedback();
    shareVerse({
      verse,
      translationText: translation?.text,
      language: appLanguage,
    }).catch(() => {});
  };

  return (
    <Pressable
      testID={`verse-${verse.ref}`}
      onLongPress={() => {
        tapFeedback();
        setPaletteOpen((open) => !open);
      }}
      delayLongPress={280}
      style={[
        styles.card,
        {
          backgroundColor: background,
          borderColor: highlight ? `${colors.highlightSolid[highlight.color]}66` : colors.border,
        },
      ]}>
      <View style={styles.topRow}>
        <View style={[styles.refChip, { backgroundColor: colors.accentSoft }]}>
          <Text style={[styles.refText, { color: colors.accent }]}>{verse.ref}</Text>
        </View>

        <View style={styles.topActions}>
          <Pressable
            testID={`audio-${verse.ref}`}
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? 'Stop verse audio' : 'Play verse Sanskrit audio'}
            hitSlop={10}
            onPress={onToggleAudio}
            style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.5 : 1 }]}>
            {isLoading ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Ionicons
                name={isPlaying && !usingSpeech ? 'stop-circle' : 'volume-high-outline'}
                size={19}
                color={isPlaying && !usingSpeech ? colors.accent : colors.textTertiary}
              />
            )}
          </Pressable>

          <Pressable
            testID={`bookmark-${verse.ref}`}
            accessibilityRole="button"
            accessibilityLabel={isBookmarked ? t('verse.bookmarkRemove') : t('verse.bookmarkAdd')}
            hitSlop={10}
            onPress={() => {
              tapFeedback();
              toggleBookmark(verse.ref);
            }}
            style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.5 : 1 }]}>
            <Ionicons
              name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isBookmarked ? colors.accent : colors.textTertiary}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('verse.share')}
            hitSlop={10}
            onPress={onShare}
            style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.5 : 1 }]}>
            <Ionicons name="share-outline" size={18} color={colors.textTertiary} />
          </Pressable>
        </View>
      </View>

      {showDevanagari ? (
        <Text
          style={[
            styles.devanagari,
            {
              color: colors.text,
              fontSize: 21 * scale,
              lineHeight: 37 * scale,
            },
          ]}>
          {verse.devanagari}
        </Text>
      ) : null}

      {showIast ? (
        <Text
          style={[
            styles.iast,
            {
              color: colors.textSecondary,
              fontSize: 14 * scale,
              lineHeight: 23 * scale,
            },
          ]}>
          {verse.iast}
        </Text>
      ) : null}

      {translation ? (
        <>
          <View style={[styles.rule, { backgroundColor: colors.hairline }]} />
          <Text
            style={[
              styles.translation,
              {
                color: colors.text,
                fontSize: 17.5 * scale,
                lineHeight: 28 * scale,
              },
            ]}>
            {translation.text}
          </Text>
          {showMeta ? (
            <Text style={[styles.meta, { color: colors.textTertiary }]}>
              {translation.isFallback
                ? t('verse.fallbackNote', { label: translation.label })
                : translation.label}
            </Text>
          ) : null}
        </>
      ) : null}

      {showMeta && (wordGlosses.length > 0 || translation) ? (
        <View style={styles.studyActions}>
          {wordGlosses.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                tapFeedback();
                setMeaningsOpen((open) => !open);
              }}
              style={({ pressed }) => [
                styles.studyChip,
                {
                  backgroundColor: meaningsOpen ? colors.accentSoft : colors.surfaceAlt,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}>
              <Ionicons
                name={meaningsOpen ? 'book' : 'book-outline'}
                size={13}
                color={meaningsOpen ? colors.accent : colors.textSecondary}
              />
              <Text
                style={[
                  styles.studyChipText,
                  { color: meaningsOpen ? colors.accent : colors.textSecondary },
                ]}>
                {meaningsOpen ? 'Hide meanings' : 'Word meanings'}
              </Text>
            </Pressable>
          ) : null}

          {translation ? (
            <Pressable
              accessibilityRole="button"
              onPress={onToggleEnglishSpeech}
              style={({ pressed }) => [
                styles.studyChip,
                {
                  backgroundColor:
                    isActiveAudio && usingSpeech && isPlaying
                      ? colors.accentSoft
                      : colors.surfaceAlt,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}>
              <Ionicons
                name={isActiveAudio && usingSpeech && isPlaying ? 'stop' : 'headset-outline'}
                size={13}
                color={
                  isActiveAudio && usingSpeech && isPlaying ? colors.accent : colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.studyChipText,
                  {
                    color:
                      isActiveAudio && usingSpeech && isPlaying
                        ? colors.accent
                        : colors.textSecondary,
                  },
                ]}>
                {isActiveAudio && usingSpeech && isPlaying ? 'Stop' : 'Listen EN'}
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={onOpenNote}
            style={({ pressed }) => [
              styles.studyChip,
              {
                backgroundColor: savedNote || noteOpen ? colors.accentSoft : colors.surfaceAlt,
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            <Ionicons
              name={savedNote ? 'document-text' : 'create-outline'}
              size={13}
              color={savedNote || noteOpen ? colors.accent : colors.textSecondary}
            />
            <Text
              style={[
                styles.studyChipText,
                { color: savedNote || noteOpen ? colors.accent : colors.textSecondary },
              ]}>
              {savedNote ? 'Note saved' : 'Reflect'}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {meaningsOpen && wordGlosses.length > 0 ? (
        <View style={[styles.meaningsBox, { borderTopColor: colors.hairline }]}>
          <Text style={[styles.meaningsLabel, { color: colors.textTertiary }]}>
            WORD-BY-WORD MEANINGS
          </Text>
          <View style={styles.glossWrap}>
            {wordGlosses.map((item, idx) => (
              <View
                key={`${item.sanskrit}-${idx}`}
                style={[styles.glossChip, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[styles.glossSanskrit, { color: colors.accent }]}>{item.sanskrit}</Text>
                <Text style={[styles.glossMeaning, { color: colors.textSecondary }]}>
                  {item.meaning}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {noteOpen ? (
        <View style={[styles.noteBox, { borderTopColor: colors.hairline }]}>
          <Text style={[styles.meaningsLabel, { color: colors.textTertiary }]}>
            PERSONAL REFLECTION JOURNAL
          </Text>
          <TextInput
            value={draftNote}
            onChangeText={setDraftNote}
            placeholder="Write what this verse means to you today..."
            placeholderTextColor={colors.textTertiary}
            multiline
            style={[
              styles.noteInput,
              {
                color: colors.text,
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
              },
            ]}
          />
          <View style={styles.noteButtons}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setNoteOpen(false)}
              style={({ pressed }) => [styles.noteCancel, { opacity: pressed ? 0.6 : 1 }]}>
              <Text style={[styles.noteCancelText, { color: colors.textSecondary }]}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onSaveNote}
              style={({ pressed }) => [
                styles.noteSave,
                { backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 },
              ]}>
              <Text style={[styles.noteSaveText, { color: colors.accentText }]}>Save note</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {paletteOpen ? (
        <View style={[styles.palette, { borderTopColor: colors.hairline }]}>
          <Text style={[styles.paletteLabel, { color: colors.textTertiary }]}>
            {t('verse.highlight')}
          </Text>
          <View style={styles.swatches}>
            {HIGHLIGHT_ORDER.map((color) => {
              const active = highlight?.color === color;
              return (
                <Pressable
                  key={color}
                  testID={`swatch-${color}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${HIGHLIGHT_LABELS[color]} highlight`}
                  accessibilityState={{ selected: active }}
                  hitSlop={6}
                  onPress={() => onPickColor(color)}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: colors.highlightSolid[color],
                      borderColor: active ? colors.text : 'transparent',
                    },
                  ]}
                />
              );
            })}
            {highlight ? (
              <Pressable
                testID={`clear-highlight-${verse.ref}`}
                accessibilityRole="button"
                accessibilityLabel="Remove highlight"
                hitSlop={6}
                onPress={() => {
                  clearHighlight(verse.ref);
                  setPaletteOpen(false);
                }}
                style={[styles.swatchGhost, { borderColor: colors.border }]}>
                <Ionicons name="close" size={14} color={colors.textSecondary} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.lg,
    gap: Space.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Space.xs,
  },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  refChip: {
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  refText: {
    fontFamily: FontFamily.uiSemibold,
    fontSize: 12,
    letterSpacing: 0.3,
  },
  iconButton: { padding: 4 },
  devanagari: {
    fontFamily: FontFamily.devanagari,
    marginTop: Space.xs,
  },
  iast: {
    fontFamily: FontFamily.serifItalic,
    marginTop: 2,
  },
  rule: { height: StyleSheet.hairlineWidth, marginVertical: Space.sm },
  translation: {
    fontFamily: FontFamily.serif,
  },
  meta: {
    fontFamily: FontFamily.ui,
    fontSize: 11.5,
    marginTop: 6,
    letterSpacing: 0.1,
  },
  palette: {
    marginTop: Space.md,
    paddingTop: Space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  paletteLabel: {
    fontFamily: FontFamily.uiMedium,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  swatches: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  swatch: {
    width: 26,
    height: 26,
    borderRadius: Radius.pill,
    borderWidth: 2,
  },
  swatchGhost: {
    width: 26,
    height: 26,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studyActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.xs + 2,
    marginTop: Space.xs,
  },
  studyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  studyChipText: {
    fontFamily: FontFamily.uiMedium,
    fontSize: 11.5,
  },
  meaningsBox: {
    marginTop: Space.sm,
    paddingTop: Space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Space.sm,
  },
  meaningsLabel: {
    fontFamily: FontFamily.uiSemibold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  glossWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  glossChip: {
    paddingHorizontal: Space.sm,
    paddingVertical: 5,
    borderRadius: Radius.sm,
  },
  glossSanskrit: {
    fontFamily: FontFamily.serifItalic,
    fontSize: 12.5,
  },
  glossMeaning: {
    fontFamily: FontFamily.ui,
    fontSize: 11.5,
  },
  noteBox: {
    marginTop: Space.sm,
    paddingTop: Space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Space.sm,
  },
  noteInput: {
    fontFamily: FontFamily.ui,
    fontSize: 13.5,
    lineHeight: 20,
    minHeight: 76,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.sm + 2,
    textAlignVertical: 'top',
  },
  noteButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Space.sm,
  },
  noteCancel: { paddingHorizontal: Space.md, paddingVertical: 6 },
  noteCancelText: { fontFamily: FontFamily.uiMedium, fontSize: 13 },
  noteSave: {
    paddingHorizontal: Space.md,
    paddingVertical: 7,
    borderRadius: Radius.md,
  },
  noteSaveText: { fontFamily: FontFamily.uiSemibold, fontSize: 13 },
});
