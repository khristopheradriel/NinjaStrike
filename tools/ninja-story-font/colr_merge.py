#!/usr/bin/env python3
"""
Junta NinjaStory-Outline + NinjaStory-Fill numa única fonte colorida COLR/CPAL:
cada letra = camada escura (contorno) + camada âmbar-dourada (miolo), como nas folhas.
  • COLRv1 (Chrome, Edge, Firefox): miolo em GRADIENTE vertical #E5A93C → #D49333 → #B56B1E,
    da altura de maiúscula até a linha de base — a mesma rampa em toda letra e em todo tamanho;
  • COLRv0 (reserva, ex.: Safari): miolo em âmbar sólido #D49333;
  • sem COLR: só a silhueta.
Por ser UMA fonte só, contorno e miolo nunca se desalinham (no DOM e no canvas).
Uso: python3 colr_merge.py Outline.ttf Fill.ttf Saida.ttf   (gera também Saida.woff2)
Requer: pip install fonttools brotli
"""
import copy, sys
from fontTools.ttLib import TTFont
from fontTools.colorLib.builder import buildCOLR, buildCPAL, populateCOLRv0

DARK = (0x1f / 255, 0x17 / 255, 0x12 / 255, 1.0)   # contorno (#1F1712)
GOLD = (0xd4 / 255, 0x93 / 255, 0x33 / 255, 1.0)   # miolo âmbar-dourado (#D49333, meio de #E5A93C→#B56B1E; COLRv0 = cor sólida)
RAMP = [(0.0, (0xe5 / 255, 0xa9 / 255, 0x3c / 255, 1.0)),  # topo  #E5A93C
        (0.5, GOLD),                                        # meio  #D49333
        (1.0, (0xb5 / 255, 0x6b / 255, 0x1e / 255, 1.0))]  # base  #B56B1E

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
# paleta: 0 contorno · 1 âmbar sólido (v0) · 2..4 paradas do gradiente (v1)
out_font['CPAL'] = buildCPAL([[DARK, GOLD] + [c for _, c in RAMP]])
cap = getattr(out_font['OS/2'], 'sCapHeight', 0) or 700
grad = {'Format': 4,  # PaintLinearGradient (vertical: p0 topo → p1 base; p2 define a perpendicular)
        'ColorLine': {'Extend': 0, 'ColorStop': [{'StopOffset': k, 'PaletteIndex': 2 + i, 'Alpha': 1.0} for i, (k, _) in enumerate(RAMP)]},
        'x0': 0, 'y0': cap, 'x1': 0, 'y1': 0, 'x2': 1000, 'y2': cap}
v1 = {name: {'Format': 1, 'Layers': [  # PaintColrLayers
          {'Format': 10, 'Glyph': line, 'Paint': {'Format': 2, 'PaletteIndex': 0, 'Alpha': 1.0}},   # contorno escuro
          {'Format': 10, 'Glyph': fill, 'Paint': grad}]}                                          # miolo em gradiente
      for name, ((line, _), (fill, _)) in layers.items()}
colr = buildCOLR(v1, version=1, glyphMap=out_font.getReverseGlyphMap())
# COLRv1 com os registros v0 junto: quem só entende v0 usa a versão sólida (contorno + âmbar)
populateCOLRv0(colr.table, layers, out_font.getReverseGlyphMap())
out_font['COLR'] = colr
for rec in out_font['name'].names:
    if rec.nameID in (1, 4, 16):
        rec.string = 'Ninja Story Color'
    elif rec.nameID == 6:
        rec.string = 'NinjaStoryColor-Regular'
out_font.save(dst)
out_font.flavor = 'woff2'
out_font.save(dst.rsplit('.', 1)[0] + '.woff2')
print('ok', dst, f'({len(layers)} glifos coloridos)')
