export type ShlokaWidgetProps = {
  refText: string;
  chapterTitle: string;
  devanagari: string;
  translation: string;
  todayCount: number;
  dailyGoal: number;
  streakDays: number;
  streakLabel: string;
  progressLabel: string;
};

export const INITIAL_SHLOKA_WIDGET_PROPS: ShlokaWidgetProps = {
  refText: '2.47',
  chapterTitle: 'Sāṅkhya Yoga',
  devanagari: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।',
  translation: 'You have a right to action alone, never to its fruits.',
  todayCount: 0,
  dailyGoal: 3,
  streakDays: 0,
  streakLabel: '0d',
  progressLabel: '0/3 today',
};
