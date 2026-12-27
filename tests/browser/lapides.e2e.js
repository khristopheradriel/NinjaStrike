/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/lapides.e2e.js                 (SHOTS=pasta salva capturas)
   Confere: vila sorteada para os bots, retrato com o fundo da vila, lápide da vila do derrotado
   (golpe, queda do mapa e jogador), e que treinos não criam lápide.                               */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/lp_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class MissionsUI {', 'window._X={Config,Tombstone,ValeBots,VillageCatalog,CardDraw};\nclass MissionsUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(250); await p.click('[data-b=female]'); await p.fill('#c-name', 'Lua'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, L = () => g.ui.roster.slots(u).find(Boolean); g.ui.roster.progress(u, L().id, { tutorialCompleted: true, villageId: 'folha', xp: 650, gold: 100, missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'] }); g.selectCharacter(L()); g.hubId = 'academia'; });

  // ---- vilas dos bots ----
  const V = await ev(() => { const n = {}, ids = _X.VillageCatalog.ids(); for (let i = 0; i < 1000; i++) { const v = _X.ValeBots.roll(ninjaStrike).village; n[v] = (n[v] || 0) + 1; } return { n, ids, velho: _X.ValeBots.upgrade({ body: 'male', gear: true, name: 'Ryo' }).village, arena: ninjaStrike.rollBot().village }; });
  ok(V.ids.every(id => V.n[id] > 130) && Object.keys(V.n).length === 5, 'cada bot do Vale sorteia uma das 5 vilas', V.n); ok(V.ids.includes(V.velho) && V.ids.includes(V.arena), 'bots salvos sem vila e os da Arena também têm a sua');

  const duel = async (village, rank = 'chuunin') => { await ev(([village, rank]) => { const B = _X.ValeBots; let x; do x = B.roll(ninjaStrike); while (x.rank !== rank); ninjaStrike.startValeDuel({ ...x, village }); }, [village, rank]);
    await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ['aim', 'banner'].includes(ninjaStrike.phase) && !ninjaStrike.cards); await ev(() => { ninjaStrike.ai.begin = () => { ninjaStrike.ai.state = 'idle'; }; }); };
  const turn = async i => { await ev(i => { ninjaStrike.turnIndex = i; ninjaStrike.startTurn(); }, i); await p.waitForTimeout(3200); };
  const kill = i => ev(i => { const g = ninjaStrike, c = g.chars[i]; c.damage(1e5); g.lastBoom = { x: c.x, y: c.y - 30 }; g.phase = 'resolve'; g.resolveT = 0; }, i);
  const landed = () => until(() => ninjaStrike.chars.some(c => c.grave && c.grave.t > 1)), cards = () => until(() => ninjaStrike.cards && ninjaStrike.cards.t > 0.3);

  for (const v of V.ids) {
    await duel(v); const S = await ev(() => ninjaStrike.chars.map(c => c.village)); ok(S[0] === 'folha' && S[1] === v, `duelo contra ninja da vila ${v}`, S);
    if (SHOTS) { await turn(1); await shot(`vez_bot_${v}`); if (v === 'areia') { await turn(0); await shot('vez_jogador'); } }
    if (v === 'nuvem') { await ev(() => { const g = ninjaStrike, c = g.chars[1], T = g.terrain; for (let y = T.surfaceTop(c.x) - 20; y < T.H + 60; y += 40) T.carve(c.x, y, 60); g.phase = 'resolve'; g.resolveT = 0; }); }   // cai do mapa
    else await kill(1);
    await landed(); await p.waitForTimeout(500); await shot(`lapide_${v}`);
    const G = await ev(() => { const g = ninjaStrike, c = g.chars[1]; return { v: c.grave.village, hide: c.hideK, out: c.fellOut, me: !!g.player.grave, firme: g.terrain.surfaceTop(c.grave.x) - c.grave.y, x: c.grave.x, won: g.winner === g.player || !g.winner }; });
    ok(G.v === v && !G.hide && !G.me && Math.abs(G.firme) < 14 && (v !== 'nuvem' || G.out), `o derrotado vira a lápide da vila ${v}, no chão firme${v === 'nuvem' ? ' (caiu do mapa)' : ''}`, G);
    await cards(); const F = await ev(() => ({ ...ninjaStrike.cards.foe })); ok(F.won && F.rank === 'chuunin', 'o baralho segue o adversário vencido', F); if (v === 'pedra') await shot('cartas');
  }
  await duel('pedra', 'kage'); await kill(0); await landed(); await p.waitForTimeout(500); await shot('jogador');
  const J = await ev(() => [ninjaStrike.player.grave.village, !!ninjaStrike.chars[1].grave]); ok(J[0] === 'folha' && !J[1], 'quando o jogador perde, a lápide é a da vila dele', J); await cards(); ok(await ev(() => !ninjaStrike.cards.foe.won), 'derrota: baralho básico');
  await ev(() => { ninjaStrike.hubId = 'academia'; ninjaStrike.startArena(); }); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.phase === 'aim' && !ninjaStrike.cards);
  ok(await ev(() => ninjaStrike.chars.every(c => !c.grave && c.hideK !== 0 && c.village)), 'nova luta começa sem lápides'); await ev(() => { ninjaStrike.ai.begin = () => { ninjaStrike.ai.state = 'idle'; }; }); await kill(1); await landed(); await p.waitForTimeout(500); await shot('arena'); ok(true, 'Arena de Treino também tem lápide');
  await ev(() => ninjaStrike.startTraining('tutorial4')); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.tutorial, 60000); await ev(() => { ninjaStrike.chars[0].hp = 0; }); await p.waitForTimeout(1500); ok(await ev(() => ninjaStrike.chars.every(c => !c.grave)), 'treinos não têm derrota nem lápide');
  ok(!errs.length, 'sem erros na página', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
