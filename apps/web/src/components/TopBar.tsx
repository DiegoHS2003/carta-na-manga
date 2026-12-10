import type { Screen } from '../store/game';
import { Logo } from './Logo';

const STEPS = ['Montagem', 'Lendas', 'Campeonato'];
const stepOf = (s: Screen) => (s === 'draft' ? 0 : s === 'legends' ? 1 : s === 'home' ? -1 : 2);

export function TopBar({ screen, onHome }: { screen: Screen; onHome?: () => void }) {
  const cur = stepOf(screen);
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={onHome} aria-label="Carta na Manga — início" style={{ background: 'none', border: 0, color: 'inherit', padding: 0 }}>
        <Logo size={44} inline />
      </button>
      {cur < 0 ? (
        <span className="tag">v0.4 · Série A 2026</span>
      ) : (
        <nav className="stepper" aria-label="Etapas">
          {STEPS.map((n, i) => (
            <span key={n} className={i < cur ? 'done' : i === cur ? 'now' : ''} aria-current={i === cur ? 'step' : undefined}>
              {i < cur ? '✓' : i + 1} {n}
            </span>
          ))}
        </nav>
      )}
    </header>
  );
}
