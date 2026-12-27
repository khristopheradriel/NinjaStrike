/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/janelas_loja.e2e.js            (SHOTS=pasta salva capturas)
   Confere a arma na mão acompanhando a respiração, a fumaça na troca de visual (sem pulo e sem mostrar a troca), a loja só com
   a prévia e o ouro na placa, a ordem de lançamento, a moeda, os status da Shuriken e os ataques 1 e 3 juntos. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/jl_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={Config,Shop,Gear,BotFactory,Projectile,MissionManager,Character,SwapSmoke,HeldWeapon,Coin,COIN,Stats,BUF,HairCatalog,ItemTip};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: 'folha', xp: 380, gold: 900, missions: ['tutorial2', 'tutorial3', 'tutorial4'], jutsus: ['shunshin'], jutsuEquip: { f: 'shunshin' } }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  await ev(() => { const g = ninjaStrike, G = _X.Gear; g.saveCharacter(G.give(g.selected, ['shuriken', 'kunai', 'neruto_outfit_male', 'neruto_goggles_male'])); g.saveCharacter({ gold: 1632, equip: { ...g.selected.equip, weapon: g.selected.inventory.find(x => x.id === 'shuriken').uid }, unlocks: { hair: ['03', '08', '31'], eyes: ['07'], mouth: ['09'] } }); });
  const inv = id => ev(id => ninjaStrike.selected.inventory.find(x => x.id === id).uid, id);
  const open = async n => { await ev(n => ninjaStrike[n].show(), n); await p.waitForTimeout(700); }, close = async n => { await ev(n => ninjaStrike[n].close(), n); await p.waitForTimeout(150); };

  // ---- troca de visual: fumaça, sem pulo e sem mostrar a troca ----
  await open('bag');
  const swap = (ui, fn, arg) => ev(async ([ui, src, arg]) => {
    const u = ninjaStrike[ui], F = u.fig; u.swap = null; const L0 = F.look; (0, eval)('(' + src + ')')(u, arg); const S = u.swap; if (!S) return null;
    let jump = !!F.celebrate; const cv = document.createElement('canvas'); cv.width = 380; cv.height = 520; Object.defineProperty(cv, 'clientWidth', { value: 380 }); Object.defineProperty(cv, 'clientHeight', { value: 520 });
    const next = S.next, kept = F.look === L0, t0 = F.t, SM = _X.SwapSmoke, px = look => { F.look = look; F.t = t0; S.next = null; S.t = SM.IN + SM.HOLD - 1e-4; const raf = u.swap; u.swap = S; u.drawFig(cv, 0); u.swap = raf; return cv.getContext('2d').getImageData(0, 0, 380, 520).data; };
    const a = px(L0), b = px(next); let seen = 0, diff = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) seen++;
    F.look = L0; S.next = next; S.t = 0; const tt = performance.now(); while (u.swap && performance.now() - tt < 4000) { jump ||= !!F.celebrate; await new Promise(r => requestAnimationFrame(r)); }
    return { seen, kept, jump, done: !u.swap && F.look === next, cells: S.puffs.length, x: S.puffs.reduce((s, p) => s + p.x, 0) / S.puffs.length, y: S.puffs.reduce((s, p) => s + p.y, 0) / S.puffs.length };
  }, [ui, fn.toString(), arg]);
  const good = r => r && r.seen === 0 && r.kept && !r.jump && r.done;
  const R = {};
  R.arma = await swap('bag', (u, id) => u.toggle(id), await inv('kunai')); R.roupa = await swap('bag', (u, id) => u.toggle(id), await inv('neruto_outfit_male')); R.chapeu = await swap('bag', (u, id) => u.toggle(id), await inv('neruto_goggles_male'));
  R.tirar = await swap('bag', (u, id) => u.toggle(id), await inv('neruto_goggles_male')); await shot('mochila');
  if (SHOTS) for (const [i, t] of [[1, 0.06], [2, 0.18], [3, 0.4]]) { await ev(t => { const u = ninjaStrike.bag; u.swap = null; const W = _X.Gear.dress({ ..._X.HairCatalog.normLook(u.ch), hairId: '08' }, { ...u.ch, weaponId: 'shuriken' }); u.wear({ ...W, hairId: '08' }); u.swap.t = t; u.swap.update = () => {}; if (t > 0.2) u.fig.look = u.swap.next; }, t); await p.waitForTimeout(150); await shot('fumaca' + i); }
  await close('bag'); await open('appearance');
  R.cabelo = await swap('appearance', u => u.pick(u.slot('hair'), '08')); R.olhos = await swap('appearance', u => u.pick(u.slot('eyes'), '07')); R.boca = await swap('appearance', u => u.pick(u.slot('mouth'), '09')); await shot('aparencia'); await close('appearance');
  for (const [k, r] of Object.entries(R)) ok(good(r), `troca de ${k}: fumaça cobre tudo, sem pulo (${r && r.cells} tufos)`, r);
  ok(R.arma.x > 15 && R.olhos.cells < R.roupa.cells && R.olhos.y < R.roupa.y, 'a fumaça sai só na parte trocada', R);

  // ---- arma na mão: sobe e desce com o corpo, em qualquer janela e com qualquer arma ----
  const breathe = await ev(() => { const g = ninjaStrike, F = new _X.Character(g, 0, 'aoi', 0, false, { look: _X.Gear.dress({ ..._X.HairCatalog.normLook(g.selected) }, g.selected) }), out = {}; F.grounded = true; F.angle = 32;
    const H = _X.HeldWeapon, at = id => { const y = []; for (let i = 0; i < 40; i++) { F.t = i * 0.0604; y.push(H.at(F, id).y); } return Math.max(...y) - Math.min(...y); };
    _X.Config.WEAPON_ITEMS.futura = { name: 'Futura', rarity: 'common' }; for (const id of ['shuriken', 'kunai', 'futura']) out[id] = at(id); delete _X.Config.WEAPON_ITEMS.futura;
    F.t = 0; const m = F.muzzle(32).y; F.t = 0.6; out.fixo = F.muzzle(32).y === m; return out; });
  ok(breathe.shuriken > 1 && breathe.kunai > 1 && breathe.futura === breathe.shuriken && breathe.fixo, 'a arma sobe e desce com a respiração (e o disparo não muda)', breathe);
  for (const n of ['bag', 'jutsus', 'items', 'status']) { await open(n); await shot('kunai_' + n); await close(n); }

  // ---- Mercado ----
  await open('shop');
  const shop = await ev(() => { const L = ninjaStrike.shop.L, hr = L.querySelector('.eqf-hr'), g = L.querySelector('.eqf-gold'), f = L.querySelector('.im-fig').getBoundingClientRect(), n = L.querySelector('.eqf-name').getBoundingClientRect(), G = g.getBoundingClientRect(), A = [...ninjaStrike.shop.list()].map(e => e.key);
    return { slots: L.querySelectorAll('.eqf-slot').length, title: hr.textContent, gold: g.textContent, coin: !!g.querySelector('.ryo'), above: G.top < f.top + 5 && n.bottom > f.bottom - 5, center: Math.abs(G.left + G.width / 2 - f.left - f.width / 2) < 3, prices: [...L.querySelectorAll('.price')].every(x => x.querySelector('.ryo')), ku: A.indexOf('kunai') - A.indexOf('shuriken') }; });
  ok(shop.slots === 0, 'loja só com a prévia, sem os slots', shop); ok(shop.title === 'Loja', 'cabeçalho só com "Loja"', shop); ok(/^Ouro\s*1\.632$/.test(shop.gold) && shop.coin && shop.above && shop.center, 'ouro na placa acima do avatar, com a moeda', shop); ok(shop.prices, 'preços com a moeda', shop); ok(shop.ku === 1, 'Kunai logo depois da Shuriken', shop);
  const order = await ev(() => { const W = _X.Config.WEAPON_ITEMS, k = { ...W }; Object.assign(W, { aaa: { name: 'A', rarity: 'uncommon' }, abc: { name: 'B', rarity: 'common', price: 20 } }); const L = _X.Shop.catalog(ninjaStrike.selected).filter(e => e.tab === 'weapon').map(e => e.id); for (const x in W) if (!k[x]) delete W[x]; return L.join(); });
  ok(order === 'shuriken,kunai,abc,aaa', 'arma nova entra no fim do ranking dela', order);
  await ev(() => { const u = ninjaStrike.shop; u.filter = 'weapon'; u.onFilter(); u.render(); }); await p.waitForTimeout(200); await shot('loja');
  R.previa = await swap('shop', u => { u.sel = { key: 'shuriken' }; u.tryOn(u.list().find(e => e.id === 'shuriken')); u.render(); }); ok(good(R.previa), 'prévia da loja também troca na fumaça', R.previa);
  await ev(() => { const u = ninjaStrike.shop; u.filter = 'hair'; u.onFilter(); u.render(); u.sel = { key: u.list()[2].key }; u.tryOn(u.list()[2]); u.render(); }); await p.waitForTimeout(900); await shot('loja_cabelo');
  const buy = await ev(async () => { const u = ninjaStrike.shop, g0 = u.ch.gold, e = u.list().find(x => !_X.Shop.owned(u.ch, x)); u.purchase(e.key); await new Promise(r => setTimeout(r, 100)); return { jump: !!u.fig.celebrate, less: g0 - u.ch.gold === e.price, shown: u.L.querySelector('.eqf-gold b').textContent === u.ch.gold.toLocaleString('pt-BR') }; });
  ok(!buy.jump && buy.less && buy.shown, 'comprar atualiza o ouro na placa e não faz o ninja pular', buy); await close('shop');

  // ---- status e moeda ----
  const st = await ev(() => ({ s: _X.Stats.gear('shuriken'), k: _X.Stats.gear('kunai') }));
  ok(st.s.vel > st.k.vel && st.s.atk < st.k.atk && st.s.atk + st.s.vel === st.k.atk + st.k.vel, `Shuriken mais veloz, Kunai mais forte, mesma soma (${st.s.atk}/${st.s.vel} × ${st.k.atk}/${st.k.vel})`, st);
  ok(await ev(() => /^url\("?data:image/.test(getComputedStyle(document.documentElement).getPropertyValue('--ryo').trim())), 'imagem da moeda pronta para as janelas');
  await shot('vila'); await ev(() => ninjaStrike.openMissions()); await p.waitForTimeout(400); ok(await ev(() => !!document.querySelector('.fwin-summary .gold .ryo')), 'moeda no painel de Missões'); await shot('missoes'); await p.keyboard.press('Escape');

  // ---- ataques 1 e 3 juntos e voo da Kunai ----
  await ev(() => ninjaStrike.startArena()); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.phase === 'aim');
  const atk = await ev(() => { const g = ninjaStrike, c = g.player; g.turnIndex = 0; c.unlockedAtk = null; const reset = e => { c.mods.clear(); c.paid = {}; c.stack = {}; c.energy = e; c.powOn = false; c.special = null; };
    reset(240); g.toggleAttack('a1'); g.toggleAttack('a3'); g.toggleAttack('a2'); const both = g.shotPlan(c), left = c.energy; reset(219); g.toggleAttack('a3'); const no = g.quote(c, 'a1'); reset(240); g.toggleAttack('a3'); const one = g.shotPlan(c); reset(240); return { v: both.volleys, tri: both.triple, mul: both.mul, left, no, one: one.volleys }; });
  ok(atk.v === 4 && atk.tri && Math.abs(atk.mul - 0.6 * 0.9 * 0.5) < 1e-9 && atk.left === 20 && !atk.no.ok && atk.no.why === 'Chakra insuficiente' && atk.one === 2, 'ataques 1 + 3 + 2: 4 disparos triplos por 220 de Chakra; sem Chakra, não', atk);
  const fly = await ev(() => { const g = ninjaStrike, P = _X.Projectile, c = g.player; g.frame = () => {}; const out = {}; c.equipped = 'kunai';
    for (const w of ['simple', 'pow']) for (const dir of [1, -1]) { const q = new P(0, 0, 300 * dir, -400, w, c), a = []; let err = 0;
      for (let i = 0; i < 60; i++) { const x = q.x, y = q.y; P.integrate(q, 1 / 60, 0, q.w.grav); q.age += 1 / 60; let rot = 0; const R = { }; const cv = document.createElement('canvas').getContext('2d'), ro = cv.rotate.bind(cv); cv.rotate = v => { rot += v; ro(v); }; q.draw(cv, g.particles, i / 60);
        const tip = rot + _X.Config.WEAPON_ART.kunai.tip * Math.PI / 180, go = Math.atan2(q.y - y, q.x - x), d = Math.atan2(Math.sin(tip - go), Math.cos(tip - go)); err = Math.max(err, Math.abs(d)); a.push(tip); }
      out[w + dir] = { err, turn: Math.abs(a.at(-1) - a[0]) }; } delete g.frame; requestAnimationFrame(t => g.frame(t)); return out; });
  ok(Object.values(fly).every(x => x.err < 0.06 && x.turn > 0.5), 'a ponta da Kunai segue a parábola, para os dois lados e na Fúria', fly);
  if (SHOTS) {   // batalha: Kunai na mão, em voo e com a Fúria; fim de partida com a moeda
    const hold = w => ev(async w => { const g = ninjaStrike, c = g.player; g.wind = 0; c.angle = c.angleAcc = 50; c.facing = c.x < g.terrain.W / 2 ? 1 : -1; c.fury = 100; c.furyOpen = true; c.powOn = w === 'pow'; if (w === 'tri') { c.mods.add('a2'); } c.energy = 240; g.turnIndex = 0; g.phase = 'aim'; c.power = 62; }, w);
    await hold('x'); await p.waitForTimeout(900); await shot('mao'); 
    for (const w of ['tri', 'pow']) { await hold(w); await ev(() => { const g = ninjaStrike; g.power = 62; g.player.power = 62; g.fire(); }); await until(() => ninjaStrike.projectiles.length > 2 && ninjaStrike.projectiles[0].age > 0.45); await ev(() => { ninjaStrike.update = () => {}; }); await p.waitForTimeout(250); await shot('voo_' + w); await ev(() => { const g = ninjaStrike; g.projectiles = []; g.volleysLeft = 0; delete g.update; g.phase = 'aim'; g.turnIndex = 0; }); }
  }
  const bots = await ev(() => { const g = ninjaStrike, me = g.chars[1], ai = me.ai || g.ai, n = { both: 0, a1: 0, a3: 0 }; if (!ai || !ai.chooseWeapon) return null; ai.begin(me, g.player); const c0 = g._cur, i0 = g.turnIndex; g.turnIndex = 1; g._cur = me; for (let i = 0; i < 400; i++) { me.mods.clear(); me.paid = {}; me.stack = {}; me.energy = me.maxEnergy = 260; me.fury = 0; me.powOn = false; me.special = null; me.jutsu = {}; me.items = []; ai.chooseWeapon(); const a = me.mods.has('a1'), b = me.mods.has('a3'); n.both += a && b; n.a1 += a && !b; n.a3 += b && !a; } me.mods.clear(); g.seals = null; g.turnIndex = i0; g._cur = c0; return n; });
  ok(bots && bots.both > 3 && bots.a1 > 5 && bots.a3 > 5, 'bots também usam 1, 3 e os dois juntos', bots);
  ok(!errs.length, 'sem erros no console', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
