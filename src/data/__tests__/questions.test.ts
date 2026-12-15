import {
  questions,
  groupQuestions,
  getQuestionsByLevel,
  getRandomQuestion,
  getLocalizedQuestionText,
  formatQuestionForPair,
  formatQuestionForGroup,
} from '../questions';
import { Player, GroupInteractionContext, IntensityLevel } from '../../types';

const makePlayer = (overrides: Partial<Player> = {}): Player => ({
  id: 1,
  x: 100,
  y: 100,
  color: '#FF75A0',
  ...overrides,
});

describe('Questions Engine & Enamorarse Level', () => {
  it('provides questions for all four intensity levels including love', () => {
    const levels: IntensityLevel[] = ['love', 'mild', 'spicy', 'extreme'];
    levels.forEach(level => {
      const pool = getQuestionsByLevel(level);
      expect(pool.length).toBeGreaterThan(0);
      expect(pool.every(q => q.level === level)).toBe(true);
    });
  });

  it('includes at least 50 Enamorarse prompts distributed across 3 progressive depth blocks', () => {
    const loveQuestions = questions.filter(q => q.level === 'love');
    expect(loveQuestions.length).toBeGreaterThanOrEqual(50);

    const b1 = loveQuestions.filter(q => q.depthBlock === 1);
    const b2 = loveQuestions.filter(q => q.depthBlock === 2);
    const b3 = loveQuestions.filter(q => q.depthBlock === 3);

    expect(b1.length).toBeGreaterThanOrEqual(14);
    expect(b2.length).toBeGreaterThanOrEqual(14);
    expect(b3.length).toBeGreaterThanOrEqual(14);
  });

  it('provides complete English translations for every built-in and group prompt', () => {
    const allBuiltIn = [...questions, ...groupQuestions];
    allBuiltIn.forEach(q => {
      const enText = getLocalizedQuestionText(q, 'en');
      expect(enText).toBeTruthy();
      expect(enText.trim().length).toBeGreaterThan(5);
      expect(enText).not.toBe(q.text);
    });
  });

  it('progresses naturally through depthBlock 1 -> 2 -> 3 in Enamorarse level', () => {
    const lovePool = getQuestionsByLevel('love');
    const block1Ids = lovePool.filter(q => q.depthBlock === 1).map(q => q.id);
    const block2Ids = lovePool.filter(q => q.depthBlock === 2).map(q => q.id);

    const firstDraw = getRandomQuestion('love', undefined, []);
    expect(firstDraw.depthBlock).toBe(1);

    const secondDraw = getRandomQuestion('love', undefined, block1Ids);
    expect(secondDraw.depthBlock).toBe(2);

    const thirdDraw = getRandomQuestion('love', undefined, [...block1Ids, ...block2Ids]);
    expect(thirdDraw.depthBlock).toBe(3);
  });

  it('never repeats cards until a level deck is exhausted, then recycles oldest seen cards (LRU)', () => {
    const mildPool = getQuestionsByLevel('mild');
    const seen: string[] = [];

    // Draw every card in mildPool: all must be unique
    for (let i = 0; i < mildPool.length; i++) {
      const drawn = getRandomQuestion('mild', undefined, seen);
      expect(seen).not.toContain(drawn.id);
      seen.push(drawn.id);
    }

    // Deck is now 100% exhausted; next draw must NOT repeat the most recently seen cards
    const recentSlice = seen.slice(-Math.min(10, Math.floor(seen.length / 2)));
    for (let i = 0; i < 15; i++) {
      const recycled = getRandomQuestion('mild', undefined, seen);
      expect(recentSlice).not.toContain(recycled.id);
    }
  });

  it('broadens narrow groupMode pools before repeating already-seen group cards', () => {
    const narrowCards = groupQuestions.filter(q => q.level === 'spicy' && q.groupMode === 'cross_couples');
    const narrowIds = narrowCards.map(q => q.id);
    const nextGroupCard = getRandomQuestion('spicy', undefined, narrowIds, true, 'cross_couples');

    expect(nextGroupCard.groupOnly).toBe(true);
    expect(narrowIds).not.toContain(nextGroupCard.id);
  });

  it('respects preferredType filter for question vs dare', () => {
    const onlyQuestion = getRandomQuestion('love', undefined, [], false, undefined, undefined, undefined, 'question');
    const onlyDare = getRandomQuestion('love', undefined, [], false, undefined, undefined, undefined, 'dare');

    expect(onlyQuestion.type).toBe('question');
    expect(onlyDare.type).toBe('dare');
  });

  it('excludes hiddenQuestionIds safely and falls back when all are hidden', () => {
    const lovePool = getQuestionsByLevel('love');
    const allExceptOne = lovePool.slice(1).map(q => q.id);
    const remaining = getQuestionsByLevel('love', undefined, false, undefined, undefined, allExceptOne);

    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(lovePool[0].id);

    const allIds = lovePool.map(q => q.id);
    const fallback = getQuestionsByLevel('love', undefined, false, undefined, undefined, allIds);
    expect(fallback.length).toBeGreaterThan(0);
  });

  it('provides group challenges for Enamorarse level', () => {
    const loveGroup = groupQuestions.filter(q => q.level === 'love');
    expect(loveGroup.length).toBeGreaterThanOrEqual(4);
  });
});

