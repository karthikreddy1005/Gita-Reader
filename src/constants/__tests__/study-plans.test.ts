import { STUDY_PLANS, getStudyPlan } from '@/constants/study-plans';
import { VERSES, getVerse } from '@/data';
import { useLibrary } from '@/store/library';

describe('700-verse corpus & guided study plans', () => {
  it('loads all 700 canonical verses with word meanings and audio URLs', () => {
    expect(VERSES).toHaveLength(700);
    for (const verse of VERSES) {
      expect(verse.audioUrl).toMatch(/^https:\/\/raw\.githubusercontent\.com\/gita\/gita\//);
      expect(verse.translations.purohit?.trim().length).toBeGreaterThan(5);
    }
  });

  it('anchors every study plan day on a real verse with explanation and prompt', () => {
    const ids = new Set<string>();
    expect(STUDY_PLANS.length).toBeGreaterThanOrEqual(6);
    expect(STUDY_PLANS.some((p) => p.isFree)).toBe(true);

    for (const plan of STUDY_PLANS) {
      expect(ids.has(plan.id)).toBe(false);
      ids.add(plan.id);
      expect(getStudyPlan(plan.id)).toBe(plan);
      expect(plan.days.length).toBeGreaterThanOrEqual(5);

      for (const day of plan.days) {
        const verse = getVerse(day.verseRef);
        expect(verse).toBeDefined();
        expect(day.explanation.trim().length).toBeGreaterThan(20);
        expect(day.practice.trim().length).toBeGreaterThan(10);
        expect(day.prompt.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it('persists personal journal notes and study plan progress in the library store', () => {
    useLibrary.getState().reset();
    useLibrary.getState().setNote('2.47', 'Focus on steady craft today.');
    expect(useLibrary.getState().notes['2.47']?.text).toBe('Focus on steady craft today.');

    useLibrary.getState().setNote('2.47', '   ');
    expect(useLibrary.getState().notes['2.47']).toBeUndefined();

    useLibrary.getState().togglePlanDay('calm-anxiety', 1);
    useLibrary.getState().togglePlanDay('calm-anxiety', 3);
    expect(useLibrary.getState().completedPlanDays['calm-anxiety']).toEqual([1, 3]);

    useLibrary.getState().togglePlanDay('calm-anxiety', 1);
    expect(useLibrary.getState().completedPlanDays['calm-anxiety']).toEqual([3]);
  });
});
