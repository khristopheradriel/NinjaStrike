# NinjaStrike

Jogo 2D de artilharia por turnos em estilo anime/chibi (inspirado em DDTank), **100% single-player com modo história**, em um único arquivo `index.html` — HTML5 Canvas + JavaScript puro, sem dependências obrigatórias. As fontes ficam em `assets/fonts/` (**Fredoka** títulos, contadores, botões e menus, **Bangers** madeira, **Nunito** textos) e podem ser trocadas só substituindo o arquivo — ver `assets/fonts/README.md`. A interface usa uma **fonte regular e uniforme** (`--font-title` = `--font-ui`, `Config.TITLE_FONT`); a marca do jogo é a logo gráfica `assets/ui/ninja_story_logo.png`.

Abra `index.html` por um servidor local (ex.: `python3 -m http.server`) com a pasta `assets/` ao lado dele. Por `file://` o jogo também abre, mas o navegador bloqueia a leitura de pixels das imagens: a plataforma PNG do tutorial cai na versão procedural e os olhos usam a célula inteira da sheet.

## Fluxo
1. **Entrar / Criar Conta** — e-mail + senha (mín. 6). Contas no `localStorage`, senha guardada só como hash SHA-256 com sal. A abertura do jogo **sempre** leva a esta tela. Ao confirmar, aparece uma tela de carregamento sorteada antes de **Seus Ninjas**.
   - **Lembrar login neste aparelho:** grava em `ns.remember` o e-mail e um token aleatório de 128 bits. A conta guarda só o **hash** do token (`rememberHash`), e a senha nunca é gravada. Na próxima abertura o e-mail vem preenchido e dá para entrar com a senha em branco. Desmarcar a opção e entrar apaga o token.
2. **Seus Ninjas** — até **3 personagens por conta**, com miniatura, nível, ouro e status do tutorial.
3. **Novo Ninja** — escolha só o **gênero** (Masculino / Feminino). Cabelo, olhos e boca são **sorteados** (e não aparecem na tela):
   - cabelo — feminino `11` ou `25` · masculino `17` ou `25`
   - olhos — `01` ou `02` · boca — `01` ou `02`

   Depois digite o **nickname** (3–14 caracteres) e clique em **Concluir Personagem**: ele é salvo e você volta para **Seus Ninjas**, onde o botão **Treinar** abre o tutorial.
4. **Tutorial — Campo de Treinamento (Vale Verdejante, entre as 5 vilas)** — guiado pelo professor **Ebasu**, da Vila da Folha, com as falas numa **caixa de diálogo na base da tela** (clique ou Enter avançam).
   1. Ele abre com *"Vejo que está tentando treinar. Posso lhe ajudar com isso."*, se apresenta e explica que o Vale Verdejante é um espaço de acesso compartilhado pelos ninjas das 5 vilas.
   2. Apresenta o jogador como **Ninja Gakusei** (Estudante da Academia) e explica os **Rankings**: Gakusei, Genin, Chuunin, Jounin, Anbu e Kage.
   3. Pergunta de qual vila ele é (*"Não precisa se preocupar em mentir, eu só quero ajudar"*) e abre a janela **Vila Natal** (`VillagePickUI`) com as 5 vilas. A escolha salva `{ villageId, villageSelectedAt }`. Quem refaz o treino e já tem vila pula a pergunta.
   4. Avisa que o aluno está de mãos vazias.
   5. Ele entrega a **Shuriken (Comum)**: faz o selo, a miniatura surge num halo de chakra (como os selos de mão), voa até o ninja e aparece o cartão *Shuriken recebida*. Até a entrega o ninja fica de **mãos vazias**.
   6. Seguem os 4 passos guiados no pergaminho do topo: caminhar até a bandeira, ajustar o ângulo (40°–55°), carregar e disparar num espantalho, e usar uma habilidade. Antes do último passo Ebasu **libera o Tiro Triplo**, o primeiro ataque da barra lateral. Se um espantalho for destruído (ou cair do mapa) antes do passo 4, um novo aparece sozinho depois de um instante, no mesmo lugar ou no chão firme mais próximo, para o treino nunca travar sem alvo.
   7. No fim, Ebasu se despede: *"Agora você deve colocar sua roupa, nos encontraremos aqui novamente para mais aulas."*

   Ao concluir: `tutorialCompleted: true`, +50 XP, +100 ouro, a Shuriken fica equipada, os **10 fragmentos e os materiais da Roupa Ninja** vão para a Mochila, a aula continua no Ferreiro da vila (`ForgeLesson`, ver *Ferreiro*) e o 2º treino (Shunshin e Vento) é liberado. A tela *Treino Concluído* mostra a recompensa ampliada, com a miniatura da Roupa Ninja na borda Comum. O botão **VOLTAR À VILA** leva o jogador para a vila escolhida.
5. **2º treino — Shunshin e Vento (Vale Verdejante)** — depois do 1º treino, **Ebasu** fica de pé no Vale Verdejante, com um **"!"** sobre a cabeça enquanto houver treino novo com ele. Clicar nele (ou Enter/E/Espaço no vale) abre o treino; ele também aparece no painel de **Missões** (`tutorial2`, *Treinar*).
   Todo o treino é contra um **BOT adversário**, sem espantalhos. Enquanto Ebasu fala (falas que seguram o jogo), o jogador e o BOT ficam totalmente parados: nada anda, mira ou dispara, e o turno do BOT só começa quando a explicação termina.
   1. Abertura: *"Que bom que voltou! E já está de Roupa Ninja, hein? …"* (sem a Roupa Ninja vestida: *"Que bom que voltou! Ainda não colocou sua roupa ninja não é?"*) e *"Vou te ensinar seu primeiro Jutsu."*, seguidas de *"Você já notou como os ninjas se movimentam?"*
   2. *"Muito bem, esse é o princípio básico do Shunshin. Ele é um Jutsu de Ranking D. No mundo ninja, os Jutsus são ranqueados em D, C, B, A, S e SS."*
   3. Ebasu **ensina o Jutsu Shunshin** (Ranking D) com a mesma animação da entrega da Shuriken e o cartão *Shunshin aprendido · Jutsu · Ranking D*. Ele vai para o slot **F**. Em seguida: *"Com o Shunshin pronto, você arremessa uma pedra para lhe guiar no seu transporte, como se joga sua arma, assim você some em fumaça e aparece em fumaça onde a pedra caiu"* e *"A pedra não causará nenhum dano, apenas marcará seu lugar de transporte"*.
   4. **Passo 1:** apertar **F** (100 de Chakra).
   5. **Passo 2:** arremessar a pedra perto da bandeira. A bomba de fumaça estoura aos pés do ninja, a cortina o esconde por completo até ele sumir, outra cortina se abre onde a pedra caiu e ele reaparece dali. Ebasu: *"Isso, sumiu e reapareceu na fumaça. É assim que os ninjas percorrem grandes distancias"*.
   6. **Adversário:** Ebasu apresenta o colega: *"{nome do BOT} também usa Shuriken e aprendeu o Shunshin."* É um colega da Academia com visual sorteado e Roupa Ninja, porém mais fraco (600 de HP, 60% de dano, mira pior). Ele joga um turno depois de cada disparo seu e alterna entre o Shunshin (some e reaparece longe de você) e o ataque básico com a Shuriken. Ninguém é derrotado no treino: com pouca vida, Ebasu cura quem precisar.
   7. **Passo 3 — Vento:** começa a ventar e é preciso acertar o adversário compensando.
   8. **Passos 4 e 5 — Combinações:** ele libera os slots 1 e 3 e explica que os dois custam 110 de Chakra (de 240), podem sair juntos se o Chakra der (220 no total) e combinam com o Tiro Triplo (slot 2, sem custo). O aluno faz **2 + 3** e depois **1 + 2**.
   9. Despedida: *"Perfeito. Aprendeu sobre o Shunshin, vento e combinações. Você está pronto para novas missões."*, *"Shunshin ficará equipado no botão F. Você poderá ou trocar sempre que quiser no menu."* e *"Na próxima vez que vier ao Vale, vou te mostrar como aumentar o dano infundindo chakra nas suas armas. E também vou te ensinar sobre os itens."*

   Ao concluir: +80 XP, +120 ouro, `missions` ganha `tutorial2`, o Shunshin fica aprendido e equipado no slot F, os ataques 1 e 3 ficam liberados e o botão **VOLTAR AO VALE** volta para o vale. O "!" passa para o 3º treino.
   A miniatura do Shunshin usa a arte `assets/jutsus/shunshin_d.png` inteira (com a moldura própria) e, como todo jutsu e item, entra **reta**: só a Shuriken gira na animação de entrega.
6. **3º treino — Itens e Chakra (Vale Verdejante)** — missão `tutorial3`, liberada pelo 2º treino, com o Ebasu (mesmo "!" e painel de Missões). Também contra um BOT, com as falas segurando o jogo (`Tutorial3Controller`).
   1. Ebasu entrega a **Bomba de Fumaça** (item consumível Comum) com a animação de recebimento e o cartão *Bomba de Fumaça recebida*. Ela vai para a Mochila e já fica no slot **Z**.
   2. Ele explica a bomba: cortina de fumaça translúcida de 1 a 3 turnos, chance de os ataques inimigos errarem, 1 uso por partida por jogador e as bombas empilhadas no mesmo slot, com o contador diminuindo.
   3. **Passo 1:** apertar `Z`. **Passo 2:** passar a vez; o BOT ataca de verdade e, na demonstração, o disparo sempre erra na fumaça (*ERROU!*). Ebasu comenta o erro.
   4. **Infusão de Chakra:** Ebasu explica como concentrar chakra na arma para aumentar o dano e libera de uma vez os ataques **4 a 9** do lado direito. **Passo 3:** acertar o BOT com um bônus de 4 a 8. **Passo 4:** acertar com o 9 (Dano Máximo).
   5. Despedida: Ebasu deseja que os dois se reencontrem, diz que o Vale Verdejante é o lugar ideal para treinar e avisa que ninjas de várias vilas vão aparecer por lá, de tempos em tempos, para batalhar.

   Ao concluir: +100 XP, +150 ouro, `missions` ganha `tutorial3` e vêm **+2 Bombas de Fumaça** (3 no total, empilhadas no slot Z). A bomba usada durante o treino não é gasta.
7. **4º treino — A Fúria (Vale Verdejante)** — missão `tutorial4`, liberada pelo 3º treino: o último encontro com o Ebasu, por enquanto (`Tutorial4Controller`). A **FÚRIA fica bloqueada** até este treino (o medidor mostra só o cadeado e não enche).
   1. Ebasu avisa que é o último encontro por enquanto e explica: a Fúria **amplifica o ataque**, enche com o tempo e com o dano, e **cada arma tem o seu ataque de Fúria** (Shuriken: uma Shuriken gigante de chakra, `WEAPON_ITEMS[…].fury`).
   2. Ele avisa que a Fúria **não combina com os slots 1, 2 e 3**, só com as infusões de chakra (**4 a 9**), chama um BOT e enche a Fúria.
   3. **Passo 1:** ativar a Fúria (B). **Passo 2:** somar uma infusão (4 a 9) e acertar o BOT. No treino a Fúria recarrega a cada turno.
   4. Despedida: todos os ataques estão liberados e o Ebasu parte, lembrando que os ninjas das vilas vão seguir aparecendo no Vale.

   Ao concluir: +150 XP, +250 ouro, a **FÚRIA** e qualquer ataque ainda bloqueado ficam liberados (`Config.FURY_UNLOCK`) e o **Ebasu sai do Vale Verdejante** (`VALE.npcs[…].until`): ficam só os ninjas de passagem.
8. **5º treino — Jutsu de Clone (Academia Ninja)** — missão `tutorial5`, liberada logo após A Fúria, com o professor **Iruke** no pátio de treino da Academia (`Tutorial5Controller`). O mapa é o pátio (`Config.STAGES.academy`): ver *Pátio de treino da Academia*.
   0. **Cena do Neruto** (`nerutoScene`): Iruke pede a demonstração, Neruto vem andando, faz o selo do **Rato** e some na fumaça. Ele e o **clone falho** surgem no mesmo instante, um de cada lado do Iruke, que dá a bronca do *Gakusei*. O clone some, o Neruto vai embora e a missão segue. As falas avançam com clique ou Enter; os trechos animados (`scene`) terminam sozinhos.
   1. Depois vem a **entrega do Jutsu de Clone**, com a mesma animação do Shunshin. Ele já fica aprendido, salvo e equipado no primeiro slot livre (F ou R).
   2. Iruke se apresenta e explica o custo, o surgimento simultâneo, a aparência idêntica e as limitações do clone.
   3. **Passo 1:** usar o jutsu. **Passo 2:** observar o BOT, que ataca o clone. **Passo 3:** contra-atacar com o verdadeiro. **Passo 4:** o BOT usa o jutsu e o aluno acerta um dos dois.

   Ao concluir: +180 XP, +300 ouro e o botão **VOLTAR À ACADEMIA**.
9. **Escolha sua Vila** — só aparece depois do tutorial para personagens antigos que ainda não têm vila (ver *Vilas*). Daí em diante, **Jogar** abre a vila escolhida, um mapa com locais clicáveis.
10. **Missões** — o fluxo é todo por missões, abertas no painel de Missões da vila (não há mais menu *História*): Campo de Treinamento (repetível), Shunshin e Vento (2º treino), Itens e Chakra (3º treino), A Fúria (4º treino), Jutsu de Clone (5º treino, na Academia Ninja) e **Desafio do Neruto** (batalha no pátio da Academia). Por enquanto a lista (`MissionManager.LIST`) termina aí, e o painel mostra *Tudo em dia!* quando as 6 estão concluídas. Vencer dá XP e ouro (30% ao repetir uma missão já concluída). Nível sobe a cada `100 × nível` de XP e aumenta o Status Base (ver *Status Base*).

Personagens criados em versões anteriores são convertidos ao abrir: ganham olhos `01` e não precisam refazer o tutorial.

## Controles
| Tecla | Ação |
|---|---|
| `A`/`D` ou `←`/`→` | andar (gasta chakra). Um toque rápido para o outro lado só **vira** o ninja, sem andar e sem gastar chakra (`Config.TURN_IN_PLACE`); segurando, ele anda |
| `W`/`S` ou `↑`/`↓` | ajustar ângulo (toque = 1°, segurar = contínuo) |
| `Espaço` (segurar/soltar) | carregar força e disparar (ou segure a barra de força com o mouse) |
| `1` … `9` | slots de ataque da barra lateral (liga/desliga) |
| `F` · `R` | Jutsu equipado no slot (Shunshin: o próximo disparo é a pedra do teleporte; Jutsu de Clone: usa na hora e gasta o turno) |
| `Z` `X` `C` | usar o item do slot (Bomba de Fumaça: cortina de fumaça aos pés) |
| `B` | FÚRIA (com a Fúria em 100%) |
| `P` | Passar (encerra o turno sem disparar) |
| `Esc` | sair da batalha (pede confirmação) |

**Guia de mira e anel de carregamento** (`Game.drawAimGuide` / `drawAimFor`): aparecem em quem está com o turno, seja o jogador, um bot ou outro jogador. O guia tem o arco tracejado, as marcas, o ângulo anterior, a seta e a leitura do ângulo na ponta horizontal do arco, à frente do ninja, longe da placa. O anel só aparece enquanto esse combatente carrega a força e mostra a força real dele. A troca de turno zera a força de todos (`startTurn`), então nada fica de um turno para o outro; o último tiro continua no marcador do ângulo/força anterior.

