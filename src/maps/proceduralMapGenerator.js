/* ==========================================================================
   Gerador procedural de mapas temáticos do Vale Verdejante
   --------------------------------------------------------------------------
   generate(seed, opts) → layout determinístico (mesma seed = mesmo mapa, byte a byte):
     · máscara de colisão (Uint8Array W×H) e máscara one-way (passarelas)
     · plataformas, spawns (jogador e ninja), props e decoração (escadas de troncos)
   Arquétipos: Escadaria de Troncos, Arena em Camadas, Ponte Suspensa, Duelos em Colunas.

   O motor não tem pulo nem dash: o personagem anda subindo degraus de até MAX_STEP px,
   não passa por teto mais baixo que 46 px e cai das bordas. validate() simula exatamente
   essas regras (as mesmas de Character.stepX/update) e exige que toda plataforma seja
   alcançável a partir dos dois spawns. Plataformas inalcançáveis são removidas; se o mapa
   ainda não servir, tenta sub-seeds derivadas da seed (determinístico) e, no fim, devolve
   ok: false — o jogo então usa o mapa base estático do Vale.

   One-way (passarelas e pontes): o personagem pisa nelas vindo de cima, mas elas não
   contam como teto; projéteis subindo atravessam e projéteis descendo colidem.
   Plataformas móveis não são suportadas: o terreno é um bitmap destrutível.
   ========================================================================== */
