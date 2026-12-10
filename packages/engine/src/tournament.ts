import { autoShootout, goals, type Shootout } from './penalties';
import { createMatch, type Match } from './match';
import { ratings } from './ratings';
import { shuffle, type Rng } from './rng';
import type { Manager } from './types';

export interface Row { p: number; j: number; v: number; e: number; d: number; gp: number; gc: number }
export interface Stage { key: string; label: string; knockout: boolean; matches: Match[]; played: boolean }
export interface Scorer { name: string; playerId: number | null; managerId: number; goals: number }

export interface Tournament {
  groups: { A: number[]; B: number[] };
  stages: Stage[];
  stageIndex: number;
  table: Record<number, Row>;
  scorers: Record<string, Scorer>;
  champion: number | null;
  vice: number | null;
  /** onde cada técnico parou: 'grupos' | 'semi' | 'vice' | 'campeao' */
  fate: Record<number, 'grupos' | 'semi' | 'vice' | 'campeao'>;
}

// Turno único: grupo de 4 (3 rodadas, 2 jogos cada) e grupo de 3 (3 rodadas, 1 jogo cada, um time folga)
const ROUND_ROBIN_4: Array<Array<[number, number]>> = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
const ROUND_ROBIN_3: Array<Array<[number, number]>> = [[[0, 1]], [[0, 2]], [[1, 2]]];

/** Tamanhos de campeonato aceitos: você + 3, 5 ou 7 bots. */
export const TOURNAMENT_SIZES = [4, 6, 8] as const;
export type TournamentSize = (typeof TOURNAMENT_SIZES)[number];

/**
 * 4 times: 1 grupo de 4 → final (1º x 2º)
 * 6 times: 2 grupos de 3 → semifinal → final
 * 8 times: 2 grupos de 4 → semifinal → final
 */
export function createTournament(managerIds: number[], rng: Rng): Tournament {
  const n = managerIds.length;
  if (!(TOURNAMENT_SIZES as readonly number[]).includes(n)) throw new Error('O campeonato precisa de 4, 6 ou 8 times');
  const ids = shuffle(rng, managerIds);
  const groups = n === 4 ? { A: ids, B: [] as number[] } : { A: ids.slice(0, n / 2), B: ids.slice(n / 2) };
  const table: Record<number, Row> = {};
  for (const id of ids) table[id] = { p: 0, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
  const rr = groups.A.length === 4 ? ROUND_ROBIN_4 : ROUND_ROBIN_3;
  const stages: Stage[] = rr.map((rd, k) => ({
    key: `g${k + 1}`,
    label: `Fase de grupos · Rodada ${k + 1}`,
    knockout: false,
    played: false,
    matches: (['A', 'B'] as const)
      .filter((g) => groups[g].length > 0)
      .flatMap((g) => rd.map(([x, y]) => createMatch(`g${k + 1}-${g}${x}${y}`, groups[g][x] as number, groups[g][y] as number, false, g))),
  }));
  return { groups, stages, stageIndex: 0, table, scorers: {}, champion: null, vice: null, fate: {} };
}

export const currentStage = (t: Tournament): Stage | undefined => t.stages[t.stageIndex];

export function standings(t: Tournament, g: 'A' | 'B', managers: Manager[]): number[] {
  return [...t.groups[g]].sort((x, y) => {
    const a = t.table[x] as Row, b = t.table[y] as Row;
    return b.p - a.p || b.gp - b.gc - (a.gp - a.gc) || b.gp - a.gp ||
      ratings(managers[y] as Manager).ovr - ratings(managers[x] as Manager).ovr || x - y;
  });
}

/** Resolve empate de mata-mata nos pênaltis automaticamente (jogos sem humano). */
export function autoResolvePenalties(m: Match, rng: Rng): Shootout {
  const { shootout, winner } = autoShootout(rng);
  setPenalties(m, shootout, winner === 'h' ? m.home : m.away);
  return shootout;
}
export function setPenalties(m: Match, s: Shootout, winner: number): void {
  m.pens = { h: goals(s.h), a: goals(s.a) };
  m.winner = winner;
}

/** Fecha a etapa atual: atualiza tabela/artilharia e cria a próxima etapa. */
export function completeStage(t: Tournament, managers: Manager[]): void {
  const st = currentStage(t);
  if (!st) throw new Error('Campeonato encerrado');
  for (const m of st.matches) {
    if (m.halvesPlayed !== 2) throw new Error(`Jogo ${m.id} não terminou`);
    if (m.knockout) {
      if (m.gh !== m.ga) m.winner = m.gh > m.ga ? m.home : m.away;
      if (m.winner === null) throw new Error(`Jogo ${m.id} empatado sem pênaltis`);
    } else {
      const th = t.table[m.home] as Row, ta = t.table[m.away] as Row;
      th.j++; ta.j++; th.gp += m.gh; th.gc += m.ga; ta.gp += m.ga; ta.gc += m.gh;
      if (m.gh > m.ga) { th.v++; ta.d++; th.p += 3; }
      else if (m.gh < m.ga) { ta.v++; th.d++; ta.p += 3; }
      else { th.e++; ta.e++; th.p++; ta.p++; }
    }
    for (const e of m.events) {
      if (e.kind !== 'goal' || !e.player) continue;
      const key = `${e.playerId ?? e.player}|${e.managerId}`;
      (t.scorers[key] ??= { name: e.player, playerId: e.playerId ?? null, managerId: e.managerId, goals: 0 }).goals++;
    }
    m.done = true;
  }
  st.played = true;

  if (st.key === 'g3') {
    const A = standings(t, 'A', managers);
    if (t.groups.B.length === 0) {
      // 4 times: os dois primeiros do grupo fazem a final
      for (const id of A.slice(2)) t.fate[id] = 'grupos';
      t.stages.push({ key: 'final', label: 'Grande Final', knockout: true, played: false, matches: [createMatch('final', A[0]!, A[1]!, true)] });
    } else {
      const B = standings(t, 'B', managers);
      for (const id of [...A.slice(2), ...B.slice(2)]) t.fate[id] = 'grupos';
      t.stages.push({
        key: 'semi', label: 'Semifinal', knockout: true, played: false,
        matches: [createMatch('semi-1', A[0]!, B[1]!, true), createMatch('semi-2', B[0]!, A[1]!, true)],
      });
    }
  } else if (st.key === 'semi') {
    for (const m of st.matches) t.fate[m.winner === m.home ? m.away : m.home] = 'semi';
    const [w1, w2] = st.matches.map((m) => m.winner as number);
    t.stages.push({ key: 'final', label: 'Grande Final', knockout: true, played: false, matches: [createMatch('final', w1!, w2!, true)] });
  } else if (st.key === 'final') {
    const f = st.matches[0] as Match;
    t.champion = f.winner;
    t.vice = f.winner === f.home ? f.away : f.home;
    t.fate[t.champion as number] = 'campeao';
    t.fate[t.vice] = 'vice';
  }
  t.stageIndex++;
}

export const topScorers = (t: Tournament, n = 5): Scorer[] =>
  Object.values(t.scorers).sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name)).slice(0, n);

export interface RankedScorer extends Scorer { rank: number }
/** Artilharia com posição; empatados em gols dividem a mesma posição (1º, 1º, 3º…). */
export function scorerRanking(t: Tournament, n = Infinity): RankedScorer[] {
  const all = topScorers(t, Infinity);
  return all.slice(0, n).map((s) => ({ ...s, rank: all.findIndex((x) => x.goals === s.goals) + 1 }));
}
