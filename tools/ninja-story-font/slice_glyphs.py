#!/usr/bin/env python3
"""
Ninja Story — recorte das folhas de glifos e geração do atlas (PNG + JSON).

Entrada (./assets/fonts/):
  ninja_story_a_m.jpeg         A–M
  ninja_story_n_z_0_4.jpeg     N–Z e 0–4
  ninja_story_5_9_punct.jpeg   5–9 e pontuação  ! ? : - + / & # @ * .
  ninja_story_accents_pt.jpeg  Á É Í Ó Ú Â Ê Ô Ã Õ Ç

Saída (./assets/fonts/):
  ninja_story_atlas.png       todos os glifos recortados, fundo transparente, empacotados
  ninja_story_atlas.json       mapa: x, y, width, height, advance, baseline, offsetY, xOffset
                               por caractere + fallback de minúsculas + kerning básico

Como funciona:
  1. Fundo branco → transparente sem halo: o branco que toca a borda da folha (e os "miolos"
     brancos cercados pelo contorno escuro, ex.: dentro do O/A/@) vira alpha 0. Na faixa de
     antisserrilhado (≤ 3 px do fundo) o alpha sai da luminância e a cor é "des-misturada" do
     branco — a borda fica escura e limpa, sem franja clara.
  2. Bounding box por componente conexo; acentos, pingos (! ? :) e lascas soltas do pincel
     são unidos ao glifo de baixo/ao lado. A ordem (linha → coluna) é casada com a sequência
     esperada de cada folha; se a contagem não bater, o script para com erro.
  3. Métricas: linha de base por linha da folha (mediana do pé dos glifos "apoiados"),
     altura de maiúscula por folha → todas as folhas são normalizadas para a mesma
     capHeight (CAP px no atlas). Espaçamento em coordenadas inclinadas (itálico): o avanço
     usa as bordas do glifo "desentortado" pelo ângulo do pincel, e o kerning básico aproxima
     pares com vãos grandes (AV, TA, LT, …).

Uso:  python3 tools/ninja-story-font/slice_glyphs.py [--cap 150] [--vector-src DIR]
      --vector-src DIR  exporta também, por glifo, as camadas 1-bit em resolução original
                        (contorno = silhueta inteira; miolo = área dourada) para o potrace
                        — ver tools/ninja-story-font/VETORIZACAO.md.
Requer: Python 3, Pillow, numpy, scipy.
"""
import argparse, json, math, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FONT_DIR = os.path.join(ROOT, 'assets', 'fonts')

SHEETS = [
    ('ninja_story_a_m.jpeg',        'ABCDEFGHIJKLM'),
    ('ninja_story_n_z_0_4.jpeg',    'NOPQRSTUVWXYZ01234'),
    ('ninja_story_5_9_punct.jpeg',  '56789!?:-+/&#@*.'),
    ('ninja_story_accents_pt.jpeg', 'ÁÉÍÓÚÂÊÔÃÕÇ'),
]
# glifos que NÃO apoiam na linha de base (não entram no cálculo dela)
OFF_BASELINE = set('-+*Ç')
# glifos usados para medir a altura de maiúscula da folha
CAP_REF = set('ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789ÁÉÍÓÚÂÊÔÃÕ')
ACCENTED = set('ÁÉÍÓÚÂÊÔÃÕÇ')
BASE_OF = dict(zip('ÁÉÍÓÚÂÊÔÃÕÇ', 'AEIOUAEOAOC'))

WHITE_MIN = 226      # canal mínimo para considerar "branco do papel"
WHITE_SAT = 24       # max-min máximo (branco é neutro; dourado claro não é)
EDGE_PX = 3.0        # largura da faixa de antisserrilhado tratada (px da folha)
OUTLINE_L = 34.0     # luminância típica do contorno escuro (para o alpha da borda)


def load_rgb(path):
    return np.asarray(Image.open(path).convert('RGB')).astype(np.float32)


