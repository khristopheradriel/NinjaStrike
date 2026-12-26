/* ==========================================================================
   Vale Verdejante · definição única do mapa
   --------------------------------------------------------------------------
   Fonte única do mapa do Vale Verdejante, consumida pelo Treinamento (Campo de
   Treinamento / treinos com o Ebasu) e pelos duelos contra ninjas do Vale. Cada
   modo só escolhe as entidades (bonecos, Ebasu, ninja inimigo); o layout é o mesmo.

   Funciona no navegador (window.NSMaps.vale) e no Node (require) para os testes.
   ========================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.NSMaps = root.NSMaps || {}; root.NSMaps.vale = api; root.NSMaps.util = api.util; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------------- utilitários determinísticos (compartilhados com o gerador) ---------------- */
  function mulberry32(a) {
    a >>>= 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {   // FNV-1a 32 bits
    let h = 0x811c9dc5; s = String(s);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  function hashBytes(...arrs) {
    let h = 0x811c9dc5;
    for (const a of arrs) { if (!a) continue; for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 0x01000193); } }
    return (h >>> 0).toString(16).padStart(8, '0');
  }
  /* ruído de valor 1D suave (0..1), determinístico pela seed */
  function noise1(seed) {
    const R = mulberry32(seed), N = 256, v = new Float32Array(N);
    for (let i = 0; i < N; i++) v[i] = R();
    return x => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f), a = v[((i % N) + N) % N], b = v[(((i + 1) % N) + N) % N]; return a + (b - a) * t; };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const MAP = {
    id: 'vale-verdejante',
    name: 'Vale Verdejante',
    version: 1,
    world: [2400, 1200],                 // mesmo tamanho de mundo para treino, duelo e mapas procedurais
    baseSeed: 4242,                      // seed fixa do mapa base (a mesma em todos os modos)

    /* cenário e paralaxe: a mesma arte em todos os modos */
    stage: {
      key: 'training', name: 'Campo de Treinamento',
      bg: './assets/bg_campo_treinamento.jpeg',
      terrain: './assets/terrain_campo_treinamento.png'
    },
    scenery: { parallax: 1.12, sky: '#9fd3ef' },

    /* geometria base: PNG do terreno (alfa > alphaSolid vira chão) com a linha caminhável
       (walkify); sem o PNG, o perfil procedural `baseHeights` com a mesma seed */
    geometry: { source: 'image', alphaSolid: 110, walkify: true, fallback: 'profile' },

    /* limites da arena (px do mundo) */
    bounds: {
      margin: 130,       // spawns e estruturas ficam a pelo menos isto das bordas
      walk: 16,          // o passo do personagem é limitado a [16, W - 16]
      top: 150,          // nenhuma plataforma acima disto (HUD / câmera)
      floorMin: 0.35, floorMax: 0.9
    },

    /* pontos de spawn (fração da largura) */
    spawns: {
      player: 0.16,                         // jogador no treino e posição fixa de reserva no duelo
      enemy: 0.8,                           // ninja inimigo (reserva do duelo)
      dummies: [0.66, 0.8],                 // bonecos/alvos do 1º treino
      marks: { first: 0.3, second: 0.44 },  // marcas no chão do treino
      tutorialBotOffset: 520,               // Ebasu/BOT do treino: px à frente do jogador
      duelZones: [[0.06, 0.42], [0.58, 0.94]],   // duelo: um lado em cada faixa (sorteados a cada partida)
      minDist: 0.3
    },

    /* iluminação e névoa (aplicadas por cima do fundo em todos os modos do Vale) */
    lighting: {
      haze: [214, 236, 224, 0.1],   // névoa clara na parte de baixo do fundo
      hazeFrom: 0.45,               // começa nesta fração da altura da tela
      sun: [-0.6, -1],
      shadow: 'rgba(24,36,20,0.35)',
      glow: '#ffd27a'
    },

    /* paleta: o pintor procedural (reserva sem o PNG) e os props usam as mesmas cores */
    palette: {
      edge: [34, 70, 48], top: [172, 230, 110], gr: [98, 178, 74], grd: [48, 116, 64], moss: [58, 112, 70],
      dirt: [128, 86, 56], dirt2: [168, 116, 68], dirtd: [82, 54, 46], rock: [98, 86, 108], rockd: [58, 50, 74],
      wood: [150, 98, 56], woodLight: [196, 140, 84], woodDark: [86, 52, 30], rope: '#d8c08a',
      stone: '#8f8a96', stoneLight: '#c9c4cc', leaf: ['#3f8a3c', '#57a645', '#77c254'], trunk: '#6b4428'
    },

    /* props decorativos (sem colisão): árvores, lanternas, troncos, pedras e arbustos */
    props: {
      kinds: { tree: { h: 96, w: 0.12 }, lantern: { h: 54, w: 0.14 }, log: { h: 16, w: 0.16 }, stone: { h: 14, w: 0.3 }, bush: { h: 22, w: 0.28 } },
      spacing: 80, clearSpawn: 100, per1000: 4.5
    },

    /* entidades por modo (o layout é o mesmo) */
    modes: {
      training: { label: 'Treino', entities: ['player', 'dummies', 'marks', 'ebasu'], spawnRule: 'fixed' },
      duel: { label: 'Duelo', entities: ['player', 'ninjas'], spawnRule: 'zones', waves: [{ ninjas: 1 }] }
    }
  };

  /* configuração consumida por um modo: tudo o que é layout vem do mesmo objeto */
  MAP.forMode = function (mode) {
    const m = MAP.modes[mode];
    if (!m) throw new Error('modo de mapa desconhecido: ' + mode);
    return {
      map: MAP, mode, entities: m,
      world: MAP.world, baseSeed: MAP.baseSeed, stage: MAP.stage, scenery: MAP.scenery, geometry: MAP.geometry,
      bounds: MAP.bounds, spawns: MAP.spawns, lighting: MAP.lighting, palette: MAP.palette, props: MAP.props
    };
  };

  /* formato antigo de Config.STAGES.training (mantido para o código do jogo) */
  MAP.stageConfig = function () {
    const S = MAP.spawns;
    return {
      name: MAP.stage.name, world: MAP.world, bg: MAP.stage.bg, terrain: MAP.stage.terrain,
      spawn: S.player, mark: S.marks.first, mark2: S.marks.second, dummies: S.dummies, map: MAP
    };
  };

  /* perfil procedural do mapa base (usado quando o PNG do terreno não existe):
     gramado com ondulação suave, um morrinho entre o jogador e os alvos e o platô dos bonecos */
  MAP.baseHeights = function (W, H, seed = MAP.baseSeed) {
    const N = noise1(seed + 5), h = new Int16Array(W), B = MAP.bounds;
    for (let x = 0; x < W; x++) {
      let y = H * 0.7 + Math.sin(x * 0.004) * 14 + (N(x * 0.01) - 0.5) * 16;
      const d = (x - W * 0.5) / (W * 0.07); y -= Math.exp(-d * d) * 46;
      const e = (x - W * 0.73) / (W * 0.1); y -= Math.max(0, 1 - e * e) * 28;
      if (x < 120) y -= (120 - x) * 0.8; if (x > W - 120) y -= (x - (W - 120)) * 0.8;
      h[x] = Math.round(clamp(y, H * B.floorMin, H * B.floorMax));
    }
    return h;
  };
  MAP.rasterBase = function (W = MAP.world[0], H = MAP.world[1], seed = MAP.baseSeed) {
    const h = MAP.baseHeights(W, H, seed), mask = new Uint8Array(W * H);
    for (let x = 0; x < W; x++) for (let y = h[x]; y < H; y++) mask[y * W + x] = 1;
    return { W, H, mask, heights: h, spawns: [Math.round(W * MAP.spawns.player), Math.round(W * MAP.spawns.enemy)] };
  };

  MAP.util = { mulberry32, hashStr, hashBytes, noise1, clamp };
  return MAP;
});
