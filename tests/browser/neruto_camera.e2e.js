/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/neruto_camera.e2e.js            (SHOTS=pasta salva capturas)
   Confere o Neruto de óculos (Academia, batalha, retrato e mão), o clone falho, a câmera do TAB, o vento, a Fúria dos ataques
   múltiplos, a fumaça no clone, o fim das batalhas de missão (sem lápide e sem pulo) e os itens apagados da loja. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/nc_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={AIController,Config,Shop,Gear,BotFactory,Projectile,MissionManager,Character,SwapSmoke,HeldWeapon,Coin,COIN,Stats,BUF,HairCatalog,ItemTip};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: 'folha', xp: 380, gold: 900, missions: ['tutorial2', 'tutorial3', 'tutorial4'], jutsus: ['shunshin'], jutsuEquip: { f: 'shunshin' } }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  await ev(() => { const g = ninjaStrike, G = _X.Gear; g.saveCharacter(G.give(g.selected, ['kunai', 'roupa_ninja'], { equip: true })); g.saveCharacter({ gold: 200, missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'], jutsus: ['shunshin', 'clone_jutsu'], jutsuEquip: { f: 'shunshin', r: 'clone_jutsu' } }); });

  // ---- loja: o que não dá para comprar fica quase apagado ----
  await ev(() => ninjaStrike.shop.show()); await p.waitForTimeout(700);
  const shop = await ev(() => { const u = ninjaStrike.shop, L = u.L, out = { bad: [], off: 0, on: 0 }; for (const b of L.querySelectorAll('.eq-cell[data-key]')) { const e = u.list().find(x => x.key === b.dataset.key), can = !_X.Shop.owned(u.ch, e) && u.ch.gold >= e.price, off = b.classList.contains('off'); out[off ? 'off' : 'on']++; if (can === off) out.bad.push(e.key); } return out; });
  ok(!shop.bad.length && shop.off > 0 && shop.on > 0, `loja: só o que dá para comprar aparece aceso (${shop.on} acesos, ${shop.off} apagados)`, shop); await shot('loja'); await ev(() => ninjaStrike.shop.close());

  // ---- Academia ----
  await ev(() => ninjaStrike.enterVillage('academia')); await until(() => !nsLoading.active && ninjaStrike.hubId === 'academia' && ninjaStrike.village && ninjaStrike.village.loaded && (ninjaStrike.assets.mentors || {}).neruto); await p.waitForTimeout(600); await shot('academia');

  // ---- batalha: Neruto com a mão, a escala e o retrato dos outros ninjas ----
  await ev(() => ninjaStrike.startMission ? ninjaStrike.startMission('neruto1', { hub: 'academia' }) : 0); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.chars[1] && ninjaStrike.chars[1].npc === 'neruto');
  await ev(() => { ninjaStrike.ai.begin = () => { ninjaStrike.ai.state = 'idle'; }; ninjaStrike.ai.update = () => {}; }); await p.waitForTimeout(600); await shot('fala');
  await ev(() => { const g = ninjaStrike; g.talk = null; g.turnIndex = 1; g.startTurn(); g._cur = g.chars[1]; }); await p.waitForTimeout(1600); await shot('batalha');
  const N = await ev(() => { const g = ninjaStrike, n = g.chars[1], a = n.sprite, b = g.player.sprite, near = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1]) < 0.01; const f = n.faceImg(), d = f.getContext('2d').getImageData(0, 0, 320, 320).data; let row = 0, low = 0; for (let x = 0; x < 320; x++) if (d[(318 * 320 + x) * 4 + 3] > 200) low++;
    return { palm: near(a.palm, b.palm), muz: near(a.muzzle, b.muzzle), fing: a.fingers.length === b.fingers.length, grip: !!a.grip, walk: a.walkFrames, low, miss: g.assets.missing.filter(x => /neruto/.test(x)) }; });
  ok(N.palm && N.muz && N.fing && !N.grip && N.walk === 4 && !N.miss.length, 'Neruto usa a mesma mão dos outros ninjas (qualquer arma encaixa)', N); ok(N.low > 60, 'retrato do Neruto preenche o quadro até embaixo', N.low);

  // ---- TAB ----
  const tab = await ev(async () => { const g = ninjaStrike, out = []; g.phase = 'aim'; g.camFree = null; const who = () => g.camFree ? g.chars.indexOf(g.camFree.ch) : 'vez'; for (let i = 0; i < 4; i++) { g.onKey('Tab'); out.push(who()); } const o2 = [];
    const C = g.chars, extra = [0, 1].map(i => Object.assign(Object.create(Object.getPrototypeOf(C[0])), C[0], { name: 'X' + i, x: 500 + i * 100, isPlayer: false })); g.chars = [C[0], extra[0], C[1], extra[1]]; g.order = [C[1], extra[1], C[0], extra[0]]; g._cur = C[1]; g.camFree = null; const nm = () => g.camFree ? g.camFree.ch.name : 'vez';
    for (let i = 0; i < 5; i++) { g.onKey('Tab'); o2.push(nm()); } g.chars = C; g.order = C.slice(); g.camFree = null; return { out, o2 }; });
  ok(JSON.stringify(tab.out) === '[0,"vez",0,"vez"]' && tab.o2.join() === 'X1,Teste,X0,vez,X1', 'TAB percorre todos na ordem de quem joga a seguir e volta ao início', tab);
  await p.keyboard.press('Tab'); await p.waitForTimeout(1200); ok(await ev(() => { const g = ninjaStrike; return Math.abs(g.cam.x + g.viewW / 2 - g.player.x) < g.viewW * 0.5 && g.camFree && g.camFree.ch === g.player; }), 'a tecla TAB leva a câmera até o outro ninja'); await ev(() => { ninjaStrike.camFree = null; });

  // ---- vento ----
  const wind = await ev(async () => { const g = ninjaStrike, H = g.hud, run = async w => { g.wind = g.windShown = w; await new Promise(r => setTimeout(r, 250)); const a = H.windPh, r0 = H.windRun, t = g.time; await new Promise(r => setTimeout(r, 500)); return [(H.windPh - a) / (g.time - t), (H.windRun - r0) / (g.time - t)]; }; const o = {}; for (const w of [0, 1, 4, -9]) o[w] = await run(w); let drawn = 0; const k = H.kunai; H.kunai = function (...a) { drawn++; return k.apply(this, a); }; g.wind = g.windShown = 0; g.windPrev = null; await new Promise(r => setTimeout(r, 200)); delete H.kunai; o.drawn = drawn; return o; });
  ok(wind[0][0] === 0 && wind[0][1] === 0 && wind.drawn > 0, 'vento 0.0: a kunai aparece parada', wind); ok(wind[1][0] > 0 && wind[4][0] > wind[1][0] * 3 && wind[-9][0] > wind[4][0] * 1.8 && wind[-9][1] > wind[4][1], 'quanto mais vento, mais rápida a animação', wind);

  // ---- Fúria de quem recebe ----
  const fury = await ev(() => { const g = ninjaStrike, c = g.player, o = {}; const plan = m => { c.mods.clear(); c.stack = {}; c.maxPick = null; for (const k of m) c.mods.add('a' + k); const P = g.shotPlan(c); c.mods.clear(); return P.volleys * (P.triple ? 3 : 1) * P.mul * P.furyK; };
    for (const k of ['123', '12', '23', '13', '2', '1', '3', '']) o[k || 'normal'] = plan(k); c.mods.clear(); c.mods.add('a4').add('a6'); c.stack = { a4: 2, a6: 1 }; const P = g.shotPlan(c); o.infusao = P.mul * P.furyK; c.mods.clear(); c.stack = {}; const e = g.chars[1]; e.fury = 0; const hp = e.hp; e.damage(100, 2); o.real = e.fury; e.hp = hp; e.fury = 0; return o; });
  const L = ['123', '12', '23', '13', '2', '1', '3', 'infusao', 'normal'].map(k => fury[k]); ok(L.every((v, i) => !i || v < L[i - 1]) && L[0] / L[6] < 1.3 && Math.abs(fury.real - 24) < 0.01, 'Fúria do alvo: 1+2+3 > 1+2 > 2+3 > 1+3 > 2 > 1 > 3 > infusão > normal, com pouca diferença', fury);

  // ---- Bomba de Fumaça no clone: aparece, mas não protege ----
  const veil = await ev(async () => { const g = ninjaStrike, P = _X.Projectile, c = g.player; g.phase = 'aim'; c.veil = { turns: 3, max: 3, evade: 1, t: 0 }; const T = g.terrain, x = c.x + 260; let pop = 0, same = 0; const hp = c.hp, carve = T.carve; T.carve = () => [];
    for (let i = 0; i < 20; i++) { const k = g.makeClone(c, x, T.surfaceTop(x)); k.hideK = 1; g.clones = [k]; same += k.veil === c.veil; const q = new P(k.x, k.y - 30, 0, 0, 'simple', g.chars[1]); g.explode(k.x, k.y - 30, q, k); pop += !g.clones.length; }
    const q = new P(c.x, c.y - 30, 0, 0, 'simple', g.chars[1]); for (let i = 0; i < 10; i++) g.explode(c.x, c.y - 30, q, c); T.carve = carve; const r = { pop, same, safe: c.hp === hp }; c.veil = null; g.clones = []; return r; });
  ok(veil.same === 20 && veil.pop === 20 && veil.safe, 'a cortina aparece no clone sem esquiva (0%); no ninja a esquiva vale', veil);

  // ---- clone falho ----
  const cf = await ev(() => { const g = ninjaStrike, I = g.assets.nerutoClone, d = I.getContext('2d').getImageData(0, 0, I.width, I.height).data; let semi = 0, full = 0, dark = 0, lum = 0; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a === 255) { full++; const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; lum += l; if (l < 45) dark++; } else if (a > 60) semi++; }
    const k = g.makeFailedClone(g.chars[1], g.chars[1].x - 170, g.chars[1].y); k.hideK = 1; g.clones = [k]; return { semi: semi / full, dark: dark / full, lum: lum / full, shade: !!I.shade }; });
  ok(cf.semi < 0.03 && cf.dark > 0.02 && cf.lum > 150 && cf.shade, 'clone falho esbranquiçado e opaco, com sombra colada no chão', cf); await p.waitForTimeout(500); await shot('clone_falho'); await ev(() => { ninjaStrike.clones = []; });

  // ---- fim da batalha de missão ----
  await ev(() => { const g = ninjaStrike, e = g.chars[1]; g.turnIndex = 0; g.startTurn(); e.damage(1e5); g.phase = 'resolve'; g.resolveT = 0; }); await until(() => ninjaStrike.phase === 'over', 15000); await p.waitForTimeout(1500);
  const end = await ev(async () => { const g = ninjaStrike, e = g.chars[1], w = g.player, foe = g.focusFoe(), y0 = w.breath().sy; const s = []; for (let i = 0; i < 20; i++) { s.push(w.breath().sy); await new Promise(r => setTimeout(r, 20)); } return { grave: !!e.grave, hide: e.hideK ?? 1, hp: e.hp, shown: e.shownHp, card: foe === e, still: Math.max(...s) - Math.min(...s), held: w.heldA, eq: w.equipped, jump: !!w.celebrate }; });
  ok(!end.grave && end.hide === 1 && end.hp === 0 && end.shown === 0 && end.card, 'missão: sem lápide, o derrotado fica caído e o cartão mostra o HP em zero', end); ok(end.still < 1e-6 && end.held === 1 && end.eq === 'kunai' && !end.jump, 'o vencedor fica parado, sem pulo, com a arma na mão', end); await shot('vitoria');

  // ---- 2º treino: ordem dos slots e pergaminho abaixo do vento ----
  await ev(() => { const g = ninjaStrike; g.talk = null; g.cards = null; g.startTraining('tutorial2'); }); await until(() => !nsLoading.active && ninjaStrike.tutorial && ninjaStrike.tutorial.STEPS.length === 5 && ninjaStrike.mode === 'play', 60000);
  const tut = await ev(async () => { const g = ninjaStrike, t = g.tutorial, S = t.STEPS[3], src = t.constructor.toString(); g.wind = g.windShown = 2.6; g.windPrev = -1.2; t.i = 3; t.lines = []; t.line = null; t.next(true); t.say(S.say); let y = null; const H = g.hud, P = H.parchment; H.parchment = function (c, x, yy, w, h, ...r) { if (w > 200 && h === 92) y = yy; return P.call(this, c, x, yy, w, h, ...r); }; await new Promise(r => setTimeout(r, 400)); delete H.parchment;
    return { title: S.title, say: S.say, keys: JSON.stringify(S.keys), one: /O slot 1 \(Ataque 2x\) dá dois arremessos extras e o slot 3 \(Ataque 1x\) dá um/.test(src), y, bot: H.windBot }; });
  ok(tut.one && tut.title === 'Combinação 2 + 3' && tut.keys === '[["2"],"+",["3"]]' && tut.say.indexOf('slot 2') < tut.say.indexOf('slot 3'), 'treino: slot 1 antes do 3 e slot 2 antes do 3', tut); ok(tut.y - 8 > tut.bot, 'pergaminho do passo fica abaixo do vento e do histórico', tut); await shot('treino');
  ok(!errs.length, 'sem erros no console', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
