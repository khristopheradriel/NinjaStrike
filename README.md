# NinjaStrike

Jogo 2D de artilharia por turnos em estilo anime/chibi (inspirado em DDTank/Gunbound), em um único arquivo `index.html` — HTML5 Canvas + JavaScript puro, sem dependências obrigatórias (a fonte Baloo 2 do Google Fonts é opcional e tem fallback).

Abra `index.html` no navegador (mantenha a pasta `assets/` ao lado dele).

## Fluxo
1. **Entrar / Criar Conta** — e-mail + senha (mín. 6, com mostrar/ocultar e confirmação no cadastro). As contas ficam no `localStorage` do navegador com a senha guardada só como hash SHA-256 com sal (nunca em texto puro). Botão **Sair** no canto superior esquerdo.
2. **Seus personagens** — 3 espaços por conta (`X/3 personagens`), cada um com a miniatura real do visual. Crie ou edite com Nome (3–14 caracteres), **Corpo** (Masculino / Feminino) e **Cabelo** (`01`–`30` ou *Sem cabelo*), com preview grande ao vivo. Trocar o corpo mantém o número do cabelo. Cada personagem tem **Jogar**, **Editar** e **Excluir** (com confirmação). Com 3 criados, a criação é bloqueada: *Limite de 3 personagens atingido*.
3. **Modos** — 1 Jogador (contra a IA) ou 2 Jogadores. O personagem escolhido é o jogador 1; o rival usa o outro corpo com um cabelo sorteado. `C`/`Esc` ou o botão *Trocar personagem* voltam à lista.

> Como tudo fica no navegador, as contas valem apenas para aquele navegador/dispositivo — é um login local, sem servidor.

## Personagens (corpo + cabelo)
O `CharacterComposer` desenha em camadas o corpo base (`assets/base_male.png` / `assets/base_female.png`) e o cabelo, fatiado das sprite sheets 5 colunas × 3 linhas:

| Arquivo | Cabelos |
|---|---|
| `assets/hairs_male_01_15.png` / `assets/hairs_male_16_30.png` | masculino 01–15 / 16–30 |
| `assets/hairs_female_01_15.png` / `assets/hairs_female_16_30.png` | feminino 01–15 / 16–30 |

Os cabelos femininos **04, 07, 08, 11 e 14** (longos, cortados pela borda da célula na sheet) vêm de arquivos próprios `assets/hair_female_XX.png`. Se um deles não carregar, volta a ser recortado da sheet.

**Caminhada:** parado, o personagem mostra a base com respiração. Andando, troca para os 4 quadros de `assets/walk_male.png` / `assets/walk_female.png` (folha 4×1, ~9 FPS) e o cabelo acompanha o sobe e desce da cabeça em cada quadro. Velocidade, escala, deslocamento e ajuste fino do cabelo por quadro ficam em `Config.WALK` (`fps`, `scale`, `offsetX/Y`, `walkBobY`). Sem a folha, o personagem anda com a base parada e uma leve inclinação. Na tela de criação, **Ver caminhada** mostra a animação no preview.

O encaixe fica no `HairCatalog`: por corpo (`hairOffsetX`, `hairOffsetY`, `hairScale`) e por cabelo (recorte medido na sheet + ajuste fino opcional `[dx, dy, escala]`). Na tela de criação, o painel **Calibrar cabelo** ajusta esses valores ao vivo (salvos só neste navegador) e **Copiar valores** gera o trecho para fixar no código. Se uma imagem não carregar, aparece um aviso: sem corpo o jogo usa a arte procedural; sem a sheet o cabelo aparece como *Sem cabelo*.

## Controles
| Tecla | Ação |
|---|---|
| `A`/`D` ou `←`/`→` | andar (limitado pela barra de movimento) |
| `W`/`S` ou `↑`/`↓` | ajustar ângulo (toque = 1°, segurar = contínuo) |
| `Espaço` (segurar/soltar) | carregar força e disparar |
| `1` `2` `3` `4` | Tiro Simples · Tiro Triplo (+2) · Bomba Pesada · Cura |
| `E` | POW Especial (com fúria em 100%) |
| `M` | som liga/desliga |
| `C` / `Esc` (na tela de modos) | trocar personagem |

## Arquitetura (módulos dentro do arquivo)
`Config` · `SoundEngine` (Web Audio procedural) · `AssetRenderer` / `AssetManager` (chibis procedurais pré-renderizados em canvas offscreen; `assets.register(skin, part, img, {pivotX, pivotY, w, h, frame})` troca qualquer parte por PNG/spritesheet) · `Terrain` (máscara por pixel + textura destrutível) · `Background` (parallax) · `Character` · `Projectile` · `ParticleSystem` · `AIController` · `HUD` · `Game` · `HairCatalog` (60 cabelos + encaixe) · `CharacterComposer` (corpo + cabelo em camadas) · `AuthManager` (contas) · `CharacterRoster` (3 personagens por conta, `{ body, hairId }`) · `AccountUI` (telas em DOM). Os módulos de conta ficam fora do loop de física: só passam ao `Game` o personagem escolhido.
