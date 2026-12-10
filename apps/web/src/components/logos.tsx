/**
 * Conceitos de logo do Carta na Manga (veja em ?galeria=logo).
 * Todos desenhados em SVG (viewBox 64x64), com degradês "foil" dourados.
 */
import { useId } from 'react';

export type MarkId = 'manga' | 'as' | 'monograma' | 'escudo' | 'selo' | 'truque';

const INK = '#06110b';

/** Degradês e brilhos compartilhados (ids únicos por instância). */
function useDefs() {
  const id = useId().replace(/:/g, '');
  const ids = { gold: `g${id}`, goldEdge: `ge${id}`, green: `gr${id}`, greenDark: `gd${id}`, shine: `sh${id}`, shadow: `sd${id}`, paper: `pp${id}` };
  const defs = (
    <defs>
      <linearGradient id={ids.gold} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff1b8" />
        <stop offset=".35" stopColor="#ffd24a" />
        <stop offset=".7" stopColor="#f0b21e" />
        <stop offset="1" stopColor="#c58f12" />
      </linearGradient>
      <linearGradient id={ids.goldEdge} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#a87400" />
        <stop offset="1" stopColor="#6b4a00" />
      </linearGradient>
      <linearGradient id={ids.green} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#5cf5a6" />
        <stop offset=".55" stopColor="#2bea8a" />
        <stop offset="1" stopColor="#13a85d" />
      </linearGradient>
      <linearGradient id={ids.greenDark} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1b5e38" />
        <stop offset="1" stopColor="#0a2617" />
      </linearGradient>
      <linearGradient id={ids.paper} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#e9efe9" />
      </linearGradient>
      <linearGradient id={ids.shine} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset=".5" stopColor="#fff" stopOpacity=".55" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1.2" stdDeviation="1.2" floodColor="#000" floodOpacity=".35" />
      </filter>
    </defs>
  );
  return { ids, defs };
}

/** Bola de futebol vetorial (pentágono central + gomos). */
function Ball({ cx, cy, r, ink = INK }: { cx: number; cy: number; r: number; ink?: string }) {
  const pt = (a: number, k: number) => [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k] as const;
  const angles = Array.from({ length: 5 }, (_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / 5);
  const pent = angles.map((a) => pt(a, 0.38).join(',')).join(' ');
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={ink} strokeWidth={r * 0.11} />
      <polygon points={pent} fill={ink} />
      {angles.map((a, i) => {
        const [x1, y1] = pt(a, 0.38);
        const [x2, y2] = pt(a, 0.78);
        const [x3, y3] = pt(a + 0.42, 0.98);
        const [x4, y4] = pt(a - 0.42, 0.98);
        return (
          <g key={i} stroke={ink} strokeWidth={r * 0.09} strokeLinecap="round">
            <line x1={x1} y1={y1} x2={x2} y2={y2} />
            <line x1={x2} y1={y2} x2={x3} y2={y3} />
            <line x1={x2} y1={y2} x2={x4} y2={y4} />
          </g>
        );
      })}
    </g>
  );
}

/** Carta dourada com moldura interna e a bola. */
function GoldCard({ x, y, w, h, ids, ball = true }: { x: number; y: number; w: number; h: number; ids: ReturnType<typeof useDefs>['ids']; ball?: boolean }) {
  const r = Math.min(w, h) * 0.16;
  return (
    <g filter={`url(#${ids.shadow})`}>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${ids.gold})`} stroke={`url(#${ids.goldEdge})`} strokeWidth="1.3" />
      <rect x={x + w * 0.09} y={y + h * 0.07} width={w * 0.82} height={h * 0.86} rx={r * 0.6} fill="none" stroke={INK} strokeOpacity=".2" strokeWidth=".9" />
      <path d={`M${x + 1.5} ${y + h * 0.42} L${x + w * 0.7} ${y + 1.5} L${x + w * 0.88} ${y + 1.5} L${x + 1.5} ${y + h * 0.58} Z`} fill={`url(#${ids.shine})`} opacity=".7" />
      {ball && <Ball cx={x + w / 2} cy={y + h / 2} r={Math.min(w, h) * 0.26} />}
    </g>
  );
}

