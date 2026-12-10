import { currentManagerId, effectiveOvr, emptySlots, orderForRound, picksUntil, positionPenalty, ROUNDS, type Game, type Manager, type Player } from '@cnm/engine';
import { ManagerAvatar } from '../components/ManagerAvatar';
import { OrderStrip } from '../components/OrderStrip';
import { Pack } from '../components/Pack';
import { PlayerCard } from '../components/PlayerCard';
import { TeamPanel } from '../components/TeamPanel';
import { PICK_TIME } from '../lib/config';
import { useGame } from '../store/game';

/** Cronômetro isolado: só ele redesenha a cada segundo (as cartas não). */
function Countdown() {
  const timeLeft = useGame((s) => s.timeLeft);
  return (
    <div className={`timer ${timeLeft <= 3 ? 'low' : ''}`} aria-label={`${timeLeft} segundos`}>
      <svg className="timer-ring" viewBox="0 0 44 44" aria-hidden="true">
        <circle className="tr-bg" cx="22" cy="22" r="19" />
        <circle className="tr-fg" cx="22" cy="22" r="19" pathLength={100} style={{ strokeDashoffset: 100 - (timeLeft / PICK_TIME) * 100 }} />
      </svg>
      <span>{timeLeft}</span>
    </div>
  );
}
/** Vagas vazias onde a carta escolhida pode entrar, da que mais rende para a que menos rende. */
function placeOptions(m: Manager, p: Player) {
  return emptySlots(m)
    .map((i) => ({ i, pos: m.slots[i]!.pos, ovr: effectiveOvr(p, m.slots[i]!.pos), pen: positionPenalty(p, m.slots[i]!.pos) }))
    .sort((a, b) => b.ovr - a.ovr || a.i - b.i);
}

