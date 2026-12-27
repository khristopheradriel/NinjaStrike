const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/cm_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={Forge,CardDraw,Rarity,Config,Shop,Gear,BotFactory,Projectile,MissionManager,Character,SwapSmoke,HeldWeapon,Coin,COIN,Stats,BUF,HairCatalog,ItemTip};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: 'folha', xp: 380, gold: 900, missions: ['tutorial2', 'tutorial3', 'tutorial4'], jutsus: ['shunshin'], jutsuEquip: { f: 'shunshin' } }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  await until(() => window._X && ninjaStrike.assets.artReady);
  // ---- itens das cartas: Ranking do adversário ou da missão, e acima com chance cada vez menor ----
  const D = await ev(() => { const X = _X, C = X.CardDraw, R = Object.keys(X.Config.RANK_DIFF), o = {}, bad = [], mats = [];
    for (const rank of R) { const b = C.itemBase({ rank }), c = [0, 0, 0, 0, 0, 0]; let n = 0, all = 0; for (let i = 0; i < 700; i++) for (const x of C.deal({ rank, level: X.Config.RANK_DIFF[rank].lv[0] }, i % 2 ? 'male' : 'female')) { all++; if (x.kind !== 'item') continue; const it = X.Gear.item(x.id), k = X.Rarity.rank(it.rarity); n++; if (k < b || X.Config.JUTSU_RANKS[k].id !== x.rank || !X.Gear.fits(x.id, i % 2 ? 'male' : 'female')) bad.push([rank, x]); else c[k - b]++; if (it.slot === 'material') mats.push(x.id); } o[rank] = [+(n / all).toFixed(2), ...c.map(v => +(v / n).toFixed(4))]; }
    return { o, bad: bad.slice(0, 3), mats: mats.length, miss: C.itemBase({ rank: 'kage', item: 0 }), lost: C.itemBase({ rank: 'kage', won: false }) }; });
  ok(!D.bad.length, 'nenhum item de Ranking abaixo, e a cor da carta é a do item', D.bad);
  ok(Object.values(D.o).every(c => Math.abs(c[0] - .4) < .03 && c.slice(1).every((v, i) => !i || v <= c[i] + .003)) && D.o.gakusei[1] > .68 && D.o.kage[1] === 1, 'o normal é o mesmo Ranking; quanto maior a raridade, menor a chance', D.o);
  ok(D.miss === 0 && D.lost === 0, 'missão usa o Ranking dela; derrota, o mais baixo', D); ok(D.mats === 0, 'materiais ainda não caem nas cartas');
  // ---- missões que dão fragmentos dão também os 4 Tomoes do Fortalecimento daquele item ----
  const M = await ev(() => { const X = _X, out = []; let n = 0; for (const m of X.MissionManager.LIST) for (const body of ['male', 'female']) { const G = X.MissionManager.gives(m, body), t = {}; for (const x of G) { const it = X.Gear.item(x.id); if (it && it.slot === 'tomoe') t[it.el] = (t[it.el] || 0) + x.qty; } for (const x of G) { const it = X.Gear.item(x.id); if (!it || it.slot !== 'fragment') continue; n++; const need = {}; for (const e of X.Forge.needs(it.of)) need[e] = (need[e] || 0) + 1; for (const e in need) if ((t[e] || 0) < need[e]) out.push([m.id, x.id, e]); } } return { n, out }; });
  ok(M.n >= 2 && !M.out.length, 'missão com fragmentos traz os Tomoes da receita do item', M);
  // ---- materiais ----
  const T = await ev(() => { const X = _X, ids = Object.keys(X.Config.MATERIALS), px = id => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), m = X.Gear.icon(id); if (!m) return null; g.drawImage(m, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let n = 0, r = 0, G = 0, b = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { n++; r += d[i]; G += d[i + 1]; b += d[i + 2]; } return [n, r / n | 0, G / n | 0, b / n | 0]; };
    X.Config.MATERIALS.tinta_teste = { name: 'Tinta Teste', rarity: 'common', dye: '#00c8c8', card: false }; const novo = px('tinta_teste'); delete X.Config.MATERIALS.tinta_teste;
    return { n: ids.length, dyes: ids.filter(i => i.startsWith('tinta_')).length, empty: ids.filter(i => { const q = px(i); return !q || q[0] < 60; }), noName: ids.filter(i => { const it = X.Gear.item(i); return !it.name || !it.desc || it.slot !== 'material'; }), novo, red: px('tinta_vermelha'), blue: px('tinta_azul'), shop: X.Shop.gearIds().some(i => ids.includes(i)) }; });
  ok(T.n === 25 && T.dyes === 10 && !T.empty.length && !T.noName.length && !T.shop, '25 materiais com nome, descrição e miniatura, fora da loja', T);
  ok(T.novo && T.novo[2] > T.novo[1] && T.red[1] > T.red[3] && T.blue[3] > T.blue[1], 'toda tinta nova sai do mesmo pote, só com a cor', T);
  const F = await ev(() => { const X = _X, C = X.Config; C.GEAR_ITEMS.t_ring = { name: 'Anel T', slot: 'ring', rarity: 'common', passive: [], active: null, craft: { frags: 2, gold: 30, materials: [{ id: 'barra_ferro', qty: 3 }, { id: 'tinta_azul', qty: 1 }] } }; let c = { ...ninjaStrike.selected, ...X.Gear.give(ninjaStrike.selected, ['frag_t_ring', 'frag_t_ring', 'barra_ferro', 'barra_ferro', 'barra_ferro']) }; const e = X.Forge.craft(c, 't_ring').error; c = { ...c, ...X.Gear.give(c, ['tinta_azul']) }; const r = X.Forge.craft(c, 't_ring'); delete C.GEAR_ITEMS.t_ring; return { e, ok: !!r.patch && !r.patch.inventory.some(x => x.id === 'barra_ferro' || x.id === 'tinta_azul') }; });
  ok(/Tinta Azul/.test(F.e) && F.ok, 'receita mistura fragmentos e materiais', F);
  // ---- Mochila: Outros ----
  await ev(() => { const g = ninjaStrike, X = _X; g.saveCharacter({ inventory: X.Gear.give(g.selected, ['frag_kunai', 'frag_kunai', 'tomoe_fogo_d', 'tomoe_agua_a', ...Object.keys(X.Config.MATERIALS)]).inventory }); g.bag.show(); }); await p.waitForTimeout(400);
  const tabs = await p.$$eval('.im-tab', L => L.map(x => x.textContent)); ok(tabs.at(-1) === 'Outros' && tabs.at(-2) === 'Braceletes', 'categoria Outros depois de Braceletes', tabs);
  await ev(() => document.querySelector('.im-tab[data-f=other]').click()); await p.waitForTimeout(300);
  const O = await ev(() => { const L = ninjaStrike.bag.list().map(x => x.id); return { n: L.length, only: L.every(i => _X.Gear.isForge(i)), first: L[0], img: [...document.querySelectorAll('.eq-cells .eq-cell:not(:disabled)')].every(b => b.querySelector('img')) }; });
  ok(O.n === 28 && O.only && O.first === 'frag_kunai' && O.img, 'Outros mostra fragmentos, Tomoes e materiais', O);
  await ev(() => { const b = document.querySelectorAll('.eq-cells .eq-cell')[4]; b.click(); }); await p.waitForTimeout(300); await shot('outros'); const inf = await ev(() => document.querySelector('.eq-info').textContent); ok(/Material · Ferreiro/.test(inf), 'a barra explica o material', inf);
  await ev(() => document.querySelector('.eq-cells .eq-cell').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))); await ev(() => document.querySelector('.eqf-win .next').click()); await p.waitForTimeout(200); await shot('outros2'); await ev(() => ninjaStrike.bag.close());
  // ---- mesa: mostra, vira, embaralha e só então libera ----
  await ev(() => ninjaStrike.startArena()); await until(() => ninjaStrike.mode === 'play' && !nsLoading.active && ninjaStrike.phase === 'aim', 45000);
  await ev(() => { const g = ninjaStrike; g.finish(g.player); window._d0 = g.cards.deck.slice(); window._left = g.cards.left; });
  const I = await ev(() => _X.Config.CARDS.intro);
  await p.waitForFunction(i => ninjaStrike.cards.t > -i.mix - i.flip - 0.9, I); await shot('mostra');
  const N = await ev(() => { const c = ninjaStrike.cards; return { pick: c.pick(0), btn: ninjaStrike.buttons.some(b => b.id.startsWith('card:')), same: c.deck.every((x, i) => x === _d0[i]), time: c.time }; }); ok(!N.pick && !N.btn && N.same && N.time === 10, 'cartas abertas primeiro, sem poder escolher', N);
  await p.waitForFunction(i => ninjaStrike.cards.t > -i.mix * 0.6, I); await shot('embaralha');
  await until(() => ninjaStrike.cards.t > 0.3); await shot('escolher');
  const Z = await ev(() => { const c = ninjaStrike.cards; return { btn: ninjaStrike.buttons.filter(b => b.id.startsWith('card:')).length, moved: c.deck.filter((x, i) => x !== _d0[i]).length, all: _d0.every(x => c.deck.includes(x)), pick: c.pick(0), left: _left - c.left }; }); ok(Z.btn === 27 && Z.moved > 15 && Z.all && Z.pick && Z.left === 1, 'mesmas cartas em outra ordem, e a escolha é liberada', Z);
  await p.waitForTimeout(500); await shot('virada'); ok(!errs.length, 'sem erros na página', errs); await b.close();
})();
