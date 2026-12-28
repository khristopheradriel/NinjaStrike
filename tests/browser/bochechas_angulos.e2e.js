const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/ba_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={Forge,ItemFactory,RankGap,CardDraw,AIController,Rarity,Config,Shop,Gear,BotFactory,Projectile,MissionManager,Character,SwapSmoke,HeldWeapon,Coin,COIN,Stats,BUF,HairCatalog,ItemTip};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: 'folha', xp: 380, gold: 900, missions: ['tutorial2', 'tutorial3', 'tutorial4'], jutsus: ['shunshin'], jutsuEquip: { f: 'shunshin' } }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  await until(() => window._X && ninjaStrike.assets.artReady);
  // ---- linha de produção dos itens ----
  const F = await ev(() => { const X = _X, ids = X.Shop.gearIds(), use = X.ItemFactory.sheet('bomba_fumaca'), c = X.ItemFactory.sheet('neruto_cheeks_male'), f = X.ItemFactory.sheet('neruto_cheeks_female');
    const S = { width: 0 }; X.Config.GEAR_ITEMS.zz_teste = { name: 'Asas Teste', slot: 'wings', rarity: 'mythic', body: null }; const z = X.ItemFactory.sheet('zz_teste'), zm = X.ItemFactory.missing('zz_teste'); delete X.Config.GEAR_ITEMS.zz_teste;
    return { n: ids.length, rep: X.ItemFactory.run(), use: { s: use.stats, f: use.fragment, c: use.craft, o: use.fortify, p: use.price, t: !!use.thumb }, c: { s: c.stats, p: c.price, fr: c.fragment, ft: !!c.fragThumb, cr: c.craft, fo: c.fortify && c.fortify.length }, f: { s: f.stats, p: f.price }, z: { s: z.stats, p: z.price, fr: z.fragment, cr: z.craft }, zm, can: X.Forge.canCraft(X.Gear.item('bomba_fumaca')), list: X.Forge.craftables('male').map(i => (i.id || i)) }; });
  ok(F.n > 5 && !Object.keys(F.rep).length, `todos os ${F.n} itens do catálogo completos`, F.rep);
  ok(!F.use.s && !F.use.f && !F.use.c && !F.use.o && F.use.p > 0 && F.use.t, 'consumível: só preço e miniatura', F.use);
  ok(!F.can && !F.list.includes('bomba_fumaca') && F.list.includes('neruto_cheeks_male') && !F.list.includes('neruto_cheeks_female'), 'Criação sem Itens e com as Bochechas do corpo certo', F.list);
  ok(Object.values(F.c.s).some(Boolean) && F.c.fr === 'frag_neruto_cheeks_male' && F.c.ft && F.c.cr.frags === 20 && F.c.cr.gold > 0 && F.c.fo === 4, 'Bochechas: status, fragmento, miniaturas e receitas', F.c);
  ok(F.c.p > await ev(() => _X.Shop.priceOf('rare', 'acc')) && F.c.p === F.f.p, 'item com passiva custa mais', F.c.p);
  ok(Object.values(F.z.s).some(Boolean) && F.z.p > 0 && F.z.fr && F.z.cr.frags === 30 && F.zm.every(x => /miniatura/.test(x)), 'item novo sai pronto só com nome, slot e raridade', [F.z, F.zm]);
  const old = await ev(() => _X.Gear.norm({ ...ninjaStrike.selected, inventory: [{ uid: 'q1', id: 'frag_bomba_fumaca', qty: 7 }] }).inventory);
  ok(old.some(x => x.id === 'bomba_fumaca' && x.qty === 3) && !old.some(x => /^frag_/.test(x.id)), 'fragmentos antigos de consumível viram o item', old);
  // ---- diferença de Ranking e pontaria ----
  const G = await ev(() => { const X = _X, m = d => X.RankGap.mult(d), T = g => X.CardDraw.table({ rank: 'chuunin', level: 25, gap: g }), n = t => Object.values(t.deck).reduce((a, b) => a + b, 0), R = Object.keys(X.Config.RANK_DIFF);
    return { m: [-5, -2, -1, 0, 1, 2, 5].map(m), t: [-2, 0, 2].map(g => ({ mult: T(g).mult, ss: T(g).ss, n: n(T(g)), D: T(g).deck.D })), aim: R.map(r => X.AIController.aimOf(r, X.Config.RANK_DIFF[r].lv[0])), lv: [1, 5, 9, 10].map(l => X.AIController.aimOf(l < 10 ? 'gakusei' : 'genin', l)) }; });
  ok(G.m.every((v, i) => !i || v >= G.m[i - 1]) && G.m[3] === 1 && G.m[0] >= 0.2 && G.m[6] <= 2.5, 'recompensa cresce com a diferença, com limites', G.m);
  ok(G.t[0].mult < G.t[1].mult && G.t[1].mult < G.t[2].mult && G.t[0].D > G.t[1].D && G.t[1].D > G.t[2].D && G.t.every(t => t.n === G.t[1].n), 'cartas melhores para quem tem menos Ranking', G.t);
  ok(G.aim.every((v, i) => !i || v < G.aim[i - 1]) && G.lv.every((v, i) => !i || v < G.lv[i - 1]), 'pontaria melhora do Ranking D ao SS e com o nível', [G.aim, G.lv]);
  // ---- loja: quantidade ----
  await ev(() => { const g = ninjaStrike, X = _X, s = g.selected, inv = X.Gear.give(X.Gear.norm(s), ['bomba_fumaca', 'bomba_fumaca', 'neruto_cheeks_male']).inventory, u = inv.find(x => x.id === 'neruto_cheeks_male').uid; g.saveCharacter({ inventory: inv, gold: 9000 }); window._u = u; const sh = g.shop || g.ui.shop; sh.show(); sh.filter = 'item'; sh.onFilter(); sh.sel = { key: 'bomba_fumaca' }; sh.render(); });
  await p.waitForTimeout(900);
  const sh = await p.$$eval('.eqf-shop .have', L => L.map(x => x.textContent)); ok(sh.includes('x2'), 'loja mostra a quantidade dos acumuláveis', sh); await shot('loja');
  await ev(() => { const sh = ninjaStrike.shop || ninjaStrike.ui.shop; (sh.hide || sh.close).call(sh); ninjaStrike.saveCharacter(_X.Gear.equip(_X.Gear.norm(ninjaStrike.selected), _u, 'acc')); });
  // ---- batalha: ângulo segue o chão ----
  await ev(() => ninjaStrike.startArena ? ninjaStrike.startArena() : ninjaStrike.setupArena());
  await until(() => ninjaStrike.mode === 'play' && !nsLoading.active && ninjaStrike.phase === 'aim' && ninjaStrike.current === ninjaStrike.player, 45000);
  const A = await ev(() => { const g = ninjaStrike, c = g.player, o = {}; o.pass = c.passives.length; c.ground = 0; c.facing = 1; c.angle = 45; o.flat = [c.angle, c.aim]; c.ground = 20; o.up = c.angle; c.facing = -1; o.down = c.angle; o.rng = c.aimRange; c.angle = 90; o.top = c.angle; c.angle = -20; o.low = c.angle;
    const T = { standY: x => 300 - (x - c.x) * Math.tan(Math.PI / 12) }, y = c.y; c.y = 300; o.slope = c.groundAt(T); c.y = y; c.facing = 1; c.ground = 0; c.angle = 45; return o; });
  ok(A.flat[0] === 45 && A.up === 65 && A.down === 25, 'subida levanta o ângulo e virar para a descida abaixa', A);
  ok(A.rng[0] === -20 && A.rng[1] === 70 && A.top === 70 && A.low === -20, 'limites do ângulo acompanham o chão', A); ok(Math.abs(A.slope - 15) < 1, 'inclinação medida do terreno', A.slope);
  const W = await ev(async () => { const g = ninjaStrike, c = g.player, a = [], x0 = c.x, T = g.terrain; for (let x = 80; x < T.W - 80; x += 60) { const y = T.surfaceTop(x); if (y > T.H) continue; c.x = x; c.y = y; a.push(c.groundAt(T)); } c.x = x0; c.y = T.surfaceTop(x0); return a; });
  ok(Math.max(...W) - Math.min(...W) > 5 && W.every(v => Math.abs(v) <= 30), 'terreno real muda o ângulo', W.map(Math.round));
  // ---- passiva ----
  ok(A.pass === 1, 'Bochechas equipadas levam a passiva para a batalha');
  const P = await ev(() => { const g = ninjaStrike, c = g.player, N = 4000, k = { heal: 0, atk: 0, def: 0 }, mix = {}; let dup = 0; for (let i = 0; i < N; i++) { c.hp = c.maxHp * 0.5; g.particles.list && (g.particles.list.length = 0); g.logLines = []; const s = g.sound.chakra; g.sound.chakra = () => {}; g.turnPassives(c); const L = c.buffs.map(b => b.id); g.turnPassives(c, false); L.push(...c.buffs.map(b => b.id)); g.sound.chakra = s; if (new Set(L).size !== L.length) dup++; L.forEach(q => k[q]++); mix[L.length] = (mix[L.length] || 0) + 1; }
    for (const q in k) k[q] /= N; c.hp = c.maxHp; const R = Math.random; Math.random = () => 0; g.turnPassives(c); const full = c.buffs.map(b => b.id); c.hp = Math.round(c.maxHp * 0.5); const h0 = c.hp, a0 = c.atk, d0 = c.def; g.turnPassives(c, false); const def = c.defNow / d0; g.turnPassives(c); Math.random = R; return { k, mix, dup, full, heal: (c.hp - h0) / c.maxHp, atk: c.atkNow / a0, def, passT: c.passT }; });
  ok(!P.dup && P.mix[0] && P.mix[1] && P.mix[2] && P.mix[3], 'nenhuma, uma, duas ou as três, nunca repetidas', P.mix);
  ok(Math.abs(P.k.heal - .12) < .03 && Math.abs(P.k.atk - .15) < .03 && Math.abs(P.k.def - .15) < .03, 'chances pequenas e separadas', P.k);
  ok(!P.full.includes('heal') && Math.abs(P.heal - .08) < .01 && Math.abs(P.atk - 1.2) < .001 && Math.abs(P.def - 1.2) < .001 && P.passT > 2, 'cura, ataque e defesa aplicados', P);
  await p.waitForTimeout(700); const bt = await ev(() => ninjaStrike.buttons.filter(b => /^buff:/.test(b.id)).map(b => [b.id, b.x])); ok(bt.length === 2 && bt.every(b => b[1] > 266), 'ícones dos efeitos da rodada à direita do cartão', bt); await shot('passiva');
  // adversário com as Bochechas: mesmo efeito, na vez dele
  const E = await ev(() => { const g = ninjaStrike, f = g.focusFoe(), R = Math.random; f.passives = g.player.passives; f.hp = f.maxHp * .5; Math.random = () => 0; g.turnPassives(f); const n = f.buffs.length; g.turnPassives(f, false); Math.random = R; return [n, f.buffs.map(b => b.id).join()]; }); ok(E[0] === 2 && E[1] === 'def', 'adversário e bot também ativam');
  const B = await ev(() => { let n = 0, bad = 0; for (let i = 0; i < 1500; i++) { const o = _X.BotFactory.roll('jounin'); const w = JSON.stringify(o); if (/neruto_cheeks_/.test(w)) { n++; if (!w.includes('neruto_cheeks_' + (o.look || o).body)) bad++; } } return { n, bad }; }).catch(e => String(e));
  ok(B && B.n > 5 && !B.bad, 'bots sorteiam as Bochechas do próprio corpo', B);
  const BL = await ev(async () => { const g = ninjaStrike, F = _X.BotFactory, o = F.gear; F.gear = function (b, r) { return { ...o.call(this, b, r), wear: ['neruto_cheeks_' + b] }; }; try { const f = await (g.startArena(), new Promise(r => { const t0 = g.focusFoe(), h = setInterval(() => { const q = g.focusFoe(); if (q && q !== t0) { clearInterval(h); r(q); } }, 50); })); return { p: (f.passives || []).map(x => x.id), aim: g.ai.aimError }; } finally { F.gear = o; } });
  ok(BL.p.includes('chakra_laranja') && BL.aim > 1.7 && BL.aim < 2.21, 'bot sorteado com as Bochechas entra na luta com a passiva e a mira do Ranking', BL);
  await until(() => ninjaStrike.mode === 'play' && !nsLoading.active && ninjaStrike.phase !== 'over', 45000);
  // ---- resultado: itens alinhados ----
  const M = await ev(() => { const h = ninjaStrike.hud; return [1, 2, 3, 4, 6, 9].map(n => h.itemGrid(n, 600)); }); ok(M[3].cols === 2 && M[3].rows === 2 && M[3].h > M[1].h && M.every(q => q.cols * q.cw <= 600), 'altura da janela segue as linhas de itens', M);
  await ev(() => { const g = ninjaStrike; g.player.buffs = []; g.winner = g.player; g.phase = 'over'; g.phaseT = 9; g.gap = 2; g.cards && (g.cards.closed = true); g.match = { kind: 'mission', id: 'x' }; g.reward = { xp: 160, gold: 230, unlocks: [], items: [], owned: true, gifts: [{ id: 'tomoe_fogo_d', qty: 2 }, { id: 'tomoe_vento_d', qty: 1 }, { id: 'tomoe_raio_d', qty: 1 }, { id: 'frag_neruto_cheeks_male', qty: 5 }] };  });
  await p.waitForTimeout(900); await shot('resultado');
  ok(!errs.length, 'sem erros na página', errs); await b.close();
})();
