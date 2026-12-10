#!/usr/bin/env python3
"""
Importa as fotos que você colocar em  fotos-jogadores/<Clube>/<Nome do jogador>.jpg
(ou .jpeg/.png/.webp) para o jogo. Depois o `npm run fotos` tira o fundo, enquadra
no padrão (busto de escalação) e otimiza.

  npm run fotos:preparar   → cria as pastas de cada clube com a lista de jogadores
  npm run fotos:importar   → importa as fotos colocadas lá e atualiza o jogo

Aceita .jpg .jpeg .png .webp .heic .avif.
O nome do arquivo pode ter ou não acento e maiúsculas: "joao victor.jpg" encontra "João Victor".
"""
import difflib, importlib.util, json, os, shutil, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('bf', os.path.join(AQUI, 'baixar_fotos.py'))
bf = importlib.util.module_from_spec(spec); spec.loader.exec_module(bf)

PASTA = os.path.join(bf.RAIZ, 'fotos-jogadores')
EXTS = ('.jpg', '.jpeg', '.png', '.webp', '.heic', '.avif')
CONVERTER = ('.heic', '.avif')  # formatos convertidos para JPEG com o sips do macOS

def jogadores_por_clube():
    out = {}
    for club, cnome, pos, nome in bf.ler_jogadores():
        out.setdefault(club, {'nome': cnome, 'jogadores': []})['jogadores'].append((nome, pos))
    return out

def preparar():
    os.makedirs(PASTA, exist_ok=True)
    meta = bf.carregar_manifesto()
    clubes = jogadores_por_clube()
    for club, info in clubes.items():
        d = os.path.join(PASTA, info['nome'])
        os.makedirs(d, exist_ok=True)
        linhas = [f"Jogadores do {info['nome']} — salve a foto com o nome do jogador (ex.: {info['jogadores'][0][0]}.jpg)", '']
        for nome, pos in info['jogadores']:
            v = meta.get(f'{club}-{bf.slug(nome)}', {})
            q = v.get('qualidade', {})
            status = 'sem foto' if not v or v.get('duvidosa') else ('ok, de frente' if q.get('frontal') else 'foto de lado — vale trocar')
            linhas.append(f'{nome:<24} {pos:<10} {status}')
        open(os.path.join(d, '_jogadores.txt'), 'w', encoding='utf-8').write('\n'.join(linhas) + '\n')
    open(os.path.join(PASTA, 'LEIA-ME.txt'), 'w', encoding='utf-8').write(
        'Coloque a foto de cada jogador dentro da pasta do clube dele, com o nome do jogador.\n'
        'Ex.: Flamengo/Pedro.jpg   Corinthians/André.png   Santos/Gustavinho.jpg\n\n'
        'Dica para o padrão de escalação: foto de frente, rosto e camisa, boa resolução.\n'
        'O fundo é removido automaticamente.\n\n'
        'Depois rode, na pasta do projeto:   npm run fotos:importar\n')
    print(f'Pastas criadas em {PASTA} ({len(clubes)} clubes).')

def importar():
    if not os.path.isdir(PASTA):
        preparar(); return
    meta = bf.carregar_manifesto()
    clubes = jogadores_por_clube()
    por_pasta = {bf.slug(info['nome']): club for club, info in clubes.items()}
    importadas, problemas = 0, []
    for pasta in sorted(os.listdir(PASTA)):
        d = os.path.join(PASTA, pasta)
        if not os.path.isdir(d): continue
        club = por_pasta.get(bf.slug(pasta))
        if not club:
            problemas.append(f'pasta "{pasta}" não é de nenhum clube do jogo'); continue
        nomes = {bf.slug(n): n for n, _ in clubes[club]['jogadores']}
        for arq in sorted(os.listdir(d)):
            base, ext = os.path.splitext(arq)
            if ext.lower() not in EXTS: continue
            s = bf.slug(base)
            nome = nomes.get(s)
            if not nome:
                parecidos = difflib.get_close_matches(s, list(nomes), n=2, cutoff=0.6)
                dica = f' — você quis dizer {" ou ".join(nomes[p] for p in parecidos)}?' if parecidos else ''
                problemas.append(f'{pasta}/{arq}: jogador não encontrado no {clubes[club]["nome"]}{dica}'); continue
            key = f'{club}-{s}'
            ext_final = '.jpg' if ext.lower() in ('.jpeg',) + CONVERTER else ext.lower()
            destino = os.path.join(bf.FOTOS, key + ext_final)
            if ext.lower() in CONVERTER:  # HEIC (iPhone) e AVIF viram JPEG com o sips do macOS
                os.system(f'sips -s format jpeg "{os.path.join(d, arq)}" --out "{destino}" >/dev/null')
            else:
                shutil.copy2(os.path.join(d, arq), destino)
            os.utime(destino)  # garante que o recorte seja refeito
            for velho in os.listdir(bf.FOTOS):  # remove versões antigas com outra extensão
                if os.path.splitext(velho)[0] == key and velho != key + ext_final:
                    os.remove(os.path.join(bf.FOTOS, velho))
            meta[key] = {'arquivo': key + ext_final, 'manual': True, 'verificada': True, 'fonte': 'fotos-jogadores'}
            importadas += 1
            print(f'  ✓  {nome} ({clubes[club]["nome"]})')
    bf.salvar_manifesto(meta)
    print(f'\n{importadas} foto(s) importada(s).')
    for p in problemas: print('  ⚠️ ', p)

if __name__ == '__main__':
    preparar() if '--preparar' in sys.argv else importar()
