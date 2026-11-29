/**
 * Daily reading goals, habit streaks, and local-calendar date keys.
 *
 * All day boundaries use local device calendar dates (YYYY-MM-DD) rather than
 * UTC so a reader in India (or anywhere) sees their streak roll over at local
 * midnight.
 */

export type DailyGoalOption = {
  verses: number;
  label: string;
  subtitle: string;
};

export const DAILY_GOAL_OPTIONS: DailyGoalOption[] = [
  { verses: 1, label: '1', subtitle: 'Gentle — one verse each morning' },
  { verses: 3, label: '3', subtitle: 'Steady — recommended daily habit' },
  { verses: 5, label: '5', subtitle: 'Focused — finish the Gita in ~5 months' },
  { verses: 10, label: '10', subtitle: 'Deep study — ~20 minutes a day' },
  { verses: 18, label: '18', subtitle: 'Immersion — finish in under 6 weeks' },
];

export const DEFAULT_DAILY_GOAL = 3;
export const DEFAULT_REMINDER_HOUR = 7;
export const DEFAULT_REMINDER_MINUTE = 30;

export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, deltaDays: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + deltaDays);
}

export function parseLocalDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
    return null;
  }
  return date;
}

export function getTodayReadCount(
  dailyReads: Record<string, string[]>,
  now: Date = new Date()
): number {
  return dailyReads[toLocalDateKey(now)]?.length ?? 0;
}

export type DayProgress = {
  dateKey: string;
  weekdayIndex: number;
  count: number;
  met: boolean;
  isToday: boolean;
};

export type StreakInfo = {
  todayCount: number;
  goal: number;
  goalMetToday: boolean;
  progress: number;
  remainingToday: number;
  currentStreak: number;
  bestStreak: number;
  totalActiveDays: number;
  last7Days: DayProgress[];
};

/**
 * Computes current streak, longest streak, and a 7-day habit strip.
 *
 * A day counts toward a streak when the reader reaches at least `goal` verses.
 * If today's goal is not met yet, yesterday's active streak stays intact so
 * the streak doesn't look broken first thing in the morning before reading.
 */
export function getStreakInfo(
  dailyReads: Record<string, string[]>,
  dailyGoal: number,
  now: Date = new Date()
): StreakInfo {
  const goal = Math.max(1, Math.floor(dailyGoal || DEFAULT_DAILY_GOAL));
  const todayKey = toLocalDateKey(now);
  const todayCount = dailyReads[todayKey]?.length ?? 0;
  const goalMetToday = todayCount >= goal;
  const progress = Math.min(1, todayCount / goal);
  const remainingToday = Math.max(0, goal - todayCount);

  const countForKey = (key: string) => dailyReads[key]?.length ?? 0;
  const isMet = (key: string) => countForKey(key) >= goal;

  let currentStreak = 0;
  let cursor = goalMetToday ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : addDays(now, -1);

  while (isMet(toLocalDateKey(cursor))) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
    // Safety guard against malformed clock/date loops.
    if (currentStreak > 36_500) break;
  }

  // Compute longest historical streak across all recorded dates.
  const metKeys = Object.keys(dailyReads)
    .filter((key) => isMet(key))
    .sort();

  let bestStreak = currentStreak;
  let run = 0;
  let prevDate: Date | null = null;

  for (const key of metKeys) {
    const parsed = parseLocalDateKey(key);
    if (!parsed) continue;
    if (prevDate && toLocalDateKey(addDays(prevDate, 1)) === key) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevDate = parsed;
  }

  const totalActiveDays = Object.values(dailyReads).filter((refs) => refs.length > 0).length;

  const last7Days: DayProgress[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const day = addDays(now, offset);
    const key = toLocalDateKey(day);
    const count = countForKey(key);
    last7Days.push({
      dateKey: key,
      weekdayIndex: day.getDay(),
      count,
      met: count >= goal,
      isToday: offset === 0,
    });
  }

  return {
    todayCount,
    goal,
    goalMetToday,
    progress,
    remainingToday,
    currentStreak,
    bestStreak,
    totalActiveDays,
    last7Days,
  };
}

/**
 * Seeds `dailyReads` entries from legacy `read` timestamps if a reader upgrades
 * from an earlier version that didn't record `dailyReads`.
 */
export function backfillDailyReads(
  read: Record<string, number>,
  existing: Record<string, string[]> = {}
): Record<string, string[]> {
  const next: Record<string, string[]> = { ...existing };
  for (const [ref, ts] of Object.entries(read)) {
    if (!Number.isFinite(ts) || ts <= 0) continue;
    const key = toLocalDateKey(new Date(ts));
    const list = next[key] ?? [];
    if (!list.includes(ref)) {
      next[key] = [...list, ref];
    }
  }
  return next;
}
