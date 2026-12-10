import * as E from '@cnm/engine';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Scorers } from './Scorers';

function finishedGame(seed: number) {
  const g = E.createGame({ humanName: 'Teste FC', formation: '4-3-3', seed });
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
  return g;
}

describe('<Scorers />', () => {
  it('antes do primeiro gol mostra uma mensagem', () => {
    render(<Scorers game={finishedGame(3)} />);
    expect(screen.getByText(/Ninguém marcou ainda/)).toBeInTheDocument();
  });

  it('lista artilheiros em ordem, com time, gols e o líder destacado', () => {
    const g = finishedGame(4);
    while (g.phase === 'tournament') {
      E.playHalf(g, 1);
      E.playHalf(g, 2);
      const hm = E.humanMatch(g);
      if (hm?.knockout && hm.gh === hm.ga) E.autoResolvePenalties(hm, g.rng);
      E.finishStage(g);
    }
    render(<Scorers game={g} limit={10} final />);
    const rows = within(screen.getByRole('list', { name: 'Artilharia' })).getAllByRole('listitem');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(10);
    expect(rows[0]).toHaveClass('leader');
    expect(rows[0]).toHaveTextContent('👟');
    const goals = rows.map((r) => Number(r.querySelector('.sc-goals')!.firstChild!.textContent));
    expect(goals).toEqual([...goals].sort((a, b) => b - a));
    const top = E.topScorers(g.tournament!, 1)[0]!;
    expect(rows[0]).toHaveTextContent(top.name.replace(/\s*\(.*?\)/, ''));
  });
});
