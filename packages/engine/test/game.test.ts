import { describe, expect, it } from 'vitest';
import { advancePhase, createGame, HUMAN_ID } from '../src';
import { playWholeGame } from './helpers';

describe('jogo completo', () => {
  it('cria 8 técnicos: você + 7 bots com nomes únicos', () => {
    const g = createGame({ humanName: '  Teste FC  ', formation: '4-2-3-1', seed: 1 });
    expect(g.managers).toHaveLength(8);
    expect(g.managers[HUMAN_ID]!.name).toBe('Teste FC');
    expect(g.managers[HUMAN_ID]!.human).toBe(true);
    expect(new Set(g.managers.map((m) => m.name)).size).toBe(8);
  });

  it('nome vazio vira "Meu Time FC" e nomes longos são cortados', () => {
    expect(createGame({ humanName: '   ', formation: '4-3-3', seed: 1 }).managers[0]!.name).toBe('Meu Time FC');
    expect(createGame({ humanName: 'x'.repeat(50), formation: '4-3-3', seed: 1 }).managers[0]!.name).toHaveLength(22);
  });

  it('dá pra jogar com 3, 5 ou 7 bots (montagem encurta junto)', () => {
    for (const bots of [3, 5, 7] as const) {
      const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 9, bots });
      expect(g.managers).toHaveLength(bots + 1);
      expect(new Set(g.managers.map((m) => m.name)).size).toBe(bots + 1);
      const full = playWholeGame(100 + bots, '4-3-3', bots);
      expect(full.draft.log).toHaveLength(11 * (bots + 1));
      expect(full.legends!.log).toHaveLength(bots + 1);
      expect(full.phase).toBe('finished');
    }
    expect(() => createGame({ humanName: 'A', formation: '4-3-3', seed: 1, bots: 4 as 3 })).toThrow();
  });

  it('não avança de fase antes da hora', () => {
    const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 2 });
    expect(advancePhase(g)).toBe(false);
    expect(g.phase).toBe('draft');
  });

  it('a mesma semente gera exatamente o mesmo campeonato', () => {
    const a = playWholeGame(2026), b = playWholeGame(2026);
    expect(a.tournament!.champion).toBe(b.tournament!.champion);
    expect(JSON.stringify(a.tournament!.table)).toBe(JSON.stringify(b.tournament!.table));
  });

  it('300 campeonatos completos sem erro, com campeões variados', () => {
    const champions = new Map<number, number>();
    for (let seed = 1000; seed < 1300; seed++) {
      const g = playWholeGame(seed);
      expect(g.phase).toBe('finished');
      champions.set(g.tournament!.champion!, (champions.get(g.tournament!.champion!) ?? 0) + 1);
    }
    expect(champions.size).toBeGreaterThanOrEqual(6); // ninguém domina sempre
  }, 60_000); // teste pesado: folga para máquinas ocupadas
});
