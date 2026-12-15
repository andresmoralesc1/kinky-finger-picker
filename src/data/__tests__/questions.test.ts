import {
  questions,
  groupQuestions,
  getQuestionsByLevel,
  getRandomQuestion,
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

  it('includes at least 36 Enamorarse prompts distributed across 3 progressive depth blocks', () => {
    const loveQuestions = questions.filter(q => q.level === 'love');
    expect(loveQuestions.length).toBeGreaterThanOrEqual(36);

    const b1 = loveQuestions.filter(q => q.depthBlock === 1);
    const b2 = loveQuestions.filter(q => q.depthBlock === 2);
    const b3 = loveQuestions.filter(q => q.depthBlock === 3);

    expect(b1.length).toBeGreaterThanOrEqual(10);
    expect(b2.length).toBeGreaterThanOrEqual(10);
    expect(b3.length).toBeGreaterThanOrEqual(10);
  });

  it('progresses naturally through depthBlock 1 -> 2 -> 3 in Enamorarse level', () => {
    const lovePool = getQuestionsByLevel('love');
    const block1Ids = lovePool.filter(q => q.depthBlock === 1).map(q => q.id);
    const block2Ids = lovePool.filter(q => q.depthBlock === 2).map(q => q.id);

    // Fresh session: should pick from Block 1 first
    const firstDraw = getRandomQuestion('love', undefined, []);
    expect(firstDraw.depthBlock).toBe(1);

    // After all Block 1 questions are used: should advance to Block 2
    const secondDraw = getRandomQuestion('love', undefined, block1Ids);
    expect(secondDraw.depthBlock).toBe(2);

    // After Block 1 and Block 2 are used: should advance to Block 3
    const thirdDraw = getRandomQuestion('love', undefined, [...block1Ids, ...block2Ids]);
    expect(thirdDraw.depthBlock).toBe(3);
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

    // When every question is hidden, gracefully falls back instead of returning empty array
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
  it('replaces pair, protagonist, group, and selected pair tokens cleanly', () => {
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

    const result = formatQuestionForGroup(
      '{PAREJA_1} saluda a {PAREJA_2}. {GRUPO} apoyan a {PROTAGONISTA}. Destaca {PAREJA_ELEGIDA}.',
      context
    );

    expect(result).toContain('Luna y Leo');
    expect(result).toContain('Mía y Noa');
    expect(result).toContain('Luna');
    expect(result).not.toContain('{PAREJA_1}');
    expect(result).not.toContain('{PROTAGONISTA}');
    expect(result).not.toContain('{GRUPO}');
  });
});
