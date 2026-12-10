import { describe, expect, it } from 'vitest';
import { createRng, createTournament, scorerRanking, standings, topScorers, type Manager } from '../src';
import { playWholeGame } from './helpers';

describe('campeonato', () => {
  it('grupos de 4: cada par se enfrenta exatamente uma vez', () => {
    const t = createTournament([0, 1, 2, 3, 4, 5, 6, 7], createRng(1));
    for (const g of ['A', 'B'] as const) {
      const pairs = t.stages.flatMap((s) => s.matches.filter((m) => m.group === g).map((m) => [m.home, m.away].sort().join('-')));
      expect(pairs).toHaveLength(6);
      expect(new Set(pairs).size).toBe(6);
    }
    expect(t.stages).toHaveLength(3);
  });

  it('aceita 4, 6 ou 8 times e recusa outros tamanhos', () => {
    for (const n of [4, 6, 8]) expect(() => createTournament([...Array(n).keys()], createRng(1))).not.toThrow();
    for (const n of [2, 3, 5, 7, 10]) expect(() => createTournament([...Array(n).keys()], createRng(1))).toThrow();
  });

  it('6 times: 2 grupos de 3, cada um joga 2 vezes, depois semifinal e final', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = playWholeGame(seed, '4-3-3', 5);
      const t = g.tournament!;
      expect(g.managers).toHaveLength(6);
      expect(t.groups.A).toHaveLength(3);
      expect(t.groups.B).toHaveLength(3);
      expect(t.stages.map((s) => s.key)).toEqual(['g1', 'g2', 'g3', 'semi', 'final']);
      for (const id of [...t.groups.A, ...t.groups.B]) expect(t.table[id]!.j).toBe(2);
      const A = standings(t, 'A', g.managers), B = standings(t, 'B', g.managers);
      expect([t.stages[3]!.matches[0]!.home, t.stages[3]!.matches[0]!.away]).toEqual([A[0], B[1]]);
      expect(t.champion).toBe(t.stages[4]!.matches[0]!.winner);
      expect(Object.keys(t.fate)).toHaveLength(6);
    }
  });

  it('4 times: 1 grupo de 4 e final direta entre 1º e 2º', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = playWholeGame(seed, '4-2-3-1', 3);
      const t = g.tournament!;
      expect(g.managers).toHaveLength(4);
      expect(t.groups.B).toHaveLength(0);
      expect(t.stages.map((s) => s.key)).toEqual(['g1', 'g2', 'g3', 'final']);
      for (const id of t.groups.A) expect(t.table[id]!.j).toBe(3);
      const A = standings(t, 'A', g.managers);
      const f = t.stages[3]!.matches[0]!;
      expect([f.home, f.away]).toEqual([A[0], A[1]]);
      expect(t.fate[A[2]!]).toBe('grupos');
      expect(t.fate[A[3]!]).toBe('grupos');
      expect(t.champion).toBe(f.winner);
    }
  });

  it('campeonato completo: classificação, semifinais cruzadas, final e campeão', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const g = playWholeGame(seed, (['4-3-3', '4-2-3-1', '4-4-2', '3-5-2'] as const)[seed % 4]!);
      const t = g.tournament!;
      expect(g.phase).toBe('finished');
      expect(t.stages.map((s) => s.key)).toEqual(['g1', 'g2', 'g3', 'semi', 'final']);
      const A = standings(t, 'A', g.managers), B = standings(t, 'B', g.managers);
      const semi = t.stages[3]!.matches;
      expect([semi[0]!.home, semi[0]!.away]).toEqual([A[0], B[1]]);
      expect([semi[1]!.home, semi[1]!.away]).toEqual([B[0], A[1]]);
      const final = t.stages[4]!.matches[0]!;
      expect(semi.map((m) => m.winner)).toEqual([final.home, final.away]);
      expect(t.champion).toBe(final.winner);
      // cada time jogou 3 vezes nos grupos e pontos batem com V/E
      for (const id of [...A, ...B]) {
        const r = t.table[id]!;
        expect(r.j).toBe(3);
        expect(r.p).toBe(r.v * 3 + r.e);
      }
      // todo mundo tem um destino
      expect(Object.keys(t.fate)).toHaveLength(8);
      // artilharia = total de gols do campeonato
      const totalGoals = t.stages.flatMap((s) => s.matches).reduce((s, m) => s + m.gh + m.ga, 0);
      expect(Object.values(t.scorers).reduce((s, x) => s + x.goals, 0)).toBe(totalGoals);
      expect(topScorers(t)[0]!.goals).toBeGreaterThan(0);
    }
  });

  it('artilharia: ordenada por gols, empatados dividem a posição e cada artilheiro aponta o jogador certo', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = playWholeGame(seed);
      const r = scorerRanking(g.tournament!);
      expect(r.length).toBeGreaterThan(0);
      expect(r[0]!.rank).toBe(1);
      for (let i = 1; i < r.length; i++) {
        expect(r[i]!.goals).toBeLessThanOrEqual(r[i - 1]!.goals);
        if (r[i]!.goals === r[i - 1]!.goals) expect(r[i]!.rank).toBe(r[i - 1]!.rank);
        else expect(r[i]!.rank).toBe(i + 1);
      }
      for (const s of r) {
        expect(s.playerId).not.toBeNull();
        const p = g.managers[s.managerId]!.slots.find((sl) => sl.player?.id === s.playerId)?.player;
        expect(p?.name).toBe(s.name);
      }
    }
  });

  it('tabela ordena por pontos, saldo e gols', () => {
    const g = playWholeGame(5);
    const t = g.tournament!;
    const order = standings(t, 'A', g.managers as Manager[]);
    for (let i = 1; i < order.length; i++) {
      const a = t.table[order[i - 1]!]!, b = t.table[order[i]!]!;
      expect(a.p > b.p || (a.p === b.p && a.gp - a.gc >= b.gp - b.gc)).toBe(true);
    }
  });
});
