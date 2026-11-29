import {
  addDays,
  backfillDailyReads,
  getStreakInfo,
  getTodayReadCount,
  toLocalDateKey,
} from '@/lib/habits';

describe('toLocalDateKey', () => {
  it('formats local calendar dates as YYYY-MM-DD', () => {
    expect(toLocalDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toLocalDateKey(new Date(2026, 10, 29, 0, 1))).toBe('2026-11-29');
  });
});

describe('getStreakInfo', () => {
  const now = new Date(2026, 10, 29, 9, 0);

  it('starts at zero when no verses have been read', () => {
    const info = getStreakInfo({}, 3, now);
    expect(info.todayCount).toBe(0);
    expect(info.goalMetToday).toBe(false);
    expect(info.remainingToday).toBe(3);
    expect(info.currentStreak).toBe(0);
    expect(info.bestStreak).toBe(0);
    expect(info.last7Days).toHaveLength(7);
  });

  it('counts consecutive days ending yesterday when today is not yet met', () => {
    const d1 = toLocalDateKey(addDays(now, -1));
    const d2 = toLocalDateKey(addDays(now, -2));
    const d3 = toLocalDateKey(addDays(now, -3));

    const info = getStreakInfo(
      {
        [d1]: ['1.1', '1.2', '1.3'],
        [d2]: ['1.4', '1.5', '1.6'],
        [d3]: ['2.1', '2.2'], // under goal of 3 -> breaks before d2
      },
      3,
      now
    );

    expect(info.todayCount).toBe(0);
    expect(info.currentStreak).toBe(2);
    expect(info.bestStreak).toBe(2);
  });

  it('extends the streak when today meets the daily goal', () => {
    const today = toLocalDateKey(now);
    const yday = toLocalDateKey(addDays(now, -1));

    const info = getStreakInfo(
      {
        [today]: ['2.47', '2.48', '2.49'],
        [yday]: ['1.1', '1.2', '1.3'],
      },
      3,
      now
    );

    expect(info.goalMetToday).toBe(true);
    expect(info.remainingToday).toBe(0);
    expect(info.currentStreak).toBe(2);
    expect(info.progress).toBe(1);
  });

  it('tracks best historical streak separately from current streak', () => {
    const d10 = toLocalDateKey(addDays(now, -10));
    const d9 = toLocalDateKey(addDays(now, -9));
    const d8 = toLocalDateKey(addDays(now, -8));
    const today = toLocalDateKey(now);

    const info = getStreakInfo(
      {
        [d10]: ['1.1'],
        [d9]: ['1.2'],
        [d8]: ['1.3'],
        [today]: ['2.47'],
      },
      1,
      now
    );

    expect(info.currentStreak).toBe(1);
    expect(info.bestStreak).toBe(3);
    expect(info.totalActiveDays).toBe(4);
  });
});

describe('getTodayReadCount & backfillDailyReads', () => {
  it('counts verses read on the requested day and backfills legacy timestamps', () => {
    const ts = new Date(2026, 10, 29, 10, 30).getTime();
    const backfilled = backfillDailyReads({ '2.47': ts, '2.48': ts });
    expect(getTodayReadCount(backfilled, new Date(2026, 10, 29, 18, 0))).toBe(2);
  });
});
