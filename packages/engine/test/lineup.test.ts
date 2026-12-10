import { describe, expect, it } from 'vitest';
import {
  canSwap, createManager, effectiveOvr, penaltyBetween, positionPenalty, PENALTY, ratings, swapPreview, swapSlots,
  type Player, type Pos,
} from '../src';

const P = (id: number, name: string, poss: Pos[], ovr = 80): Player => ({ id, name, pos: poss[0]!, poss, ovr, club: 'FLA' });

describe('posição e overall', () => {
  it('na posição dele não perde nada; em qualquer das posições listadas também não', () => {
    const plata = P(1, 'Plata', ['PD', 'PE', 'ATA'], 79);
    for (const pos of ['PD', 'PE', 'ATA'] as Pos[]) expect(effectiveOvr(plata, pos)).toBe(79);
  });

  it('posição parecida −4, diferente −10, goleiro −25', () => {
    expect(penaltyBetween('LD', 'LE')).toBe(PENALTY.near);
    expect(penaltyBetween('VOL', 'ZAG')).toBe(PENALTY.near);
    expect(penaltyBetween('ZAG', 'ATA')).toBe(PENALTY.far);
    expect(penaltyBetween('GOL', 'ZAG')).toBe(PENALTY.keeper);
    expect(penaltyBetween('ATA', 'GOL')).toBe(PENALTY.keeper);
    expect(effectiveOvr(P(1, 'Zagueiro', ['ZAG'], 80), 'ATA')).toBe(70);
  });

  it('usa a melhor posição do jogador para calcular a perda', () => {
    const p = P(1, 'Meia-ponta', ['MC', 'PE']);
    expect(positionPenalty(p, 'ATA')).toBe(PENALTY.near); // PE → ATA é vizinha
  });

  it('o overall nunca cai abaixo de 40', () => {
    expect(effectiveOvr(P(1, 'Fraco', ['ATA'], 50), 'GOL')).toBe(40);
  });

  it('as posições vizinhas são simétricas', () => {
    const all: Pos[] = ['GOL', 'LD', 'LE', 'ZAG', 'VOL', 'MC', 'MEI', 'PE', 'PD', 'ATA'];
    for (const a of all) for (const b of all) expect(penaltyBetween(a, b), `${a}->${b}`).toBe(penaltyBetween(b, a));
  });
});

describe('ajustar escalação (livre)', () => {
  const build = () => {
    const m = createManager(0, 'T', true, '4-3-3');
    const ids = new Map<Pos, number>();
    m.slots.forEach((s, i) => { s.player = P(i + 1, `J${i}`, [s.pos]); ids.set(s.pos, i); });
    const idx = (pos: Pos) => m.slots.findIndex((s) => s.pos === pos);
    return { m, idx };
  };

  it('qualquer jogador troca com qualquer outro', () => {
    const { m, idx } = build();
    expect(canSwap(m, idx('GOL'), idx('ATA'))).toBe(true);
    const gk = m.slots[idx('GOL')]!.player;
    swapSlots(m, idx('GOL'), idx('ATA'));
    expect(m.slots[idx('ATA')]!.player).toBe(gk);
  });

  it('move um jogador para uma vaga vazia (e não move uma vaga vazia)', () => {
    const { m, idx } = build();
    const pe = m.slots[idx('PE')]!.player!;
    m.slots[idx('ATA')]!.player = null; // vaga em branco
    expect(canSwap(m, idx('PE'), idx('ATA'))).toBe(true);
    const pv = swapPreview(m, idx('PE'), idx('ATA'))!;
    expect(pv.moves).toHaveLength(1); // só ele se mexe
    expect(pv.moves[0]!.penalty).toBe(4); // PE → ATA é vizinha
    swapSlots(m, idx('PE'), idx('ATA'));
    expect(m.slots[idx('ATA')]!.player).toBe(pe);
    expect(m.slots[idx('PE')]!.player).toBeNull();
    expect(canSwap(m, idx('PE'), idx('MC'))).toBe(false); // origem vazia não move
  });

  it('não troca consigo mesmo', () => {
    const { m, idx } = build();
    expect(canSwap(m, idx('PE'), idx('PE'))).toBe(false);
    expect(() => swapSlots(m, idx('PE'), idx('PE'))).toThrow();
  });

  it('a prévia mostra quanto cada um perde', () => {
    const { m, idx } = build();
    const pv = swapPreview(m, idx('ZAG'), idx('ATA'))!;
    expect(pv.moves[0]).toMatchObject({ from: 'ZAG', to: 'ATA', before: 80, after: 70, penalty: 10 });
    expect(pv.moves[1]).toMatchObject({ from: 'ATA', to: 'ZAG', before: 80, after: 70 });
    expect(pv.loss).toBe(20);
    expect(swapPreview(m, idx('PE'), idx('PD'))!.loss).toBe(8); // vizinhas: −4 cada
  });

  it('jogador fora de posição deixa o time mais fraco', () => {
    const { m, idx } = build();
    const before = ratings(m).ovr;
    swapSlots(m, idx('GOL'), idx('ATA'));
    expect(ratings(m).ovr).toBeLessThan(before);
    swapSlots(m, idx('GOL'), idx('ATA')); // desfaz
    expect(ratings(m).ovr).toBe(before);
  });
});
