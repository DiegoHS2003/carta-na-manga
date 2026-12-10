import { expect, test } from '@playwright/test';

test('comemoração do gol mostra a carta de quem marcou', async ({ page }) => {
  await page.goto('/?galeria=gol');
  const overlay = page.getByRole('alert');
  await expect(overlay).toContainText('GOOOOL!');
  await expect(overlay).toContainText("37'");
  await expect(page.getByTestId('goal-card').locator('.pc')).toBeVisible();
  if (process.env.PRINTS) {
    await page.waitForTimeout(1300);
    await page.screenshot({ path: `test-results/gol-${test.info().project.name}.png` });
  }
});
