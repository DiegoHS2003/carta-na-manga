import type { FormationId, Pos, Slot } from './types';

/**
 * Cada formação = linhas do campinho, de cima (ataque) para baixo (goleiro),
 * da esquerda para a direita. Precisa somar 11 (os testes garantem).
 */
export const FORMATIONS: Record<FormationId, Pos[][]> = {
  '4-3-3': [['PE', 'ATA', 'PD'], ['MC', 'MEI'], ['VOL'], ['LE', 'ZAG', 'ZAG', 'LD'], ['GOL']],
  '4-2-3-1': [['ATA'], ['PE', 'MEI', 'PD'], ['VOL', 'VOL'], ['LE', 'ZAG', 'ZAG', 'LD'], ['GOL']],
  '4-4-2': [['ATA', 'ATA'], ['PE', 'MC', 'MC', 'PD'], ['LE', 'ZAG', 'ZAG', 'LD'], ['GOL']],
  '3-5-2': [['ATA', 'ATA'], ['MEI'], ['LE', 'MC', 'VOL', 'LD'], ['ZAG', 'ZAG', 'ZAG'], ['GOL']],
};
export const FORMATION_IDS = Object.keys(FORMATIONS) as FormationId[];

/** Vagas na ordem da montagem: de baixo pra cima (goleiro → defesa → meio → ataque). */
export function formationSlots(f: FormationId): Slot[] {
  return FORMATIONS[f]
    .flatMap((row, r) => row.map((pos, c) => ({ pos, row: r, col: c, player: null })))
    .reverse();
}
