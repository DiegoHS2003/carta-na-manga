import type { Player, Pos } from './types';

/**
 * Jogar fora da posição derruba o overall.
 *   - posição dele (qualquer uma da lista): 0
 *   - posição parecida (vizinha no campo): −4
 *   - outra posição de linha: −10
 *   - goleiro na linha ou jogador de linha no gol: −25
 */
export const PENALTY = { near: 4, far: 10, keeper: 25 } as const;
export const MIN_OVR = 40;

/** Posições "vizinhas" (parecidas) de cada posição. */
export const NEAR: Record<Pos, Pos[]> = {
  GOL: [],
  LD: ['LE', 'ZAG', 'PD'],
  LE: ['LD', 'ZAG', 'PE'],
  ZAG: ['LD', 'LE', 'VOL'],
  VOL: ['ZAG', 'MC'],
  MC: ['VOL', 'MEI'],
  MEI: ['MC', 'PE', 'PD', 'ATA'],
  PE: ['PD', 'MEI', 'ATA', 'LE'],
  PD: ['PE', 'MEI', 'ATA', 'LD'],
  ATA: ['PE', 'PD', 'MEI'],
};

/** Penalidade de quem joga naturalmente em `from` atuando em `to`. */
export function penaltyBetween(from: Pos, to: Pos): number {
  if (from === to) return 0;
  if (from === 'GOL' || to === 'GOL') return PENALTY.keeper;
  return NEAR[from].includes(to) ? PENALTY.near : PENALTY.far;
}

/** Usa a melhor das posições do jogador (ex.: PD/PE/ATA jogando de MEI → vizinha → −4). */
export function positionPenalty(p: Player, pos: Pos): number {
  return Math.min(...p.poss.map((from) => penaltyBetween(from, pos)));
}

export const effectiveOvr = (p: Player, pos: Pos): number => Math.max(MIN_OVR, p.ovr - positionPenalty(p, pos));