(function (root, factory) {
  const vale = (typeof module === 'object' && module.exports) ? require('./valeVerdejanteMap.js') : (root.NSMaps && root.NSMaps.vale);
  const api = factory(vale);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.NSMaps = root.NSMaps || {}; root.NSMaps.procedural = api; }
})(typeof self !== 'undefined' ? self : this, function (VALE) {
  'use strict';
  if (!VALE) throw new Error('proceduralMapGenerator: carregue valeVerdejanteMap.js antes');
  const { mulberry32, hashStr, hashBytes, noise1, clamp } = VALE.util;

  const RULES = { maxStep: 7, ceiling: 46, ceilingStep: 4, foot: 4, walkMin: 16, minClear: 50, spawnHead: 90, spawnThick: 24, spawnSlope: 18 };
  const ARCHETYPES = {
    escadaria: { id: 'escadaria', name: 'Escadaria de Troncos' },
    camadas: { id: 'camadas', name: 'Arena em Camadas' },
    ponte: { id: 'ponte', name: 'Ponte Suspensa' },
    colunas: { id: 'colunas', name: 'Duelos em Colunas' }
  };
  const ARCH_IDS = Object.keys(ARCHETYPES);
  const MAX_ATTEMPTS = 6;

  /* ---------------- seed ---------------- */
  /* inteiro finito ou texto curto não vazio → uint32; qualquer outra coisa é inválida (null) */
  function normalizeSeed(s) {
    if (typeof s === 'number') {
      if (!Number.isFinite(s) || !Number.isInteger(s) || Math.abs(s) > Number.MAX_SAFE_INTEGER) return null;
      return ((s % 4294967296) + 4294967296) % 4294967296;
    }
    if (typeof s === 'string') {
      const t = s.trim(); if (!t || t.length > 64) return null;
      if (/^\d{1,15}$/.test(t)) return Number(t) % 4294967296;
      return hashStr(t);
    }
    return null;
  }
  /* seed por batalha / missão / wave (determinística a partir das partes) */
  function seedFor({ battle = '', mission = '', wave = 0 } = {}) { return hashStr(`vale|${mission}|${battle}|${wave}`); }
  function subSeed(seed, attempt) { return attempt ? hashStr(seed + ':' + attempt) : seed; }

  /* ---------------- construção do layout ---------------- */
  function builder(W, H, R, N) {
    const g0 = Math.round(H * 0.62);
    const base = new Float32Array(W), ph = R() * Math.PI * 2;
    for (let x = 0; x < W; x++) base[x] = g0 + Math.sin(x * 0.004 + ph) * 7 + (N(x * 0.012) - 0.5) * 12;
    const ground = Float32Array.from(base);
    const L = { W, H, g0, base, ground, floats: [], features: [], stairs: [], spawns: [], R };
    const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
    L.ri = ri;
    L.rf = (a, b) => a + R() * (b - a);
    /* platô plano */
    L.plateau = (id, x0, x1, top) => {
      x0 = clamp(Math.round(x0), 0, W - 1); x1 = clamp(Math.round(x1), 0, W - 1);
      for (let x = x0; x <= x1; x++) ground[x] = Math.min(ground[x], top);
      const f = { id, kind: 'plateau', x0, x1, top }; L.features.push(f); return f;
    };
    /* escada de troncos a partir da borda `xe` do platô, descendo na direção dir (−1 esquerda, +1 direita)
       até encontrar o chão: degraus de `rise` px (≤ MAX_STEP) e piso de `tread` px */
    L.stairsFrom = (xe, top, dir, rise = 5, tread = 12) => {
      let x = xe + dir, last = xe;
      for (; x > 0 && x < W - 1; x += dir) {
        const d = Math.abs(x - xe), y = top + rise * Math.floor(d / tread);
        if (y >= base[x] - 1) break;
        ground[x] = Math.min(ground[x], y); last = x;
      }
      const s = { x0: Math.min(xe, last), x1: Math.max(xe, last), dir, top, rise, tread, xe }; L.stairs.push(s); return s;
    };
    /* rampa contínua (inclinação ≤ slope) */
    L.rampFrom = (xe, top, dir, slope = 0.4) => {
      let x = xe + dir, last = xe;
      for (; x > 0 && x < W - 1; x += dir) {
        const y = top + slope * Math.abs(x - xe); if (y >= base[x] - 1) break;
        ground[x] = Math.min(ground[x], y); last = x;
      }
      return { x0: Math.min(xe, last), x1: Math.max(xe, last) };
    };
    /* plataforma flutuante: 'slab' = tronco sólido; 'bridge' = passarela/ponte one-way */
    L.float = (id, kind, x0, x1, topFn, thick) => {
      x0 = Math.round(x0); x1 = Math.round(x1);
      const tops = new Int16Array(x1 - x0 + 1);
      for (let x = x0; x <= x1; x++) tops[x - x0] = Math.round(typeof topFn === 'function' ? topFn((x - x0) / Math.max(1, x1 - x0), x) : topFn);
      const f = { id, kind, oneWay: kind === 'bridge', x0, x1, tops, thick }; L.floats.push(f); return f;
    };
    return L;
  }

  const BUILD = {
    /* platô central alto alcançado por escadarias de troncos flutuantes: degraus de chão até um
       patamar, depois troncos em degraus (5 px) suspensos até a borda do platô, dos dois lados */
    escadaria(L) {
      const { W, g0, ri } = L, h = ri(200, 232), cw = ri(180, 240), tread = ri(14, 18), e = ri(76, 88), lw = ri(34, 50);
      const cx = Math.round(W / 2 + ri(-50, 50)), top = g0 - h;
      const C = L.plateau('plato-central', cx - cw / 2, cx + cw / 2, top);
      const n = Math.ceil((h - e) / 5), run = n * tread;
      for (const side of [-1, 1]) {
        const edge = side < 0 ? C.x0 : C.x1, xb = edge + side * (run + 1);           // fim do patamar (início dos troncos)
        const lt = g0 - e, land = side < 0 ? L.plateau('patamar-oeste', xb - lw, xb, lt) : L.plateau('patamar-leste', xb, xb + lw, lt);
        const st = L.stairsFrom(side < 0 ? land.x0 : land.x1, lt, side, 5, ri(11, 13));
        const a0 = side < 0 ? xb + 1 : edge + 1, a1 = side < 0 ? edge - 1 : xb - 1;
        L.float(side < 0 ? 'escadaria-oeste' : 'escadaria-leste', 'slab', a0, a1, (t, x) => {
          const d = Math.abs(x - xb);                                                  // distância desde o patamar
          return Math.max(top, lt - 5 * (1 + Math.floor((d - 1) / tread)));
        }, 22);
        if (side < 0) L.spawnL = st.x0 - 60; else L.spawnR = st.x1 + 60;
      }
      L.spawns = [L.rf(130, L.spawnL), L.rf(L.spawnR, W - 130)];
    },
    /* terraços em três níveis com rampas dos dois lados; o nível alto é partido em dois blocos
       ligados por uma passarela one-way sobre o vão */
    camadas(L) {
      const { W, g0, ri } = L, sl = 0.4;
      const lowTop = g0 - ri(56, 66), midTop = lowTop - ri(64, 76), hiTop = midTop - ri(72, 88);
      const lx = Math.round(W * L.rf(0.17, 0.19)), mxw = Math.round(W * L.rf(0.28, 0.3)), hw = ri(120, 160), gap = ri(170, 240), hc = Math.round(W / 2 + ri(-30, 30));
      const low = L.plateau('terraco-baixo', lx, W - lx, lowTop), mid = L.plateau('terraco-medio', mxw, W - mxw, midTop);
      const hl = L.plateau('terraco-alto-oeste', hc - gap / 2 - hw, hc - gap / 2, hiTop), hr = L.plateau('terraco-alto-leste', hc + gap / 2, hc + gap / 2 + hw, hiTop + ri(-10, 10));
      const r0 = L.rampFrom(low.x0, lowTop, -1, sl), r1 = L.rampFrom(low.x1, lowTop, 1, sl);
      L.rampFrom(mid.x0, midTop, -1, sl); L.rampFrom(mid.x1, midTop, 1, sl);
      L.rampFrom(hl.x0, hl.top, -1, sl); L.rampFrom(hr.x1, hr.top, 1, sl);
      L.float('passarela-alta', 'bridge', hl.x1 + 1, hr.x0 - 1, t => hl.top + (hr.top - hl.top) * t + Math.sin(Math.PI * t) * 10, 10);
      L.spawns = [L.rf(130, r0.x0 - 60), L.rf(r1.x1 + 60, W - 130)];
    },
    /* duas torres com escada de troncos por fora; ponte suspensa (one-way) até o mirante central */
    ponte(L) {
      const { W, g0, ri } = L, tw = ri(140, 180), tread = ri(11, 12);
      const x0 = Math.round(W * L.rf(0.31, 0.34)), top1 = g0 - ri(170, 205), top2 = g0 - ri(170, 205);
      const t1 = L.plateau('torre-oeste', x0, x0 + tw, top1), t2 = L.plateau('torre-leste', W - x0 - tw, W - x0, top2);
      const s1 = L.stairsFrom(t1.x0, top1, -1, 5, tread), s2 = L.stairsFrom(t2.x1, top2, 1, 5, tread);
      const mw = ri(130, 170), mc = Math.round(W / 2 + ri(-40, 40)), mt = Math.max(top1, top2) + ri(36, 56);
      const m = L.float('mirante', 'slab', mc - mw / 2, mc + mw / 2, mt, 22);
      const sag1 = ri(14, 26), sag2 = ri(14, 26);
      L.float('ponte-oeste', 'bridge', t1.x1 + 1, m.x0 - 1, t => top1 + (mt - top1) * t + Math.sin(Math.PI * t) * sag1, 10);
      L.float('ponte-leste', 'bridge', m.x1 + 1, t2.x0 - 1, t => mt + (top2 - mt) * t + Math.sin(Math.PI * t) * sag2, 10);
      L.spawns = [L.rf(130, s1.x0 - 60), L.rf(s2.x1 + 60, W - 130)];
    },
    /* colunas: os dois duelistas começam no alto das colunas das pontas; as do meio são mais altas,
       ligadas por escadas de troncos e (às vezes) por uma ponte one-way */
    colunas(L) {
      const { W, g0, ri } = L, tread = ri(11, 12);
      const ow = Math.round(W * L.rf(0.13, 0.155)), h1 = ri(110, 150), h4 = ri(110, 150);
      const c1 = L.plateau('coluna-1', 0, ow, g0 - h1), c4 = L.plateau('coluna-4', W - 1 - ow, W - 1, g0 - h4);
      L.stairsFrom(c1.x1, c1.top, 1, 5, tread); L.stairsFrom(c4.x0, c4.top, -1, 5, tread);
      const iw2 = ri(130, 170), iw3 = ri(130, 170), cx2 = Math.round(W * L.rf(0.39, 0.42)), cx3 = W - Math.round(W * L.rf(0.39, 0.42));
      const bridge = L.R() < 0.6, top2 = g0 - ri(170, 220), top3 = bridge ? top2 + ri(-24, 24) : g0 - ri(170, 220);
      const c2 = L.plateau('coluna-2', cx2 - iw2 / 2, cx2 + iw2 / 2, top2), c3 = L.plateau('coluna-3', cx3 - iw3 / 2, cx3 + iw3 / 2, top3);
      L.stairsFrom(c2.x0, top2, -1, 5, tread); L.stairsFrom(c3.x1, top3, 1, 5, tread);
      if (bridge) L.float('ponte-colunas', 'bridge', c2.x1 + 1, c3.x0 - 1, t => top2 + (top3 - top2) * t + Math.sin(Math.PI * t) * 18, 10);
      else { L.stairsFrom(c2.x1, top2, 1, 5, tread); L.stairsFrom(c3.x0, top3, -1, 5, tread); }
      L.spawns = [L.rf(130, c1.x1 - 50), L.rf(c4.x0 + 50, W - 130)];
    }
  };

  /* ---------------- rasterização ---------------- */
  function rasterize(L, bounds) {
    const { W, H } = L, mask = new Uint8Array(W * H), oneWay = new Uint8Array(W * H), collisions = [];
    const gTop = new Int16Array(W);
    for (let x = 0; x < W; x++) {
      const t = Math.round(clamp(L.ground[x], H * bounds.floorMin, H - 40)); gTop[x] = t;
      for (let y = t; y < H; y++) mask[y * W + x] = 1;
    }
    for (const f of L.floats) {
      let hit = 0;
      for (let x = f.x0; x <= f.x1; x++) {
        if (x < 0 || x >= W) { hit++; continue; }
        const t = f.tops[x - f.x0];
        for (let y = t; y < t + f.thick; y++) {
          if (y < 0 || y >= H) { hit++; continue; }
          const i = y * W + x; if (mask[i]) { hit++; continue; }
          mask[i] = 1; if (f.oneWay) oneWay[i] = 1;
        }
      }
      if (hit) collisions.push(f.id);
    }
    return { mask, oneWay, gTop, collisions };
  }

  /* ---------------- simulação do andar (mesmas regras do Character) ---------------- */
  function walker(mask, oneWay, W, H, rules = RULES) {
    const S = rules.maxStep;
    const solid = (x, y) => x >= 0 && x < W && y >= 0 && y < H && mask[y * W + x] === 1;
    const block = (x, y) => solid(x, y) && !(oneWay && oneWay[y * W + x]);
    const solidAt = (x, y) => solid(x - rules.foot, y) || solid(x, y) || solid(x + rules.foot, y);
    const surfaceTop = x => { for (let y = 0; y < H; y++) if (solid(x, y)) return y; return H + 200; };
    function settle(x, y) {   // anti-travamento + gravidade (Character.update)
      let n = 0; while (solid(x, y - 1) && n < 90) { y--; n++; }
      if (solidAt(x, y)) return y;
      for (let yy = y + 1; yy <= H + 60; yy++) if (solidAt(x, yy)) return yy;
      return null;   // caiu para fora do mundo
    }
    function step(x, y, dir) {   // Character.stepX com passo de 1 px
      const nx = clamp(x + dir, rules.walkMin, W - rules.walkMin); if (nx === x) return null;
      let found = null;
      for (let yy = y - S; yy <= y + S; yy++) if (solid(nx, yy) && !solid(nx, yy - 1)) { found = yy; break; }
      if (found === null) { if (solid(nx, y - S)) return null; const ny = settle(nx, y); return ny === null ? null : [nx, ny]; }
      for (let k = rules.ceilingStep; k < rules.ceiling; k += rules.ceilingStep) if (block(nx, found - k)) return null;
      const ny = settle(nx, found); return ny === null ? null : [nx, ny];
    }
    function reach(x0) {
      const seen = new Set(), stack = [], y0 = settle(x0, surfaceTop(x0)); if (y0 === null) return seen;
      const key = (x, y) => x * 8192 + y;
      seen.add(key(x0, y0)); stack.push(x0, y0);
      while (stack.length) {
        const y = stack.pop(), x = stack.pop();
        for (const d of [-1, 1]) { const s = step(x, y, d); if (!s) continue; const k = key(s[0], s[1]); if (!seen.has(k)) { seen.add(k); stack.push(s[0], s[1]); } }
      }
      return seen;
    }
    return { solid, block, solidAt, surfaceTop, settle, step, reach };
  }

  /* alvos de alcance: platôs (pelo topo plano) e plataformas flutuantes (por qualquer coluna) */
  function targets(L) {
    const t = [];
    for (const f of L.features) t.push({ id: f.id, kind: f.kind, x0: f.x0, x1: f.x1, top: () => f.top, floating: false });
    for (const f of L.floats) t.push({ id: f.id, kind: f.kind, x0: f.x0, x1: f.x1, top: x => f.tops[x - f.x0], floating: true, ref: f });
    return t;
  }
  function touched(seen, tg) {
    for (let x = Math.max(0, tg.x0); x <= tg.x1; x++) { const t = tg.top(x); for (let y = t - 1; y <= t + 2; y++) if (seen.has(x * 8192 + y)) return true; }
    return false;
  }

  /* ---------------- validação ---------------- */
  function validate(layout, rules = RULES) {
    const { W, H, mask, oneWay } = layout, B = layout.bounds || VALE.bounds, errors = [];
    const Wk = walker(mask, oneWay, W, H, rules);
    // colisões de rasterização (plataforma sobre plataforma/chão)
    for (const id of layout.collisions || []) errors.push(`colisão: ${id} sobrepõe outra geometria`);
    // limites e folgas das plataformas flutuantes
    for (const f of layout.floats || []) {
      if (f.x0 < B.walk || f.x1 > W - B.walk) errors.push(`limite: ${f.id} fora da arena`);
      for (let x = f.x0; x <= f.x1; x++) {
        const t = f.tops[x - f.x0];
        if (t < B.top) { errors.push(`limite: ${f.id} alto demais (${t})`); break; }
        let free = 0; for (let y = t + f.thick; y < H && !Wk.solid(x, y); y++) free++;
        if (free < rules.minClear) { errors.push(`folga: ${f.id} a ${free}px do que está embaixo (x=${x})`); break; }
        let head = true; for (let k = 1; k < rules.ceiling; k++) if (Wk.block(x, t - k)) { head = false; break; }
        if (!head) { errors.push(`teto: ${f.id} sem espaço em cima (x=${x})`); break; }
      }
    }
    for (let x = 0; x < W; x++) if (!Wk.solid(x, H - 1)) { errors.push(`buraco: sem chão em x=${x}`); break; }
    // spawns
    const sp = layout.spawns || [];
    if (sp.length < 2) errors.push('spawn: faltam pontos');
    sp.forEach((s, i) => {
      const x = s.x;
      if (x < B.margin || x > W - B.margin) errors.push(`spawn ${i}: fora dos limites (${x})`);
      const y = Wk.surfaceTop(x);
      if (y >= H - 40) errors.push(`spawn ${i}: sem chão`);
      if (s.y !== undefined && s.y !== y) errors.push(`spawn ${i}: altura ${s.y} ≠ superfície ${y}`);
      for (let k = 1; k <= rules.spawnThick; k++) if (!Wk.solid(x, y + k)) { errors.push(`spawn ${i}: chão fino`); break; }
      if (Math.abs(Wk.surfaceTop(x - 22) - y) > rules.spawnSlope || Math.abs(Wk.surfaceTop(x + 22) - y) > rules.spawnSlope) errors.push(`spawn ${i}: chão inclinado`);
      for (let dx = -16; dx <= 16; dx += 4) for (let k = rules.spawnSlope + 2; k <= rules.spawnHead; k++) if (Wk.solid(x + dx, y - k)) { errors.push(`spawn ${i}: personagem sobreposto à geometria`); dx = 99; break; }
    });
    if (sp.length >= 2 && Math.abs(sp[0].x - sp[1].x) < W * (VALE.spawns.minDist || 0.3)) errors.push('spawn: jogador e ninja próximos demais');
    // alcance: toda plataforma a partir dos dois spawns, e um spawn a partir do outro
    const reach = sp.map(s => Wk.reach(s.x));
    const unreachable = [];
    for (const tg of targets(layout)) if (!reach.every(r => touched(r, tg))) unreachable.push(tg.id);
    for (const id of unreachable) errors.push(`alcance: ${id} não é alcançável a partir dos dois spawns`);
    if (sp.length >= 2) {
      const at = (r, s) => { const y = Wk.settle(s.x, Wk.surfaceTop(s.x)); return y !== null && r.has(s.x * 8192 + y); };
      if (!at(reach[0], sp[1]) || !at(reach[1], sp[0])) errors.push('alcance: os spawns não se alcançam');
    }
    return { ok: errors.length === 0, errors, unreachable };
  }

  /* ---------------- props ---------------- */
  function placeProps(L, gTop, spawns, P) {
    const { W, R } = L, out = [], kinds = Object.entries(P.kinds), total = kinds.reduce((a, [, k]) => a + k.w, 0);
    const n = Math.round(W / 1000 * P.per1000), floatAt = x => L.floats.some(f => x >= f.x0 - 14 && x <= f.x1 + 14);
    for (let a = 0; a < n * 12 && out.length < n; a++) {
      const x = Math.round(60 + R() * (W - 120));
      let r = R() * total, kind = kinds[0][0]; for (const [k, d] of kinds) { if ((r -= d.w) <= 0) { kind = k; break; } }
      const h = P.kinds[kind].h, y = gTop[x];
      if (Math.abs(gTop[Math.max(0, x - 12)] - y) > 3 || Math.abs(gTop[Math.min(W - 1, x + 12)] - y) > 3) continue;   // só em chão plano (nada de degrau)
      if (spawns.some(s => Math.abs(s.x - x) < P.clearSpawn) || out.some(o => Math.abs(o.x - x) < P.spacing)) continue;
      if (floatAt(x) && L.floats.some(f => x >= f.x0 - 14 && x <= f.x1 + 14 && (y - h - 12) < (f.tops[clamp(x - f.x0, 0, f.tops.length - 1)] + f.thick))) continue;
      out.push({ kind, x, y, s: 0.85 + R() * 0.35, flip: R() < 0.5 ? -1 : 1 });
    }
    return out.sort((a, b) => a.x - b.x);
  }

  /* ---------------- geração ---------------- */
  function buildAttempt(seed, opts) {
    const map = opts.map || VALE, [W, H] = opts.world || map.world, rules = { ...RULES, ...(opts.rules || {}) };
    const R = mulberry32(hashStr('vale-arena:' + seed)), N = noise1(hashStr('vale-relevo:' + seed));   // seeds vizinhas → mapas sem correlação
    const archId = opts.archetype && ARCHETYPES[opts.archetype] ? opts.archetype : ARCH_IDS[Math.floor(R() * ARCH_IDS.length)];
    const L = builder(W, H, R, N);
    BUILD[archId](L);
    let ras = rasterize(L, map.bounds);
    const mkSpawns = () => L.spawns.map(x => { x = Math.round(x); let y = 0; while (y < H && !ras.mask[y * W + x]) y++; return { x, y }; });
    let layout = { W, H, seed, archetype: ARCHETYPES[archId], bounds: map.bounds, floats: L.floats, features: L.features, stairs: L.stairs, mask: ras.mask, oneWay: ras.oneWay, collisions: ras.collisions, spawns: mkSpawns() };
    let v = validate(layout, rules);
    // poda: plataformas flutuantes inalcançáveis saem (e o mapa é validado de novo)
    for (let k = 0; k < 3 && !v.ok && v.unreachable.length; k++) {
      const drop = new Set(v.unreachable.filter(id => L.floats.some(f => f.id === id)));
      if (!drop.size) break;
      L.floats = L.floats.filter(f => !drop.has(f.id));
      ras = rasterize(L, map.bounds);
      layout = { ...layout, floats: L.floats, mask: ras.mask, oneWay: ras.oneWay, collisions: ras.collisions, spawns: mkSpawns() };
      v = validate(layout, rules);
    }
    const elevated = L.features.length + L.floats.length;
    if (v.ok && elevated < (opts.minPlatforms || 4)) v = { ok: false, errors: [`poucas plataformas (${elevated})`], unreachable: [] };
    layout.validation = v;
    layout.platforms = [...L.features.map(f => ({ id: f.id, kind: f.kind, x0: f.x0, x1: f.x1, top: f.top, oneWay: false })),
      ...L.floats.map(f => ({ id: f.id, kind: f.kind, x0: f.x0, x1: f.x1, top: Math.min(...f.tops), thick: f.thick, oneWay: f.oneWay }))];
    layout.props = v.ok ? placeProps(L, ras.gTop, layout.spawns, map.props) : [];
    layout.ground = ras.gTop;
    return layout;
  }

  function generate(seedInput, opts = {}) {
    const seed = normalizeSeed(seedInput);
    if (seed === null) return { ok: false, reason: 'seed inválida', seedInput, fallback: 'base' };
    let last = null;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      let L;
      try { L = buildAttempt(subSeed(seed, attempt), opts); }
      catch (e) { last = { ok: false, reason: 'erro na geração: ' + (e && e.message), seed, fallback: 'base' }; continue; }
      if (L.validation.ok) {
        L.ok = true; L.seed = seed; L.seedInput = seedInput; L.attempt = attempt; L.subSeed = subSeed(seed, attempt);
        L.hash = hashBytes(L.mask, L.oneWay);
        L.label = `${L.archetype.name} #${seed}`;
        return L;
      }
      last = { ok: false, reason: L.validation.errors.join('; '), seed, fallback: 'base' };
    }
    return last || { ok: false, reason: 'sem mapa válido', seed, fallback: 'base' };
  }

  /* resolve a escolha do jogo: 'base' (padrão) ou 'procedural' com seed; seed inválida ou
     geração que falha → mapa base estático (com o motivo) */
  function resolve(choice = {}, opts = {}) {
    if (!choice || choice.mode !== 'procedural') return { kind: 'base', map: VALE };
    const L = generate(choice.seed, opts);
    if (L && L.ok) return { kind: 'procedural', map: VALE, layout: L };
    return { kind: 'base', map: VALE, fallback: true, reason: L ? L.reason : 'falha' };
  }

  return { RULES, ARCHETYPES, normalizeSeed, seedFor, generate, resolve, validate, walker, rasterize, buildAttempt };
});
