/* Testes do mapa do Vale Verdejante (sem dependências): npm test
   Paridade entre os tutoriais e os duelos contra os ninjas do Vale. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const VALE = require('../src/maps/valeVerdejanteMap.js');

test('tutoriais e duelo consomem a mesma fonte (layout, fundo, spawns, limites)', () => {
  const tr = VALE.forMode('training'), du = VALE.forMode('duel');
  for (const k of ['world', 'baseSeed', 'stage', 'scenery', 'geometry', 'bounds', 'spawns', 'lighting', 'palette']) {
    assert.ok(tr[k] !== undefined, `${k} existe`);
    assert.strictEqual(tr[k], du[k], `${k} deve ser o mesmo nos dois modos`);
  }
  assert.notDeepEqual(tr.entities, du.entities, 'só as entidades mudam por modo');
  assert.throws(() => VALE.forMode('nada'));
});

test('o fundo e o terreno do mapa existem no repositório', () => {
  const st = VALE.stageConfig();
  for (const f of [st.bg, st.terrain]) assert.ok(fs.existsSync(path.join(__dirname, '..', f)), f);
  assert.equal(st.bg, VALE.stage.bg);
  assert.equal(st.terrain, VALE.stage.terrain);
  assert.equal(st.spawn, VALE.spawns.player);
  assert.deepEqual(st.dummies, VALE.spawns.dummies);
});

test('perfil de reserva (sem o PNG): sempre igual, com chão em toda a largura', () => {
  const a = VALE.rasterBase(), b = VALE.rasterBase();
  assert.equal(VALE.util.hashBytes(a.mask), VALE.util.hashBytes(b.mask));
  assert.deepEqual(a.spawns, b.spawns);
  for (let x = 0; x < a.W; x++) assert.equal(a.mask[(a.H - 1) * a.W + x], 1, `chão em x=${x}`);
  for (let x = 1; x < a.W; x++) assert.ok(Math.abs(a.heights[x] - a.heights[x - 1]) <= 7, `degrau caminhável em x=${x}`);
});

test('faixas de spawn do duelo: dentro da arena e separadas', () => {
  const [W] = VALE.world, [z0, z1] = VALE.spawns.duelZones;
  assert.ok(z0[0] * W >= VALE.bounds.margin && z1[1] * W <= W - VALE.bounds.margin);
  assert.ok(z0[1] < z1[0]);
});
