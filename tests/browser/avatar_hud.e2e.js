/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/avatar_hud.e2e.js            (SHOTS=pasta salva capturas)
   Confere o nariz padrão, as caixinhas de mostrar/esconder (Mochila e Aparência), as letras dos slots, os dizeres em maiúsculas,
   o clique no ícone de distância e as Maria-chiquinhas sem falha atrás da orelha. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/ah_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={CharacterComposer,HUD,Config,Shop,Gear,BotFactory,Projectile,MissionManager,Character,SwapSmoke,HeldWeapon,Coin,COIN,Stats,BUF,HairCatalog,ItemTip};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: 'folha', xp: 380, gold: 900, missions: ['tutorial2', 'tutorial3', 'tutorial4'], jutsus: ['shunshin'], jutsuEquip: { f: 'shunshin' } }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  const reach = await ev(() => { const g = ninjaStrike, G = _X.Gear; g.saveCharacter(G.give(g.selected, ['kunai', 'neruto_outfit_male', 'neruto_goggles_male'], { equip: true })); g.saveCharacter({ missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'], jutsus: ['shunshin', 'clone_jutsu'], jutsuEquip: { f: 'shunshin', r: 'clone_jutsu' } }); return g.selected.equip; });
  await ev(() => { const g = ninjaStrike, h = g.selected.inventory.find(x => x.id === 'neruto_goggles_male'), o = g.selected.inventory.find(x => x.id === 'neruto_outfit_male'); for (const x of [h, o]) if (!_X.Gear.isEquipped(g.selected, x.uid)) g.saveCharacter(_X.Gear.equip(g.selected, x.uid)); });
  const isShown = () => ev(() => { const g = ninjaStrike, L = g.assets.composer.lookOf(g.selected); return { wear: L.wear, def: JSON.stringify(_X.Stats.of(g.selected)), out: L.outfit }; });

  // ---- nariz padrão em todos os rostos, parado e andando ----
  const nose = await ev(() => { const C = ninjaStrike.assets.composer, P = _X.CharacterComposer.prototype, n0 = P.drawNose, N = _X.Config.NOSE; const out = { bad: [], n: 0, bots: 0 };
    const px = (L, walk) => { const [w, h] = [160, 160], c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), Q = N[L.body]; if (walk) C.drawWalkLayers(g, L, 0, 1, Q.x - 80, Q.y - 60); else C.drawLayers(g, L, 1, Q.x - 80, Q.y - 80); return g.getImageData(0, 0, w, h).data; };
    const diff = L => [false, true].map(w => { const a = px(L, w); P.drawNose = () => {}; const b = px(L, w); P.drawNose = n0; let d = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) > 40) d++; return d; });
    for (const body of ['male', 'female']) for (const m of ['01', '10', '28']) { const d = diff(C.lookOf({ body, hairId: '07', eyeId: '05', mouthId: m })); out.n++; if (d.some(v => v < 200)) out.bad.push([body, m, d]); }
    return out; });
  ok(!nose.bad.length && nose.n === 6, 'nariz padrão nos dois corpos, parado e andando', nose);

  // ---- caixinhas da Mochila ----
  const s0 = await isShown(); ok(s0.wear.includes('neruto_goggles_male'), 'chapéu equipado aparece por padrão', s0);
  await ev(() => ninjaStrike.bag.show()); await p.waitForTimeout(600); await shot('mochila');
  const boxes = await ev(() => [...document.querySelectorAll('.eqf-show input')].map(i => [i.dataset.show, i.checked])); ok(JSON.stringify(boxes) === '[["hat",true],["acc",true]]', 'Mochila: caixinhas do Chapéu e do Acessório, marcadas', boxes);
  await p.click('.eqf-show input[data-show=hat]'); await p.waitForTimeout(900); const s1 = await isShown();
  ok(!s1.wear.includes('neruto_goggles_male') && s1.def === s0.def && s1.out === s0.out, 'desmarcar esconde só o desenho: status e roupa iguais', s1); await shot('mochila_sem_chapeu');
  ok(await ev(() => { const u = ninjaStrike.bag; return !u.fig.look.wear.includes('neruto_goggles_male') && !!document.querySelector('.eqf-slot[data-slot=hat].full') && _X.Gear.equippedId(u.ch, 'hat') === 'neruto_goggles_male'; }), 'o boneco da janela acompanha e o item continua equipado'); await ev(() => ninjaStrike.bag.close());
  await ev(() => ninjaStrike.appearance.show()); await p.waitForTimeout(600); await shot('aparencia');
  const b2 = await ev(() => [...document.querySelectorAll('.eqf-show input')].map(i => i.dataset.show)); ok(b2.join() === 'wings,aura,pet', 'Aparência: caixinhas de Asas, Auras e Pets', b2);
  await p.click('.eqf-show input[data-show=pet]'); const hid = await ev(() => { const g = ninjaStrike, I = _X.Config.GEAR_ITEMS, old = {}; for (const k of ['wings', 'aura', 'pet']) { I['t_' + k] = { name: k, slot: k, rarity: 'common', passive: [], art: { male: { box: [0, 0, 10, 10] } } }; } const W = h => _X.Gear.wearOf({ ...g.selected, cosmetics: { wings: 't_wings', aura: 't_aura', pet: 't_pet' }, hide: h }).filter(x => /^t_/.test(x)).sort().join(); const r = { save: g.selected.hide, all: W({}), pet: W({ pet: true }), none: W({ wings: true, aura: true, pet: true }), bot: _X.Gear.wearOf({ body: 'male', wear: ['t_pet'], hide: undefined }).length }; for (const k of ['wings', 'aura', 'pet']) delete I['t_' + k]; return r; });
  ok(hid.save.pet && hid.save.hat && hid.all === 't_aura,t_pet,t_wings' && hid.pet === 't_aura,t_wings' && hid.none === '' && hid.bot === 1, 'Asas, Auras e Pets futuros obedecem às caixinhas; bots não mudam', hid);
  await p.click('.eqf-show input[data-show=pet]'); await ev(() => ninjaStrike.appearance.close());
  const kept = await ev(() => { const g = ninjaStrike, u = g.ui.auth.user; return g.ui.roster.get(u, g.selected.id).hide; }); ok(kept.hat && !('pet' in kept), 'a escolha fica salva no personagem', kept);

  // ---- batalha ----
  await ev(() => ninjaStrike.startMission('neruto1', { hub: 'academia' })); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.chars[1]);
  await ev(() => { const g = ninjaStrike; g.ai.begin = () => { g.ai.state = 'idle'; }; g.ai.update = () => {}; g.talk = null; g.turnIndex = 0; g.startTurn(); }); await p.waitForTimeout(400);
  ok(await ev(() => !ninjaStrike.player.look.wear.includes('neruto_goggles_male')), 'na batalha o chapéu escondido também não aparece');
  const texts = await ev(async () => { const H = ninjaStrike.hud, t0 = H.txt, T = []; ninjaStrike.phase = 'aim'; H.txt = function (c, s, x, y, z, col, o) { T.push([String(s), z, col, o && o.sw, o && o.stroke]); return t0.apply(this, arguments); }; await new Promise(r => setTimeout(r, 200)); const mine = T.splice(0); ninjaStrike._cur = ninjaStrike.chars[1]; await new Promise(r => setTimeout(r, 200)); delete H.txt; ninjaStrike._cur = ninjaStrike.player; return { key: ['Z', 'X', 'C', 'F', 'R'].map(k => mine.find(q => q[0] === k)), mine: mine.map(q => q[0]).find(s => /DANO|dano/.test(s)), foe: T.map(q => q[0]).find(s => /aguarde/i.test(s)) }; });
  ok(texts.key.every(k => k && k[2] === '#ffffff' && k[4] === '#000' && k[3] >= 5), 'letras de Jutsus e Itens brancas com contorno preto forte', texts); ok(texts.mine && texts.mine === texts.mine.toUpperCase() && texts.foe && texts.foe === texts.foe.toUpperCase(), 'dizeres sobre a barra de força sempre em maiúsculas', texts);

  // ---- ícone de distância ----
  const spot = async () => { await ev(() => { const g = ninjaStrike; g.phase = 'aim'; g.bannerT = 99; g.camFree = null; g.player.x = 200; g.chars[1].x = g.terrain.W - 120; g.camFree = { x: 0, y: g.player.y - g.viewH * 0.56 }; }); await p.waitForTimeout(900); return ev(() => { const g = ninjaStrike, b = g.buttons.find(q => q.id.startsWith('cam:off:')), r = g.cv.getBoundingClientRect(); return b && { id: b.id, x: r.left + (b.x + b.w / 2) * r.width / g.viewW, y: r.top + (b.y + 28) * r.height / g.viewH }; }); };
  let q = await spot(); ok(q && q.id === 'cam:off:1', 'o ícone de distância é clicável', q); await shot('distancia');
  await p.mouse.click(q.x, q.y); await p.waitForTimeout(1200); ok(await ev(() => { const g = ninjaStrike, f = g.chars[1]; return f.x > g.cam.x && f.x < g.cam.x + g.viewW && !g.charging; }), 'clicar nele leva a câmera ao personagem'); await shot('neruto');
  q = await spot(); await ev(() => { const g = ninjaStrike, f = g.chars[1], k = g.makeClone(f, f.x - 60, f.y); k.hideK = 1; g.clones = [k]; }); await p.waitForTimeout(200); const c0 = await ev(() => ninjaStrike.cam.x); await p.mouse.click(q.x, q.y); await p.waitForTimeout(900);
  ok(await ev(c0 => Math.abs(ninjaStrike.cam.x - c0) < 2, c0), 'com clone em campo a câmera não vai (não revela o verdadeiro)');

  // ---- Maria-chiquinhas: nada de couro cabeludo entre a presilha e a orelha ----
  const hair = await ev(() => { const C = ninjaStrike.assets.composer, c = document.createElement('canvas'); c.width = 864; c.height = 1152; const g = c.getContext('2d'); C.drawHairBack(g, C.lookOf({ body: 'female', hairId: '31', eyeId: '03', mouthId: '01' }), 0.5, 0, 0, 0, 0); C.drawFace(g, C.lookOf({ body: 'female', hairId: '31', eyeId: '03', mouthId: '01' }), 0.5, 0, 0, 0, 0); const a = (x, y) => g.getImageData(Math.round(x / 2), Math.round(y / 2), 1, 1).data[3], E = _X.HairCatalog.place('female', '31', ninjaStrike.assets), k = E.w / 864, at = (x, y) => a(E.x + x * k, E.y + y * k); return [[160, 300], [165, 380], [155, 420], [170, 500], [215, 540]].map(q => at(...q)); });
  ok(hair.every(v => v > 240), 'Maria-chiquinhas: cabelo cheio atrás da orelha e na nuca', hair);
  if (SHOTS) { await ev(() => { const C = ninjaStrike.assets.composer, L = { body: 'female', hairId: '31', eyeId: '03', mouthId: '01', outfit: 'neruto_outfit_female' }, c = C.portrait(L, 700, .8); c.id = 'pv'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#2a1d33;width:700px;height:700px'; document.body.append(c); }); await shot('chiquinhas'); }
  ok(!errs.length, 'sem erros no console', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
