# 🃏 Carta na Manga

Monte seu time com craques do Brasileirão, aposte numa **Lenda** e dispute o título.

## Como rodar

```bash
npm install        # só na primeira vez
npm run dev        # abre o jogo em http://localhost:5173
```

## Como funciona o jogo

0. **Tamanho do campeonato** (tela inicial): ⚡ Rápido (3 bots, 1 grupo e final), ⚽ Médio (5 bots, 2 grupos de 3, semi e final) ou 🏆 Completo (7 bots, 2 grupos de 4, semi e final).
1. **Montagem em turnos**: você + os bots, 11 rodadas, ordem em cobra (1→último, depois último→1).
   Na sua vez você abre um **pacote** (o brilho dourado/prateado/bronze dá a pista do melhor jogador dentro).
   Na sua vez aparecem 5 cartas da posição da vaga (constante `OFFER_SIZE` em `packages/engine/src/draft.ts`) e você tem 15s.
2. **Fase das Lendas**: do time mais fraco ao mais forte, cada um escolhe uma posição e recebe 3 lendas
   (LENDA 88+, ÍDOLO 82–87 ou FOLCLÓRICO até 81). A lenda escolhida entra no lugar de um jogador daquela posição.
3. **Campeonato**: 2 grupos de 4 → semifinal → final. Antes de cada jogo dá pra **ajustar a escalação**
   livremente — mas fora da posição o overall cai: posição parecida −4, outra posição −10, goleiro na linha
   (ou jogador de linha no gol) −25. As regras ficam em `packages/engine/src/positions.ts`. Nos jogos, a cada gol aparece a carta de quem marcou,
   e a **artilharia** do campeonato é atualizada a cada rodada. Empate no mata-mata vai para pênaltis jogáveis.

## Estrutura

```
packages/engine/        ← REGRAS do jogo em TypeScript puro (sem tela). Testado à exaustão.
  src/data/dados.ts     ← ✏️ JOGADORES, OVERALLS, POSIÇÕES e LENDAS (edite aqui)
  src/draft.ts          ← montagem em turnos
  src/legends.ts        ← fase das lendas
  src/match.ts          ← simulação das partidas
  src/tournament.ts     ← grupos, mata-mata, artilharia
  src/penalties.ts      ← disputa de pênaltis
  src/lineup.ts         ← ajustar escalação
  src/positions.ts      ← perda de overall fora de posição
  test/                 ← testes unitários (Vitest)
apps/web/               ← site em React + Vite + Framer Motion
  src/store/game.ts     ← orquestra o tempo (vez dos bots, cronômetro, minuto a minuto)
  src/screens/          ← telas: Início, Montagem, Lendas, Campeonato, Partida, Campeão
  src/components/       ← carta, mini-carta, campinho, etc.
  src/styles/app.css    ← todo o visual
  public/fotos/         ← fotos dos jogadores
  e2e/                  ← testes de ponta a ponta (Playwright: joga um campeonato inteiro no navegador)
ferramentas/            ← scripts Python para baixar/validar fotos
prototipo-v0/           ← primeira versão (HTML puro), só para referência
```

O motor usa um **sorteio com semente**: a mesma semente gera exatamente o mesmo jogo.
Isso deixa os testes confiáveis e prepara o terreno para o **multiplayer** (o servidor vai rodar o mesmo motor).
Dica: `http://localhost:5173/?seed=123` fixa o sorteio; `?speed=test` acelera tudo ~50x.

## Editar jogadores

Abra `packages/engine/src/data/dados.ts`. Cada jogador é `POS1/POS2:Nome:Overall`, por exemplo
`PD/PE/ATA:Plata:79` (posição principal PD, também joga de PE e ATA).
Posições: `GOL, LD, LE, ZAG, VOL, MC, MEI, PE, PD, ATA`. Depois rode `npm test` — os testes avisam
se algo ficou inválido (posição errada, overall fora de 40–99, falta de jogadores numa posição…).

## Fotos

As fotos ficam em `apps/web/public/fotos/`, uma por jogador, com o nome `CLUBE-nome.jpg`
(ex.: `FLA-pedro.jpg`, `GRE-weverton.jpg`). Para ver o nome exato de cada jogador, abra
**http://localhost:5173/?galeria=fotos**.

Para trocar ou colocar uma foto:
1. Salve a foto com o nome certo em `apps/web/public/fotos/` (substituindo a antiga, se houver).
2. Rode `npm run fotos` — o fundo é removido automaticamente e o jogador é enquadrado no
   **mesmo padrão** de todas as cartas (cabeça do mesmo tamanho). Usa o recorte de pessoas nativo do macOS.

Scripts automáticos (Wikimedia Commons, licenças livres; créditos em `apps/web/src/data/fotos.json`):
`python3 ferramentas/baixar_fotos.py` (baixa), `validar_fotos.py` (confere se é a pessoa certa),
`fotos_camisa.py` (tenta foto com a camisa do clube atual).

## Logo e galerias

- `?galeria` — carta de cada clube (cores e uniformes)
- `?galeria=logo` — as opções de logo (troque `LOGO_VARIANT` em `apps/web/src/components/Logo.tsx`)
- `?galeria=gol` — prévia da comemoração de gol
- `?galeria=fotos` — nome do arquivo de foto de cada jogador

## Qualidade

| Comando | O que faz |
|---|---|
| `npm test` | testes unitários + de componentes (motor e site) |
| `npm run e2e` | testes de ponta a ponta no Chrome (desktop e celular) |
| `npm run typecheck` | TypeScript em modo estrito |
| `npm run lint` | ESLint |
| `npm run check` | tudo acima (menos e2e) + build de produção |

A CI (`.github/workflows/ci.yml`) roda tudo isso a cada push quando o projeto estiver no GitHub.

## Publicação (Cloudflare)

O jogo está no ar em **https://carta-na-manga.pages.dev** (Cloudflare Pages).
Para atualizar o site depois de mudar algo:

```bash
npm run deploy     # roda todos os testes, faz o build e publica no mesmo link
```

Para testar o site publicado de ponta a ponta: `cd apps/web && LIVE=1 npx playwright test -c playwright.live.config.ts`.

## Próximos passos

- **Multiplayer por link** (servidor Node + Socket.IO rodando o mesmo motor)
