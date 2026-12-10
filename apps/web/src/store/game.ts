import * as E from '@cnm/engine';
import { create } from 'zustand';
import { BOT_DELAY, BOT_DELAY_FAST, GOAL_MS, HALFTIME_MS, PACK_AUTO_MS, PACK_BOT_MS, PICK_TIME, scaled, scaledHuman, SEED, TICK_MS } from '../lib/config';

/**
 * Estado da interface. As regras ficam todas no @cnm/engine; aqui só
 * orquestramos o tempo (vez dos bots, cronômetro, minuto a minuto).
 * O motor muta o objeto `game`, então incrementamos `v` para o React redesenhar.
 */
export type Screen = 'home' | 'draft' | 'legends' | 'hub' | 'live' | 'champion';
export type LiveStatus = 'pre' | 'running' | 'half' | 'pens' | 'end';

export interface LiveState {
  minute: number;
  status: LiveStatus;
  /** gol sendo comemorado agora (mostra a carta de quem marcou) */
  goal: E.MatchEvent | null;
  shootout: E.Shootout | null;
  lastKick: E.Kick | null;
  pensDone: boolean;
}

export interface Toast { id: number; text: string; tone: 'ok' | 'bad' | 'info' }

interface State {
  game: E.Game | null;
  v: number;
  screen: Screen;
  fast: boolean;
  viewId: number;
  timeLeft: number;
  /** carta destacada na vez atual (bots mostram a escolha antes de confirmar) */
  picked: number | null;
  /** o pacote da vez já foi aberto? (as cartas só aparecem depois) */
  packOpen: boolean;
  live: LiveState | null;
  edit: { sel: number | null } | null;
  toasts: Toast[];

  newGame: (name: string, formation: E.FormationId, bots?: 3 | 5 | 7) => void;
  reset: () => void;
  /** escolhe a carta (pode trocar enquanto não coloca); com `slot`, já coloca nessa vaga */
  humanPick: (index: number, slot?: number) => void;
  /** coloca a carta escolhida numa vaga vazia do seu campinho */
  placeCard: (slot: number) => void;
  /** desfaz a escolha da carta (volta a ver o pacote inteiro) */
  unpick: () => void;
  openPack: () => void;
  toggleFast: () => void;
  viewTeam: (id: number) => void;
  legendPosition: (pos: E.Pos) => void;
  legendPick: (index: number) => void;
  legendOut: (slot: number) => void;
  startTournament: () => void;
  goLive: () => void;
  skipGoal: () => void;
  startHalf: () => void;
  penKick: (dir: E.Dir) => void;
  finishPens: () => void;
  continueAfterMatch: () => void;
  toggleEdit: () => void;
  editSlot: (slot: number) => void;
  toast: (text: string, tone?: Toast['tone']) => void;
}

// ---------------- timers (sempre limpos ao recomeçar) ----------------
const timers = new Set<ReturnType<typeof setTimeout>>();
let countdown: ReturnType<typeof setInterval> | null = null;
let ticker: ReturnType<typeof setInterval> | null = null;
let goalTimer: ReturnType<typeof setTimeout> | null = null;
let goalNext: (() => void) | null = null;
function later(fn: () => void, ms: number): void {
  const t = setTimeout(() => {
    timers.delete(t);
    fn();
  }, scaled(ms));
  timers.add(t);
}
function clearAllTimers(): void {
  for (const t of timers) clearTimeout(t);
  timers.clear();
  if (countdown) clearInterval(countdown);
  if (ticker) clearInterval(ticker);
  if (goalTimer) clearTimeout(goalTimer);
  countdown = ticker = goalTimer = null;
  goalNext = null;
}

let toastSeq = 1;

