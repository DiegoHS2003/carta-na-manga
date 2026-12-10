// Depois do build: deixa no site publicado só o que o jogo usa (fotos leves).
// As originais (.jpg) e os recortes .png continuam em public/ para editar localmente.
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(WEB, 'dist', 'fotos');
const manifest = JSON.parse(readFileSync(join(WEB, 'src/data/fotos.json'), 'utf8'));
const usados = new Set(Object.values(manifest).flatMap((m) => (m.recorte ? [m.recorte] : [m.arquivo])));
let removidos = 0;
const walk = (dir, rel = '') => {
  for (const f of readdirSync(dir)) {
    const abs = join(dir, f), r = rel ? `${rel}/${f}` : f;
    if (statSync(abs).isDirectory()) walk(abs, r);
    else if (!usados.has(r)) { rmSync(abs); removidos++; }
  }
};
if (existsSync(DIST)) walk(DIST);
// sobra de deploy como Worker: nunca publicar arquivo de configuração
const cfg = join(WEB, 'dist', 'wrangler.json');
if (existsSync(cfg)) rmSync(cfg);
console.log(`limpar-dist: ${removidos} arquivos de foto não usados removidos do site publicado.`);
