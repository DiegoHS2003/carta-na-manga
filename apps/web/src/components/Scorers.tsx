import { HUMAN_ID, scorerRanking, type Game, type Player } from '@cnm/engine';
import { useState } from 'react';
import { displayName, photoOf } from '../lib/photos';
import { Silhouette } from './Silhouette';

function Avatar({ player, c1, c2 }: { player: Player | undefined; c1: string; c2: string }) {
  const [ok, setOk] = useState(true);
  const src = player && ok ? photoOf(player) : null;
  return (
    <span className="sc-avatar" style={{ '--c1': c1, '--c2': c2 } as React.CSSProperties} aria-hidden="true">
      <Silhouette />
      {src && <img src={src} alt="" loading="lazy" onError={() => setOk(false)} />}
    </span>
  );
}

interface Props {
  game: Game;
  limit?: number;
  /** destaca o 1º colocado como Chuteira de Ouro (tela final) */
  final?: boolean;
}

/** Artilharia do campeonato: posição, foto, jogador, time e gols. */
export function Scorers({ game, limit = 10, final }: Props) {
  const t = game.tournament;
  const rows = t ? scorerRanking(t, limit) : [];
  if (rows.length === 0) return <p className="empty-hint">Ninguém marcou ainda. O primeiro gol abre a artilharia ⚽</p>;
  return (
    <ol className="scorers" aria-label="Artilharia">
      {rows.map((s) => {
        const team = game.managers[s.managerId]!;
        const player = s.playerId !== null ? game.catalog.byId.get(s.playerId) : undefined;
        const club = player ? game.catalog.clubs[player.club] : undefined;
        const leader = s.rank === 1;
        return (
          <li key={`${s.playerId}-${s.managerId}`} className={`sc-row ${leader ? 'leader' : ''} ${s.managerId === HUMAN_ID ? 'me' : ''}`}>
            <span className="sc-rank">{leader && final ? '👟' : `${s.rank}º`}</span>
            <Avatar player={player} c1={club?.c1 ?? '#555'} c2={club?.c2 ?? '#999'} />
            <span className="sc-name">
              <b>{displayName(s.name)}</b>
              <small>
                {team.human ? 'Seu time' : team.name}
                {club && <> · {club.name}</>}
              </small>
            </span>
            <span className="sc-goals" aria-label={`${s.goals} gols`}>
              {s.goals}
              <small>{s.goals === 1 ? 'gol' : 'gols'}</small>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
