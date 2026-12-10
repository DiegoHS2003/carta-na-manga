import { describe, expect, it } from 'vitest';
import { buildCatalog, OFFER_SIZE, FORMATION_IDS, FORMATIONS, POSITIONS, type Pos } from '../src';

const catalog = buildCatalog();

describe('dados (dados.ts)', () => {
  it('carrega jogadores atuais e lendas', () => {
    expect(catalog.current.length).toBeGreaterThan(150);
    expect(catalog.legends.length).toBeGreaterThan(60);
  });

  it('todo jogador tem posição válida, overall entre 40 e 99 e clube existente', () => {
    for (const p of catalog.players) {
      expect(p.poss.length).toBeGreaterThan(0);
      for (const pos of p.poss) expect(POSITIONS).toContain(pos);
      expect(p.pos).toBe(p.poss[0]);
      expect(p.ovr).toBeGreaterThanOrEqual(40);
      expect(p.ovr).toBeLessThanOrEqual(99);
      expect(catalog.clubs[p.club], `${p.name} → ${p.club}`).toBeDefined();
    }
  });

  it('não há nomes repetidos no mesmo clube', () => {
    const seen = new Set<string>();
    for (const p of catalog.current) {
      const key = `${p.club}|${p.name}`;
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
    }
  });

  it('os 20 clubes da Série A 2026 estão no jogo', () => {
    const serieA = ['FLA', 'PAL', 'COR', 'SAO', 'SAN', 'BOT', 'FLU', 'VAS', 'CAM', 'CRU', 'INT', 'GRE', 'BAH', 'CAP', 'CFC', 'CHA', 'REM', 'MIR', 'RBB', 'VIT'];
    const inGame = new Set(catalog.current.map((p) => p.club));
    expect([...inGame].sort()).toEqual([...serieA].sort());
    for (const c of serieA) expect(catalog.current.filter((p) => p.club === c).length, c).toBeGreaterThanOrEqual(14);
  });

  it('Santos e Corinthians estão na montagem', () => {
    for (const club of ['SAN', 'COR']) expect(catalog.current.filter((p) => p.club === club).length, club).toBeGreaterThanOrEqual(14);
  });

  it('todo clube tem cores válidas, um uniforme e texto legível', () => {
    for (const c of Object.values(catalog.clubs)) {
      for (const col of [c.c1, c.c2, c.c3]) expect(col, c.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(['liso', 'aros', 'listras', 'listras-finas', 'tricolor', 'faixa', 'faixa-h'], c.id).toContain(c.kit);
    }
    // camisas claras (Santos, Corinthians, São Paulo, Bahia) usam texto escuro; escuras, texto branco
    for (const id of ['SAN', 'COR', 'SAO', 'BAH', 'CFC', 'MIR', 'RBB']) expect(catalog.clubs[id]!.ink, id).toBe('#15120c');
    for (const id of ['FLA', 'PAL', 'BOT', 'VAS', 'CRU']) expect(catalog.clubs[id]!.ink, id).toBe('#ffffff');
  });

  it('cada clube tem pelo menos 2 goleiros', () => {
    for (const club of new Set(catalog.current.map((p) => p.club))) {
      expect(catalog.current.filter((p) => p.club === club && p.pos === 'GOL').length, club).toBeGreaterThanOrEqual(2);
    }
  });

  it('toda formação tem 11 vagas e exatamente 1 goleiro', () => {
    for (const f of FORMATION_IDS) {
      const all = FORMATIONS[f].flat();
      expect(all, f).toHaveLength(11);
      expect(all.filter((p) => p === 'GOL'), f).toHaveLength(1);
    }
  });

  it('há jogadores suficientes para 8 técnicos na formação mais exigente de cada posição', () => {
    const need: Partial<Record<Pos, number>> = {};
    for (const f of FORMATION_IDS) for (const pos of POSITIONS) {
      const n = FORMATIONS[f].flat().filter((p) => p === pos).length;
      need[pos] = Math.max(need[pos] ?? 0, n);
    }
    for (const pos of POSITIONS) {
      // a montagem oferece só a posição PRINCIPAL da vaga
      const available = catalog.current.filter((p) => p.pos === pos).length;
      expect(available, pos).toBeGreaterThanOrEqual((need[pos] ?? 0) * 8 + OFFER_SIZE);
    }
  });

  it('há lendas suficientes em toda posição (pelo menos 3 para a primeira aposta)', () => {
    for (const pos of POSITIONS) expect(catalog.legends.filter((p) => p.poss.includes(pos)).length, pos).toBeGreaterThanOrEqual(3);
  });
});
