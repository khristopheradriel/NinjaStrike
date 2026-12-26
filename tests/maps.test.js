/* Testes dos mapas do Vale Verdejante (sem dependências): npm test  (ou node --test tests/maps.test.js)maps.test.js
   · paridade de geometria/spawns entre Treinamento e Duelo no mapa base
   · conectividade/alcance das plataformas e ausência de colisões nos mapas procedurais
   · reprodutibilidade para a mesma seed e reserva para seed inválida            */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const VALE = require('../src/maps/valeVerdejanteMap.js');
const GEN = require('../src/maps/proceduralMapGenerator.js');

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1).concat([0, 4294967295, 123456789, 'missao-3:wave-2', 'duelo-ryo']);
const cache = new Map();
const gen = (s, o) => { const k = JSON.stringify([s, o || null]); if (!cache.has(k)) cache.set(k, GEN.generate(s, o)); return cache.get(k); };

test('mapa base: Treinamento e Duelo consomem a mesma fonte (layout, spawns, limites, cenário)', () => {
  const tr = VALE.forMode('training'), du = VALE.forMode('duel');
  for (const k of ['world', 'baseSeed', 'stage', 'scenery', 'geometry', 'bounds', 'spawns', 'lighting', 'palette', 'props']) {
    assert.strictEqual(tr[k], du[k], `${k} deve ser o mesmo objeto nos dois modos`);
  }
  assert.notDeepEqual(tr.entities, du.entities, 'só as entidades mudam por modo');
  assert.deepEqual(tr.entities.entities, ['player', 'dummies', 'marks', 'ebasu']);
  assert.deepEqual(du.entities.entities, ['player', 'ninjas']);
  assert.throws(() => VALE.forMode('nada'));
});

test('mapa base: geometria de reserva idêntica nos dois modos e caminhável de ponta a ponta', () => {
  const [W, H] = VALE.world;
  const a = VALE.rasterBase(W, H, VALE.forMode('training').baseSeed), b = VALE.rasterBase(W, H, VALE.forMode('duel').baseSeed);
  assert.equal(VALE.util.hashBytes(a.mask), VALE.util.hashBytes(b.mask));
  assert.deepEqual(a.spawns, b.spawns);
  const st = VALE.stageConfig();
  assert.equal(st.spawn, VALE.spawns.player);
  assert.deepEqual(st.dummies, VALE.spawns.dummies);
  assert.deepEqual(st.world, VALE.world);
  // o jogador alcança os alvos e o ninja inimigo andando
  const Wk = GEN.walker(a.mask, null, W, H), seen = Wk.reach(a.spawns[0]);
  for (const f of [VALE.spawns.enemy, ...VALE.spawns.dummies]) {
    const x = Math.round(W * f), y = Wk.settle(x, Wk.surfaceTop(x));
    assert.ok(seen.has(x * 8192 + y), `ponto ${f} alcançável no mapa base`);
  }
  // faixas de spawn do duelo dentro da arena e afastadas
  const [z0, z1] = VALE.spawns.duelZones;
  assert.ok(z0[0] * W >= 0 && z1[1] * W <= W && (z1[0] - z0[1]) >= 0.1);
});

test('procedural: mesma seed → mesmo mapa (byte a byte)', () => {
  for (const s of [1, 7, 42, 'duelo-ryo', 4294967295]) {
    const a = GEN.generate(s), b = GEN.generate(s);
    assert.ok(a.ok && b.ok, `seed ${s} gera mapa`);
    assert.equal(a.hash, b.hash);
    assert.equal(a.archetype.id, b.archetype.id);
    assert.deepEqual(a.spawns, b.spawns);
    assert.deepEqual(a.platforms, b.platforms);
    assert.deepEqual(a.props, b.props);
  }
  assert.equal(GEN.generate('42').hash, GEN.generate(42).hash, 'seed numérica em texto = número');
  assert.equal(GEN.seedFor({ mission: 'm3', battle: 2, wave: 1 }), GEN.seedFor({ mission: 'm3', battle: 2, wave: 1 }));
  assert.notEqual(GEN.seedFor({ mission: 'm3', wave: 1 }), GEN.seedFor({ mission: 'm3', wave: 2 }));
});

test('procedural: variedade de arquétipos e layouts', () => {
  const arch = new Set(), hashes = new Set();
  for (const s of SEEDS) { const L = gen(s); arch.add(L.archetype.id); hashes.add(L.hash); }
  assert.deepEqual([...arch].sort(), Object.keys(GEN.ARCHETYPES).sort());
  assert.equal(hashes.size, SEEDS.length, 'seeds diferentes → mapas diferentes');
  for (const id of Object.keys(GEN.ARCHETYPES)) {
    const L = GEN.generate(5, { archetype: id });
    assert.ok(L.ok && L.archetype.id === id, `arquétipo ${id} forçado`);
  }
  const ow = SEEDS.map(s => gen(s)).filter(L => L.platforms.some(p => p.oneWay));
  assert.ok(ow.length > SEEDS.length / 3, 'passarelas one-way aparecem com frequência');
});