export const useGame = create<State>((set, get) => {
  const bump = (patch: Partial<State> = {}) => set((s) => ({ ...patch, v: s.v + 1 }));
  const g = (): E.Game => {
    const game = get().game;
    if (!game) throw new Error('Nenhum jogo em andamento');
    return game;
  };
  const botDelay = () => (get().fast ? BOT_DELAY_FAST : BOT_DELAY);

  // ---------------- montagem ----------------
  function draftStep(): void {
    const game = g();
    if (game.draft.done) {
      E.advancePhase(game);
      bump({ screen: 'legends', picked: null, viewId: E.HUMAN_ID });
      later(legendsStep, 900);
      return;
    }
    const cur = E.currentManagerId(game.draft);
    if (cur === E.HUMAN_ID) {
      // sua vez: primeiro o pacote fechado; o cronômetro só começa quando você abrir
      bump({ picked: null, packOpen: false, viewId: E.HUMAN_ID, timeLeft: PICK_TIME });
      if (countdown) clearInterval(countdown);
      countdown = null;
      const turnToken = game.draft.log.length; // amarra o "abrir sozinho" a ESTA vez
      const t = setTimeout(() => {
        timers.delete(t);
        const st = get();
        if (!st.packOpen && st.game === game && game.draft.log.length === turnToken) st.openPack();
      }, scaledHuman(PACK_AUTO_MS));
      timers.add(t);
    } else {
      bump({ picked: null, packOpen: false });
      const idx = E.botDraftChoice(game.draft.offer, game.rng, game.managers[cur]);
      later(() => {
        set({ packOpen: true });
        later(() => {
          set({ picked: idx });
          later(() => doPick(idx), botDelay() * 0.6);
        }, botDelay());
      }, PACK_BOT_MS);
    }
  }
  function startCountdown(): void {
    if (countdown) clearInterval(countdown);
    countdown = setInterval(() => {
      const left = get().timeLeft - 1;
      if (left <= 0) {
        // acabou o tempo: a carta escolhida (ou a que mais rende) vai para a melhor vaga
        const game = g();
        const me = game.managers[E.HUMAN_ID] as E.Manager;
        const chosen = get().picked;
        const k = chosen ?? E.botDraftChoice(game.draft.offer, () => 0, me);
        finishHumanPick(k, E.bestSlotFor(me, game.draft.offer[k] as E.Player));
      } else set({ timeLeft: left });
    }, scaledHuman(1000));
  }
  function doPick(index: number, slot?: number): void {
    const game = g();
    E.pickCard(game.draft, game.managers, game.catalog, game.rng, index, slot);
    draftStep();
  }
  function finishHumanPick(index: number, slot: number): void {
    if (countdown) clearInterval(countdown);
    countdown = null;
    set({ picked: index });
    doPick(index, slot);
  }

  // ---------------- fase das lendas ----------------
  function legendsStep(): void {
    const game = g();
    const L = game.legends as E.LegendsState;
    if (L.done) {
      bump();
      return;
    }
    const t = L.turn as E.LegendTurn;
    if (t.managerId === E.HUMAN_ID) {
      bump({ viewId: E.HUMAN_ID });
      return;
    }
    bump({ viewId: t.managerId });
    const m = game.managers[t.managerId] as E.Manager;
    later(() => {
      E.choosePosition(L, game.managers, game.catalog, game.rng, E.botChoosePosition(m, game.rng));
      bump();
      if (t.stage === 'done') return afterLegendResult();
      later(() => {
        E.chooseLegend(L, game.managers, E.botChooseLegend(t.options));
        if (t.stage === 'out') E.replaceSlot(L, game.managers, E.botChooseOut(m, t.pos as E.Pos));
        bump();
        afterLegendResult();
      }, botDelay() * 1.4);
    }, botDelay());
  }
  function afterLegendResult(): void {
    later(() => {
      E.nextLegendTurn(g().legends as E.LegendsState);
      legendsStep();
    }, botDelay() * 1.9);
  }

  // ---------------- partida ao vivo ----------------
  /** Jogo que aparece na tela: o seu, ou o primeiro da rodada se você já caiu. */
  const featured = (game: E.Game): E.Match => E.humanMatch(game) ?? (E.currentStage(game.tournament!)!.matches[0] as E.Match);
  const stopTicker = () => {
    if (ticker) clearInterval(ticker);
    ticker = null;
  };
  const startTicker = () => {
    stopTicker();
    ticker = setInterval(tick, scaled(TICK_MS));
  };

  /** Mostra a carta de cada gol (um por vez), com o relógio pausado; depois segue `then`. */
  function celebrate(queue: E.MatchEvent[], then: () => void): void {
    const [first, ...rest] = queue;
    const live = get().live;
    if (!live) return;
    if (!first) {
      set({ live: { ...live, goal: null } });
      then();
      return;
    }
    set({ live: { ...live, goal: first } });
    goalNext = () => {
      goalTimer = null;
      goalNext = null;
      celebrate(rest, then);
    };
    goalTimer = setTimeout(goalNext, scaled(GOAL_MS));
  }

  function afterMinute(minute: number, resume: boolean): void {
    const live = get().live;
    if (!live) return;
    if (minute === 45) {
      stopTicker();
      set({ live: { ...live, status: 'half' } });
      later(() => get().startHalf(), HALFTIME_MS);
      return;
    }
    if (minute >= 90) {
      stopTicker();
      const game = g();
      E.resolveBotPenalties(game);
      const hm = E.humanMatch(game);
      const tie = hm && hm.knockout && hm.gh === hm.ga;
      bump({ live: { ...live, status: tie ? 'pens' : 'end', shootout: tie ? E.createShootout() : null } });
      return;
    }
    if (resume) startTicker();
  }

  function tick(): void {
    const live = get().live;
    if (!live || live.goal) return;
    const minute = live.minute + 1;
    set({ live: { ...live, minute } });
    const goals = featured(g()).events.filter((e) => e.kind === 'goal' && e.min === minute);
    if (goals.length) {
      stopTicker();
      celebrate(goals, () => afterMinute(minute, true));
    } else afterMinute(minute, false);
  }

  return {
    game: null,
    v: 0,
    screen: 'home',
    fast: false,
    viewId: E.HUMAN_ID,
    timeLeft: PICK_TIME,
    picked: null,
    packOpen: false,
    live: null,
    edit: null,
    toasts: [],

    newGame(name, formation, bots = 7) {
      clearAllTimers();
      const game = E.createGame({ humanName: name, formation, bots, ...(SEED !== undefined ? { seed: SEED } : {}) });
      set({ game, screen: 'draft', fast: false, viewId: E.HUMAN_ID, live: null, edit: null, picked: null });
      draftStep();
    },
    reset() {
      clearAllTimers();
      set({ game: null, screen: 'home', live: null, edit: null, picked: null });
    },
    humanPick(index, slot) {
      const game = get().game;
      if (!game || game.phase !== 'draft' || game.draft.done) return;
      if (E.currentManagerId(game.draft) !== E.HUMAN_ID || !get().packOpen || !game.draft.offer[index]) return;
      if (slot !== undefined) return finishHumanPick(index, slot);
      // clicar de novo na mesma carta desfaz a escolha (as cartas voltam ao normal)
      if (get().picked === index) return set({ picked: null });
      set({ picked: index, edit: null }); // agora escolha a vaga no campinho (sempre, até na última)
    },
    unpick() {
      const game = get().game;
      if (!game || game.phase !== 'draft' || game.draft.done || E.currentManagerId(game.draft) !== E.HUMAN_ID) return;
      set({ picked: null });
    },
    placeCard(slot) {
      const game = get().game;
      const k = get().picked;
      if (!game || k === null || game.phase !== 'draft' || game.draft.done) return;
      if (E.currentManagerId(game.draft) !== E.HUMAN_ID) return;
      const me = game.managers[E.HUMAN_ID] as E.Manager;
      if (!E.emptySlots(me).includes(slot)) return;
      finishHumanPick(k, slot);
    },
    openPack() {
      const game = get().game;
      if (!game || game.phase !== 'draft' || game.draft.done || get().packOpen) return;
      if (E.currentManagerId(game.draft) !== E.HUMAN_ID) return;
      set({ packOpen: true, timeLeft: PICK_TIME });
      startCountdown();
    },
    toggleFast: () => set((s) => ({ fast: !s.fast })),
    viewTeam: (id) => set({ viewId: id }),

    legendPosition(pos) {
      const game = g();
      const L = game.legends;
      if (!L?.turn || L.turn.managerId !== E.HUMAN_ID || L.turn.stage !== 'pos') return;
      E.choosePosition(L, game.managers, game.catalog, game.rng, pos);
      bump();
      if ((L.turn.stage as E.LegendStage) === 'done') afterLegendResult();
    },
    legendPick(index) {
      const game = g();
      const L = game.legends;
      if (!L?.turn || L.turn.managerId !== E.HUMAN_ID || L.turn.stage !== 'cards') return;
      E.chooseLegend(L, game.managers, index);
      bump((L.turn.stage as E.LegendStage) === 'out' ? { edit: null } : {});
      if ((L.turn.stage as E.LegendStage) === 'done') afterLegendResult();
    },
    legendOut(slot) {
      const game = g();
      const L = game.legends;
      if (!L?.turn || L.turn.managerId !== E.HUMAN_ID || L.turn.stage !== 'out') return;
      E.replaceSlot(L, game.managers, slot);
      bump();
      afterLegendResult();
    },
    startTournament() {
      const game = g();
      if (E.advancePhase(game)) bump({ screen: 'hub', viewId: E.HUMAN_ID });
    },

    goLive() {
      const game = g();
      const hm = E.humanMatch(game);
      set({
        screen: 'live',
        edit: null,
        live: { minute: 0, status: hm ? 'pre' : 'running', goal: null, shootout: null, lastKick: null, pensDone: false },
      });
      if (!hm) get().startHalf();
    },
    startHalf() {
      const live = get().live;
      if (!live) return;
      const canStart = live.status === 'pre' || live.status === 'half' || (live.status === 'running' && live.minute === 0 && !ticker);
      if (!canStart) return;
      const half: 1 | 2 = live.minute < 45 ? 1 : 2;
      if (g().tournament && E.currentStage(g().tournament!)!.matches[0]!.halvesPlayed >= half) return;
      E.playHalf(g(), half);
      bump({ live: { ...live, status: 'running' } });
      startTicker();
    },
    skipGoal() {
      if (goalTimer && goalNext) {
        clearTimeout(goalTimer);
        goalNext();
      }
    },
    penKick(dir) {
      const game = g();
      const live = get().live;
      const hm = E.humanMatch(game);
      if (!live?.shootout || !hm || live.pensDone) return;
      const s = live.shootout;
      const mySide = E.sideOf(hm, E.HUMAN_ID) as E.Side;
      const turn = E.shootoutTurn(s);
      const kick = turn === mySide ? dir : E.randomDir(game.rng);
      const dive = turn === mySide ? E.randomDir(game.rng) : dir;
      const k = E.takeKick(s, kick, dive, game.rng);
      const w = E.shootoutWinner(s);
      if (w) E.setPenalties(hm, s, w === 'h' ? hm.home : hm.away);
      bump({ live: { ...live, lastKick: k, pensDone: !!w } });
    },
    finishPens() {
      const live = get().live;
      if (live?.pensDone) set({ live: { ...live, status: 'end' } });
    },
    continueAfterMatch() {
      const game = g();
      if (get().live?.status !== 'end') return;
      E.finishStage(game);
      bump({ screen: game.phase === 'finished' ? 'champion' : 'hub', live: null });
    },

    toggleEdit: () => set((s) => ({ edit: s.edit ? null : { sel: null } })),
    editSlot(slot) {
      // ajuste sempre ligado no seu time: 1º clique escolhe o jogador, 2º o destino (outro jogador ou vaga vazia)
      const sel = get().edit?.sel ?? null;
      const m = g().managers[E.HUMAN_ID] as E.Manager;
      if (sel === null) return m.slots[slot]?.player ? set({ edit: { sel: slot } }) : undefined;
      if (sel === slot) return set({ edit: { sel: null } });
      const pv = E.swapPreview(m, sel, slot);
      if (pv) {
        E.swapSlots(m, sel, slot);
        const hurt = pv.moves.filter((x) => x.penalty > 0);
        if (hurt.length === 0) get().toast(pv.moves.length === 1 ? '➡️ Mudou de posição' : '🔁 Troca feita', 'ok');
        else get().toast(`⚠️ Fora de posição: ${hurt.map((x) => `${x.name} de ${x.to} (${x.after}, −${x.penalty})`).join(' · ')}`, 'info');
      }
      bump({ edit: { sel: null } });
    },
    toast(text, tone = 'info') {
      const id = toastSeq++;
      set((s) => ({ toasts: [...s.toasts, { id, text, tone }] }));
      setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2200);
    },
  };
});

/** Atalhos de leitura usados pelas telas. */
export const useGameData = () => {
  useGame((s) => s.v); // assina as mudanças do motor
  return useGame((s) => s.game);
};
