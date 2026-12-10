#!/usr/bin/env python3
"""
2ª passada: tenta trocar a foto de cada jogador por uma foto DELE COM A CAMISA
DO CLUBE ATUAL, buscando no Wikimedia Commons (licenças livres).

Regra: o nome do arquivo no Commons precisa conter o nome do jogador E o nome
do clube (ex.: "Vitor-roque-palmeiras-ago2025.jpg"). Prefere as mais recentes.
Se não achar, mantém a foto que já existe.

Uso: python3 ferramentas/fotos_camisa.py      (rode depois de baixar_fotos.py)
Depois confira tudo em fotos/conferir.html.
"""
import json, os, re, time, html, urllib.parse
import importlib.util

AQUI = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('bf', os.path.join(AQUI, 'baixar_fotos.py'))
bf = importlib.util.module_from_spec(spec); spec.loader.exec_module(bf)

COMMONS = 'https://commons.wikimedia.org/w/api.php'
CLUBE_CHAVES = {
    'FLA': ['flamengo', 'crf'], 'PAL': ['palmeiras', 'sep'], 'COR': ['corinthians', 'sccp'],
    'SAO': ['sao-paulo', 'saopaulo', 'spfc'], 'BOT': ['botafogo'], 'FLU': ['fluminense'],
    'CAM': ['atletico-mineiro', 'atletico-mg', 'atleticomg', 'galo'], 'CRU': ['cruzeiro'],
    'INT': ['internacional', 'inter-'], 'GRE': ['gremio'], 'VAS': ['vasco'], 'BAH': ['bahia', 'ecbahia'],
    'SAN': ['santos'], 'CAP': ['athletico'], 'CFC': ['coritiba'], 'CHA': ['chapecoense'], 'REM': ['remo'],
    'MIR': ['mirassol'], 'RBB': ['bragantino'], 'VIT': ['vitoria'],
}
CLUBE_BUSCA = {'FLA': 'Flamengo', 'PAL': 'Palmeiras', 'COR': 'Corinthians', 'SAO': 'São Paulo', 'BOT': 'Botafogo',
               'FLU': 'Fluminense', 'CAM': 'Atlético Mineiro', 'CRU': 'Cruzeiro', 'INT': 'Internacional',
               'GRE': 'Grêmio', 'VAS': 'Vasco', 'BAH': 'Bahia', 'SAN': 'Santos',
               'CAP': 'Athletico Paranaense', 'CFC': 'Coritiba', 'CHA': 'Chapecoense', 'REM': 'Remo',
               'MIR': 'Mirassol', 'RBB': 'Bragantino', 'VIT': 'Vitória'}

def cget(params):
    url = COMMONS + '?' + urllib.parse.urlencode({**params, 'format': 'json'})
    raw = bf.baixar(url)
    try:
        return json.loads(raw)
    except ValueError:
        time.sleep(60)  # limite de pedidos: espera um minuto
        raise RuntimeError('limite de pedidos do Commons')

def ano(titulo):
    t = titulo.lower()
    m = re.findall(r'(20[12]\d)', t)
    if m: return max(int(x) for x in m)
    m = re.findall(r'(?:jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)[-_ ]?(\d\d)\b', t)
    return 2000 + max(int(x) for x in m) if m else 0

def main():
    meta = bf.carregar_manifesto()
    trocadas = 0
    for club, cnome, pos, nome in bf.ler_jogadores():
        key = f'{club}-{bf.slug(nome)}'
        if meta.get(key, {}).get('camisa') or meta.get(key, {}).get('manual') or meta.get(key, {}).get('fixa'):
            continue
        tokens = [w for w in bf.slug(nome).split('-') if len(w) > 2] or [bf.slug(nome)]
        principal = max(tokens, key=len)
        try:
            d = cget({'action': 'query', 'list': 'search', 'srnamespace': 6, 'srlimit': 20,
                      'srsearch': f'{re.sub(r"[(].*?[)]", "", nome).strip()} {CLUBE_BUSCA[club]} filetype:bitmap'})
        except Exception as e:
            print('  ! busca falhou', nome, e); continue
        cands = []
        for r in d.get('query', {}).get('search', []):
            ts = bf.slug(r['title'])
            if principal in ts and any(k in ts for k in CLUBE_CHAVES[club]):
                cands.append((ano(r['title']), r['title']))
        if not cands:
            print(f'  —  {nome}: sem foto com a camisa do {cnome}'); time.sleep(2.5); continue
        cands.sort(reverse=True)
        titulo = cands[0][1]
        try:
            info = cget({'action': 'query', 'titles': titulo, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiurlwidth': 500})
            ii = next(iter(info['query']['pages'].values()))['imageinfo'][0]
            open(os.path.join(bf.FOTOS, key + '.jpg'), 'wb').write(bf.baixar(ii['thumburl']))
            md = ii.get('extmetadata', {})
            limpa = lambda k: html.unescape(re.sub('<[^>]+>', '', md.get(k, {}).get('value', ''))).strip()
            meta[key] = {'arquivo': key + '.jpg', 'pagina': titulo, 'camisa': True, 'verificada': True,
                         'autor': limpa('Artist') or 'desconhecido', 'licenca': limpa('LicenseShortName') or '?',
                         'fonte': ii.get('descriptionurl', '')}
            trocadas += 1
            print(f'  ✓  {nome} ({cnome}) → {titulo}')
        except Exception as e:
            print('  ! download falhou', nome, e)
        time.sleep(2.5)
    bf.salvar_manifesto(meta)
    bf_pagina(meta)
    print(f'\n{trocadas} fotos trocadas por fotos com a camisa do clube atual.')

def bf_pagina(meta):
    linhas = ''.join(
        f'<figure class="{"c" if v.get("camisa") else ""}"><img src="{v["arquivo"]}"><figcaption><b>{k}</b><br>{html.escape(v.get("pagina", "manual"))}<br><i>{html.escape(v.get("autor", ""))} · {html.escape(v.get("licenca", ""))}</i></figcaption></figure>'
        for k, v in sorted(meta.items()))
    open(os.path.join(bf.FOTOS, 'conferir.html'), 'w', encoding='utf-8').write(
        '<!doctype html><meta charset="utf-8"><title>Conferir fotos</title><style>body{font-family:sans-serif;background:#111;color:#eee;display:flex;flex-wrap:wrap;gap:10px;padding:10px}'
        'figure{margin:0;width:150px;padding:6px;border-radius:10px;background:#222}figure.c{outline:2px solid #2bea8a}img{width:150px;height:180px;object-fit:cover;object-position:top;border-radius:8px}figcaption{font-size:11px}</style>'
        '<h2 style="width:100%">Fotos — contorno verde = foto com a camisa do clube atual. Foto errada? Substitua o arquivo em fotos/ com o mesmo nome.</h2>' + linhas)

if __name__ == '__main__':
    main()