test('procedural: todas as plataformas alcançáveis dos dois spawns, sem colisões e dentro dos limites', () => {
  for (const s of SEEDS) {
    const L = gen(s);
    assert.ok(L.ok, `seed ${s}: ${L.reason || ''}`);
    const v = GEN.validate(L);   // revalida do zero sobre a máscara final
    assert.deepEqual(v.errors, [], `seed ${s} (${L.archetype.id})`);
    assert.ok(L.platforms.length >= 4, `seed ${s}: ao menos 4 plataformas/níveis`);
    const { W, H, mask, oneWay } = L, B = VALE.bounds, Wk = GEN.walker(mask, oneWay, W, H);
    // spawns: em chão firme, separados, dentro da margem, sem geometria em cima do personagem
    const [a, b] = L.spawns;
    assert.ok(Math.abs(a.x - b.x) >= W * VALE.spawns.minDist);
    for (const sp of L.spawns) {
      assert.ok(sp.x >= B.margin && sp.x <= W - B.margin, `seed ${s}: spawn ${sp.x} na arena`);
      assert.equal(Wk.surfaceTop(sp.x), sp.y);
      for (let k = 20; k <= 90; k++) assert.ok(!Wk.solid(sp.x, sp.y - k), `seed ${s}: espaço livre sobre o spawn`);
    }
    // alcance andando (regras do personagem: degrau 7 px, teto 46 px, queda), ida e volta
    const ra = Wk.reach(a.x), rb = Wk.reach(b.x);
    const yb = Wk.settle(b.x, Wk.surfaceTop(b.x)), ya = Wk.settle(a.x, Wk.surfaceTop(a.x));
    assert.ok(ra.has(b.x * 8192 + yb) && rb.has(a.x * 8192 + ya), `seed ${s}: spawns se alcançam`);
    for (const f of L.floats) {
      assert.ok(f.x0 >= B.walk && f.x1 <= W - B.walk && Math.min(...f.tops) >= B.top, `seed ${s}: ${f.id} nos limites`);
      for (const r of [ra, rb]) {
        let hit = false;
        for (let x = f.x0; x <= f.x1 && !hit; x++) for (let y = f.tops[x - f.x0] - 1; y <= f.tops[x - f.x0] + 2; y++) if (r.has(x * 8192 + y)) { hit = true; break; }
        assert.ok(hit, `seed ${s}: ${f.id} alcançável`);
      }
    }
    // nenhum pixel de plataforma sobreposto a outro (a rasterização registra colisões)
    assert.deepEqual(L.collisions, []);
    // one-way só nas passarelas
    let owPix = 0; for (let i = 0; i < oneWay.length; i++) if (oneWay[i]) { owPix++; assert.equal(mask[i], 1); }
    assert.equal(owPix > 0, L.floats.some(f => f.oneWay));
  }
});

test('validador acusa mapa quebrado', () => {
  const L = GEN.generate(3);
  // parede de 200 px no meio do caminho: os spawns deixam de se alcançar
  const mask = Uint8Array.from(L.mask), x0 = Math.round(L.W / 2);
  for (let x = x0; x < x0 + 8; x++) for (let y = 120; y < L.H; y++) mask[y * L.W + x] = 1;
  const v = GEN.validate({ ...L, mask });
  assert.ok(!v.ok && v.errors.some(e => e.startsWith('alcance')));
  // spawn em cima do outro
  const v2 = GEN.validate({ ...L, spawns: [L.spawns[0], { ...L.spawns[0] }] });
  assert.ok(v2.errors.some(e => e.includes('próximos')));
  // colisão registrada
  assert.ok(GEN.validate({ ...L, collisions: ['x'] }).errors.some(e => e.startsWith('colisão')));
});

test('seed inválida ou falha → reserva no mapa base estático', () => {
  for (const bad of [NaN, Infinity, 1.5, '', '   ', 'x'.repeat(80), null, undefined, {}, [], true]) {
    const r = GEN.generate(bad);
    assert.equal(r.ok, false); assert.equal(r.fallback, 'base');
    const res = GEN.resolve({ mode: 'procedural', seed: bad });
    assert.equal(res.kind, 'base'); assert.equal(res.fallback, true); assert.equal(res.map, VALE);
  }
  assert.equal(GEN.resolve({ mode: 'base' }).kind, 'base');
  assert.equal(GEN.resolve().kind, 'base');
  const ok = GEN.resolve({ mode: 'procedural', seed: 77 });
  assert.equal(ok.kind, 'procedural'); assert.ok(ok.layout.ok);
  // regras impossíveis (degrau de 0 px) → nenhuma tentativa serve → reserva
  const hard = GEN.resolve({ mode: 'procedural', seed: 77 }, { rules: { maxStep: 0 } });
  assert.equal(hard.kind, 'base'); assert.equal(hard.fallback, true);
});
