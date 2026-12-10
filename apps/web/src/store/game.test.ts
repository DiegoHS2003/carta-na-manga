import * as E from '@cnm/engine';
import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PICK_TIME } from '../lib/config';
import { useGame } from './game';

const S = () => useGame.getState();

/** Avança o relógio e faz as jogadas do humano sempre que for a vez dele. */
function playUntil(done: () => boolean, maxSteps = 60_000) {
  for (let i = 0; i < maxSteps && !done(); i++) {
    const s = S();
    const g = s.game!;
    if (s.screen === 'draft' && !g.draft.done && E.currentManagerId(g.draft) === E.HUMAN_ID) {
      if (!s.packOpen) act(() => s.openPack());
      else if (s.picked === null) act(() => s.humanPick(0));
      else act(() => s.placeCard(E.emptySlots(g.managers[0]!)[0]!));
    } else if (s.screen === 'legends' && g.legends?.turn?.managerId === E.HUMAN_ID) {
      const t = g.legends.turn;
      if (t.stage === 'pos') act(() => s.legendPosition(E.positionsOf(g.managers[0]!)[0]!));
      else if (t.stage === 'cards') act(() => s.legendPick(0));
      else if (t.stage === 'out') act(() => s.legendOut(E.replaceableSlots(g.legends!, g.managers[0]!)[0]!));
      else act(() => vi.advanceTimersByTime(100));
    } else if (s.screen === 'legends' && g.legends?.done) {
      act(() => s.startTournament());
    } else if (s.screen === 'hub') {
      act(() => s.goLive());
    } else if (s.screen === 'live' && s.live) {
      const st = s.live.status;
      if (s.live.goal) act(() => s.skipGoal());
      else if (st === 'pre' || st === 'half') act(() => s.startHalf());
      else if (st === 'pens') act(() => (s.live!.pensDone ? s.finishPens() : s.penKick(0)));
      else if (st === 'end') act(() => s.continueAfterMatch());
      else act(() => vi.advanceTimersByTime(400));
    } else {
      act(() => vi.advanceTimersByTime(200));
    }
  }
}

