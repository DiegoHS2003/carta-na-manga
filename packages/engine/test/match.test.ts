import { describe, expect, it } from 'vitest';
import { createMatch, createRng, expectedGoals, liveScore, simulateHalf, type Manager } from '../src';
import { playWholeGame } from './helpers';

const teams = (): Manager[] => playWholeGame(77).managers;

describe('partida', () => {
  it('time mais forte faz mais gols em média', () => {
    const ms = teams();
    const sorted = [...ms].sort((x, y) => x.slots.reduce((s, q) => s + q.player!.ovr, 0) - y.slots.reduce((s, q) => s + q.player!.ovr, 0));
    const weak = sorted[0]!, strong = sorted[7]!;
    const xg = expectedGoals(strong, weak);
    expect(xg.h).toBeGreaterThan(xg.a);
  });

  it('o placar bate com os eventos de gol e os minutos ficam no tempo certo', () => {
    const ms = teams();
    const rng = createRng(1);
    for (let i = 0; i < 200; i++) {
      const m = createMatch('x', 0, 1, false);
      simulateHalf(m, ms, 1, rng);
      expect(m.events.every((e) => e.min >= 1 && e.min <= 45)).toBe(true);
      simulateHalf(m, ms, 2, rng);
      expect(m.events.filter((e) => e.min > 45).every((e) => e.min <= 90)).toBe(true);
      const goals = m.events.filter((e) => e.kind === 'goal');
      expect(m.gh + m.ga).toBe(goals.length);
      expect(liveScore(m, 90)).toEqual({ h: m.gh, a: m.ga });
      // todo gol sabe quem marcou e esse jogador está no time que marcou
      for (const e of goals) {
        const team = ms[e.managerId]!;
        expect(team.slots.some((s) => s.player?.id === e.playerId && s.player?.name === e.player)).toBe(true);
      }
    }
  });

  it('não simula o 2º tempo antes do 1º', () => {
    const m = createMatch('x', 0, 1, false);
    expect(() => simulateHalf(m, teams(), 2, createRng(1))).toThrow();
  });

  it('média de gols realista (entre 1,5 e 4 por jogo)', () => {
    const ms = teams();
    const rng = createRng(3);
    let total = 0;
    const n = 2000;
    for (let i = 0; i < n; i++) {
      const m = createMatch('x', i % 8, (i + 3) % 8, false);
      simulateHalf(m, ms, 1, rng);
      simulateHalf(m, ms, 2, rng);
      total += m.gh + m.ga;
    }
    expect(total / n).toBeGreaterThan(1.5);
    expect(total / n).toBeLessThan(4);
  });
});
