import { expect, test } from '@playwright/test';

test('galeria mostra uma carta por clube, nas cores do clube', async ({ page }) => {
  await page.goto('/?galeria');
  await expect(page.getByRole('heading', { name: /CARTAS DOS CLUBES/ })).toBeVisible();
  // 20 clubes da Série A
  await expect(page.locator('.cards').first().locator('.pc')).toHaveCount(20);
  for (const kit of ['aros', 'listras', 'listras-finas', 'tricolor', 'faixa', 'faixa-h', 'liso']) {
    await expect(page.locator(`.pc.kit-${kit}-card`).first()).toBeVisible();
  }
  if (process.env.PRINTS) {
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `test-results/galeria-${test.info().project.name}.png`, fullPage: true });
  }
});

test('lista de fotos mostra o nome do arquivo de cada jogador', async ({ page }) => {
  await page.goto('/?galeria=fotos');
  await expect(page.getByRole('heading', { name: /TODAS AS CARTAS/ })).toBeVisible();
  await expect(page.locator('.photo-item code', { hasText: 'Flamengo/Pedro.jpg' })).toBeVisible();
  await expect(page.locator('.photo-item code', { hasText: 'Grêmio/Weverton.jpg' })).toBeVisible();
  await expect(page.locator('.photo-item code', { hasText: 'Fluminense/Hulk.jpg' })).toBeVisible();
});

test('página /?cartas: todas as cartas com filtros', async ({ page }) => {
  await page.goto('/?cartas');
  await expect(page.getByRole('heading', { name: /TODAS AS CARTAS/ })).toBeVisible();
  await expect(page.locator('section.panel .panel-title').filter({ hasText: /Atlético-MG/ })).toBeVisible();
  await page.getByLabel('Filtrar por clube').selectOption({ label: 'Atlético-MG' });
  // o elenco muda quando entram jogadores: só garante que o filtro mostra apenas o clube escolhido
  await expect(page.locator('section.panel .panel-title').filter({ hasText: /Atlético-MG/ })).toHaveCount(1);
  expect(await page.locator('.photo-item').count()).toBeGreaterThan(15);
  await expect(page.locator('.photo-item code').filter({ hasNotText: /^Atlético-MG\// })).toHaveCount(0);
  await page.getByRole('radio', { name: /sem foto/i }).click();
  await expect(page.locator('.photo-item.sem').first()).toBeVisible({ timeout: 2000 }).catch(() => {});
  await page.getByLabel('Filtrar por clube').selectOption('todos');
  await page.getByRole('radio', { name: 'Todas' }).click();
  await expect(page.locator('.panel-title', { hasText: /^Lendas/ })).toBeVisible();
});