def matte(rgb):
    """RGB (fundo branco) → RGBA com fundo transparente e borda sem halo."""
    h, w, _ = rgb.shape
    mn, mx = rgb.min(2), rgb.max(2)
    L = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    white = (mn >= WHITE_MIN) & ((mx - mn) <= WHITE_SAT)
    lab, n = ndi.label(white)
    bg = np.zeros((h, w), bool)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    objs = ndi.find_objects(lab)
    dark = L < 95
    for i, sl in enumerate(objs, 1):
        if sl is None:
            continue
        if i in border:
            bg[sl] |= lab[sl] == i
            continue
        # miolo branco: só é fundo se a borda dele for o contorno escuro (não brilho do dourado)
        y0, y1 = max(sl[0].start - 4, 0), min(sl[0].stop + 4, h)
        x0, x1 = max(sl[1].start - 4, 0), min(sl[1].stop + 4, w)
        comp = lab[y0:y1, x0:x1] == i
        ring = ndi.binary_dilation(comp, iterations=3) & ~comp
        if ring.any() and dark[y0:y1, x0:x1][ring].mean() > 0.45:
            bg[y0:y1, x0:x1] |= comp
    fg = ~bg
    # remove sujeira/ruído de JPEG isolado
    flab, fn = ndi.label(fg)
    if fn:
        sizes = ndi.sum(np.ones_like(flab), flab, range(1, fn + 1))
        small = np.isin(flab, np.nonzero(sizes < 120)[0] + 1)
        fg &= ~small
    dist = ndi.distance_transform_edt(fg)
    alpha = np.where(fg, 1.0, 0.0).astype(np.float32)
    edge = fg & (dist <= EDGE_PX)
    a_edge = np.clip((255.0 - L) / (255.0 - OUTLINE_L), 0.0, 1.0)
    alpha[edge] = a_edge[edge]
    alpha[alpha < 0.03] = 0.0
    # des-mistura do branco: C = (P - (1-a)·255) / a  → borda escura, sem franja clara
    out = rgb.copy()
    a3 = np.maximum(alpha, 1e-3)[..., None]
    unblend = np.clip((rgb - (1 - a3) * 255.0) / a3, 0, 255)
    out[edge] = unblend[edge]
    rgba = np.dstack([out, alpha * 255.0]).round().clip(0, 255).astype(np.uint8)
    rgba[alpha == 0] = 0
    return rgba, alpha > 0.5, L


def bands(mask, min_gap=6, min_rows=20):
    prof = mask.any(1)
    rows, start, gap = [], None, 0
    for y, v in enumerate(prof):
        if v:
            if start is None:
                start = y
            gap = 0
            end = y
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                if end - start >= min_rows:
                    rows.append((start, end + 1))
                start = None
    if start is not None and end - start >= min_rows:
        rows.append((start, end + 1))
    return rows


def group_glyphs(mask):
    """Componentes → glifos (acentos, pingos e lascas unidos), ordem linha → coluna."""
    lab, n = ndi.label(mask, structure=np.ones((3, 3)))
    objs = ndi.find_objects(lab)
    sizes = ndi.sum(mask, lab, range(1, n + 1))
    comps = []
    for i, sl in enumerate(objs, 1):
        if sl is None or sizes[i - 1] < 60:
            continue
        comps.append(dict(ids=[i], y0=sl[0].start, y1=sl[0].stop, x0=sl[1].start, x1=sl[1].stop, area=float(sizes[i - 1])))
    out = []
    for (r0, r1) in bands(mask):
        row = [c for c in comps if r0 <= (c['y0'] + c['y1']) / 2 < r1]
        row.sort(key=lambda c: -c['area'])
        big = [c for c in row if c['area'] >= 2500]
        small = [c for c in row if c['area'] < 2500]
        groups = []
        for c in big:
            merged = False
            for g in groups:
                ox = min(g['x1'], c['x1']) - max(g['x0'], c['x0'])
                oy = min(g['y1'], c['y1']) - max(g['y0'], c['y0'])
                wmin = min(g['x1'] - g['x0'], c['x1'] - c['x0'])
                hmin = min(g['y1'] - g['y0'], c['y1'] - c['y0'])
                # um em cima do outro (acento, pingo do ! ? :) → mesmo glifo
                if ox > 0.5 * wmin and oy < 0.2 * hmin:
                    merge_into(g, c); merged = True; break
            if not merged:
                groups.append(dict(c, ids=list(c['ids'])))
        for c in small:  # lascas: junta ao glifo mais próximo
            best = min(groups, key=lambda g: box_dist(g, c))
            if box_dist(best, c) < 40:
                merge_into(best, c)
            else:
                groups.append(dict(c, ids=list(c['ids'])))
        groups.sort(key=lambda g: g['x0'])
        out.append((r0, r1, groups))
    return lab, out


