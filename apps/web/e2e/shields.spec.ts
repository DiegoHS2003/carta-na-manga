import { expect, test } from '@playwright/test';
test('arte dos 20 clubes na tela inicial', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.locator('.shield-item')).toHaveCount(20);
  await expect(page.getByRole('img', { name: 'Flamengo' })).toBeVisible();
  // escudos oficiais carregados (imagens, não o brasão desenhado)
  await expect(page.locator('.crest img')).toHaveCount(20);
  await expect.poll(() => page.locator('.crest img').evaluateAll((imgs) => imgs.filter((i) => (i as HTMLImageElement).naturalWidth > 0).length)).toBe(20);
  await expect(page.getByRole('img', { name: 'Vitória' })).toBeVisible();
  if (process.env.PRINTS) { await page.waitForTimeout(1200); await page.screenshot({ path: `test-results/home-escudos-${info.project.name}.png`, fullPage: info.project.name === 'celular' }); }
});
