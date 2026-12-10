import { botDraftChoice, createGame, pickCard } from '@cnm/engine';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pitch } from './Pitch';

function fullTeam() {
  const g = createGame({ humanName: 'T', formation: '4-2-3-1', seed: 3 });
  while (!g.draft.done) pickCard(g.draft, g.managers, g.catalog, g.rng, botDraftChoice(g.draft.offer, g.rng));
  return g;
}

describe('<Pitch />', () => {
  it('desenha as 11 vagas nas linhas da formação', () => {
    const g = fullTeam();
    const { container } = render(<Pitch manager={g.managers[0]!} catalog={g.catalog} />);
    expect(container.querySelectorAll('.mini')).toHaveLength(11);
    // 4-2-3-1: ATA | PE MEI PD | VOL VOL | LE ZAG ZAG LD | GOL
    expect([...container.querySelectorAll('.prow')].map((r) => r.children.length)).toEqual([1, 3, 2, 4, 1]);
  });

  it('vagas vazias aparecem com a posição', () => {
    const g = createGame({ humanName: 'T', formation: '4-4-2', seed: 1 });
    render(<Pitch manager={g.managers[0]!} catalog={g.catalog} />);
    expect(screen.getAllByLabelText(/Vaga de ZAG vazia/)).toHaveLength(2);
  });

  it('modo clicável respeita o filtro', async () => {
    const g = fullTeam();
    const onSlot = vi.fn();
    render(<Pitch manager={g.managers[0]!} catalog={g.catalog} onSlot={onSlot} enabled={(s) => s.pos === 'VOL'} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    await userEvent.click(buttons[0]!);
    expect(onSlot).toHaveBeenCalledOnce();
  });
});
