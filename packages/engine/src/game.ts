import { buildCatalog, type Catalog } from './catalog';
import { createDraft, type DraftState } from './draft';
import { FORMATION_IDS, formationSlots } from './formations';
import { createLegends, type LegendsState } from './legends';
import { sideOf, simulateHalf, type Match } from './match';
import { createRng, pickOne, randomSeed, shuffle, type Rng } from './rng';
import { autoResolvePenalties, completeStage, createTournament, currentStage, type Tournament } from './tournament';
import type { FormationId, Manager } from './types';

export const HUMAN_ID = 0;
export const BOT_NAMES = ['Zé Prancheta', 'Tio Retranca', 'Mister Chuveirinho', 'Professor Lindomar', 'Juninho Táticas', 'Dona Cotinha', 'Seu Bigode'];
const BOT_FORMATIONS: FormationId[] = ['4-3-3', '4-3-3', '4-2-3-1', '4-2-3-1', '4-4-2', '3-5-2'];

export type Phase = 'draft' | 'legends' | 'tournament' | 'finished';

export interface Game {
  seed: number;
  rng: Rng;
  catalog: Catalog;
  managers: Manager[];
  phase: Phase;
  draft: DraftState;
  legends: LegendsState | null;
  tournament: Tournament | null;
}

export interface GameConfig {
  humanName: string;
  formation: FormationId;
  /** quantos bots (3, 5 ou 7) — menos bots = partida mais rápida. Padrão: 7 */
  bots?: 3 | 5 | 7;
  seed?: number;
  catalog?: Catalog;
}

export const createManager = (id: number, name: string, human: boolean, formation: FormationId): Manager => ({
  id, name, human, formation, slots: formationSlots(formation),
});

export function createGame(cfg: GameConfig): Game {
  if (!FORMATION_IDS.includes(cfg.formation)) throw new Error(`Formação desconhecida: ${cfg.formation}`);
  const seed = cfg.seed ?? randomSeed();
  const rng = createRng(seed);
  const catalog = cfg.catalog ?? buildCatalog();
  const name = cfg.humanName.trim().slice(0, 22) || 'Meu Time FC';
  const managers = [createManager(HUMAN_ID, name, true, cfg.formation)];
  const bots = cfg.bots ?? 7;
  if (![3, 5, 7].includes(bots)) throw new Error('Escolha 3, 5 ou 7 bots');
  shuffle(rng, BOT_NAMES).slice(0, bots).forEach((n, i) => managers.push(createManager(i + 1, n, false, pickOne(rng, BOT_FORMATIONS))));
  const draft = createDraft(managers, catalog, rng);
  return { seed, rng, catalog, managers, phase: 'draft', draft, legends: null, tournament: null };
}

/** Avança de fase quando a atual terminou. Retorna true se mudou. */
export function advancePhase(g: Game): boolean {
  if (g.phase === 'draft' && g.draft.done) {
    g.legends = createLegends(g.managers);
    g.phase = 'legends';
    return true;
  }
  if (g.phase === 'legends' && g.legends?.done) {
    g.tournament = createTournament(g.managers.map((m) => m.id), g.rng);
    g.phase = 'tournament';
    return true;
  }
  return false;
}

export const humanMatch = (g: Game): Match | undefined =>
  g.tournament ? currentStage(g.tournament)?.matches.find((m) => sideOf(m, HUMAN_ID) !== null) : undefined;

/** Simula um tempo de todos os jogos da etapa. */
export function playHalf(g: Game, half: 1 | 2): void {
  const st = g.tournament && currentStage(g.tournament);
  if (!st) throw new Error('Nenhuma etapa em andamento');
  for (const m of st.matches) simulateHalf(m, g.managers, half, g.rng);
}

/** Jogos de mata-mata empatados sem humano vão direto pros pênaltis automáticos. */
export function resolveBotPenalties(g: Game): void {
  const st = g.tournament && currentStage(g.tournament);
  if (!st?.knockout) return;
  for (const m of st.matches) if (m.gh === m.ga && m.winner === null && sideOf(m, HUMAN_ID) === null) autoResolvePenalties(m, g.rng);
}

export function finishStage(g: Game): void {
  if (!g.tournament) throw new Error('Campeonato não começou');
  resolveBotPenalties(g);
  completeStage(g.tournament, g.managers);
  if (g.tournament.champion !== null) g.phase = 'finished';
}