**Fora do seu turno** (vez do adversário, tiro voando, resolução) `A`/`D` viram o seu ninja e `W`/`S` ajustam o ângulo, com a seta de mira mais apagada (sem anel de carregamento nem leitura). É só a mira local: não dispara, não anda e não gasta chakra nem ações, e o lado e o ângulo continuam iguais quando o seu turno começa (`Game.canAimIdle`).

Tudo também funciona com clique, só durante o seu turno. Os botões e menus não mostram letras de atalho, mas todas as teclas acima continuam valendo. Câmera: arraste o minimapa, clique na sua foto para voltar ao seu ninja ou no HP do adversário para ir até ele.

## HUD de batalha
Mesmos gráficos (pergaminho, madeira, metal dourado), posições numeradas em `HUD.layout()`:

| # | Posição | Conteúdo |
|---|---|---|
| 1 | canto superior esquerdo | cartão grande de **quem está na vez** (avatar, nome, nível, ranking ninja, arma) e, logo abaixo, o pequeno do outro ninja com ranking, nível e HP. Na vez do adversário (bot ou jogador) os dois se invertem (`HUD.cardOrder`); clicar em um deles leva a câmera até o ninja |
| 2 | topo central | tempo da jogada + **Passar** (vento atual e, abaixo, o da rodada anterior) |
| 3 | canto superior direito | minimapa interativo (a fase inteira, na proporção certa): clique/arraste move a câmera até você andar ou disparar · Som e Sair ao lado |
| 4 | lateral direita | barra vertical de ataques `1`–`9` (arte em `assets/hud/atk_*.png`) |
| 5 | canto inferior direito | botão da **FÚRIA** (`B`), maior, com o nome "FÚRIA" piscando letra a letra e pulsando, e fogo de chakra azul em volta quando ela está pronta |
| 6 | ao lado da FÚRIA | barras de **HP** e **Chakra** (com o total já gasto nos slots) |
| 7 | base, à direita da força | itens usáveis da Mochila, em ordem, com o contador da pilha; letras `Z` `X` `C` embaixo de cada caixa |
| 8 | base central | barra de **Força 0–100**, na mesma linha e com a mesma altura das caixas de itens/poderes, com listras correndo e ponta brilhante enquanto carrega (marcador do último tiro + resumo do disparo montado) |
| 9 | base esquerda, ao lado do ângulo | poderes (vazios), só com as letras `F` `R` embaixo de cada caixa |
| 10 | canto inferior esquerdo | medidor de ângulo atual/anterior |

O log de batalha fica à esquerda, acima do ângulo.

**Placa acima do ninja** (`HUD.drawCharLabel`, medidas em `Config.LABEL`): selo do ranking e `Nome · Nv.N` numa linha só, centrados no ninja, com a mesma linha média e espaço fixo entre eles; a barra de HP fica centrada logo abaixo. Nome longo é encurtado com reticências (o nível continua visível), então a placa nunca passa de `LABEL.maxW`.

**Spawn aleatório:** em toda partida (missões, Arena de Treino, duelos do Vale e revanches) cada combatente nasce num lugar sorteado em chão firme (`Terrain.randomSpawns` + `Game.placeCombatants`): dentro da margem do mapa, com chão de verdade embaixo, pouco inclinado e a pelo menos 30% da largura do mapa dos outros (`Config.SPAWN`). Cada um começa virado para o adversário mais próximo. Os treinos do Ebasu mantêm as posições fixas.

### Chakra e ataques (barra lateral)
**Bloqueio progressivo:** todos os ataques começam **bloqueados** (o slot mostra só o cadeado, `assets/ui/jutsu_slot_locked.png`; a dica ao passar o mouse diz como liberar) e vão sendo liberados pelo progresso do personagem (`Config.ATTACK_UNLOCK`):

| Slot | Libera |
|---|---|
| 2 Tiro Triplo | no tutorial |
| 3 Ataque 1x | 2º treino ou nível 2 |
| 1 Ataque 2x | 2º treino ou nível 5 |
| 8 +10% | 3º treino |
| 7 +20% | 3º treino ou nível 3 |
| 6 +30% | 3º treino ou nível 4 |
| 5 +40% | 3º treino ou nível 6 |
| 4 +50% | 3º treino ou nível 7 |
| 9 MAX | 3º treino ou nível 8 (só combina os bônus já liberados) |

Basta um dos requisitos (`mission` aceita uma ou várias missões, `level` o nível). O 4º treino (A Fúria) libera qualquer ataque que ainda faltar.

**FÚRIA (B):** bloqueada até o 4º treino. Ela **não combina com os slots 1, 2 e 3** (Ataque 2x, Tiro Triplo e Ataque 1x): só soma com as infusões de chakra **4 a 9**. Ao ativar, um **redemoinho de Chakra** gira em volta do ninja (jogador ou adversário) até o disparo (`Game.drawFuryAura`).

O fim da partida avisa quando um ataque novo é liberado. Bots e inimigos usam a barra inteira.

**Vento:** uma **kunai** no topo aponta para onde ele sopra e cresce com a força (`HUD.kunai`); ela também marca o vento na faixa de turno e na linha da rodada anterior. O ritmo da animação segue a velocidade do vento: brisa balança devagar, ventania vibra depressa e, em **0.0**, a kunai fica parada.

**Ícone de distância:** quando um ninja está fora da tela, o retrato com a distância na borda é clicável e leva a câmera até ele (`cam:off:<n>`). Com clone em campo a câmera não vai.

**Câmera (TAB):** passa por todos os ninjas em campo, aliados e adversários, na ordem de quem joga a seguir, e volta para quem está na vez (`Game.cycleCam`). Quem tem um clone em campo fica de fora, para não entregar o verdadeiro.

**Fúria de quem recebe:** o dano enche a Fúria do alvo, e os ataques múltiplos enchem um pouco mais (`Config.FURY_GAIN`), acertando tudo: 1+2+3 > 1+2 > 2+3 > 1+3 > 2 > 1 > 3 > infusão > ataque normal.

**Clone e fumaça:** a cortina da Bomba de Fumaça também aparece no clone, para não revelar o verdadeiro, mas a esquiva dele é 0% (`Config.CLONE.evade`; outros tipos de clone podem usar 1, a esquiva do dono).

**Aviso de turno:** a faixa *SUA VEZ!* / *VEZ DE …* fica cerca de 2,8 s na tela (`Config.TURN_BANNER.show`, também durante a mira; some ao disparar), e a mira libera depois de 1,1 s (`lock`).

Cada turno começa com o **CHK** do ninja em Chakra (240 no nível 1 sem equipamentos; ver *Status Base*). Andar gasta 60/s. Ao escolher um slot, o botão faz a animação de chakra, um selo de mão aparece ao lado do ninja (só nos ataques 4 a 9) e o custo é **descontado na hora**. A escolha é **definitiva no turno**: não dá para desfazer nem trocar. Os slots **4–8 podem ser escolhidos várias vezes** no mesmo turno enquanto houver chakra (o slot mostra `x2`, `x3`…).

| Slot | Arte | Efeito | Chakra |
|---|---|---|---|
| 1 | `atk_1_plus2.png` | Ataque 2x: +2 disparos extras (mesmo ângulo/força), -40% de dano cada | 110 |
| 2 | `atk_2_triple.png` | 3 shurikens espalhadas, -50% de dano cada · não combina com a FÚRIA | — |
| 3 | `atk_3_plus1.png` | Ataque 1x: +1 disparo extra, -10% de dano cada | 110 |
| 4 · 5 · 6 · 7 · 8 | `atk_4.png` … `atk_8.png` | +50% · +40% · +30% · +20% · +10% de dano (somam entre si) | 85 · 80 · 70 · 55 · 50 |
| 9 | `atk_9.png` | MAX: a melhor combinação de 4–8 (com repetição) para o chakra disponível na hora da escolha | variável |

Regras: 1 e 3 **somam** quando o Chakra permite (220: 4 disparos, dano × 0,6 × 0,9); 1, 2, 3 e 9 só uma vez por turno; com o Tiro Triplo escolhido a FÚRIA não liga. Com a FÚRIA, o primeiro disparo é o golpe crítico; os extras saem como shuriken. Valores em `Config.ATTACKS`. A IA usa as mesmas regras.

### Selos de mão
**Regra global:** os selos aparecem para **qualquer ninja** que usa um jutsu ou um ataque de 4 a 9: jogador, bots, Neruto e todo adversário futuro. Não há o que ligar por personagem; um jutsu novo sem sequência em `Config.SEALS.jutsu` mostra um selo sorteado.

