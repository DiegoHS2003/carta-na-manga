import type { Club } from '@cnm/engine';
import { motion } from 'framer-motion';
import { useId, useState } from 'react';
import escudos from '../data/escudos.json';

const ESCUDOS = escudos as Record<string, { arquivo: string }>;

/** Escudo oficial (marca do clube) se existir em public/escudos; senão, o brasão estilizado. */
export function ClubCrest({ club, size = 64 }: { club: Club; size?: number }) {
  const [ok, setOk] = useState(true);
  const f = ESCUDOS[club.id];
  if (!f || !ok) return <ClubShield club={club} size={size} />;
  return (
    <span className="crest" style={{ width: size, height: size * 1.1 }}>
      <img src={`${import.meta.env.BASE_URL}escudos/${f.arquivo}`} alt={club.name} loading="lazy" onError={() => setOk(false)} />
    </span>
  );
}

const SHIELD = 'M50 4 L92 16 V50 C92 77 73 94 50 106 C27 94 8 77 8 50 V16 Z';

/** Preenchimento do escudo no padrão da camisa do clube (mesmos "uniformes" das cartas). */
function KitFill({ club, id }: { club: Club; id: string }) {
  const { c1, c2, c3 } = club;
  switch (club.kit) {
    case 'aros':
      return <pattern id={id} width="100" height="16" patternUnits="userSpaceOnUse"><rect width="100" height="8" fill={c1} /><rect y="8" width="100" height="8" fill={c2} /></pattern>;
    case 'listras':
      return <pattern id={id} width="20" height="110" patternUnits="userSpaceOnUse"><rect width="10" height="110" fill={c1} /><rect x="10" width="10" height="110" fill={c2} /></pattern>;
    case 'listras-finas':
      return <pattern id={id} width="12" height="110" patternUnits="userSpaceOnUse"><rect width="6" height="110" fill={c1} /><rect x="6" width="6" height="110" fill={c2} /></pattern>;
    case 'tricolor':
      return <pattern id={id} width="21" height="110" patternUnits="userSpaceOnUse"><rect width="9" height="110" fill={c1} /><rect x="9" width="1.5" height="110" fill={c3} /><rect x="10.5" width="9" height="110" fill={c2} /><rect x="19.5" width="1.5" height="110" fill={c3} /></pattern>;
    case 'faixa':
      return <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset=".38" stopColor={c1} /><stop offset=".38" stopColor={c2} /><stop offset=".58" stopColor={c2} /><stop offset=".58" stopColor={c1} /></linearGradient>;
    case 'faixa-h':
      return <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset=".34" stopColor={c1} /><stop offset=".34" stopColor={c2} /><stop offset=".44" stopColor={c2} /><stop offset=".44" stopColor={c3} /><stop offset=".52" stopColor={c3} /><stop offset=".52" stopColor={c1} /></linearGradient>;
    default:
      return <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c1} stopOpacity=".78" /></linearGradient>;
  }
}

/** Escudo estilizado (arte original, não é o escudo oficial): cores da camisa + sigla. */
export function ClubShield({ club, size = 64 }: { club: Club; size?: number }) {
  const uid = useId().replace(/:/g, '');
  const fill = `k${uid}`, clip = `c${uid}`;
  const light = club.ink !== '#ffffff';
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 100 110" role="img" aria-label={club.name}>
      <defs>
        <KitFill club={club} id={fill} />
        <clipPath id={clip}><path d={SHIELD} /></clipPath>
        <linearGradient id={`s${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={SHIELD} fill={`url(#${fill})`} />
      <g clipPath={`url(#${clip})`}>
        <path d="M0 0 H100 V48 L0 66 Z" fill={`url(#s${uid})`} />
        <rect x="16" y="44" width="68" height="24" rx="5" fill={light ? 'rgba(10,20,14,.82)' : 'rgba(255,255,255,.92)'} />
      </g>
      <path d={SHIELD} fill="none" stroke="#ffd24a" strokeWidth="4.5" />
      <path d={SHIELD} fill="none" stroke="#6b4a00" strokeOpacity=".35" strokeWidth="1" transform="translate(50 55) scale(.9) translate(-50 -55)" />
      <text x="50" y="62.5" textAnchor="middle" fontFamily="Bebas Neue, Impact, sans-serif" fontSize="22" letterSpacing="1" fill={light ? '#ffffff' : '#0b1a10'}>
        {club.id}
      </text>
      <path d="M50 77 l2.4 4.9 5.4.8 -3.9 3.8 .9 5.4 -4.8-2.6 -4.8 2.6 .9-5.4 -3.9-3.8 5.4-.8z" fill="#ffd24a" stroke="#6b4a00" strokeWidth=".6" />
    </svg>
  );
}

/** Arte da tela inicial: os 20 clubes da Série A 2026. */
export function ClubShieldsArt({ clubs }: { clubs: Club[] }) {
  return (
    <div className="shields-art">
      <div className="shields-title"><span>Série A 2026</span><b>20 clubes</b></div>
      <div className="shields-grid">
        {clubs.map((c, i) => (
          <motion.div
            key={c.id}
            className="shield-item"
            title={c.name}
            initial={{ opacity: 0, y: 18, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.03 * i, type: 'spring', stiffness: 260, damping: 18 }}
          >
            <ClubCrest club={c} size={70} />
            <span>{c.name}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
