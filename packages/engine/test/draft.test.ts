import { describe, expect, it } from 'vitest';
import { plays, MIN_FIT, OFFER_SIZE, bestSlotFor, botDraftChoice, createGame, effectiveOvr, emptySlots, orderForRound, pickCard, picksUntil, ROUNDS } from '../src';
import { currentManager } from './helpers';

describe('montagem em turnos', () => {
  it('ordem em cobra: rodadas ímpares invertem', () => {
    const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 1 });
    expect(orderForRound(g.draft, 1)).toEqual([...orderForRound(g.draft, 0)].reverse());
    expect(orderForRound(g.draft, 2)).toEqual(orderForRound(g.draft, 0));
  });

  it('a oferta tem OFFER_SIZE (5) cartas e elas ficam reservadas', () => {
    const g = createGame({ humanName: 'A', formation: '4-2-3-1', seed: 2 });
    expect(g.draft.offer).toHaveLength(OFFER_SIZE);
    for (const p of g.draft.offer) expect(g.draft.pool.has(p.id)).toBe(false);
  });

  it('posições sorteadas: pelo menos 2 cartas servem numa vaga vazia, no máximo 1 goleiro se já tem goleiro', () => {
    let variadas = 0;
    for (let seed = 200; seed < 230; seed++) {
      const g = createGame({ humanName: 'A', formation: (['4-3-3', '4-2-3-1', '4-4-2', '3-5-2'] as const)[seed % 4]!, seed });
      while (!g.draft.done) {
        const m = currentManager(g);
        // as garantidas são da posição PRINCIPAL de uma vaga vazia (faltando PD, vem PD)
        const abertas = emptySlots(m).map((i) => m.slots[i]!.pos);
        const fit = g.draft.offer.filter((p) => abertas.includes(p.pos));
        expect(fit.length, `rodada ${g.draft.round}`).toBeGreaterThanOrEqual(Math.min(MIN_FIT, g.draft.offer.length));
        const temGoleiro = !emptySlots(m).some((i) => m.slots[i]!.pos === 'GOL');
        if (temGoleiro) expect(g.draft.offer.filter((p) => p.pos === 'GOL').length).toBeLessThanOrEqual(1);
        if (new Set(g.draft.offer.map((p) => p.pos)).size > 1) variadas++;
        pickCard(g.draft, g.managers, g.catalog, g.rng, botDraftChoice(g.draft.offer, g.rng, m));
      }
      for (const m of g.managers) expect(m.slots.every((s) => s.player)).toBe(true); // time completo
    }
    expect(variadas).toBeGreaterThan(100); // os pacotes misturam posições
  });

  it('o técnico escolhe a vaga: a carta vai para a vaga pedida (vazia)', () => {
    const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 5 });
    const m = currentManager(g);
    const vaga = emptySlots(m)[3]!;
    const e = pickCard(g.draft, g.managers, g.catalog, g.rng, 0, vaga);
    expect(e.slot).toBe(vaga);
    expect(m.slots[vaga]!.player).toBe(e.player);
  });

  it('não deixa colocar em vaga ocupada; sem vaga informada vai para a melhor', () => {
    const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 6 });
    const m = currentManager(g);
    const p = g.draft.offer[0]!;
    const melhor = bestSlotFor(m, p);
    pickCard(g.draft, g.managers, g.catalog, g.rng, 0);
    expect(m.slots[melhor]!.player).toBe(p);
    while (currentManager(g) !== m) pickCard(g.draft, g.managers, g.catalog, g.rng, 0);
    expect(() => pickCard(g.draft, g.managers, g.catalog, g.rng, 0, melhor)).toThrow(/vaga já tem/);
  });

  it('bot prefere a carta que rende mais numa vaga dele (overall efetivo)', () => {
    const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 7 });
    const m = currentManager(g);
    const k = botDraftChoice(g.draft.offer, () => 0, m);
    const val = (p: (typeof g.draft.offer)[number]) => effectiveOvr(p, m.slots[bestSlotFor(m, p)]!.pos);
    expect(val(g.draft.offer[k]!)).toBe(Math.max(...g.draft.offer.map(val)));
  });

  it('as cartas não escolhidas voltam para o monte', () => {
    const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 3 });
    const [, ...rest] = g.draft.offer;
    const entry = pickCard(g.draft, g.managers, g.catalog, g.rng, 0);
    expect(entry.left).toEqual(rest);
    for (const p of rest) expect(g.draft.pool.has(p.id) || g.draft.offer.includes(p)).toBe(true);
  });

  it('montagem completa: 11 jogadores por time, sem repetição e quase todos na posição', () => {
    let naPosicao = 0, total = 0;
    for (let seed = 0; seed < 40; seed++) {
      const g = createGame({ humanName: 'A', formation: (['4-3-3', '4-2-3-1', '4-4-2', '3-5-2'] as const)[seed % 4]!, seed });
      let picks = 0;
      while (!g.draft.done) {
        pickCard(g.draft, g.managers, g.catalog, g.rng, botDraftChoice(g.draft.offer, g.rng, currentManager(g)));
        picks++;
      }
      expect(picks).toBe(ROUNDS * 8);
      const ids = g.managers.flatMap((m) => m.slots.map((s) => s.player!.id));
      expect(new Set(ids).size).toBe(ids.length);
      for (const m of g.managers) for (const s of m.slots) {
        expect(s.player).not.toBeNull();
        if (plays(s.player!, s.pos)) naPosicao++;
        total++;
        expect(s.player!.filler).toBeFalsy();
      }
    }
    expect(naPosicao / total).toBeGreaterThan(0.9); // bots montam times coerentes
  });

  it('não deixa escolher depois que acabou nem carta inexistente', () => {
    const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 4 });
    expect(() => pickCard(g.draft, g.managers, g.catalog, g.rng, 7)).toThrow();
    while (!g.draft.done) pickCard(g.draft, g.managers, g.catalog, g.rng, 0);
    expect(() => pickCard(g.draft, g.managers, g.catalog, g.rng, 0)).toThrow();
  });

  it('picksUntil conta corretamente até a vez do humano', () => {
    const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 5 });
    const n = picksUntil(g.draft, 0)!;
    for (let i = 0; i < n; i++) pickCard(g.draft, g.managers, g.catalog, g.rng, 0);
    expect(currentManager(g).id).toBe(0);
    expect(picksUntil(g.draft, 0)).toBe(0);
  });

  it('é determinístico com a mesma semente', () => {
    const run = () => {
      const g = createGame({ humanName: 'A', formation: '4-3-3', seed: 99 });
      while (!g.draft.done) pickCard(g.draft, g.managers, g.catalog, g.rng, botDraftChoice(g.draft.offer, g.rng));
      return g.managers.map((m) => m.slots.map((s) => s.player!.name).join(','));
    };
    expect(run()).toEqual(run());
  });
});