`assets/fx/hand_seals_sheet.png` (4 colunas × 3 linhas, fundo transparente, lida linha a linha; cópia leve em `assets/fx/small/`). Ao carregar, um chroma key de reserva (#FF00FF) apaga resquícios magenta e tira o tom rosado das bordas.: Dragão, Tigre, Cão, Rato · Carneiro, Cavalo, Macaco, Pássaro · Boi, Serpente, Lebre, Javali (`Config.SEALS`). Animações de 1 ou 2 selos duram 2 s no total (`short`); com 3 ou mais, 0,65 s por selo (`step`). Os jutsus têm selos próprios (Shunshin: Carneiro; Jutsu de Clone: Tigre → Javali → Boi → Cão). Os **ataques 1, 2 e 3 não mostram selo**. Cada ataque de **4 a 9** escolhido mostra **1 selo sorteado** ao lado do ninja, por 1,4 s (`Config.SEALS.attacks`, `step`); os jutsus também mostram. Vale para o jogador e para o adversário. No Jutsu de Clone a câmera só sai do ninja depois do selo. Escolher outro ataque logo depois troca por um selo diferente. É só visual: não bloqueia nada e continua na tela depois do disparo; passar a vez ou o turno seguinte encerra. Sem a sheet, cada selo vira um medalhão com o kanji do zodíaco e o nome.

    **Desafio do Neruto** (`neruto1`): liberado depois do Jutsu de Clone, quando o Neruto passa a aparecer na Academia. É uma missão de batalha com `yard: true` (pátio da Academia), `enemy.npc` (o adversário usa a arte do NPC, com a arma na mão) e `talk` (falas na mesma caixa de diálogo dos treinos: `before`, `again` na revanche, `won` e `lost`). O jogo espera a conversa (`DuelTalk`); no fim, a fala vem antes das cartas e do resultado. Vencer dá +200 XP e +350 ouro (30% ao repetir) e as cartas seguem a nota da partida. O nível dele acompanha o do jogador, a partir do 3.
    - **Luta:** Kunai, Roupa e Óculos do Neruto (já fazem parte da arte dele), Shunshin (F), Jutsu de Clone (R) e 2 Bombas de Fumaça, com as mesmas regras de uso dos bots.
    - **Clone falho:** em **70%** das vezes (`Config.NERUTO.fight.failClone`) o clone sai esbranquiçado e caído no chão. Ele não engana ninguém: não tem placa de nome, some ao ser atingido e, se ninguém o acertar, se desfaz na vez seguinte do Neruto. Nas outras vezes é o clone normal, com o mistério de sempre. O desenho é opaco (só as cores clareiam, os contornos ficam escuros) e a sombra é a silhueta dele, colada no chão.

### Arma na mão e animações por arma
O ninja segura a arma equipada (`equipped`, padrão `Config.DEFAULT_WEAPON = 'shuriken'`) na mão durante a batalha. `Config.WEAPON_ART` guarda, para cada arma, a animação **padrão** e a da **FÚRIA**:

| Arma | Padrão | FÚRIA |
|---|---|---|
| Shuriken | `assets/projectiles/shuriken_sheet.png` (sheet 4 × 2, 20 FPS) | `assets/projectiles/shuriken_fury.png` (imagem única girando; no voo, diâmetro = 1,15 × raio da explosão ≈ 99 px, com raio de colisão 15; na mão, 36 px) |
| Kunai | a miniatura `assets/weapons/thumbs/kunai_thumb.png` **de ponta**, sem girar: a lâmina acompanha a parábola (`tip`, `Projectile.heading`) | 3 Kunais maiores em leque de 8° (`fury.shots`, `fury.spread`), cada uma com a explosão da Shuriken da Fúria e 40% do dano dela (`fury.dmg`): acertar as três soma 120% |

**Kunai** (`kunai`, Comum): mesma parábola, dano e explosão da Shuriken, no disparo normal e no Tiro Triplo. A ponta segue sempre a direção do voo, também na Fúria e no Tiro Triplo. Na mão (`hand`: `grip` = ponto do cabo, `up` = graus da lâmina acima do horizonte) ela fica na palma (`BODIES[…].palm`) com os dedos por cima do cabo (`Config.FINGERS`). As miniaturas de armas ganham um contorno claro (`Gear.rimmed`) para aparecer no fundo escuro dos slots. Está à venda no Mercado e entra no sorteio dos bots. Cópia leve em `assets/weapons/thumbs/small/` (a folha giratória original, `assets/weapons/kunai_sheet.png`, fica guardada sem uso). **Arma nova:** basta o registro em `WEAPON_ITEMS` com a miniatura, que gira no voo; para voar de ponta ou ser segurada pelo cabo, um registro em `WEAPON_ART` com `tip` e `hand`.

Com a FÚRIA ligada, a arma na mão já troca para a arte da Fúria (com brilho azul). Enquanto o ninja caminha (ou está no ar) a arma some; ela reaparece suave parado, mirando ou carregando a força.

### Raridade das armas
Cada arma tem uma raridade, pela força, mostrada na **borda da miniatura** (`Config.RARITY`, `Rarity.frame` / `Rarity.thumb` no canvas, `.rar[data-r=…]` no DOM). Em ordem crescente:

| Raridade | Borda |
|---|---|
| Comum | cinza claro / branco `#E5E7EB` / `#FFFFFF` |
| Incomum | verde `#22C55E` |
| Raro | azul `#3B82F6` (com brilho) |
| Mítico | roxo `#A855F7` |
| Lendário | amarelo `#FACC15` |
| Divina | laranja `#F97316` |

A Shuriken inicial é **Comum** (`Config.WEAPON_ITEMS`). A arma equipada aparece com a borda no cartão do jogador (canto superior esquerdo). Armas novas entram em `WEAPON_ITEMS` com `rarity` e `throw`.

### Animação de arremesso
Todo disparo tem três fases (`Config.THROW`): **preparação** (o corpo inclina para trás e a arma vai num arco por trás da cabeça), **lançamento** (o corpo avança, com um rastro claro do arco) e **recuperação**. O projétil sai exatamente da mão no fim da preparação, para qualquer arma. Os estilos são `flick` (Shuriken), `heavy` (Bomba e FÚRIA) e `quick` (disparos extras do 1x/2x). Uma arma nova escolhe o seu em `WEAPONS[…].throw` / `WEAPON_ITEMS[…].throw`.

### Caminhada mais fluida
Os 4 quadros da folha de caminhada entram em **fusão** com o próximo na parte final de cada quadro (`Config.WALK_BLEND`, padrão 0,45), o que dá a impressão de mais quadros. Começar e parar mistura a pose parada com a caminhada (`walkMix`), e o sobe-e-desce do corpo segue uma senoide contínua.

### Crateras
Os ataques normais (Shuriken e Tiro Triplo) abrem crateras de 80% do raio da explosão (`crater` em `Config.WEAPONS`); o raio do dano não muda. FÚRIA continua com a cratera cheia.

### Shuriken animada
`assets/projectiles/shuriken_sheet.png` (4 colunas × 2 linhas = 8 quadros), recortada como a caminhada (quadro `i` = coluna `i % 4`, linha `i / 4`) e avançada no loop de atualização a 20 FPS (`Config.SHURIKEN`). Sem a sheet, a shuriken vira uma imagem única girando.

### Cópias leves
Os PNGs originais têm 2048 px (5–8 MB cada). O jogo carrega primeiro as cópias de `assets/hud/small/` (160 px), `assets/projectiles/small/` (1/4 do tamanho), `assets/fx/small/` e `assets/ui/small/` e só cai nos originais se elas faltarem. Ao trocar uma arte, gere a cópia leve de novo.

## Tela de loading
`LoadingScreen` (overlay `#load`) aparece na abertura (fontes, arte dos ninjas, os 5 mapas das vilas, Campo de Treinamento e sons) e em toda transição: entrar em batalha, tutorial → escolha de vila, entrar na vila, voltar ao mapa/aos personagens. Também carrega a arte da batalha (ícones da barra lateral e a shuriken). Mostra o título, a barra temática com o percentual e progresso real (bytes baixados via `fetch`, quando o servidor informa o tamanho). Enquanto aparece, bloqueia cliques e teclas e, ao concluir, some com fade. Os sons são sintetizados (não há arquivos de áudio), então a etapa de sons só pré-gera as amostras. Para uma transição nova: `game.transition('Título', [{ label, weight, run: report => promessa }])`.

### Barra de carregamento temática
Todas as barras usam as peças de `assets/ui/loading_bars_pack.png` (cópias leves em `assets/ui/small/ldbar_*.png`): **trilho de madeira/bronze** com o miolo de pergaminho, **preenchimento de chakra** revelado da esquerda com transição suave (e um brilho correndo), as **ponteiras de bronze** por cima e a **shuriken girando** na ponta, com o rastro de energia. Só a **porcentagem** aparece, no meio da barra, na fonte regular da interface. O preenchimento muda conforme o carregamento (`LoadingScreen.fillFor`): **ouro** na abertura, **chakra azul** ao entrar e nos treinos, **fogo** nas batalhas (Missões, Arena, duelos no Vale) e **laranja** ao entrar nas vilas.

### Telas de carregamento sorteadas (20)
Cada carregamento (login, transições, batalhas, retornos à vila ou ao mapa) sorteia uma de **20 cenas**, 4 por vila, sem repetir a anterior: `assets/loading/load_<vila>_<1–4>.jpg` (1280 × 720). Elas foram geradas a partir das ilustrações das vilas, com recortes, ângulos e luz diferentes: **Amanhecer** (panorama), **Coração da vila** (zoom na sede), **Entardecer** (mercado, tons do `loading_splash`) e **Noite** (forja, lanternas acesas). A cena cobre a tela com zoom lento, a legenda fica no canto esquerdo, a **logo** discreta no canto direito e uma dica aleatória aparece embaixo da barra (`Config.LOADING`, `LoadingCatalog`). Elas são baixadas em segundo plano depois da abertura. Sem um arquivo, a cena é montada na hora com a ilustração da vila (zoom no foco + filtro da variante).

### Abertura do jogo
Na primeira carga o overlay usa o modo `.splash` com a arte **`login_splash_logo`** (`assets/ui/login_splash_logo.jpeg`, cópia leve em `assets/ui/small/login_splash_logo.jpg`), que já traz a logo pintada no centro: nenhuma logo é desenhada por cima e não há desfoque. Ela cobre a tela; no retrato a arte inteira cabe na largura (logo sem corte) sobre um fundo desfocado da mesma arte. O script de boot tenta, em ordem, a cópia leve, `assets/ui/login_splash_logo.jpg`/`.jpeg`, `assets/login_splash_logo.jpg`/`.jpeg` e a raiz do projeto; o primeiro que carregar vira o fundo da abertura. A tela de login continua com o pergaminho e a logo.

Sem essa arte, a abertura volta ao fundo antigo `assets/ui/loading_splash_v2.jpg` (o jogo tenta a cópia leve de `assets/ui/small/`, depois `.jpg` e o `.jpeg` enviado) num "palco" 16:9 que cobre a tela, com zoom lento, a logo **`assets/ui/ninja_story_logo.png` grande no centro** (com brilho pulsando) e a barra temática dourada sobre a barra desenhada na arte. A logo e a barra que já vêm pintadas na ilustração ficam desfocadas por baixo, como um brilho atrás das peças nítidas. Só a porcentagem aparece. Ao chegar a 100%, a tela faz uma transição curta (o logo e a barra crescem e somem, o fundo se aproxima, tudo em fade) e revela o login. As transições seguintes voltam ao overlay normal, com título e etapa.

## Logo Ninja Strike
`assets/ui/ninja_story_logo.png` (cópia leve recortada em `assets/ui/small/`, `Config.UI_ART.logo`):
- **Abertura:** grande no centro (ver *Abertura do jogo*).
- **Login:** sobre o tronco no alto do pergaminho, acima das abas e dos campos; ela não ocupa espaço do formulário, então nenhum campo é cortado (o painel ainda encolhe sozinho em telas baixas).
- **No canto superior direito** das telas da conta (Seus Ninjas, Novo Ninja, escolha de vila) e das telas de carregamento sorteadas, sempre do mesmo tamanho e no mesmo lugar (variáveis CSS `--badge`, `--badge-x` e `--badge-y`).

## Equipamentos e Mochila
O botão **MOCHILA** da vila (tecla `I`) abre a janela de Equipamentos (`EquipUI`), montada sobre a arte `assets/ui/backpack_menu_frame_v2.png` (cópia leve recortada em `assets/ui/small/`), no mesmo padrão de Status e Itens: os elementos ficam por cima nas posições de `EquipUI.box` (base 1000 × 928, as mesmas do `ItemsUI.BOX`) e escalam com a janela.
- **Equipamentos:** o ninja no centro, com o nome na placa de baixo, e **slots laterais** (`Config.EQUIP_SLOTS`; ícones e nomes já desenhados na moldura): à esquerda **Chapéu**, **Roupa**, **Arma** e **Acessório**; à direita **Anel**, **Anel**, **Bracelete** e **Bracelete**. Os dois anéis e os dois braceletes aceitam o mesmo tipo de item (`type: 'ring'` / `'bracelet'`): o item vai para o primeiro slot livre do tipo, ou para o slot clicado (escolha o item e depois o slot vazio). Cada item equipado mostra a borda da sua raridade.
- **Mochila:** **só equipamentos** (Armas, Roupas, Chapéus, Acessórios, Anéis, Braceletes e futuros): os consumíveis ficam exclusivamente no menu de Itens. Grade 4 × 4 por página, com uma aba por tipo de item (ver *Categorias e dica dos itens*) e setas de página (`Config.BAG`). Equipamentos novos têm o selo *NOVO*, e o botão da vila mostra quantos são. A descrição mostra os status do equipamento (ex.: *ATK +12 · VEL +2*).
- **Mostrar no avatar:** as caixinhas nos slots de **Chapéu** e **Acessório** (Mochila) e de **Asas**, **Auras** e **Pets** (Aparência) escondem só o desenho, em todo lugar onde o avatar aparece; o item continua equipado e os status valem. Fica salvo em `hide: { hat: true, … }` no personagem (`Gear.HIDEABLE`, `Gear.shown`).
- Clicar num item mostra nome, raridade e descrição embaixo. **Equipar/Desequipar** (ou duplo clique) troca na hora e o boneco comemora. A arma não fica vazia: sempre há uma equipada.

## Aparência
O ícone **Aparência** da vila (máscara, espelho e pente, entre Mochila e Jutsus; tecla `P`) abre a janela `AppearanceUI` sobre a arte `assets/ui/appearance_menu_frame.png`, no mesmo padrão da Mochila: o ninja no centro e os slots laterais (`Config.LOOK_SLOTS`), com os nomes na moldura.
- **Esquerda:** **Cabelo**, **Olhos** e **Bocas**. Cada slot mostra a peça atual; as abas Cabelo/Olhos/Bocas listam na grade os estilos liberados (iniciais do `PartCatalog` + os ganhos em `ch.unlocks`). Duplo clique ou **Aplicar** troca na hora (`hairId`, `eyeId`, `mouthId`) e o boneco comemora.
- **Direita:** **Asas**, **Auras** e **Pets**: categorias previstas, por enquanto com o ícone isolado da categoria no estilo dos slots vazios da Mochila (cada uma com a sua aba).
- **Miniaturas isoladas (`PartThumb`):** slots e grade mostram **só a peça**, nunca o avatar (o compositor completo fica só no preview central). Cada peça é recortada da sua origem — cabelo das sheets `hairs_<gênero>_01_15/16_30.png` (ou do arquivo individual), olhos de `eyes_<gênero>_…png`, bocas da arte original de `mouths_<gênero>_…jpeg` — e passa pelo mesmo tratamento: o fundo claro ligado à borda vira transparente (o branco dos olhos e dos dentes, cercado pelo traço, fica; nas bocas sai também o brilho de pele em volta), caixa justa pelo alfa e centralização no quadrado com a margem da categoria (`PartThumb.PAD`; peças miúdas têm zoom limitado por `PartThumb.MIN`). Uma categoria nova só precisa registrar a sua origem (`PartThumb.register(tipo, (corpo, id, A) => ({ img, rect }))`) e um `part` em `Config.LOOK_SLOTS` para ganhar as mesmas miniaturas.

Personagem salvo: `inventory: [{ uid, id, seen }]` (um `uid` por exemplar, ex.: `roupa_ninja#1`) e `equip: { slot: uid }`. Personagens antigos que já fizeram o tutorial recebem a Shuriken equipada e a Roupa Ninja na mochila ao abrir. As regras ficam no módulo `Gear`.

## Status Base
O **avatar** do cartão da vila (e do Vale), ou a tecla `U`, abre a janela de **Status Base** (`StatusUI`), na moldura `assets/ui/status_menu_frame.png` (cópia leve recortada em `assets/ui/small/status_menu_frame.png`, medidas em `StatusUI.BOX`): o ninja e a arma equipada à esquerda; **HP, ATK, DEF, CHK, VEL** e o **Poder** total à direita, com o bônus dos equipamentos em verde; embaixo nível, ranking, EXP e ouro. Clicar num status explica como ele funciona.

| Status | Base (nível 1) | Por nível | Na batalha |
|---|---|---|---|
| **HP** | 1000 | +50 | HP máximo em jogo |
| **ATK** | 100 | +2 | dano das armas: ATK de quem ataca contra a DEF do alvo |
| **DEF** | 100 | +2 | reduz o dano recebido na mesma comparação |
| **CHK** | 240 | +1 | Chakra de cada turno (andar, ataques e jutsus); o que sobra ajuda na rodada extra |
| **VEL** | 100 | +1 | ordem dos turnos e chance de rodada extra |

- **ATK × DEF** (`Config.ATK_DEF`): dano × (ATK ÷ DEF)^0,75, entre ×0,5 e ×1,8. Iguais = ×1; ATK maior causa mais dano, DEF maior recebe menos.
- **VEL** (`Config.SPEED`): fora dos treinos, o mais rápido começa e os turnos seguem a ordem da VEL (vale para 2 ou mais bonecos). Depois de cada turno há uma chance de **rodada extra** antes dos adversários: (VEL − VEL média dos adversários) ÷ VEL deles × 0,5, no máximo **25%**, nunca duas seguidas (*RODADA EXTRA!*).
- **Chakra que sobra:** soma até **15%** à chance de rodada extra, na proporção da sobra sobre o Chakra do início da partida (`Stats.chakraChance`). Vale para jogador e bots. As duas partes juntas têm teto de **35%**. Passar a vez ou deixar o tempo acabar não conta o Chakra.
- **Equipamentos por raridade** (`Config.GEAR_STATS`): cada tipo tem um perfil Comum, multiplicado pela raridade. Equipamentos futuros só precisam de `slot` e `rarity` (ou `stats` próprios). Consumíveis e jutsus não dão status.

| Tipo | Comum | Incomum ×1,8 | Raro ×3 | Mítico ×4,5 | Lendário ×6,5 | Divino ×9 |
|---|---|---|---|---|---|---|
| Arma | ATK 12 · VEL 2 | ATK 22 · VEL 4 | ATK 36 · VEL 6 | ATK 54 · VEL 9 | ATK 78 · VEL 13 | ATK 108 · VEL 18 |
| Roupa | HP 60 · DEF 10 | HP 108 · DEF 18 | HP 180 · DEF 30 | HP 270 · DEF 45 | HP 390 · DEF 65 | HP 540 · DEF 90 |
| Chapéu | DEF 6 · CHK 10 | DEF 11 · CHK 18 | DEF 18 · CHK 30 | DEF 27 · CHK 45 | DEF 39 · CHK 65 | DEF 54 · CHK 90 |
| Máscara | DEF 4 · VEL 4 | DEF 7 · VEL 7 | DEF 12 · VEL 12 | DEF 18 · VEL 18 | DEF 26 · VEL 26 | DEF 36 · VEL 36 |
| Colar | HP 40 · CHK 20 | HP 72 · CHK 36 | HP 120 · CHK 60 | HP 180 · CHK 90 | HP 260 · CHK 130 | HP 360 · CHK 180 |
| Anel | ATK 6 · CHK 10 | ATK 11 · CHK 18 | ATK 18 · CHK 30 | ATK 27 · CHK 45 | ATK 39 · CHK 65 | ATK 54 · CHK 90 |

- **Passivas e ativas:** os itens já têm os campos `passive: []` e `active: null` (formato em `Config.ABILITY_KINDS`); `Stats.of` soma passivas sempre ativas (`stat`). Nenhum item tem habilidades ainda.

## Menu de Itens (Z X C)
O medalhão **Itens** da vila (tecla `O`), entre **Jutsus** e **Ninjas**, abre o menu de Itens (`ItemsUI`), montado sobre a arte `assets/ui/items_menu_frame.png` (cópia leve recortada em `assets/ui/small/items_menu_frame.png`; os elementos ficam por cima nas posições medidas em `ItemsUI.BOX`, base 1000 × 928, e escalam com a janela):
- **Itens Rápidos:** o ninja e os slots **Z**, **X** e **C**, com o contador da pilha equipada.
- **Itens:** os itens da Mochila (grade 4 × 4, sem categorias, setas de página). O item equipado mostra a letra do slot.
- Clique num slot e depois no item (ou o contrário), use os botões **Z X C** da caixa de informação, ou dê duplo clique para equipar/tirar. Só itens usáveis em batalha entram nos slots; cada item fica num slot só.

Personagem salvo: `itemEquip: { z, x, c }` com o id do item. Personagens antigos sem `itemEquip` recebem os itens usáveis da Mochila em ordem (`ItemSlots`). Na Mochila, o botão **Menu de Itens** de um item usável abre este menu.
O ícone vem da tira `hud_icons_clean.png` (novelo, sem círculo de fundo).

## Jutsus
Jutsus são aprendidos com os mestres e **não ficam na Mochila**: só se equipam no menu de Jutsus. O ícone **Jutsus** da vila (tecla `J`) abre o menu (`JutsusUI`), sobre a arte `assets/ui/jutsus_menu_frame.png` (mesmo padrão de Status e Itens, medidas em `JutsusUI.box`): à esquerda o ninja, com o nome na placa de baixo e os slots **Slot F** e **Slot R** dos lados (`Config.JUTSU_SLOTS`; os nomes já estão na arte), à direita os jutsus aprendidos na grade 4 × 4. Não há filtros por tecla: qualquer jutsu entra em qualquer slot. Clique num slot e depois no jutsu (ou o contrário), use **Equipar no F/R**, **Mover** e **Desequipar**, ou dê duplo clique.

Personagem salvo: `jutsus: ['shunshin']` (aprendidos) e `jutsuEquip: { f, r }`. As regras ficam no módulo `Jutsu`.

### Rankings (D a SS)
Cada jutsu mostra o seu ranking num selo (miniaturas, slots da HUD, menu e recompensas), com as mesmas cores da raridade dos itens (`Config.JUTSU_RANKS`):

| Ranking | Cor (raridade) |
|---|---|
| D | Comum |
| C | Incomum |
| B | Raro |
| A | Mítico |
| S | Lendário |
| SS | Divino |

### Preço dos jutsus: Chakra máximo
Jutsus **não têm limite de usos**. Além do custo do turno, cada uso corta o **Chakra máximo** do ninja (jogador ou bot) até o fim da partida (`Config.JUTSU_DRAIN`, `Game.drainChakra`). Corte = % do Chakra máximo inicial = Ranking × vantagem do efeito:

| Ranking | D | C | B | A | S | SS |
|---|---|---|---|---|---|---|
| Base | 8% | 10% | 13% | 16% | 20% | 25% |

- **Vantagem:** teleporte ×1, clone ×1,5 (faz o inimigo errar metade dos golpes, sem precisar mirar), outros ×1,25. Hoje: **Shunshin 8%** e **Jutsu de Clone 12%** por uso. Um jutsu novo já entra na conta; `power.drain` define um valor próprio.
- **Piso:** o máximo nunca cai abaixo de metade do inicial, e o custo do turno nunca passa do máximo atual. Assim, sempre dá para lutar e usar jutsus.
- **Na tela:** a parte consumida aparece riscada no fim da barra de Chakra; o corte também sai sobre o ninja e no registro.
- **Bots:** pagam o mesmo preço e usam menos jutsus conforme o Chakra máximo deles diminui (`BOTS.use.jutsu.saver`).
- **Treinos com o Ebasu e o Iruke:** sem corte.

### Shunshin (Ranking D)
`Config.JUTSUS.shunshin`, arte `assets/jutsus/shunshin_d.png` (cópia leve, só o miolo da arte, em `assets/jutsus/small/`), ensinado pelo Ebasu no 2º treino.
- Na batalha ele aparece no slot da HUD em que foi equipado. Apertar a tecla (ou clicar) gasta **100 de Chakra** e troca o próximo disparo pela **pedra** (`Config.WEAPONS.rock`): mesmo arremesso da Shuriken, sem dano e sem cratera. Não combina com os ataques 1–9 nem com a FÚRIA.
- Onde a pedra cai, o teleporte acontece: uma cortina de fumaça densa, feita de chakra (sem bomba), esconde o ninja por completo e ele some; outra cortina se abre **no ponto exato em que a pedra bateu** (`Game.landingSpot`) e ele reaparece de dentro dela. Embaixo de uma plataforma, numa parede ou dentro de um buraco, ele surge ali mesmo e cai até o próximo chão; se não houver, cai para fora do mapa.
- **Selo:** sempre o do **Carneiro** (`Config.SEALS.jutsu`).
- O turno só termina quando a fumaça baixa.

### Jutsu de Clone (Ranking D)
`Config.JUTSUS.clone_jutsu`, miniatura `assets/jutsus/clone_jutsu_thumb.jpg` (original enviado em `.jpeg`, cópia leve em `assets/jutsus/small/`), ensinado pelo Iruke no 5º treino. Custa **120 de Chakra**, não combina com ataques nem com a FÚRIA e **gasta o turno** (`Game.castClone`).
- **Selos:** Tigre → Javali → Boi → Cão, cerca de 2,6 s no total (`Config.SEALS.jutsu`). Depois da sequência, a fumaça sobe em volta do ninja e ele some. Ela é feita de chakra, então não aparece bomba. Em seguida, ele e o clone surgem **no mesmo instante**, com a mesma cortina, em dois lugares sorteados: chão firme, distintos e longe dos outros combatentes (`cloneSpots`, `Config.CLONE`). A **câmera fica no adversário** o tempo todo.
- **Idênticos:** o clone herda do próprio ninja (`Object.create`), então nome, ranking, vida, equipamentos e animações são sempre os mesmos. Enquanto o mistério dura (`hidden`), o guia de mira aparece nos dois, virar fora da vez vira os dois e o professor do treino não vai atrás de ninguém. A IA escolhe o alvo às cegas (50%).
- **Câmera:** enquanto houver clone em campo, clicar no cartão do ninja não leva a câmera nem ao original nem ao clone (`Game.focusCam`). O minimapa continua livre, e na sua vez a sua foto ainda devolve a câmera a você.
- **Revelação:** na vez do original, ou quando ele perde vida. Depois do jutsu não há rodada extra por VEL, que revelaria o verdadeiro na hora.
- **O clone** não tem turno, não ataca, não conta para a vitória e some na fumaça com qualquer dano a partir de 1, inclusive do dono, ou se ficar sem chão. Usar o jutsu de novo troca o clone.
- **Bots:** o jutsu entra no sorteio do `BotFactory`. A IA não tem limite de usos (só o preço em Chakra máximo), mas nunca o usa no primeiro turno nem com um clone em campo (regras em `Config.BOTS.use`, ver *Bots aleatórios*).

### Bomba de Fumaça (Item consumível, Comum)
`Config.GEAR_ITEMS.bomba_fumaca`, slot `item`, borda Comum (cinza claro/branco), arte `assets/items/bomba_fumaca_comum.png` (cópia leve sem fundo em `assets/items/small/`). Fica só no **menu de Itens** (não aparece na Mochila) e se equipa nos slots rápidos Z X C.
- **Acumulável** (`stack`): todas as bombas ocupam um só espaço com o contador; o número diminui a cada uso, e o espaço some quando acaba.
- **Na batalha** entram os itens equipados nos slots **Z X C** pelo menu de Itens, com o contador. Usar é uma ação livre (não encerra o turno): a bomba estoura aos pés do ninja e abre uma **cortina de fumaça translúcida** em volta dele, que dura de **1 a 3 turnos** (sorteado; sem contador em campo, a duração aparece só no registro). Enquanto ela dura, cada ataque inimigo tem **50% de chance de errar** (*ERROU!*, 0 de dano).
- **1 uso por partida** por jogador (o slot fica marcado *USADO*). O gasto já sai da pilha salva no personagem (menos nos treinos do Ebasu).
- Regras em `use: { kind: 'veil', turns: [1, 3], evade: 0.5, perMatch: 1 }`. Recebe-se no 3º treino (1 na entrega + 2 no fim). Quem ganhou bombas na versão anterior (2º treino) continua com elas.

Personagens que concluíram o 2º treino na versão anterior (Bomba de Fumaça como poder no slot F) são convertidos ao abrir: aprendem o Shunshin já equipado no F e mantêm a Bomba de Fumaça na Mochila, agora como item.

### Roupa Ninja (Comum)
`Config.GEAR_ITEMS.roupa_ninja`, slot `outfit`, com uma arte por gênero no mesmo quadro de `base_<gênero>.png`: `assets/items/roupa_ninja_male.png` e `assets/items/roupa_ninja_female.png` (cópias leves em `assets/items/small/`). Com ela equipada, o `CharacterComposer` troca o corpo base pela roupa (cabelo, olhos e boca continuam por cima) na batalha, na vila, na Mochila e em **Seus Ninjas**.

Para a caminhada, cada roupa tem a sua folha em `assets/animations/walk_<gênero>_<roupa>.png` (4 colunas × 1 linha, fundo branco removido; cópias leves em `assets/animations/small/`, com o original de reserva): `walk_male_roupa_ninja`, `walk_female_roupa_ninja`, `walk_male_neruto_outfit` e `walk_female_neruto_outfit`. O fatiamento fica em `art[gênero].sheet` (`cols: 4`, `fps: 11`, `loop`, `rect` / `headX` / `top` / `feetY` por quadro e `scale` pela largura da cabeça), medido na folha original. Pivô **bottom_center**: os pés de cada quadro ficam na linha de base e o centro da cabeça na mesma coluna, então os 4 quadros não saltam e olhos, boca, cabelo e acessórios acompanham a cabeça. O `CharacterComposer` escolhe a folha pelo gênero + roupa equipada (Mochila, Mercado, vila, Vale e batalha); uma roupa sem folha própria anda com a folha da base sem roupa (`walk_<gênero>.png`). Ordem das camadas: corpo/roupa (parado ou quadro da caminhada) → olhos → boca → cabelo → acessório sobreposto (óculos). Roupas e chapéus novos entram em `GEAR_ITEMS` com `slot`, `rarity`, `art` (com `walk` + `sheet` para a caminhada) e o recorte `icon` da miniatura.

### Conjunto do Neruto (Raro, masculino e feminino)
Cada gênero tem o seu item (`body: 'male' | 'female'`): o item só aparece na loja e só se equipa no corpo certo.
- **Roupa do Neruto** (`neruto_outfit_male`, `neruto_outfit_female`), slot Roupa: jaqueta laranja com ombros azul-marinho, gola branca, calça laranja com coldre e sandálias azuis. Arte enviada em `assets/items/neruto_outfit_<gênero>.jpeg` (fundo branco), recortada com transparência e alinhada pela cabeça ao quadro de `base_<gênero>.png` em `assets/items/neruto_outfit_<gênero>.png` (cópia leve em `small/`); caminhada em `assets/animations/walk_<gênero>_neruto_outfit.png`. Miniatura pelo recorte `icon`, como a Roupa Ninja.
- **Óculos do Neruto** (`neruto_goggles_male`, `neruto_goggles_female`), slot Chapéu (personagens antigos que usavam no slot Acessório passam para o Chapéu sozinhos): óculos de proteção verde-petróleo com lentes redondas e aro metálico, usados na testa. A arte é uma **camada isolada e frontal** (só os óculos, sem a alça de trás, sem corpo, rosto ou cabelo), já no enquadramento de cada base: `assets/items/neruto_goggles_<gênero>_layer.png`, no quadro inteiro de `base_<gênero>.png` (1728 × 2304, fundo transparente), desenhada nas mesmas coordenadas da base, sem nenhum ajuste extra. O jogo carrega primeiro a cópia leve em `small/`: **ao trocar a arte, gere a cópia de novo** (metade do tamanho), senão o jogo continua mostrando a antiga. O compositor desenha essa camada na camada do acessório (por cima do cabelo, `head_anchor`), acompanhando o sobe-e-desce da cabeça na caminhada, em todo lugar: Mochila, Aparência, Jutsus, Itens, Mercado, ninjas do Vale e combate. **Reserva:** sem o arquivo da camada, entra o recorte antigo `neruto_goggles_<gênero>.png` no `box` dele (`art[gênero].fallback`); sem nenhum, o avatar carrega sem os óculos. Miniatura dos dois: `assets/items/thumbs/neruto_goggles_thumb.png` (cópia leve em `thumbs/small/`), com as antigas de `icons/` de reserva.
- Status pela tabela de raridade (Raro × 3): Roupa HP +180 · DEF +30; Óculos DEF +12 · CHK +18 · VEL +12.

Acessórios novos com visual no rosto (máscaras, faixas…) seguem o mesmo padrão: `slot: 'acc'`, `art[gênero].box` e `img` para a miniatura. `Gear.accOf` / `Gear.dress` levam o acessório equipado ao `CharacterComposer` (batalha, vila, Mochila, Aparência, Mercado e retratos).

## Categorias e dica dos itens
- **Mochila** (`Config.BAG.filters`): Todos, Chapéus, Roupas, Armas, Acessórios, Anéis e Braceletes.
- **Aparência** (uma por `Config.LOOK_SLOTS`): Todos, Cabelos, Olhos, Bocas, Asas, Auras e Pets.
- **Itens:** sem categorias.
- **Mercado** (`Config.SHOP.tabs`): Todos, Chapéus, Roupas, Armas, Acessórios, Anéis, Braceletes, Cabelos, Olhos, Bocas, Asas, Auras, Pets, Itens e Jutsus. As que ainda não têm produto mostram um aviso.
- Em telas pequenas as categorias ficam numa linha que desliza.
- **Dica (`ItemTip`):** com o mouse sobre um item, uma janela quadrada mostra miniatura, tipo, raridade e status. Vale para Mochila, Itens, Jutsus, Aparência e Mercado.

## Mercado da Vila (loja)
O local **Mercado** de qualquer vila abre a loja (`ShopUI`, tecla de fechar: `Esc`). A janela usa a moldura `shop_menu_frame`: à esquerda só a **prévia** do ninja, com o **ouro** na placa de cima e o nome na de baixo, que veste o item ou estilo escolhido na grade antes da compra (sem salvar); à direita a loja, com a grade 4 × 4 com páginas e o preço em cada célula, e embaixo o cartão do item com raridade, status, descrição e o botão **Comprar**. Duplo clique também compra. Dentro de cada categoria a ordem é o ranking e, no empate, o **lançamento** (posição no registro): item novo entra depois dos antigos.

- **Abas:** as 15 categorias de `Config.SHOP.tabs` (ver *Categorias e dica dos itens*).
- **Catálogo** (`Shop.catalog`): todos os itens de `WEAPON_ITEMS` e `GEAR_ITEMS` que servem no corpo do personagem (Shuriken, Roupa Ninja, Roupa e Óculos do Neruto, Bomba de Fumaça…) e os cosméticos do gênero: **30 cabelos, 30 olhos e 30 bocas** (`PartCatalog`), menos os estilos iniciais, que já vêm liberados. Itens novos entram sozinhos; `shop: false` tira um item da venda e `price` fixa um preço. O que não dá para comprar agora (falta ouro ou já é seu, com o ✓) fica quase apagado na grade.
- **Miniaturas:** equipamentos e itens pelo `Gear.iconURL` (1º quadro da arma, recorte da roupa ou `img` dedicada); cosméticos pela `PartThumb` (só a peça, como na Aparência). Novos itens e estilos ganham miniatura pelo mesmo caminho.
- **Compra** (`Shop.buy`): desconta o ouro; equipamentos e itens vão para a Mochila / menu de Itens (pilhas acumulam), cosméticos entram em `unlocks` e aparecem na Aparência. Equipamento já comprado aparece como **Adquirido** (✓).

### Ranking → Status → Preço
Uma só progressão para tudo: a raridade define o multiplicador de status (`GEAR_STATS.mult`, só equipamentos) e o preço (`Config.SHOP.price × weight`, de 10 em 10).

| Raridade | Status (× perfil Comum) | Preço base | Arma (×1,25) | Roupa (×1) | Acessório (×0,85) | Item (×0,5) | Cosmético (×0,6) |
|---|---|---|---|---|---|---|---|
| Comum | ×1 | 120 | 150 | 120 | 100 | 60 | 70 |
| Incomum | ×1,8 | 350 | 440 | 350 | 300 | 180 | 210 |
| Raro | ×3 | 900 | 1130 | 900 | 770 | 450 | 540 |
| Mítico | ×4,5 | 2200 | 2750 | 2200 | 1870 | 1100 | 1320 |
| Lendário | ×6,5 | 5200 | 6500 | 5200 | 4420 | 2600 | 3120 |
| Divina | ×9 | 12000 | 15000 | 12000 | 10200 | 6000 | 7200 |

Perfis Comum por tipo (`GEAR_STATS.slots`): Arma ATK 12 · VEL 2; Roupa HP 60 · DEF 10; Chapéu DEF 6 · CHK 10; **Acessório DEF 4 · VEL 4 · CHK 6**; Anel ATK 6 · CHK 10; **Bracelete ATK 4 · DEF 4 · VEL 2**. Chapéu ×0,8 e Anel/Bracelete ×0,9 no preço. A Shuriken tem perfil próprio (`stats`): **ATK 8 · VEL 6**, mais veloz, contra ATK 12 · VEL 2 da Kunai, com a mesma soma.

**Cosméticos não dão status de combate.** O ranking deles vem do número do estilo (`cosmeticTiers`): 01–12 Comum, 13–22 Incomum, 23–30 Raro.

## Ferreiro (nas 5 vilas)

Abre no local **Ferreiro** da vila (`ForgeUI`, regras em `Forge`, números em `Config.FORGE`). Duas abas na lateral da janela.

**Fortalecimento:** o item fica no centro e até 4 **Tomoes** entram ao norte, leste, sul e oeste.
- **Tomoes** (`tomoe_<fogo|vento|raio|terra|agua>_<d…ss>`): 5 elementos, na ordem e nas cores da roda de chakra, em Ranking D, C, B, A, S e SS (bordas Comum a Divino).
- **Receita** (`recipe`): cada tipo de item pede os seus 4 elementos. Pelo menos 1 Tomoe é obrigatório; cada um soma na chance.
- **Chance:** `points[Ranking do Tomoe] × step[Ranking do item]`, somada e limitada a 100%. O Tomoe melhor aumenta; o item mais forte diminui.
- **Fragmentos:** cada passo gasta fragmentos do próprio item (`Forge.fragNeed` = `frags[raridade] × upFrags[Ranking do fortalecimento]`): Comum 3, 6, 10, 16, 24; Raro 6, 12, 20, 32, 48. Dojutsus não têm fragmento e não pedem.
- **Ryo:** `gold[Ranking do item] × goldRar[raridade]`. Tomoes, fragmentos e Ryo são gastos também na falha, mas o item nunca quebra nem perde Ranking.
- **Resultado:** o item vai de D a SS, com status multiplicados por `1 + bonus`. Só a **sombra** muda de cor (no ícone e na arma em mãos); a borda continua sendo a raridade. Fica salvo em `inventory[].up` (0 a 5); nos Dojutsus, em `eyeUp`.
- **Listas:** em cima, os itens com status (Chapéu, Roupa, Arma, Acessório, Anel, Bracelete, Olhos, Asa, Aura, Pet), SS → D dentro de cada tipo; embaixo, os Tomoes a partir do Fogo, SS → D. Clique duplo (ou **Usar**) coloca; clicar no lugar tira.

**Criação:** junta **fragmentos** (`frag_<id do item>`, o mesmo ícone com rachaduras, feito em código por `Forge.icon`), materiais e Ryo. Sem porcentagem. As quantidades vêm de `frags`/`craftGold` ou do campo `craft: { frags, gold, materials: [{ id, qty }] }` do item. Todo **equipamento** novo do catálogo já ganha fragmento e receita. Os **Itens** (consumíveis do menu de Itens) não se criam nem se fortalecem; fragmentos antigos deles viram o próprio item (3 = 1, arredondando para cima).

- **Lista de Criação:** só os itens de que o personagem tem fragmentos.
- **Materiais** (`Config.MATERIALS`, 26). O Ranking diz quanto o material é trabalhado e nunca passa do Ranking do item que o usa:
  - **Comum:** Pano, Linha, Trapos, Elástico, Bambu, Madeira, Carvão, Barras de Ferro e de Cobre, Tintas puras (Vermelha, Amarela, Azul, Branca, Preta).
  - **Incomum:** Couro, Vidro, Plástico, Tintas de mistura (Laranja, Verde, Roxa, Rosa, Marrom).
  - **Raro:** Barra de Aço, Tecido Reforçado, Selo Mágico. **Mítico:** Barra de Ouro.
- **Receitas** (`craft.materials` do item): Comum pede 10 fragmentos e 7 materiais (3 + 2 + 2); Raro, 20 fragmentos e 13 (3 raros, 4 incomuns, 6 comuns).

  | Item | Materiais |
  |---|---|
  | Shuriken | 3 Barra de Ferro, 2 Carvão, 2 Barra de Cobre |
  | Kunai | 3 Barra de Ferro, 2 Carvão, 2 Trapos |
  | Roupa Ninja | 3 Pano, 2 Linha, 2 Tinta Preta |
  | Roupa do Neruto | 3 Tecido Reforçado, 4 Tinta Laranja, 6 Linha |
  | Óculos do Neruto | 3 Barra de Aço, 4 Vidro, 6 Elástico |
  | Bochechas do Neruto | 3 Selo Mágico, 4 Tinta Rosa, 6 Tinta Preta |

  Equipamento novo sem `craft` recebe até 3 materiais pelo campo `slots` deles (`Forge.autoMaterials`).
- **Nas cartas** caem só os materiais que alguma receita usa (`Forge.usedIn`), 2 ou 3 por carta (`matQty`); no Vale continuam só Tomoes. `card: false` tira um material.
- **Aula do Ebasu** (`ForgeLesson`): depois do Campo de Treinamento, na chegada à vila. O aluno cria a Roupa Ninja com o que o treino deu e a fortalece com 4 Tomoes B, 3 fragmentos e Ryo dados na hora. `forgeLesson` no personagem: 1 = falta criar, 2 = falta fortalecer, 3 = concluída. É obrigatória: a janela não fecha antes do fim e, ao recarregar, a aula volta. Depois dela começam as *Aulas dos menus*.
- **Arte dos materiais:** folha original em `assets/materials/materials_sheet_v2.jpeg` (8 × 4, 25 ícones; o Tecido Reforçado é o Pano recolorido), fatiada em `assets/items/materials/<id>.webp` com a moldura de bronze e aço (`framed: true`: o ícone enche a célula). **Tintas:** sempre o mesmo frasco com rolha, gota e poça; cor nova é uma linha em `DYES` (`{ name, color }`), pintada no molde `tinta_cor.webp` + `tinta_pote.webp` (`Forge.dye`).
- **Mochila:** fragmentos, Tomoes e materiais ficam na categoria **Outros**, depois de Braceletes.
- **De onde vêm:** recompensas de missões (`rewards.items`) e cartas (`Config.CARDS.kinds`).
- **Asas, Auras e Pets** são equipamentos com status, passivas e ativas (`GEAR_ITEMS` com `slot: 'wings' | 'aura' | 'pet'`): ficam no inventário e são equipados na Aparência (`equip.wings`, `equip.aura`, `equip.pet`).
- **Dojutsus:** só os olhos listados em `Config.DOJUTSUS` têm status. Ainda não há nenhum.
- **Bots** usam armas fortalecidas até o teto do ranking deles (`Config.BOTS.forge`); é só visual, os status continuam sendo os do ranking.

Testes: `node tests/browser/ferreiro.e2e.js` e `node tests/browser/aula_ferreiro.e2e.js` (aula, recompensas das missões, janela de missões e faixa de turno).

## Aulas dos menus (`Tour`)

Aulas obrigatórias, dadas pelo professor responsável pela história naquele momento. Cada menu da vila e do Vale só aparece quando a aula dele começa (`Tour.has`), e os atalhos de teclado seguem a mesma regra.

| Depois de | Professor | Aulas |
|---|---|---|
| Campo de Treinamento | Ebasu | Ferreiro, Mochila, Status, Aparência, avisos (`!`) e Missões, ida ao Vale |
| Shunshin e Vento | Ebasu | Jutsus (na vila), volta ao Vale |
| Itens e Chakra | Ebasu | Itens, Seus Ninjas, batalhas do Vale |
| Jutsu de Clone | Iruke | Academia Ninja, ninjas espalhados pelos mapas |

- **Sem pular:** só o alvo do passo aceita clique; X, Esc e clique fora não fecham. Ao recarregar, a aula recomeça.
- **Progresso:** `lessons` no personagem. Quem já jogava antes tem como feitas as aulas de trechos que já passou (`Tour.done`).
- **Novidade no jogo = aula nova:** uma entrada em `Tour.LIST` e os passos em `Tour.STEPS` (formato no comentário da classe).

Teste: `node tests/browser/tutoriais.e2e.js` (joga todas as aulas).

## Linha de produção dos itens (`ItemFactory`)

Para criar um item basta cadastrar nome, `slot`, raridade e arte em `WEAPON_ITEMS` ou `GEAR_ITEMS`. O resto sai sozinho das tabelas:

| Parte | De onde vem |
|---|---|
| Status | `GEAR_STATS` (tipo × raridade), ou `stats` do item |
| Preço | `SHOP` (raridade × tipo; × `SHOP.ability` com passiva ou ativa), ou `price` |
| Miniatura | `img`, `icon`, ou recorte automático da própria arte |
| Fragmento, miniatura dele e receita de criação | `FORGE`, `Forge.icon`, `MATERIALS` |
| Receita de fortalecimento | `FORGE.recipe` |

Depois de carregar a arte, `ItemFactory.run()` passa **todos** os itens por essa conferência, os antigos também, e avisa no console se faltar algo (por exemplo, item sem arte). Consumíveis só têm preço e miniatura. No Mercado, itens acumuláveis mostram a quantidade que o jogador já tem.

## Bochechas do Neruto e passivas de início de rodada

`neruto_cheeks_male` / `neruto_cheeks_female`: Acessório **Raro**, um desenho para cada corpo, na camada `cheek` (sobre a pele, atrás do cabelo e do chapéu; use `art[corpo].layer`). Primeiro item com passiva, o **Chakra Laranja** (`CHEEKS_PASSIVE`). A cada rodada, desde a primeira, há sorteios separados, e **tudo acaba no fim da rodada em que saiu** (para continuar, precisa sair de novo):

| Efeito | Chance | Quando é sorteado | Valor |
|---|---|---|---|
| Cura | 12% | rodada do portador | 8% da Vida máxima (só ferido) |
| Ataque | 15% | rodada do portador | ATK +20% |
| Defesa | 15% | rodada do adversário (quando ele recebe os golpes) | DEF +20% |

**Raposa de Nove Caudas:** quando um ou mais efeitos ativam, ela surge ao lado do ninja com a mesma animação dos selos de mão (`Config.FOX`, `Game.drawFoxes`, `assets/fx/raposa_nove_caudas.webp`). Com um clone escondido, aparece nos dois.

O mesmo efeito nunca sai duas vezes na rodada. Ao ativar, o redemoinho de chakra cobre o ninja em **laranja** (`Game.SWIRL.orange`) e fica até a ação da rodada dele terminar (`Game.passHold`; o Jutsu de Clone o apaga, para não entregar o verdadeiro), e os ícones aparecem à direita do cartão dele (`HUD.buffIcon`). Vale para jogador, adversário e bots; nos treinos com os professores não há sorteio. Outros itens usam o mesmo sistema com `passive: [{ when: 'turnStart', procs: [{ buff, chance, value }] }]`.

## Ângulo, pontaria e diferença de Ranking

- **Ângulo:** `aim` (0–90°) é o braço em relação ao corpo; `ground` é a inclinação do chão. O ângulo mostrado e disparado é a soma dos dois (de −30° a 90°), então muda ao andar, virar ou perder o chão. Subida para a frente levanta; descida abaixa. O mostrador e o guia de mira giram com o chão, e o ângulo anterior guarda o valor real do tiro e o lado dele.
- **Pontaria dos bots:** `RANK_DIFF.aim` diminui do Ranking mais baixo ao mais alto e, dentro da faixa, com o nível (`AIController.aimOf`). Vale nas missões, na Arena e no Vale.
- **Recompensa:** `RankGap` compara os dois Rankings. Cada um acima do vencedor soma 30% em XP, ouro e cartas; cada um abaixo tira 20% (`Config.RANK_GAP`, entre 20% e 250%). A janela de resultado mostra o ajuste.

Teste: `node tests/browser/bochechas_angulos.e2e.js`.

## Janelas flutuantes
Moldura padrão para menus e janelas flutuantes: `assets/ui/floating_window.png` (madeira + pergaminho), desenhada em 9 fatias para esticar sem deformar os cantos. O jogo usa a cópia simétrica `assets/ui/small/floating_window_sym.png` (metade direita espelhada, sem a fita do canto) e desenha a **faixa do título centralizada e fixa no topo**. Medidas em `Config.WINDOW`.

**Faixa de título:** `assets/ui/menu_header_banner.png` (placa de madeira com fitas vermelhas) em todas as janelas, no canvas (`HUD.ribbon`) e no DOM (`.fwin-ribbon`, também disponível como `.ns-header` para menus futuros). Ela é recortada em `assets/ui/small/menu_header_{l,c,r,fill}.png`: as pontas e o miolo com o ornamento ficam fixos, e a tira lisa estica dos dois lados do miolo para caber qualquer título sem deformar. Medidas em `Config.UI_ART.header`.

**Layout padrão (vale para todas as janelas, atuais e futuras: loja, forja, missões, inventário, rankings, configurações, confirmações):**
faixa centralizada no topo → título e subtítulo centralizados → etiqueta/texto → bloco de resumo ou recompensa **simétrico** (colunas de largura igual) → nota → **botões na base com a mesma largura**, centralizados, rótulo numa linha só (encolhe para caber).

- **Canvas:** `hud.menuPanel(c, { ribbon, title, subtitle, tag, text, summary: { head, cols: [{ label, value, color }], foot }, note, buttons: [{ id, label, red }], theme, close })` calcula a altura pelo conteúdo e centraliza a janela. Usado no pergaminho dos locais da vila, na tela de fim de partida (recompensa XP | ouro ou desempenho dano | acertos) e na confirmação de saída. Peças avulsas: `hud.floatWindow(...)` (moldura + área útil) e `hud.ribbon(c, cx, cy, texto)`.
- **DOM:** `AccountUI.floatWindow({ ribbon, html, theme, onClose })` abre a janela por cima da tela atual (fecha no ×, no Esc ou clicando fora). Dentro dela: `.fwin-q` (título), `.fwin-sub` (subtítulo), `.fwin-summary` (colunas iguais com `<div><small>rótulo</small><b>valor</b></div>`) e `.fwin-acts` (botões de largura igual, sem quebra). Usada na confirmação de exclusão de personagem.
- **Temas:** `classic`, `gelo`, `jade`, `noite`, `deserto` (filtro CSS sobre a moldura; no DOM, `data-theme`). Um tema também pode apontar para uma variante própria em `assets/ui/`. Cada vila escolhe o seu (`win` em `VillageCatalog.LIST`): Nuvem e Névoa usam `gelo`, Areia `deserto`.
- **Sem rolagem:** a janela se ajusta a 100dvh (a escala `--u` depende da largura e da altura). Sem a imagem, cai num pergaminho desenhado.

As telas cheias de menu (Seus Ninjas, Mapa da História, escolha de vila) continuam no pergaminho `menu_scroll.png`.

## Arena de Treino (nas 5 vilas)
O antigo "Dojo de Treino" de cada vila (Folha, Névoa, Nuvem, Pedra e Areia) virou a **Arena de Treino**: clique na construção e em **LUTAR**. Cada luta sorteia um bot 1 Jogador pelo pool dinâmico (`BotFactory`, veja abaixo), com o teto de raridade do ranking da sua faixa de nível, nome aleatório, HP de 800 + 50 × o seu nível e mira pelo Ranking e pelo nível (`AIController.aimOf`). A luta não dá XP; o prêmio vem das cartas de recompensa. O bot aparece com o ranking e o nível da sua faixa. No fim: **VOLTAR À VILA** ou **NOVO OPONENTE**. Sair da batalha também volta para a vila.

## Nota da partida e cartas de recompensa
No fim de duelos do Vale, da Arena de Treino e das missões de batalha (com vitória ou derrota; os treinos com os professores não têm) aparece a **nota da partida** e a mesa de cartas. Depois dela vem a tela de resultado, com a nota e o que as cartas deram.

**Nota** (`BattleGrade`, valores em `Config.GRADE`), até 100 pontos:

| Critério | Pontos | Como conta |
|---|---|---|
| Resultado | 25 | vitória 25 · empate 10 |
| Precisão | 25 | acertos ÷ disparos; 80% já vale tudo (a pedra do Shunshin não conta) |
| Vida | 25 | HP que sobrou |
| Dano | 5 | dano causado ÷ HP do adversário |
| Rapidez | 15 | só na vitória: seus turnos comparados ao esperado para o HP do adversário |
| Desafio | 15 | só na vitória: 5 contra o mesmo ranking ninja, +5 por ranking acima, 0 contra um ranking abaixo |

| Nota | D | C | B | A | S | SS |
|---|---|---|---|---|---|---|
| Pontos | 0 | 18 | 48 | 65 | 78 | 90 |
| Cartas que pode virar | 1 | 1 | 2 | 2 | 3 | 4 |

Quem perde fica no máximo com C.

**Cartas** (`CardDraw`, valores em `Config.CARDS`): 27 cartas viradas para baixo e um contador de **10 segundos**. Quando ele acaba, as que faltam viram sozinhas. O prêmio é salvo na hora em que a carta vira, e sair no meio também entrega as que faltam. A carta escolhida ganha uma aura da cor do ranking dela (as mesmas dos itens e jutsus); depois as outras se abrem, apagadas.

| Ranking | D | C | B | A | S | SS |
|---|---|---|---|---|---|---|
| Ouro | 5–10 | 12–20 | 25–40 | 60–90 | 150–200 | 400–500 |

Quanto mais forte o adversário vencido, melhor o baralho (`deck`, `wild`, `mult`). Dentro da faixa de nível, os números caminham para os do ranking seguinte (`CardDraw.table`). Na derrota vale sempre a composição do Gakusei.

| Adversário | D | C | B | A | S | 27ª carta ser SS (senão, S) | Ouro |
|---|---|---|---|---|---|---|---|
| Gakusei | 11 | 7 | 4 | 3 | 1 | 40% | ×1 |
| Genin | 10 | 7 | 5 | 3 | 1 | 48% | ×1,3 |
| Chuunin | 9 | 7 | 5 | 4 | 1 | 56% | ×1,7 |
| Jounin | 8 | 7 | 5 | 4 | 2 | 66% | ×2,2 |
| Anbu | 7 | 7 | 6 | 4 | 2 | 78% | ×2,8 |
| Kage | 7 | 6 | 6 | 4 | 3 | 90% | ×3,5 |

**Itens nas cartas:** 40% das cartas são item (`CARDS.item`), e a carta fica com a cor do Ranking dele. O normal é sair item do **mesmo Ranking** do adversário (Arena e Vale) ou da missão; acima disso a chance só cai, e abaixo nunca sai. Na derrota, vale o Ranking mais baixo.

| Ranking do item | Mesmo | +1 | +2 | +3 | +4 | +5 |
|---|---|---|---|---|---|---|
| Chance | 73,1% | 18% | 6% | 2% | 0,7% | 0,2% |

A diferença de Ranking entre os ninjas multiplica as chances de cima por 0,5 a 1,5. Tipos (peso): Tomoe 45, 2 a 4 fragmentos 30, consumível 25. Só entram os que existem naquele Ranking; itens novos entram sozinhos (`card: false` deixa de fora).

**Vale Verdejante** (`CARDS.valeKinds`): os itens das cartas são só **Tomoes**, com a mesma regra de Ranking. Nada de fragmentos nem consumíveis.

**Fragmentos** se destacam sempre que a carta está aberta: fundo noturno, faixa FRAGMENTOS com o nome do item, borda de cores em movimento e brilhos (`CardDraw.fragGlow` e `fragShine`).

**Apresentação** (`CARDS.intro`): as 27 cartas aparecem abertas, viram para baixo, vão para um monte e são embaralhadas de verdade; só então a escolha e o contador começam.

**Missões:** as recompensas (`reward.items`) são definidas à mão. Missão que dá Tomoes traz exatamente os 4 do item cujos fragmentos ela dá, com fragmentos para o 1º passo: Shunshin e Vento (Shuriken), Itens e Chakra (Roupa Ninja) e Desafio do Neruto (Kunai). Conferido por `tests/browser/cartas_materiais.e2e.js`.

**Cartas de missões com fragmentos** (`CardDraw.focus`): os materiais da mesa são só os da receita do item, e os Tomoes só os do fortalecimento dele; cada um aparece ao menos uma vez. O resto do sorteio segue o padrão. Vale sozinho para missões novas. No Desafio do Neruto: Barra de Ferro, Carvão e Trapos, com Tomoes de Fogo, Raio e Vento.

**Destaque** (`CardDraw.HI`): fragmentos em roxo e azul, Tomoes em laranja e dourado.

## Subir de nível

Em qualquer vitória que suba de nível, a tela `LevelUp` aparece depois da fala e das cartas e antes do resultado: o ninja surge da fumaça num redemoinho de Chakra, a medalha gira sobre uma shuriken e troca o número, e entram os ganhos de cada status e o novo Ranking, se houver. Enter, Espaço ou CONTINUAR fecham. Peças em `Config.LEVEL_UP` (`assets/fx/nivel_medalha.webp`, `nivel_shuriken.webp`). Teste: `node tests/browser/nivel_passivas.e2e.js`.

## Lápides e vila de cada ninja
- **Vila:** todo ninja em batalha tem uma (`Character.village`). A do jogador é a vila natal; cada bot do Vale, da Arena e das missões sorteia uma das cinco (`VillageCatalog.random`). Ela define o fundo do retrato e a lápide.
- **Retrato na batalha** (`Character.faceImg`, `HUD.faceBack`, valores em `Config.FACE`): ninja mais afastado, com contorno claro, sobre o marco da vila dele (`assets/villages/thumbs/retrato_<vila>.jpg`). Vale no cartão grande, no pequeno, na faixa de turno e no marcador de fora da tela.
- **Lápide** (`Tombstone`, `Game.updateGraves`): quem é derrotado some na fumaça e a lápide da vila dele cai no lugar. Quem cai do mapa ganha a lápide no chão firme mais próximo. As cartas só aparecem depois. Os treinos não têm derrota, então não têm lápide. **Batalhas de missão também não têm**: o derrotado fica caído, com o HP em zero. Para uma missão ter lápides, use `graves: true` nela (`MissionManager.LIST`).

| Vila | Pedra e topo | Em volta |
|---|---|---|
| Folha | calcário com topo em arco | musgo, trepadeira e grama |
| Névoa | pedra azulada com topo em ondas | água escorrendo, poça e neblina |
| Nuvem | mármore branco com topo em nuvem | filete dourado e nuvens |
| Pedra | rocha lascada | pedregulhos e rebites |
| Areia | arenito reto | dunas |

As artes são desenhadas em código. Vila nova: uma entrada em `Tombstone.STYLE` (sem ela, usa a lápide neutra).

### Símbolos das vilas (`VillageEmblem`)
Cada vila tem um símbolo em traço vetorial e uma cor de fundo: Folha (Konoha) vermelho, Areia (Suna) cor de areia, Névoa (Kiri) azul, Nuvem (Kumo) branco e Pedra (Iwa) marrom. Ele aparece gravado na lápide e como selo colorido:
- na batalha, ao lado do nome nos dois cartões e, sem o fundo, na ponta direita da faixa *SUA VEZ!* / *VEZ DE …*;
- na vila, no título e junto ao nome da vila no cartão do jogador (a barra de EXP usa a mesma cor; sem vila, verde);
- no Vale, ao lado do nome de cada ninja. O título do Vale leva a folha da placa da trilha.

Vila nova: uma entrada em `VillageEmblem.LIST`. `VillageEmblem.badge(c, vila, x, y, lado)` desenha o selo e `VillageEmblem.bare(c, vila, x, y, lado)`, só o símbolo.

## Bots aleatórios (pool dinâmico)
`BotFactory` monta os bots da Arena de Treino e os ninjas do Vale a partir dos registros centrais, lidos a cada sorteio, então **qualquer conteúdo novo entra sozinho**: armas (`WEAPON_ITEMS`), equipamentos por slot (`GEAR_ITEMS`: chapéu, roupa, acessório, anéis, braceletes e, quando existirem, asas, auras e pets), cabelos, olhos e bocas (`PartCatalog`), itens usáveis e jutsus (`JUTSUS`). Para tirar um item do sorteio, use `bot: false` nele.

- **Coesão:** só itens do corpo do bot (`body`), no slot certo e com raridade até o teto do ranking (`RANK_DIFF[rank].gear`; Gakusei = Comum … Kage = Divina). Cosméticos seguem o ranking do estilo (`SHOP.cosmeticTiers`).
- **Custo:** o preço do equipamento (o mesmo do Mercado) soma no máximo `Config.BOTS.budget[teto]`; `Config.BOTS.chance` diz a chance de cada slot ter algo.
- **Balanceamento:** os status do bot continuam os do ranking (Vale) ou os da Arena; o equipamento fica dentro desse orçamento e não soma por cima.
- **Na batalha:** o bot segura a arma sorteada e leva os itens (Z X C) e jutsus (F R) sorteados. A IA usa os dois de verdade (`AIController.useItem` / `useJutsu`, regras em `Config.BOTS.use`):
  - **Itens** (ação livre, antes de atirar): sempre abaixo de 60% do HP; depois de levar dano, 30% por turno.
  - **Jutsu de Clone:** 28% por turno (50% abaixo de 60% do HP). **Shunshin:** 24% (40%), reaparecendo a uma distância boa de tiro. Sem limite de usos; a chance cai conforme o Chakra máximo do bot é consumido (ver *Preço dos jutsus*).
  - Cada turno sem usar aumenta a chance, e nada é usado no primeiro turno do bot.
  - Um jutsu ou item de um tipo novo segue a regra `other`, então os bots já o usam; para um comportamento próprio, crie a regra do tipo.
  - **Ataques 4 a 9:** em 25% dos turnos a IA soma uma infusão sorteada de 4 a 8 (também com a FÚRIA); abaixo de 60% do HP pode usar o 9 (MAX).

## Compositor universal do avatar
Batalha, Vale, Mochila, Jutsus, Itens, Aparência, Mercado e as prévias montam o ninja com as mesmas camadas (`Config.AVATAR`, `CharacterComposer`), de trás para a frente:

aura → asas → cabelo (camada de trás, se houver) → corpo/base → roupa → braceletes → anéis → olhos → boca → cabelo → chapéu → acessório → **arma na mão** → pet

- O que aparece vem de `Gear.wearOf` (slots da Mochila + Asas, Auras e Pets equipados na Aparência, ou `look.wear` explícito em bots e prévias) e de `Gear.weaponLook` (arma equipada). As janelas usam uma cópia vestida: o personagem salvo não é alterado.
- **Âncoras:** `head_anchor` (chapéu e acessório acompanham a cabeça na caminhada), `body_anchor` (asas; anéis e braceletes só aparecem parado), `aura_layer` (atrás do corpo), `pet_layer` (no chão, não balança) e `weapon_anchor` (mão do braço estendido, `BODIES[…].muzzle`).
- **Item visual novo:** basta `art[gênero] = { src, small?, box: [x, y, w, h] }` no quadro de `base_<gênero>.png`; a camada vem do slot (ou de `art[gênero].layer`).
- **Arma na mão:** `HeldWeapon` desenha a mesma arte na batalha (com Fúria, carga e arremesso), no Vale e nas janelas. Arma nova sem `WEAPON_ART` usa a miniatura do item (`img`) no tamanho `Config.HELD_FALLBACK`. A arma acompanha a **respiração** do ninja parado (`Character.breath` / `hand`), qualquer que seja.
- **Troca de visual:** na Mochila, na Aparência e no Mercado, trocar algo solta uma **fumaça rápida** (`SwapSmoke`) só na parte que mudou, e a troca acontece com tudo coberto. A área sai da comparação do ninja antes e depois, então serve para qualquer tipo de item.
- **Moeda:** `Coin` desenha a moeda de furo quadrado ao lado de todo valor em ouro (canvas: `HUD.coinTxt` com o sinal `COIN`; janelas: `Coin.HTML`). As cartas mantêm o desenho delas.

## Câmera nas bordas da fase
Em batalha a câmera não desce abaixo da fase, então a faixa de fundo da frente não aparece. À direita ela passa um pouco da borda para a frente da fase ficar ao lado da barra de ataques; nessa folga o chão continua espelhado, só como desenho.

## Terreno: colisão separada do desenho
A arte do terreno (grama, tufos, bordas) continua igual, mas a colisão usa uma linha de chão caminhável (`Terrain.walkify`, ajustes em `Config.TERRAIN_WALK`): saliências estreitas da superfície viram decoração, a linha é suavizada e as subidas viram rampas, então nada de grama trava o passo. Só são removidos pixels acima dessa linha; crateras de projéteis continuam abrindo buracos na máscara normalmente. Vale para o tutorial (PNG) e para os terrenos gerados das missões; fases futuras com `terrain` em PNG ganham o mesmo tratamento.

## Personagens (corpo + olhos + cabelo)
**Nomes dos cabelos** (`HairCatalog.NAMES`): estilo + tema da cor. O mesmo número tem o mesmo tema nos dois gêneros.

| Nº | Masculino | Feminino |
|---|---|---|
| 01 | Rajada do Trovão | Rajada do Trovão |
| 02 | Espetado do Sol | Rabo Espetado do Sol |
| 03 | Ondulado do Musgo | Ondulado do Musgo |
| 04 | Juba da Chama | Juba Longa da Chama |
| 05 | Arrepiado da Ameixa | Chanel Ondulado da Ameixa |
| 06 | Bandana da Maré | Gorro da Maré |
| 07 | Repicado da Meia-noite | Longo Repicado da Meia-noite |
| 08 | Rabo Baixo da Sombra | Longo Liso da Sombra |
| 09 | Topete da Savana | Topete da Savana |
| 10 | Arrepiado do Corvo | Curto Repicado do Corvo |
| 11 | Repartido do Carvalho | Longo Ondulado do Carvalho |
| 12 | Repartido da Noite | Médio Repicado da Noite |
| 13 | Volumoso da Cinza | Chanel Volumoso da Cinza |
| 14 | Rajada do Luar | Juba Longa do Luar |
| 15 | Espetado do Trigo | Repicado do Trigo |
| 16 | Rabo de Cavalo do Mel | Rabo de Cavalo do Mel |
| 17 | Selvagem da Montanha | Ondulado da Montanha |
| 18 | Franjado da Neblina | Franjado da Neblina |
| 19 | Cuia do Ébano | Franja Reta do Ébano |
| 20 | Bagunçado do Cacau | Chanel Bagunçado do Cacau |
| 21 | Chanel da Prata | Longo Liso da Prata |
| 22 | Espetado da Raposa | Bagunçado da Raposa |
| 23 | Espetado da Neve | Cacheado da Neve |
| 24 | Topete do Aço | Curto Liso do Aço |
| 25 | Raspado da Castanha | Curto Liso da Castanha |
| 26 | Repicado do Oceano | Longo Repicado do Oceano |
| 27 | Arrepiado do Bambu | Curto Repicado do Bambu |
| 28 | Espetado da Cerejeira | Arrepiado da Cerejeira |
| 29 | Rajada da Geada | Juba Longa da Geada |
| 30 | Bicolor do Eclipse | Bicolor do Eclipse |
| 31 | Espetado do Neruto | Maria-chiquinhas do Neruto |

**Nariz:** todo ninja montado em camadas (jogador, bots e prévias) tem o mesmo nariz, desenhado em código entre os olhos e a boca (`Config.NOSE`: posição e tamanho por gênero).

**Cabelos avulsos** (`HairCatalog.EXTRA`, um registro por gênero, com `gender`, nome e raridade próprios): **Espetado do Neruto** (`male:31`) e **Maria-chiquinhas do Neruto** (`female:31`), os dois raros. Originais em `assets/hairs/`; o jogo usa as cópias leves de `assets/hairs/small/`, já no quadro da base. A cópia feminina é a arte original **espelhada na horizontal** e moldada à cabeça da base, com as pontas cortadas na borda do arquivo completadas, e tem uma camada `_back`, a maria-chiquinha do lado de longe, desenhada **atrás do corpo**. Um cabelo novo registrado aqui entra sozinho na Aparência, no Mercado (aba Cabelos) e no sorteio dos bots.

**Camada de trás dos cabelos femininos 01–30** (`HairCatalog.CUT`): em quase todos, a mecha que passa atrás do pescoço vem pintada na mesma célula da arte e, desenhada por cima, manchava a bochecha e a boca. Cada um tem ali a cor do traço e o contorno (caminho SVG, em px da sheet a partir da âncora do cabelo) da parte que fica atrás. `HairCatalog.source` separa a arte em duas camadas na primeira vez que o cabelo é usado: a **frente** (franja e mechas laterais, com o traço fechado na borda do corte) e a **trás** (`back`), que `drawHairBack` desenha antes do corpo, como no `female:31`. As imagens originais não mudam, as miniaturas continuam com a arte inteira (`HairCatalog.art`) e o corte acompanha a calibração. O `02` e o `16` não precisam de corte. **Ao trocar a arte de um cabelo, refaça (ou apague) a linha dele em `CUT`.**

O `CharacterComposer` desenha em camadas: **1)** parte de trás do cabelo (se houver) · **2)** corpo base (`base_*.png`) ou quadro de `walk_*.png` · **3)** olhos · **4)** nariz · **5)** boca · **6)** cabelo.