describe('formatQuestionForPair', () => {
  it('never leaks raw {target} tokens when target is null or undefined', () => {
    const actor = makePlayer({ id: 1, name: 'Ana' });
    const text = 'Dile a {target} qué admiras de {target} y conversa con {target} sobre {target}.';
    const result = formatQuestionForPair(text, actor, null);

    expect(result).not.toContain('{target}');
    expect(result).toContain('a tu pareja');
    expect(result).toContain('de tu pareja');
    expect(result).toContain('con tu pareja');
  });

  it('formats English pair prompts cleanly without leaking tokens', () => {
    const actor = makePlayer({ id: 1, name: 'Alex' });
    const result = formatQuestionForPair('Tell {target} what you admire about {target}.', actor, null, 'en');
    expect(result).toBe('Tell your partner what you admire about your partner.');
  });

  it('formats named target properly without duplicate prepositions', () => {
    const actor = makePlayer({ id: 1, name: 'Sofía' });
    const target = makePlayer({ id: 2, name: 'Mateo' });
    const result = formatQuestionForPair('Mira a {target} y dile algo honesto a {target}.', actor, target);

    expect(result).toBe('Mira a Mateo y dile algo honesto a Mateo.');
    expect(result).not.toMatch(/\ba a\b/);
  });

  it('formats gendered target pronouns when target has no custom name', () => {
    const actor = makePlayer({ id: 1, gender: 'male' });
    const femaleTarget = makePlayer({ id: 2, gender: 'female' });
    const result = formatQuestionForPair('Dile a {target} qué te gusta de {target}.', actor, femaleTarget);

    expect(result).toBe('Dile a ella qué te gusta de ella.');
  });
});

describe('formatQuestionForGroup', () => {
  it('replaces pair, protagonist, group, and selected pair tokens cleanly in ES and EN', () => {
    const p1 = makePlayer({ id: 1, name: 'Luna' });
    const p2 = makePlayer({ id: 2, name: 'Leo' });
    const p3 = makePlayer({ id: 3, name: 'Mía' });
    const p4 = makePlayer({ id: 4, name: 'Noa' });

    const context: GroupInteractionContext = {
      totalPlayers: 4,
      interactionType: 'all_vs_one',
      pairs: [
        { player1: p1, player2: p2, pairIndex: 0 },
        { player1: p3, player2: p4, pairIndex: 1 },
      ],
      soloPlayer: p1,
      groupMembers: [p2, p3, p4],
    };

    const resultEs = formatQuestionForGroup(
      '{PAREJA_1} saluda a {PAREJA_2}. {GRUPO} apoyan a {PROTAGONISTA}. Destaca {PAREJA_ELEGIDA}.',
      context,
      'es'
    );

    expect(resultEs).toContain('Luna y Leo');
    expect(resultEs).toContain('Mía y Noa');
    expect(resultEs).toContain('Luna');
    expect(resultEs).not.toContain('{PAREJA_1}');
    expect(resultEs).not.toContain('{PROTAGONISTA}');
    expect(resultEs).not.toContain('{GRUPO}');

    const resultEn = formatQuestionForGroup(
      '{PAREJA_1} greets {PAREJA_2}. {GRUPO} cheer for {PROTAGONISTA}.',
      context,
      'en'
    );
    expect(resultEn).toContain('Luna & Leo');
    expect(resultEn).toContain('Mía & Noa');
    expect(resultEn).not.toContain('{GRUPO}');
  });
});
