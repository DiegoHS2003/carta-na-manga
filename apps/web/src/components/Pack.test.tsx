import { buildCatalog } from '@cnm/engine';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pack } from './Pack';

const c = buildCatalog();
const byOvr = (min: number, max: number, n: number) => c.current.filter((p) => p.ovr >= min && p.ovr <= max).slice(0, n);

describe('<Pack />', () => {
  it('todos os pacotes são iguais: nenhuma pista do que tem dentro', () => {
    const fraco = render(<Pack offer={byOvr(60, 72, 5)} mine onOpen={() => {}} />);
    const norm = (h: string) => h.replace(/_r_\w+_/g, '_id_'); // ids internos do React variam
    const fracoHtml = norm(fraco.container.innerHTML);
    fraco.unmount();
    const forte = render(<Pack offer={byOvr(84, 99, 5)} mine onOpen={() => {}} />);
    expect(norm(forte.container.innerHTML)).toBe(fracoHtml);
    expect(screen.queryByText(/OURO|PRATA|BRONZE|Brilho/)).toBeNull();
  });

  it('na sua vez é um botão que abre; na vez do bot não é clicável', async () => {
    const onOpen = vi.fn();
    const { unmount } = render(<Pack offer={byOvr(60, 99, 5)} mine onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir pacote' }));
    expect(onOpen).toHaveBeenCalledOnce();
    unmount();
    render(<Pack offer={byOvr(60, 99, 5)} mine={false} />);
    expect(screen.queryByRole('button', { name: 'Abrir pacote' })).toBeNull();
    expect(screen.getByText(/Abrindo o pacote/)).toBeInTheDocument();
  });
});
