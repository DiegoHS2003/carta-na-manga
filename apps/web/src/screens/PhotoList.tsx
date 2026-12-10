import { buildCatalog, type Player } from '@cnm/engine';
import { useState } from 'react';
import { PlayerCard } from '../components/PlayerCard';
import manifest from '../data/fotos.json';
import { photoInfo, photoKey } from '../lib/photos';

const catalog = buildCatalog();
const CLUBS = Object.keys(catalog.clubs)
  .filter((id) => catalog.current.some((p) => p.club === id))
  .sort((a, b) => catalog.clubs[a]!.name.localeCompare(catalog.clubs[b]!.name, 'pt-BR'));

type Status = 'ok' | 'lado' | 'sem';
const Q = manifest as Record<string, { qualidade?: { frontal?: boolean } }>;
function statusOf(p: Player): Status {
  if (!photoInfo(p)) return 'sem';
  return Q[photoKey(p)]?.qualidade?.frontal === false ? 'lado' : 'ok';
}
const STATUS_LABEL: Record<Status, string> = { ok: '✅ no padrão', lado: '⚠️ de lado', sem: '⬜ sem foto' };

/** /?cartas — todas as cartas do jogo para acompanhar fotos e visual (filtro por clube e situação). */
export function PhotoList() {
  const [club, setClub] = useState<string>('todos');
  const [filtro, setFiltro] = useState<'todas' | Status>('todas');
  const all = catalog.current.map((p) => ({ p, st: statusOf(p) }));
  const count = (st: Status) => all.filter((x) => x.st === st).length;
  const clubs = club === 'todos' ? CLUBS : [club];
  const visible = (p: Player, st: Status) => (filtro === 'todas' || st === filtro);

  return (
    <>
      <div className="phase-title">
        <div className="kicker">Acompanhamento</div>
        <h1>TODAS AS <b>CARTAS</b></h1>
        <p className="muted">
          Para trocar uma foto: salve em <code>fotos-jogadores/&lt;Clube&gt;/&lt;Nome&gt;.jpg</code> e rode <code>npm run fotos:importar</code>.
        </p>
      </div>

      <section className="panel cards-toolbar">
        <div className="progress-stats">
          <span className="stat"><span>Jogadores</span><b>{all.length}</b></span>
          <span className="stat"><span>✅ No padrão</span><b>{count('ok')}</b></span>
          <span className="stat"><span>⚠️ De lado</span><b>{count('lado')}</b></span>
          <span className="stat"><span>⬜ Sem foto</span><b>{count('sem')}</b></span>
        </div>
        <div className="row">
          <label className="select-wrap">
            <span className="small muted">Clube</span>
            <select value={club} onChange={(e) => setClub(e.target.value)} aria-label="Filtrar por clube">
              <option value="todos">Todos os 20 clubes</option>
              {CLUBS.map((c) => <option key={c} value={c}>{catalog.clubs[c]!.name}</option>)}
            </select>
          </label>
          <div className="row" role="radiogroup" aria-label="Filtrar por situação">
            {(['todas', 'ok', 'lado', 'sem'] as const).map((f) => (
              <button key={f} type="button" role="radio" aria-checked={filtro === f} className={`chip ${filtro === f ? 'sel' : ''}`} onClick={() => setFiltro(f)}>
                {f === 'todas' ? 'Todas' : STATUS_LABEL[f]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {clubs.map((c) => {
        const items = all.filter((x) => x.p.club === c && visible(x.p, x.st));
        if (!items.length) return null;
        const done = all.filter((x) => x.p.club === c && x.st === 'ok').length;
        const total = all.filter((x) => x.p.club === c).length;
        return (
          <section key={c} className="panel">
            <div className="panel-title">{catalog.clubs[c]!.name} <span className="muted">· {done}/{total} no padrão</span></div>
            <div className="photo-list">
              {items.map(({ p, st }) => (
                <div key={p.id} className={`photo-item ${st}`}>
                  <div className="photo-item-card"><PlayerCard player={p} club={catalog.clubs[c]!} /></div>
                  <code>{catalog.clubs[c]!.name}/{p.name.replace(/\s*\(.*?\)/, '')}.jpg</code>
                  <span>{STATUS_LABEL[st]}</span>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {club === 'todos' && filtro === 'todas' && (
        <section className="panel">
          <div className="panel-title">Lendas <span className="muted">· {catalog.legends.length} cartas (sem foto, por escolha)</span></div>
          <div className="photo-list">
            {catalog.legends.map((p) => (
              <div key={p.id} className="photo-item">
                <div className="photo-item-card"><PlayerCard player={p} club={catalog.clubs[p.club]!} /></div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
