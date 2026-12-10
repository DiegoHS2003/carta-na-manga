import type { Game, Slot } from '@cnm/engine';
import { useGame } from '../store/game';
import { EditTip, OutOfPositionWarning, swapMark } from './LineupEdit';
import { ManagerAvatar } from './ManagerAvatar';
import { Pitch } from './Pitch';
import { TeamStats } from './TeamStats';

interface Props {
  game: Game;
  highlightFor?: (managerId: number) => number | undefined;
  /** clique numa vaga com propósito específico (ex.: escolher quem sai para a lenda) — tem prioridade sobre o ajuste */
  onSlot?: (index: number) => void;
  enabled?: (slot: Slot, index: number) => boolean;
  /** permite ajustar a escalação no "Meu time" */
  editable?: boolean;
  preview?: React.ComponentProps<typeof Pitch>['preview'];
}

/** Painel lateral com abas para ver o time de qualquer técnico; no seu time dá pra ajustar a escalação. */
export function TeamPanel({ game, highlightFor, onSlot, enabled, editable = true, preview }: Props) {
  const viewId = useGame((s) => s.viewId);
  const viewTeam = useGame((s) => s.viewTeam);
  const edit = useGame((s) => s.edit);
  const editSlot = useGame((s) => s.editSlot);
  const v = game.managers[viewId] ?? game.managers[0]!;
  // ajuste sempre ligado no seu time (sem botão): clique num jogador e depois no destino
  const editing = editable && v.human && !onSlot && v.slots.some((s) => s.player);
  const sel = edit?.sel ?? null;
  const hl = editing ? (sel ?? -1) : highlightFor?.(v.id);

  let pitchProps: Partial<React.ComponentProps<typeof Pitch>> = {};
  if (onSlot && v.human) pitchProps = { onSlot, ...(enabled ? { enabled } : {}), ...(preview ? { preview } : {}) };
  else if (editing) pitchProps = { onSlot: editSlot, enabled: (s) => sel !== null || !!s.player, mark: (_s, i) => swapMark(v, sel, i) };

  return (
    <aside className="panel" aria-label="Times" id="meu-time">
      <div className="tabs" role="tablist">
        {game.managers.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={x.id === v.id} className={x.id === v.id ? 'sel' : ''} onClick={() => viewTeam(x.id)}>
            <ManagerAvatar id={x.id} name={x.name} size={16} /> {x.human ? 'Meu time' : x.name}
          </button>
        ))}
      </div>
      <div className="team-head">
        <h3>{v.name}</h3>
        <div className="row" style={{ gap: 8 }}>
          <span className="tag">{v.formation}</span>
        </div>
      </div>
      {editing && <EditTip manager={v} />}
      <Pitch manager={v} catalog={game.catalog} {...(hl !== undefined ? { highlight: hl } : {})} {...pitchProps} />
      {v.human && <OutOfPositionWarning manager={v} />}
      <TeamStats manager={v} catalog={game.catalog} />
    </aside>
  );
}
