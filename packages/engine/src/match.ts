import { effectiveOvr } from './positions';
import { ratings } from './ratings';
import { pickOne, poisson, randInt, weightedIndex, type Rng } from './rng';
import type { Manager, Player, Pos } from './types';

export type Side = 'h' | 'a';
export const other = (s: Side): Side => (s === 'h' ? 'a' : 'h');

export type EventKind = 'goal' | 'miss' | 'save' | 'post' | 'card' | 'shot' | 'pressure';
export interface MatchEvent {
  min: number;
  side: Side;
  kind: EventKind;
  text: string;
  player?: string;
  /** id do jogador (usado para mostrar a carta de quem fez o gol) */
  playerId?: number;
  managerId: number;
}

export interface Match {
  id: string;
  home: number;
  away: number;
  group?: 'A' | 'B';
  knockout: boolean;
  events: MatchEvent[];
  halvesPlayed: 0 | 1 | 2;
  gh: number;
  ga: number;
  pens: { h: number; a: number } | null;
  winner: number | null;
  done: boolean;
}

export const createMatch = (id: string, home: number, away: number, knockout: boolean, group?: 'A' | 'B'): Match => ({
  id, home, away, knockout, events: [], halvesPlayed: 0,
  gh: 0, ga: 0, pens: null, winner: null, done: false, ...(group ? { group } : {}),
});

export const sideManager = (m: Match, s: Side): number => (s === 'h' ? m.home : m.away);
export const sideOf = (m: Match, managerId: number): Side | null =>
  m.home === managerId ? 'h' : m.away === managerId ? 'a' : null;

/** Placar até o minuto informado (para o "ao vivo"). */
export function liveScore(m: Match, minute: number): { h: number; a: number } {
  let h = 0, a = 0;
  for (const e of m.events) if (e.kind === 'goal' && e.min <= minute) e.side === 'h' ? h++ : a++;
  return { h, a };
}

export const BASE_GOALS_PER_HALF = 0.72;
export const DIFF_SCALE = 8;

/** Média de gols esperada de cada lado num tempo: ataque de um contra a defesa do outro. */
export function expectedGoals(home: Manager, away: Manager): { h: number; a: number } {
  const rh = ratings(home), ra = ratings(away);
  return {
    h: BASE_GOALS_PER_HALF * Math.exp((rh.att - ra.def) / DIFF_SCALE),
    a: BASE_GOALS_PER_HALF * Math.exp((ra.att - rh.def) / DIFF_SCALE),
  };
}

const SCORER_W: Record<Pos, number> = { ATA: 6, PE: 4, PD: 4, MEI: 3.5, MC: 2, VOL: 1, LD: 1, LE: 1, ZAG: 1, GOL: 0 };
export function pickScorer(m: Manager, rng: Rng): Player {
  const opts = m.slots.filter((s) => s.player);
  const i = weightedIndex(rng, opts.map((s) => SCORER_W[s.pos] * Math.max(1, effectiveOvr(s.player as Player, s.pos) - 60)));
  return (opts[i] ?? opts[0])!.player as Player;
}
const keeper = (m: Manager): Player => (m.slots.find((s) => s.pos === 'GOL')?.player ?? m.slots[0]!.player) as Player;

const HOW = ['de cabeça', 'num chutaço de fora da área', 'na cara do goleiro', 'de voleio', 'no rebote', 'de pênalti',
  'depois de driblar dois', 'de cobertura', 'de falta', 'de letra'];

/** Simula um tempo (1 ou 2) e adiciona os eventos à partida. */
export function simulateHalf(match: Match, managers: Manager[], half: 1 | 2, rng: Rng): void {
  if (match.halvesPlayed !== half - 1) throw new Error(`Tempo ${half} fora de ordem`);
  const H = managers[match.home] as Manager, A = managers[match.away] as Manager;
  const xg = expectedGoals(H, A);
  const start = half === 1 ? 1 : 46, end = half === 1 ? 45 : 90;
  const minute = () => start + randInt(rng, end - start + 1);
  const evs: MatchEvent[] = [];
  for (const side of ['h', 'a'] as const) {
    const T = side === 'h' ? H : A;
    const n = poisson(rng, xg[side]);
    for (let k = 0; k < n; k++) {
      const p = pickScorer(T, rng);
      evs.push({ min: minute(), side, kind: 'goal', player: p.name, playerId: p.id, managerId: T.id, text: `⚽ GOOOL do ${T.name}! ${p.name} ${pickOne(rng, HOW)}.` });
    }
  }
  const flavor = 3 + randInt(rng, 3);
  for (let k = 0; k < flavor; k++) {
    const side: Side = rng() < 0.5 ? 'h' : 'a';
    const T = side === 'h' ? H : A, O = side === 'h' ? A : H, p = pickScorer(T, rng);
    const options: Array<[EventKind, string]> = [
      ['miss', `😱 ${p.name} (${T.name}) perdeu um gol feito!`],
      ['save', `🧤 Defesaça de ${keeper(O).name}! Salvou o ${O.name}.`],
      ['post', `💥 NA TRAVE! ${p.name} quase marcou pro ${T.name}.`],
      ['card', `🟨 Cartão amarelo para ${(pickOne(rng, O.slots).player as Player).name} (${O.name}).`],
      ['shot', `🎯 ${p.name} arrisca de longe… pra fora.`],
      ['pressure', `🔥 Pressão do ${T.name}, a torcida empurra!`],
    ];
    const [kind, text] = pickOne(rng, options);
    evs.push({ min: minute(), side, kind, text, player: p.name, managerId: T.id });
  }
  evs.sort((x, y) => x.min - y.min);
  match.events.push(...evs);
  match.halvesPlayed = half;
  const sc = liveScore(match, 90);
  match.gh = sc.h;
  match.ga = sc.a;
}
