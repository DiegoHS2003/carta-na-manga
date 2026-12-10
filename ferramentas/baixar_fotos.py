#!/usr/bin/env python3
"""
Baixa fotos dos jogadores (data.js) da Wikipédia em português.
As imagens vêm do Wikimedia Commons (licenças livres, ex.: CC BY-SA) e
os créditos de autor/licença são salvos em apps/web/src/data/fotos.json.

Uso (na pasta do projeto):   python3 ferramentas/baixar_fotos.py
Depois: python3 ferramentas/validar_fotos.py e python3 ferramentas/fotos_camisa.py
Para forçar uma busca específica, adicione em BUSCA_MANUAL abaixo.
Para trocar uma foto à mão: coloque o arquivo em fotos/ com o mesmo nome
(ex.: fotos/FLA-pedro.jpg) e rode o script de novo (ele mantém o que já existe).
"""
import json, re, time, unicodedata, urllib.parse, urllib.request, urllib.error, os, html

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOTOS = os.path.join(RAIZ, 'apps', 'web', 'public', 'fotos')
MANIFESTO = os.path.join(RAIZ, 'apps', 'web', 'src', 'data', 'fotos.json')
DADOS = os.path.join(RAIZ, 'packages', 'engine', 'src', 'data', 'dados.ts')
UA = {'User-Agent': 'CartaNaMangaPrototype/0.1 (jogo educativo)'}
API = 'https://pt.wikipedia.org/w/api.php'

# Termos de busca mais precisos para nomes ambíguos: 'CLUBE-slug': 'busca'
BUSCA_MANUAL = {
    'FLA-pedro': 'Pedro Guilherme Abreu dos Santos',
    'SAO-rafael': 'Rafael Cabral goleiro',
    'COR-memphis': 'Memphis Depay',
    'CAM-hulk': 'Hulk (futebolista)',
    'FLA-danilo': 'Danilo Luiz da Silva',
    'FLA-jorginho': 'Jorginho (futebolista ítalo-brasileiro)',
    'FLA-saul': 'Saúl Ñíguez',
    'FLA-plata': 'Gonzalo Plata',
    'FLA-varela': 'Guillermo Varela',
    'FLA-allan': 'Allan Marques Loureiro',
    'PAL-paulinho': 'Paulinho (futebolista, nascido em 2000)',
    'BAH-ronaldo': 'Ronaldo goleiro Bahia',
    'INT-fernando': 'Fernando Reges',
    'INT-bruno-henrique': 'Bruno Henrique Corsini',
    'INT-vitinho': 'Vitinho Victor Vinícius Coelho dos Santos',
    'BOT-vitinho': 'Vitinho lateral Botafogo',
    'BOT-artur': 'Artur Victor Guimarães',
    'FLU-nonato': 'Nonato meia Fluminense',
    'FLU-rene': 'Renê Rodrigues Martins',
    'GRE-marlon': 'Marlon lateral Grêmio',
    'BAH-kanu': 'Kanu zagueiro Bahia',
    'CRU-william': 'William lateral Cruzeiro',
    'CRU-christian': 'Christian Oliveira Roberto',
    'COR-romero': 'Ángel Romero',
    'SAO-alisson': 'Alisson Euler',
    'SAO-luciano': 'Luciano da Rocha Neves',
    'COR-andre': 'André volante Corinthians',
    'SAN-gustavinho': 'Gustavinho volante Santos',
}

def slug(s):
    s = re.sub(r'\(.*?\)', '', s)
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

def baixar(url, tentativas=6):
    """GET com espera e novas tentativas quando a Wikipédia limita (HTTP 429)."""
    espera = 5
    for t in range(tentativas):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or t == tentativas - 1:
                raise
            time.sleep(espera); espera *= 2

def get(params):
    url = API + '?' + urllib.parse.urlencode({**params, 'format': 'json'})
    raw = baixar(url)
    try:
        return json.loads(raw)
    except ValueError:
        # a Wikipédia às vezes responde texto puro ("too many requests") em vez de JSON
        raise RuntimeError('resposta não-JSON (limite de pedidos): ' + raw[:60].decode('utf-8', 'ignore'))

def carregar_manifesto():
    return json.load(open(MANIFESTO, encoding='utf-8')) if os.path.exists(MANIFESTO) else {}

