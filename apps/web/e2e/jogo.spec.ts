import { expect, test } from '@playwright/test';
import { playUntil } from './jogador';

test('tela inicial: escolhe nome e formação', async ({ page }) => {
  await page.goto('/?speed=test&seed=7');
  await expect(page.getByRole('heading', { name: /CARTA NA MANGA/ })).toBeVisible();
  await page.getByLabel('Nome do seu time').fill('Teste FC');
  await expect(page.locator('.fp-dot')).toHaveCount(11);
  // textos da tela inicial refletem o jogo atual (sem as antigas posturas)
  await expect(page.locator('.steps')).not.toContainText(/Retranca|Equilíbrio/);
  await expect(page.locator('.steps')).toContainText(/artilharia/);
  await page.getByRole('radio', { name: '4-2-3-1' }).click();
  await expect(page.getByRole('radio', { name: '4-2-3-1' })).toHaveAttribute('aria-checked', 'true');
  // o campinho ao lado muda: 4-2-3-1 tem dois volantes e um só atacante
  await expect(page.locator('.fp-dot.pos-VOL')).toHaveCount(2);
  await expect(page.locator('.fp-dot.pos-ATA')).toHaveCount(1);
  await expect(page.getByText(/dois volantes e um meia/)).toBeVisible();
  if (process.env.PRINTS) {
    await page.waitForTimeout(600);
    await page.screenshot({ path: `test-results/home-formacao-${test.info().project.name}.png`, fullPage: true });
  }
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await expect(page.getByText(/Rodada 1\/11/)).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Meu time' })).toBeVisible();
});

test('campeonato completo do início ao fim, sem erros no console', async ({ page }) => {
  test.setTimeout(300_000); // o campeonato inteiro é longo; com o computador carregado precisa de folga
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/?speed=test&seed=2026');
  await page.getByLabel('Nome do seu time').fill('Teste FC');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await playUntil(page, () => page.getByTestId('champion').isVisible(), undefined, 280_000);
  await expect(page.getByTestId('champion')).not.toBeEmpty();
  await expect(page.getByRole('button', { name: /Compartilhar resultado/ })).toBeVisible();
  expect(errors.filter((e) => !/favicon|fonts\.g/.test(e))).toEqual([]);
});

test('ajustar escalação: troca livre com cores de perda e overall reduzido', async ({ page }) => {
  await page.goto('/?speed=test&seed=11');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await playUntil(page, () => page.getByRole('heading', { name: /Fase de grupos/ }).isVisible(), { enterMatches: false });
  await expect(page.getByText(/Clique num jogador para mover/)).toBeVisible(); // ajuste sempre ligado, sem botão
  // a montagem pode ter deixado alguém fora de posição: conta a partir daqui
  const antes = await page.locator('aside .mini.outpos').count();
  // goleiro vai pro ataque: o destino fica vermelho e, depois da troca, aparece o overall reduzido
  const keeper = page.locator('aside .mini.click', { has: page.locator('.mini-pos', { hasText: /^GOL$/ }) });
  await keeper.click();
  await expect(page.getByText(/Agora clique onde/)).toBeVisible();
  const striker = page.locator('aside .mini.click.bad', { has: page.locator('.mini-pos', { hasText: /^ATA$/ }) }).first();
  await expect(striker).toBeVisible();
  await striker.click();
  await expect(page.getByText(/Fora de posição/).first()).toBeVisible();
  await expect(page.locator('aside .mini.outpos')).toHaveCount(antes + 2);
  await expect(page.getByText(new RegExp(`${antes + 2} jogadores fora de posição`))).toBeVisible();
  if (process.env.PRINTS) await page.locator('aside').screenshot({ path: `test-results/escalacao-${test.info().project.name}.png` });
});

test('na sua vez: pacote fechado (sem pista de raridade); ao abrir aparecem 5 cartas e o cronômetro', async ({ page }) => {
  await page.goto('/?seed=5');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await expect(page.getByText('Sua vez!', { exact: true })).toBeVisible({ timeout: 60_000 });
  const pack = page.getByRole('button', { name: 'Abrir pacote' });
  await expect(pack).toBeVisible();
  await expect(page.getByText(/Brilho|OURO|PRATA|BRONZE/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Escolher / })).toHaveCount(0);
  await expect(page.getByLabel(/segundos/)).toHaveCount(0);
  await pack.click();
  await expect(page.getByRole('button', { name: /^Escolher / })).toHaveCount(5);
  await expect(page.getByLabel(/segundos/)).toBeVisible();
  if (process.env.PRINTS) {
    await page.getByRole('button', { name: /^Escolher / }).first().waitFor();
    await page.mouse.move(5, 5);
  }
});

