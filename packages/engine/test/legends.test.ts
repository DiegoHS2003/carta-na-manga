import { describe, expect, it } from 'vitest';
import {
  advancePhase, botDraftChoice, chooseLegend, currentManagerId, choosePosition, createGame, nextLegendTurn, pickCard, plays,
  POSITIONS, positionsOf, ratings, replaceableSlots, replaceSlot, type Game,
} from '../src';

function draftDone(seed: number, formation: '4-3-3' | '4-4-2' = '4-4-2'): Game {
  const g = createGame({ humanName: 'A', formation, seed });
  while (!g.draft.done) pickCard(g.draft, g.managers, g.catalog, g.rng, botDraftChoice(g.draft.offer, g.rng, g.managers[currentManagerId(g.draft)]));
  advancePhase(g);
  return g;
}

describe('Fase das Lendas', () => {
  it('ordem do mais fraco para o mais forte', () => {
    const g = draftDone(10);
    const ovr = g.legends!.order.map((id) => ratings(g.managers[id]!).ovr);
    expect(ovr).toEqual([...ovr].sort((a, b) => a - b));
  });

  it('oferece até 3 lendas que jogam na posição escolhida', () => {
    const g = draftDone(11);
    const L = g.legends!;
    const m = g.managers[L.turn!.managerId]!;
    choosePosition(L, g.managers, g.catalog, g.rng, positionsOf(m)[0]!);
    expect(L.turn!.options.length).toBeGreaterThan(0);
    expect(L.turn!.options.length).toBeLessThanOrEqual(3);
    for (const p of L.turn!.options) {
      expect(p.legend).toBe(true);
      expect(plays(p, L.turn!.pos!)).toBe(true);
    }
  });

  it('não aceita posição que o time não tem', () => {
    // procura uma partida em que o primeiro da fila não usa todas as posições (4-3-3 usa todas)
    for (let seed = 12; seed < 60; seed++) {
      const g = draftDone(seed);
      const L = g.legends!;
      const m = g.managers[L.turn!.managerId]!;
      const missing = POSITIONS.find((p) => !positionsOf(m).includes(p));
      if (!missing) continue;
      expect(() => choosePosition(L, g.managers, g.catalog, g.rng, missing)).toThrow();
      return;
    }
    throw new Error('nenhum cenário encontrado');
  });

  it('com 2 jogadores na posição, pede quem sai; a lenda entra e as outras voltam', () => {
    const g = draftDone(13, '4-4-2');
    const L = g.legends!;
    const m = g.managers[L.turn!.managerId]!;
    choosePosition(L, g.managers, g.catalog, g.rng, 'ZAG');
    const options = [...L.turn!.options];
    chooseLegend(L, g.managers, 0);
    if (m.formation === '4-4-2' || replaceableSlots(L, m).length > 1) {
      expect(L.turn!.stage).toBe('out');
      const slot = replaceableSlots(L, m)[1]!;
      const res = replaceSlot(L, g.managers, slot);
      expect(m.slots[slot]!.player).toBe(options[0]);
      expect(res.delta).toBe(options[0]!.ovr - res.replaced!.ovr);
    }
    for (const o of options.slice(1)) expect(L.used.has(o.id)).toBe(false);
    expect(L.used.has(options[0]!.id)).toBe(true);
  });

  it('não deixa trocar um jogador de outra posição', () => {
    const g = draftDone(14, '4-4-2');
    const L = g.legends!;
    const m = g.managers[L.turn!.managerId]!;
    choosePosition(L, g.managers, g.catalog, g.rng, 'ZAG');
    chooseLegend(L, g.managers, 0);
    if (L.turn!.stage === 'out') {
      const gk = m.slots.findIndex((s) => s.pos === 'GOL');
      expect(() => replaceSlot(L, g.managers, gk)).toThrow();
    }
  });

  it('a fase termina depois de 8 vezes e nenhuma lenda se repete', () => {
    const g = draftDone(15);
    const L = g.legends!;
    let turns = 0;
    while (!L.done) {
      const m = g.managers[L.turn!.managerId]!;
      choosePosition(L, g.managers, g.catalog, g.rng, positionsOf(m)[turns % positionsOf(m).length]!);
      if (L.turn!.stage === 'cards') chooseLegend(L, g.managers, 0);
      if (L.turn!.stage === 'out') replaceSlot(L, g.managers, replaceableSlots(L, m)[0]!);
      nextLegendTurn(L);
      turns++;
    }
    expect(turns).toBe(8);
    const legendIds = g.managers.flatMap((m) => m.slots.filter((s) => s.player?.legend).map((s) => s.player!.id));
    expect(new Set(legendIds).size).toBe(legendIds.length);
    for (const m of g.managers) for (const s of m.slots) if (s.player?.legend) expect(plays(s.player, s.pos)).toBe(true); // a lenda entra numa posição dela
  });

  it('não pula a vez antes de terminar', () => {
    const g = draftDone(16);
    expect(() => nextLegendTurn(g.legends!)).toThrow();
  });
});
