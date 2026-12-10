/**
 * Configurações de tempo. Em testes de ponta a ponta usamos ?speed=test
 * para tudo andar ~50x mais rápido; ?seed=123 fixa o sorteio.
 */
const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');

export const SPEED = params.get('speed') === 'test' ? 0.02 : 1;
export const SEED = params.has('seed') ? Number(params.get('seed')) : undefined;
export const scaled = (msValue: number): number => Math.max(1, Math.round(msValue * SPEED));
/** Esperas do HUMANO (pacote abrir sozinho, cronômetro) aceleram menos nos testes, para dar tempo de interagir. */
export const HUMAN_SPEED = SPEED === 1 ? 1 : 0.2;
export const scaledHuman = (msValue: number): number => Math.max(1, Math.round(msValue * HUMAN_SPEED));

export const PICK_TIME = 20; // segundos para escolher na sua vez
export const TICK_MS = 280; // ms por minuto de jogo (~25s por partida)
export const BOT_DELAY = 1400;
export const BOT_DELAY_FAST = 350;
export const GOAL_MS = 2600; // tempo da comemoração com a carta de quem fez o gol
export const HALFTIME_MS = 1800; // intervalo curto: o 2º tempo começa sozinho, sem clique
export const PACK_AUTO_MS = 7000; // o pacote abre sozinho se você não clicar
export const PACK_BOT_MS = 700; // tempo do bot "abrindo o pacote"
