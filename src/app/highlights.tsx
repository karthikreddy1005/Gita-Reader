import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenShell } from '@/components/screen-shell';
import { VerseCard } from '@/components/verse-card';
import { getVerse } from '@/data';
import { FontFamily, Layout, Radius, Space } from '@/constants/theme';
import { useReadingTheme } from '@/hooks/use-reading-theme';
import { useT } from '@/i18n';
import { tapFeedback } from '@/lib/haptics';
import { useLibrary } from '@/store/library';

type Tab = 'highlights' | 'bookmarks' | 'journal';

export default function SavedScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const router = useRouter();
  const { colors } = useReadingTheme();
  const t = useT();

  const initialTab: Tab =
    params.tab === 'bookmarks'
      ? 'bookmarks'
      : params.tab === 'journal'
        ? 'journal'
        : 'highlights';
  const [tab, setTab] = useState<Tab>(initialTab);

  const highlights = useLibrary((state) => state.highlights);
  const bookmarks = useLibrary((state) => state.bookmarks);
  const notes = useLibrary((state) => state.notes);

  const verses = useMemo(() => {
    const refs =
      tab === 'highlights'
        ? Object.values(highlights)
            .sort((a, b) => b.createdAt - a.createdAt)
            .map((highlight) => highlight.ref)
        : tab === 'bookmarks'
          ? Object.entries(bookmarks)
              .sort((a, b) => b[1] - a[1])
              .map(([ref]) => ref)
          : Object.values(notes)
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .map((note) => note.ref);

    return refs.map((ref) => getVerse(ref)).filter((verse) => verse !== undefined);
  }, [tab, highlights, bookmarks, notes]);

  const isEmpty = verses.length === 0;

  return (
    <ScreenShell
      showBack
      variant="plain"
      title={t('saved.title')}
      subtitle={t('saved.subtitle', {
        highlights: Object.keys(highlights).length,
        bookmarks: Object.keys(bookmarks).length,
      })}>
      <View style={styles.segmentWrap}>
        <View style={[styles.segment, { backgroundColor: colors.surfaceAlt }]}>
          {(['highlights', 'bookmarks', 'journal'] as const).map((value) => {
            const active = tab === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  tapFeedback();
                  setTab(value);
                }}
                style={[styles.segmentItem, active && { backgroundColor: colors.sheet }]}>
                <Text
                  style={[
                    styles.segmentLabel,
                    { color: active ? colors.text : colors.textSecondary },
                  ]}>
                  {value === 'highlights'
                    ? t('saved.tabHighlights')
                    : value === 'bookmarks'
                      ? t('saved.tabBookmarks')
                      : 'Journal'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {isEmpty ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons
              name={
                tab === 'highlights'
                  ? 'color-wand-outline'
                  : tab === 'bookmarks'
                    ? 'bookmark-outline'
                    : 'create-outline'
              }
              size={26}
              color={colors.accent}
            />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {tab === 'highlights'
              ? t('saved.noHighlightsTitle')
              : tab === 'bookmarks'
                ? t('saved.noBookmarksTitle')
                : 'No reflections yet'}
          </Text>
          <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>
            {tab === 'highlights'
              ? t('saved.noHighlightsBody')
              : tab === 'bookmarks'
                ? t('saved.noBookmarksBody')
                : 'Tap Reflect on any verse or study plan day to save personal notes here.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tapFeedback();
              router.push('/chapters');
            }}
            style={({ pressed }) => [
              styles.emptyButton,
              { backgroundColor: colors.accent, opacity: pressed ? 0.75 : 1 },
            ]}>
            <Ionicons name="arrow-back" size={16} color={colors.accentText} />
            <Text style={[styles.emptyButtonLabel, { color: colors.accentText }]}>
              {t('saved.goToChapters')}
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={verses}
          keyExtractor={(verse) => verse.ref}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={{ gap: Space.xs }}>
              <VerseCard verse={item} />
              {tab === 'journal' && notes[item.ref]?.text ? (
                <View
                  style={{
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: Radius.md,
                    padding: Space.md,
                    gap: 4,
                  }}>
                  <Text
                    style={{
                      fontFamily: FontFamily.uiSemibold,
                      fontSize: 10.5,
                      letterSpacing: 0.8,
                      color: colors.accent,
                    }}>
                    MY REFLECTION
                  </Text>
                  <Text
                    style={{
                      fontFamily: FontFamily.serif,
                      fontSize: 15,
                      lineHeight: 22,
                      color: colors.text,
                    }}>
                    {notes[item.ref].text}
                  </Text>
                </View>
              ) : null}
            </View>
          )}
          ItemSeparatorComponent={() => <View style={{ height: Space.md }} />}
        />
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  segmentWrap: { paddingHorizontal: Layout.gutter, paddingTop: Space.sm },
  segment: { flexDirection: 'row', padding: 4, borderRadius: Radius.pill },
  segmentItem: {
    flex: 1,
    height: 38,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: { fontFamily: FontFamily.uiSemibold, fontSize: 13.5 },
  list: {
    paddingHorizontal: Layout.gutter,
    paddingTop: Space.lg,
    paddingBottom: Space.xxxl,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.md,
    padding: Space.xl,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontFamily: FontFamily.uiBold, fontSize: 21, letterSpacing: -0.4 },
  emptyBody: {
    fontFamily: FontFamily.ui,
    fontSize: 14.5,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.xl,
    paddingVertical: Space.md,
    borderRadius: Radius.md,
    marginTop: Space.sm,
  },
  emptyButtonLabel: { fontFamily: FontFamily.uiSemibold, fontSize: 15 },
});
