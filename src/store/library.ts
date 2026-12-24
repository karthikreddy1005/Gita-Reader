/**
 * Everything the reader has marked for themselves: highlights, bookmarks,
 * which verses they have opened, daily reading activity, and where they last left off.
 *
 * Keyed by ref ("2.47") so it never drifts from the corpus.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { HighlightColorId } from '@/constants/reading-themes';
import { backfillDailyReads, toLocalDateKey } from '@/lib/habits';

export type Highlight = {
  ref: string;
  color: HighlightColorId;
  createdAt: number;
};

export type LastRead = {
  ref: string;
  chapter: number;
  verse: number;
  at: number;
};

export type VerseNote = {
  ref: string;
  text: string;
  updatedAt: number;
};

type LibraryState = {
  highlights: Record<string, Highlight>;
  bookmarks: Record<string, number>;
  notes: Record<string, VerseNote>;
  completedPlanDays: Record<string, number[]>;
  read: Record<string, number>;
  /** Local calendar date ("YYYY-MM-DD") -> unique verse refs read on that day. */
  dailyReads: Record<string, string[]>;
  lastRead: LastRead | null;
  hydrated: boolean;

  setHighlight: (ref: string, color: HighlightColorId) => void;
  clearHighlight: (ref: string) => void;
  toggleBookmark: (ref: string) => void;
  setNote: (ref: string, text: string) => void;
  togglePlanDay: (planId: string, day: number) => void;
  markRead: (ref: string) => void;
  setLastRead: (chapter: number, verse: number) => void;
  reset: () => void;
  setHydrated: (value: boolean) => void;
};

export const useLibrary = create<LibraryState>()(
  persist(
    (set) => ({
      highlights: {},
      bookmarks: {},
      notes: {},
      completedPlanDays: {},
      read: {},
      dailyReads: {},
      lastRead: null,
      hydrated: false,

      setHighlight: (ref, color) =>
        set((state) => ({
          highlights: { ...state.highlights, [ref]: { ref, color, createdAt: Date.now() } },
        })),

      clearHighlight: (ref) =>
        set((state) => {
          const next = { ...state.highlights };
          delete next[ref];
          return { highlights: next };
        }),

      toggleBookmark: (ref) =>
        set((state) => {
          const next = { ...state.bookmarks };
          if (next[ref]) delete next[ref];
          else next[ref] = Date.now();
          return { bookmarks: next };
        }),

      setNote: (ref, text) =>
        set((state) => {
          const trimmed = text.trim();
          const next = { ...state.notes };
          if (!trimmed) delete next[ref];
          else next[ref] = { ref, text: trimmed, updatedAt: Date.now() };
          return { notes: next };
        }),

      togglePlanDay: (planId, day) =>
        set((state) => {
          const current = state.completedPlanDays[planId] ?? [];
          const nextDays = current.includes(day)
            ? current.filter((d) => d !== day)
            : [...current, day].sort((a, b) => a - b);
          return {
            completedPlanDays: { ...state.completedPlanDays, [planId]: nextDays },
          };
        }),

      markRead: (ref) =>
        set((state) => {
          const now = Date.now();
          const dayKey = toLocalDateKey(new Date(now));
          const dayList = state.dailyReads[dayKey] ?? [];
          const alreadyReadEver = Boolean(state.read[ref]);
          const alreadyReadToday = dayList.includes(ref);

          if (alreadyReadEver && alreadyReadToday) return state;

          return {
            read: alreadyReadEver ? state.read : { ...state.read, [ref]: now },
            dailyReads: alreadyReadToday
              ? state.dailyReads
              : { ...state.dailyReads, [dayKey]: [...dayList, ref] },
          };
        }),

      setLastRead: (chapter, verse) =>
        set({
          lastRead: { chapter, verse, ref: `${chapter}.${verse}`, at: Date.now() },
        }),

      reset: () =>
        set({
          highlights: {},
          bookmarks: {},
          notes: {},
          completedPlanDays: {},
          read: {},
          dailyReads: {},
          lastRead: null,
        }),

      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: 'gita-library',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      partialize: ({ hydrated: _hydrated, ...rest }) => rest,
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Backfill daily activity for users upgrading from builds that only tracked `read`.
        if (Object.keys(state.dailyReads).length === 0 && Object.keys(state.read).length > 0) {
          useLibrary.setState({ dailyReads: backfillDailyReads(state.read) });
        }
        state.setHydrated(true);
      },
    }
  )
);

// ---------------------------------------------------------------------------
// Selectors — plain functions so they can be used outside React too.
// ---------------------------------------------------------------------------

function countRefsWithPrefix(refs: string[], chapter: number): number {
  const prefix = `${chapter}.`;
  let count = 0;
  for (const ref of refs) if (ref.startsWith(prefix)) count += 1;
  return count;
}

export function selectChapterReadCount(state: LibraryState, chapter: number): number {
  return countRefsWithPrefix(Object.keys(state.read), chapter);
}

export function selectChapterHighlightCount(state: LibraryState, chapter: number): number {
  return countRefsWithPrefix(Object.keys(state.highlights), chapter);
}

export function selectTotalHighlights(state: LibraryState): number {
  return Object.keys(state.highlights).length;
}

export function selectTotalBookmarks(state: LibraryState): number {
  return Object.keys(state.bookmarks).length;
}

export function selectTotalNotes(state: LibraryState): number {
  return Object.keys(state.notes).length;
}

export function selectPlanCompletedCount(state: LibraryState, planId: string): number {
  return state.completedPlanDays[planId]?.length ?? 0;
}
