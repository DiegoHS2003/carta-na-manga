import { randInt, type Rng } from './rng';
import type { Side } from './match';

export type Dir = 0 | 1 | 2; // esquerda, meio, direita
export const DIR_NAME = ['esquerda', 'meio', 'direita'] as const;

export interface Shootout { h: boolean[]; a: boolean[] }
export interface Kick { side: Side; kick: Dir; dive: Dir; goal: boolean }

export const createShootout = (): Shootout => ({ h: [], a: [] });
export const shootoutTurn = (s: Shootout): Side => (s.h.length === s.a.length ? 'h' : 'a');
export const goals = (arr: boolean[]): number => arr.filter(Boolean).length;

/** Regra oficial: 5 cobranças cada, encerra antes se não der mais pra alcançar; depois, alternadas. */
export function shootoutWinner(s: Shootout): Side | null {
  const h = goals(s.h), a = goals(s.a), nh = s.h.length, na = s.a.length;
  if (nh <= 5 && na <= 5) {
    if (h + (5 - nh) < a) return 'a';
    if (a + (5 - na) < h) return 'h';
    if (nh === 5 && na === 5 && h !== a) return h > a ? 'h' : 'a';
    return null;
  }
  if (nh === na && h !== a) return h > a ? 'h' : 'a';
  return null;
}

/** Canto diferente do pulo: 93% de gol. Mesmo canto: 12% (o goleiro defende o resto). */
export const kickIsGoal = (kick: Dir, dive: Dir, rng: Rng): boolean => (kick !== dive ? rng() > 0.07 : rng() < 0.12);

export function takeKick(s: Shootout, kick: Dir, dive: Dir, rng: Rng): Kick {
  if (shootoutWinner(s)) throw new Error('Disputa já decidida');
  const side = shootoutTurn(s);
  const goal = kickIsGoal(kick, dive, rng);
  s[side].push(goal);
  return { side, kick, dive, goal };
}

export const randomDir = (rng: Rng): Dir => randInt(rng, 3) as Dir;

export function autoShootout(rng: Rng): { shootout: Shootout; winner: Side } {
  const s = createShootout();
  let w: Side | null = null;
  while (!(w = shootoutWinner(s))) takeKick(s, randomDir(rng), randomDir(rng), rng);
  return { shootout: s, winner: w };
}