test('escolhe a carta e depois a vaga no campinho (pacote com posições sorteadas)', async ({ page }) => {
  await page.goto('/?seed=5');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await expect(page.getByText('Sua vez!', { exact: true })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Abrir pacote' }).click();
  await expect(page.getByRole('heading', { name: /Escolha uma carta/ })).toBeVisible();
  const card = page.getByRole('button', { name: /^Escolher / }).first();
  const label = (await card.getAttribute('aria-label'))!;
  const nome = label.replace(/^Escolher /, '').split(',')[0]!;
  await card.click();
  await expect(page.getByRole('heading', { name: /vai jogar\?/ })).toBeVisible();
  // dá pra voltar atrás e ver o pacote inteiro de novo
  await page.getByRole('button', { name: /Voltar/ }).click();
  await expect(page.getByRole('heading', { name: /Escolha uma carta/ })).toBeVisible();
  await card.click();
  await expect(page.getByRole('heading', { name: /vai jogar\?/ })).toBeVisible();
  // opções de vaga (todas as 11 vagas vazias) — aqui e no campinho
  await expect(page.getByRole('button', { name: /^Colocar de / })).toHaveCount(11);
  await expect(page.locator('aside .mini.empty.place')).toHaveCount(11);
  // coloca na vaga de goleiro de propósito: a carta vai pra lá (com o overall ajustado)
  await page.getByRole('button', { name: /^Colocar de GOL/ }).click();
  await expect(page.locator('aside').getByLabel(new RegExp(`^${nome} — GOL`))).toBeVisible();
  await expect(page.getByRole('button', { name: /^Colocar de / })).toHaveCount(0);
});

test('a vez do humano tem cronômetro e escolhe sozinho quando o tempo acaba', async ({ page }) => {
  await page.goto('/?speed=test&seed=5');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await expect(page.getByText('Sua vez!', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByLabel(/segundos/)).toBeVisible();
  // em ?speed=test 1 segundo = 20ms: o tempo acaba e a escolha é automática
  await expect(page.getByText(/^Você$/).first()).toBeVisible({ timeout: 10_000 });
});

test('nenhuma tela fica mais larga que a janela (celular e desktop)', async ({ page }) => {
  const noOverflow = async (where: string) => {
    const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(sw, `overflow horizontal em ${where}`).toBeLessThanOrEqual(iw);
  };
  await page.goto('/?speed=test&seed=3');
  await noOverflow('início');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await noOverflow('montagem');
  await playUntil(page, () => page.getByRole('heading', { level: 1, name: /APOSTE NUMA/ }).isVisible(), { enterMatches: false });
  await noOverflow('lendas');
  await playUntil(page, () => page.getByRole('heading', { name: /Fase de grupos/ }).isVisible(), { enterMatches: false });
  await noOverflow('campeonato');
  await playUntil(page, () => page.getByTestId('score').isVisible());
  await noOverflow('partida');
  await playUntil(page, () => page.getByTestId('champion').isVisible());
  await noOverflow('campeão');
});

test('ajusta a escalação no campinho do lado durante a montagem', async ({ page }) => {
  await page.goto('/?speed=test&seed=21');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  // avança até a SUA vez (pacote fechado) com pelo menos 2 jogadores no seu time
  const pack = page.getByRole('button', { name: 'Abrir pacote' });
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if ((await pack.isVisible()) && (await page.locator('aside .mini:not(.empty)').count()) >= 2) break;
    if (await pack.isVisible()) await pack.click().catch(() => {});
    const card = page.getByRole('button', { name: /^Escolher / }).first();
    if (await card.isVisible().catch(() => false)) await card.click({ timeout: 1000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
  // com o pacote fechado, ajusta o time no campinho do lado (sem precisar de botão)
  await expect(page.getByText(/Clique num jogador para mover/)).toBeVisible();
  await page.locator('aside .mini.click').nth(0).click();
  await expect(page.getByText(/Agora clique onde/)).toBeVisible();
  await page.locator('aside .mini.click').nth(1).click();
  // troca feita: sai do modo "Agora clique onde…" (o aviso/toast é passageiro e pode sumir antes da checagem)
  await expect(page.getByText(/Agora clique onde/)).toHaveCount(0);
  await expect(page.getByText(/Clique num jogador para mover/)).toBeVisible();
  // move um jogador para uma vaga EM BRANCO: ele vai pra lá
  const jogador = page.locator('aside .mini.click:not(.empty)').first();
  const nome = (await jogador.getAttribute('aria-label'))!.split(' — ')[0]!;
  await jogador.click();
  const vazia = page.locator('aside .mini.empty.click').first();
  const destino = (await vazia.getAttribute('aria-label'))!.match(/vaga de (\w+)/)![1]!;
  await vazia.click();
  await expect(page.locator('aside').getByLabel(new RegExp(`^${nome} — ${destino},`))).toBeVisible();
  // a montagem segue normalmente até as lendas, sem vaga vazia
  await playUntil(page, () => page.getByRole('heading', { level: 1, name: /APOSTE NUMA/ }).isVisible(), { enterMatches: false });
  await expect(page.locator('aside .mini.empty')).toHaveCount(0);
});

test('modo Rápido: escolhe 3 bots e joga até o campeão com um grupo só', async ({ page }) => {
  await page.goto('/?speed=test&seed=31');
  await page.getByRole('radio', { name: /Rápido/ }).click();
  await expect(page.getByRole('radio', { name: /Rápido/ })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: /Começar a montagem/ }).click();
  await expect(page.getByText(/escolha [1-4]\/4/)).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(4);
  await playUntil(page, () => page.getByRole('heading', { name: /Fase de grupos/ }).isVisible(), { enterMatches: false });
  await expect(page.getByText(/os 2 primeiros fazem a final/)).toBeVisible();
  await playUntil(page, () => page.getByTestId('champion').isVisible(), undefined, 280_000);
  await expect(page.getByTestId('champion')).not.toBeEmpty();
});