export function Mark({ id, size = 64, title }: { id: MarkId; size?: number; title?: string }) {
  const { ids, defs } = useDefs();
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {defs}
      {id === 'manga' && (
        <>
          {/* linhas de movimento */}
          <g stroke="#ffd24a" strokeWidth="2" strokeLinecap="round" opacity=".85">
            <line x1="47" y1="5" x2="52" y2="2" />
            <line x1="55" y1="11" x2="61" y2="9" />
            <line x1="57" y1="19" x2="62" y2="19" />
          </g>
          <g transform="rotate(-38 30 34)">
            <g transform="rotate(-8 45 32)">
              <GoldCard x={30} y={19.5} w={29} h={22} ids={ids} />
            </g>
            <path d="M-30 21.5 H24 a2.5 2.5 0 0 1 2.5 2.5 V42 a2.5 2.5 0 0 1 -2.5 2.5 H-30 Z" fill={`url(#${ids.green})`} />
            <path d="M-30 21.5 H24 a2.5 2.5 0 0 1 2.5 2.5 V26 H-30 Z" fill="#b8ffd8" opacity=".45" />
            <path d="M-30 40.5 H26.5 V42 a2.5 2.5 0 0 1 -2.5 2.5 H-30 Z" fill="#0d7a43" opacity=".55" />
            <rect x="22" y="19.5" width="9.5" height="27" rx="2.6" fill={`url(#${ids.paper})`} />
            <rect x="24.3" y="19.5" width="1.8" height="27" fill="#2bea8a" />
            <rect x="27.5" y="19.5" width="1.8" height="27" fill="#2bea8a" />
          </g>
        </>
      )}
      {id === 'as' && (
        <>
          <g transform="rotate(12 38 34)">
            <rect x="22" y="8" width="30" height="44" rx="5" fill={`url(#${ids.greenDark})`} stroke="#2bea8a" strokeWidth="1.3" />
            <path d="M27 14 h20 M27 18 h20 M27 22 h20" stroke="#2bea8a" strokeOpacity=".35" strokeWidth="1.2" />
          </g>
          <g transform="rotate(-9 30 32)" filter={`url(#${ids.shadow})`}>
            <rect x="13" y="7" width="32" height="48" rx="5.5" fill={`url(#${ids.paper})`} stroke={`url(#${ids.goldEdge})`} strokeWidth="1.3" />
            <rect x="16" y="10" width="26" height="42" rx="3.5" fill="none" stroke="#ffc83d" strokeWidth="1.4" />
            <text x="18.5" y="19.5" fontFamily="Bebas Neue, Impact, sans-serif" fontSize="9" fill={INK}>A</text>
            <circle cx="20.4" cy="23.5" r="1.8" fill={INK} />
            <g transform="rotate(180 29 31)">
              <text x="18.5" y="19.5" fontFamily="Bebas Neue, Impact, sans-serif" fontSize="9" fill={INK}>A</text>
              <circle cx="20.4" cy="23.5" r="1.8" fill={INK} />
            </g>
            <circle cx="29" cy="31" r="10.5" fill={`url(#${ids.gold})`} />
            <Ball cx={29} cy={31} r={8} />
          </g>
        </>
      )}
      {id === 'monograma' && (
        <>
          <rect x="3" y="3" width="58" height="58" rx="15" fill={`url(#${ids.greenDark})`} />
          <rect x="3.75" y="3.75" width="56.5" height="56.5" rx="14.3" fill="none" stroke="#2bea8a" strokeOpacity=".35" strokeWidth="1.5" />
          {/* carta escapando pela abertura do C */}
          <g transform="rotate(-24 46 28)">
            <GoldCard x={37} y={15} w={17} h={24} ids={ids} ball={false} />
          </g>
          {/* C dourado */}
          <path d="M44.5 19.5 A16.5 16.5 0 1 0 44.5 44.5" fill="none" stroke={`url(#${ids.gold})`} strokeWidth="7.5" strokeLinecap="round" />
          <path d="M44.5 19.5 A16.5 16.5 0 1 0 44.5 44.5" fill="none" stroke="#fff6cf" strokeOpacity=".5" strokeWidth="1.4" strokeLinecap="round" transform="translate(-1.6 -1.2)" />
          <Ball cx={32} cy={32} r={8.5} />
        </>
      )}
      {id === 'escudo' && (
        <>
          <path d="M32 2.5 L57 9.5 V30 C57 45.5 46 55 32 61.5 C18 55 7 45.5 7 30 V9.5 Z" fill={`url(#${ids.gold})`} />
          <path d="M32 6.5 L53 12.4 V30 C53 43 44 51.5 32 57.2 C20 51.5 11 43 11 30 V12.4 Z" fill={`url(#${ids.greenDark})`} />
          {/* faixa diagonal do "uniforme" */}
          <clipPath id={`clip${ids.gold}`}>
            <path d="M32 6.5 L53 12.4 V30 C53 43 44 51.5 32 57.2 C20 51.5 11 43 11 30 V12.4 Z" />
          </clipPath>
          <g clipPath={`url(#clip${ids.gold})`}>
            <path d="M8 44 L56 14 L56 22 L8 52 Z" fill="#2bea8a" opacity=".22" />
          </g>
          <g transform="rotate(-10 32 31)">
            <GoldCard x={22.5} y={17} w={19} h={26} ids={ids} />
          </g>
          {/* estrela */}
          <path d="M32 0.8 l1.9 3.9 4.3.6 -3.1 3 .7 4.2 -3.8-2 -3.8 2 .7-4.2 -3.1-3 4.3-.6z" fill="#fff6cf" stroke="#c58f12" strokeWidth=".8" />
          {/* fita */}
          <path d="M9 45.5 H55 L51.5 50.5 L55 55.5 H9 L12.5 50.5 Z" fill="#2bea8a" />
          <path d="M9 45.5 L5 48.5 L9 55.5 Z M55 45.5 L59 48.5 L55 55.5 Z" fill="#13a85d" />
          <text x="32" y="52.6" textAnchor="middle" fontFamily="Bebas Neue, Impact, sans-serif" fontSize="5.6" letterSpacing=".25" fill={INK}>CARTA NA MANGA</text>
        </>
      )}
      {id === 'selo' && (
        <>
          <circle cx="32" cy="32" r="30" fill={`url(#${ids.gold})`} />
          <circle cx="32" cy="32" r="27.2" fill={`url(#${ids.greenDark})`} />
          <circle cx="32" cy="32" r="18.2" fill="none" stroke="#ffc83d" strokeOpacity=".7" strokeWidth=".8" />
          {/* texto de cima (lido normalmente) e de baixo (arco invertido para não ficar de cabeça pra baixo) */}
          <path id={`top${ids.gold}`} d="M9.6 32 A22.4 22.4 0 0 1 54.4 32" fill="none" />
          <path id={`bot${ids.gold}`} d="M7.2 32 A24.8 24.8 0 0 0 56.8 32" fill="none" />
          <text fontFamily="Bebas Neue, Impact, sans-serif" fontSize="8" letterSpacing="1.4" fill="#ffd24a" textAnchor="middle">
            <textPath href={`#top${ids.gold}`} startOffset="50%">CARTA NA MANGA</textPath>
          </text>
          <text fontFamily="Bebas Neue, Impact, sans-serif" fontSize="6.4" letterSpacing="1.6" fill="#ffd24a" textAnchor="middle">
            <textPath href={`#bot${ids.gold}`} startOffset="50%">★ FUTEBOL ★</textPath>
          </text>
          <g transform="rotate(-12 32 32)">
            <GoldCard x={24} y={20.5} w={16} h={23} ids={ids} />
          </g>
        </>
      )}
      {id === 'truque' && (
        <>
          <rect x="3" y="3" width="58" height="58" rx="15" fill="#0b1a12" />
          {/* carta de trás (verde) e da frente (dourada) deslizando */}
          <rect x="14" y="12" width="24" height="34" rx="4.5" fill="#2bea8a" transform="rotate(-14 26 29)" />
          <g transform="rotate(10 36 33)">
            <rect x="24" y="15" width="26" height="37" rx="4.8" fill={`url(#${ids.gold})`} />
            <circle cx="37" cy="33.5" r="7.6" fill="#0b1a12" />
            <path d="M37 28.6 l4.6 3.3 -1.8 5.4 h-5.6 l-1.8 -5.4z" fill={`url(#${ids.gold})`} />
          </g>
          <g stroke="#2bea8a" strokeWidth="2.6" strokeLinecap="round">
            <line x1="8" y1="50" x2="18" y2="50" />
            <line x1="11" y1="55" x2="24" y2="55" />
          </g>
        </>
      )}
    </svg>
  );
}

