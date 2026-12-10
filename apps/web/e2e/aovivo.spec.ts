import { expect, test } from '@playwright/test';
import { playUntil } from './jogador';

const LIVE = process.env.LIVE_URL ?? 'https://carta-na-manga.pages.dev';
test.skip(!process.env.LIVE, 'só quando LIVE=1');
test('site publicado: campeonato completo, fotos carregando e sem erros', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const badImgs: string[] = [];
  page.on('response', (r) => { if (r.url().includes('/fotos/') && r.status() >= 400) badImgs.push(r.url()); });
  await page.goto(`${LIVE}/?speed=test&seed=99`);
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await playUntil(page, () => page.getByTestId('champion').isVisible());
  await expect(page.getByTestId('champion')).not.toBeEmpty();
  expect(errors).toEqual([]);
  expect(badImgs).toEqual([]);
  await expect(page.locator('img.loaded').first()).toBeVisible();
});
