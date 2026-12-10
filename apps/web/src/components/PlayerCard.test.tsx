import { buildCatalog } from '@cnm/engine';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PlayerCard } from './PlayerCard';

const catalog = buildCatalog();
const find = (name: string) => catalog.players.find((p) => p.name === name)!;

describe('<PlayerCard />', () => {
  it('mostra overall, posição, nome e clube', () => {
    const p = find('Arrascaeta');
    render(<PlayerCard player={p} club={catalog.clubs[p.club]!} />);
    const card = screen.getByRole('img', { name: /Arrascaeta, MEI/ });
    expect(card).toHaveTextContent(String(p.ovr)); // overall vem dos dados (você ajusta à vontade)
    expect(card).toHaveTextContent('Flamengo');
    for (const c of ['ouro', 'prata', 'bronze']) expect(card).not.toHaveClass(c); // sem raridade
  });

  it('carta: overall, posição principal em destaque, outras posições menores, nome e time (sem selo)', () => {
    const p = find('Plata'); // PD/PE/ATA
    render(<PlayerCard player={p} club={catalog.clubs[p.club]!} pos="ATA" />);
    const card = screen.getByRole('img', { name: /Plata, ATA \(também PD, PE\)/ }); // leitor de tela ainda sabe tudo
    expect(card.querySelector('.pc-pos')).toHaveTextContent('ATA');
    expect(card.querySelector('.pc-alt-pos')).toHaveTextContent('PDPE'); // as outras posições que ele faz
    expect(card.querySelector('.pc-ovr')).toHaveTextContent(String(p.ovr));
    expect(card.querySelector('.pc-name')).toHaveTextContent('Plata');
    expect(card.querySelector('.pc-sub')).toHaveTextContent('Flamengo');
    for (const sel of ['.pc-tier', '.pc-badge', '.pc-year']) expect(card.querySelector(sel), sel).toBeNull();
    expect(card).not.toHaveTextContent(/OURO|PRATA|BRONZE/);
  });

  it('jogador de uma posição só não mostra posições extras', () => {
    const p = catalog.current.find((x) => x.poss.length === 1)!;
    const { container } = render(<PlayerCard player={p} club={catalog.clubs[p.club]!} />);
    expect(container.querySelector('.pc-alt-pos')).toBeNull();
  });

  it('é um botão acessível quando clicável', async () => {
    const p = find('Hulk');
    const onClick = vi.fn();
    render(<PlayerCard player={p} club={catalog.clubs[p.club]!} onClick={onClick} />);
    await userEvent.click(screen.getByRole('button', { name: /Escolher Hulk/ }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('lenda: só nome e clube (sem ano, sem palavra "LENDA") e sem foto', () => {
    const p = find('Zico');
    const { container } = render(<PlayerCard player={p} club={catalog.clubs[p.club]!} />);
    expect(container.querySelector('.pc-name')).toHaveTextContent(/^Zico$/);
    expect(container.querySelector('.pc-sub')).toHaveTextContent(/^Flamengo$/);
    expect(container.querySelector('.pc')).not.toHaveTextContent(/LENDA|'\d\d/);
    expect(container.querySelector('img')).toBeNull();
  });

  it('overall 85 ou mais ganha borda especial; 84 ou menos não', () => {
    const elite = { ...catalog.current[0]!, ovr: 85 }; // exatamente no limite
    const limite = { ...catalog.current[0]!, id: 9999, ovr: 84 };
    const a = render(<PlayerCard player={elite} club={catalog.clubs[elite.club]!} />);
    expect(a.container.querySelector('.pc')).toHaveClass('elite');
    a.unmount();
    const b = render(<PlayerCard player={limite} club={catalog.clubs[limite.club]!} />);
    expect(b.container.querySelector('.pc')).not.toHaveClass('elite');
  });

  it('lenda 90+ ganha carta branca e dourada; até 89, roxa e branca', () => {
    const base = catalog.legends[0]!;
    const ouro = render(<PlayerCard player={{ ...base, ovr: 90 }} club={catalog.clubs[base.club]!} />);
    expect(ouro.container.querySelector('.pc')).toHaveClass('lenda-ouro');
    expect(ouro.container.querySelector('.pc')).not.toHaveClass('elite');
    ouro.unmount();
    const roxa = render(<PlayerCard player={{ ...base, ovr: 89 }} club={catalog.clubs[base.club]!} />);
    expect(roxa.container.querySelector('.pc')).toHaveClass('lenda-roxa');
    expect(roxa.container.querySelector('.kit')).toBeNull(); // sem camisa do clube no fundo
  });
});
