import { effectiveOvr, positionPenalty } from './positions';
import type { Manager } from './types';

/**
 * Escalação livre: qualquer jogador pode trocar de lugar com qualquer outro, ou ir para
 * uma vaga VAZIA (aí ele só muda de lugar). Quem cair fora da posição perde overall.
 */
export function canSwap(m: Manager, i: number, j: number): boolean {
  return i !== j && !!m.slots[i]?.player && !!m.slots[j];
}

export function swapSlots(m: Manager, i: number, j: number): void {
  if (!canSwap(m, i, j)) throw new Error('Troca inválida');
  const a = m.slots[i]!;
  const b = m.slots[j]!;
  [a.player, b.player] = [b.player, a.player];
}

export interface SwapMove { name: string; from: string; to: string; before: number; after: number; penalty: number }

/** Como ficariam os jogadores depois da troca (1 se o destino estiver vazio, 2 se for troca). */
export function swapPreview(m: Manager, i: number, j: number): { moves: SwapMove[]; loss: number } | null {
  if (!canSwap(m, i, j)) return null;
  const a = m.slots[i]!, b = m.slots[j]!;
  const pa = a.player!, pb = b.player;
  const mv = (p: typeof pa, from: typeof a, to: typeof b): SwapMove => ({
    name: p.name, from: from.pos, to: to.pos,
    before: effectiveOvr(p, from.pos), after: effectiveOvr(p, to.pos), penalty: positionPenalty(p, to.pos),
  });
  const moves: SwapMove[] = pb ? [mv(pa, a, b), mv(pb, b, a)] : [mv(pa, a, b)];
  const loss = moves.reduce((s, x) => s + (x.before - x.after), 0);
  return { moves, loss };
}
