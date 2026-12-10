import type { Club, Player, Pos } from '@cnm/engine';
import { motion } from 'framer-motion';
import { useLayoutEffect, useRef, useState } from 'react';
import { displayName, isElite, isLendaOuro, knownName, photoInfo } from '../lib/photos';
import { Silhouette } from './Silhouette';

interface Props {
  player: Player;
  club: Club;
  /** posição da vaga (mostra ela em destaque e as outras embaixo) */
  pos?: Pos;
  onClick?: () => void;
  state?: 'chosen' | 'dim';
  index?: number;
  flip?: boolean;
}


const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function PlayerCard({ player: p, club, pos, onClick, state, index = 0, flip }: Props) {
  const [photoOk, setPhotoOk] = useState(true);
  // lendas: 90+ carta lendária branca e dourada; até 89 carta roxa e branca (sem camisa do clube no fundo)
  const cls = p.legend ? `legend ${isLendaOuro(p.ovr) ? 'lenda-ouro' : 'lenda-roxa'}` : isElite(p.ovr) ? 'elite' : '';
  const fullName = p.legend ? p.name.replace(/\s*'\d+/, '') : displayName(p.name);
  // nome que não cabe na carta vira só o nome mais conhecido (ex.: Gastón Benavídez → Benavídez)
  const nameRef = useRef<HTMLDivElement>(null);
  const [short, setShort] = useState(false);
  useLayoutEffect(() => {
    setShort(false);
  }, [fullName]);
  useLayoutEffect(() => {
    const el = nameRef.current;
    if (!short && el && el.scrollWidth > el.clientWidth + 1) setShort(true);
  }, [short, fullName]);
  const name = short ? knownName(fullName) : fullName;
  const main = pos ?? p.pos;
  const alt = p.poss.filter((x) => x !== main);
  const info = photoOk ? photoInfo(p) : null;
  const photo = info?.src ?? null;
  const style = { '--c1': club.c1, '--c2': club.c2, '--c3': club.c3, '--ink': club.ink } as React.CSSProperties;
  const ink = club.ink === '#ffffff' ? '' : 'ink-dark';

  const body = (
    <>
      <div className={p.legend ? 'pc-bg lenda-bg' : `pc-bg kit kit-${club.kit}`} />
      <div className="pc-shade" />
      <div className={`pc-photo ${info?.cutout ? 'cutout' : ''}`}>
        <Silhouette />
        {photo && <img src={photo} alt="" loading="lazy" onLoad={(e) => e.currentTarget.classList.add('loaded')} onError={() => setPhotoOk(false)} />}
      </div>
      <div className="pc-info">
        <div className="pc-ovr">{p.ovr}</div>
        <div className="pc-pos">{main}</div>
        {alt.length > 0 && (
          <div className="pc-alt-pos" aria-hidden="true">
            {alt.map((x) => <span key={x}>{x}</span>)}
          </div>
        )}
      </div>
      <div className="pc-plate">
        <div className="pc-name" ref={nameRef} title={short ? fullName : undefined}>{name}</div>
        <div className="pc-sub">{club.name}</div>
      </div>
      <div className="pc-shine" />
      <div className="pc-glare" />
    </>
  );

  // inclinação 3D + reflexo que segue o mouse (só com mouse; respeita "reduzir movimento")
  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || REDUCED) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const el = e.currentTarget.style;
    el.setProperty('--ry', `${(x - 0.5) * 18}deg`);
    el.setProperty('--rx', `${(0.5 - y) * 14}deg`);
    el.setProperty('--gx', `${x * 100}%`);
    el.setProperty('--gy', `${y * 100}%`);
    el.setProperty('--ga', '1');
  };
  const untilt = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget.style;
    for (const k of ['--ry', '--rx', '--gx', '--gy', '--ga']) el.removeProperty(k);
  };

  const aria = `${name}, ${main}${alt.length ? ` (também ${alt.join(', ')})` : ''}, overall ${p.ovr}, ${club.name}${p.legend ? ', lenda' : ''}`;
  return (
    <motion.div
      className={`cardwrap ${state ?? ''}`}
      onPointerMove={tilt}
      onPointerLeave={untilt}
      initial={flip ? { opacity: 0, rotateY: 100, scale: 0.85 } : { opacity: 0, y: 40, rotate: 8, scale: 0.9 }}
      animate={{
        opacity: state === 'dim' ? 0.28 : 1,
        y: state === 'chosen' ? -12 : 0,
        rotate: 0,
        rotateY: 0,
        scale: state === 'chosen' ? 1.06 : state === 'dim' ? 0.92 : 1,
      }}
      transition={{ type: 'spring', stiffness: 260, damping: 22, delay: state ? 0 : index * (flip ? 0.15 : 0.08) }}
    >
      {onClick ? (
        <button type="button" className={`pc ${cls} ${ink} kit-${club.kit}-card click`} style={style} onClick={onClick} aria-label={`Escolher ${aria}`}>
          {body}
        </button>
      ) : (
        <div className={`pc ${cls} ${ink} kit-${club.kit}-card`} style={style} role="img" aria-label={aria}>
          {body}
        </div>
      )}
    </motion.div>
  );
}
