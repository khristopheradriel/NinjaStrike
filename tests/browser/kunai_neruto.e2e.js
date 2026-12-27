/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/kunai_neruto.e2e.js            (SHOTS=pasta salva capturas)
   Confere a Kunai (arte, catálogo, arremesso, Tiro Triplo e Fúria) e o Desafio do Neruto na Academia Ninja
   (liberação, falas, arma na mão, clone falho em ~70% das vezes, selos, recompensa e cartas).            */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/kn_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class MissionsUI {', 'window._X={Config,Shop,Gear,BotFactory,Projectile,MissionManager,Character};\nclass MissionsUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: 'folha', xp: 380, gold: 900, missions: ['tutorial2', 'tutorial3', 'tutorial4'], jutsus: ['shunshin'], jutsuEquip: { f: 'shunshin' } }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  // ---- Kunai: arte e catálogo ----
  const art = await ev(() => { const F = _X.Projectile.sheets.kunai, A = ninjaStrike.assets;
    const mid = F.map((f, i) => { const W = f.width, H = f.height, d = f.getContext('2d').getImageData(0, 0, W, H).data, a = Math.PI / 2 + i * Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a); let u0 = 1e9, u1 = -1e9;   // meio da lâmina ao longo do eixo dela (45° por quadro)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 225) { const q = x - W / 2, w = y - H / 2; if (Math.abs(q * uy - w * ux) > 6) continue; const u = q * ux + w * uy; u0 = Math.min(u0, u); u1 = Math.max(u1, u); } return [(u0 + u1) / 2 / H, (u1 - u0) / H, d[3]]; });
    return { n: F.length, mid, thumb: !!A.itemImg.kunai, missing: A.missing.filter(m => /kunai/.test(m)), icon: /^data:image/.test(_X.Gear.iconURL('kunai', 'male')) }; });
  ok(art.n === 8 && art.thumb && art.icon && !art.missing.length, 'folha com 8 quadros e miniatura carregadas', art);
  ok(art.mid.every(([m, len, a]) => Math.abs(m) < 0.012 && Math.abs(len - 0.8) < 0.03 && a === 0), 'todos os quadros giram em torno do mesmo ponto, com fundo transparente', art.mid);
  const cat = await ev(() => { const s = ninjaStrike.selected, e = _X.Shop.catalog(s).find(x => x.id === 'kunai'), B = _X.BotFactory; let n = 0; for (let i = 0; i < 400; i++) if (B.roll('gakusei').weaponId === 'kunai') n++; return { e, n }; });
  ok(cat.e && cat.e.tab === 'weapon' && cat.e.price > 0, 'Kunai à venda no Mercado, em Armas', cat); ok(cat.n > 100 && cat.n < 300, `bots sorteiam a Kunai (${cat.n} de 400)`, cat);
  await ev(() => { const g = ninjaStrike, G = _X.Gear; g.saveCharacter(G.give(g.selected, ['kunai'], { equip: true })); });
  ok(await ev(() => _X.Gear.weaponOf(ninjaStrike.selected) === 'kunai'), 'Kunai equipada pela Mochila');
  if (SHOTS) { await ev(() => ninjaStrike.onButton('v-bag')); await p.waitForTimeout(900); await shot('mochila'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); await ev(() => ninjaStrike.openShop()); await p.waitForTimeout(900); await shot('mercado'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }

  // ---- Neruto só aparece depois do Jutsu de Clone ----
  const academy = async () => { await ev(() => ninjaStrike.enterVillage('academia')); await until(() => !nsLoading.active && ninjaStrike.hubId === 'academia' && ninjaStrike.village && ninjaStrike.village.loaded && (ninjaStrike.assets.mentors || {}).neruto); await p.waitForTimeout(400); };
  await academy();
  const npc = () => ev(() => { const V = ninjaStrike.village, n = V.npcs().find(n => n.id === 'neruto'); return { on: !!n, mark: !!n && V.npcHasMission(n), st: _X.MissionManager.status(ninjaStrike.selected, 'neruto1') }; });
  let N = await npc(); ok(!N.on && N.st === 'locked', 'antes do Jutsu de Clone: sem Neruto e missão bloqueada', N);
  await ev(() => ninjaStrike.saveCharacter({ missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'], jutsus: ['shunshin', 'clone_jutsu'], jutsuEquip: { f: 'shunshin', r: 'clone_jutsu' } })); await p.waitForTimeout(300);
  N = await npc(); ok(N.on && N.mark && N.st === 'open', 'depois do Jutsu de Clone: Neruto na Academia com "!"', N); await shot('academia');
  if (SHOTS) { await ev(() => ninjaStrike.openMissions()); await p.waitForTimeout(500); await shot('missoes'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); }

  // ---- começo da luta: falas e o jogo parado ----
  await p.keyboard.press('Enter'); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.match.id === 'neruto1');
  const F = await ev(() => { const g = ninjaStrike, f = g.chars[1]; return { name: f.name, w: f.equipped, npc: f.npc, own: !!f.sprite.grip, items: f.items.filter(Boolean).map(x => x.id), j: f.jutsu, hub: g.match.hub, yard: !!g.terrain.scene, wear: f.look.outfit + ',' + f.look.wear, face: !!f.faceImg(), rank: f.rank, hp: f.maxHp }; });
  ok(F.name === 'Neruto' && F.w === 'kunai' && F.own && F.face && F.yard && F.hub === 'academia', 'Neruto luta no pátio da Academia com a própria arte e a Kunai', F);
  ok(/neruto_outfit/.test(F.wear) && /neruto_goggles/.test(F.wear) && F.j.f === 'shunshin' && F.j.r === 'clone_jutsu' && F.items.includes('bomba_fumaca'), 'roupa, óculos, Shunshin, Jutsu de Clone e Bomba de Fumaça', F);
  await until(() => ninjaStrike.talk && ninjaStrike.talk.line && ninjaStrike.talk.typed > 60); await p.waitForTimeout(900); await shot('antes');
  const T0 = await ev(() => ({ t: ninjaStrike.timer, ph: ninjaStrike.phase, act: ninjaStrike.canAct() || ninjaStrike.canAimIdle(), n: ninjaStrike.turnNo })); await p.waitForTimeout(700);
  ok(await ev(a => ninjaStrike.timer === a.t && ninjaStrike.phase === 'banner' && a.ph === 'banner' && !a.act && ninjaStrike.turnNo === 1, T0), 'a luta espera a conversa', T0);
  const talk = async () => { const L = []; for (let k = 0; k < 60 && await ev(() => !!ninjaStrike.talk); k++) { const l = await ev(() => ninjaStrike.talk && ninjaStrike.talk.line && ninjaStrike.talk.line.text); if (l && !L.includes(l)) L.push(l); await p.keyboard.press('Enter'); await p.waitForTimeout(90); } return L; };
  let L = await talk(); ok(L.length === 4 && /Teste/.test(L[0]) && L.some(l => /Kunai/.test(l)), 'desafio com 4 falas, citando o jogador e a Kunai', L);
  await until(() => ninjaStrike.phase === 'aim'); await shot('luta');

  // ---- arremessos: simulação controlada com cada arma ----
  const fire = (w, mode) => ev(async ({ w, mode }) => { const g = ninjaStrike, f = g.frame; g.frame = () => {}; const c = g.player, e = g.chars[1]; g.clones = []; g.wind = 0; e.hp = e.maxHp = 1e6; c.hp = c.maxHp; e.veil = c.veil = null; e.x = g.terrain.W - 60; c.x = 200; g.turnIndex = 0; g.startTurn(); g.timer = 1e9; g.wind = 0;
    for (let i = 0; i < 90; i++) g.update(1 / 60); c.equipped = w; c.facing = 1; c.angle = c.angleAcc = 45; c.furyOpen = true; c.unlockedAtk = null; c.fury = mode === 'pow' ? 100 : 0;
    if (mode === 'triple') g.toggleAttack('a2'); if (mode === 'pow') g.togglePow(); const plan = g.shotPlan(c), name = g.shotName(plan, c); c.dmgK = 1; g.charging = true; c.power = 55; g.terrain.carve = () => []; g.release();
    const boom = [], ex = g.particles.explosion; g.particles.explosion = function (x, y, r, ...a) { boom.push([Math.round(x), Math.round(y), r]); return ex.call(this, x, y, r, ...a); };
    const path = []; let n = 0, frames = new Set(), dm = null; for (let i = 0; i < 1500 && g.phase === 'flying'; i++) { g.update(1 / 60); n = Math.max(n, g.projectiles.length); if (g.projectiles[0]) { const q = g.projectiles[Math.floor(g.projectiles.length / 2)]; path.push([Math.round(q.x), Math.round(q.y)]); frames.add(q.frame % 8); if (!dm || g.projectiles.length > dm.length) dm = g.projectiles.map(z => z.w.dmg * (z.dmgMul || 1)); } }
    g.particles.explosion = ex; delete g.terrain.carve; c.x = 200; c.hp = c.maxHp; await new Promise(r => requestAnimationFrame(r)); delete g.frame; requestAnimationFrame(t => g.frame(t)); return { n, boom, path, frames: frames.size, name, dm }; }, { w, mode });
  const s1 = await fire('shuriken'), k1 = await fire('kunai'), s3 = await fire('shuriken', 'triple'), k3 = await fire('kunai', 'triple'), sF = await fire('shuriken', 'pow'), kF = await fire('kunai', 'pow');
  ok(k1.n === 1 && JSON.stringify(k1.path) === JSON.stringify(s1.path) && k1.path.length > 40, 'a Kunai segue a mesma parábola da Shuriken', [k1.path.slice(0, 4), s1.path.slice(0, 4)]);
  ok(k1.frames === 8 && /^Kunai/.test(k1.name) && /^Shuriken/.test(s1.name), 'passa pelos 8 quadros e mostra o nome da arma', [k1.frames, k1.name, s1.name]);
  ok(k3.n === 3 && k3.boom.length === 3 && k3.boom.every(x => x[2] === s1.boom[0][2]) && JSON.stringify(k3.boom) === JSON.stringify(s3.boom), 'Tiro Triplo: 3 Kunais com a explosão padrão da Shuriken', [k3.boom, s3.boom]);
  ok(kF.n === 3 && kF.boom.length === 3 && kF.boom.every(x => x[2] === sF.boom[0][2]) && sF.boom.length === 1 && sF.boom[0][2] > s1.boom[0][2] * 2, 'Fúria: 3 Kunais, cada uma com a explosão da Shuriken da Fúria', [kF.boom, sF.boom]);
  const sum = kF.dm.reduce((a, x) => a + x, 0) / sF.dm[0]; ok(sum > 1 && sum < 1.35, `dano total da Fúria equilibrado (${Math.round(sum * 100)}% da Shuriken)`, kF.dm);
  if (SHOTS) for (const m of ['triple', 'pow']) {
    await ev(m => { const g = ninjaStrike, c = g.player, e = g.chars[1]; g.wind = 0; e.x = 1500; c.x = 260; c.hp = c.maxHp; g.turnIndex = 0; g.startTurn(); c.equipped = 'kunai'; c.facing = 1; c.angle = c.angleAcc = 45; c.furyOpen = true; c.unlockedAtk = null; c.fury = 100; }, m);
    await until(() => ninjaStrike.phase === 'aim'); await ev(m => { const g = ninjaStrike; g.bannerT = 9; if (m === 'pow') g.togglePow(); else g.toggleAttack('a2'); }, m); await p.waitForTimeout(900); await shot(m + '_mao');
    await ev(() => { const g = ninjaStrike; g.charging = true; g.player.power = 62; g.release(); }); await until(() => ninjaStrike.projectiles.length === 3); await p.waitForTimeout(450); await shot(m + '_voo'); await until(() => ninjaStrike.phase === 'resolve'); await p.waitForTimeout(60); await shot(m + '_boom');
  }

  const start = again => ev(a => ninjaStrike.startMission('neruto1', a), again).then(() => until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.talk && ninjaStrike.phase === 'banner'));
  await start(true); await talk(); await until(() => ninjaStrike.phase === 'aim');   // campo novo, sem as crateras

  // ---- IA do Neruto: clone falho ~70%, selos, itens e Shunshin ----
  const C = await ev(async () => { const g = ninjaStrike, f = g.chars[1], c = g.player; g.frame = () => {}; let bad = 0, seals = 0, hid = 0, N = 300; const it = _X.Gear.item('clone_jutsu');
    for (let i = 0; i < N; i++) { g.clones = []; g.tp = null; g.smokes = []; f.energy = f.maxEnergy = f.maxEnergy0; g._cur = f; g.phase = 'aim'; g.seals = null; g.castClone(f, it, 0); if (g.seals && g.seals.who === f && g.seals.seq.length === 4) seals++; const k = g.tp.clone; if (k.failed) { bad++; if (k.hidden) hid++; } g.tp = null; f.hideK = 1; }
    let mine = 0; for (let i = 0; i < 60; i++) { g.clones = []; g._cur = c; g.castClone(c, it, 0); if (g.tp.clone.failed) mine++; g.tp = null; c.hideK = 1; }
    f.energy = f.maxEnergy = f.maxEnergy0; g._cur = f; g.phase = 'aim'; g.seals = null; f.special = null; g.toggleSpecial('f'); const tp = g.seals && g.seals.who === f && g.seals.seq.length === 1; f.special = null; g.seals = null; f.unlockedAtk = null; f.energy = 240; g.toggleAttack('a4'); const atk = !!g.seals && g.seals.who === f;
    g.clones = []; g.camHold = null; g.lastShot = null; await new Promise(r => requestAnimationFrame(r)); delete g.frame; requestAnimationFrame(t => g.frame(t)); return { bad: bad / N, seals: seals / N, hid, mine, tp, atk }; });
  ok(C.bad > 0.6 && C.bad < 0.8 && !C.hid, `clone falho em ${Math.round(C.bad * 100)}% dos Jutsus de Clone do Neruto`, C); ok(C.mine === 0, 'o clone do jogador nunca sai falho', C);
  ok(C.seals === 1 && C.tp && C.atk, 'selos do Neruto: 4 no clone, 1 no Shunshin e 1 nos ataques de 4 a 9', C);
  // selos não dependem de quem usa: um adversário qualquer, criado na hora, também mostra
  ok(await ev(() => { const g = ninjaStrike, X = new _X.Character(g, 1, g.chars[1].skinKey, 500, true, { name: 'Futuro', look: { body: 'female', hairId: '03' } }); X.energy = X.maxEnergy; X.jutsu = { f: 'shunshin' }; const cur = g._cur; g._cur = X; g.seals = null; g.phase = 'aim'; g.toggleSpecial('f'); const r = !!g.seals && g.seals.who === X; g._cur = cur; g.seals = null; return r; }), 'adversário novo já nasce com os selos');
  // clone falho em cena: aparece deitado, some quando é atingido
  await ev(() => { const g = ninjaStrike, f = g.chars[1]; g.clones = []; g.tp = null; g.turnIndex = 1; g.startTurn(); f.x = 900; g.player.x = 420; f.facing = -1; const R = Math.random; Math.random = () => 0.01; try { g.phase = 'aim'; g._cur = f; g.castClone(f, _X.Gear.item('clone_jutsu'), 0); } finally { Math.random = R; } const T = g.tp; T.x1 = 900; T.clone.x = 700; });
  await p.waitForTimeout(700); await shot('selos'); await until(() => ninjaStrike.clones.length && !ninjaStrike.tp); await ev(() => { const g = ninjaStrike; g.camHold = null; g.phase = 'resolve'; g.resolveT = -5; g.lastBoom = { x: 720, y: g.player.y }; }); await p.waitForTimeout(2700); await shot('clone_falho');
  ok(await ev(() => { const g = ninjaStrike, k = g.clones[0]; const h = g.collide(k.x, k.y - 60, k.x + 20, k.y - 10, g.player, 1, 6); g.lastShot = null; const q = new _X.Projectile(k.x, k.y - 10, 0, 0, 'simple', g.player); g.terrain.carve = () => []; g.explode(k.x, k.y - 10, q, h.hit); delete g.terrain.carve; return h.hit === k && !g.clones.length; }), 'o clone falho é atingido no chão e some na fumaça');

  // ---- partida inteira pela IA: ele usa os truques ----
  const play = () => ev(async () => { const g = ninjaStrike, c = g.player, f = g.chars[1], st = { tp: 0, clone: 0, item: 0, shots: 0, win: null, turns: 0 }; g.frame = () => {}; c.equipped = 'shuriken'; const keep = g.selected, rw = g.onReward; g.onReward = null;
    const cc = g.castClone.bind(g); g.castClone = (w, ...a) => { if (w === f) st.clone++; cc(w, ...a); }; const ts = g.startTeleport.bind(g); g.startTeleport = (w, ...a) => { if (w === f) st.tp++; ts(w, ...a); }; const ui = g.useItem.bind(g); g.useItem = s => { const v = f.veil; ui(s); if (g._cur === f && f.veil !== v) st.item++; };
    const t0 = performance.now(); let n = 0; while (g.phase !== 'over' && performance.now() - t0 < 25000) { if (++n % 3000 === 0) await new Promise(r => setTimeout(r, 0)); g.update(1 / 60); if (g.phase === 'aim' && g._cur === c && !g.charging) { const d = Math.abs(f.x - c.x); c.facing = f.x > c.x ? 1 : -1; c.angle = c.angleAcc = 45; g.charging = true; c.power = Math.min(100, Math.sqrt(d) * 2.05 + Math.random() * 16 - 8); g.release(); } }
    Object.assign(st, { over: g.phase === 'over', win: g.winner === c, turns: g.turnNo, shots: f.stats.shots, hits: f.stats.hits, dmg: f.stats.dmg, my: [c.stats.hits, c.stats.shots, c.stats.dmg], hp: [c.maxHp, f.maxHp] }); await new Promise(r => requestAnimationFrame(r)); for (const k of ['frame', 'castClone', 'startTeleport', 'useItem']) delete g[k]; g.onReward = rw; g.selected = keep; g.phase = 'menu'; requestAnimationFrame(t => g.frame(t)); return st; });
  const M = []; for (let i = 0; i < 6; i++) { await start(true); const l = await talk(); if (!i) ok(l.length === 1 && /mais uma/.test(l[0]), 'revanche: só uma fala antes da luta', l); M.push(await play()); }
  console.log(M.map(x => JSON.stringify(x)).join('\n'));
  ok(M.every(m => m.over) && ['tp', 'clone', 'item', 'shots'].every(k => M.some(m => m[k])), 'Neruto usa Kunai, Shunshin, Bomba de Fumaça e Jutsu de Clone', M);

  // ---- derrota e vitória: falas, depois cartas e recompensa ----
  const end = win => ev(w => { const g = ninjaStrike, [c, f] = g.chars; (w ? f : c).hp = 0; (w ? f : c).defeat = true; g.finish(w ? c : f); }, win);
  await start(true); await talk(); await until(() => ninjaStrike.phase === 'aim'); const g0 = await ev(() => ({ gold: ninjaStrike.selected.gold, xp: ninjaStrike.selected.xp }));
  await end(false); ok(await ev(() => !ninjaStrike.cardsOn && !!ninjaStrike.cards), 'as cartas esperam a fala'); await until(() => ninjaStrike.talk && ninjaStrike.talk.typed > 40); await p.waitForTimeout(700); await shot('derrota');
  L = await talk(); ok(L.length === 2 && /Ganhei/.test(L[0]), 'derrota do jogador: Neruto comemora', L); ok(await ev(() => ninjaStrike.cardsOn && !ninjaStrike.reward && !ninjaStrike.selected.missions.includes('neruto1')), 'depois da fala vêm as cartas, sem prêmio de missão');
  await start(true); await talk(); await until(() => ninjaStrike.phase === 'aim'); await ev(() => { const s = ninjaStrike.player.stats; s.shots = 4; s.hits = 4; s.dmg = 950; });
  await end(true); await until(() => ninjaStrike.talk && ninjaStrike.talk.line); L = []; const l0 = await ev(() => ninjaStrike.talk.line.text); await p.keyboard.press('Enter'); await p.waitForTimeout(100); await p.keyboard.press('Enter'); await until(() => ninjaStrike.talk.typed > 80); await p.waitForTimeout(500); await shot('vitoria');
  L = [l0, ...await talk()]; ok(L.some(l => /NUNCA desisto/.test(l)), 'vitória do jogador: Neruto diz que nunca desiste', L);
  const W = await ev(() => { const g = ninjaStrike; return { cards: g.cardsOn, grade: g.cards.grade.id, left: g.cards.left, xp: g.reward.xp, gold: g.reward.gold, done: g.selected.missions.includes('neruto1'), sx: g.selected.xp, sg: g.selected.gold }; });
  ok(W.cards && W.left > 0 && W.done && W.xp === 200 && W.gold === 350 && W.sx === g0.xp + 200, `vitória: missão concluída, +200 XP, +350 ouro e cartas pela nota ${W.grade}`, [W, g0]); await p.waitForTimeout(2600); await shot('cartas');
  await ev(() => { const g = ninjaStrike; g.cards.takeAll(); g.cards.closed = true; g.overT = 0; }); await p.waitForTimeout(1500); await shot('resultado');
  await p.keyboard.press('Enter'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village' && ninjaStrike.hubId === 'academia'); ok(true, 'volta para a Academia Ninja');
  await ev(() => ninjaStrike.onButton('npc:neruto')); await p.waitForTimeout(400); ok(await ev(() => !!ninjaStrike.village.bubble && ninjaStrike.mode === 'village'), 'com a missão feita, ele só conversa'); await shot('balao');
  ok(!errs.length, 'sem erros na página', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
