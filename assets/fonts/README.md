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

## Ninja Story (letras desenhadas)

| Arquivo | O que é |
|---|---|
| `ninja_story_a_m.png`, `ninja_story_n_z_0_4.png`, `ninja_story_5_9_punct.png`, `ninja_story_accents_pt.png` | folhas originais dos glifos (fundo branco) |
| `ninja_story_atlas.png` + `ninja_story_atlas.json` | atlas gerado (fundo transparente + métricas), é o que o jogo carrega |

Trocou ou corrigiu uma folha? Mantenha o nome e a ordem dos caracteres e rode
`python3 tools/ninja-story-font/slice_glyphs.py`. O script confere se achou a quantidade
certa de glifos em cada folha. Sem o atlas, o jogo usa as fontes acima. Conversão para
.ttf/.woff2: `tools/ninja-story-font/VETORIZACAO.md`.
