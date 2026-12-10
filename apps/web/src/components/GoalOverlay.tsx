import { HUMAN_ID, type Game, type Match, type MatchEvent } from '@cnm/engine';
import { AnimatePresence, motion } from 'framer-motion';
import { PlayerCard } from './PlayerCard';

interface Props {
  game: Game;
  match: Match;
  goal: MatchEvent | null;
  /** placar já contando este gol */
  score: { h: number; a: number };
  onSkip: () => void;
}

const CONFETTI = Array.from({ length: 28 }, (_, i) => i);

/** Comemoração: "GOOOL!" + a carta de quem marcou, nas cores do clube. */
export function GoalOverlay({ game, match, goal, score, onSkip }: Props) {
  const team = goal ? game.managers[goal.managerId] : undefined;
  const player = team?.slots.find((s) => s.player?.id === goal?.playerId)?.player ?? null;
  const club = player ? game.catalog.clubs[player.club] : undefined;
  const mine = goal?.managerId === HUMAN_ID;
  const againstMe = !mine && (match.home === HUMAN_ID || match.away === HUMAN_ID);
  const H = game.managers[match.home]!, A = game.managers[match.away]!;

  return (
    <AnimatePresence>
      {goal && team && (
        <motion.div
          key={`${goal.min}-${goal.playerId}-${goal.managerId}`}
          className={`goal-overlay ${mine ? 'mine' : againstMe ? 'against' : ''}`}
          role="alert"
          aria-label={`Gol de ${goal.player} aos ${goal.min} minutos para ${team.name}`}
          onClick={onSkip}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={{ '--c1': club?.c1 ?? '#ffc83d', '--c2': club?.c2 ?? '#2bea8a' } as React.CSSProperties}
        >
          <div className="goal-rays" aria-hidden="true" />
          <div className="confetti" aria-hidden="true">
            {CONFETTI.map((i) => (
              <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.12}s`, ['--r' as string]: `${(i * 53) % 360}deg` }} className={`c${i % 3}`} />
            ))}
          </div>
          <motion.h2
            className="goal-title"
            initial={{ scale: 0.3, rotate: -10, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 14 }}
          >
            {againstMe ? 'GOL DELES…' : 'GOOOOL!'}
          </motion.h2>
          {player && club && (
            <div className="goal-card" data-testid="goal-card">
              <PlayerCard player={player} club={club} flip />
            </div>
          )}
          <motion.div className="goal-info" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35 }}>
            <b>{goal.min}'</b> {goal.player} · {team.name}
          </motion.div>
          <motion.div className="goal-score" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}>
            {H.name} <b>{score.h} × {score.a}</b> {A.name}
          </motion.div>
          <div className="goal-skip">toque para continuar</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
