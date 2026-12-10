import { effectiveOvr } from './positions';
import type { Manager, Pos } from './types';

export const W_ATT: Record<Pos, number> = { ATA: 3, PE: 2.5, PD: 2.5, MEI: 2.2, MC: 1.4, VOL: 0.6, LD: 0.6, LE: 0.6, ZAG: 0.2, GOL: 0 };
export const W_DEF: Record<Pos, number> = { GOL: 3, ZAG: 2.5, LD: 1.5, LE: 1.5, VOL: 1.6, MC: 1, MEI: 0.5, PE: 0.3, PD: 0.3, ATA: 0.2 };

export interface ChemEntry { club: string; count: number; bonus: number }
export interface Chemistry { bonus: number; list: ChemEntry[] }

/** "Panela": 3+ do mesmo clube = +1, 5+ = +2, 7+ = +3 (total limitado a +4). Lendas não contam. */
export function chemistry(m: Manager): Chemistry {
  const count: Record<string, number> = {};
  for (const s of m.slots) {
    if (s.player && !s.player.legend && !s.player.filler) count[s.player.club] = (count[s.player.club] ?? 0) + 1;
  }
  const list: ChemEntry[] = [];
  let bonus = 0;
  for (const [club, n] of Object.entries(count)) {
    const b = n >= 7 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0;
    if (b) {
      bonus += b;
      list.push({ club, count: n, bonus: b });
    }
  }
  list.sort((a, b) => b.count - a.count);
  return { bonus: Math.min(bonus, 4), list };
}

export interface Ratings { att: number; def: number; ovr: number }

export function ratings(m: Manager): Ratings {
  let a = 0, wa = 0, d = 0, wd = 0, all = 0, n = 0;
  for (const s of m.slots) {
    if (!s.player) continue;
    const o = effectiveOvr(s.player, s.pos); // fora de posição o overall cai
    a += o * W_ATT[s.pos]; wa += W_ATT[s.pos];
    d += o * W_DEF[s.pos]; wd += W_DEF[s.pos];
    all += o; n++;
  }
  const bonus = chemistry(m).bonus;
  return { att: (wa ? a / wa : 60) + bonus, def: (wd ? d / wd : 60) + bonus, ovr: (n ? all / n : 0) + bonus };
}

export type Tier = 'bronze' | 'prata' | 'ouro';
export type LegendTier = 'lenda' | 'idolo' | 'folclorico';
export const tier = (ovr: number): Tier => (ovr >= 80 ? 'ouro' : ovr >= 73 ? 'prata' : 'bronze');
export const legendTier = (ovr: number): LegendTier => (ovr >= 88 ? 'lenda' : ovr >= 82 ? 'idolo' : 'folclorico');
export const LEGEND_LABEL: Record<LegendTier, string> = { lenda: 'LENDA', idolo: 'ÍDOLO', folclorico: 'FOLCLÓRICO' };
