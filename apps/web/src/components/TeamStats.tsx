import { chemistry, ratings, type Catalog, type Manager } from '@cnm/engine';

export function TeamStats({ manager, catalog }: { manager: Manager; catalog: Catalog }) {
  const r = ratings(manager);
  const ch = chemistry(manager);
  const filled = manager.slots.some((s) => s.player);
  const v = (x: number) => (filled ? Math.round(x) : '—');
  return (
    <>
      <div className="stats">
        <div className="stat"><span>Geral</span><b data-testid="ovr">{v(r.ovr)}</b></div>
        <div className="stat"><span>Ataque</span><b>{v(r.att)}</b></div>
        <div className="stat"><span>Defesa</span><b>{v(r.def)}</b></div>
      </div>
      <div className="chem">
        <span className="muted small">🍲 Panela</span>
        {ch.list.length === 0 && <span className="muted small">3+ jogadores do mesmo clube dão bônus</span>}
        {ch.list.map((x) => {
          const c = catalog.clubs[x.club];
          return (
            <span key={x.club} className="pill" style={{ '--c1': c?.c1, '--c2': c?.c2 } as React.CSSProperties}>
              <i />
              {c?.name} ×{x.count} <b>+{x.bonus}</b>
            </span>
          );
        })}
      </div>
    </>
  );
}
