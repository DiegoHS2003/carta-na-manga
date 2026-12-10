import { positionsOf, POS_NAME, replaceableSlots, type Game, type LegendResult, type Manager } from '@cnm/engine';
import { OrderStrip } from '../components/OrderStrip';
import { PlayerCard } from '../components/PlayerCard';
import { TeamPanel } from '../components/TeamPanel';
import { shortName } from '../lib/photos';
import { useGame } from '../store/game';

function resultText(game: Game, r: LegendResult): string {
  const who = game.managers[r.managerId]!.human ? 'Você' : game.managers[r.managerId]!.name;
  if (!r.legend) return `${who} não encontrou lendas disponíveis para ${POS_NAME[r.pos]}.`;
  const tag = r.delta >= 8 ? '🔥 Apostou e acertou!' : r.delta >= 0 ? '👍 Valeu a pena.' : '😬 Deu ruim…';
  return `${tag} ${who} colocou ${r.legend.name} (${r.legend.ovr}) no lugar de ${r.replaced?.name} (${r.replaced?.ovr}) · ${r.delta >= 0 ? '+' : ''}${r.delta}`;
}

export function Legends({ game }: { game: Game }) {
  const { fast, toggleFast, legendPosition, legendPick, legendOut, startTournament } = useGame();
  const L = game.legends!;
  const t = L.turn;
  const m = t ? (game.managers[t.managerId] as Manager) : null;
  const mine = !!m?.human;
  const myIndex = L.order.indexOf(0);
  const until = myIndex - L.index;

  return (
    <>
      <div className="phase-title">
        <div className="kicker">Fase das Lendas</div>
        <h1>APOSTE NUMA <b>LENDA</b></h1>
      </div>
      <div className="layout">
        <main>
          {L.done && (
            <section className="panel center">
              <h2>Elencos fechados!</h2>
              <p className="muted">Agora é bola rolando. Você ainda pode ajustar a escalação antes de cada jogo.</p>
              <button type="button" className="btn big" onClick={startTournament}>Começar o campeonato 🏆</button>
            </section>
          )}
          {t && m && (
            <section className={`panel stage ${mine ? 'myturn' : ''}`} aria-live="polite">
              <div className="turn-head">
                <div>
                  <div className="kicker">Vez {L.index + 1} de {L.order.length} · do mais fraco ao mais forte</div>
                  <h2>
                    {mine ? <span className="gold">Sua vez!</span> : <>Vez de <span className="gold">{m.name}</span></>}
                    {t.pos && ` · ${POS_NAME[t.pos]}`}
                  </h2>
                </div>
                {!mine && <button type="button" className="btn ghost sm" onClick={toggleFast}>{fast ? '🐢 Normal' : '⏩ Acelerar bots'}</button>}
              </div>
              {t.stage === 'pos' && mine && (
                <>
                  <p className="muted">Em qual posição você quer apostar? Vão aparecer 3 lendas dela e você fica com uma. Pode vir craque… ou folclórico.</p>
                  <div className="posgrid">
                    {positionsOf(m).map((p) => (
                      <button key={p} type="button" className="posbtn" onClick={() => legendPosition(p)} aria-label={`Apostar em ${POS_NAME[p]}`}>
                        <b>{p} <small>{POS_NAME[p]}</small></b>
                        <span>{m.slots.filter((s) => s.pos === p).map((s) => `${shortName(s.player!.name)} ${s.player!.ovr}`).join(' · ')}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {t.stage === 'pos' && !mine && <div className="status"><span className="dots">Escolhendo a posição</span></div>}
              {t.stage !== 'pos' && t.options.length > 0 && (
                <div className="cards">
                  {t.options.map((p, k) => (
                    <PlayerCard
                      key={p.id}
                      player={p}
                      club={game.catalog.clubs[p.club]!}
                      {...(t.pos ? { pos: t.pos } : {})}
                      index={k}
                      flip
                      {...(t.chosen !== null ? { state: k === t.chosen ? 'chosen' : 'dim' } : {})}
                      {...(mine && t.stage === 'cards' ? { onClick: () => legendPick(k) } : {})}
                    />
                  ))}
                </div>
              )}
              {t.stage === 'cards' && (mine
                ? <p className="center muted">Escolha sua lenda. Ela entra no lugar de um jogador seu de {POS_NAME[t.pos!].toLowerCase()}.</p>
                : <div className="status center"><span className="dots">Decidindo</span></div>)}
              {t.stage === 'out' && mine && (
                <p className="center"><b>Quem sai</b> para entrar <b className="gold">{t.options[t.chosen!]!.name}</b>? Clique no seu time ao lado →</p>
              )}
              {t.stage === 'done' && t.result && (
                <div className={`result ${t.result.delta >= 0 ? 'good' : 'bad'}`}>{resultText(game, t.result)}</div>
              )}
              {!mine && until > 0 && <div className="until">Sua vez em <b>{until}</b>. Fique de olho nas apostas dos rivais 👀</div>}
            </section>
          )}
          <section className="panel">
            <div className="panel-title">Ordem</div>
            <OrderStrip order={L.order} index={L.done ? L.order.length : L.index} managers={game.managers} />
          </section>
          <section className="panel">
            <div className="panel-title">Apostas</div>
            <div className="log">
              {L.log.length === 0 && <div className="muted">Aguardando…</div>}
              {L.log.map((r, i) => <div key={L.log.length - i}>{resultText(game, r)}</div>)}
            </div>
          </section>
        </main>
        <TeamPanel
          game={game}
          editable={!(t?.stage === 'out' && mine)}
          {...(t?.stage === 'out' && mine
            ? { onSlot: legendOut, enabled: (_s: unknown, i: number) => replaceableSlots(L, m!).includes(i) }
            : {})}
        />
      </div>
    </>
  );
}
