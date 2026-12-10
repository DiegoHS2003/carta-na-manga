import {
  advancePhase, botChooseLegend, botChooseOut, botChoosePosition, botDraftChoice, chooseLegend, choosePosition,
  createGame, createShootout, currentManagerId, finishStage, humanMatch, nextLegendTurn, pickCard, playHalf,
  randomDir, replaceSlot, setPenalties, shootoutWinner, takeKick, type FormationId, type Game, type Manager,
} from '../src';

/** Joga uma partida inteira de ponta a ponta, com o "humano" jogando como bot. */
export function playWholeGame(seed: number, formation: FormationId = '4-3-3', bots: 3 | 5 | 7 = 7): Game {
  const g = createGame({ humanName: 'Teste FC', formation, seed, bots });
  while (!g.draft.done) pickCard(g.draft, g.managers, g.catalog, g.rng, botDraftChoice(g.draft.offer, g.rng, g.managers[currentManagerId(g.draft)]));
  advancePhase(g);
  const L = g.legends!;
  while (!L.done) {
    const t = L.turn!;
    const m = g.managers[t.managerId] as Manager;
    choosePosition(L, g.managers, g.catalog, g.rng, botChoosePosition(m, g.rng));
    if (L.turn!.stage === 'cards') chooseLegend(L, g.managers, botChooseLegend(L.turn!.options));
    if (L.turn!.stage === 'out') replaceSlot(L, g.managers, botChooseOut(m, L.turn!.pos!));
    nextLegendTurn(L);
  }
  advancePhase(g);
  while (g.phase === 'tournament') {
    playHalf(g, 1);
    playHalf(g, 2);
    const hm = humanMatch(g);
    if (hm && hm.knockout && hm.gh === hm.ga) {
      const s = createShootout();
      while (!shootoutWinner(s)) takeKick(s, randomDir(g.rng), randomDir(g.rng), g.rng);
      setPenalties(hm, s, shootoutWinner(s) === 'h' ? hm.home : hm.away);
    }
    finishStage(g);
  }
  return g;
}

export const currentManager = (g: Game): Manager => g.managers[currentManagerId(g.draft)] as Manager;
