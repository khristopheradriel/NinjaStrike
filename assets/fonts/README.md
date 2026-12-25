# Fontes do Ninja Strike

Fontes de texto: o jogo usa estes quatro arquivos. Para trocar uma fonte, substitua o arquivo **mantendo o mesmo nome**. Não é preciso mexer no código.

| Arquivo | Variável CSS | Onde aparece | Fonte atual |
|---|---|---|---|
| `ninja-title.woff2` | `--font-title` | logotipo, títulos, números de missão | Shojumaru |
| `ninja-wood.woff2` | `--font-wood` | títulos esculpidos na madeira (Seus Ninjas, Novo Ninja…) | Bangers |
| `ninja-ui.woff2` | `--font-ui` | botões, abas, rótulos, etiquetas | Fredoka (variável) |
| `ninja-body.woff2` | `--font-body` | campos de texto, dicas, textos menores e textos do canvas | Nunito (variável) |

- **Formato:** use `.woff2`. Se tiver um `.ttf` ou `.otf`, converta antes, por exemplo com `woff2_compress`.
- **Peso:** uma fonte variável (com eixo de peso) funciona direto. Uma fonte de peso único também funciona; o navegador simula o negrito.
- **Arquivo ausente:** o jogo usa a próxima fonte da lista em `:root`, no `index.html` (Google Fonts ou fonte do sistema).
- **Licenças:** as fontes atuais são SIL Open Font License 1.1. Os textos estão em `OFL-*.txt`. Se trocar uma fonte, confira a licença da nova.

## Ninja Story (tipografia temática)

| Arquivo | O que é |
|---|---|
| `ninja_story_a_m.jpeg`, `ninja_story_n_z_0_4.jpeg`, `ninja_story_5_9_punct.jpeg`, `ninja_story_accents_pt.jpeg` | folhas de caracteres enviadas (A–M, N–Z + 0–4, 5–9 + pontuação, acentos do português) |
| `ninja_story_*.png` | as mesmas folhas em PNG (fundo branco), entrada do script de recorte |
| `ninja-story-color.woff2` (+ `.ttf` de reserva) | **fonte web colorida** (COLR): contorno escuro + miolo dourado — `font-family: 'NS Story'` |
| `ninja-story-outline.woff2` | só a silhueta (contorno) — `'NS Story Outline'` |
| `ninja-story-fill.woff2` | só o miolo, para receber o gradiente dourado — `'NS Story Fill'` |
| `ninja_story_atlas.png` + `ninja_story_atlas.json` | atlas de imagens com métricas (renderizador antigo `NSFont`, usado pela ferramenta interna de calibração) |

As três fontes web têm as mesmas métricas e kerning, então se sobrepõem perfeitamente.
Caracteres: A–Z, 0–9, `! ? : - + / & # @ * .` e `Á É Í Ó Ú Â Ê Ô Ã Õ Ç`. Só há maiúsculas
desenhadas: as minúsculas (inclusive `á … ç`) usam os mesmos glifos. O que faltar (vírgula, `%`, `°`…)
sai na próxima fonte da lista (`--font-ninja`).

No jogo: classes `.font-ninja-title` e `.font-ninja-display` (CSS) e `NinjaType.draw` (canvas), ver o
README principal. Sem os arquivos, tudo volta para as fontes de sistema sem quebrar o layout.

Trocou ou corrigiu uma folha? Mantenha o nome e a ordem dos caracteres, atualize o PNG
correspondente e rode `tools/ninja-story-font/vectorize.sh` (potrace + FontForge + fontTools).
Depois copie de `tools/ninja-story-font/build/fonts/`:
`NinjaStory-Color.woff2/.ttf` → `ninja-story-color.*`, `NinjaStory-Outline.woff2` → `ninja-story-outline.woff2`,
`NinjaStory-Fill.woff2` → `ninja-story-fill.woff2`. Detalhes: `tools/ninja-story-font/VETORIZACAO.md`.
