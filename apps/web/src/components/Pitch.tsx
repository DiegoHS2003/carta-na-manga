import type { Catalog, Manager, Slot } from '@cnm/engine';
import { LayoutGroup } from 'framer-motion';
import { MiniCard } from './MiniCard';

interface Props {
  manager: Manager;
  catalog: Catalog;
  highlight?: number;
  onSlot?: (index: number) => void;
  /** se definido, só esses slots ficam clicáveis */
  enabled?: (slot: Slot, index: number) => boolean;
  mark?: (slot: Slot, index: number) => string;
  /** prévia nas vagas vazias (montagem: onde colocar a carta escolhida) */
  preview?: (slot: Slot, index: number) => { ovr: number; pen: number; name: string } | undefined;
}

export function Pitch({ manager, catalog, highlight, onSlot, enabled, mark, preview }: Props) {
  const rows: number[][] = [];
  manager.slots.forEach((s, i) => {
    (rows[s.row] ??= [])[s.col] = i;
  });
  return (
    <LayoutGroup id={`pitch-${manager.id}`}>
      <div className="pitch" data-testid="pitch">
        <svg className="pitch-lines" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
          <rect x="3" y="3" width="94" height="134" rx="1" />
          <line x1="3" y1="70" x2="97" y2="70" />
          <ellipse cx="50" cy="70" rx="13" ry="9" />
          <rect x="25" y="3" width="50" height="18" />
          <rect x="38" y="3" width="24" height="7" />
          <rect x="25" y="119" width="50" height="18" />
          <rect x="38" y="130" width="24" height="7" />
        </svg>
        {rows.map((r, ri) => (
          <div className="prow" key={ri}>
            {r.map((i) => {
              const s = manager.slots[i] as Slot;
              const can = !!onSlot && (!enabled || enabled(s, i));
              const pv = can && !s.player ? preview?.(s, i) : undefined;
              return (
                <MiniCard
                  key={`${i}-${s.player?.id ?? 'x'}`}
                  slot={s}
                  {...(s.player ? { club: catalog.clubs[s.player.club] } : {})}
                  highlight={highlight === i}
                  mark={mark?.(s, i) ?? ''}
                  disabled={!!onSlot && !can}
                  {...(can ? { onClick: () => onSlot?.(i) } : {})}
                  {...(pv ? { preview: pv } : {})}
                />
              );
            })}
          </div>
        ))}
      </div>
    </LayoutGroup>
  );
}
