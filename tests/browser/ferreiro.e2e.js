/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/ferreiro.e2e.js            (SHOTS=pasta salva capturas)
   Confere o Ferreiro nas 5 vilas, o fortalecimento (receitas, chance, Ryo, êxito e falha), a criação por fragmentos e materiais,
   os Tomoes e fragmentos nas missões e nas cartas, e Asas, Auras, Pets e Dojutsus como itens com status. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/fe_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={Forge,CardDraw,PartCatalog,VillageCatalog,Config,Shop,Gear,BotFactory,Projectile,MissionManager,Character,SwapSmoke,HeldWeapon,Coin,COIN,Stats,BUF,HairCatalog,ItemTip};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: 'folha', xp: 380, gold: 900, missions: ['tutorial2', 'tutorial3', 'tutorial4'], jutsus: ['shunshin'], jutsuEquip: { f: 'shunshin' } }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  const js = s => p.click(s), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ---- vilas ----
  const V = await ev(() => { const v = _X.VillageCatalog; return v.ids().map(id => v.spots(id).find(s => s.fn === 'forge')).map(s => s && s.name + (s.forge ? '+' : '')); });
  ok(V.length === 5 && V.every(n => n === 'Ferreiro+'), 'Ferreiro ativo nas 5 vilas', V);

  // ---- regras ----
  const R = await ev(() => { const F = _X.Forge, C = _X.Config, G = _X.Gear, out = {};
    out.el = C.FORGE.elements.map(e => e.name).join(); out.T = C.JUTSU_RANKS.map((r, i) => { const t = G.item(F.tomoe('raio', i)); return t.rank + ':' + t.rarity; }).join();
    const types = C.FORGE.order.slice(0, 10); out.rec = new Set(types.map(t => [...C.FORGE.recipe[t]].sort().join())).size; out.len = types.every(t => C.FORGE.recipe[t].length === 4);
    const N = F.needs('kunai'), at = (up, r) => F.chance(up, N.map(e => F.tomoe(e, r))); out.byRank = [0, 1, 2, 3, 4, 5].map(r => at(2, r)); out.byUp = [0, 1, 2, 3, 4].map(u => at(u, 1)); out.cost = [0, 1, 2, 3, 4].map(u => F.cost('kunai', u));
    out.stats = [0, 1, 2, 3, 4, 5].map(u => _X.Stats.gear('kunai', u).atk); out.noStat = ['tomoe_fogo_d', 'frag_kunai', 'bomba_fumaca'].every(i => !Object.values(_X.Stats.gear(i)).some(Boolean) && !G.isEquipment(i)); return out; });
  const up = a => a.every((v, i) => !i || v > a[i - 1]), down = a => a.every((v, i) => !i || v < a[i - 1]);
  ok(R.el === 'Fogo,Vento,Raio,Terra,Água' && R.T === 'D:common,C:uncommon,B:rare,A:mythic,S:legendary,SS:divine', '5 Tomoes na ordem da roda, Ranking D a SS com as cores da raridade', R);
  ok(R.rec === 10 && R.len, 'cada tipo de item tem a sua receita de 4 Tomoes', R); ok(up(R.byRank.slice(0, 5)) && R.byRank[5] <= 100 && down(R.byUp), 'Tomoe melhor aumenta a chance; item mais forte diminui', R); ok(up(R.cost) && up(R.stats) && R.noStat, 'Ryo e status sobem a cada Ranking', R);

  // ---- personagem de teste ----
  await ev(() => { const g = ninjaStrike, G = _X.Gear, F = _X.Forge, ids = ['shuriken', 'kunai', 'roupa_ninja', 'neruto_outfit_male', 'neruto_goggles_male'];
    for (const [t, n] of [['tomoe_agua_d', 2], ['tomoe_fogo_d', 6], ['tomoe_fogo_ss', 1], ['tomoe_vento_c', 3], ['tomoe_raio_a', 2], ['frag_kunai', 17], ['barra_ferro', 3], ['carvao', 2], ['trapos', 2], ['frag_bomba_fumaca', 2]]) for (let i = 0; i < n; i++) ids.push(t);
    g.saveCharacter({ ...G.give(g.selected, ids, { equip: true }), gold: 1000 }); });
  await ev(() => { const g = ninjaStrike; g.village.open(g.village.spots.find(s => s.fn === 'forge')); }); await p.waitForTimeout(300);
  ok(await ev(() => ninjaStrike.forge.open && ninjaStrike.overlay() === ninjaStrike.forge), 'clicar no Ferreiro abre a janela');
  const ids = q => ev(q => [...document.querySelectorAll(q + ' .eq-cell:not(:disabled)')].map(b => b.dataset.id), q);
  ok(same(await ids('.fg-g1'), ['neruto_goggles_male', 'neruto_outfit_male', 'roupa_ninja', 'shuriken', 'kunai']), 'em cima: Chapéu, Roupa, Arma… e raridade maior primeiro', await ids('.fg-g1'));
  ok(same(await ids('.fg-g2'), ['tomoe_fogo_ss', 'tomoe_fogo_d', 'tomoe_vento_c', 'tomoe_raio_a', 'tomoe_agua_d']), 'embaixo: roda de chakra a partir do Fogo, SS → D', await ids('.fg-g2'));
  const txt = q => ev(q => document.querySelector(q).textContent, q);
  await p.dblclick('.fg-g2 [data-id=tomoe_fogo_d]'); ok(/Primeiro escolha/.test(await txt('.eq-info')), 'Tomoe sem item escolhido: avisa');
  await js('.fg-g1 [data-id=kunai]'); await p.dblclick('.fg-g2 [data-id=tomoe_agua_d]'); ok(/não usa Tomoe da Água/.test(await txt('.eq-info')) && await ev(() => ninjaStrike.forge.put.every(x => !x)), 'Tomoe de elemento errado não entra');
  for (const t of ['tomoe_fogo_d', 'tomoe_fogo_d', 'tomoe_vento_c']) await p.dblclick(`.fg-g2 [data-id=${t}]`);
  ok(/17\/3/.test(await txt('.fg-frag')), 'Fortalecimento mostra os fragmentos do item: 17 de 3', await txt('.fg-frag'));
  ok(same(await ev(() => ninjaStrike.forge.put), ['tomoe_fogo_d', null, 'tomoe_fogo_d', 'tomoe_vento_c']) && /44%/.test(await txt('.fg-rate')) && /Custo60/.test(await txt('.fg-ryo')), 'clique duplo põe o Tomoe no lugar certo; chance e Ryo aparecem', [await txt('.fg-rate'), await txt('.fg-ryo')]);
  await p.dblclick('.fg-g2 [data-id=tomoe_fogo_d]'); ok(/já estão ocupados/.test(await txt('.eq-info')), 'lugar ocupado: avisa');
  await js('.fg-slot[data-i="3"]'); ok(/24%/.test(await txt('.fg-rate')), 'clicar no lugar tira o Tomoe'); await js('.fg-g2 [data-id=tomoe_vento_c]'); await js('.eq-info button'); ok(/44%/.test(await txt('.fg-rate')), 'botão Usar (toque) também coloca');
  await p.mouse.move(3, 3); await shot('fortalecer');
  // falha: gasta, mas o item não cai · êxito: sobe um Ranking
  const S0 = () => ev(() => { const c = ninjaStrike.selected, q = id => _X.Gear.qty(c, id), k = c.inventory.find(x => x.id === 'kunai'); return { gold: c.gold, up: k.up || 0, fr: q('frag_kunai'), f: q('tomoe_fogo_d'), v: q('tomoe_vento_c'), atk: _X.Stats.of(_X.Gear.isEquipped(c, k.uid) ? c : { ...c, ..._X.Gear.equip(c, k.uid) }).atk }; });
  await ev(() => { window._r = Math.random; Math.random = () => 0.99; }); await js('.fg-go'); await p.waitForTimeout(1100); await shot('falhou'); const a = await S0();
  ok(a.gold === 940 && a.up === 0 && a.f === 4 && a.v === 2 && a.fr === 14 && /nunca quebra/.test(await txt('.eq-info')), 'falha gasta Tomoes, fragmentos e Ryo, sem quebrar nem baixar', a);
  await ev(() => { Math.random = () => 0.01; }); await p.waitForTimeout(1300); await js('.fg-go'); await p.waitForTimeout(1100); await shot('exito'); const b1 = await S0(); await ev(() => { Math.random = window._r; });
  ok(b1.gold === 880 && b1.up === 1 && b1.f === 2 && b1.fr === 11 && b1.atk > a.atk && /Ranking C/.test(await txt('.eq-info')), 'êxito sobe para o Ranking C e aumenta o status', [a, b1]);
  const look = await ev(() => { const g = ninjaStrike, u = g.selected.inventory.find(x => x.id === 'kunai').uid; g.saveCharacter(_X.Gear.equip(g.selected, u)); const i = document.querySelector('.fg-core img'), c = document.querySelector('.fg-core'); return { img: i.className, uc: i.style.getPropertyValue('--uc'), rc: c.style.getPropertyValue('--rc'), saved: g.ui.roster.get(g.ui.auth.user, g.selected.id).inventory.find(x => x.id === 'kunai').up }; });
  ok(look.img === 'up' && look.uc === '#22C55E' && look.rc === '#E5E7EB' && look.saved === 1, 'muda a cor da sombra, não a borda; fica salvo', look);
  const lim = await ev(() => { const F = _X.Forge, c = ninjaStrike.selected, k = c.inventory.find(x => x.id === 'kunai').uid, mx = { ...c, inventory: c.inventory.map(x => (x.uid === k ? { ...x, up: 5 } : x)) }; return [F.fortify(c, k, [null, null, null, null]).error, F.fortify({ ...c, gold: 0 }, k, ['tomoe_fogo_d', null, null, null]).error, F.fortify(mx, k, ['tomoe_fogo_d', null, null, null]).error, F.fortify(c, k, ['tomoe_raio_a', null, null, null]).error, F.fortify(c, k, ['tomoe_fogo_ss', null, 'tomoe_fogo_ss', null]).error]; });
  ok(lim.every(Boolean), 'sem Tomoe, sem Ryo, Ranking máximo, elemento errado ou falta de Tomoe: recusa', lim);

  const FN = await ev(() => { const F = _X.Forge, U = [0, 1, 2, 3, 4], c = ninjaStrike.selected, k = c.inventory.find(x => x.id === 'kunai').uid; return { com: U.map(u => F.fragNeed('kunai', u)), rar: U.map(u => F.fragNeed('neruto_outfit_male', u)), max: F.fragNeed('kunai', 5), err: F.fortify({ ...c, gold: 9999, inventory: c.inventory.filter(x => x.id !== 'frag_kunai') }, k, ['tomoe_fogo_d', null, null, null]).error }; });
  ok(same(FN.com, [3, 6, 10, 16, 24]) && same(FN.rar, [6, 12, 20, 32, 48]) && FN.max === 0 && /Faltam 6 de Fragmento/.test(FN.err), 'fragmentos sobem com o Ranking do fortalecimento e com a raridade do item; sem eles, recusa', FN);

  // ---- criação ----
  await js('[data-t=make]'); ok(same(await ids('.fg-g1'), ['kunai']), 'Criação mostra só os itens de que há fragmentos', await ids('.fg-g1')); await js('.fg-g1 [data-id=kunai]'); await p.mouse.move(3, 3); await shot('criar'); ok(/11\/10.*3\/3/.test(await txt('.fg-rate')) && !/%/.test(await txt('.fg-rate')), 'Criação: fragmentos 11/10 e 3 materiais, sem porcentagem', await txt('.fg-rate'));
  const cost = await ev(() => _X.Forge.recipe('kunai').gold); await js('.fg-go'); await p.waitForTimeout(1100);
  const mk = await ev(() => { const c = ninjaStrike.selected; return { n: c.inventory.filter(x => x.id === 'kunai').length, frag: _X.Gear.qty(c, 'frag_kunai'), gold: c.gold }; }); ok(mk.n === 2 && mk.frag === 1 && mk.gold === 880 - cost, 'criar gasta fragmentos e Ryo e entrega o item', mk);
  ok(!(await ids('.fg-g1')).includes('bomba_fumaca'), 'Itens (consumíveis) não aparecem na Criação');
  await js('.fg-g1 [data-id=kunai]'); ok(await ev(() => document.querySelector('.fg-go').disabled), 'faltando fragmento, o botão fica desligado');
  const fut = await ev(() => { const F = _X.Forge, C = _X.Config, g = ninjaStrike; C.MATERIALS.ferro = { name: 'Ferro', rarity: 'common' }; C.GEAR_ITEMS.t_ring = { name: 'Anel T', slot: 'ring', rarity: 'rare', passive: [], active: null, craft: { frags: 2, gold: 30, materials: [{ id: 'ferro', qty: 3 }] } };
    let c = { ...g.selected, ..._X.Gear.give(g.selected, ['frag_t_ring', 'frag_t_ring', 'ferro', 'ferro']) }; const e = F.craft(c, 't_ring').error; c = { ...c, ..._X.Gear.give(c, ['ferro']) }; const r = F.craft(c, 't_ring'); const has = r.patch && r.patch.inventory.some(x => x.id === 't_ring') && !r.patch.inventory.some(x => x.id === 'ferro'); delete C.MATERIALS.ferro; delete C.GEAR_ITEMS.t_ring; return { e, has, list: F.craftables('male').includes('kunai') }; });
  ok(/Ferro/.test(fut.e) && fut.has, 'item novo já tem fragmento e receita; materiais futuros funcionam', fut);
  await p.keyboard.press('Escape'); ok(await ev(() => !ninjaStrike.forge.open), 'Esc fecha');
  ok(await ev(() => { const g = ninjaStrike, c = g.selected; g.saveCharacter(_X.Gear.equip(c, c.inventory.find(x => x.up).uid)); const k = _X.Gear.norm(g.selected); return k.inventory.some(x => x.up === 1) && _X.Gear.inBag('tomoe_fogo_d') && _X.Gear.inBag('frag_kunai'); }), 'Tomoes e fragmentos aparecem na Mochila (Outros); o Ranking do item sobrevive ao recarregar');

  // ---- cartas e missões ----
  const D = await ev(() => { const n = { gold: 0, tomoe: 0, fragment: 0, item: 0 }, bad = []; for (const k of ['D', 'B', 'SS']) for (let i = 0; i < 3000; i++) { const x = _X.CardDraw.prize(k, 1, 'male'), it = x.kind === 'item' && _X.Gear.item(x.id); n[it ? it.slot : 'gold']++; if (it && (!it.name || !(x.qty >= 1) || !_X.Gear.fits(x.id, 'male') || (it.slot === 'tomoe' && it.rank !== x.rank))) bad.push(x); } const m = ninjaStrike, P = _X.MissionManager.grant({ ...m.selected, inventory: [] }, _X.MissionManager.get('neruto1')).patch; return { n, bad: bad.slice(0, 3), mis: P.inventory.map(x => x.id + 'x' + x.qty) }; });
  ok(D.n.tomoe > 900 && D.n.fragment > 600 && D.n.gold > 2500 && !D.bad.length, 'cartas dão Tomoes e fragmentos do corpo certo', D); ok(same(D.mis, ['frag_kunaix10', 'tomoe_fogo_dx2', 'tomoe_raio_dx1', 'tomoe_vento_dx1']), 'missão entrega Tomoes e fragmentos', D.mis);

  // ---- Asas, Auras, Pets e Dojutsus ----
  await ev(() => { const g = ninjaStrike, C = _X.Config; for (const [k, r] of [['wings', 'rare'], ['aura', 'common'], ['pet', 'divine']]) C.GEAR_ITEMS['t_' + k] = { name: 'Teste ' + k, slot: k, rarity: r, passive: k === 'pet' ? [{ id: 'x', name: 'Garra', desc: '+7 ATK', stat: { atk: 7 } }] : [], active: k === 'wings' ? { id: 'v', name: 'Voo', desc: 'teste' } : null, img: { src: 'x' }, art: { male: { box: [0, 0, 10, 10] } } };
    g.saveCharacter(_X.Gear.give(g.selected, ['t_wings', 't_aura', 't_pet'])); C.DOJUTSUS[g.selected.eyeId] = { name: 'Olho T', rarity: 'legendary' }; });
  const W = await ev(() => { const g = ninjaStrike, G = _X.Gear, S = _X.Stats, F = _X.Forge; delete _X.Config.DOJUTSUS[g.selected.eyeId]; const z = S.of(g.selected); _X.Config.DOJUTSUS[g.selected.eyeId] = { name: 'Olho T', rarity: 'legendary' }; const eye = S.of(g.selected).atk - z.atk; for (const k of ['wings', 'aura', 'pet']) g.saveCharacter(G.equip(g.selected, k === 'x' ? '' : 't_' + k + '#1')); const n = G.norm(g.selected).equip, s = S.of(g.selected);
    return { eye, eq: [n.wings, n.aura, n.pet], d: { hp: s.hp - z.hp, atk: s.atk - z.atk - eye, vel: s.vel - z.vel - S.gear('eyes:' + g.selected.eyeId).vel }, order: F.entries(g.selected).map(e => G.item(e.id).slot), wear: G.wearOf(g.selected).filter(x => /^t_/.test(x)), bag: G.inBag('t_pet'), eyeUp: (F.fortify({ ...g.selected, gold: 9999 }, 'eyes:' + g.selected.eyeId, ['tomoe_raio_a', null, null, null], 0).patch || {}).eyeUp }; });
  ok(same(W.eq, ['t_wings#1', 't_aura#1', 't_pet#1']) && W.d.hp === 360 && W.d.atk === 48 && W.d.vel === 18 && W.wear.length === 3 && !W.bag, 'Asas, Auras e Pets: equipam, dão status, passiva e aparecem no avatar', W);
  ok(W.eye > 0 && W.eyeUp && Object.values(W.eyeUp)[0] === 1 && same([...new Set(W.order)], ['hat', 'outfit', 'weapon', 'eyes', 'wings', 'aura', 'pet']), 'Dojutsu tem status, entra na ordem certa e pode ser fortalecido', W);
  await ev(() => ninjaStrike.appearance.show()); await js('.im-tab[data-f=pet]'); const ap = await ev(() => ({ n: document.querySelectorAll('.eq-cell[data-uid]').length, full: document.querySelector('.eqf-slot[data-slot=pet]').classList.contains('full') })); await js('.eq-cell[data-uid]'); const tx = await txt('.eq-info'); await js('.eq-info button');
  ok(ap.n === 1 && ap.full && /Pets · HP \+360/.test(tx) && await ev(() => !ninjaStrike.selected.equip.pet), 'Aparência mostra o Pet, os status e desequipa', [ap, tx]); await ev(() => { ninjaStrike.appearance.close(); for (const k of ['wings', 'aura', 'pet']) delete _X.Config.GEAR_ITEMS['t_' + k]; for (const k in _X.Config.DOJUTSUS) delete _X.Config.DOJUTSUS[k]; ninjaStrike.saveCharacter(_X.Gear.norm(ninjaStrike.selected)); });

  // ---- bots e batalha ----
  const bt = await ev(() => { const cap = { gakusei: 0, chuunin: 2, kage: 5 }, o = {}; for (const k in cap) { const L = Array.from({ length: 400 }, () => _X.BotFactory.roll(k).weaponUp); o[k] = [Math.max(...L), L.every(v => v <= cap[k])]; } return o; });
  ok(bt.gakusei[0] === 0 && bt.chuunin[0] === 2 && bt.kage[0] >= 4 && Object.values(bt).every(x => x[1]), 'bots também usam armas fortalecidas, até o teto do ranking', bt);
  await ev(() => ninjaStrike.startMission('neruto1', { hub: 'academia' })); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.chars[1]); await ev(() => { const g = ninjaStrike; g.ai.begin = () => { g.ai.state = 'idle'; }; g.ai.update = () => {}; g.talk = null; g.turnIndex = 0; g.startTurn(); }); await p.waitForTimeout(1200);
  ok(await ev(() => ninjaStrike.player.look.weaponUp === 1 && ninjaStrike.player.equipped === 'kunai'), 'na batalha a arma leva a sombra do Ranking'); await shot('batalha');
  ok(!errs.length, 'sem erros no console', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
