import { buildCatalog } from '@cnm/engine';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import manifest from '../data/fotos.json';
import { photoKey } from '../lib/photos';
import { MiniCard } from './MiniCard';

const catalog = buildCatalog();
const M = manifest as Record<string, { manual?: boolean; recorte?: string; duvidosa?: boolean }>;

describe('<MiniCard /> no campinho', () => {
  // todas as fotos que vieram da pasta fotos-jogadores (as de hoje e as que você ainda vai colocar)
  const proprias = catalog.current.filter((p) => M[photoKey(p)]?.manual && !M[photoKey(p)]?.duvidosa);

  it('existem fotos colocadas por você (Athletico-PR e Atlético-MG no mínimo)', () => {
    expect(proprias.length).toBeGreaterThanOrEqual(41);
    for (const c of ['CAP', 'CAM']) expect(proprias.some((p) => p.club === c), c).toBe(true);
  });

  it('TODA foto sua aparece com o rosto centralizado no campinho', () => {
    for (const p of proprias) {
      const { container, unmount } = render(<MiniCard slot={{ pos: p.pos, row: 0, col: 0, player: p }} club={catalog.clubs[p.club]!} />);
      const ph = container.querySelector('.mini-ph');
      expect(ph, p.name).toHaveClass('cutout');
      expect(ph, `${p.name} (${p.club}) deveria estar centralizado`).toHaveClass('own');
      unmount();
    }
  });

  it('fotos que não são suas mantêm o enquadramento antigo', () => {
    const outra = catalog.current.find((p) => M[photoKey(p)]?.recorte && !M[photoKey(p)]?.manual && !M[photoKey(p)]?.duvidosa)!;
    const { container } = render(<MiniCard slot={{ pos: outra.pos, row: 0, col: 0, player: outra }} club={catalog.clubs[outra.club]!} />);
    expect(container.querySelector('.mini-ph')).not.toHaveClass('own');
  });
});
