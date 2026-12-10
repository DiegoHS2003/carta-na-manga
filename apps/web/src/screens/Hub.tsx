import { currentStage, ratings, HUMAN_ID, sideOf, standings, type Game, type Manager, type Match, type Stage } from '@cnm/engine';
import { EditTip, OutOfPositionWarning, swapMark } from '../components/LineupEdit';
import { ManagerAvatar } from '../components/ManagerAvatar';
import { Pitch } from '../components/Pitch';
import { Scorers } from '../components/Scorers';
import { TeamStats } from '../components/TeamStats';
import { useGame } from '../store/game';

export function MatchLine({ game, match, live }: { game: Game; match: Match; live?: { h: number; a: number } }) {
  const H = game.managers[match.home] as Manager, A = game.managers[match.away] as Manager;
  const mine = sideOf(match, HUMAN_ID) !== null;
  const sc = live ?? (match.done ? { h: match.gh, a: match.ga } : null);
  return (
    <div className={`match ${mine ? 'me' : ''}`}>
      <span className="tm r">{H.name} <ManagerAvatar id={H.id} name={H.name} /></span>
      <span>
        <div className="sc">{sc ? `${sc.h} × ${sc.a}` : 'vs'}</div>
        {match.pens && <div className="small muted center">pên. {match.pens.h}×{match.pens.a}</div>}
      </span>
      <span className="tm"><ManagerAvatar id={A.id} name={A.name} /> {A.name}</span>
    </div>
  );
}

function NextMatch({ game, match }: { game: Game; match: Match }) {
  const H = game.managers[match.home] as Manager, A = game.managers[match.away] as Manager;
  const rh = ratings(H), ra = ratings(A);
  const bar = (a: number, b: number, lbl: string) => (
    <div className="cmp">
      <span className="lbl">{lbl}</span>
      <span>{Math.round(a)}</span>
      <span className="bars"><i style={{ flex: a }} /><i style={{ flex: b }} /></span>
      <span>{Math.round(b)}</span>
    </div>
  );
  return (
    <div className="next-match" aria-label="Seu próximo jogo">
      <div className="side"><ManagerAvatar id={H.id} name={H.name} size={40} /><b>{H.name}</b></div>
      <div className="vs">VS</div>
      <div className="side"><ManagerAvatar id={A.id} name={A.name} size={40} /><b>{A.name}</b></div>
      <div style={{ gridColumn: '1 / -1' }}>
        {bar(rh.ovr, ra.ovr, 'Geral')}
        {bar(rh.att, ra.att, 'Ataque')}
        {bar(rh.def, ra.def, 'Defesa')}
      </div>
    </div>
  );
}

function GroupTable({ game, g }: { game: Game; g: 'A' | 'B' }) {
  const t = game.tournament!;
  return (
    <div className="panel">
      <h3>{t.groups.B.length ? `Grupo ${g}` : 'Classificação · os 2 primeiros fazem a final'}</h3>
      <table>
        <thead><tr><th>#</th><th style={{ textAlign: 'left' }}>Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th></tr></thead>
        <tbody>
          {standings(t, g, game.managers).map((id, k) => {
            const r = t.table[id]!;
            return (
              <tr key={id} className={`${id === HUMAN_ID ? 'me' : ''} ${k < 2 ? 'q' : ''}`}>
                <td>{k + 1}</td><td className="t"><ManagerAvatar id={id} name={game.managers[id]!.name} size={18} /> {game.managers[id]!.name}</td><td><b>{r.p}</b></td>
                <td>{r.j}</td><td>{r.v}</td><td>{r.e}</td><td>{r.d}</td><td>{r.gp - r.gc}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function MyTeam({ game }: { game: Game }) {
  const { edit, editSlot } = useGame();
  const m = game.managers[HUMAN_ID] as Manager;
  const legends = m.slots.filter((s) => s.player?.legend).map((s) => s.player!.name);
  const sel = edit?.sel ?? null;
  return (
    <aside className="panel" aria-label="Meu time">
      <div className="team-head">
        <div>
          <h3>{m.name}</h3>
          <div className="small muted">{m.formation} · 👑 {legends.join(', ') || 'sem lenda'}</div>
        </div>
      </div>
      <EditTip manager={m} />
      <Pitch manager={m} catalog={game.catalog} onSlot={editSlot} highlight={sel ?? -1} mark={(_s, i) => swapMark(m, sel, i)} />
      <OutOfPositionWarning manager={m} />
      <TeamStats manager={m} catalog={game.catalog} />
    </aside>
  );
}

export function Hub({ game }: { game: Game }) {
  const goLive = useGame((s) => s.goLive);
  const t = game.tournament!;
  const st = currentStage(t) as Stage;
  const myMatch = st.matches.find((x) => sideOf(x, HUMAN_ID) !== null);
  const inGame = !!myMatch;
  const last = t.stages[t.stageIndex - 1];
  return (
    <div className="layout">
      <main>
        <section className="panel">
          <h2>{st.label}</h2>
          <div className="spacer" />
          {myMatch && (
            <>
              <div className="panel-title">⚽ Seu próximo jogo</div>
              <NextMatch game={game} match={myMatch} />
              <div className="panel-title">Todos os jogos da rodada</div>
            </>
          )}
          {st.matches.map((x) => <MatchLine key={x.id} game={game} match={x} />)}
          <div className="spacer" />
          <button type="button" className="btn big" onClick={goLive}>{inGame ? 'Ir pro jogo ⚽' : 'Assistir rodada ▶'}</button>
          {!inGame && <p className="small muted">Você foi eliminado. Pode assistir até o fim.</p>}
        </section>
        {!st.knockout && (
          <div className={`groups ${t.groups.B.length ? '' : 'single'}`}>
            <GroupTable game={game} g="A" />
            {t.groups.B.length > 0 && <GroupTable game={game} g="B" />}
          </div>
        )}
        <section className="panel">
          <div className="panel-title">⚽ Artilharia do campeonato</div>
          <Scorers game={game} />
        </section>
        {last && (
          <section className="panel">
            <div className="panel-title">Últimos resultados · {last.label}</div>
            {last.matches.map((x) => <MatchLine key={x.id} game={game} match={x} />)}
          </section>
        )}
      </main>
      <MyTeam game={game} />
    </div>
  );
}
