/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/simbolos.e2e.js                 (SHOTS=pasta salva capturas)
   Confere o símbolo de cada vila: cores, selos nos cartões da batalha, no cartão do jogador, no título
   da vila e nos ninjas do Vale, e o tamanho das lápides.                                           */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/sb_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class MissionsUI {', 'window._X={Config,Tombstone,ValeBots,VillageCatalog,VillageEmblem,Store};\nclass MissionsUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(250); await p.click('[data-b=female]'); await p.fill('#c-name', 'Lua'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, L = () => g.ui.roster.slots(u).find(Boolean); g.ui.roster.progress(u, L().id, { tutorialCompleted: true, villageId: 'folha', xp: 650, gold: 692, missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'] }); g.selectCharacter(L());
    const E = _X.VillageEmblem, o = E.badge.bind(E); window._b = []; E.badge = (c, v, x, y, s) => { _b.push([v, Math.round(x), Math.round(y), s]); return o(c, v, x, y, s); }; });
  const badges = async () => { await ev(() => { _b.length = 0; }); await p.waitForTimeout(150); return ev(() => { const k = {}; for (const q of _b) k[q.join()] = q; return Object.values(k); }); };

  const C = await ev(() => { const E = _X.VillageEmblem; return { ids: _X.VillageCatalog.ids().every(v => E.get(v)), bg: Object.fromEntries(Object.entries(E.LIST).map(([k, e]) => [k, e.bg])), none: E.get('constructor'), lap: _X.Tombstone.SIZE }; });
  ok(C.ids && !C.none, 'as cinco vilas têm símbolo'); ok(C.lap < 0.5, 'lápides menores');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [f, a, n, k, i] = ['folha', 'areia', 'nevoa', 'nuvem', 'pedra'].map(v => rgb(C.bg[v]));
  ok(f[0] > 180 && f[1] < 60 && a[0] > 200 && a[2] < 150 && n[2] > 180 && n[0] < 60 && Math.min(...k) > 250 && i[0] > i[1] && i[1] > i[2] && i[0] < 140, 'fundos: vermelho, areia, azul, branco e marrom', C.bg);

  // ---- vilas: título e cartão do jogador ----
  for (const v of ['folha', 'areia', 'nevoa', 'nuvem', 'pedra']) {
    await ev(v => { ninjaStrike.saveCharacter({ villageId: v, gold: v === 'pedra' ? 123456 : 692, xp: v === 'pedra' ? 9000 : 650 }); ninjaStrike.enterVillage(); }, v); await until(() => !nsLoading.active && ninjaStrike.mode === 'village' && ninjaStrike.village.W); await p.waitForTimeout(500);
    const B = await badges(); ok(B.length === 2 && B.every(q => q[0] === v), `vila ${v}: símbolo no título e no cartão`, B); await shot('vila_' + v);
  }
  // ---- Vale: um selo por ninja ----
  await ev(() => { const V = _X.ValeBots, g = ninjaStrike, ids = _X.VillageCatalog.ids(), S = V.state(g); S.slots = S.slots.map((_, i) => ({ ...V.roll(g), village: ids[i % 5] })); _X.Store.set(V.key(g), S); g.enterVillage('vale'); });
  await until(() => !nsLoading.active && ninjaStrike.mode === 'village' && ninjaStrike.village.id === 'vale' && ninjaStrike.village.W); await p.waitForTimeout(800); const Q = await badges(); await shot('vale'); ok(Q.length >= 4 && new Set(Q.map(q => q[0])).size >= 4, 'Vale: símbolo embaixo do ranking de cada ninja', Q);
  // ---- batalha ----
  for (const [v, rank] of [['areia', 'chuunin'], ['nuvem', 'kage'], ['nevoa', 'gakusei'], ['folha', 'jounin']]) {
    await ev(([v, rank]) => { const V = _X.ValeBots; let x; do x = V.roll(ninjaStrike); while (x.rank !== rank); ninjaStrike.startValeDuel({ ...x, name: rank === 'kage' ? 'Konohamaruzin' : x.name, village: v }); }, [v, rank]);
    await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.phase === 'aim'); await ev(() => { const g = ninjaStrike; g.ai.begin = () => { g.ai.state = 'idle'; }; g.turnIndex = 1; g.startTurn(); }); await p.waitForTimeout(3200);
    let B = await badges(); ok(B.length === 2 && B.find(q => q[3] === 19)[0] === v && B.find(q => q[3] === 15)[0] === 'pedra', `vez do adversário (${v}): símbolo dele em cima e o seu embaixo`, B); await shot('bot_' + v);
    if (v === 'nuvem') { await ev(() => { ninjaStrike.turnIndex = 0; ninjaStrike.startTurn(); }); await p.waitForTimeout(3200); B = await badges(); ok(B.find(q => q[3] === 19)[0] === 'pedra' && B.find(q => q[3] === 15)[0] === v, 'sua vez: os dois se invertem', B); await shot('jogador'); }
    if (v !== 'folha') { await ev(() => { const g = ninjaStrike, c = g.chars[1]; c.damage(1e5); g.phase = 'resolve'; g.resolveT = 0; }); await until(() => ninjaStrike.chars[1].grave && ninjaStrike.chars[1].grave.t > 1.2); await p.waitForTimeout(300); await shot('lapide_' + v); }
  }
  ok(!errs.length, 'sem erros na página', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
