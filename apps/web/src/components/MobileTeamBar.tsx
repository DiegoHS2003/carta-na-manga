import { HUMAN_ID, ratings, type Game } from '@cnm/engine';

/** No celular, o campinho fica no fim da página: esta barra leva direto até ele. */
export function MobileTeamBar({ game }: { game: Game }) {
  const m = game.managers[HUMAN_ID]!;
  const n = m.slots.filter((s) => s.player).length;
  return (
    <button type="button" className="mobile-team-bar" onClick={() => document.getElementById('meu-time')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
      <span>👕 Meu time · {n}/11</span>
      <span>Geral <b>{n ? Math.round(ratings(m).ovr) : '—'}</b></span>
      <span>Ver ↓</span>
    </button>
  );
}
