# NinjaStrike

Jogo 2D de artilharia por turnos em estilo anime/chibi (inspirado em DDTank/Gunbound), em um único arquivo `index.html` — HTML5 Canvas + JavaScript puro, sem dependências obrigatórias (a fonte Baloo 2 do Google Fonts é opcional e tem fallback).

Abra `index.html` no navegador (mantenha a pasta `assets/` ao lado dele).

## Fluxo
1. **Entrar / Criar Conta** — e-mail + senha (mín. 6, com mostrar/ocultar e confirmação no cadastro). As contas ficam no `localStorage` do navegador com a senha guardada só como hash SHA-256 com sal (nunca em texto puro). Botão **Sair** no canto superior esquerdo.
2. **Seus personagens** — 3 espaços por conta (`X/3 personagens`). Crie com Nome (3–14 caracteres) e Classe: *Aoi - Atirador Celeste* ou *Kurenai - Maga Carmesim*. Cada personagem tem **Jogar** e **Excluir** (com confirmação). Com 3 criados, a criação é bloqueada: *Limite de 3 personagens atingido*.
3. **Modos** — 1 Jogador (contra a IA) ou 2 Jogadores. O personagem escolhido é o jogador 1; o rival usa a outra classe. `C`/`Esc` ou o botão *Trocar personagem* voltam à lista.

> Como tudo fica no navegador, as contas valem apenas para aquele navegador/dispositivo — é um login local, sem servidor.

## Sprites
`assets/aoi.png` (olhando para a direita) e `assets/kurenai.png` (olhando para a esquerda) são carregados pelo `AssetManager`, recortados e espelhados conforme a direção. Recorte, pé, empunhadura e boca do cano de cada imagem ficam em `Config.SPRITES` — ajuste ali se trocar as imagens. Se os PNGs não carregarem, aparece um aviso discreto e o jogo usa a arte procedural.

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
`Config` · `SoundEngine` (Web Audio procedural) · `AssetRenderer` / `AssetManager` (chibis procedurais pré-renderizados em canvas offscreen; `assets.register(skin, part, img, {pivotX, pivotY, w, h, frame})` troca qualquer parte por PNG/spritesheet) · `Terrain` (máscara por pixel + textura destrutível) · `Background` (parallax) · `Character` · `Projectile` · `ParticleSystem` · `AIController` · `HUD` · `Game` · `AuthManager` (contas) · `CharacterRoster` (3 personagens por conta) · `AccountUI` (telas em DOM). Os módulos de conta ficam fora do loop de física: só passam ao `Game` o personagem escolhido.
