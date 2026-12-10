import { defineConfig } from 'vitest/config';

// Raiz: roda os testes do motor (node) e do front (jsdom) num comando só.
export default defineConfig({
  test: {
    projects: ['packages/engine', 'apps/web'],
    coverage: { provider: 'v8', include: ['packages/engine/src/**', 'apps/web/src/**'] },
  },
});
