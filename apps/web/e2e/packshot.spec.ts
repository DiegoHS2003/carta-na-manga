import { test } from '@playwright/test';
test.skip(!process.env.PRINTS, 'só prints');
test('pack print', async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.goto('/?seed=5');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await page.getByRole('button', { name: 'Abrir pacote' }).waitFor({ timeout: 60_000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `test-results/pack-${info.project.name}.png` });
  await page.getByRole('button', { name: 'Abrir pacote' }).click();
  await page.mouse.move(5, 5);
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `test-results/pack-open-${info.project.name}.png` });
});
