import { motion } from 'framer-motion';
import { LogoMark } from './Logo';

/**
 * Arte da tela inicial: um leque de cartas VIRADAS (só o verso), sem revelar
 * nenhum jogador nem overall. A do meio tem um "?" brilhando: quem será?
 */
const POSE = [
  { x: -205, y: 50, r: -22, s: 0.8, z: 1, d: 0.1 },
  { x: 205, y: 50, r: 22, s: 0.8, z: 1, d: 0.2 },
  { x: -112, y: 18, r: -11, s: 0.9, z: 2, d: 0.3 },
  { x: 112, y: 18, r: 11, s: 0.9, z: 2, d: 0.4 },
  { x: 0, y: -8, r: 0, s: 1.06, z: 3, d: 0.55 },
];

function CardBack({ hero }: { hero?: boolean }) {
  return (
    <div className={`cb ${hero ? 'cb-hero' : ''}`}>
      <div className="cb-pattern" />
      <div className="cb-frame" />
      <div className="cb-center">
        {hero ? <span className="cb-q">?</span> : <LogoMark size={64} />}
      </div>
      <div className="cb-shine" />
    </div>
  );
}

export function HeroCards() {
  return (
    <div className="hero-cards" aria-hidden="true">
      <div className="hc-spot" />
      <div className="hc-floor" />
      {POSE.map((k, i) => (
        <motion.div
          key={i}
          className={`hc-item ${i < 2 ? 'hc-outer' : ''}`}
          style={{ zIndex: k.z }}
          initial={{ opacity: 0, x: 0, y: 140, rotate: 0, scale: 0.6 }}
          animate={{ opacity: 1, x: k.x, y: k.y, rotate: k.r, scale: k.s }}
          transition={{ type: 'spring', stiffness: 110, damping: 15, delay: k.d }}
        >
          <div className="hc-float" style={{ animationDelay: `${i * -1.3}s` }}>
            <CardBack hero={i === POSE.length - 1} />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
