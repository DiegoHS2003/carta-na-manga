import { positionPenalty, swapPreview, type Manager } from '@cnm/engine';
import { useGame } from '../store/game';

/** Cor de cada destino ao mover um jogador: verde sem perda, amarelo pequena, vermelho grande. */
export function swapMark(m: Manager, sel: number | null, i: number): string {
  if (sel === null || sel === i) return '';
  const pv = swapPreview(m, sel, i);
  if (!pv) return '';
  const pen = pv.moves.reduce((t, x) => t + x.penalty, 0);
  return pen === 0 ? 'ok' : pen <= 8 ? 'warn' : 'bad';
}

/** Dica do ajuste (sempre ligado no seu time): curta quando nada está selecionado. */
export function EditTip({ manager: m }: { manager: Manager }) {
  const sel = useGame((s) => s.edit?.sel ?? null);
  const p = sel !== null ? m.slots[sel]?.player : null;
  if (!p) return <div className="edit-hint">✋ Clique num jogador para mover de posição — pode ser para uma vaga vazia.</div>;
  return (
    <div className="edit-tip">
      {`Agora clique onde ${p.name} vai jogar (ele joga de ${p.poss.join(' · ')}). Clique nele de novo para cancelar.`}
      <div className="edit-legend">
        <span className="lg-ok">sem perda</span>
        <span className="lg-warn">posição parecida (−4)</span>
        <span className="lg-bad">fora de posição (−10 / −25 goleiro)</span>
      </div>
    </div>
  );
}

export function OutOfPositionWarning({ manager: m }: { manager: Manager }) {
  const n = m.slots.filter((s) => s.player && positionPenalty(s.player, s.pos) > 0).length;
  if (!n) return null;
  return <p className="outpos-warn">⚠️ {n} jogador{n > 1 ? 'es' : ''} fora de posição (overall reduzido em vermelho).</p>;
}
