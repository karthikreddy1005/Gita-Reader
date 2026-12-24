import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ProgressBar } from '@/components/progress-bar';
import { ScreenShell } from '@/components/screen-shell';
import { getStudyPlan } from '@/constants/study-plans';
import { FontFamily, Layout, Radius, Space } from '@/constants/theme';
import { getVerse, resolveTranslation } from '@/data';
import { useReadingTheme } from '@/hooks/use-reading-theme';
import { toggleVerseAudio, useAudioState } from '@/lib/audio';
import { successFeedback, tapFeedback } from '@/lib/haptics';
import { useLibrary } from '@/store/library';
import { useSettings } from '@/store/settings';

export default function StudyPlanDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useReadingTheme();
  const isPremium = useSettings((state) => state.isPremium);
  const translationId = useSettings((state) => state.translationId);
  const completedPlanDays = useLibrary((state) => state.completedPlanDays);
  const notes = useLibrary((state) => state.notes);
  const togglePlanDay = useLibrary((state) => state.togglePlanDay);
  const setNote = useLibrary((state) => state.setNote);
  const audioActiveRef = useAudioState((state) => state.activeRef);
  const audioPlaying = useAudioState((state) => state.playing);

  const [editingRef, setEditingRef] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const plan = getStudyPlan(params.id);
  if (!plan) {
    return (
      <ScreenShell showBack variant="plain" title="Study Plan">
        <View style={styles.center}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Plan not found.</Text>
        </View>
      </ScreenShell>
    );
  }

  if (!plan.isFree && !isPremium) {
    return (
      <ScreenShell showBack variant="plain" title={plan.title} subtitle="Premium Study Plan">
        <View style={[styles.center, { paddingHorizontal: Layout.gutter, gap: Space.md }]}>
          <Ionicons name="lock-closed-outline" size={32} color={colors.gold} />
          <Text style={[styles.dayTitle, { color: colors.text, textAlign: 'center' }]}>
            Unlock with Gita Reader Pro
          </Text>
          <Text style={[styles.overviewText, { color: colors.textSecondary, textAlign: 'center' }]}>
            {plan.subtitle}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tapFeedback();
              router.replace('/subscription');
            }}
            style={[styles.saveBtn, { backgroundColor: colors.accent, paddingHorizontal: Space.xl }]}>
            <Text style={[styles.saveText, { color: colors.accentText }]}>View Plans</Text>
          </Pressable>
        </View>
      </ScreenShell>
    );
  }

  const completedDays = completedPlanDays[plan.id] ?? [];
  const pct = plan.days.length > 0 ? completedDays.length / plan.days.length : 0;

  return (
    <ScreenShell
      showBack
      variant="plain"
      title={plan.title}
      subtitle={`${completedDays.length} of ${plan.days.length} days complete`}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.overview,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Text style={[styles.overviewText, { color: colors.textSecondary }]}>
            {plan.subtitle}
          </Text>
          <ProgressBar value={pct} height={6} />
        </View>

        {plan.days.map((entry) => {
          const verse = getVerse(entry.verseRef);
          const translation = verse ? resolveTranslation(verse, translationId) : null;
          const isDone = completedDays.includes(entry.day);
          const isAudio = Boolean(verse && audioActiveRef === verse.ref && audioPlaying);
          const savedNote = notes[entry.verseRef]?.text ?? '';
          const isEditing = editingRef === entry.verseRef;

          return (
            <View
              key={entry.day}
              style={[
                styles.dayCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDone ? `${colors.accent}88` : colors.border,
                },
              ]}>
              <View style={styles.dayHeader}>
                <View style={[styles.dayBadge, { backgroundColor: colors.accentSoft }]}>
                  <Text style={[styles.dayBadgeText, { color: colors.accent }]}>
                    DAY {entry.day} · BG {entry.verseRef}
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isDone }}
                  onPress={() => {
                    successFeedback();
                    togglePlanDay(plan.id, entry.day);
                  }}
                  style={[
                    styles.checkPill,
                    {
                      backgroundColor: isDone ? colors.accent : colors.surfaceAlt,
                    },
                  ]}>
                  <Ionicons
                    name={isDone ? 'checkmark' : 'checkmark-outline'}
                    size={13}
                    color={isDone ? colors.accentText : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.checkPillText,
                      { color: isDone ? colors.accentText : colors.textSecondary },
                    ]}>
                    {isDone ? 'Done' : 'Complete'}
                  </Text>
                </Pressable>
              </View>

              <Text style={[styles.dayTitle, { color: colors.text }]}>{entry.title}</Text>

              {verse ? (
                <View style={[styles.verseBox, { backgroundColor: colors.surfaceAlt }]}>
                  <Text style={[styles.sanskrit, { color: colors.text }]}>{verse.devanagari}</Text>
                  {translation ? (
                    <Text style={[styles.translation, { color: colors.textSecondary }]}>
                      {translation.text}
                    </Text>
                  ) : null}
                  <View style={styles.verseActions}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        tapFeedback();
                        void toggleVerseAudio(verse);
                      }}
                      style={[styles.miniBtn, { backgroundColor: colors.surface }]}>
                      <Ionicons
                        name={isAudio ? 'stop' : 'volume-high-outline'}
                        size={14}
                        color={colors.accent}
                      />
                      <Text style={[styles.miniBtnText, { color: colors.accent }]}>
                        {isAudio ? 'Stop' : 'Listen'}
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        tapFeedback();
                        router.push({
                          pathname: '/chapter/[number]',
                          params: {
                            number: String(verse.chapter),
                            verse: String(verse.verse),
                          },
                        });
                      }}
                      style={[styles.miniBtn, { backgroundColor: colors.surface }]}>
                      <Ionicons name="open-outline" size={14} color={colors.textSecondary} />
                      <Text style={[styles.miniBtnText, { color: colors.textSecondary }]}>
                        Read in chapter
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>
                  EXPLANATION
                </Text>
                <Text style={[styles.bodyText, { color: colors.text }]}>{entry.explanation}</Text>
              </View>

              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>
                  TODAY’S PRACTICE
                </Text>
                <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                  {entry.practice}
                </Text>
              </View>

              <View style={[styles.promptBox, { borderTopColor: colors.hairline }]}>
                <Text style={[styles.sectionLabel, { color: colors.accent }]}>REFLECT</Text>
                <Text style={[styles.promptText, { color: colors.text }]}>{entry.prompt}</Text>

                {isEditing ? (
                  <View style={styles.noteEditWrap}>
                    <TextInput
                      value={draftNote}
                      onChangeText={setDraftNote}
                      placeholder="Write your reflection..."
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
                    <View style={styles.noteBtns}>
                      <Pressable onPress={() => setEditingRef(null)} style={styles.cancelBtn}>
                        <Text style={[styles.cancelText, { color: colors.textSecondary }]}>
                          Cancel
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setNote(entry.verseRef, draftNote);
                          setEditingRef(null);
                          successFeedback();
                        }}
                        style={[styles.saveBtn, { backgroundColor: colors.accent }]}>
                        <Text style={[styles.saveText, { color: colors.accentText }]}>Save</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      tapFeedback();
                      setDraftNote(savedNote);
                      setEditingRef(entry.verseRef);
                    }}
                    style={[styles.journalTrigger, { backgroundColor: colors.surfaceAlt }]}>
                    <Ionicons name="create-outline" size={14} color={colors.accent} />
                    <Text style={[styles.journalTriggerText, { color: colors.textSecondary }]}>
                      {savedNote ? savedNote : 'Add your reflection to Journal...'}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Layout.gutter,
    paddingTop: Space.md,
    paddingBottom: Space.xxxl,
    gap: Space.lg,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: FontFamily.ui, fontSize: 15 },
  overview: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.lg,
    gap: Space.md,
  },
  overviewText: { fontFamily: FontFamily.ui, fontSize: 14, lineHeight: 20 },
  dayCard: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.lg,
    gap: Space.md,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
  },
  dayBadge: {
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  dayBadgeText: { fontFamily: FontFamily.uiSemibold, fontSize: 10.5, letterSpacing: 0.7 },
  checkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  checkPillText: { fontFamily: FontFamily.uiSemibold, fontSize: 11.5 },
  dayTitle: { fontFamily: FontFamily.uiBold, fontSize: 18 },
  verseBox: {
    borderRadius: Radius.lg,
    padding: Space.md,
    gap: Space.sm,
  },
  sanskrit: { fontFamily: FontFamily.devanagari, fontSize: 17, lineHeight: 29 },
  translation: { fontFamily: FontFamily.serif, fontSize: 15.5, lineHeight: 24 },
  verseActions: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm, marginTop: 2 },
  miniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  miniBtnText: { fontFamily: FontFamily.uiMedium, fontSize: 12 },
  section: { gap: 4 },
  sectionLabel: { fontFamily: FontFamily.uiSemibold, fontSize: 10.5, letterSpacing: 0.9 },
  bodyText: { fontFamily: FontFamily.ui, fontSize: 14, lineHeight: 21 },
  promptBox: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Space.md,
    gap: Space.xs + 2,
  },
  promptText: { fontFamily: FontFamily.serifItalic, fontSize: 15.5, lineHeight: 23 },
  journalTrigger: {
    marginTop: Space.xs,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.sm,
    borderRadius: Radius.md,
    padding: Space.sm + 2,
  },
  journalTriggerText: { flex: 1, fontFamily: FontFamily.ui, fontSize: 13, lineHeight: 19 },
  noteEditWrap: { gap: Space.sm, marginTop: Space.xs },
  noteInput: {
    fontFamily: FontFamily.ui,
    fontSize: 13.5,
    lineHeight: 20,
    minHeight: 74,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.sm + 2,
    textAlignVertical: 'top',
  },
  noteBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: Space.sm },
  cancelBtn: { paddingHorizontal: Space.md, paddingVertical: 6 },
  cancelText: { fontFamily: FontFamily.uiMedium, fontSize: 13 },
  saveBtn: { paddingHorizontal: Space.md, paddingVertical: 7, borderRadius: Radius.md },
  saveText: { fontFamily: FontFamily.uiSemibold, fontSize: 13 },
});
