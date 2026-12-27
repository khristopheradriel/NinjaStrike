/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/turno_adversario.e2e.js       (SHOTS=pasta salva capturas)
   Confere: cartões invertidos na vez do adversário, selos de mão do bot (ataques 4–9 e jutsus) e o
   redemoinho de Chakra da FÚRIA no jogador e no bot.                                               */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/ta_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class MissionsUI {', 'window._X={Config,AIController};\nclass MissionsUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(250); await p.click('[data-b=male]'); await p.fill('#c-name', 'Liyn'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, L = () => g.ui.roster.slots(u).find(Boolean); g.ui.roster.progress(u, L().id, { tutorialCompleted: true, villageId: 'folha', missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'] }); g.selectCharacter(L()); g.hubId = 'academia'; g.startArena(); });
  await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.phase === 'aim');

  // entrega a vez para alguém, com a IA parada, para olhar cada estado com calma
  const turn = async i => { await ev(i => { const g = ninjaStrike; g.ai.begin = () => { g.ai.state = 'idle'; }; g.turnIndex = i; g.startTurn(); g._cur.energy = 240; }, i); await until(() => ninjaStrike.phase === 'aim'); await p.waitForTimeout(700); };
  const cards = () => ev(() => { const g = ninjaStrike, o = g.hud.cardOrder(), B = id => { const b = g.buttons.filter(x => x.id === id).pop(); return b && [b.w, b.h]; }; return { big: o.big === g.player ? 'eu' : 'ele', small: o.small === g.player ? 'eu' : 'ele', me: B('cam:me'), foe: B('cam:foe') }; });
  await turn(0); let C = await cards(); ok(C.big === 'eu' && C.small === 'ele' && C.me[0] === 80 && C.foe[0] === 256, 'na vez do jogador: jogador no cartão grande', C); await p.waitForTimeout(1500); await shot('vez_jogador');
  await turn(1); C = await cards(); ok(C.big === 'ele' && C.small === 'eu' && C.foe[0] === 80 && C.me[0] === 256, 'na vez do adversário os cartões se invertem', C); await p.waitForTimeout(1500); await shot('vez_adversario');

  // selos de mão do bot
  const seal = await ev(() => { const g = ninjaStrike, f = g._cur, o = {}; for (const a of _X.Config.ATTACKS) { f.energy = 240; f.mods.clear(); f.stack = {}; f.paid = {}; g.seals = null; g.toggleAttack(a.id); o[a.id] = !!g.seals && g.seals.who === f; } return o; });
  ok(Object.entries(seal).every(([k, v]) => v === (+k[1] > 3)), 'bot mostra o selo nos ataques 4 a 9 (e não no 1, 2 e 3)', seal); await p.waitForTimeout(350); await shot('selo_bot');
  await turn(1); ok(await ev(() => { const g = ninjaStrike, f = g._cur; f.jutsu = { f: 'shunshin', r: 'clone_jutsu' }; g.toggleSpecial('f'); return f.special === 'smoke' && g.seals && g.seals.who === f; }), 'bot mostra o selo no Shunshin');
  await turn(1); await ev(() => ninjaStrike.toggleSpecial('r')); await until(() => ninjaStrike.tp && ninjaStrike.tp.t > -0.45);
  const V = await ev(() => { const g = ninjaStrike, f = g.chars[1]; return { s: !!g.seals && g.seals.who === f, dx: Math.abs(g.cam.x + g.viewW / 2 - f.x), vw: g.viewW }; }); ok(V.s && V.dx < V.vw / 2, 'bot mostra o selo no Jutsu de Clone, com a câmera ainda nele', V); await shot('selo_clone_bot');
  await until(() => ninjaStrike.tp && ninjaStrike.tp.step >= 3); ok(await ev(() => { const g = ninjaStrike, t = g.camHold; return t === g.player && Math.abs(g.cam.x - Math.max(0, Math.min(g.terrain.W - g.viewW + 80, t.x - g.viewW / 2))) < 90; }), 'depois da fumaça a câmera já está no jogador');

  await until(() => !ninjaStrike.tp);

  // a IA sorteia de 4 a 9
  const picks = await ev(() => { const g = ninjaStrike, f = g.chars[1], n = {}; g.clones = []; g._cur = f; g.phase = 'aim'; const A = new _X.AIController(g); A.me = f; A.foe = g.player; f.jutsu = {}; f.items = [];
    for (let i = 0; i < 3000; i++) { f.hp = i % 2 ? f.maxHp : f.maxHp * 0.3; f.fury = i % 3 ? 0 : 100; f.energy = 240; f.special = null; f.powOn = false; f.mods.clear(); f.stack = {}; f.paid = {}; A.chooseWeapon(); for (const m of f.mods) n[m] = (n[m] || 0) + 1; }
    f.hp = f.maxHp; f.mods.clear(); f.powOn = false; return n; });
  ok(['a4', 'a5', 'a6', 'a7', 'a8', 'a9'].every(a => picks[a] > 5), 'a IA usa todos os ataques de 4 a 9', picks); console.log(JSON.stringify(picks));

  // FÚRIA
  for (const [i, n] of [[0, 'jogador'], [1, 'bot']]) {
    await turn(i); await ev(() => { const g = ninjaStrike; g._cur.fury = 100; g._cur.furyOpen = true; g.togglePow(); }); await p.waitForTimeout(500); if (SHOTS) console.log(n, await ev(() => { const g = ninjaStrike, d = g.scale; return [(g._cur.x - g.cam.x) * d | 0, (g._cur.y - g.cam.y) * d | 0].join(); }));
    ok(await ev(() => ninjaStrike._cur.auraK === 1), `redemoinho de Chakra ao ativar a FÚRIA (${n})`); await shot('furia_' + n); await p.waitForTimeout(1900); await shot('furia_calma_' + n);
    await ev(() => { const g = ninjaStrike; g._cur.angle = g._cur.angleAcc = 60; g.charging = true; g._cur.power = 55; g.release(); }); 
    ok(await until(i ? () => !ninjaStrike.chars[1].auraK : () => !ninjaStrike.chars[0].auraK, 5000).then(() => 1, () => 0), `some depois do disparo (${n})`); await until(() => ninjaStrike.phase === 'aim' || ninjaStrike.phase === 'over');
  }
  const ms = await ev(() => { const g = ninjaStrike, c = g.chars[0]; c.auraK = 1; c.auraT = 0.3; const t = performance.now(); for (let i = 0; i < 100; i++) { g.drawFuryAura(g.ctx, c, false); g.drawFuryAura(g.ctx, c, true); } return (performance.now() - t) / 100; });
  ok(ms < 3, `desenho leve (${ms.toFixed(2)} ms por quadro)`);
  ok(await ev(() => { const g = ninjaStrike; g.finish(g.chars[1]); return g.hud.cardOrder().big === g.player; }), 'no fim da partida o jogador volta ao cartão grande');
  ok(!errs.length, 'sem erros na página', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
