import type { Player } from '@cnm/engine';
import manifest from '../data/fotos.json';

/** Mesmo slug do script ferramentas/baixar_fotos.py. */
export const slug = (s: string): string =>
  s.replace(/\(.*?\)/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Manifesto gerado por ferramentas/*.py — fotos 'duvidosas' (identidade não confirmada) são ignoradas. */
const PHOTOS = manifest as Record<string, { arquivo: string; recorte?: string; duvidosa?: boolean; manual?: boolean }>;

/** Foto do jogador: de preferência o recorte (sem fundo, enquadramento padrão). */
export function photoOf(p: Player): string | null {
  return photoInfo(p)?.src ?? null;
}
export function photoInfo(p: Player): { src: string; cutout: boolean; own: boolean } | null {
  if (p.legend || p.filler) return null;
  const f = PHOTOS[`${p.club}-${slug(p.name)}`];
  if (!f || f.duvidosa) return null;
  const base = `${import.meta.env.BASE_URL}fotos/`;
  // own = foto colocada por você em fotos-jogadores (padrão oficial)
  const own = !!f.manual;
  return f.recorte ? { src: base + f.recorte, cutout: true, own } : { src: base + f.arquivo, cutout: false, own };
}
export const photoKey = (p: Player): string => `${p.club}-${slug(p.name)}`;

export const shortName = (name: string): string => {
  const clean = name.replace(/\s*\(.*?\)/, '').replace(/\s*'\d+/, '');
  return clean.length <= 11 ? clean : (clean.split(' ').slice(-1)[0] ?? clean);
};
/** Nome mais conhecido, usado quando o nome completo não cabe na carta (ex.: Gastón Benavídez → Benavídez). */
const NOME_CONHECIDO: Record<string, string> = {
  'Tiquinho Soares': 'Tiquinho',
  'Gabriel Barbosa': 'Gabigol',
  'Puma Rodríguez': 'Puma',
  'Andreas Pereira': 'Andreas',
  'Memphis Depay': 'Memphis',
  'Carlos Alberto Torres': 'C. Alberto',
  'Menino da Vila': 'Menino',
  'Júnior Baiano': 'Jr. Baiano',
};
/** Sobrenomes comuns demais para aparecer sozinhos: viram inicial + sobrenome (Bruno Henrique → B. Henrique). */
const SOBRENOME_COMUM = new Set(
  'Santos Silva Henrique Oliveira Augusto Pereira Martins Barbosa Cabral Araújo Gómez Martínez Rodríguez Rocha Carlos Miguel Vinícius Antônio Bruno Jesus Leonardo Anderson Bahia Paulista Jonatan Melo Alexandre Ribeiro'.split(' '),
);
export const knownName = (name: string): string => {
  if (NOME_CONHECIDO[name]) return NOME_CONHECIDO[name];
  const parts = name.split(' ');
  const last = parts[parts.length - 1] ?? name;
  return SOBRENOME_COMUM.has(last) && parts.length > 1 ? `${parts[0]![0]}. ${last}` : last;
};
export const displayName = (name: string): string => name.replace(/\s*\(.*?\)/, '');

/** Jogador de elite (overall 85 ou mais) ganha borda especial na carta. */
export const ELITE_MIN = 85;
export const isElite = (ovr: number): boolean => ovr >= ELITE_MIN;
/** Lenda de overall 90+ ganha a carta lendária (branca e dourada); as outras, a roxa e branca. */
export const LENDA_OURO_MIN = 90;
export const isLendaOuro = (ovr: number): boolean => ovr >= LENDA_OURO_MIN;
