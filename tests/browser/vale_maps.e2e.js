/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/vale_maps.e2e.js
   Confere, no jogo, que os 4 tutoriais e os duelos contra os ninjas do Vale usam o mesmo mapa:
   mesma colisão, mesmo desenho do terreno, mesmo fundo e mesmos spawns de referência.        */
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
  const state = () => p.evaluate(() => {
    const g = ninjaStrike, T = g.terrain, fnv = a => { let h = 0x811c9dc5; for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16); };
    return { mask: fnv(T.mask), art: fnv(T.ctx.getImageData(0, 0, T.W, T.H).data), bg: g.stageBg && new window.URL(g.stageBg.src).pathname, world: [T.W, T.H], spawns: T.spawns, map: T.map && T.map.id };
  });
  // preferência salva pela versão que tinha mapa procedural: deve ser ignorada
  await p.evaluate(() => localStorage.setItem('ns.valeMap', 'procedural'));
  let ref = null;
  const same = async n => { const s = JSON.stringify(await state()); if (!ref) { ref = s; console.log('referência', n, s); } else if (s !== ref) fail(`${n}: ${s} ≠ ${ref}`); else console.log(n, 'igual'); };
  for (const [i, fn] of ['startTutorial', 'startTutorial2', 'startTutorial3', 'startTutorial4'].entries()) {
    await p.evaluate(f => ninjaStrike[f](), fn); await ready(); await same(`tutorial ${i + 1}`); await toVale();
  }
  for (let k = 1; k <= 3; k++) {
    await duel(); await same(`duelo ${k}`);
    const c = await p.evaluate(() => ninjaStrike.chars.map(o => ({ x: o.x, ok: o.y === ninjaStrike.terrain.surfaceTop(o.x) })));
    if (Math.abs(c[0].x - c[1].x) < 300 || !c.every(o => o.ok)) fail(`spawn do duelo ${k}: ${JSON.stringify(c)}`);
    if (process.env.SHOT && k === 1) await p.screenshot({ path: process.env.SHOT });
    await toVale();
  }
  if (errs.length) fail('erros de página: ' + errs.join(' | '));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
