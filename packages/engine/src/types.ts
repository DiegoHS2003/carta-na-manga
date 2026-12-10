export const POSITIONS = ['GOL', 'LD', 'LE', 'ZAG', 'VOL', 'MC', 'MEI', 'PE', 'PD', 'ATA'] as const;
export type Pos = (typeof POSITIONS)[number];

export const POS_NAME: Record<Pos, string> = {
  GOL: 'Goleiro',
  LD: 'Lateral-direito',
  LE: 'Lateral-esquerdo',
  ZAG: 'Zagueiro',
  VOL: 'Volante',
  MC: 'Meia central',
  MEI: 'Meia',
  PE: 'Ponta-esquerda',
  PD: 'Ponta-direita',
  ATA: 'Atacante',
};

export const KITS = ['liso', 'aros', 'listras', 'listras-finas', 'tricolor', 'faixa', 'faixa-h'] as const;
export type Kit = (typeof KITS)[number];

export interface Club {
  id: string;
  name: string;
  c1: string;
  c2: string;
  /** terceira cor (tricolores e faixas); se faltar, usa c2 */
  c3: string;
  kit: Kit;
  /** cor do texto sobre a cor principal (escuro em camisas claras) */
  ink: string;
}

export interface Player {
  id: number;
  name: string;
  /** posição principal (a primeira da lista) */
  pos: Pos;
  /** todas as posições em que joga */
  poss: Pos[];
  ovr: number;
  club: string;
  legend?: boolean;
  filler?: boolean;
}

export type FormationId = '4-3-3' | '4-2-3-1' | '4-4-2' | '3-5-2';

export interface Slot {
  pos: Pos;
  /** linha no campinho (0 = ataque) */
  row: number;
  col: number;
  player: Player | null;
}

export interface Manager {
  id: number;
  name: string;
  human: boolean;
  formation: FormationId;
  slots: Slot[];
}

export const isPos = (s: string): s is Pos => (POSITIONS as readonly string[]).includes(s);
export const plays = (p: Player, pos: Pos): boolean => p.poss.includes(pos);