| Arquivo | Conteúdo |
|---|---|
| `assets/hairs_{male,female}_01_15.png` / `_16_30.png` | cabelos 01–30 (grade 5 × 3) |
| `assets/hair_female_{04,07,08,11,14}.png` | cabelos femininos longos em arquivo próprio |
| `assets/eyes_{male,female}_01_15.png` / `_16_30.png` | olhos 01–30 (grade 5 × 3) |
| `assets/mouths_{male,female}_01_15.jpeg` / `_16_30.jpeg` | bocas 01–30 (grade 5 × 3; fundo branco vira transparente ao carregar — PNG transparente também serve) |
| `assets/walk_{male,female}.png` | caminhada, 4 quadros |

O `PartCatalog` cataloga os 30 cabelos, 30 olhos e 30 bocas de cada gênero, todos com nome próprio (`NAMES` de `HairCatalog`, `EyeCatalog` e `MouthCatalog`: olhos são *Olhar* + tema da cor; bocas são a expressão). Camadas do personagem: cabelo de trás → base limpa → olhos → boca → cabelo. Só os iniciais vêm com `unlocked: true`; todos os outros ficam `unlocked: false`, ocultos, prontos para drops futuros (`PartCatalog.unlock()` é o gancho — o sistema de drops ainda não existe).

