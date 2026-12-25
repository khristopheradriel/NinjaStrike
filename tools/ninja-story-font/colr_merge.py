#!/usr/bin/env python3
"""
(Opcional) Junta NinjaStory-Outline + NinjaStory-Fill numa única fonte colorida COLR/CPAL:
cada letra = camada escura (contorno) + camada dourada (miolo), como na arte original.
Navegadores modernos desenham as cores sozinhos; quem não suporta COLR mostra a silhueta.
Uso: python3 colr_merge.py Outline.ttf Fill.ttf Saida.ttf   (gera também Saida.woff2)
Requer: pip install fonttools brotli
"""
import copy, sys
from fontTools.ttLib import TTFont
from fontTools.colorLib.builder import buildCOLR, buildCPAL

DARK = (0x1f / 255, 0x17 / 255, 0x12 / 255, 1.0)   # contorno (#1F1712)
GOLD = (0xd4 / 255, 0x93 / 255, 0x33 / 255, 1.0)   # miolo âmbar-dourado (#D49333, meio de #E5A93C→#B56B1E; COLRv0 = cor sólida)

out_font, fill_font, dst = TTFont(sys.argv[1]), TTFont(sys.argv[2]), sys.argv[3]
glyf, fglyf, hmtx = out_font['glyf'], fill_font['glyf'], out_font['hmtx']
order = out_font.getGlyphOrder()
layers, extra = {}, []
for name in order:
    g = glyf[name]
    if name not in fglyf or (g.numberOfContours == 0):
        continue
    line, fill = name + '.line', name + '.fill'
    glyf.glyphs[line] = copy.deepcopy(g)                       # cópia do contorno
    glyf.glyphs[fill] = copy.deepcopy(fglyf[name])              # miolo da outra fonte
    hmtx[line] = hmtx[name]; hmtx[fill] = fill_font['hmtx'][name]
    extra += [line, fill]
    layers[name] = [(line, 0), (fill, 1)]
glyf.glyphOrder = order + extra
out_font.setGlyphOrder(order + extra)
out_font['maxp'].numGlyphs = len(order) + len(extra)
if 'post' in out_font:
    out_font['post'].extraNames = []
    out_font['post'].mapping = {}
out_font['COLR'] = buildCOLR(layers, version=0)
out_font['CPAL'] = buildCPAL([[DARK, GOLD]])
for rec in out_font['name'].names:
    if rec.nameID in (1, 4, 16):
        rec.string = 'Ninja Story Color'
    elif rec.nameID == 6:
        rec.string = 'NinjaStoryColor-Regular'
out_font.save(dst)
out_font.flavor = 'woff2'
out_font.save(dst.rsplit('.', 1)[0] + '.woff2')
print('ok', dst, f'({len(layers)} glifos coloridos)')