def merge_into(g, c):
    g['ids'] += c['ids']
    g['x0'], g['y0'] = min(g['x0'], c['x0']), min(g['y0'], c['y0'])
    g['x1'], g['y1'] = max(g['x1'], c['x1']), max(g['y1'], c['y1'])
    g['area'] += c['area']


def box_dist(a, b):
    dx = max(a['x0'] - b['x1'], b['x0'] - a['x1'], 0)
    dy = max(a['y0'] - b['y1'], b['y0'] - a['y1'], 0)
    return math.hypot(dx, dy)


def body_top(lab, g):
    """Topo do corpo da letra (ignora acento solto por cima)."""
    if len(g['ids']) == 1:
        return g['y0']
    sub = lab[g['y0']:g['y1'], g['x0']:g['x1']]
    areas = {i: (sub == i).sum() for i in g['ids']}
    main = max(areas, key=areas.get)
    ys = np.nonzero((sub == main).any(1))[0]
    return g['y0'] + int(ys[0])


def pack(items, width=2048, pad=3):
    items = sorted(items, key=lambda it: -it['h'])
    x = y = shelf = 0
    for it in items:
        if x + it['w'] + pad > width:
            x, y, shelf = 0, y + shelf + pad, 0
        it['ax'], it['ay'] = x + pad, y + pad
        x += it['w'] + pad
        shelf = max(shelf, it['h'] + pad)
    return width, y + shelf + pad


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cap', type=int, default=150, help='altura de maiúscula no atlas (px)')
    ap.add_argument('--slant', type=float, default=0.0, help='ângulo do itálico (graus) para o espaçamento (0 = arte reta, como as folhas atuais)')
    ap.add_argument('--vector-src', help='pasta para exportar camadas 1-bit por glifo (potrace)')
    ap.add_argument('--no-harmonize', dest='harmonize', action='store_false',
                    help='não igualar o tom do dourado entre as folhas')
    ap.add_argument('--debug', help='pasta para imagens de conferência (caixas e linhas de base)')
    args = ap.parse_args()
    CAP, t = args.cap, math.tan(math.radians(args.slant))

    glyphs = {}
    for fname, seq in SHEETS:
        path = os.path.join(FONT_DIR, fname)
        if not os.path.exists(path):
            sys.exit(f'faltando: {path}')
        rgb = load_rgb(path)
        rgba, solid, L = matte(rgb)
        lab, rows = group_glyphs(solid)
        found = sum(len(g) for _, _, g in rows)
        if found != len(seq):
            detail = ' / '.join(str(len(g)) for _, _, g in rows)
            sys.exit(f'{fname}: {found} glifos encontrados (linhas: {detail}), esperado {len(seq)} "{seq}"')
        k = 0
        sheet_items = []
        for r0, r1, groups in rows:
            row_chars = seq[k:k + len(groups)]; k += len(groups)
            for ch, g in zip(row_chars, groups):
                g['ch'] = ch
                g['top'] = body_top(lab, g)
            on = [g['y1'] for g in groups if g['ch'] not in OFF_BASELINE]
            base = float(np.median(on)) if on else None
            for g in groups:
                g['row_base'] = base
            sheet_items += groups
        if all(g['ch'] in ACCENTED for g in sheet_items) and glyphs:
            # acentos encostam na letra (Á, Ã…) e confundem o "topo"; a escala sai da
            # largura: Á tem a mesma largura que o A da outra folha (o acento cabe dentro)
            ratios = []
            for g in sheet_items:
                b = BASE_OF.get(g['ch'])
                if b in glyphs:
                    ratios.append(glyphs[b]['src']['w'] * glyphs[b]['scale'] / (g['x1'] - g['x0']))
            cap_src = CAP / float(np.median(ratios))
        else:
            caps = [g['row_base'] - g['top'] for g in sheet_items if g['row_base'] and g['ch'] in CAP_REF]
            cap_src = float(np.median(caps))
        for g in sheet_items:
            if g['row_base'] is None:  # linha sem glifo apoiado (ex.: Ç sozinho)
                b = BASE_OF.get(g['ch'])
                if b in glyphs:  # mesmo topo→base da letra-base (C), na escala desta folha
                    Gb = glyphs[b]
                    g['row_base'] = g['y0'] + (Gb['base'] - Gb['top_pad']) / (CAP / cap_src)
                else:
                    g['row_base'] = g['top'] + cap_src
        scale = CAP / cap_src
        print(f'{fname}: {len(sheet_items)} glifos, capHeight {cap_src:.0f}px na folha → escala {scale:.3f}')
        for g in sheet_items:
            pad = 4
            y0, y1 = max(g['y0'] - pad, 0), min(g['y1'] + pad, rgba.shape[0])
            x0, x1 = max(g['x0'] - pad, 0), min(g['x1'] + pad, rgba.shape[1])
            keep = np.isin(lab[y0:y1, x0:x1], g['ids'])
            keep = ndi.binary_dilation(keep, iterations=int(EDGE_PX) + 1)  # leva a borda suave junto
            crop = rgba[y0:y1, x0:x1].copy()
            crop[~keep] = 0
            # caixa final = pixels com alpha
            ys, xs = np.nonzero(crop[..., 3] > 0)
            cy0, cy1, cx0, cx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            crop = crop[cy0:cy1, cx0:cx1]
            src = dict(x=int(x0 + cx0), y=int(y0 + cy0), w=int(cx1 - cx0), h=int(cy1 - cy0))
            im = Image.fromarray(crop, 'RGBA')
            w2, h2 = max(1, round(src['w'] * scale)), max(1, round(src['h'] * scale))
            im = premul_resize(im, (w2, h2))
            base_local = (g['row_base'] - src['y']) * scale  # topo da imagem → linha de base
            if args.harmonize:
                im = harmonize(im, REF_GOLD)
            glyphs[g['ch']] = dict(top_pad=(g['y0'] - src['y']) * scale, img=im, w=w2, h=h2, base=base_local, sheet=fname, src=src,
                                   solid=crop[..., 3] > 127, scale=scale,
                                   lum=L[src['y']:src['y'] + src['h'], src['x']:src['x'] + src['w']])
        if REF_GOLD is None and args.harmonize:
            globals()['REF_GOLD'] = gold_stats(Image.fromarray(rgba))  # 1ª folha (A–M) = referência
        if args.debug:
            debug_sheet(rgb, sheet_items, os.path.join(args.debug, fname))

    # ---- espaçamento em coordenadas inclinadas ----
    NB = 28
    lo, hi = -1.05 * CAP, 0.25 * CAP  # faixa vertical analisada (relativa à linha de base)
    for ch, G in glyphs.items():
        a = np.asarray(G['img'])[..., 3] > 110
        ys, xs = np.nonzero(a)
        yb = ys - G['base']                      # y relativo à linha de base (negativo = acima)
        sx = xs + yb * t                         # x "desinclinado" (itálico → reto)
        # bordas pelo perfil de cada linha, ignorando lascas finas (percentis)
        left = np.percentile(sx, 1.5); right = np.percentile(sx, 98.5)
        G['l'], G['r'] = float(left), float(right)
        prof_l = np.full(NB, np.inf); prof_r = np.full(NB, -np.inf)
        bi = np.clip(((yb - lo) / (hi - lo) * NB).astype(int), 0, NB - 1)
        np.minimum.at(prof_l, bi, sx); np.maximum.at(prof_r, bi, sx)
        G['pl'], G['pr'] = prof_l - left, right - prof_r     # espaço livre por faixa
    SIDE = 0.05 * CAP                                         # respiro lateral padrão
    out_glyphs = {}
    items = [dict(ch=ch, w=G['w'], h=G['h']) for ch, G in glyphs.items()]
    aw, ah = pack(items)
    atlas = Image.new('RGBA', (aw, ah), (0, 0, 0, 0))
    for it in items:
        G = glyphs[it['ch']]
        atlas.paste(G['img'], (it['ax'], it['ay']))
        # caneta na linha de base; a imagem começa em xOffset (o itálico "entra" no vizinho)
        x_off = -(G['l']) + SIDE
        out_glyphs[it['ch']] = dict(
            x=it['ax'], y=it['ay'], width=G['w'], height=G['h'],
            advance=round(G['r'] - G['l'] + 2 * SIDE, 1),
            baseline=round(G['base'], 1),          # px do topo da imagem até a linha de base
            offsetY=round(-G['base'], 1),          # topo da imagem relativo à linha de base
            xOffset=round(x_off, 1),
            sheet=G['sheet'], src=G['src'])

    # ---- kerning básico: aproxima pares com vão grande em todas as alturas ----
    kerning = {}
    chars = [c for c in glyphs if c not in '-+*.:!?/&#@']
    for a in chars:
        for b in chars:
            pr, pl = glyphs[a]['pr'], glyphs[b]['pl']
            both = np.isfinite(pr) & np.isfinite(pl)
            # considera também a faixa vizinha (pincel cruza de leve)
            if not both.any():
                continue
            m = float(np.min(pr[both] + pl[both]))
            if m > 0.10 * CAP:
                k = -min(0.65 * m, 0.30 * CAP)
                if k <= -0.04 * CAP:
                    kerning[a + b] = round(k, 1)
    # alguns pares clássicos que o perfil sozinho não pega bem
    for pair, k in {'T.': -0.20, 'V.': -0.16, 'W.': -0.14, 'Y.': -0.18, 'F.': -0.14, 'P.': -0.14,
                    'L-': -0.10, '-T': -0.06, 'AV': -0.07, 'VA': -0.07, 'AW': -0.05, 'WA': -0.05,
                    'LV': -0.08, 'LY': -0.08, 'LW': -0.06}.items():
        kerning.setdefault(pair, round(k * CAP, 1))

    fallback = {}
    for ch in glyphs:
        lo_ = ch.lower()
        if lo_ != ch:
            fallback[lo_] = ch
    # extras comuns no jogo: sem glifo próprio → glifo parecido (o resto cai no sistema)
    for k, v in {',': '.', ';': ':', '–': '-', '—': '-', '_': '-', '·': '.',
                 'À': 'A', 'à': 'A', 'Ü': 'U', 'ü': 'U', 'ç': 'Ç'}.items():
        if v in glyphs:
            fallback.setdefault(k, v)

    asc = max(g['baseline'] for g in out_glyphs.values())
    desc = max(g['height'] - g['baseline'] for g in out_glyphs.values())
    meta = dict(
        name='Ninja Story', version=1, image='ninja_story_atlas.png',
        atlasWidth=aw, atlasHeight=ah, capHeight=CAP,
        ascent=round(asc, 1), descent=round(desc, 1), lineHeight=round(CAP * 1.45, 1),
        spaceAdvance=round(CAP * 0.34, 1), italicAngle=-args.slant,
        notes='Unidades em px do atlas. Desenho: caneta na linha de base; imagem em '
              '(pen + xOffset, base + offsetY); avança advance + kerning[par] + tracking.',
        glyphs=out_glyphs, fallback=fallback, kerning=kerning)
    atlas.save(os.path.join(FONT_DIR, 'ninja_story_atlas.png'), optimize=True)
    with open(os.path.join(FONT_DIR, 'ninja_story_atlas.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, separators=(',', ':'))
    print(f'atlas {aw}×{ah}, {len(out_glyphs)} glifos, {len(kerning)} pares de kerning')

    if args.vector_src:
        globals()['CAP_REF_PX'] = CAP
        export_layers(glyphs, args.vector_src)
        with open(os.path.join(args.vector_src, 'kerning.json'), 'w', encoding='utf-8') as f:
            json.dump(dict(capHeight=CAP, side=SIDE, spaceAdvance=meta['spaceAdvance'], italicAngle=-args.slant,
                           kerning=kerning), f, ensure_ascii=False, indent=1)


# tom de referência do miolo dourado (folha A–M): média e desvio por canal (RGB)
REF_GOLD = None


def gold_stats(rgba):
    a = np.asarray(rgba).astype(np.float32)
    L = a[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
    m = (a[..., 3] > 250) & (L > 110)
    px = a[..., :3][m]
    return px.mean(0), px.std(0) + 1e-3


def harmonize(im, ref):
    """As folhas vieram com dourados diferentes (A–M claro, N–Z mais alaranjado).
       Transfere média/desvio do miolo dourado para o da referência; o contorno escuro
       (luminância baixa) fica intacto, com transição suave entre os dois."""
    if ref is None:
        return im
    a = np.asarray(im).astype(np.float32)
    mu, sd = gold_stats(im)
    rmu, rsd = ref
    rgb = a[..., :3]
    moved = (rgb - mu) / sd * rsd + rmu
    L = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    w = np.clip((L - 70) / 50, 0, 1)[..., None]
    a[..., :3] = np.clip(rgb * (1 - w) + moved * w, 0, 255)
    return Image.fromarray(a.round().astype(np.uint8), 'RGBA')


def premul_resize(im, size):
    """Redimensiona com alpha pré-multiplicado (evita franja escura/clara na borda)."""
    a = np.asarray(im).astype(np.float32) / 255.0
    a[..., :3] *= a[..., 3:4]
    planes = [Image.fromarray(a[..., i]).resize(size, Image.LANCZOS) for i in range(4)]
    b = np.dstack([np.asarray(p) for p in planes]).clip(0, 1)
    al = b[..., 3:4]
    b[..., :3] = np.where(al > 1e-4, b[..., :3] / np.maximum(al, 1e-4), 0)
    return Image.fromarray((b * 255).round().astype(np.uint8), 'RGBA')


def export_layers(glyphs, out_dir):
    """Camadas 1-bit (PBM) em resolução original para o potrace:
       <cp>_outline.pbm = silhueta inteira (contorno escuro + miolo)
       <cp>_fill.pbm    = só o miolo dourado (sem o contorno escuro)"""
    os.makedirs(out_dir, exist_ok=True)
    info = {}
    for ch, G in glyphs.items():
        name = f'u{ord(ch):04X}'
        sil = G['solid']
        fill = sil & (G['lum'] > 95)
        fill = ndi.binary_opening(fill, iterations=1)
        for tag, m in (('outline', sil), ('fill', fill)):
            Image.fromarray(np.where(m, 0, 255).astype(np.uint8)).convert('1').save(os.path.join(out_dir, f'{name}_{tag}.pbm'))
        ys, xs = np.nonzero(sil)
        info[name] = dict(char=ch, w=G['src']['w'], h=G['src']['h'],
                          # px da folha → unidades da fonte: unitsPerPx × px (capHeight = CAP_UNITS)
                          capPx=round(CAP_REF_PX / G['scale'], 2),
                          baseline=round(G['base'] / G['scale'], 1),
                          left=round(G['l'] / G['scale'], 1), right=round(G['r'] / G['scale'], 1),
                          ink=[int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1])
    with open(os.path.join(out_dir, 'glyphs.json'), 'w', encoding='utf-8') as f:
        json.dump(info, f, ensure_ascii=False, indent=1)
    print(f'camadas para vetorização em {out_dir} ({len(info)} glifos)')


def debug_sheet(rgb, items, path):
    from PIL import ImageDraw
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = Image.fromarray(rgb.astype(np.uint8)); d = ImageDraw.Draw(im)
    for g in items:
        d.rectangle([g['x0'], g['y0'], g['x1'], g['y1']], outline=(255, 0, 0), width=3)
        d.line([g['x0'] - 10, g['row_base'], g['x1'] + 10, g['row_base']], fill=(0, 120, 255), width=3)
        d.line([g['x0'], g['top'], g['x1'], g['top']], fill=(0, 180, 0), width=2)
        d.text((g['x0'] + 4, g['y0'] + 4), g['ch'], fill=(255, 0, 0))
    im.resize((im.width // 2, im.height // 2)).save(path.replace('.png', '_debug.png'))


if __name__ == '__main__':
    main()