Encaixe: `EyeCatalog.BODY` (`eyeX`, `eyeY`, `eyeWidth`, `eyeOffsetX`, `eyeOffsetY`, `eyeScale`) `MouthCatalog.BODY` (`mouthX`, `mouthY`, `mouthOffsetX`, `mouthOffsetY`, `mouthScale`) e `HairCatalog.BODY` (`hairOffsetX`, `hairOffsetY`, `hairScale`) por gênero. Cada célula de olhos é recortada ao conteúdo visível antes de ser centralizada. A calibração fica numa ferramenta interna, fora da interface do jogo: ela ajusta esses valores ao vivo (salvos só no navegador de quem testa) e **Copiar valores** gera o trecho para fixar no código.

**Caminhada:** ~11 FPS sincronizados com o `deltaTime` e com a velocidade do passo; aceleração e desaceleração leves (`Config.WALK_ACCEL`, `WALK_DECEL`, `WALK_GLIDE`); olhos e cabelo acompanham o sobe-e-desce de cada quadro; micro-inclinação para frente (`WALK_LEAN`), bob senoidal discreto (`WALK_BOB`) e poeira nos pés. As folhas de caminhada (corpo e roupas) trazem olhos, sobrancelhas e boca de rascunho pintados no rosto; ao montar cada quadro, `CharacterComposer.cleanFace` troca essa área (`Config.WALK_FACE`) pela da arte parada da mesma roupa, que tem o rosto limpo. Vale sozinho para roupas novas com a cabeça no mesmo enquadramento.