function PlacePicker({ m, p, onPlace, onBack }: { m: Manager; p: Player; onPlace: (slot: number) => void; onBack: () => void }) {
  const opts = placeOptions(m, p);
  return (
    <div className="place-picker" role="group" aria-label={`Onde o ${p.name} vai jogar`}>
      <div className="place-head">
        <button type="button" className="btn ghost sm place-back" onClick={onBack}>↩ Voltar</button>
        <div className="place-title">📍 Toque numa vaga — aqui ou no campinho</div>
      </div>
      <div className="place-opts">
        {opts.map((o, k) => {
          const tone = o.pen === 0 ? 'ok' : o.pen <= 4 ? 'warn' : 'bad';
          return (
            <button key={o.i} type="button" className={`place-opt ${tone} ${k === 0 ? 'best' : ''}`} onClick={() => onPlace(o.i)}
              aria-label={`Colocar de ${o.pos}: overall ${o.ovr}${o.pen ? ` (−${o.pen})` : ''}`}>
              <span className="po-pos">{o.pos}</span>
              <b className="po-ovr">{o.ovr}</b>
              {o.pen > 0 ? <span className="po-pen">−{o.pen}</span> : <span className="po-ok">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CountdownBar() {
  const timeLeft = useGame((s) => s.timeLeft);
  return <div className="bar"><div style={{ width: `${(timeLeft / PICK_TIME) * 100}%` }} /></div>;
}

export function Draft({ game }: { game: Game }) {
  const picked = useGame((s) => s.picked);
  const packOpen = useGame((s) => s.packOpen);
  const openPack = useGame((s) => s.openPack);
  const fast = useGame((s) => s.fast);
  const humanPick = useGame((s) => s.humanPick);
  const placeCard = useGame((s) => s.placeCard);
  const unpick = useGame((s) => s.unpick);
  const toggleFast = useGame((s) => s.toggleFast);
  const d = game.draft;
  if (d.done) return null;
  const m = game.managers[currentManagerId(d)] as Manager;
  const mine = m.human;
  const chosen = picked !== null ? d.offer[picked] : undefined;
  const placing = mine && packOpen && !!chosen;
  const order = orderForRound(d, d.round);
  const until = picksUntil(d, 0);
  const sub = `Rodada ${d.round + 1}/${ROUNDS} · escolha ${d.turn + 1}/${order.length}`;

  return (
    <div className="layout">
      <main>
        <section className={`panel stage ${mine ? 'myturn' : ''}`} aria-live="polite">
          <div className="turn-head">
            <div>
              <div className="kicker">{sub}</div>
              {mine ? (
                placing ? (
                  <h2>Onde o <span className="gold">{chosen!.name}</span> vai jogar?</h2>
                ) : (
                  <h2><span className="gold">Sua vez!</span> Escolha uma carta</h2>
                )
              ) : (
                <h2>Vez de <span className="gold">{m.name}</span></h2>
              )}
            </div>
            {mine ? (
              packOpen ? <Countdown /> : null
            ) : (
              <button type="button" className="btn ghost sm" onClick={toggleFast}>{fast ? '🐢 Normal' : '⏩ Acelerar bots'}</button>
            )}
          </div>
          {mine ? (
            packOpen && <CountdownBar />
          ) : (
            packOpen && <div className="status">{picked === null ? <span className="dots">Pensando</span> : <>✅ Escolheu <b>{d.offer[picked]?.name}</b></>}</div>
          )}
          {!packOpen && <Pack offer={d.offer} mine={mine} onOpen={openPack} key={`pack-${d.round}-${d.turn}`} />}
          {packOpen && <div className={`cards ${d.offer.length > 3 ? 'five' : ''}`} key={`${d.round}-${d.turn}`}>
            {d.offer.map((p, k) => (
              <PlayerCard
                key={p.id}
                player={p}
                club={game.catalog.clubs[p.club]!}
                index={k}
                {...(picked !== null ? { state: k === picked ? 'chosen' : 'dim' } : {})}
                {...(mine ? { onClick: () => humanPick(k) } : {})}
                flip
              />
            ))}
          </div>}
          {placing && <PlacePicker m={m} p={chosen!} onPlace={placeCard} onBack={unpick} />}
          {mine && packOpen && !placing && <div className="place-hint">Os pacotes trazem posições sorteadas — depois de escolher, você decide a vaga no campinho.</div>}
          {!mine && until !== null && (
            <div className="until">{until === 0 ? <>🔔 <b>Você é o próximo!</b></> : <>Sua vez em <b>{until}</b> escolha{until > 1 ? 's' : ''}</>}</div>
          )}
        </section>
        <section className="panel">
          <div className="panel-title">Ordem da rodada {d.round + 1} {d.round < ROUNDS - 1 && <span className="muted small">· 🐍 inverte na próxima</span>}</div>
          <OrderStrip order={order} index={d.turn} managers={game.managers} />
        </section>
        <section className="panel">
          <div className="panel-title">Últimas escolhas</div>
          <div className="log">
            {d.log.length === 0 && <div className="muted">A montagem vai começar…</div>}
            {d.log.slice(0, 8).map((l, i) => (
              <div key={`${d.log.length - i}`}>
                <ManagerAvatar id={l.managerId} name={game.managers[l.managerId]!.name} size={18} />{' '}
                <b>{game.managers[l.managerId]!.human ? 'Você' : game.managers[l.managerId]!.name}</b> pegou <b className="gold">{l.player.name}</b> {l.player.ovr} <span className="log-pos">→ {l.pos}</span>
                {l.left.length > 0 && <span className="muted"> · deixou {l.left.map((o) => o.name).join(', ')}</span>}
              </div>
            ))}
          </div>
        </section>
      </main>
      <TeamPanel
        game={game}
        {...(placing
          ? {
              onSlot: placeCard,
              enabled: (sl) => !sl.player,
              preview: (sl) => ({ ovr: effectiveOvr(chosen!, sl.pos), pen: positionPenalty(chosen!, sl.pos), name: chosen!.name }),
              highlightFor: (id: number) => (id === m.id ? placeOptions(m, chosen!)[0]?.i : undefined),
            }
          : {})}
      />
    </div>
  );
}
