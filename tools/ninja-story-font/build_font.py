#!/usr/bin/env fontforge -script
"""
Monta as fontes vetoriais Ninja Story no FontForge a partir dos SVGs do potrace.
Uso: fontforge -script build_font.py <pasta-com-svgs> <pasta-de-saída>

Gera duas fontes que se sobrepõem perfeitamente (mesmas métricas e kerning):
  NinjaStory-Outline  silhueta inteira (pinte de escuro: é o contorno grosso da arte)
  NinjaStory-Fill     só o miolo (pinte de dourado / gradiente)
Na web: duas camadas de texto, a Fill por cima da Outline (ver VETORIZACAO.md),
ou a fonte colorida única gerada por colr_merge.py.

A inclinação itálica NÃO é sintetizada: os contornos são traçados da arte já inclinada;
só registramos o ângulo (italicAngle) e espaçamos pelas bordas inclinadas, como no atlas.
"""
import json, os, sys
import fontforge, psMat

src, out = sys.argv[1], sys.argv[2]
info = json.load(open(os.path.join(src, 'glyphs.json'), encoding='utf-8'))
meta = json.load(open(os.path.join(src, 'kerning.json'), encoding='utf-8'))
EM, CAP_U = 1000, 700                 # 1 em = 1000 unidades; maiúscula = 700
ATLAS_U = CAP_U / meta['capHeight']   # unidades por px do atlas (kerning/espaço)
SIDE_U = meta['side'] * ATLAS_U


def build(layer, family):
    f = fontforge.font()
    f.encoding = 'UnicodeFull'
    f.em = EM
    f.fontname = family.replace(' ', '') + '-Regular'
    f.familyname = family
    f.fullname = family
    f.weight = 'Regular'
    f.italicangle = meta['italicAngle']
    f.ascent, f.descent = 860, 140
    f.copyright = 'Ninja Strike — glifos Ninja Story'
    f.os2_typoascent, f.os2_typodescent, f.os2_typolinegap = 860, -140, 120
    f.hhea_ascent, f.hhea_descent = 1000, -260
    f.os2_winascent, f.os2_windescent = 1000, 260
    f.os2_capheight = CAP_U
    f.os2_xheight = CAP_U        # só maiúsculas: minúsculas apontam para elas
    for name, g in info.items():
        cp = ord(g['char'])
        svg = os.path.join(src, f'{name}_{layer}.svg')
        if not os.path.exists(svg):
            print('faltando', svg); continue
        upx = CAP_U / g['capPx']                    # unidades por px da folha
        gl = f.createChar(cp, 'uni%04X' % cp)
        gl.importOutlines(svg)
        gl.removeOverlap(); gl.simplify(0.6); gl.round()
        # encaixa o desenho importado no retângulo da tinta (px da folha → unidades),
        # seja qual for a escala com que o SVG entrou
        x0, y0, x1, y1 = gl.boundingBox()
        if x1 <= x0 or y1 <= y0:
            continue
        ix0, iy0, ix1, iy1 = info[name]['ink'] if layer == 'outline' else _ink_of(name)
        sx = (ix1 - ix0) * upx / (x1 - x0)
        sy = (iy1 - iy0) * upx / (y1 - y0)
        gl.transform(psMat.translate(-x0, -y0))
        gl.transform(psMat.scale(sx, sy))
        # px (y para baixo) → unidades (y para cima, 0 = linha de base)
        tx = (ix0 - g['left']) * upx + SIDE_U
        ty = (g['baseline'] - iy1) * upx
        gl.transform(psMat.translate(tx, ty))
        gl.width = int(round((g['right'] - g['left']) * upx + 2 * SIDE_U))
        gl.round()
    # minúsculas → mesmas formas das maiúsculas (referências)
    for name, g in info.items():
        up = g['char']; lo = up.lower()
        if lo != up and ord(lo) not in f:
            gl = f.createChar(ord(lo), 'uni%04X' % ord(lo))
            gl.addReference('uni%04X' % ord(up)); gl.width = f[ord(up)].width
    sp = f.createChar(0x20, 'space'); sp.width = int(round(meta['spaceAdvance'] * ATLAS_U))
    nb = f.createChar(0xA0, 'uni00A0'); nb.width = sp.width
    # kerning do atlas
    f.addLookup('kern', 'gpos_pair', (), (('kern', (('DFLT', ('dflt',)), ('latn', ('dflt',)))),))
    f.addLookupSubtable('kern', 'kern-1')
    for pair, v in meta['kerning'].items():
        a, b = pair[0], pair[1]
        for A in {a, a.lower()}:
            for B in {b, b.lower()}:
                if ord(A) in f and ord(B) in f:
                    f[ord(A)].addPosSub('kern-1', f[ord(B)].glyphname, int(round(v * ATLAS_U)))
    os.makedirs(out, exist_ok=True)
    base = os.path.join(out, 'NinjaStory-' + layer.capitalize())
    f.generate(base + '.ttf')
    try:
        f.generate(base + '.woff2')
    except Exception as e:  # FontForge sem suporte a woff2 → use fontTools (VETORIZACAO.md)
        print('woff2 pelo FontForge indisponível:', e)
    f.save(base + '.sfd')
    print('ok', base)


_ink_cache = {}
def _ink_of(name):
    """Retângulo de tinta da camada "fill" (lido do próprio PBM)."""
    if name not in _ink_cache:
        with open(os.path.join(src, f'{name}_fill.pbm'), 'rb') as fh:
            data = fh.read()
        # PBM binário (P4): cabeçalho "P4\n<w> <h>\n" + bits
        parts = data.split(b'\n', 2)
        w, h = map(int, parts[1].split())
        bits = parts[2]; row = (w + 7) // 8
        xs, ys = [], []
        for y in range(h):
            r = bits[y * row:(y + 1) * row]
            for bx, byte in enumerate(r):
                if byte:
                    for k in range(8):
                        if byte & (0x80 >> k):
                            x = bx * 8 + k
                            if x < w: xs.append(x); ys.append(y)
        _ink_cache[name] = [min(xs), min(ys), max(xs) + 1, max(ys) + 1]
    return _ink_cache[name]


build('outline', 'Ninja Story Outline')
build('fill', 'Ninja Story Fill')