## Cenários em camadas
`Config.STAGES.training`:
- **fundo fixo** `assets/bg_campo_treinamento.jpeg` (não destrutível, parallax leve)
- **plataforma destrutível** `assets/terrain_campo_treinamento.png` — o alfa vira a máscara de colisão; as crateras abrem buracos com borda queimada.

Sem essas imagens, o tutorial usa um Campo de Treinamento procedural no mesmo estilo. O treino e os duelos do Vale usam o mesmo mapa (ver *Mapa de batalha do Vale Verdejante*). As missões usam terreno procedural ao entardecer.

## Vilas (1 Jogador)
Depois do tutorial (`tutorialCompleted`), um personagem sem vila abre a tela **Escolha sua Vila**: ilustração e miniaturas das 5 vilas. A escolha salva `{ villageId, villageSelectedAt }` no personagem (localStorage), e o botão **Jogar** passa a levar direto para a vila.

- **Hub clicável (sem caminhada):** cada vila é uma ilustração isométrica 16:9 em `assets/villages/vila_{folha,nuvem,nevoa,pedra,areia}_hub.jpeg` (também aceita `_hub.jpg`). O jogo carrega a cópia leve de 1920 px em `assets/villages/small/`, e só usa o arquivo enviado ou o panorama antigo `_map.jpeg` se ela faltar. Miniaturas (960 px) em `assets/villages/thumbs/*.jpg`, geradas a partir dos hubs.
- **Locais** (`VillageCatalog.LIST[id].hub`): Sede do Líder, **Academia Ninja**, **Arena de Treino**, **Ferreiro** e **Mercado** (abre a loja), cada um com uma elipse clicável `[cx, cy, rx, ry]` medida sobre a ilustração (referência 1200 × 675). O local em foco (mouse ou teclado) ganha um **contorno dourado que acompanha a caixa da estrutura**, com cantos arredondados, cantoneiras e brilho suave pulsando, e a própria estrutura fica um pouco mais clara; o rótulo (placa pequena) também fica mais forte. Um clique abre o pergaminho do local; na Arena, **LUTAR** começa o duelo contra um bot. Pelo teclado: Tab/W/S passam pelos locais e Enter/E/Espaço abre.
- **Tela:** a ilustração cobre a tela inteira. Em telas estreitas (celular em pé), dá para deslizar com A/D, setas ou tocando perto da borda, e uma barrinha na base mostra a posição.
- **HUD da vila:**
  - **Cartão do personagem** (canto superior direito, para não cobrir as trilhas do lado esquerdo das ilustrações): retrato no anel dourado, nome, selo de nível **Nv** (pílula de madeira compacta, com "Nv" e o número centralizados juntos), ouro, ranking ninja e vila natal, e a barra de **EXP**. Clicar no retrato abre a janela de **Status Base**.
  - **Placa** com o nome da vila no topo.
  - **Ícones** no canto inferior direito, **sem círculo de fundo**, da arte `assets/ui/hud_icons_clean.png` (9 ícones; tira leve em `assets/ui/small/hud_icons_clean.png`, ordem em `Config.UI_ART.hudIcons`), com uma sombra escura para ler sobre a ilustração e uma legenda curta embaixo. Sem a imagem, cai nos ícones vetoriais (`UIIcons`). No Vale Verdejante vem antes a **casa** de **Voltar à vila**; na vila, a **folha** é o emblema da placa verde da trilha *Vale Verdejante ➜*:
    - **Missões** (N): pergaminho com selo, com um "!" quando há treino novo com um NPC;
    - **Mochila** (I): mochila de couro, com o contador de itens novos;
    - **Aparência** (P): máscara, espelho e pente, abre a janela de Aparência;
    - **Jutsus** (J): pergaminho aberto com a espiral de chakra;
    - **Itens** (O): novelo, abre o menu de Itens (Z X C);
    - **Ninjas** (Esc): rosto do ninja, volta para os personagens;
    - **Som**: alto-falante, com um risco vermelho quando está mudo.
  - Não há botão de menu para o Vale Verdejante: o caminho é a trilha desenhada na própria ilustração.
