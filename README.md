# NinjaStrike

Jogo 2D de artilharia por turnos em estilo anime/chibi (inspirado em DDTank/Gunbound), em um único arquivo `index.html` — HTML5 Canvas + JavaScript puro, sem dependências obrigatórias (a fonte Baloo 2 do Google Fonts é opcional e tem fallback).

Abra `index.html` no navegador.

## Controles
| Tecla | Ação |
|---|---|
| `A`/`D` ou `←`/`→` | andar (limitado pela barra de movimento) |
| `W`/`S` ou `↑`/`↓` | ajustar ângulo (toque = 1°, segurar = contínuo) |
| `Espaço` (segurar/soltar) | carregar força e disparar |
| `1` `2` `3` `4` | Tiro Simples · Tiro Triplo (+2) · Bomba Pesada · Cura |
| `E` | POW Especial (com fúria em 100%) |
| `M` | som liga/desliga |

## Arquitetura (módulos dentro do arquivo)
`Config` · `SoundEngine` (Web Audio procedural) · `AssetRenderer` / `AssetManager` (chibis procedurais pré-renderizados em canvas offscreen; `assets.register(skin, part, img, {pivotX, pivotY, w, h, frame})` troca qualquer parte por PNG/spritesheet) · `Terrain` (máscara por pixel + textura destrutível) · `Background` (parallax) · `Character` · `Projectile` · `ParticleSystem` · `AIController` · `HUD` · `Game`.
