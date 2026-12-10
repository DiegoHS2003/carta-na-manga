import { buildCatalog, createGame, createMatch, HUMAN_ID, pickCard, type MatchEvent, type Player } from '@cnm/engine';
import { GoalOverlay } from '../components/GoalOverlay';
import { LogoGallery } from './LogoGallery';
import { PhotoList } from './PhotoList';
import { MiniCard } from '../components/MiniCard';
import { PlayerCard } from '../components/PlayerCard';

const catalog = buildCatalog();

/** Prévia da comemoração de gol (abra com ?galeria=gol). */
function GoalPreview() {
  const g = createGame({ humanName: 'Teste FC', formation: '4-3-3', seed: 2 });
  while (!g.draft.done) pickCard(g.draft, g.managers, g.catalog, g.rng, 0);
  const match = createMatch('prev', HUMAN_ID, 1, false);
  const scorer = g.managers[HUMAN_ID]!.slots.find((s) => s.pos === 'ATA')!.player!;
  const goal: MatchEvent = { min: 37, side: 'h', kind: 'goal', text: '', player: scorer.name, playerId: scorer.id, managerId: HUMAN_ID };
  return <GoalOverlay game={g} match={match} goal={goal} score={{ h: 2, a: 1 }} onSkip={() => {}} />;
}

/** Galeria (abra com ?galeria): uma carta por clube + lendas. Útil para revisar cores e uniformes. */
export function Gallery() {
  const clubs = Object.keys(catalog.clubs).filter((id) => catalog.current.some((p) => p.club === id));
  const best = (club: string): Player => catalog.current.filter((p) => p.club === club).sort((a, b) => b.ovr - a.ovr)[0]!;
  const legends = ['Zico', 'Valdivia', 'Deivid'].map((n) => catalog.legends.find((p) => p.name === n)).filter((p) => p !== undefined);
  const mode = new URLSearchParams(location.search).get('galeria');
  if (mode === 'gol') return <GoalPreview />;
  if (mode === 'logo') return <LogoGallery />;
  if (mode === 'fotos') return <PhotoList />;
  return (
    <>
      <div className="phase-title">
        <div className="kicker">Galeria</div>
        <h1>CARTAS DOS <b>CLUBES</b></h1>
        <p className="muted">Cores e uniformes ficam em <code>packages/engine/src/data/dados.ts</code> (CLUBS).</p>
      </div>
      <section className="panel">
        <div className="panel-title">O craque de cada clube</div>
        <div className="cards">
          {clubs.map((c, i) => <PlayerCard key={c} player={best(c)} club={catalog.clubs[c]!} index={i} />)}
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">Lendas</div>
        <div className="cards">
          {legends.map((p, i) => <PlayerCard key={p.id} player={p} club={catalog.clubs[p.club]!} index={i} />)}
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">Mini-cartas (campinho)</div>
        <div className="row" style={{ gap: 10 }}>
          {clubs.map((c) => {
            const p = best(c);
            return <MiniCard key={c} slot={{ pos: p.pos, row: 0, col: 0, player: p }} club={catalog.clubs[c]!} />;
          })}
        </div>
      </section>
    </>
  );
}