- **Academia Ninja (compartilhada):** cada uma das 5 vilas tem o portão **Academia Ninja ➜** num prédio da ilustração (Folha: torre de cone azul; Nuvem: palácio no alto à esquerda; Névoa: pagode da esquerda; Pedra: prédio de cúpula à direita; Areia: pagode redondo à esquerda). Todos levam ao **mesmo espaço** (`VillageCatalog.ACADEMY`, hub `'academia'`), qualquer que seja a vila natal; a arte é o recorte da Academia em `assets/villages/villages_academy_sheet.jpeg` (`assets/villages/academia_ninja_hub.jpg`, cópia de 1920 px em `small/`).
  - Locais: **Salão da Academia**, onde começam as próximas missões da história (missões marcadas com `place: 'academia'` no `MissionManager` liberam o botão **MISSÕES**), e a **Arena de Treino**.
  - **Iruke** (`ACADEMY.npcs`) fica no pátio, qualquer que seja a vila natal: antes de A Fúria ele só conversa; depois mostra o **"!"** e inicia o treino do Jutsu de Clone. O sprite enviado é `assets/npcs/iruke.png`; `iruke_sheet.png` traz as 6 poses no formato da sheet do Ebasu (`Config.MENTORS`), com o mesmo ritmo, escala e apoio nos pés.
  - **Neruto** (`Config.NERUTO`) aparece na cena do 5º treino e, depois de concluí-lo, fica no pátio ao lado do Iruke com o **"!"** do seu desafio (`need: 'tutorial5'`): `assets/npcs/neruto_goggles.png` parado e `assets/animations/walk_npc_neruto_goggles.png` andando (4 × 1). **Duas artes:** `Config.NERUTO_ART` escolhe entre `'oculos'` (a atual: a cabeça, o rosto e as cores da arte de referência enviada, com os óculos no lugar da bandana, sobre a pose e a caminhada do corpo base, então a mão segura qualquer arma e o retrato tem o enquadramento dos outros ninjas) e `'bandana'` (a anterior, guardada para uma missão futura); a troca vale na Academia, na batalha, nos retratos, na cena e no clone falho. Na arte da bandana, os braços passam da célula de 1/4, por isso o recorte de cada quadro vem de `walk.cuts`. O clone falho (`Config.NERUTO_CLONE`) é a imagem estática `assets/npcs/neruto_clone_failed.png`, com as cores um pouco lavadas para o branco (`pale`). As cópias leves ficam nas pastas `small/`, com os originais de reserva.
  - A dock ganha a casa **Voltar à vila** (Esc/H), que leva à vila natal do jogador.
- **Ranking das missões:** cada missão tem `rank` (`D`, `C`, `B`, `A`, `S` ou `SS`) em `MissionManager.LIST`; a letra aparece no painel (`RankMark`), nas cores de `Config.JUTSU_RANKS`. As atuais são todas D.
- **Recompensas das missões:** `reward: { xp, gold, items: ['id', { id, qty }] }` aceita qualquer arma, equipamento, item ou jutsu do catálogo (por corpo: `{ male, female }`). O painel mostra a miniatura de cada um, com a dica ao passar o mouse, e nas missões de batalha a entrega na 1ª vitória também sai daqui (`MissionManager.grant`). A liberação da Fúria aparece sozinha na missão de `Config.FURY_UNLOCK`. A tela final mostra **as mesmas miniaturas** em qualquer missão, atual ou futura (`MissionManager.gives`); ao repetir, elas vêm com o ✓ e *Já recebido*.
- **Painel de Missões** (`MissionsUI`): janela flutuante com a moldura padrão, sem rolagem (cabe em 100dvh). No topo ficam as abas em pílula escura **Atual | Disponíveis**, com a aba ativa em amarelo.
  - **Atual:** a próxima missão liberada, com a recompensa e o botão **Jogar** (ou **Treinar**).
  - **Disponíveis:** todas as missões com o status (Concluída, Disponível, Em breve). Só nesta janela os botões são os **botões padrão** (`.btn`) com texto: **Jogar**/**Treinar** em dourado, **Repetir** em madeira e **Em breve**/**Bloqueada** desativados. As outras telas seguem com os ícones. Missões ligadas a um NPC mostram o "!" ao lado do nome. **Missões futuras** (bloqueadas ou em breve) não revelam nada: nome, ranking, lugar e recompensa viram `?`.
- **Rankings** (`Config.RANKS`, nível mínimo):

  | Ranking | Nível mínimo |
  |---|---|
  | Gakusei | 1 |
  | Genin | 10 |
  | Chuunin | 20 |
  | Jounin | 35 |
  | Anbu | 50 |
  | Kage | 70 |

### Fundo dos ninjas
Os cartões de *Seus Ninjas*, a criação de personagem e a foto do ninja na vila usam a mesma arte desfocada, com vinheta: `assets/villages/thumbs/fundo_<vila>.jpg` (`VillageCatalog.backSrc`). Sem vila escolhida, vale `fundo_vale.jpg` (Vale Verdejante). O ninja ganha um contorno claro (`Rim.draw`).

### Academia por vila
A arte da Academia segue a vila natal do ninja: `assets/villages/small/academia_<vila>.jpg`, com o horizonte, os telhados, a vegetação, o chão e a luz de cada uma, mais partículas (`VillageCatalog.ACADEMY.air`). Sem o arquivo, vale a arte original `academia_ninja_hub.jpg`.

### Pátio de treino da Academia
`Config.STAGES.academy`: o mapa da missão do Iruke e da **Arena de Treino** aberta pela Academia, igual para as 5 vilas. O fundo é `assets/backgrounds/academy_courtyard_bg.jpg` (original enviado em `.jpeg`). A arte 16:9 cobre o mundo inteiro e fica presa a ele, sem paralaxe; `floor` é a altura da linha dos pés, no meio do círculo pintado. O chão é plano e destrutível: ele usa a própria areia da arte, e as crateras mostram a terra escura por trás (`Terrain.fromScene`). Ninjas, sombras, fumaça e efeitos ficam sempre por cima.

### Trilhas para o Vale Verdejante
As artes das 5 vilas têm uma trilha ou passagem natural na borda. O local **Vale Verdejante ➜** (placa verde, `FUNCS.vale`) fica sobre a ponta dessa trilha e leva direto ao mapa aberto do vale.

| Vila | Onde fica a passagem | Elipse `[cx, cy, rx, ry]` |
|---|---|---|
| Folha | topo da escadaria de torii | `[290, 205, 42, 48]` |
| Névoa | arco de pedra no alto, à esquerda | `[78, 72, 48, 46]` |
| Nuvem | saliência verde depois da ponte suspensa, à esquerda | `[48, 290, 46, 44]` |
| Pedra | portão escavado no cânion, à esquerda | `[66, 232, 36, 46]` |
| Areia | arco de arenito no alto, à esquerda | `[56, 88, 44, 44]` |

### Vale Verdejante (mapa aberto)
Campo aberto entre as 5 vilas, só para treinos e de acesso compartilhado pelos ninjas das 5 vilas. Não tem estruturas: nada de lojas, torres, murais ou menus de vila.

