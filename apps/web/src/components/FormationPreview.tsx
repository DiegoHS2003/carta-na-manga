import { createManager, POS_NAME, type FormationId } from '@cnm/engine';
import { motion } from 'framer-motion';

export const FORMATION_INFO: Record<FormationId, string> = {
  '4-3-3': 'Ofensivo: dois pontas abertos e um centroavante.',
  '4-2-3-1': 'Equilibrado: dois volantes e um meia armando para o centroavante.',
  '4-4-2': 'Clássico: dois atacantes e pontas pelos lados do meio.',
  '3-5-2': 'Três zagueiros, laterais avançados como alas e dois atacantes.',
};

/** Campinho com as 11 posições da formação escolhida (tela inicial). */
export function FormationPreview({ formation }: { formation: FormationId }) {
  const m = createManager(0, '', true, formation);
  const rows: number[][] = [];
  m.slots.forEach((s, i) => { (rows[s.row] ??= [])[s.col] = i; });
  return (
    <div className="formation-preview" aria-label={`Formação ${formation} no campo`}>
      <div className="pitch fp-pitch">
        <svg className="pitch-lines" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
          <rect x="3" y="3" width="94" height="134" rx="1" />
          <line x1="3" y1="70" x2="97" y2="70" />
          <ellipse cx="50" cy="70" rx="13" ry="9" />
          <rect x="25" y="3" width="50" height="18" />
          <rect x="25" y="119" width="50" height="18" />
        </svg>
        {rows.map((r, ri) => (
          <div className="prow" key={ri}>
            {r.map((i) => {
              const pos = m.slots[i]!.pos;
              return (
                <motion.span key={`${pos}-${i}`} layoutId={`fp-${i}`} className={`fp-dot pos-${pos}`} title={POS_NAME[pos]} transition={{ type: 'spring', stiffness: 320, damping: 26 }}>
                  {pos}
                </motion.span>
              );
            })}
          </div>
        ))}
      </div>
      <p className="fp-info"><b>{formation}</b> · {FORMATION_INFO[formation]}</p>
    </div>
  );
}
