// Converte os recortes (PNG transparente) para WebP leve, mantendo a transparência,
// e atualiza o manifesto para o jogo usar o .webp. Rodado pelo `npm run fotos`.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const REC = join(RAIZ, 'apps/web/public/fotos/recortes');
const MAN = join(RAIZ, 'apps/web/src/data/fotos.json');

const manifest = JSON.parse(readFileSync(MAN, 'utf8'));
let n = 0, antes = 0, depois = 0;
for (const f of readdirSync(REC).filter((x) => x.endsWith('.png'))) {
  const png = join(REC, f), webp = png.replace(/\.png$/, '.webp');
  if (!existsSync(webp) || statSync(webp).mtimeMs < statSync(png).mtimeMs) {
    await sharp(png).resize(400, 500, { fit: 'inside', kernel: 'lanczos3' }).webp({ quality: 88, alphaQuality: 92, effort: 6, smartSubsample: true }).toFile(webp);
    n++;
  }
  antes += statSync(png).size; depois += statSync(webp).size;
  const key = f.replace(/\.png$/, '');
  if (manifest[key]) manifest[key].recorte = `recortes/${key}.webp`;
}
writeFileSync(MAN, JSON.stringify(manifest, null, 1));
console.log(`WebP: ${n} convertidas · ${(antes / 1e6).toFixed(1)} MB → ${(depois / 1e6).toFixed(1)} MB`);
