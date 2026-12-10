import { makeFiller, type Catalog } from './catalog';
import { effectiveOvr } from './positions';
import { between, shuffle, type Rng } from './rng';
import { plays, type Manager, type Player, type Pos } from './types';

export const ROUNDS = 11;
export const OFFER_SIZE = 5;

export interface DraftLogEntry { managerId: number; player: Player; left: Player[]; /** vaga onde a carta foi colocada */ slot: number; pos: Pos }

export interface DraftState {
  round: number;
  /** ordem sorteada da rodada 1; rodadas pares invertem (cobra) */
  baseOrder: number[];
  turn: number;
  /** ids dos jogadores ainda disponíveis */
  pool: Set<number>;
  /** as cartas da vez (já reservadas, fora do pool) */
  offer: Player[];
  log: DraftLogEntry[];
  done: boolean;
}

export const orderForRound = (d: Pick<DraftState, 'baseOrder'>, round: number): number[] =>
  round % 2 === 0 ? [...d.baseOrder] : [...d.baseOrder].reverse();

export const currentManagerId = (d: DraftState): number => orderForRound(d, d.round)[d.turn] as number;

export function createDraft(managers: Manager[], catalog: Catalog, rng: Rng): DraftState {
  const d: DraftState = {
    round: 0,
    baseOrder: shuffle(rng, managers.map((m) => m.id)),
    turn: 0,
    pool: new Set(catalog.current.map((p) => p.id)),
    offer: [],
    log: [],
    done: false,
  };
  dealOffer(d, managers, catalog, rng);
  return d;
}

/** Índices das vagas ainda vazias do técnico. */
export const emptySlots = (m: Manager): number[] => m.slots.flatMap((s, i) => (s.player ? [] : [i]));

/** Melhor vaga vazia para o jogador (maior overall efetivo; empate → a primeira). -1 se não houver vaga. */
export function bestSlotFor(m: Manager, p: Player): number {
  let best = -1, bestOvr = -Infinity;
  for (const i of emptySlots(m)) {
    const o = effectiveOvr(p, m.slots[i]!.pos);
    if (o > bestOvr) { bestOvr = o; best = i; }
  }
  return best;
}

/** Vagas vazias do técnico onde o jogador joga sem perder overall. */
export const slotsFor = (m: Manager, p: Player): number[] => emptySlots(m).filter((i) => plays(p, m.slots[i]!.pos));

/** Mínimo de cartas que encaixam (sem perda) numa vaga vazia do técnico da vez. */
export const MIN_FIT = 2;
const MAX_KEEPERS = 1;

/**
 * Pacote da vez: cartas de POSIÇÕES SORTEADAS. Pelo menos MIN_FIT delas têm como posição
 * PRINCIPAL a de uma vaga vazia do técnico; as outras podem ser de qualquer posição (fora da
 * posição perde overall). No máximo 1 goleiro, a não ser que ainda falte o goleiro.
 * O técnico escolhe a carta e depois a vaga onde ela vai jogar.
 */
function dealOffer(d: DraftState, managers: Manager[], catalog: Catalog, rng: Rng): void {
  const m = managers[currentManagerId(d)] as Manager;
  const open = emptySlots(m).map((i) => m.slots[i]!.pos);
  const needsKeeper = open.includes('GOL');
  // as garantidas são da posição PRINCIPAL de uma vaga vazia (faltando PD, vem PD — não um PE que faz PD)
  const fits = (p: Player) => open.includes(p.pos);
  const inPool = shuffle(rng, catalog.current.filter((p) => d.pool.has(p.id)));
  const offer: Player[] = [];
  const keepers = () => offer.filter((x) => x.pos === 'GOL').length;
  for (const p of inPool) {
    if (offer.length >= MIN_FIT) break;
    if (fits(p) && (p.pos !== 'GOL' || needsKeeper || keepers() < MAX_KEEPERS)) offer.push(p);
  }
  // salvaguarda: se faltar jogador com aquela posição principal no monte, completa com quem joga ali
  for (const p of inPool) {
    if (offer.length >= MIN_FIT) break;
    if (!offer.includes(p) && open.some((pos) => plays(p, pos))) offer.push(p);
  }
  for (const p of inPool) {
    if (offer.length >= OFFER_SIZE) break;
    if (offer.includes(p)) continue;
    if (p.pos === 'GOL' && !needsKeeper && keepers() >= MAX_KEEPERS) continue;
    offer.push(p);
  }
  for (const p of offer) d.pool.delete(p.id);
  d.offer = offer.length ? shuffle(rng, offer) : [makeFiller(open[0] ?? 'MC')];
}

/**
 * Coloca a carta `index` da oferta na vaga `slotIndex` (vazia) do técnico da vez e avança.
 * Sem `slotIndex`, vai para a melhor vaga vazia para aquele jogador.
 */
export function pickCard(d: DraftState, managers: Manager[], catalog: Catalog, rng: Rng, index: number, slotIndex?: number): DraftLogEntry {
  if (d.done) throw new Error('Montagem já terminou');
  const player = d.offer[index];
  if (!player) throw new Error(`Carta ${index} não existe`);
  const m = managers[currentManagerId(d)] as Manager;
  const si = slotIndex ?? bestSlotFor(m, player);
  const slot = m.slots[si];
  if (!slot) throw new Error('Vaga inválida');
  if (slot.player) throw new Error('Essa vaga já tem jogador');
  slot.player = player;
  const left = d.offer.filter((p) => p !== player);
  for (const p of left) if (!p.filler) d.pool.add(p.id); // as outras voltam pro monte
  const entry: DraftLogEntry = { managerId: m.id, player, left, slot: si, pos: slot.pos };
  d.log.unshift(entry);
  d.offer = [];
  d.turn++;
  if (d.turn >= managers.length) {
    d.turn = 0;
    d.round++;
  }
  if (d.round >= ROUNDS) d.done = true;
  else dealOffer(d, managers, catalog, rng);
  return entry;
}

/**
 * Bot: escolhe a carta que mais rende numa vaga vazia dele (overall efetivo),
 * com um pouco de "gosto pessoal". Sem técnico, olha só o overall.
 */
export function botDraftChoice(offer: Player[], rng: Rng, m?: Manager): number {
  let best = 0;
  let bestScore = -Infinity;
  offer.forEach((c, k) => {
    const slot = m ? bestSlotFor(m, c) : -1;
    const value = m && slot >= 0 ? effectiveOvr(c, m.slots[slot]!.pos) : c.ovr;
    const sc = value + between(rng, 0, 4);
    if (sc > bestScore) { bestScore = sc; best = k; }
  });
  return best;
}

/** Quantas escolhas faltam até a próxima vez do técnico `managerId` (null se não tem mais vez). */
export function picksUntil(d: DraftState, managerId: number): number | null {
  if (d.done) return null;
  let n = 0;
  let t = d.turn;
  for (let r = d.round; r < ROUNDS; r++, t = 0) {
    const ord = orderForRound(d, r);
    for (; t < ord.length; t++) {
      if (ord[t] === managerId) return n;
      n++;
    }
  }
  return null;
}
