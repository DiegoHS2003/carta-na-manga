#!/usr/bin/env python3
"""
Confere se cada foto baixada da Wikipédia é mesmo do jogador certo:
a introdução do artigo precisa citar o CLUBE ATUAL dele (ex.: "Bahia").
Se não citar, a foto é marcada como "duvidosa" e o jogo usa a silhueta.

Uso: python3 ferramentas/validar_fotos.py
"""
import importlib.util, json, os, re, time, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('bf', os.path.join(AQUI, 'baixar_fotos.py'))
bf = importlib.util.module_from_spec(spec); spec.loader.exec_module(bf)

NOMES = {
    'FLA': ['flamengo'], 'PAL': ['palmeiras'], 'COR': ['corinthians'], 'SAO': ['sao paulo'],
    'BOT': ['botafogo'], 'FLU': ['fluminense'], 'CAM': ['atletico mineiro', 'atletico-mg', 'atletico'],
    'CRU': ['cruzeiro'], 'INT': ['internacional'], 'GRE': ['gremio'], 'VAS': ['vasco'], 'BAH': ['bahia'], 'SAN': ['santos'],
    'CAP': ['athletico', 'atletico paranaense'], 'CFC': ['coritiba'], 'CHA': ['chapecoense'], 'REM': ['remo'],
    'MIR': ['mirassol'], 'RBB': ['bragantino'], 'VIT': ['vitoria'],
}
norm = lambda s: unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()

def main():
    meta = bf.carregar_manifesto()
    ok = duv = 0
    for key, v in sorted(meta.items()):
        if v.get('verificada') or v.get('manual') or not v.get('pagina') or v.get('camisa'):
            continue
        club = key.split('-')[0]
        try:
            d = bf.get({'action': 'query', 'prop': 'extracts', 'exintro': 1, 'explaintext': 1, 'redirects': 1, 'titles': v['pagina']})
            texto = norm(' '.join(p.get('extract', '') for p in d['query']['pages'].values()))
        except Exception as e:
            # bloqueio/limite da Wikipédia: NÃO marca como duvidosa, só espera e segue
            print('  ! sem resposta (limite da Wikipédia?)', key, str(e)[:80]); time.sleep(30); continue
        if len(texto) < 40:
            print('  ? resposta vazia, tento depois:', key); time.sleep(10); continue
        if any(n in texto for n in NOMES.get(club, [])):
            v['verificada'] = True; v.pop('duvidosa', None); ok += 1
            print(f'  ✓  {key} ({v["pagina"]})')
        else:
            v['duvidosa'] = True; duv += 1
            print(f'  ✗  {key}: "{v["pagina"]}" não cita o clube — vai usar silhueta')
        time.sleep(2.5)
    bf.salvar_manifesto(meta)
    print(f'\n{ok} confirmadas, {duv} duvidosas.')

if __name__ == '__main__':
    main()
