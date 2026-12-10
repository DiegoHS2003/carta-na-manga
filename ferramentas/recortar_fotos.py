#!/usr/bin/env python3
"""
Tira o fundo das fotos e deixa todas no mesmo padrão (cabeça do mesmo tamanho).

Uso (na pasta do projeto):   npm run fotos
  1. Coloque/ troque fotos em apps/web/public/fotos/ com o nome CLUBE-nome.jpg
     (ex.: FLA-pedro.jpg, SAN-neymar.jpg). Veja o nome certo de cada jogador em
     http://localhost:5173/?galeria=fotos
  2. Rode este script: ele gera os recortes em apps/web/public/fotos/recortes/
     e atualiza o manifesto (apps/web/src/data/fotos.json).
Só funciona no macOS (usa o recorte de pessoas nativo do sistema).
"""
import json, os, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOTOS = os.path.join(RAIZ, 'apps', 'web', 'public', 'fotos')
RECORTES = os.path.join(FOTOS, 'recortes')
MANIFESTO = os.path.join(RAIZ, 'apps', 'web', 'src', 'data', 'fotos.json')
FONTE = os.path.join(RAIZ, 'ferramentas', 'recortar', 'recortar.swift')
BIN = os.path.join(RAIZ, 'ferramentas', 'recortar', 'recortar')

def avaliar(campos):
    """Classifica a foto para o padrão de escalação: de frente, rosto nítido."""
    m = dict(c.split('=') for c in campos if '=' in c)
    avisos = []
    if 'yaw' not in m:
        avisos.append('sem rosto detectado')
        return {'frontal': False, 'avisos': avisos}
    yaw, face = abs(float(m['yaw'])), float(m.get('face', 0))
    if yaw > 0.5: avisos.append('rosto de lado (troque por uma foto de frente)')
    if face < 70: avisos.append('rosto pequeno na foto original (pode ficar sem nitidez)')
    return {'frontal': yaw <= 0.5, 'yaw': round(yaw, 2), 'rosto_px': int(face), 'avisos': avisos}

def main():
    if sys.platform != 'darwin':
        sys.exit('O recorte usa recursos do macOS.')
    if not os.path.exists(BIN) or os.path.getmtime(BIN) < os.path.getmtime(FONTE):
        print('Compilando a ferramenta de recorte…')
        subprocess.run(['swiftc', '-O', FONTE, '-o', BIN], check=True)
    meta = json.load(open(MANIFESTO, encoding='utf-8')) if os.path.exists(MANIFESTO) else {}
    # fotos colocadas à mão (que não estão no manifesto) entram como "manual"
    for f in sorted(os.listdir(FOTOS)):
        key, ext = os.path.splitext(f)
        if ext.lower() in ('.jpg', '.jpeg', '.png', '.webp') and key not in meta:
            meta[key] = {'arquivo': f, 'manual': True, 'verificada': True}
            print(f'  + foto nova (manual): {f}')
    # recorta só o que é novo ou mudou
    todas = '--todas' in sys.argv
    pendentes = [k for k, v in meta.items()
                 if os.path.exists(os.path.join(FOTOS, v['arquivo'])) and (todas or
                     not os.path.exists(os.path.join(RECORTES, k + '.png')) or
                     os.path.getmtime(os.path.join(RECORTES, k + '.png')) < os.path.getmtime(os.path.join(FOTOS, v['arquivo'])))]
    if pendentes:
        print(f'Recortando {len(pendentes)} foto(s)…')
        out = subprocess.run([BIN, FOTOS, RECORTES, *pendentes], capture_output=True, text=True).stdout
        for line in out.splitlines():
            parts = line.split('\t')
            key, res = parts[0], (parts[1] if len(parts) > 1 else '')
            if key in meta and res.startswith('ok'):
                meta[key]['recorte'] = f'recortes/{key}.png'  # vira .webp no passo de otimização
                meta[key]['qualidade'] = avaliar(parts[2:])
                for aviso in meta[key]['qualidade']['avisos']:
                    print(f'  ⚠️ {key}: {aviso}')
            elif key in meta:
                print(f'  ✗ {key}: {res}')
    for k, v in meta.items():  # garante o campo (prefere a versão leve .webp, gerada pelo otimizar_fotos.mjs)
        if os.path.exists(os.path.join(RECORTES, k + '.webp')) and os.path.getmtime(os.path.join(RECORTES, k + '.webp')) >= os.path.getmtime(os.path.join(RECORTES, k + '.png')):
            v['recorte'] = f'recortes/{k}.webp'
        elif os.path.exists(os.path.join(RECORTES, k + '.png')):
            v['recorte'] = f'recortes/{k}.png'
    json.dump(meta, open(MANIFESTO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'Pronto: {sum(1 for v in meta.values() if v.get("recorte"))} jogadores com foto recortada.')

if __name__ == '__main__':
    main()
