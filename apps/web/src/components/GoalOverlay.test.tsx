import * as E from '@cnm/engine';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GoalOverlay } from './GoalOverlay';

function setup() {
  const g = E.createGame({ humanName: 'Teste FC', formation: '4-3-3', seed: 9 });
  while (!g.draft.done) E.pickCard(g.draft, g.managers, g.catalog, g.rng, 0);
  const match = E.createMatch('t', E.HUMAN_ID, 3, false);
  const goalBy = (managerId: number): E.MatchEvent => {
    const p = g.managers[managerId]!.slots.find((s) => s.pos === 'ATA')!.player!;
    return { min: 23, side: managerId === E.HUMAN_ID ? 'h' : 'a', kind: 'goal', text: '', player: p.name, playerId: p.id, managerId };
  };
  return { g, match, goalBy };
}

describe('<GoalOverlay />', () => {
  it('mostra GOOOOL, a carta de quem marcou, minuto e placar', () => {
    const { g, match, goalBy } = setup();
    const goal = goalBy(E.HUMAN_ID);
    render(<GoalOverlay game={g} match={match} goal={goal} score={{ h: 1, a: 0 }} onSkip={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('GOOOOL!');
    expect(screen.getByRole('img', { name: new RegExp(goal.player!.replace(/\s*\(.*?\)/, '')) })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent("23'");
    expect(screen.getByRole('alert')).toHaveTextContent('1 × 0');
  });

  it('gol do rival contra você tem outro tom', () => {
    const { g, match, goalBy } = setup();
    render(<GoalOverlay game={g} match={match} goal={goalBy(3)} score={{ h: 0, a: 1 }} onSkip={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('GOL DELES');
    expect(screen.getByRole('alert')).toHaveClass('against');
  });

  it('toque pula a comemoração', async () => {
    const { g, match, goalBy } = setup();
    const onSkip = vi.fn();
    render(<GoalOverlay game={g} match={match} goal={goalBy(E.HUMAN_ID)} score={{ h: 1, a: 0 }} onSkip={onSkip} />);
    await userEvent.click(screen.getByRole('alert'));
    expect(onSkip).toHaveBeenCalledOnce();
  });

  it('sem gol, não mostra nada', () => {
    const { g, match } = setup();
    render(<GoalOverlay game={g} match={match} goal={null} score={{ h: 0, a: 0 }} onSkip={() => {}} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
