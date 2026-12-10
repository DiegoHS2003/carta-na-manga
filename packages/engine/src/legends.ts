import type { Catalog } from './catalog';
import { effectiveOvr } from './positions';
import { ratings } from './ratings';
import { between, shuffle, type Rng } from './rng';
import { plays, type Manager, type Player, type Pos } from './types';

export type LegendStage = 'pos' | 'cards' | 'out' | 'done';

export interface LegendTurn {
  managerId: number;
  stage: LegendStage;
  pos: Pos | null;
  options: Player[];
  chosen: number | null;
  result: LegendResult | null;
}
export interface LegendResult { managerId: number; legend: Player | null; replaced: Player | null; delta: number; pos: Pos }

export interface LegendsState {
  order: number[];
  index: number;
  turn: LegendTurn | null;
  used: Set<number>;
  log: LegendResult[];
  done: boolean;
}

/** Ordem: do time mais fraco para o mais forte. */
export function createLegends(managers: Manager[]): LegendsState {
  const order = [...managers].sort((a, b) => ratings(a).ovr - ratings(b).ovr || a.id - b.id).map((m) => m.id);
  const s: LegendsState = { order, index: 0, turn: null, used: new Set(), log: [], done: false };
  startTurn(s);
  return s;
}

function startTurn(s: LegendsState): void {
  const managerId = s.order[s.index];
  if (managerId === undefined) {
    s.turn = null;
    s.done = true;
    return;
  }
  s.turn = { managerId, stage: 'pos', pos: null, options: [], chosen: null, result: null };
}

export const positionsOf = (m: Manager): Pos[] => [...new Set(m.slots.map((s) => s.pos))];

function turnOf(s: LegendsState): LegendTurn {
  if (!s.turn) throw new Error('Fase das Lendas já terminou');
  return s.turn;
}

/** Passo 1: o técnico escolhe a posição → aparecem até 3 lendas que jogam nela. */
export function choosePosition(s: LegendsState, managers: Manager[], catalog: Catalog, rng: Rng, pos: Pos): void {
  const t = turnOf(s);
  if (t.stage !== 'pos') throw new Error('Posição já escolhida');
  const m = managers[t.managerId] as Manager;
  if (!positionsOf(m).includes(pos)) throw new Error(`O time não tem a posição ${pos}`);
  t.pos = pos;
  // Prioriza lendas da posição principal; completa com quem também jogava ali.
  const free = catalog.legends.filter((p) => !s.used.has(p.id));
  t.options = [
    ...shuffle(rng, free.filter((p) => p.pos === pos)),
    ...shuffle(rng, free.filter((p) => p.pos !== pos && plays(p, pos))),
  ].slice(0, 3);
  for (const p of t.options) s.used.add(p.id);
  if (!t.options.length) finish(s, { managerId: m.id, legend: null, replaced: null, delta: 0, pos });
  else t.stage = 'cards';
}

/** Passo 2: escolhe a lenda. Se há mais de um jogador naquela posição, vai para o passo 'out'. */
export function chooseLegend(s: LegendsState, managers: Manager[], index: number): void {
  const t = turnOf(s);
  if (t.stage !== 'cards') throw new Error('Não é hora de escolher a lenda');
  if (!t.options[index]) throw new Error(`Opção ${index} não existe`);
  t.chosen = index;
  const m = managers[t.managerId] as Manager;
  const candidates = m.slots.map((sl, i) => (sl.pos === t.pos ? i : -1)).filter((i) => i >= 0);
  if (candidates.length === 1) replaceSlot(s, managers, candidates[0] as number);
  else t.stage = 'out';
}

export const replaceableSlots = (s: LegendsState, m: Manager): number[] =>
  s.turn?.pos ? m.slots.map((sl, i) => (sl.pos === s.turn?.pos ? i : -1)).filter((i) => i >= 0) : [];

/** Passo 3: quem sai para a lenda entrar. */
export function replaceSlot(s: LegendsState, managers: Manager[], slotIndex: number): LegendResult {
  const t = turnOf(s);
  if (t.chosen === null || !t.pos) throw new Error('Escolha a lenda primeiro');
  const m = managers[t.managerId] as Manager;
  const slot = m.slots[slotIndex];
  if (!slot || slot.pos !== t.pos) throw new Error('Esse jogador não é da posição escolhida');
  const legend = t.options[t.chosen] as Player;
  const replaced = slot.player;
  slot.player = legend;
  for (const o of t.options) if (o !== legend) s.used.delete(o.id); // as outras voltam pro baralho
  return finish(s, { managerId: m.id, legend, replaced, delta: legend.ovr - (replaced?.ovr ?? 0), pos: t.pos });
}

function finish(s: LegendsState, result: LegendResult): LegendResult {
  const t = turnOf(s);
  t.stage = 'done';
  t.result = result;
  s.log.unshift(result);
  return result;
}

/** Depois de mostrar o resultado, passa a vez. */
export function nextLegendTurn(s: LegendsState): void {
  if (s.turn && s.turn.stage !== 'done') throw new Error('A vez atual ainda não terminou');
  s.index++;
  startTurn(s);
}

// ---------------- bots ----------------
const weakestSlot = (m: Manager, pos: Pos): number => {
  let best = -1;
  m.slots.forEach((sl, i) => {
    if (sl.pos !== pos) return;
    const ov = (k: number) => (m.slots[k]?.player ? effectiveOvr(m.slots[k]!.player!, m.slots[k]!.pos) : 0);
    if (best < 0 || ov(i) < ov(best)) best = i;
  });
  return best;
};

/** Bot aposta na posição onde tem o jogador mais fraco (com um toque de imprevisibilidade). */
export function botChoosePosition(m: Manager, rng: Rng): Pos {
  const scored = positionsOf(m).map((pos) => ({
    pos,
    w: (() => { const sl = m.slots[weakestSlot(m, pos)]; return sl?.player ? effectiveOvr(sl.player, sl.pos) : 0; })() + between(rng, 0, 6),
  }));
  scored.sort((a, b) => a.w - b.w);
  return (scored[0] as { pos: Pos }).pos;
}
export const botChooseLegend = (options: Player[]): number =>
  options.reduce((bi, p, k, arr) => (p.ovr > (arr[bi] as Player).ovr ? k : bi), 0);
export const botChooseOut = (m: Manager, pos: Pos): number => weakestSlot(m, pos);
