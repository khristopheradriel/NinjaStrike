// Configuração de colisão, faixa transitável e hotspots para exploração horizontal (5 vilas)
export const VILLAGE_COLLISIONS = {
  folha: {
    id: "folha",
    name: "Vila da Folha",
    mapAsset: "./assets/villages/vila_folha_map.jpg",
    worldWidth: 2800,
    worldHeight: 720,
    walkableBounds: { minX: 80, maxX: 2720, minY: 515, maxY: 675 },
    spawn: { x: 260, y: 600 },
    colliders: [
      { id: "folha_gate_left", type: "aabb", x: 0, y: 480, w: 110, h: 240, label: "Portão" },
      { id: "folha_dojo_fence", type: "aabb", x: 520, y: 500, w: 260, h: 42, label: "Cerca do Dojo" },
      { id: "folha_tree_mid", type: "circle", x: 1090, y: 565, r: 34, label: "Árvore" },
      { id: "folha_ramen_stand", type: "aabb", x: 1520, y: 495, w: 290, h: 55, label: "Barraca de Ramen" },
      { id: "folha_train_fence", type: "aabb", x: 1960, y: 505, w: 420, h: 40, label: "Cerca de Treino" },
      { id: "folha_border_right", type: "aabb", x: 2720, y: 480, w: 80, h: 240, label: "Limite Direito" }
    ],
    hotspots: [
      { id: "sede_folha", label: "Sede do Hokage", action: "modal", x: 1360, y: 555, radius: 75 },
      { id: "dojo_folha", label: "Dojo", action: "modal", x: 650, y: 575, radius: 75 },
      { id: "mercado_folha", label: "Mercado / Ramen", action: "shop", x: 1665, y: 585, radius: 75 },
      { id: "arena_folha", label: "Arena de Treino", action: "training_arena", x: 2170, y: 585, radius: 85 }
    ]
  },

  nevoa: {
    id: "nevoa",
    name: "Vila da Névoa",
    mapAsset: "./assets/villages/vila_nevoa_map.jpg",
    worldWidth: 2800,
    worldHeight: 720,
    walkableBounds: { minX: 80, maxX: 2720, minY: 520, maxY: 675 },
    spawn: { x: 240, y: 600 },
    colliders: [
      { id: "nevoa_gate_left", type: "aabb", x: 0, y: 480, w: 120, h: 240, label: "Portão da Névoa" },
      { id: "nevoa_arena_wall", type: "aabb", x: 620, y: 500, w: 440, h: 45, label: "Muro da Arena" },
      { id: "nevoa_canal_bridge", type: "aabb", x: 1980, y: 645, w: 260, h: 75, label: "Canal Inferior" },
      { id: "nevoa_border_right", type: "aabb", x: 2720, y: 480, w: 80, h: 240, label: "Limite Direito" }
    ],
    hotspots: [
      { id: "sede_nevoa", label: "Torre Central", action: "modal", x: 1380, y: 560, radius: 80 },
      { id: "arena_nevoa", label: "Arena de Treino", action: "training_arena", x: 840, y: 585, radius: 85 },
      { id: "forja_nevoa", label: "Oficina / Porto", action: "shop", x: 2110, y: 580, radius: 75 }
    ]
  },

  nuvem: {
    id: "nuvem",
    name: "Vila da Nuvem",
    mapAsset: "./assets/villages/vila_nuvem_map.jpg",
    worldWidth: 2800,
    worldHeight: 720,
    walkableBounds: { minX: 80, maxX: 2720, minY: 525, maxY: 675 },
    spawn: { x: 250, y: 600 },
    colliders: [
      { id: "nuvem_gate_left", type: "aabb", x: 0, y: 480, w: 120, h: 240, label: "Portão do Penhasco" },
      { id: "nuvem_yard_fence", type: "aabb", x: 540, y: 505, w: 460, h: 45, label: "Cerca do Pátio" },
      { id: "nuvem_chasm_guard", type: "aabb", x: 1240, y: 640, w: 420, h: 80, label: "Borda do Abismo" },
      { id: "nuvem_border_right", type: "aabb", x: 2720, y: 480, w: 80, h: 240, label: "Limite Direito" }
    ],
    hotspots: [
      { id: "arena_nuvem", label: "Arena de Treino", action: "training_arena", x: 770, y: 585, radius: 85 },
      { id: "sede_nuvem", label: "Torre do Raikage", action: "modal", x: 1450, y: 560, radius: 80 },
      { id: "posto_nuvem", label: "Posto Leste", action: "shop", x: 2420, y: 585, radius: 75 }
    ]
  },

  pedra: {
    id: "pedra",
    name: "Vila da Pedra",
    mapAsset: "./assets/villages/vila_pedra_map.jpg",
    worldWidth: 2800,
    worldHeight: 720,
    walkableBounds: { minX: 80, maxX: 2720, minY: 520, maxY: 675 },
    spawn: { x: 260, y: 600 },
    colliders: [
      { id: "pedra_wall_left", type: "aabb", x: 0, y: 470, w: 140, h: 250, label: "Muralha Oeste" },
      { id: "pedra_arena_box", type: "aabb", x: 1380, y: 500, w: 540, h: 55, label: "Recinto de Pedra" },
      { id: "pedra_lumber", type: "aabb", x: 2360, y: 515, w: 240, h: 65, label: "Depósito de Madeira" },
      { id: "pedra_border_right", type: "aabb", x: 2720, y: 470, w: 80, h: 250, label: "Limite Direito" }
    ],
    hotspots: [
      { id: "sede_pedra", label: "Fortaleza da Pedra", action: "modal", x: 1120, y: 560, radius: 80 },
      { id: "arena_pedra", label: "Arena de Treino", action: "training_arena", x: 1650, y: 590, radius: 90 },
      { id: "oficina_pedra", label: "Oficina", action: "shop", x: 2480, y: 590, radius: 75 }
    ]
  },

  areia: {
    id: "areia",
    name: "Vila da Areia",
    mapAsset: "./assets/villages/vila_areia_map.jpg",
    worldWidth: 2800,
    worldHeight: 720,
    walkableBounds: { minX: 80, maxX: 2720, minY: 520, maxY: 675 },
    spawn: { x: 250, y: 600 },
    colliders: [
      { id: "areia_stalls_left", type: "aabb", x: 0, y: 495, w: 320, h: 60, label: "Bancas de Areia" },
      { id: "areia_kiosks_mid", type: "aabb", x: 1560, y: 505, w: 320, h: 60, label: "Quiosques" },
      { id: "areia_arena_fence", type: "aabb", x: 2060, y: 500, w: 560, h: 48, label: "Cerca da Arena" },
      { id: "areia_border_right", type: "aabb", x: 2720, y: 495, w: 80, h: 225, label: "Limite Direito" }
    ],
    hotspots: [
      { id: "mercado_areia", label: "Mercado", action: "shop", x: 420, y: 585, radius: 75 },
      { id: "sede_areia", label: "Cúpula do Kazekage", action: "modal", x: 1280, y: 560, radius: 80 },
      { id: "arena_areia", label: "Arena de Treino", action: "training_arena", x: 2340, y: 585, radius: 90 }
    ]
  }
};
