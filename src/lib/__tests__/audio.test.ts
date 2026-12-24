import { parseWordMeanings } from '@/lib/audio';

describe('parseWordMeanings', () => {
  it('parses em-dash separated Sanskrit-English glosses', () => {
    const raw =
      'karmaṇi—in prescribed duties; eva—only; adhikāraḥ—right; te—your; mā—not';
    const parsed = parseWordMeanings(raw);
    expect(parsed).toEqual([
      { sanskrit: 'karmaṇi', meaning: 'in prescribed duties' },
      { sanskrit: 'eva', meaning: 'only' },
      { sanskrit: 'adhikāraḥ', meaning: 'right' },
      { sanskrit: 'te', meaning: 'your' },
      { sanskrit: 'mā', meaning: 'not' },
    ]);
  });

  it('returns an empty list for blank input', () => {
    expect(parseWordMeanings(undefined)).toEqual([]);
    expect(parseWordMeanings('')).toEqual([]);
  });

  it('skips malformed fragments cleanly', () => {
    expect(parseWordMeanings('broken; dharma—righteousness; ')).toEqual([
      { sanskrit: 'dharma', meaning: 'righteousness' },
    ]);
  });
});
