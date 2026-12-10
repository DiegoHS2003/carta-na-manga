#!/usr/bin/env python3
"""
Procura, para cada jogador SEM foto ou com foto DE LADO, outras fotos dele no
Wikimedia Commons e escolhe automaticamente a mais de frente e nítida (padrão de
escalação), de preferência com a camisa do clube atual.

Segurança contra "pessoa errada": o nome do arquivo no Commons precisa conter o
nome do jogador; para nomes curtos/comuns (uma palavra) exige também o clube.

Uso: python3 ferramentas/melhorar_fotos.py   (depois: npm run fotos && npm run deploy)
"""
import importlib.util, json, os, re, shutil, subprocess, sys, tempfile, time

AQUI = os.path.dirname(os.path.abspath(__file__))
def _load(nome, arq):
    spec = importlib.util.spec_from_file_location(nome, os.path.join(AQUI, arq))
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); return mod
bf = _load('bf', 'baixar_fotos.py')
fc = _load('fc', 'fotos_camisa.py')
BIN = os.path.join(AQUI, 'recortar', 'recortar')

def candidatos(nome, club, cnome):
    limpo = re.sub(r'\(.*?\)', '', nome).strip()
    tokens = [t for t in bf.slug(limpo).split('-') if len(t) > 2]
    if not tokens: return []
    chaves_clube = fc.CLUBE_CHAVES.get(club, [bf.slug(cnome)])
    vistos, out = set(), []
    for termo in (f'{limpo} {fc.CLUBE_BUSCA.get(club, cnome)}', f'{limpo} futebol', limpo):
        try:
            d = fc.cget({'action': 'query', 'list': 'search', 'srnamespace': 6, 'srlimit': 15, 'srsearch': f'{termo} filetype:bitmap'})
        except Exception as e:
            print('  ! busca falhou', nome, e); time.sleep(20); continue
        for r in d.get('query', {}).get('search', []):
            t = r['title']
            if t in vistos: continue
            vistos.add(t)
            ts = bf.slug(t)
            tem_nome = all(tok in ts for tok in tokens)
            tem_clube = any(k in ts for k in chaves_clube)
            # nome de uma palavra só (ex.: "Danilo") exige o clube no arquivo
            if not tem_nome or (len(tokens) == 1 and not tem_clube): continue
            out.append({'title': t, 'clube': tem_clube, 'ano': fc.ano(t)})
        time.sleep(2.5)
        if len(out) >= 6: break
    out.sort(key=lambda c: (c['clube'], c['ano']), reverse=True)
    return out[:5]

def baixar_candidatos(cands, pasta):
    for i, c in enumerate(cands):
        try:
            info = fc.cget({'action': 'query', 'titles': c['title'], 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiurlwidth': 900})
            ii = next(iter(info['query']['pages'].values()))['imageinfo'][0]
            url = ii.get('thumburl') or ii['url']
            open(os.path.join(pasta, f'c{i}.jpg'), 'wb').write(bf.baixar(url))
            md = ii.get('extmetadata', {})
            limpa = lambda k: re.sub('<[^>]+>', '', md.get(k, {}).get('value', '')).strip()
            c.update({'arq': f'c{i}', 'autor': limpa('Artist') or 'desconhecido', 'licenca': limpa('LicenseShortName') or '?', 'fonte': ii.get('descriptionurl', '')})
        except Exception as e:
            print('  ! download falhou', c['title'], str(e)[:60])
        time.sleep(2.5)

def analisar(pasta):
    """Roda o recorte nos candidatos e devolve as métricas (yaw, rosto) de cada um."""
    saida = os.path.join(pasta, 'out'); os.makedirs(saida, exist_ok=True)
    res = subprocess.run([BIN, pasta, saida], capture_output=True, text=True).stdout
    met = {}
    for line in res.splitlines():
        p = line.split('\t')
        if len(p) > 1 and p[1].startswith('ok'):
            met[p[0]] = dict(x.split('=') for x in p[2:] if '=' in x)
    return met

def nota(c, m):
    if 'yaw' not in m: return -99
    yaw, face = abs(float(m['yaw'])), float(m['face'])
    if face < 50: return -50
    return -yaw * 4 + min(face, 220) / 110 + (1.5 if c['clube'] else 0) + (0.5 if c['ano'] >= 2024 else 0)

def main():
    meta = bf.carregar_manifesto()
    alvo = []
    for club, cnome, pos, nome in bf.ler_jogadores():
        key = f'{club}-{bf.slug(nome)}'
        v = meta.get(key)
        if v and v.get('manual'): continue
        if v is None or v.get('duvidosa') or not v.get('qualidade', {}).get('frontal', False):
            alvo.append((key, club, cnome, nome))
    if '--limite' in sys.argv: alvo = alvo[:int(sys.argv[sys.argv.index('--limite') + 1])]
    print(f'{len(alvo)} jogadores para tentar melhorar')
    melhorados = 0
    for key, club, cnome, nome in alvo:
        cands = candidatos(nome, club, cnome)
        if not cands:
            print(f'  —  {nome} ({cnome}): nenhuma foto candidata'); continue
        pasta = tempfile.mkdtemp(prefix='cnm-')
        try:
            baixar_candidatos(cands, pasta)
            met = analisar(pasta)
            pontuados = [(nota(c, met.get(c.get('arq', ''), {})), c) for c in cands if c.get('arq')]
            if not pontuados: continue
            n, melhor = max(pontuados, key=lambda x: x[0])
            m = met.get(melhor['arq'], {})
            atual = meta.get(key, {})
            atual_ok = atual and not atual.get('duvidosa') and atual.get('qualidade', {}).get('frontal')
            yaw = abs(float(m.get('yaw', 9)))
            if atual_ok or n < -1 or yaw > 0.5:
                print(f'  ·  {nome} ({cnome}): nenhuma candidata de frente (melhor yaw={yaw:.2f})'); continue
            destino = os.path.join(bf.FOTOS, key + '.jpg')
            shutil.copy2(os.path.join(pasta, melhor['arq'] + '.jpg'), destino)
            meta[key] = {'arquivo': key + '.jpg', 'pagina': melhor['title'], 'autor': melhor['autor'], 'licenca': melhor['licenca'],
                         'fonte': melhor['fonte'], 'verificada': True, 'melhorada': True, 'camisa': melhor['clube']}
            melhorados += 1
            print(f'  ✓  {nome} ({cnome}) → {melhor["title"]} (yaw={yaw:.2f}{", camisa do clube" if melhor["clube"] else ""})')
            bf.salvar_manifesto(meta)  # salva a cada acerto (o processo é longo)
        finally:
            shutil.rmtree(pasta, ignore_errors=True)
    bf.salvar_manifesto(meta)
    print(f'\n{melhorados} fotos melhoradas. Agora rode: npm run fotos')

if __name__ == '__main__':
    if not os.path.exists(BIN):
        subprocess.run(['swiftc', '-O', os.path.join(AQUI, 'recortar', 'recortar.swift'), '-o', BIN], check=True)
    main()
