import { effectiveOvr, positionPenalty, type Club, type Slot } from '@cnm/engine';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { isElite, photoInfo, shortName } from '../lib/photos';
import { Silhouette } from './Silhouette';

interface Props {
  slot: Slot;
  club?: Club;
  highlight?: boolean;
  mark?: string;
  disabled?: boolean;
  onClick?: () => void;
  /** vaga vazia: prévia de como a carta escolhida ficaria aqui */
  preview?: { ovr: number; pen: number; name: string };
}

export function MiniCard({ slot, club, highlight, mark, disabled, onClick, preview }: Props) {
  const [photoOk, setPhotoOk] = useState(true);
  const p = slot.player;
  if (!p || !club) {
    if (onClick && !disabled && preview) {
      const tone = preview.pen === 0 ? 'ok' : preview.pen <= 4 ? 'warn' : 'bad';
      const label = `Colocar ${preview.name} de ${slot.pos}: overall ${preview.ovr}${preview.pen ? ` (fora de posição, −${preview.pen})` : ''}`;
      return (
        <button type="button" className={`mini empty place ${tone} ${highlight ? 'hl' : ''}`} onClick={onClick} aria-label={label} title={label}>
          <b>{preview.ovr}</b>
          <span>{slot.pos}</span>
          {preview.pen > 0 && <i>−{preview.pen}</i>}
        </button>
      );
    }
    if (onClick && !disabled) {
      return (
        <button type="button" className={`mini empty click ${mark ?? ''}`} onClick={onClick} aria-label={`Mover para a vaga de ${slot.pos} (vazia)`} title={`Mover para ${slot.pos}`}>
          <span>{slot.pos}</span>
        </button>
      );
    }
    return (
      <div className={`mini empty ${highlight ? 'hl' : ''}`} aria-label={`Vaga de ${slot.pos} vazia`}>
        <span>{slot.pos}</span>
      </div>
    );
  }
  const cls = `${p.legend ? 'legend' : ''} ${isElite(p.ovr) ? 'elite' : ''}`;
  const pen = positionPenalty(p, slot.pos);
  const ovr = effectiveOvr(p, slot.pos);
  const info = photoOk ? photoInfo(p) : null;
  const photo = info?.src ?? null;
  const classes = `mini ${cls} ${club.ink === '#ffffff' ? '' : 'ink-dark'} ${highlight ? 'hl' : ''} ${mark ?? ''} ${onClick && !disabled ? 'click' : ''} ${disabled ? 'off' : ''} ${pen ? 'outpos' : ''}`;
  const style = { '--c1': club.c1, '--c2': club.c2, '--c3': club.c3, '--ink': club.ink } as React.CSSProperties;
  const label = `${p.name} — ${slot.pos}, overall ${ovr}${pen ? ` (fora de posição, −${pen}; normal ${p.ovr})` : ''}, ${club.name}. Joga de ${p.poss.join(', ')}`;
  const inner = (
    <>
      <div className={`mini-bg kit kit-${club.kit}`} aria-hidden="true" />
      <div className={`mini-ph ${info?.cutout ? 'cutout' : ''} ${info?.own ? 'own' : ''}`}>
        <Silhouette />
        {photo && <img src={photo} alt="" loading="lazy" onLoad={(e) => e.currentTarget.classList.add('loaded')} onError={() => setPhotoOk(false)} />}
      </div>
      <div className="mini-o">{ovr}</div>
      {pen > 0 && <div className="mini-pen" aria-hidden="true">−{pen}</div>}
      <div className="mini-pos">{slot.pos}</div>
      <div className="mini-n">{shortName(p.name)}</div>
    </>
  );
  return (
    <motion.div layoutId={`player-${p.id}`} transition={{ type: 'spring', stiffness: 300, damping: 28 }}>
      {onClick && !disabled ? (
        <button type="button" className={classes} style={style} onClick={onClick} title={label} aria-label={label}>
          {inner}
        </button>
      ) : (
        <div className={classes} style={style} title={label} aria-label={label}>
          {inner}
        </div>
      )}
    </motion.div>
  );
}
