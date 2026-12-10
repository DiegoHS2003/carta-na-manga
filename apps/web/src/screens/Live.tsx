import {
  currentStage, DIR_NAME, HUMAN_ID, liveScore, ratings, shootoutTurn, sideOf,
  type Dir, type Game, type Manager, type Match, type Shootout,
} from '@cnm/engine';
import { ManagerAvatar } from '../components/ManagerAvatar';
import { managerColor } from '../lib/managers';
import { GoalOverlay } from '../components/GoalOverlay';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame, type LiveState } from '../store/game';
import { MatchLine } from './Hub';

function Dots({ arr }: { arr: boolean[] }) {
  const n = Math.max(5, arr.length);
  return (
    <div className="pens">
      {Array.from({ length: n }, (_, i) => <i key={i} className={arr[i] === undefined ? '' : arr[i] ? 'g' : 'x'} />)}
    </div>
  );
}

function Penalties({ game, match, live }: { game: Game; match: Match; live: LiveState }) {
  const { penKick, finishPens } = useGame();
  const s = live.shootout as Shootout;
  const mySide = sideOf(match, HUMAN_ID)!;
  const turn = shootoutTurn(s);
  const k = live.lastKick;
  let msg = 'Empate! Vamos para os pênaltis.';
  if (k) {
    const mine = k.side === mySide;
    msg = mine
      ? k.goal ? `⚽ GOL! Você bateu no canto ${DIR_NAME[k.kick]} e o goleiro foi pro ${DIR_NAME[k.dive]}.` : `❌ ${k.kick === k.dive ? 'DEFENDEU! O goleiro adivinhou' : 'PRA FORA!'} (${DIR_NAME[k.kick]}).`
      : k.goal ? `⚽ Gol deles (${DIR_NAME[k.kick]}). Você pulou pro ${DIR_NAME[k.dive]}.` : `🧤 ${k.kick === k.dive ? 'VOCÊ DEFENDEU!' : 'ELE ISOLOU!'} Bateu no ${DIR_NAME[k.kick]}.`;
  }
  if (live.pensDone) msg += match.winner === HUMAN_ID ? ' 🎉 VOCÊ VENCEU NOS PÊNALTIS!' : ' 😭 Eliminado nos pênaltis…';
  return (
    <section className="panel center myturn" aria-live="polite">
      <h2>DISPUTA DE PÊNALTIS</h2>
      <div className="row" style={{ justifyContent: 'center', gap: 30, margin: '10px 0' }}>
        <div><b>{game.managers[match.home]!.name}</b><Dots arr={s.h} /></div>
        <div><b>{game.managers[match.away]!.name}</b><Dots arr={s.a} /></div>
      </div>
      <div className="kick-result">{msg}</div>
      {live.pensDone ? (
        <button type="button" className="btn big" onClick={finishPens}>Continuar ▶</button>
      ) : (
        <>
          <h3>{turn === mySide ? '🦶 Sua vez de bater: escolha o canto' : '🧤 Você é o goleiro: pra onde vai pular?'}</h3>
          <div className="goalframe">
            {([0, 1, 2] as Dir[]).map((d) => (
              <button key={d} type="button" onClick={() => penKick(d)} aria-label={`${turn === mySide ? 'Bater' : 'Pular'} ${DIR_NAME[d]}`}>
                {['⬅️', '⬆️', '➡️'][d]}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function Live({ game }: { game: Game }) {
  const { live, startHalf, continueAfterMatch, skipGoal } = useGame();
  const st = currentStage(game.tournament!)!;
  if (!live) return null;
  const mine = st.matches.find((x) => sideOf(x, HUMAN_ID) !== null);
  const x = mine ?? st.matches[0]!;
  const H = game.managers[x.home] as Manager, A = game.managers[x.away] as Manager;
  const sc = liveScore(x, live.minute);
  const feed = x.events.map((e, i) => ({ e, i })).filter(({ e }) => e.min <= live.minute).reverse();
  const minLabel = live.status === 'pre' ? 'Pré-jogo' : live.status === 'half' ? 'Intervalo' : live.status === 'running' ? `${live.minute}'` : 'Encerrado';

  return (
    <div className="layout">
      <main>
        <section className="panel live-head" aria-label="Placar">
          <div className="scoreboard">
            <div className="sb-team sb-home" style={{ '--mc': managerColor(H.id) } as React.CSSProperties}>
              <ManagerAvatar id={H.id} name={H.name} size={46} />
              <div className="team">{H.name}</div>
            </div>
            <div className="sb-mid">
              <motion.div key={`${sc.h}-${sc.a}`} className="big" initial={{ scale: 1.4, color: '#ffffff' }} animate={{ scale: 1, color: '#ffc83d' }} transition={{ duration: 0.6 }} data-testid="score">
                {sc.h} × {sc.a}
              </motion.div>
              <div className="min">{minLabel}</div>
              {x.pens && <div className="muted">Pênaltis: {x.pens.h} × {x.pens.a}</div>}
            </div>
            <div className="sb-team sb-away" style={{ '--mc': managerColor(A.id) } as React.CSSProperties}>
              <ManagerAvatar id={A.id} name={A.name} size={46} />
              <div className="team">{A.name}</div>
            </div>
          </div>
        </section>

        {mine && live.status === 'pre' && (
          <section className="panel myturn center">
            <h3>Tudo pronto?</h3>
            <p className="muted">Sua escalação está definida. Bola rolando!</p>
            <button type="button" className="btn big" onClick={startHalf}>Começar o jogo ⚽</button>
          </section>
        )}
        {live.status === 'half' && (
          <div className="halftime-note" role="status">⏸️ Intervalo — o 2º tempo já vai começar…</div>
        )}
        {live.status === 'pens' && mine && <Penalties game={game} match={mine} live={live} />}
        {live.status === 'end' && (
          <div className="center" style={{ margin: '14px 0' }}>
            <button type="button" className="btn big" onClick={continueAfterMatch}>Continuar ▶</button>
          </div>
        )}

        <section className="panel">
          <div className="panel-title">Lance a lance</div>
          <div className="feed" aria-live="polite">
            {feed.length === 0 && <div className="muted">A bola vai rolar…</div>}
            <AnimatePresence initial={false}>
              {live.minute >= 45 && live.status !== 'pre' && (
                <motion.div key="ht" className="ht" layout>— Intervalo —</motion.div>
              )}
              {feed.map(({ e, i }) => (
                <motion.div key={i} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={e.kind === 'goal' ? 'goal' : ''} style={{ order: -e.min }}>
                  <b>{e.min}'</b> {e.text}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      </main>
      <div>
        {st.matches.length > 1 && (
          <section className="panel">
            <div className="panel-title">Outros jogos</div>
            {st.matches.filter((m) => m !== x).map((m) => <MatchLine key={m.id} game={game} match={m} live={liveScore(m, live.minute)} />)}
          </section>
        )}
        <section className="panel" style={{ marginTop: 14 }}>
          <div className="panel-title">Força em campo</div>
          {[H, A].map((t) => {
            const r = ratings(t);
            return (
              <div key={t.id} className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                <b>{t.name}</b>
                <span className="small muted">Geral {Math.round(r.ovr)} · Atq {Math.round(r.att)} · Def {Math.round(r.def)}</span>
              </div>
            );
          })}
        </section>
      </div>
      <GoalOverlay game={game} match={x} goal={live.goal} score={sc} onSkip={skipGoal} />
    </div>
  );
}
