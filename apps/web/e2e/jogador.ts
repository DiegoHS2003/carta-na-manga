import type { Locator, Page } from '@playwright/test';

/** Clica se estiver visível (com tempo limite, para nunca travar esperando um elemento que já saiu da tela). */
async function tryClick(locator: Locator): Promise<boolean> {
  const el = locator.first();
  if (!(await el.isVisible().catch(() => false))) return false;
  await el.click({ timeout: 2000 }).catch(() => {});
  return true;
}

/**
 * "Jogador automático": faz UMA ação de humano, se houver alguma disponível.
 * `stopAt` permite parar antes de entrar no jogo (ex.: para testar a escalação).
 */
export async function step(page: Page, opts: { enterMatches?: boolean } = {}): Promise<boolean> {
  const enter = opts.enterMatches ?? true;
  const actions: Locator[] = [
    page.getByRole('button', { name: 'Abrir pacote' }), // pacote da vez
    page.getByRole('button', { name: /^Colocar de / }), // vaga da carta escolhida (montagem)
    page.getByRole('button', { name: /^Escolher / }), // carta (montagem e lendas)
    page.getByRole('button', { name: /^Apostar em / }), // posição da lenda
    page.getByRole('button', { name: /Começar o campeonato/ }),
  ];
  if (enter) {
    actions.push(
      page.getByRole('button', { name: /Ir pro jogo|Assistir rodada/ }),
      page.getByRole('button', { name: /Começar o jogo|Começar 2º tempo/ }),
      page.getByRole('button', { name: /^(Bater|Pular) / }),
      page.getByRole('button', { name: /^Continuar/ }),
    );
  }
  for (const a of actions) if (await tryClick(a)) return true;
  // quem sai para a lenda (só nesse momento: no resto do tempo clicar no time mexe na escalação)
  if (await page.getByText('Quem sai', { exact: true }).isVisible().catch(() => false)) {
    if (await tryClick(page.locator('aside .mini.click'))) return true;
  }
  await page.waitForTimeout(40);
  return false;
}

export async function playUntil(page: Page, done: () => Promise<boolean>, opts?: { enterMatches?: boolean }, ms = 100_000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (await done()) return;
    await step(page, opts);
  }
  throw new Error('Tempo esgotado esperando o jogo chegar no ponto esperado');
}