def salvar_manifesto(meta):
    json.dump(meta, open(MANIFESTO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

def ler_jogadores():
    txt = open(DADOS, encoding='utf-8').read()
    clubes = dict(re.findall(r"(\w+):\s*\{\s*n:\s*'([^']+)'", txt))
    bloco = txt[txt.index('const ELENCOS'):txt.index('const LENDAS')]
    out = []
    # aceita apóstrofo escapado nos nomes (ex.: Sant\'Anna)
    # aceita aspas simples ou duplas (o Prettier troca para duplas quando o nome tem apóstrofo, ex.: Sant'Anna)
    for club, q, s in re.findall(r"(\w+):\s*(['\"])((?:\\.|(?!\2)[^\\])*)\2", bloco):
        s = s.replace("\\'", "'").replace('\\"', '"')
        for item in s.split(','):
            pos, nome, _ = item.split(':')
            out.append((club, clubes.get(club, club), pos, nome.strip()))
    return out

POSNOME = {'GOL': 'goleiro', 'LAT': 'lateral', 'ZAG': 'zagueiro', 'MEI': 'meio-campista', 'ATA': 'atacante'}

def achar(club, clube_nome, pos, nome):
    key = f'{club}-{slug(nome)}'
    limpo = re.sub(r'\(.*?\)', '', nome).strip()
    termo = BUSCA_MANUAL.get(key) or f'{limpo} futebolista {clube_nome}'
    d = get({'action': 'query', 'generator': 'search', 'gsrsearch': termo, 'gsrlimit': 5,
             'prop': 'pageimages|description', 'piprop': 'thumbnail|name', 'pithumbsize': 500})
    pages = sorted((d.get('query') or {}).get('pages', {}).values(), key=lambda p: p.get('index', 99))
    for p in pages:
        desc = (p.get('description') or '').lower()
        if 'futebol' in desc and p.get('thumbnail'):
            return key, p
    return key, None

def credito(arquivo):
    d = get({'action': 'query', 'titles': 'File:' + arquivo, 'prop': 'imageinfo', 'iiprop': 'extmetadata|url'})
    for p in d['query']['pages'].values():
        ii = (p.get('imageinfo') or [{}])[0]
        md = ii.get('extmetadata', {})
        limpa = lambda k: html.unescape(re.sub('<[^>]+>', '', md.get(k, {}).get('value', ''))).strip()
        return {'autor': limpa('Artist') or 'desconhecido', 'licenca': limpa('LicenseShortName') or '?',
                'fonte': ii.get('descriptionurl', '')}
    return {}

def main():
    os.makedirs(FOTOS, exist_ok=True)
    meta = carregar_manifesto()
    jogadores = ler_jogadores()
    ok = falha = 0
    for club, cnome, pos, nome in jogadores:
        key = f'{club}-{slug(nome)}'
        arq = os.path.join(FOTOS, key + '.jpg')
        if os.path.exists(arq):
            meta.setdefault(key, {'arquivo': key + '.jpg', 'manual': True}); ok += 1; continue
        try:
            key, p = achar(club, cnome, pos, nome)
            if not p:
                print(f'  —  sem foto: {nome} ({cnome})'); falha += 1; continue
            open(arq, 'wb').write(baixar(p['thumbnail']['source']))
            meta[key] = {'arquivo': key + '.jpg', 'pagina': p['title'], **credito(p['pageimage'])}
            print(f'  ✓  {nome} ({cnome}) → {p["title"]}'); ok += 1
        except Exception as e:
            print(f'  !  erro em {nome}: {e}'); falha += 1
        time.sleep(2)
    salvar_manifesto(meta)
    print(f'\n{ok} com foto, {falha} sem foto. Confira em fotos/conferir.html')
    # página de conferência
    linhas = ''.join(
        f'<figure><img src="{v["arquivo"]}"><figcaption><b>{k}</b><br>{html.escape(v.get("pagina", "manual"))}</figcaption></figure>'
        for k, v in sorted(meta.items()))
    open(os.path.join(FOTOS, 'conferir.html'), 'w', encoding='utf-8').write(
        '<!doctype html><meta charset="utf-8"><title>Conferir fotos</title><style>body{font-family:sans-serif;background:#111;color:#eee;display:flex;flex-wrap:wrap;gap:10px;padding:10px}'
        'figure{margin:0;width:140px}img{width:140px;height:170px;object-fit:cover;object-position:top;border-radius:8px}figcaption{font-size:11px}</style>' + linhas)

if __name__ == '__main__':
    main()
