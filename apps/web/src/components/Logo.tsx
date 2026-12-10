/**
 * Logo oficial do Carta na Manga: conceito "Truque" (escolhido entre as 6 opções em ?galeria=logo).
 * Para trocar, mude BRAND_MARK para outro id de logos.tsx.
 */
import { Lockup, Mark, type MarkId } from './logos';

export const BRAND_MARK: MarkId = 'truque';

export function LogoMark({ size = 40, title }: { size?: number; title?: string }) {
  return <Mark id={BRAND_MARK} size={size} {...(title ? { title } : {})} />;
}

/** Logo completa: símbolo + "CARTA NA MANGA". */
export function Logo({ size = 38, stacked = false, inline = false }: { size?: number; stacked?: boolean; inline?: boolean }) {
  return <Lockup id={BRAND_MARK} size={size} stacked={stacked} inline={inline} />;
}
