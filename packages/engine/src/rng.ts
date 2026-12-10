/**
 * Gerador de números aleatórios com semente (mulberry32).
 * Toda aleatoriedade do jogo passa por aqui: com a mesma semente,
 * a partida inteira se repete igualzinha — essencial para testes
 * e, no futuro, para o servidor multiplayer ser a fonte da verdade.
 */
export type Rng = () => number;

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randomSeed = (): number => Math.floor(Math.random() * 2 ** 31);

export const randInt = (rng: Rng, n: number): number => Math.floor(rng() * n);

export const between = (rng: Rng, a: number, b: number): number => a + rng() * (b - a);

export function pickOne<T>(rng: Rng, arr: readonly T[]): T {
  if (arr.length === 0) throw new Error('pickOne: lista vazia');
  return arr[randInt(rng, arr.length)] as T;
}

export function shuffle<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/** Amostra de Poisson (algoritmo de Knuth) — usada para o número de gols. */
export function poisson(rng: Rng, lambda: number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng();
  } while (p > L);
  return k - 1;
}

/** Escolha ponderada: devolve o índice sorteado proporcionalmente aos pesos. */
export function weightedIndex(rng: Rng, weights: readonly number[]): number {
  const total = weights.reduce((s, w) => s + w, 0);
  let r = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i] as number;
    if (r <= 0) return i;
  }
  return weights.length - 1;
}
