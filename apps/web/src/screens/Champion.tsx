import { HUMAN_ID, topScorers, type Game } from '@cnm/engine';
import { Pitch } from '../components/Pitch';
import { Scorers } from '../components/Scorers';
import { useGame } from '../store/game';

const FATE = { campeao: 'CAMPEÃO 🏆', vice: 'Vice-campeão', semi: 'Eliminado na semifinal', grupos: 'Eliminado na fase de grupos' } as const;

export function shareText(game: Game): string {
  const t = game.tournament!;
  const champ = game.managers[t.champion!]!, vice = game.managers[t.vice!]!;
  const top = topScorers(t)[0];
  const me = game.managers[HUMAN_ID]!;
  const legends = me.slots.filter((s) => s.player?.legend).map((s) => s.player!.name);
  return [
    '🃏 CARTA NA MANGA',
    `🏆 Campeão: ${champ.name}`,
    `🥈 Vice: ${vice.name}`,
    top ? `⚽ Artilheiro: ${top.name} (${game.managers[top.managerId]!.name}) · ${top.goals} gols` : '',
    `🧢 Meu time: ${me.name} (${me.formation}): ${FATE[t.fate[HUMAN_ID] ?? 'grupos']}`,
    `👑 Minha lenda: ${legends.join(', ') || 'nenhuma'}`,
  ].filter(Boolean).join('\n');
}

export function Champion({ game }: { game: Game }) {
  const { reset, toast } = useGame();
  const t = game.tournament!;
  const c = game.managers[t.champion!]!;
  const top = topScorers(t, 1)[0];
  const share = async () => {
    const text = shareText(game);
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast('Copiado! Cola no grupo 😎', 'ok');
      }
    } catch {
      /* usuário cancelou */
    }
  };
  return (
    <>
      <section className="champ">
        <div className="trophy" aria-hidden="true">🏆</div>
        <div className="muted">{c.human ? 'É CAMPEÃÃÃO! 🎉' : 'O campeão é'}</div>
        <h1 data-testid="champion">{c.name}</h1>
        <div className="muted">
          Vice: {game.managers[t.vice!]!.name} · Sua campanha: <b className="gold">{FATE[t.fate[HUMAN_ID] ?? 'grupos']}</b>
        </div>
        <div className="spacer" />
        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn big" onClick={share}>📋 Compartilhar resultado</button>
          <button type="button" className="btn ghost big" onClick={reset}>Jogar de novo</button>
        </div>
      </section>
      <div className="grid2">
        <section className="panel">
          <h3>Time campeão · {c.formation}</h3>
          <div className="spacer" />
          <Pitch manager={c} catalog={game.catalog} />
        </section>
        <section className="panel">
          <h3>Artilharia</h3>
          {top && (
            <p className="golden">👟 <b>Chuteira de Ouro:</b> {top.name} ({game.managers[top.managerId]!.name}) · {top.goals} gols</p>
          )}
          <Scorers game={game} limit={10} final />
        </section>
      </div>
    </>
  );
}
