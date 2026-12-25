# Ninja Story → fonte vetorial (.ttf / .woff2)

O jogo usa a **Ninja Story** como atlas de imagens (`assets/fonts/ninja_story_atlas.png` + `.json`,
desenhado pelo `NinjaStoryFontRenderer` do `index.html`). Este guia é o passo **opcional** para
transformar os mesmos glifos numa fonte de verdade (.ttf/.woff2), por exemplo para usar em CSS,
num editor de imagem ou para impressão.

A arte tem duas partes que precisam continuar separadas: o **contorno escuro grosso** (com a
"sombra" mais pesada embaixo/à direita) e o **miolo dourado**. Fonte vetorial comum tem só uma
cor, então geramos **duas camadas com métricas idênticas** e, se quiser, juntamos as duas numa
**fonte colorida** (COLR/CPAL). A **inclinação itálica não é sintetizada**: os contornos são
traçados da própria arte. As folhas atuais são retas (`--slant 0`, padrão); para uma arte inclinada,
passe o ângulo (ex.: `--slant 12`) e ele vai para o `italicAngle` e o
espaçamento usa as bordas inclinadas, como no atlas.

---

## Caminho rápido (automático, testado)

Requer `potrace`, `fontforge` (com Python embutido), Python 3 com Pillow + numpy + scipy e,
para a versão colorida, `pip install fonttools brotli`.

```bash
# Debian/Ubuntu
sudo apt-get install -y potrace fontforge
pip install pillow numpy scipy fonttools brotli
```

```bash
tools/ninja-story-font/vectorize.sh
```

Saída em `tools/ninja-story-font/build/fonts/` (a pasta `build/` não vai para o git):

| arquivo | o que é |
|---|---|
| `NinjaStory-Outline.ttf/.woff2` | silhueta inteira: pinte de escuro (é o contorno da arte) |
| `NinjaStory-Fill.ttf/.woff2` | só o miolo: pinte de dourado (cor ou gradiente) |
| `NinjaStory-Color.ttf/.woff2` | as duas juntas numa fonte colorida (COLR v0: escuro + dourado sólido) |
| `*.sfd` | projeto do FontForge, para ajustes manuais |

O script faz exatamente os passos manuais abaixo.

---

## Passo a passo manual

### 1. Camadas 1-bit por glifo

```bash
python3 tools/ninja-story-font/slice_glyphs.py --vector-src camadas/
```

Para cada glifo (nome `uXXXX` = código Unicode), na resolução **original** da folha:

* `uXXXX_outline.pbm`: silhueta inteira (alpha > 50%), ou seja, contorno escuro + miolo;
* `uXXXX_fill.pbm`: só o miolo dourado (luminância > 95 dentro da silhueta);
* `glyphs.json`: métricas em px da folha (linha de base, bordas inclinadas, retângulo da tinta,
  altura de maiúscula da folha);
* `kerning.json`: pares de kerning, espaço e ângulo itálico (em px do atlas).

### 2. Vetorização

**potrace (linha de comando):**

```bash
for f in camadas/*.pbm; do
  potrace "$f" -s -o "${f%.pbm}.svg" --turdsize 8 --alphamax 1.0 --opttolerance 0.2
done
```

* `--turdsize 8` descarta sujeira de até 8 px (ruído do JPEG original);
* `--alphamax 1.0` dá curvas suaves sem arredondar as pontas lascadas do pincel
  (use `0.8` se quiser pontas mais secas);
* `--opttolerance 0.2` deixa poucos nós sem perder as lascas.

**Inkscape (alternativa visual):** abra a folha PNG → selecione a imagem → *Caminho ▸ Vetorizar
bitmap* (*Path ▸ Trace Bitmap*), modo **Limiar de brilho** (*Brightness cutoff*):

* contorno: limiar **0,90** (tudo que não é papel branco) → *Suavizar cantos* 1,0 →
  *Otimizar* 0,2 → *Remover manchas* 8;
* miolo: limiar **0,38** com *Inverter* ligado (só o dourado claro).

Depois, *Caminho ▸ Quebrar* (*Break Apart*) e salve cada letra como SVG simples. Não aplique
inclinação nem "Itálico": a arte já vem inclinada.

