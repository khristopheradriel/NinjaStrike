# Fontes do Ninja Strike

Fontes de texto: o jogo usa estes arquivos (todas fontes prontas, licença OFL). Para trocar uma fonte, substitua o arquivo **mantendo o mesmo nome**. Não é preciso mexer no código.

| Arquivo | Variável CSS | Onde aparece | Fonte atual |
|---|---|---|---|
| `oswald.woff2` | `--font-ninja` | **todos os títulos** (telas, janelas, missões, painéis, VITÓRIA!, SUA VEZ!…), em dourado com contorno escuro e sombra | Oswald (variável, usada em 700) |
| `ninja-title.woff2` | `--font-title` | logotipo, títulos, números de missão | Shojumaru |
| `ninja-wood.woff2` | `--font-wood` | títulos esculpidos na madeira (Seus Ninjas, Novo Ninja…) | Bangers |
| `ninja-ui.woff2` | `--font-ui` | botões, abas, rótulos, etiquetas | Fredoka (variável) |
| `ninja-body.woff2` | `--font-body` | campos de texto, dicas, textos menores e textos do canvas | Nunito (variável) |

- **Formato:** use `.woff2`. Se tiver um `.ttf` ou `.otf`, converta antes, por exemplo com `woff2_compress`.
- **Peso:** uma fonte variável (com eixo de peso) funciona direto. Uma fonte de peso único também funciona; o navegador simula o negrito.
- **Arquivo ausente:** o jogo usa a próxima fonte da lista em `:root`, no `index.html` (Google Fonts ou fonte do sistema).
- **Licenças:** as fontes atuais são SIL Open Font License 1.1. Os textos estão em `OFL-*.txt`. Se trocar uma fonte, confira a licença da nova.

## Folhas Ninja Story (só ferramenta interna)

As fontes geradas das folhas (`ninja-story-*.woff2/.ttf`) foram **removidas do jogo**: os títulos usam a
Oswald (acima). Ficaram só as folhas originais (`ninja_story_*.jpeg`) e o atlas (`ninja_story_atlas.png/.json`),
usados pelo painel de fonte da ferramenta interna de calibração. O jogo não carrega esses arquivos.
O script de recorte e vetorização continua em `tools/ninja-story-font/`.
