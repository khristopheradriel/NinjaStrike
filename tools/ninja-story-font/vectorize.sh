#!/usr/bin/env bash
# Ninja Story → fonte vetorial (.ttf/.woff2). Passo a passo completo em VETORIZACAO.md.
#   1) camadas 1-bit por glifo (slice_glyphs.py --vector-src)
#   2) potrace: PBM → SVG (contorno e miolo de cada glifo)
#   3) FontForge: monta NinjaStory-Outline e NinjaStory-Fill (.ttf + .woff2) com métricas e kerning
#   4) (opcional) fontTools: junta as duas numa fonte colorida COLR/CPAL (NinjaStory-Color)
# Uso: tools/ninja-story-font/vectorize.sh [pasta-de-trabalho] [pasta-de-saída]
# Requer: python3 (Pillow, numpy, scipy), potrace, fontforge; opcional: fonttools + brotli.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="${1:-$HERE/build/layers}"
OUT="${2:-$HERE/build/fonts}"
mkdir -p "$WORK" "$OUT"

echo "1/4 camadas 1-bit…"
python3 "$HERE/slice_glyphs.py" --vector-src "$WORK"

echo "2/4 potrace…"
for f in "$WORK"/*.pbm; do
  # -s svg · turdsize: ignora sujeira < 8 px · alphamax 1.0: curvas suaves do pincel
  # opttolerance 0.2: poucas curvas sem perder as lascas · a inclinação vem da própria arte
  potrace "$f" -s -o "${f%.pbm}.svg" --turdsize 8 --alphamax 1.0 --opttolerance 0.2
done

echo "3/4 FontForge…"
fontforge -quiet -script "$HERE/build_font.py" "$WORK" "$OUT"

if python3 -c "import fontTools" 2>/dev/null; then
  echo "4/4 fonte colorida (COLR/CPAL)…"
  python3 "$HERE/colr_merge.py" "$OUT/NinjaStory-Outline.ttf" "$OUT/NinjaStory-Fill.ttf" "$OUT/NinjaStory-Color.ttf"
else
  echo "4/4 pulado (pip install fonttools brotli para gerar a versão colorida)"
fi
ls -la "$OUT"
