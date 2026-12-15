import {
  generateDailyChallenges,
  initializeDailyChallengeProgress,
  isNewDay,
  resetDailyStats,
  updateChallengeProgress,
  getTotalXPReward,
  getTodayDateString,
} from '../dailyChallenges';
import { DailyChallengeProgress } from '../../types';

describe('Daily Challenges System', () => {
  it('generates deterministic challenges for the same date seed with unique types', () => {
    const first = generateDailyChallenges('2026-08-14');
    const second = generateDailyChallenges('2026-08-14');

    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThanOrEqual(2);
    expect(first.length).toBeLessThanOrEqual(3);

    const uniqueTypes = new Set(first.map(c => c.type));
    expect(uniqueTypes.size).toBe(first.length);
  });

  it('detects new day accurately', () => {
    expect(isNewDay(undefined)).toBe(true);
    expect(isNewDay('1999-01-01')).toBe(true);
    expect(isNewDay(getTodayDateString())).toBe(false);
  });

  it('correctly evaluates speed_15 and speed_10 completion thresholds', () => {
    const base = initializeDailyChallengeProgress();
    const withSpeedChallenges: DailyChallengeProgress = {
      ...base,
      challenges: [
        {
          id: 'speed_15',
          type: 'speed',
          title: 'Demonio Veloz',
          description: 'Completa un reto en menos de 15 segundos',
          difficulty: 'hard',
          requirement: 1,
          progress: 0,
          completed: false,
          xpReward: 300,
          icon: '⚡',
        },
        {
          id: 'speed_10',
          type: 'speed',
          title: 'Rayo Veloz',
          description: 'Completa un reto en menos de 10 segundos',
          difficulty: 'epic',
          requirement: 1,
          progress: 0,
          completed: false,
          xpReward: 500,
          icon: '⚡⚡',
        },
      ],
    };

    // 12 seconds should complete speed_15, but NOT speed_10
    const after12s = updateChallengeProgress(withSpeedChallenges, {
      ...withSpeedChallenges.dailyStats,
      fastestCompletion: 12,
    });
    expect(after12s.challenges[0].completed).toBe(true);
    expect(after12s.challenges[1].completed).toBe(false);
    expect(after12s.totalChallengesCompleted).toBe(1);

    // 8 seconds should complete speed_10 as well
    const after8s = updateChallengeProgress(after12s, {
      ...after12s.dailyStats,
      fastestCompletion: 8,
    });
    expect(after8s.challenges[1].completed).toBe(true);
    expect(after8s.totalChallengesCompleted).toBe(2);
    expect(getTotalXPReward(after8s)).toBe(800);
  });

  it('tracks Enamorarse (love) level specific daily challenges', () => {
    const base = initializeDailyChallengeProgress();
    const withLoveChallenge: DailyChallengeProgress = {
      ...base,
      challenges: [
        {
          id: 'love_connection',
          type: 'level_specific',
          title: 'Conexión Profunda',
          description: 'Completa 4 rondas en nivel Enamorarse',
          difficulty: 'normal',
          requirement: 4,
          progress: 0,
          completed: false,
          xpReward: 180,
          icon: '💞',
          specificLevel: 'love',
        },
      ],
    };

    const mid = updateChallengeProgress(withLoveChallenge, {
      ...withLoveChallenge.dailyStats,
      levelStats: { ...withLoveChallenge.dailyStats.levelStats, love: 2 },
    });
    expect(mid.challenges[0].progress).toBe(2);
    expect(mid.challenges[0].completed).toBe(false);

    const done = updateChallengeProgress(mid, {
      ...mid.dailyStats,
      levelStats: { ...mid.dailyStats.levelStats, love: 4 },
    });
    expect(done.challenges[0].progress).toBe(4);
    expect(done.challenges[0].completed).toBe(true);
  });

  it('increments streak on consecutive completed days and resets dailyStats', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayString = yesterday.toISOString().split('T')[0];

    const completedYesterday: DailyChallengeProgress = {
      ...initializeDailyChallengeProgress(),
      date: yesterdayString,
      streak: 2,
      challenges: [
        {
          id: 'rounds_5',
          type: 'rounds',
          title: 'El Alma de la Fiesta',
          description: 'Juega 5 rondas hoy',
          difficulty: 'normal',
          requirement: 5,
          progress: 5,
          completed: true,
          xpReward: 150,
          icon: '🎲',
        },
      ],
    };

    const nextDay = resetDailyStats(completedYesterday);
    expect(nextDay.date).toBe(getTodayDateString());
    expect(nextDay.streak).toBe(3);
    expect(nextDay.dailyStats.roundsPlayed).toBe(0);
    expect(nextDay.dailyStats.levelStats.love).toBe(0);
  });
});
