/** Cor e iniciais de cada técnico (você = dourado), usadas em todo o jogo. */
const COLORS = ['#ffc83d', '#4cc9f0', '#f72585', '#7bd389', '#ff8c42', '#b388ff', '#ef476f', '#06d6a0'];
export const managerColor = (id: number): string => COLORS[id % COLORS.length]!;
export const initials = (name: string): string => {
  const w = name.replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/);
  return ((w[0]?.[0] ?? '') + (w.length > 1 ? (w[w.length - 1]?.[0] ?? '') : (w[0]?.[1] ?? ''))).toUpperCase();
};
