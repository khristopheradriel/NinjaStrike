/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/vale_maps.e2e.js
   Confere, no jogo de verdade:
     · paridade: o treino com o Ebasu (Vale) e o duelo contra um ninja do Vale montam a MESMA máscara de terreno
     · mapas procedurais (uma seed de cada arquétipo): andando com a física do personagem, ele pisa em todas as
       plataformas indo e voltando, sem cair; tiro subindo atravessa a passarela one-way e tiro descendo colide
     · seed inválida → mapa base                                                                               */
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8765/index.html';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const fail = m => { console.error('FALHOU:', m); process.exitCode = 1; };
  await p.goto(URL); await p.waitForFunction(() => window.nsLoading && !nsLoading.active, null, { timeout: 60000 });
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await p.waitForFunction(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster', null, { timeout: 20000 });
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await p.evaluate(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: 'folha', xp: 300, gold: 100, missions: ['tutorial', 'tutorial2', 'tutorial3', 'tutorial4'] }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await p.waitForFunction(() => !nsLoading.active && ninjaStrike.mode === 'village', null, { timeout: 30000 });
  const ready = () => p.waitForFunction(() => !nsLoading.active && ninjaStrike.mode === 'play' && (ninjaStrike.phase === 'aim' || ninjaStrike.phase === 'banner'), null, { timeout: 30000 });
  const toVale = async () => { await p.evaluate(() => ninjaStrike.leaveTo('map')); await p.waitForFunction(() => !nsLoading.active && ninjaStrike.mode === 'village', null, { timeout: 30000 });
    await p.evaluate(() => ninjaStrike.hubId === 'vale' || ninjaStrike.enterVillage('vale')); await p.waitForFunction(() => !nsLoading.active && ninjaStrike.hubId === 'vale' && ninjaStrike.village.valeBots().some(Boolean), null, { timeout: 30000 }); };
  const duel = async () => { await p.evaluate(() => { const g = ninjaStrike; return g.startValeDuel(g.village.valeBots().find(Boolean)); }); await ready(); };
  const hash = () => p.evaluate(() => { const T = ninjaStrike.terrain; let h = 0x811c9dc5; for (let i = 0; i < T.mask.length; i++) { h ^= T.mask[i]; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16) + ':' + T.spawns.join(','); });

  await p.evaluate(() => ninjaStrike.startTutorial2()); await ready(); const hTrain = await hash();
  await toVale(); await duel(); const hDuel = await hash();
  if (hTrain !== hDuel) fail(`paridade treino × duelo: ${hTrain} ≠ ${hDuel}`); else console.log('paridade treino × duelo OK', hTrain);

  const P = require('../../src/maps/proceduralMapGenerator.js'), seeds = {};
  for (let s = 1; Object.keys(seeds).length < 4; s++) { const L = P.generate(s); if (!seeds[L.archetype.id]) seeds[L.archetype.id] = s; }
  for (const [arch, seed] of Object.entries(seeds)) {
    await toVale(); await p.evaluate(s => ninjaStrike.setValeMap({ mode: 'procedural', seed: s }), seed); await duel();
    const r = await p.evaluate(() => {
      const g = ninjaStrike, T = g.terrain, L = T.layout, pl = g.player, dt = 1 / 120, got = {};
      g.update = () => {};
      const check = () => { if (!pl.grounded) return; for (const f of L.platforms) { if (got[f.id] || pl.x < f.x0 || pl.x > f.x1) continue; const fl = L.floats.find(q => q.id === f.id), t = fl ? fl.tops[Math.round(pl.x) - fl.x0] : f.top; if (Math.abs(pl.y - t) <= 3) got[f.id] = true; } };
      const run = (d, n) => { for (let i = 0; i < n; i++) { pl.energy = 9999; pl.reserved = 0; pl.walk(d, dt); pl.update(dt); check(); } };
      const d0 = pl.x < T.W / 2 ? 1 : -1; run(d0, 9000); run(-d0, 9000); run(d0, 9000);
      const br = L.floats.find(f => f.oneWay); let ow = true;
      if (br) { const x = Math.round((br.x0 + br.x1) / 2), t = br.tops[x - br.x0]; ow = !T.trace(x, t + 30, x, t - 30, true) && !!T.trace(x, t - 30, x, t + 30, false); }
      return { info: g.mapInfo, missing: L.platforms.filter(f => !got[f.id]).map(f => f.id), fell: pl.fellOut, ow };
    });
    if (r.info.kind !== 'procedural' || r.missing.length || r.fell || !r.ow) fail(`${arch} seed ${seed}: ${JSON.stringify(r)}`); else console.log(`${r.info.label}: todas as plataformas alcançadas; one-way OK`);
  }
  await toVale(); await p.evaluate(() => ninjaStrike.setValeMap({ mode: 'procedural', seed: 'x'.repeat(80) })); await duel();
  const inv = await p.evaluate(() => ninjaStrike.mapInfo);
  if (inv.kind !== 'base' || !inv.fallback || (await hash()) !== hTrain) fail('seed inválida deveria cair no mapa base'); else console.log('seed inválida → mapa base OK');
  if (errs.length) fail('erros de página: ' + errs.join(' | '));
  await b.close();
})();
