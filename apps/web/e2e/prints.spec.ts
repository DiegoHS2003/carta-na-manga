import { test } from '@playwright/test';
import { playUntil, step } from './jogador';

// Gera prints de todas as telas em test-results/prints (rodar com: npx playwright test prints)
test.skip(!process.env.PRINTS, 'só quando PRINTS=1');
test('prints', async ({ page }, info) => {
  const dir = `test-results/prints/${info.project.name}`;
  const shot = (n: string) => page.screenshot({ path: `${dir}/${n}.png`, fullPage: false });
  await page.goto('/?seed=2026');
  await page.waitForTimeout(800);
  await shot('1-inicio');
  await page.goto('/?seed=2026&speed=test');
  await page.getByLabel('Nome do seu time').fill('Teste FC');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await page.getByRole('button', { name: 'Abrir pacote' }).click();
  await page.getByText('Sua vez!', { exact: true }).waitFor();
  await page.waitForTimeout(700);
  await shot('2-montagem');
  await playUntil(page, async () => (await page.getByRole('heading', { level: 1, name: /APOSTE NUMA/ }).isVisible()) && (await page.getByText('Sua vez!', { exact: true }).isVisible()), { enterMatches: false });
  await page.getByRole('button', { name: /^Apostar em / }).first().click();
  await page.waitForTimeout(900);
  await shot('3-lendas');
  await playUntil(page, () => page.getByRole('heading', { name: /Fase de grupos/ }).isVisible(), { enterMatches: false });
  await page.locator('aside .mini.click').nth(1).click();
  await page.waitForTimeout(400);
  await shot('4-campeonato');
  await page.locator('aside .mini.click').nth(1).click(); // cancela a seleção
  await page.waitForTimeout(300);
  await shot('4b-proximo-jogo');
  await page.getByRole('button', { name: /Ir pro jogo/ }).click();
  await page.getByRole('button', { name: /Começar o jogo/ }).click();
  await page.getByText('Intervalo', { exact: false }).first().waitFor();
  await page.waitForTimeout(300);
  await shot('5-partida');
  await playUntil(page, () => page.getByTestId('champion').isVisible());
  await page.waitForTimeout(800);
  await shot('6-campeao');
  void step;
});
