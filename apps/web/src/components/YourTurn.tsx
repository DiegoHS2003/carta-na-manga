import { currentManagerId, HUMAN_ID } from '@cnm/engine';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useGame, useGameData } from '../store/game';

/** Aviso grande quando chega a sua vez (montagem ou lendas), com vibração leve no celular. */
export function YourTurn() {
  const game = useGameData();
  const screen = useGame((s) => s.screen);
  let key: string | null = null;
  if (game && screen === 'draft' && !game.draft.done && currentManagerId(game.draft) === HUMAN_ID) key = `d-${game.draft.log.length}`;
  if (game && screen === 'legends' && game.legends?.turn?.managerId === HUMAN_ID && game.legends.turn.stage === 'pos') key = `l-${game.legends.index}`;
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    setShown(key);
    try { navigator.vibrate?.(60); } catch { /* sem suporte */ }
    const t = setTimeout(() => setShown(null), 1800);
    return () => clearTimeout(t);
  }, [key]);
  return (
    <AnimatePresence>
      {shown && (
        <motion.div key={shown} className="your-turn" role="status" initial={{ y: -60, opacity: 0, x: '-50%' }} animate={{ y: 0, opacity: 1, x: '-50%' }} exit={{ y: -60, opacity: 0, x: '-50%' }} transition={{ type: 'spring', stiffness: 380, damping: 26 }}>
          🔔 Sua vez!
        </motion.div>
      )}
    </AnimatePresence>
  );
}
