#!/usr/bin/env python3
"""Baixa os escudos oficiais dos 20 clubes (imagem principal do artigo na Wikipédia em português).
Os escudos são marcas dos respectivos clubes. Uso: python3 ferramentas/baixar_escudos.py"""
import json, os, time, urllib.parse, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(RAIZ, 'apps', 'web', 'public', 'escudos')
UA = {'User-Agent': 'CartaNaMangaPrototype/0.1 (jogo educativo)'}
ARTIGOS = {
    'CAP': 'Club Athletico Paranaense', 'CAM': 'Clube Atlético Mineiro', 'BAH': 'Esporte Clube Bahia',
    'BOT': 'Botafogo de Futebol e Regatas', 'RBB': 'Red Bull Bragantino', 'CHA': 'Associação Chapecoense de Futebol',
    'COR': 'Sport Club Corinthians Paulista', 'CFC': 'Coritiba Foot Ball Club', 'CRU': 'Cruzeiro Esporte Clube',
    'FLA': 'Clube de Regatas do Flamengo', 'FLU': 'Fluminense Football Club', 'GRE': 'Grêmio Foot-Ball Porto Alegrense',
    'INT': 'Sport Club Internacional', 'MIR': 'Mirassol Futebol Clube', 'PAL': 'Sociedade Esportiva Palmeiras',
    'REM': 'Clube do Remo', 'SAN': 'Santos Futebol Clube', 'SAO': 'São Paulo Futebol Clube',
    'VAS': 'Club de Regatas Vasco da Gama', 'VIT': 'Esporte Clube Vitória',
}

def get(url):
    for t in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read()
        except Exception:
            time.sleep(5 * (t + 1))
    raise RuntimeError('falhou: ' + url)

def main():
    os.makedirs(DEST, exist_ok=True)
    por_titulo = {v: k for k, v in ARTIGOS.items()}
    q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'prop': 'pageimages', 'piprop': 'original|name',
                                'redirects': 1, 'titles': '|'.join(ARTIGOS.values())})
    d = json.loads(get('https://pt.wikipedia.org/w/api.php?' + q))
    redir = {r['to']: r['from'] for r in d['query'].get('redirects', [])}
    norm = {n['to']: n['from'] for n in d['query'].get('normalized', [])}
    manifest = {}
    for p in d['query']['pages'].values():
        titulo = p['title']
        club = por_titulo.get(titulo) or por_titulo.get(redir.get(titulo, '')) or por_titulo.get(norm.get(redir.get(titulo, titulo), ''))
        src = p.get('original', {}).get('source')
        if not club or not src:
            print('  —', titulo, 'sem imagem'); continue
        ext = os.path.splitext(urllib.parse.urlparse(src).path)[1].lower() or '.png'
        for velho in os.listdir(DEST):
            if velho.startswith(club + '.'): os.remove(os.path.join(DEST, velho))
        open(os.path.join(DEST, club + ext), 'wb').write(get(src.split('?')[0]))
        manifest[club] = {'arquivo': club + ext, 'fonte': p.get('pageimage')}
        print(f'  ✓ {club} {titulo} → {club}{ext}')
        time.sleep(1.5)
    json.dump(manifest, open(os.path.join(RAIZ, 'apps', 'web', 'src', 'data', 'escudos.json'), 'w'), ensure_ascii=False, indent=1)
    faltam = sorted(set(ARTIGOS) - set(manifest))
    print(f'\n{len(manifest)}/20 escudos.' + (f' Faltam: {", ".join(faltam)}' if faltam else ''))

if __name__ == '__main__':
    main()
