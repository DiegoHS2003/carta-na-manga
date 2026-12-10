import { Lockup, Mark, MARKS } from '../components/logos';

/** ?galeria=logo — compara os conceitos de logo em todas as aplicações. */
export function LogoGallery() {
  return (
    <>
      <div className="phase-title">
        <div className="kicker">Identidade visual</div>
        <h1>ESCOLHA A <b>LOGO</b></h1>
        <p className="muted">6 conceitos — cada um como símbolo, logo completa (fundo escuro e claro), versão empilhada, ícone de app e ícone de aba.</p>
      </div>
      <div className="logo-grid">
        {MARKS.map((o, i) => (
          <section key={o.id} className="panel logo-opt" data-testid={`logo-${o.id}`}>
            <div className="logo-head"><span className="logo-num">{i + 1}</span><h3>{o.name}</h3></div>
            <div className="logo-big"><Mark id={o.id} size={170} /></div>
            <p className="muted small">{o.idea}</p>
            <div className="logo-row dark"><Lockup id={o.id} size={46} /></div>
            <div className="logo-row light"><Lockup id={o.id} size={46} light /></div>
            <div className="logo-row dark tall"><Lockup id={o.id} size={50} stacked /></div>
            <div className="logo-row dark icons">
              <span className="app-icon"><Mark id={o.id} size={58} /></span>
              <span className="app-icon light"><Mark id={o.id} size={58} /></span>
              {[16, 24, 32].map((s) => <Mark key={s} id={o.id} size={s} />)}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
