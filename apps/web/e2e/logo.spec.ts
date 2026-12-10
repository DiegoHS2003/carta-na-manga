import { expect, test } from '@playwright/test';
test('galeria de logos', async ({ page }) => {
  await page.goto('/?galeria=logo');
  await expect(page.getByRole('heading', { name: /ESCOLHA A LOGO/ })).toBeVisible();
  await expect(page.locator('.logo-opt')).toHaveCount(6);
  await expect(page.locator('.logo-big svg').first()).toHaveAttribute('width', '170');
  const box = await page.locator('.logo-big svg').first().boundingBox();
  expect(box!.width).toBeGreaterThan(150);
  if (process.env.PRINTS) {
    await page.waitForTimeout(500);
    await page.screenshot({ path: `test-results/logos-${test.info().project.name}.png`, fullPage: true });
    await page.locator('.logo-big').first().screenshot({ path: 'test-results/logo-manga-big.png' });
  }
});
