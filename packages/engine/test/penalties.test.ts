import { describe, expect, it } from 'vitest';
import { autoShootout, createRng, createShootout, goals, shootoutTurn, shootoutWinner, takeKick, type Shootout } from '../src';

const S = (h: boolean[], a: boolean[]): Shootout => ({ h, a });
const T = true, F = false;

describe('pênaltis', () => {
  it('alterna as cobranças, mandante primeiro', () => {
    const s = createShootout();
    expect(shootoutTurn(s)).toBe('h');
    s.h.push(true);
    expect(shootoutTurn(s)).toBe('a');
  });

  it.each([
    [S([T, T, T], [F, F, F]), 'h', 'impossível alcançar: 3x0 com 2 cobranças restantes'],
    [S([F, F, F], [T, T, T]), 'a', 'visitante vence antecipado'],
    [S([T, T, T, T, T], [T, T, T, T, F]), 'h', 'decide na 5ª'],
    [S([T, T, T, T, T], [T, T, T, T, T]), null, '5x5 vai para alternadas'],
    [S([T, T, T, T, T, T], [T, T, T, T, T, F]), 'h', 'alternadas'],
    [S([T, T, T, T, T, F], [T, T, T, T, T]), null, 'alternadas: visitante ainda cobra'],
    [S([T, T], [F]), null, 'cedo demais'],
  ] as Array<[Shootout, string | null, string]>)('%#: → %s (%s)', (s, expected) => {
    expect(shootoutWinner(s)).toBe(expected);
  });

  it('não deixa cobrar depois de decidido', () => {
    const s = S([T, T, T], [F, F, F]);
    expect(() => takeKick(s, 0, 1, createRng(1))).toThrow();
  });

  it('disputa automática sempre termina com vencedor coerente', () => {
    const rng = createRng(8);
    for (let i = 0; i < 2000; i++) {
      const { shootout, winner } = autoShootout(rng);
      expect(shootoutWinner(shootout)).toBe(winner);
      expect(goals(shootout[winner])).toBeGreaterThan(goals(shootout[winner === 'h' ? 'a' : 'h']));
    }
  });

  it('acertar o canto do goleiro reduz muito a chance de gol', () => {
    const rng = createRng(4);
    let same = 0, diff = 0;
    for (let i = 0; i < 5000; i++) {
      const a = createShootout(); takeKick(a, 0, 0, rng); same += Number(a.h[0]);
      const b = createShootout(); takeKick(b, 0, 2, rng); diff += Number(b.h[0]);
    }
    expect(same / 5000).toBeLessThan(0.2);
    expect(diff / 5000).toBeGreaterThan(0.85);
  });
});
