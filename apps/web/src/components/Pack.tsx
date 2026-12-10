import type { Player } from '@cnm/engine';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { HUMAN_SPEED, PACK_AUTO_MS } from '../lib/config';
import { LogoMark } from './Logo';

interface Props {
  offer: Player[];
  /** você abre (clicável) ou é um bot abrindo */
  mine: boolean;
  onOpen?: () => void;
}

/** Pacote fechado da vez — todos iguais: só abrindo pra saber quem vem. */
export function Pack({ offer, mine, onOpen }: Props) {
  const [left, setLeft] = useState(Math.round(PACK_AUTO_MS / 1000));
  useEffect(() => {
    if (!mine) return;
    const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), Math.max(1, 1000 * HUMAN_SPEED));
    return () => clearInterval(t);
  }, [mine]);

  const pack = (
    <motion.div
      className="pack"
      initial={{ scale: 0.6, opacity: 0, rotate: -6 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
    >
      <div className="pack-stack" aria-hidden="true"><i /><i /><i /></div>
      <div className="pack-face">
        <div className="pack-tear" aria-hidden="true" />
        <LogoMark size={64} />
        <div className="pack-title">CARTA NA<br /><b>MANGA</b></div>
        <div className="pack-count">{offer.length} cartas</div>
      </div>
    </motion.div>
  );

  return (
    <div className="pack-zone">
      {mine ? (
        <button type="button" className="pack-btn" onClick={onOpen} aria-label="Abrir pacote">
          {pack}
          <span className="pack-cta">👆 Toque para abrir o pacote</span>
        </button>
      ) : (
        <div className="pack-btn bot">
          {pack}
          <span className="pack-cta muted">Abrindo o pacote…</span>
        </div>
      )}
      {mine && left > 0 && <div className="small muted">abre sozinho em {left}s</div>}
    </div>
  );
}