### 3. Montagem no FontForge

```bash
fontforge -script tools/ninja-story-font/build_font.py camadas/ saida/
```

O script, para as duas camadas (`outline` e `fill`):

1. cria uma fonte com **1000 unidades/em**, maiúscula = **700** (`os2_capheight`),
   ascent 860 / descent 140 e `italicangle` do `kerning.json` (0 nas folhas retas atuais);
2. importa cada SVG (`glyph.importOutlines`), faz `removeOverlap`, `simplify(0.6)` e `round`;
3. **encaixa** o desenho no retângulo da tinta medido no PNG (px da folha × unidades/px), com a
   linha de base no 0. Assim as duas camadas ficam exatamente sobrepostas, seja qual for a
   escala com que o SVG entrou;
4. largura (avanço) = borda inclinada direita − esquerda + respiro, igual ao atlas;
5. minúsculas viram **referências** às maiúsculas (a arte só tem caixa-alta);
6. cria o lookup `kern` (GPOS pair) com os pares do atlas (AV, TA, LT, T., …);
7. gera `.ttf`, `.woff2` e `.sfd`.

**No FontForge com interface (para conferir ou ajustar):**

* *Elemento ▸ Info da fonte ▸ General*: ascent 860, descent 140, **Italic Angle -12**;
* *Elemento ▸ Info da fonte ▸ OS/2 ▸ Metrics*: Cap height 700;
* abra um glifo → *Arquivo ▸ Importar* o SVG → *Elemento ▸ Remover sobreposição* →
  *Elemento ▸ Simplificar*, e confira se a linha de base (0) passa no pé da letra;
* *Métricas ▸ Janela de métricas* para revisar avanços e kerning (`AV`, `TA`, `LT`);
* *Arquivo ▸ Gerar fontes…* → TrueType (`.ttf`) e WOFF2.

Se a sua versão do FontForge não gerar WOFF2, converta com fontTools:

```bash
python3 -c "from fontTools.ttLib import TTFont; f=TTFont('NinjaStory-Fill.ttf'); f.flavor='woff2'; f.save('NinjaStory-Fill.woff2')"
```

### 4. Fonte colorida (opcional, um arquivo só)

```bash
python3 tools/ninja-story-font/colr_merge.py saida/NinjaStory-Outline.ttf saida/NinjaStory-Fill.ttf saida/NinjaStory-Color.ttf
```

Cada letra vira duas camadas COLR v0: escura `#1c1208` (contorno) + dourada `#f2c75c` (miolo).
COLR v0 só tem cor sólida; para o **gradiente** dourado use as duas fontes empilhadas (abaixo).

---

## Usando na web

**Duas camadas empilhadas** (mantém o gradiente dourado):

```html
<style>
@font-face{font-family:'Ninja Story Outline';src:url(NinjaStory-Outline.woff2) format('woff2')}
@font-face{font-family:'Ninja Story Fill';src:url(NinjaStory-Fill.woff2) format('woff2')}
.ns{position:relative;display:inline-block;font-size:64px;line-height:1.2}
.ns::before{content:attr(data-text);position:absolute;inset:0;font-family:'Ninja Story Outline';color:#1c1208}
.ns span{position:relative;font-family:'Ninja Story Fill';
  background:linear-gradient(180deg,#fff3c4,#f2c75c 55%,#b8862e);-webkit-background-clip:text;background-clip:text;color:transparent}
</style>
<h1 class="ns" data-text="Vitória!"><span>Vitória!</span></h1>
```

**Fonte colorida:** `font-family:'Ninja Story Color'` e pronto (Chrome, Edge, Firefox e Safari
atuais desenham COLR v0).

---

## Limites conhecidos

* Só caixa-alta (a arte não tem minúsculas): minúsculas apontam para as maiúsculas.
* Caracteres fora das folhas (`%`, `(`, `°`, `,` …) não existem na fonte vetorial. No jogo, o
  `NinjaStoryFontRenderer` desenha esses com a fonte do sistema.
* O tom do dourado das 4 folhas foi igualado no atlas (`slice_glyphs.py`, desligue com
  `--no-harmonize`); na fonte vetorial a cor vem do CSS ou da paleta CPAL.
