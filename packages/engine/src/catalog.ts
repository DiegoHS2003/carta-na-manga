import { CLUBS, ELENCOS, LENDAS } from './data/dados';
import { type Club, isPos, type Kit, KITS, type Player, type Pos } from './types';

export class DataError extends Error {}

/** Luminância relativa (0 = preto, 1 = branco) de uma cor #rrggbb. */
export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function parsePositions(raw: string, where: string): Pos[] {
  const poss = raw.split('/').map((s) => s.trim());
  for (const p of poss) if (!isPos(p)) throw new DataError(`Posição inválida "${p}" em ${where}`);
  if (new Set(poss).size !== poss.length) throw new DataError(`Posição repetida em ${where}`);
  return poss as Pos[];
}

function parseOvr(raw: string | number, where: string): number {
  const ovr = Number(raw);
  if (!Number.isInteger(ovr) || ovr < 40 || ovr > 99) throw new DataError(`Overall inválido "${raw}" em ${where}`);
  return ovr;
}

export interface Catalog {
  clubs: Record<string, Club>;
  players: Player[];
  /** jogadores atuais (montagem) */
  current: Player[];
  /** lendas (Fase das Lendas) */
  legends: Player[];
  byId: Map<number, Player>;
}

/** Lê e valida os dados de dados.ts. Lança DataError com mensagem clara se algo estiver errado. */
export function buildCatalog(): Catalog {
  const clubs: Record<string, Club> = {};
  for (const [id, c] of Object.entries(CLUBS)) {
    for (const col of [c.c1, c.c2, c.c3 ?? c.c2]) if (!/^#[0-9a-f]{6}$/i.test(col)) throw new DataError(`Cor inválida "${col}" no clube ${id}`);
    if (!(KITS as readonly string[]).includes(c.kit)) throw new DataError(`Kit "${c.kit}" inválido no clube ${id} (use: ${KITS.join(', ')})`);
    clubs[id] = { id, name: c.n, c1: c.c1, c2: c.c2, c3: c.c3 ?? c.c2, kit: c.kit as Kit, ink: luminance(c.c1) > 0.6 ? '#15120c' : '#ffffff' };
  }

  const players: Player[] = [];
  for (const [club, str] of Object.entries(ELENCOS)) {
    if (!clubs[club]) throw new DataError(`Clube "${club}" não existe em CLUBS`);
    for (const item of str.split(',')) {
      const parts = item.split(':');
      if (parts.length !== 3) throw new DataError(`Formato inválido "${item}" (${club}) — use POS:Nome:Overall`);
      const [ps, name, ovr] = parts as [string, string, string];
      const where = `${name.trim()} (${club})`;
      const poss = parsePositions(ps, where);
      players.push({ id: players.length, name: name.trim(), pos: poss[0] as Pos, poss, ovr: parseOvr(ovr, where), club });
    }
  }
  for (const [name, ps, ovr, club] of LENDAS) {
    if (!clubs[club]) throw new DataError(`Clube "${club}" da lenda ${name} não existe em CLUBS`);
    const poss = parsePositions(ps, name);
    players.push({ id: players.length, name, pos: poss[0] as Pos, poss, ovr: parseOvr(ovr, name), club, legend: true });
  }
  return {
    clubs,
    players,
    current: players.filter((p) => !p.legend),
    legends: players.filter((p) => p.legend),
    byId: new Map(players.map((p) => [p.id, p])),
  };
}

let fillerSeq = 100_000;
/** Reserva de emergência caso falte jogador numa posição (não deve acontecer com os dados atuais). */
export const makeFiller = (pos: Pos): Player => ({
  id: fillerSeq++,
  name: 'Garoto da Base',
  pos,
  poss: [pos],
  ovr: 64,
  club: 'BASE',
  filler: true,
});
