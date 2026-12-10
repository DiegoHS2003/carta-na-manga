import { describe, expect, it } from 'vitest';
import { createRng, poisson, shuffle, weightedIndex } from '../src';

describe('rng', () => {
  it('é determinístico pela semente', () => {
    const a = createRng(42), b = createRng(42);
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b));
    expect(createRng(1)()).not.toEqual(createRng(2)());
  });

  it('gera valores em [0, 1)', () => {
    const r = createRng(7);
    for (let i = 0; i < 10_000; i++) {
      const x = r();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('shuffle mantém os mesmos elementos', () => {
    const arr = [1, 2, 3, 4, 5, 6];
    expect(shuffle(createRng(3), arr).sort()).toEqual(arr);
  });

  it('poisson tem média próxima de lambda', () => {
    const r = createRng(9);
    const n = 20_000;
    let s = 0;
    for (let i = 0; i < n; i++) s += poisson(r, 1.4);
    expect(s / n).toBeGreaterThan(1.3);
    expect(s / n).toBeLessThan(1.5);
  });

  it('weightedIndex nunca escolhe peso zero', () => {
    const r = createRng(5);
    for (let i = 0; i < 2000; i++) expect(weightedIndex(r, [0, 1, 0, 3])).not.toBe(0);
  });
});
