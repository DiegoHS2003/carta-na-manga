/**
 * Fundo de estádio à noite: céu escuro, dois refletores varrendo devagar,
 * gramado em perspectiva com as linhas do campo, granulado de filme e vinheta.
 * Puramente decorativo (aria-hidden) e fixo atrás de tudo.
 */
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="bd-sky" />
      <div className="bd-beam bd-l" />
      <div className="bd-beam bd-r" />
      <div className="bd-lamps">
        <i /><i /><i /><i /><i /><i />
      </div>
      <div className="bd-field">
        <svg viewBox="0 0 1050 680" preserveAspectRatio="none">
          <rect x="5" y="5" width="1040" height="670" />
          <line x1="525" y1="5" x2="525" y2="675" />
          <circle cx="525" cy="340" r="91.5" />
          <rect x="5" y="138" width="165" height="404" />
          <rect x="880" y="138" width="165" height="404" />
          <rect x="5" y="248" width="55" height="184" />
          <rect x="990" y="248" width="55" height="184" />
        </svg>
      </div>
      <div className="bd-grain" />
      <div className="bd-vignette" />
    </div>
  );
}
