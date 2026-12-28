const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/r1_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={CardDraw,Rarity,Forge,Config,Shop,Gear,BotFactory,Projectile,MissionManager,Character,SwapSmoke,HeldWeapon,Coin,COIN,Stats,BUF,HairCatalog,ItemTip};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: 'folha', xp: 380, gold: 900, missions: ['tutorial2', 'tutorial3', 'tutorial4'], jutsus: ['shunshin'], jutsuEquip: { f: 'shunshin' } }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  await until(() => window._X && ninjaStrike.assets.artReady);
  // ---- cartas do Vale: só Tomoes e ouro; fora dele os fragmentos continuam ----
  const V = await ev(() => { const X = _X, C = X.CardDraw, o = {}; let bad = 0, frags = 0; for (const rank of Object.keys(X.Config.RANK_DIFF)) { const b = C.itemBase({ rank }), k = [0, 0, 0, 0, 0, 0]; let n = 0; for (let i = 0; i < 700; i++) { for (const x of C.deal({ rank, level: X.Config.RANK_DIFF[rank].lv[0], vale: true }, 'male')) if (x.kind === 'item') { const it = X.Gear.item(x.id), d = X.Rarity.rank(it.rarity) - b; n++; if (it.slot !== 'tomoe' || d < 0) bad++; else k[d]++; } for (const x of C.deal({ rank }, 'male')) if (x.kind === 'item' && X.Gear.slotOf(x.id) === 'fragment') frags++; } o[rank] = k.map(v => +(v / n).toFixed(4)); } return { o, bad, frags }; });
  ok(!V.bad && V.frags > 100, 'Vale: nenhum fragmento nem consumível; fora dele, fragmentos continuam', V);
  ok(Object.values(V.o).every(k => k[0] > .68 && k.every((v, i) => !i || v <= k[i - 1] + .003)), 'Tomoes do Ranking do adversário, e acima com chance menor', V.o);
  // ---- passiva desde a abertura, para os dois ----
  const start = r => ev(r => { const g = ninjaStrike, P = _X.Config.GEAR_ITEMS.neruto_cheeks_male.passive, R = Math.random; g.ai.begin = () => { g.ai.state = 'idle'; }; for (const c of g.chars) { c.passives = P; c.buffs = []; c.hp = c.maxHp; } g.logLines = []; Math.random = () => r; g.startTurn(true); Math.random = R; const f = g.focusFoe(); return { cur: g._cur === g.player, me: g.player.buffs.map(b => b.id).join(), foe: f.buffs.map(b => b.id).join() }; }, r);
  await ev(() => ninjaStrike.startArena()); await until(() => ninjaStrike.mode === 'play' && !nsLoading.active && ninjaStrike.phase === 'aim', 45000);
  const A = await start(0); ok((A.cur ? A.me : A.foe) === 'atk' && (A.cur ? A.foe : A.me) === 'def', 'bônus já na abertura da luta: ATK para quem joga, DEF para o adversário', A);
  const K = await ev(() => { const g = ninjaStrike, a = g._cur, b = g.chars.find(c => c !== a), R = Math.random; b.hp = b.maxHp * .5; g.turnIndex = g.chars.indexOf(b); Math.random = () => 0; g.startTurn(); const one = b.buffs.map(x => x.id).join(), left = a.buffs.length; Math.random = () => .99; g.turnIndex = g.chars.indexOf(a); g.startTurn(); g.turnIndex = g.chars.indexOf(b); g.startTurn(); Math.random = R; return { one, left, later: b.buffs.length }; });
  ok(K.one === 'heal,atk' && K.left === 1 && K.later === 0, 'cada rodada sorteia de novo e nada passa para a seguinte', K);
  // ---- aura até o fim da ação ----
  await ev(() => { const g = ninjaStrike, R = Math.random; g.timed = false; g.player.hp = g.player.maxHp; g.turnIndex = g.chars.indexOf(g.player); Math.random = () => 0; g.startTurn(); Math.random = R; });
  await p.waitForTimeout(4200); const L = await ev(() => [ninjaStrike.phase, ninjaStrike.player.passT]); ok(L[0] === 'aim' && L[1] >= .4, 'aura continua depois dos 3 s antigos', L); await shot('aura_mira');
  await ev(() => { window._tr = []; const g = ninjaStrike, h = setInterval(() => { _tr.push([g.phase, g._cur === g.player, +g.player.passT.toFixed(2), g.turnNo]); }, 40); window._h = h; window._n = g.turnNo; const R = Math.random; g.player.angle = 60; g.player.power = 45; g.fire ? g.fire(g.player) : 0; });
  if (await ev(() => ninjaStrike.phase === 'aim')) { await p.keyboard.down('Space'); await p.waitForTimeout(700); await p.keyboard.up('Space'); }
  await until(() => ninjaStrike.phase === 'flying'); await shot('aura_disparo'); await until(() => ninjaStrike.turnNo > _n, 30000); await p.waitForTimeout(900);
  const Z = await ev(() => { clearInterval(_h); const T = _tr.filter(x => x[3] === _n); return { ph: [...new Set(T.map(x => x[0]))], min: Math.min(...T.map(x => x[2])), end: ninjaStrike.player.passT, mine: ninjaStrike._cur === ninjaStrike.player }; });
  ok(Z.ph.includes('flying') && Z.ph.includes('resolve') && Z.min > .3 && (Z.mine || Z.end <= 0), 'aura no disparo e no impacto; some quando a rodada acaba', Z);
  const Q = await ev(() => { const g = ninjaStrike, c = g.player, R = Math.random; g.turnIndex = g.chars.indexOf(c); Math.random = () => 0; g.startTurn(); Math.random = R; const a = g.passHold(c); g.lastShot = { clone: true }; const b = g.passHold(c); g.lastShot = null; return [a, b]; }); ok(Q[0] && !Q[1], 'o Jutsu de Clone apaga a aura', Q);
  // ---- texto da rodada extra ----
  const X = await ev(() => { const g = ninjaStrike, R = Math.random, out = [], o = g.log; g.log = function (s, ...a) { out.push(s); return o.call(this, s, ...a); }; for (const c of g.chars) { g.turnIndex = g.chars.indexOf(c); g.extraBy = null; g.lastShot = { mods: [] }; c.energy = c.maxEnergy; Math.random = () => 0; g.afterResolve(); } Math.random = R; g.log = o; return out.filter(s => /extra/.test(s)); });
  ok(X.length === 2 && X.every(s => /^.+ ganhou uma rodada extra!$/.test(s)) && !/Chakra|sobrou|VEL/.test(X.join()), 'registro só fala da rodada extra', X); await p.waitForTimeout(400); await shot('registro');
  // ---- fragmentos em destaque ----
  await ev(() => { const g = ninjaStrike; g.finish(g.player); const D = g.cards.deck, set = (i, id, q) => { const it = _X.Gear.item(id); D[i] = { rank: _X.Config.JUTSU_RANKS[_X.Rarity.rank(it.rarity)].id, kind: 'item', id, qty: q, picked: false, at: null }; }; set(2, 'frag_kunai', 4); set(12, 'frag_neruto_cheeks_male', 2); set(18, 'frag_shuriken', 3); });
  await p.waitForFunction(i => ninjaStrike.cards && ninjaStrike.cards.t > -i.mix - i.flip - 1.2, await ev(() => _X.Config.CARDS.intro)); await shot('frag_mesa');
  await until(() => ninjaStrike.cards.t > .1); await shot('verso'); const N = await ev(() => { const c = ninjaStrike.cards, i = c.deck.findIndex(x => x.id === 'frag_kunai'); c.pick(i); while (c.left) c.auto(); return i; }); await p.waitForTimeout(800); await shot('frag_escolhida'); await until(() => ninjaStrike.cards.ready); await p.waitForTimeout(500); await shot('frag_fim');
  // ---- duelo no Vale de verdade ----
  const W = await ev(() => { const g = ninjaStrike, m = g.match; g.match = { kind: 'vale', bot: {} }; const c = new _X.CardDraw(g, { id: 'S', score: 80, picks: 3, parts: [] }); g.match = m; return { v: c.foe.vale, bad: c.deck.filter(x => x.kind === 'item' && _X.Gear.slotOf(x.id) !== 'tomoe').length }; }); ok(W.v && !W.bad, 'a mesa do duelo no Vale usa a regra', W);
  ok(!errs.length, 'sem erros na página', errs); await b.close();
})();