export const MARKS: Array<{ id: MarkId; name: string; idea: string }> = [
  { id: 'manga', name: 'Manga', idea: 'A carta dourada saindo da manga da camisa, com linhas de movimento. Conta o nome do jogo.' },
  { id: 'as', name: 'Ás', idea: 'Uma carta de baralho com a bola no centro — e outra carta escondida atrás.' },
  { id: 'monograma', name: 'Monograma', idea: 'O "C" de Carta envolvendo a bola, com uma carta escapando. Ótimo como ícone de app.' },
  { id: 'escudo', name: 'Escudo', idea: 'Brasão de clube: faixa diagonal, carta, estrela de campeão e fita com o nome.' },
  { id: 'selo', name: 'Selo retrô', idea: 'Emblema redondo de figurinha antiga, com o nome em volta.' },
  { id: 'truque', name: 'Truque', idea: 'Minimalista e moderno: duas cartas deslizando, a bola em negativo.' },
];

/** Letreiro: "CARTA NA" leve + "MANGA" pesado em dourado. */
export function Wordmark({ size = 40, stacked = false, light = false, inline = false }: { size?: number; stacked?: boolean; light?: boolean; inline?: boolean }) {
  return (
    <span className={`wordmark ${stacked ? 'stacked' : ''} ${light ? 'light' : ''} ${inline ? 'inline' : ''}`} style={{ fontSize: size }}>
      <span className="wm-top">CARTA NA</span>
      <span className="wm-main">MANGA</span>
    </span>
  );
}

export function Lockup({ id, size = 44, stacked = false, light = false, inline = false }: { id: MarkId; size?: number; stacked?: boolean; light?: boolean; inline?: boolean }) {
  return (
    <span className={`lockup ${stacked ? 'stacked' : ''}`}>
      <Mark id={id} size={stacked ? size * 1.6 : size} />
      <Wordmark size={stacked ? size * 0.62 : inline ? size * 0.66 : size * 0.6} stacked={stacked} light={light} inline={inline} />
    </span>
  );
}