describe('store do jogo (integração com relógio simulado)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    act(() => S().reset());
    vi.useRealTimers();
  });

  it('começa na montagem e os bots jogam sozinhos até a sua vez', () => {
    act(() => S().newGame('Teste FC', '4-2-3-1'));
    expect(S().screen).toBe('draft');
    playUntil(() => E.currentManagerId(S().game!.draft) === E.HUMAN_ID);
    expect(S().game!.draft.offer).toHaveLength(E.OFFER_SIZE);
    expect(S().timeLeft).toBe(PICK_TIME);
  });

  it('na sua vez vem um pacote fechado: sem cartas clicáveis e sem cronômetro até abrir', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    playUntil(() => E.currentManagerId(S().game!.draft) === E.HUMAN_ID);
    expect(S().packOpen).toBe(false);
    const before = S().game!.draft.log.length;
    act(() => S().humanPick(0)); // não deixa escolher com o pacote fechado
    expect(S().game!.draft.log.length).toBe(before);
    act(() => vi.advanceTimersByTime(3000));
    expect(S().timeLeft).toBe(PICK_TIME); // cronômetro parado
    act(() => S().openPack());
    expect(S().packOpen).toBe(true);
    act(() => vi.advanceTimersByTime(3000));
    expect(S().timeLeft).toBe(PICK_TIME - 3); // agora conta
  });

  it('o pacote abre sozinho se você não clicar', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    playUntil(() => E.currentManagerId(S().game!.draft) === E.HUMAN_ID);
    expect(S().packOpen).toBe(false);
    act(() => vi.advanceTimersByTime(7000));
    expect(S().packOpen).toBe(true);
  });

  it('se o tempo acabar, a carta que mais rende vai para a melhor vaga', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    playUntil(() => E.currentManagerId(S().game!.draft) === E.HUMAN_ID);
    act(() => S().openPack());
    const me = S().game!.managers[0]!;
    const offer = [...S().game!.draft.offer];
    const k = E.botDraftChoice(offer, () => 0, me);
    const slot = E.bestSlotFor(me, offer[k]!);
    act(() => vi.advanceTimersByTime(PICK_TIME * 1000));
    expect(me.slots[slot]!.player).toBe(offer[k]);
  });

  it('escolhe a carta e depois a vaga; dá pra trocar de carta antes de colocar', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    playUntil(() => E.currentManagerId(S().game!.draft) === E.HUMAN_ID);
    act(() => S().openPack());
    const me = S().game!.managers[0]!;
    const offer = [...S().game!.draft.offer];
    const before = S().game!.draft.log.length;
    act(() => S().humanPick(0));
    expect(S().picked).toBe(0);
    expect(S().game!.draft.log.length).toBe(before); // ainda não colocou
    act(() => S().humanPick(2)); // mudou de ideia
    expect(S().picked).toBe(2);
    const vaga = E.emptySlots(me).at(-1)!;
    act(() => S().placeCard(vaga));
    expect(me.slots[vaga]!.player).toBe(offer[2]);
    expect(S().game!.draft.log.length).toBe(before + 1);
  });

  it('clicar de novo na carta (ou em Voltar) desfaz a escolha', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    playUntil(() => E.currentManagerId(S().game!.draft) === E.HUMAN_ID);
    act(() => S().openPack());
    act(() => S().humanPick(1));
    expect(S().picked).toBe(1);
    act(() => S().humanPick(1)); // mesma carta de novo
    expect(S().picked).toBeNull();
    act(() => S().humanPick(2));
    act(() => S().unpick());
    expect(S().picked).toBeNull();
  });

  it('na última vaga também precisa escolher a carta e depois a vaga (não coloca sozinho)', () => {
    act(() => S().newGame('Teste FC', '4-3-3', 3));
    const me = () => S().game!.managers[0]!;
    playUntil(() => E.emptySlots(me()).length === 1 && E.currentManagerId(S().game!.draft) === E.HUMAN_ID);
    act(() => S().openPack());
    const before = S().game!.draft.log.length;
    act(() => S().humanPick(0));
    expect(S().picked).toBe(0);
    expect(S().game!.draft.log.length).toBe(before); // ainda não colocou
    act(() => S().placeCard(E.emptySlots(me())[0]!));
    expect(E.emptySlots(me())).toHaveLength(0);
  });

  it('se o tempo acabar com a carta já escolhida, ela vai para a melhor vaga', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    playUntil(() => E.currentManagerId(S().game!.draft) === E.HUMAN_ID);
    act(() => S().openPack());
    const me = S().game!.managers[0]!;
    const p = S().game!.draft.offer[3]!;
    const slot = E.bestSlotFor(me, p);
    act(() => S().humanPick(3));
    act(() => vi.advanceTimersByTime(PICK_TIME * 1000));
    expect(me.slots[slot]!.player).toBe(p);
  });

  it('não deixa o humano escolher fora da vez', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    playUntil(() => E.currentManagerId(S().game!.draft) !== E.HUMAN_ID);
    const before = S().game!.draft.log.length;
    act(() => S().humanPick(0));
    expect(S().game!.draft.log.length).toBe(before);
  });

  it('joga um campeonato inteiro até a tela de campeão', () => {
    act(() => S().newGame('Teste FC', '4-4-2'));
    playUntil(() => S().screen === 'champion');
    expect(S().screen).toBe('champion');
    const g = S().game!;
    expect(g.phase).toBe('finished');
    expect(g.tournament!.champion).not.toBeNull();
    expect(g.managers.every((m) => m.slots.every((s) => s.player))).toBe(true); // todos os times completos
  });

  it('gol: o relógio pausa na comemoração, mostra quem marcou e depois continua', () => {
    // procura uma semente em que sai gol no seu jogo da 1ª rodada
    for (let seed = 1; seed < 40; seed++) {
      act(() => S().reset());
      vi.stubGlobal('location', { search: '' });
      act(() => S().newGame('Teste FC', '4-3-3'));
      playUntil(() => S().screen === 'hub');
      act(() => S().goLive());
      act(() => S().startHalf());
      let guard = 0;
      while (!S().live!.goal && S().live!.status === 'running' && guard++ < 200) act(() => vi.advanceTimersByTime(400));
      const live = S().live!;
      if (!live.goal) continue;
      const scorer = S().game!.managers[live.goal.managerId]!.slots.find((sl) => sl.player?.id === live.goal!.playerId);
      expect(scorer).toBeDefined();
      const minute = live.minute;
      act(() => vi.advanceTimersByTime(1500));
      expect(S().live!.minute).toBe(minute); // pausado
      act(() => S().skipGoal());
      if (!S().live!.goal) {
        // 3s cobre o intervalo automático (gol no minuto 45 vai direto pro intervalo)
        act(() => vi.advanceTimersByTime(3000));
        expect(S().live!.minute).toBeGreaterThan(minute); // voltou a rodar
      }
      return;
    }
    throw new Error('nenhum gol encontrado');
  });

  it('dá pra ajustar a escalação no meio da montagem e a montagem continua certinha', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    // espera o humano ter 3 jogadores
    playUntil(() => S().game!.managers[0]!.slots.filter((s) => s.player).length >= 3);
    const m = S().game!.managers[0]!;
    const filled = m.slots.map((s, i) => (s.player ? i : -1)).filter((i) => i >= 0);
    const [a, b] = [filled[0]!, filled[1]!];
    const pa = m.slots[a]!.player, pb = m.slots[b]!.player;
    act(() => S().toggleEdit());
    act(() => S().editSlot(a));
    act(() => S().editSlot(b));
    expect(m.slots[a]!.player).toBe(pb);
    expect(m.slots[b]!.player).toBe(pa);
    act(() => S().toggleEdit());
    playUntil(() => S().screen === 'legends');
    expect(m.slots.every((s) => s.player)).toBe(true); // nenhuma vaga ficou vazia
    expect(new Set(m.slots.map((s) => s.player!.id)).size).toBe(11);
  });

  it('intervalo: o 2º tempo começa sozinho, sem clique', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    playUntil(() => S().screen === 'hub');
    act(() => S().goLive());
    act(() => S().startHalf()); // único clique: começar o jogo
    let guard = 0;
    while (S().live!.status !== 'half' && guard++ < 500) act(() => (S().live!.goal ? S().skipGoal() : vi.advanceTimersByTime(300)));
    expect(S().live!.status).toBe('half');
    act(() => vi.advanceTimersByTime(2000)); // nenhum clique aqui
    expect(S().live!.status).toBe('running');
    act(() => vi.advanceTimersByTime(1500));
    expect(S().live!.minute).toBeGreaterThan(45);
  });

  it('modo Rápido (3 bots): 4 times, montagem curta e final direta', () => {
    act(() => S().newGame('Teste FC', '4-3-3', 3));
    expect(S().game!.managers).toHaveLength(4);
    playUntil(() => S().screen === 'champion');
    const t = S().game!.tournament!;
    expect(S().game!.draft.log).toHaveLength(44);
    expect(t.stages.map((x) => x.key)).toEqual(['g1', 'g2', 'g3', 'final']);
    expect(t.champion).not.toBeNull();
  });

  it('modo Médio (5 bots): 6 times com semifinal', () => {
    act(() => S().newGame('Teste FC', '4-4-2', 5));
    expect(S().game!.managers).toHaveLength(6);
    playUntil(() => S().screen === 'champion');
    expect(S().game!.tournament!.stages.map((x) => x.key)).toEqual(['g1', 'g2', 'g3', 'semi', 'final']);
  });

  it('ajustar escalação: troca livre, mas fora de posição o overall cai e o aviso mostra', () => {
    act(() => S().newGame('Teste FC', '4-3-3'));
    playUntil(() => S().screen === 'hub');
    const m = S().game!.managers[0]!;
    const gk = m.slots.findIndex((s) => s.pos === 'GOL');
    const atk = m.slots.findIndex((s) => s.pos === 'ATA');
    // garante um goleiro de verdade no gol e um atacante de linha no ataque (a montagem automática do teste é aleatória)
    m.slots[gk]!.player = { ...m.slots[gk]!.player!, pos: 'GOL', poss: ['GOL'] };
    m.slots[atk]!.player = { ...m.slots[atk]!.player!, pos: 'ATA', poss: ['ATA'] };
    const before = E.ratings(m).ovr;
    act(() => S().toggleEdit());
    const keeper = m.slots[gk]!.player!;
    act(() => S().editSlot(gk));
    act(() => S().editSlot(atk));
    expect(m.slots[atk]!.player).toBe(keeper); // trocou
    expect(S().toasts.at(-1)!.text).toMatch(/Fora de posição/);
    expect(E.ratings(m).ovr).toBeLessThan(before); // time ficou mais fraco
    expect(S().edit!.sel).toBeNull();
  });
});
