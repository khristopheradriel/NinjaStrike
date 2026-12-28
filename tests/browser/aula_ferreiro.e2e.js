const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/af_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('if (!this.talk && (this.phase === \'banner\'', 'if (window._bn || !this.talk && (this.phase === \'banner\'').replace('class AccountUI {', 'window._X={Tour,Forge,Config,Shop,Gear,BotFactory,Projectile,MissionManager,Character,SwapSmoke,HeldWeapon,Coin,COIN,Stats,BUF,HairCatalog,ItemTip};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  const go = () => until(() => !nsLoading.active && ninjaStrike.mode === 'village' && ninjaStrike.village.loaded), S = () => ev(() => { const c = ninjaStrike.selected, q = i => _X.Gear.qty(c, i); return { st: c.forgeLesson, gold: c.gold, frag: q('frag_roupa_ninja'), pano: q('pano'), linha: q('linha'), tinta: q('tinta_preta'), roupa: c.inventory.filter(x => x.id === 'roupa_ninja').map(x => x.up || 0), t: c.inventory.filter(x => /^tomoe/.test(x.id)).map(x => x.id + x.qty).join() }; }), say = () => ev(() => { const b = document.querySelector('.fl-box p'); return b ? b.textContent : ''; });
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean); g.ui.roster.progress(u, A.id, { villageId: 'folha' }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.tutorial);

  // ---- fim do 1º treino ----
  await ev(() => ninjaStrike.finish(ninjaStrike.player)); const R = await ev(() => ninjaStrike.reward.gifts.map(x => x.id + ':' + x.qty).join()); let s = await S();
  ok(R === 'shuriken:1,frag_roupa_ninja:10,pano:3,linha:2,tinta_preta:2' && s.frag === 10 && s.pano === 3 && s.linha === 2 && s.tinta === 2 && !s.roupa.length && s.st === 1 && await ev(() => _X.Gear.equippedId(ninjaStrike.selected, 'weapon') === 'shuriken' && ninjaStrike.selected.inventory.filter(x => x.id === 'shuriken').length === 1), 'Campo de Treinamento: Shuriken, 10 fragmentos e os materiais da Roupa Ninja', [R, s]);
  await p.waitForTimeout(1900); await shot('fim'); ok(await ev(() => ninjaStrike.buttons.some(b => b.id === 'to-forge')), 'o fim do treino leva ao Ferreiro');
  await ev(() => ninjaStrike.onButton ? ninjaStrike.onButton('to-forge') : ninjaStrike.enterVillage()); await go(); await p.waitForTimeout(900); await shot('convite');
  ok(/Ferreiro/.test(await say()) && await ev(() => ninjaStrike.village.near && ninjaStrike.village.near.forge && ninjaStrike.overlay() === ninjaStrike.lesson), 'na vila, o Ebasu convida e o Ferreiro fica em destaque');
  // ---- criação ----
  await p.click('.fl-acts .gold'); await p.waitForTimeout(400); ok(/aba Criação/.test(await say()), 'abre o Ferreiro e pede a aba Criação', await say()); await shot('p1');
  const box = await ev(() => { const a = document.querySelector('.fl-box').getBoundingClientRect(), b = document.querySelector('.eqf-forge').getBoundingClientRect(); return { a: [a.left, a.top, a.right, a.bottom], sep: a.right <= b.left + 1 || a.top >= b.bottom - 1, in: [a, b].every(r => r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1) }; }); ok(box.sep && box.in, 'o cartão da aula não cobre a janela nem sai da tela', box);
  await p.click('.fg-g1 .eq-cell >> nth=0', { force: true }); ok(await ev(() => !ninjaStrike.forge.key), 'fora do alvo do passo, o clique não vale');
  await p.click('[data-t=make]'); ok(await ev(() => [...document.querySelectorAll('.fg-g1 .eq-cell[data-id]')].map(b => b.dataset.id).join()) === 'roupa_ninja', 'só aparece o item de que há fragmentos'); await shot('p2');
  await p.click('.fg-g1 [data-id=roupa_ninja]'); await p.waitForTimeout(100); await shot('p3'); ok(/10 fragmentos, 3 de Pano, 2 de Linha, 2 de Tinta Preta/.test(await say()), 'explica a receita', await say());
  await p.click('.fg-go'); await p.waitForTimeout(1100); s = await S(); ok(s.roupa.length === 1 && s.frag === 0 && s.pano === 0 && /segunda parte/.test(await say()), 'Roupa Ninja criada com tudo o que o treino deu', s); await shot('p4');
  // ---- não fecha; ao recarregar, continua ----
  await p.click('.fl-acts .btn'); s = await S(); ok(s.st === 2 && s.frag === 3 && s.t === 'tomoe_terra_b2,tomoe_agua_b1,tomoe_fogo_b1' && s.gold === 110, 'o Ebasu dá Tomoes, fragmentos e Ryo do 1º passo', s);
  await p.click('.im-x', { force: true }); await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok(await ev(() => ninjaStrike.forge.open), 'a janela não fecha no meio da aula'); await ev(() => { ninjaStrike.forge.close(); return ninjaStrike.enterVillage(); }); await go(); await p.waitForTimeout(500); await p.click('.fl-acts .gold'); await p.waitForTimeout(200); const s2 = await S(); ok(JSON.stringify(s2) === JSON.stringify(s) && /Roupa Ninja que você criou/.test(await say()), 'reabrir continua de onde parou, sem dar nada de novo', [s2, await say()]);
  // ---- fortalecimento ----
  await p.click('.fg-g1 .fl-hot'); await p.waitForTimeout(100); await shot('p5'); for (const t of ['terra', 'terra', 'agua', 'fogo']) await p.dblclick(`.fg-g2 [data-id=tomoe_${t}_b]`); await p.waitForTimeout(100); await shot('p6');
  ok(/100%/.test(await say()) && /3\/3/.test(await ev(() => document.querySelector('.fg-frag').textContent)), 'com os 4 Tomoes a chance é 100% e os fragmentos aparecem', await say());
  await p.click('.fg-go'); await p.waitForTimeout(1100); s = await S(); await shot('p7'); ok(s.roupa[0] === 1 && s.frag === 0 && !s.t && /Ranking C/.test(await say()), 'Roupa Ninja no Ranking C', s);
  await p.click('.fl-acts .btn'); await p.waitForTimeout(400); ok((await S()).st === 3 && /Mochila/.test(await say()) && await ev(() => !ninjaStrike.forge.open && ninjaStrike.tour.on && ninjaStrike.tour.lesson.id === 'bag'), 'a aula termina e começa a da Mochila');
  await ev(() => { ninjaStrike.tour.stop(); ninjaStrike.saveCharacter({ lessons: _X.Tour.LIST.map(l => l.id) }); });   // as aulas dos menus têm teste próprio (tutoriais)
  await ev(() => ninjaStrike.enterVillage()); await go(); await p.waitForTimeout(300); ok(!(await say()), 'a aula não se repete');
  // ---- os outros treinos ----
  for (const [id, want] of [['tutorial2', 'shunshin:1,frag_shuriken:3,tomoe_fogo_d:2,tomoe_raio_d:1,tomoe_vento_d:1'], ['tutorial3', 'bomba_fumaca:3,frag_roupa_ninja:3,tomoe_terra_d:2,tomoe_agua_d:1,tomoe_fogo_d:1'], ['tutorial4', 'fury:1'], ['tutorial5', 'clone_jutsu:1'], ['neruto1', 'frag_kunai:10,tomoe_fogo_d:2,tomoe_raio_d:1,tomoe_vento_d:1']]) {
    const inv = () => ev(() => Object.fromEntries(ninjaStrike.selected.inventory.filter(x => x.qty).map(x => [x.id, x.qty]))); const a = await inv();
    await ev(id => (id === 'neruto1' ? ninjaStrike.startMission(id, { hub: 'academia' }) : ninjaStrike.startTraining(id)), id); await until(() => !nsLoading.active && ninjaStrike.mode === 'play'); await p.waitForTimeout(150);
    if (id === 'tutorial2') { const B = await ev(() => { const g = ninjaStrike, T = g.tutorial; T.lines = []; T.line = null; T.i = 2; g.bannerT = 1; const y0 = g.hud.parchment, o = []; g.hud.parchment = function (c, x, y, w, h) { o.push([Math.round(y), Math.round(h)]); return y0.apply(this, arguments); }; const cv = document.createElement('canvas').getContext('2d'); g.drawBanner(cv); g.hud.parchment = y0; return { banner: o[0][0], bot: T.stepBox().bot, h: g.viewH }; }); ok(B.banner - B.bot >= 24 && B.banner + 70 < B.h, 'a faixa de turno fica abaixo do pergaminho do treino, com folga', B); if (SHOTS) { const bn = setInterval(() => ev(() => { window._bn = true; ninjaStrike.bannerT = 1; }).catch(() => {}), 30); await p.waitForTimeout(250); await shot('faixa'); clearInterval(bn); await ev(() => { window._bn = false; }); } }
    if (id === 'tutorial3') await ev(() => { const g = ninjaStrike; g.saveCharacter({ inventory: _X.Gear.give(g.selected, ['bomba_fumaca']).inventory }); });   // a 1ª vem na entrega do Ebasu
    await ev(() => ninjaStrike.finish(ninjaStrike.player)); const G = await ev(() => ninjaStrike.reward.gifts.map(x => x.id + ':' + x.qty).join()), b = await inv(), d = want.split(',').map(x => x.split(':')).filter(x => !/fury|shunshin|clone/.test(x[0]));
    ok(G === want && d.every(([i, n]) => (b[i] || 0) - (a[i] || 0) === +n), `${id}: ${want}`, [G, a, b]); if (id === 'tutorial2') { await p.waitForTimeout(1900); await shot('fim2'); }
  }
  // ---- janela de missões ----
  await ev(() => ninjaStrike.enterVillage()); await go(); await ev(() => ninjaStrike.openMissions()); await p.waitForTimeout(300); await ev(() => { const b = [...document.querySelectorAll('.ms-tabs button')].find(b => /Dispon/.test(b.textContent)); b.click(); }); await p.waitForTimeout(300); await shot('missoes');
  const W = await ev(() => [...document.querySelectorAll('.ms-list .ms-row')].map(r => { const g = r.querySelector('.ms-gifts'), n = r.querySelector('b'), R = r.getBoundingClientRect(), k = [...g.children].map(e => e.getBoundingClientRect()); return { n: k.length, sq: k.every(e => Math.abs(e.width - e.height) < 1.5 && e.width > 20), in: k.every(e => e.left >= R.left && e.right <= R.right + 1), cut: n.scrollWidth > n.clientWidth + 1 }; }));
  ok(Math.max(...W.map(x => x.n)) === 5 && W.every(x => x.sq && x.in && !x.cut), 'cinco miniaturas cabem na linha, sem cortar o nome', W);
  ok(!errs.length, 'sem erros no console', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
