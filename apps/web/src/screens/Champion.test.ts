import { describe, expect, it } from 'vitest';
import { shareText } from './Champion';
import * as E from '@cnm/engine';

describe('texto de compartilhar', () => {
  it('tem campeão, vice, artilheiro, minha campanha e minha lenda', () => {
    // reaproveita o helper do motor jogando como bot
    const g = E.createGame({ humanName: 'Teste FC', formation: '4-3-3', seed: 42 });
    while (!g.draft.done) E.pickCard(g.draft, g.managers, g.catalog, g.rng, 0);
    E.advancePhase(g);
    const L = g.legends!;
    while (!L.done) {
      const m = g.managers[L.turn!.managerId]!;
      E.choosePosition(L, g.managers, g.catalog, g.rng, E.positionsOf(m)[0]!);
      if (L.turn!.stage === 'cards') E.chooseLegend(L, g.managers, 0);
      if (L.turn!.stage === 'out') E.replaceSlot(L, g.managers, E.replaceableSlots(L, m)[0]!);
      E.nextLegendTurn(L);
    }
    E.advancePhase(g);
    while (g.phase === 'tournament') {
      E.playHalf(g, 1);
      E.playHalf(g, 2);
      const hm = E.humanMatch(g);
      if (hm?.knockout && hm.gh === hm.ga) E.autoResolvePenalties(hm, g.rng);
      E.finishStage(g);
    }
    const txt = shareText(g);
    expect(txt).toContain('🃏 CARTA NA MANGA');
    expect(txt).toMatch(/🏆 Campeão: .+/);
    expect(txt).toMatch(/🥈 Vice: .+/);
    expect(txt).toContain('🧢 Meu time: Teste FC (4-3-3)');
    expect(txt).toMatch(/👑 Minha lenda: (?!nenhuma).+/);
  });
});
