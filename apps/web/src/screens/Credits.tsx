import { buildCatalog } from '@cnm/engine';
import manifest from '../data/fotos.json';
import { photoKey } from '../lib/photos';

const catalog = buildCatalog();
type Meta = { arquivo: string; autor?: string; licenca?: string; fonte?: string; pagina?: string; duvidosa?: boolean; manual?: boolean };

/** ?creditos — autoria e licença de cada foto usada (exigência das licenças Creative Commons). */
export function Credits() {
  const M = manifest as Record<string, Meta>;
  const rows = catalog.current
    .map((p) => ({ p, m: M[photoKey(p)] }))
    .filter((x): x is { p: typeof x.p; m: Meta } => !!x.m && !x.m.duvidosa)
    .sort((a, b) => a.p.club.localeCompare(b.p.club) || a.p.name.localeCompare(b.p.name));
  return (
    <>
      <div className="phase-title">
        <div className="kicker">Créditos</div>
        <h1>FOTOS DOS <b>JOGADORES</b></h1>
        <p className="muted">
          Fotos do Wikimedia Commons, usadas sob licenças livres (Creative Commons e domínio público), recortadas para o
          padrão das cartas. Projeto sem fins lucrativos, sem vínculo com clubes, jogadores ou a CBF.
        </p>
      </div>
      <section className="panel">
        <table className="credits">
          <thead><tr><th style={{ textAlign: 'left' }}>Jogador</th><th style={{ textAlign: 'left' }}>Autor</th><th>Licença</th><th>Fonte</th></tr></thead>
          <tbody>
            {rows.map(({ p, m }) => (
              <tr key={p.id}>
                <td className="t">{p.name} <span className="muted small">({catalog.clubs[p.club]!.name})</span></td>
                <td style={{ textAlign: 'left' }}>{m.manual ? 'Enviada pelo autor do jogo' : (m.autor ?? '—')}</td>
                <td>{m.licenca ?? '—'}</td>
                <td>{m.fonte ? <a href={m.fonte} target="_blank" rel="noreferrer">Commons</a> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