- **Ilustração:** `assets/villages/vale_verdejante_open.jpeg`, com a cópia leve em `assets/villages/small/vale_verdejante_open.jpg`. Se ela faltar, o vale é desenhado na hora (céu, colinas e trilha).
- **Ações:** o ícone **Voltar à vila** (ou Esc) leva de volta para a vila natal do jogador (`villageId`). O vale tem os **mesmos ícones das vilas** (Missões, Mochila, Jutsus, Itens, Ninjas e Som), mais o **Voltar à vila**, e todos os menus abrem normalmente, inclusive o Status Base pelo avatar.
- **NPCs:** `VALE.npcs` lista os personagens do mapa (posição dos pés e altura como fração da ilustração, e `need`, o treino que libera o NPC). O primeiro é o **Ebasu**, que aparece depois do 1º treino e sai do Vale depois do 4º (`until`). Um **"!"** dourado pulsa sobre a cabeça de qualquer NPC enquanto houver missão disponível ligada a ele (`npc` em `MissionManager.LIST`). O mesmo aviso aparece no ícone Missões da vila, ao lado do nome no painel e **sobre a placa dos locais** que levam à missão (Vale Verdejante, Academia Ninja e Salão da Academia; `VillageScene.spotHasMission`, pelo `place` da missão).
- **Ninjas de passagem** (`ValeBots`, depois do 3º treino): 6 lugares no mapa (`VALE.bots`), salvos por personagem. A cada **5 minutos** (`Config.VALE_BOTS`) cada lugar é renovado: **30%** fica vazio, **60%** troca de ninja e **10%** mantém o mesmo. Cada ninja tem visual e equipamento sorteados pelo `BotFactory` (com o teto de raridade do ranking dele), uma das 5 vilas, ranking e nível, e aparece com **tudo o que está equipado**: roupa, cabelo, olhos, boca, chapéu, acessório, anéis/braceletes visuais, asas, aura, pet e a arma na mão. Ninjas salvos antes disso ganham o equipamento do ranking na primeira visita, mantendo nome e visual; acima dele, uma placa com o nome e o selo do ranking (na cor do ranking, como no cartão do jogador) e, embaixo, a vila. Um aviso no topo diz quando chegam os próximos (*Novos ninjas em m:ss*). Clicar abre o pergaminho de desafio (ranking, nível, vila, dificuldade e recompensa) e **LUTAR** começa o duelo. Quem é derrotado deixa o lugar vazio até a próxima renovação.
- **Dificuldade por ranking** (`Config.RANK_DIFF`; `weight` = chance de aparecer): cada ranking tem Status Base próprios, pensados como um ninja daquele ranking com equipamentos da raridade correspondente (Gakusei = Comum … Kage = Divino). No duelo, o selo do ranking aparece ao lado do nome e no cartão do adversário:

| Ranking | Níveis | HP | ATK | DEF | CHK | VEL | Equip. | Erro de mira | Vitória | Chance |
|---|---|---|---|---|---|---|---|---|---|---|
| Gakusei | 1–9 | 800 | 95 | 95 | 240 | 100 | Comum | 2,2 | +20 XP · +30 ouro | 30% |
| Genin | 10–19 | 1300 | 140 | 135 | 250 | 112 | Incomum | 1,75 | +35 XP · +50 ouro | 28% |
| Chuunin | 20–34 | 1900 | 185 | 175 | 260 | 125 | Raro | 1,4 | +55 XP · +80 ouro | 20% |
| Jounin | 35–49 | 2600 | 240 | 225 | 275 | 140 | Mítico | 1,1 | +80 XP · +120 ouro | 12% |
| Anbu | 50–69 | 3400 | 300 | 285 | 290 | 158 | Lendário | 0,85 | +110 XP · +170 ouro | 7% |
| Kage | 70–80 | 4200 | 370 | 350 | 310 | 175 | Divino | 0,6 | +150 XP · +240 ouro | 3% |

  O CHK da tabela é o do primeiro nível da faixa e sobe 1 por nível dentro dela. Os demais adversários (Arena) usam o Status Base do próprio nível.

- O arquivo de colisões de caminhada (`villageCollisions.js`) não é mais usado.

### Mapa de batalha do Vale Verdejante
Os 4 tutoriais e os duelos contra os ninjas do Vale usam sempre o **mesmo mapa, com o mesmo fundo**. A fonte única é `src/maps/valeVerdejanteMap.js` (`NSMaps.vale`), que reúne:
- o fundo `bg_campo_treinamento.jpeg` e o terreno `terrain_campo_treinamento.png`, a paralaxe e a névoa;
- a seed fixa e o perfil de reserva para quando o PNG falta;
- os limites da arena e os spawns: jogador, bonecos, marcas, Ebasu e ninja inimigo, além das faixas de spawn do duelo (lados sorteados a cada partida).

O terreno é montado por `game.makeValeTerrain()`; cada modo muda só as entidades. `Config.STAGES.training` vem de `NSMaps.vale.stageConfig()`.

**Testes:** `npm test` (Node, sem dependências) confere a fonte do mapa. `node tests/browser/cabelos_femininos.e2e.js` confere que nenhum dos 30 cabelos femininos cobre o rosto, parado e andando (`SHOTS=pasta` salva a grade de retratos). `node tests/browser/rosto_caminhada.e2e.js` confere que o rosto da caminhada fica limpo, sem a segunda sobrancelha, nos dois gêneros e em todas as roupas. `node tests/browser/vale_maps.e2e.js` (Playwright, com a pasta servida em `:8765`) confere no jogo que os 4 tutoriais e os duelos têm a mesma colisão, o mesmo desenho e o mesmo fundo. `node tests/browser/clone_jutsu.e2e.js` confere a missão do Iruke e a mecânica do Jutsu de Clone; `node tests/browser/jutsus_chakra.e2e.js`, o Chakra por nível, a rodada extra, os selos e o ponto do Shunshin; e `node tests/browser/bots_missoes.e2e.js`, os bots, o painel e o fim das missões, os avisos nos locais e o pátio da Academia. `node tests/browser/turno_adversario.e2e.js` confere os cartões invertidos, os selos de mão do bot e o redemoinho da FÚRIA. `node tests/browser/cartas.e2e.js` confere a nota, as cartas e o ranking nos cartões (`SIM=24` simula partidas completas e mostra as notas). `node tests/browser/lapides.e2e.js` confere a vila dos bots, os retratos e as lápides. `node tests/browser/simbolos.e2e.js` confere os símbolos das vilas. `node tests/browser/kunai_neruto.e2e.js` confere a Kunai (arte, Mercado, bots, arremessos) e o Desafio do Neruto. `node tests/browser/janelas_loja.e2e.js` confere a fumaça na troca de visual, a arma na mão, a loja, a moeda e os ataques 1 e 3 juntos. `node tests/browser/avatar_hud.e2e.js` confere o nariz, as caixinhas de mostrar no avatar, as letras dos slots, as maiúsculas e o ícone de distância. `node tests/browser/neruto_camera.e2e.js` confere o Neruto de óculos, o clone falho, a câmera do TAB, o vento, a Fúria dos ataques múltiplos e o fim das missões.

## Títulos (fonte Oswald)
Todos os títulos usam uma fonte pronta e livre, a **Oswald** 700 (Google Fonts, licença OFL, `assets/fonts/oswald.woff2`). É uma sans-serif condensada e pesada, no estilo da letra do banner de créditos, em dourado com contorno escuro e sombra. As fontes geradas das folhas Ninja Story foram removidas do jogo.
- **Um padrão para todos:** gradiente dourado `#fff3c4` → `#f2b13d` → `#9c5a16` (`--ninja-gold`), contorno `#24140a` (`--ninja-ink`, `--ns-stroke: .12em`) e sombra `0 .06em .07em` (`--ns-title-shadow`). Tudo em `em`, então a proporção é a mesma em qualquer tamanho.
- **Títulos atuais e futuros, sem classe:** o CSS aplica o padrão direto nos seletores `.carved` (Seus Ninjas, Novo Ninja…), `#ui .head h2`, `.fwin-q` (títulos de janelas e modais, nomes das missões), `.vsel .vinfo h3`, `.node h3`, `.im-title`, `.im-h`, `.eq-h`, títulos de carregamento e `.credits-title`. **Título novo:** use um desses seletores, a classe `.font-ninja-title` / `.font-ninja-display` ou o atributo `data-ns-title`.
- **Como é desenhado (DOM):** duas cópias do texto na mesma fonte, então caem no mesmo pixel. Embaixo fica o contorno (texto escuro + `-webkit-text-stroke`, com a sombra); em cima, um `::after` com o gradiente, repetido por linha (`1lh`). O `NinjaType` copia o texto para `data-text` e mantém isso em telas novas (MutationObserver). Filhos (`<b>`, `<span>`) herdam o estilo. Num título com contador `<small>` ("Jutsus 0 jutsus"), o texto do título vai para um `span.ns-tt` e o contador fica na fonte regular.
- **Títulos centrados por grid/flex** (faixa e cabeçalhos dos menus de Itens, Status, Equipamentos e Jutsus): o `::after` herda `display`/`place-items` do título, então o dourado centra junto com o contorno, sem texto duplicado. Referências do resultado esperado: `assets/ui/items_header_clean.jpeg` e `assets/ui/status_header_clean.jpeg`.
- **Canvas:** `NinjaType.draw` (contorno com `strokeText` + gradiente com `fillText`, mesmas proporções do CSS) em VITÓRIA!, DERROTA, TREINO CONCLUÍDO!, SUA VEZ! / VEZ DE …, placa da vila e do Vale, "Shunshin aprendido", "Chegando à vila…", número do nível e selos de ranking dos jutsus (miolo na cor da raridade). **Título novo no canvas:** `HUD.heading(c, texto, x, y, tamanho, { align, maxWidth })`.
- **Reserva:** sem a Oswald, Anton, Impact, Arial Narrow…, no mesmo estilo. O boot espera a fonte (`document.fonts.load` + `document.fonts.ready`, teto de 2,5 s) antes do primeiro quadro, então nada pisca. A Oswald cobre todos os acentos do português, números e pontuação.
- **Contadores:** ouro, EXP, quantidades e porcentagem usam `font-variant-numeric: tabular-nums` na fonte regular.
- **Fonte regular:** menus, botões, contadores e textos corridos continuam na fonte regular uniforme. A logo gráfica da abertura não muda.

## Créditos
O botão **Créditos**, no canto do login, abre uma janela flutuante com o banner restaurado em alta resolução `assets/ui/ninja_story_banner_hd.jpg` (cópia leve de reserva em `assets/ui/small/`, `Config.UI_ART.creditsBanner`). O banner aparece inteiro (`object-fit: contain`, proporção 16:9), sem cortes em qualquer tela.

## Atlas Ninja Story (ferramenta interna)
**Fora do jogo:** o jogo não carrega mais o atlas (os títulos usam a Oswald). O renderizador `NinjaStoryFontRenderer` e o atlas continuam só para o painel de fonte da ferramenta interna de calibração. O texto abaixo descreve esse renderizador.

**Desligada na interface:** títulos, contadores e menus usam a fonte regular uniforme (`NSFont.ui = false`; `NSFont.uiDraw` desenha esses textos na fonte da UI com o mesmo contorno). Os títulos talhados com PNG próprio (`Config.TITLE_IMG`) continuam como imagem. Para voltar às letras desenhadas, basta `NSFont.ui = true`. O renderizador segue disponível para a ferramenta interna de calibração.

Quando ligada, os títulos e avisos grandes usam a **Ninja Story**: letras retas de madeira em âmbar-dourado com contorno escuro e sombra, desenhadas em 4 folhas coesas em `assets/fonts/`:
`ninja_story_a_m.jpeg` (A–M), `ninja_story_n_z_0_4.jpeg` (N–Z, 0–4), `ninja_story_5_9_punct.jpeg` (5–9, `! ? : - + / & # @ * .`) e `ninja_story_accents_pt.jpeg` (Á É Í Ó Ú Â Ê Ô Ã Õ Ç).

- **Recorte:** `python3 tools/ninja-story-font/slice_glyphs.py` (Pillow + numpy + scipy) tira o fundo branco sem halo, acha cada glifo (acentos e pingos unidos à letra), normaliza tamanho, linha de base e tom do dourado entre as folhas, e gera `assets/fonts/ninja_story_atlas.png` + `ninja_story_atlas.json` (`x, y, width, height, advance, baseline, offsetY, xOffset` por caractere, kerning básico e fallback de minúsculas → maiúsculas). Rode de novo sempre que trocar uma folha.
- **Desenho:** `NinjaStoryFontRenderer` (instância `NSFont`) no `index.html`: tracking, kerning, escala, alinhamento pela tinta (left/center/right), contorno e sombra extras, tinta (ex.: DERROTA em lilás) e `maxWidth`. Caractere sem glifo (`°`, `%`…) sai na fonte do sistema no mesmo tamanho; se o atlas não carregar, tudo volta para as fontes normais sem aviso na tela.
- **Onde aparece:** logotipo do login, títulos no tronco (Seus Ninjas, Novo Ninja, Mapa da História), "Vento" e números do HUD, faixa "SUA VEZ!" / "VEZ DE …", VITÓRIA! / DERROTA / EMPATE / TREINO CONCLUÍDO! e recompensas. Regra: texto de título do canvas com 20 px ou mais (`HUD.txt(..., { title: true })`); textos menores continuam nas fontes de sistema para legibilidade.
- **Inspeção:** a ferramenta interna de calibração tem um painel da fonte (atlas, folhas originais com os recortes, métricas por glifo e texto de teste com todas as opções).
- **Fonte vetorial (.ttf/.woff2), opcional:** `tools/ninja-story-font/vectorize.sh` (potrace + FontForge + fontTools). Passo a passo, inclusive pelo Inkscape, em `tools/ninja-story-font/VETORIZACAO.md`.

## Arquitetura (módulos dentro do arquivo)
`Config` · `Loader` · `LoadingScreen` · `SoundEngine` · `Store` · `AssetRenderer` · `AssetManager` · `PartCatalog` · `HairCatalog` · `EyeCatalog` · `MouthCatalog` · `CharacterComposer` · `Terrain` · `Background` · `Character` · `Projectile` · `ParticleSystem` · `AIController` · `HUD` · `NinjaStoryFontRenderer` · `MissionManager` · `Rarity` · `Gear` · `Shop` (catálogo e preços do Mercado) · `ShopUI` (janela do Mercado) · `Progress` · `LoadingCatalog` · `Mentor` (Ebasu) · `TutorialController` · `Tutorial2Controller` (2º treino: Shunshin, vento e combinações contra o BOT) · `Tutorial3Controller` (3º treino: Bomba de Fumaça e Infusão de Chakra) · `Tutorial4Controller` (4º treino: A Fúria) · `Stats` (Status Base) · `StatusUI` (janela de Status) · `ValeBots` (ninjas de passagem no Vale) · `BotFactory` (pool dinâmico dos bots) · `HeldWeapon` (arma na mão) · `ItemSlots` (slots Z X C) · `ItemsUI` (menu de Itens) · `Dummy` (espantalho) · `VillageCatalog` · `VillageScene` · `Game` · `AuthManager` · `CharacterRoster` · `EquipUI` (Equipamentos + Mochila) · `Jutsu` (jutsus e rankings) · `JutsusUI` (menu de Jutsus) · `UIIcons` (ícones da HUD) · `MissionsUI` (painel de Missões) · `VillagePickUI` (Vila Natal no tutorial) · `AccountUI`.

Personagem salvo: `{ id, name, body, hairId, eyeId, mouthId, tutorialCompleted, xp, gold, missions, unlocks, inventory, equip, eyeUp, hide, villageId, villageSelectedAt }`.

**Telas sem rolagem:** toda tela do menu é montada com `AccountUI.mount()`, que encaixa o pergaminho em 96vw × 94dvh (tamanhos com `clamp()` e, se ainda faltar espaço, `fit()` reduz o painel inteiro). Títulos esculpidos na madeira usam `AccountUI.carved()`; um PNG em `Config.TITLE_IMG` (ex.: `assets/title_seus_ninjas.png`) substitui o texto quando existir.

As imagens `assets/site_e_fonte.jpg`, `assets/hud.jpg` e `assets/graficos.jpg` são só referências visuais (não são carregadas pelo jogo).
