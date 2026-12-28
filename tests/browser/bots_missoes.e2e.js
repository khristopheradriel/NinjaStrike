/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/bots_missoes.e2e.js           (SHOTS=pasta salva capturas)
   Confere: bots com todo o catálogo e usando itens/jutsus, missões futuras escondidas, "!" nos locais,
   miniaturas no fim das missões, nomes de olhos e bocas, Seus Ninjas, logo e o pátio da Academia.     */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/bm_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class MissionsUI {', 'window._X={BotFactory,Config,PartCatalog,MissionManager,Jutsu};\nclass MissionsUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  for (const [n, s] of [['Aey', 'male'], ['Ryu', 'male'], ['Lua', 'female']]) { await p.click('.slot.empty'); await p.waitForTimeout(250); await p.click(`[data-b=${s}]`); await p.fill('#c-name', n); await p.click('button[type=submit]'); await p.waitForTimeout(350); }
  const set = (i, o) => ev(([i, o]) => { const g = ninjaStrike, u = g.ui.auth.user, L = g.ui.roster.slots(u).filter(Boolean); g.ui.roster.progress(u, L[i].id, { lessons: ['forge', 'bag', 'status', 'look', 'missions', 'jutsus', 'items', 'ninjas', 'vale', 'academy', 'places'], tutorialCompleted: true, ...o }); g.ui.renderRoster(); }, [i, o]);
  await set(0, { villageId: 'nevoa', xp: 300, gold: 620, missions: ['tutorial2'] }); await set(1, { villageId: 'nuvem', xp: 5000, gold: 123456 }); await set(2, { villageId: 'pedra', xp: 700, gold: 1010 });
  await p.waitForTimeout(500);

  // ---- Seus Ninjas ----
  const R = await ev(() => ({ rows: [...document.querySelectorAll('.slot .lvl')].map(l => ({ tops: new Set([...l.children].map(c => Math.round((c.getBoundingClientRect().top + c.getBoundingClientRect().bottom) / 2 / 6))).size, cut: [...l.children].some(c => c.scrollWidth > c.clientWidth + 1), over: l.scrollWidth > l.clientWidth + 1 })), txt: document.querySelector('#ui').textContent, badge: getComputedStyle(document.querySelector('#ui'), '::after').width }));
  ok(R.rows.every(r => r.tops === 1 && !r.cut && !r.over), 'nível, ouro e vila na mesma linha, sem corte', R.rows);
  ok(!/Limite de 3/.test(R.txt), 'sem o aviso de limite de personagens'); await shot('ninjas');

  // ---- nomes ----
  const names = await ev(() => { const o = {}; for (const b of ['male', 'female']) for (const k of ['eyes', 'mouth']) o[b + k] = _X.PartCatalog.ids(k, b).map(id => _X.PartCatalog.label(k, b, id, 'X')); return o; });
  ok(Object.values(names).every(L => L.length === 30 && new Set(L).size === 30 && L.every(n => !/^X/.test(n))), 'olhos e bocas com nomes próprios, sem repetir', names);

  // ---- vila: "!" nas placas e missões futuras escondidas ----
  const village = async (id, missions) => { await ev(m => ninjaStrike.selected && ninjaStrike.saveCharacter({ missions: m }), missions); await ev(v => ninjaStrike.enterVillage(v), id); await until(() => !nsLoading.active && ninjaStrike.mode === 'village' && ninjaStrike.village && ninjaStrike.village.loaded); await p.waitForTimeout(500); };
  await p.click('.slot.filled .play');
  await until(() => nsLoading.el.classList.contains('scene')); const bw = await ev(() => getComputedStyle(document.querySelector('#load .ld-badge')).width);
  ok(bw === R.badge, 'logo com o mesmo tamanho nas telas da conta e de carregamento', [bw, R.badge]); await p.waitForTimeout(250); await shot('carregando');
  await until(() => !nsLoading.active && ninjaStrike.mode === 'village'); await p.waitForTimeout(500);
  const marks = () => ev(() => Object.fromEntries(ninjaStrike.village.spots.map(s => [s.fn, ninjaStrike.village.spotHasMission(s)])));
  let M = await marks(); ok(M.vale && !M.academy && !M.market, 'com treino do Ebasu pendente, "!" só no Vale Verdejante', M); await shot('vila_vale');
  await ev(() => ninjaStrike.openMissions()); await p.click('[data-t=all]'); await p.waitForTimeout(300);
  const locked = await ev(() => [...document.querySelectorAll('.ms-row.locked')].map(r => r.outerHTML));
  ok(locked.length === 3 && locked.every(h => !/Fúria|Clone|Iruke|Neruto|Ebasu|Vale|Academia|XP|Ranking|<img|data-tip/.test(h)), 'missões futuras sem nenhum dado', locked); await shot('missoes'); await p.keyboard.press('Escape');
  await village(undefined, ['tutorial2', 'tutorial3', 'tutorial4']); M = await marks(); ok(M.academy && !M.vale, 'depois de A Fúria, "!" só na Academia Ninja', M); await shot('vila_academia');
  await village('academia', ['tutorial2', 'tutorial3', 'tutorial4']); ok(await ev(() => ninjaStrike.village.spots.some(s => s.story && ninjaStrike.village.spotHasMission(s))), '"!" no Salão da Academia'); await shot('academia');
  await village(undefined, ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5']); M = await marks(); ok(M.academy && !M.vale, 'depois do Jutsu de Clone, "!" na Academia (desafio do Neruto)', M);
  await village(undefined, ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5', 'neruto1']); M = await marks(); ok(!M.academy && !M.vale, 'sem missão pendente, nenhum "!"', M);

  // ---- fim da missão: as mesmas miniaturas do painel, na 1ª vez e ao repetir ----
  const ids = await ev(() => _X.MissionManager.LIST.map(m => m.id)), trainings = await ev(() => _X.MissionManager.LIST.filter(m => _X.MissionManager.isTraining(m.id)).map(m => m.id));   // a luta do Neruto tem o próprio teste (kunai_neruto)
  for (const id of trainings) for (const again of [false, true]) {
    if (again && !['tutorial4', 'tutorial5'].includes(id)) continue;
    if (!again) await ev(id => ninjaStrike.saveCharacter({ missions: _X.MissionManager.LIST.map(m => m.id).slice(1).filter((x, i, L) => L.indexOf(x) < L.indexOf(id)) }), id);
    await ev(id => ninjaStrike.startTraining(id), id); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.tutorial); await p.waitForTimeout(200);
    const o = await ev(id => { const g = ninjaStrike; g.finish(g.player); const f = x => x.map(y => y.id + ':' + y.qty).join(); return { got: f(g.reward.gifts), want: f(_X.MissionManager.gives(_X.MissionManager.get(id), g.selected.body)), owned: g.reward.owned }; }, id);
    ok(o.got && o.got === o.want && (id === 'tutorial' || o.owned === again), `${id}${again ? ' (repetida)' : ''}: miniaturas ${o.got}`, o);
    await p.waitForTimeout(1900); await shot(`fim_${id}${again ? '_rep' : ''}`);
  }

  // ---- pátio da Academia ----
  await village('academia', ids.slice(1)); await ev(() => ninjaStrike.startArena()); await until(() => !nsLoading.active && ninjaStrike.mode === 'play'); await p.waitForTimeout(700);
  const Y = await ev(() => { const g = ninjaStrike, T = g.terrain, ys = new Set(); for (let x = 20; x < T.W - 20; x += 7) ys.add(T.surfaceTop(x)); return { scene: !!T.scene && g.stageBg === T.scene, ys: [...ys], feet: g.chars.map(c => c.y), f: T.floorY / T.H, ratio: T.W / T.H }; });
  ok(Y.scene && Y.ys.length === 1 && Math.abs(Y.ratio - 16 / 9) < 0.01 && Y.f > 0.74 && Y.f < 0.815, 'Arena da Academia usa o pátio, com os pés dentro do círculo', Y); await shot('patio');
  await ev(() => { const g = ninjaStrike; g.terrain.carve(g.player.x + 170, g.terrain.floorY, 58); }); await p.waitForTimeout(200); await shot('patio_cratera');

  // ---- bots: todo o catálogo entra no sorteio, inclusive um lançamento novo ----
  const P = await ev(() => { const { BotFactory: B, Config: C } = _X, G = C.GEAR_ITEMS, seen = new Set(), bad = [];
    const add = { outfit: 0, hat: 0, acc: 0, ring: 0, bracelet: 0, wings: 0, aura: 0, pet: 0 }, src = Object.values(G)[0];
    for (const k in add) G['novo_' + k] = { ...src, id: 'novo_' + k, name: k, slot: k, rarity: 'common', body: undefined, price: 10, art: { male: { box: [0, 0, 9, 9] }, female: { box: [0, 0, 9, 9] } } };
    C.WEAPON_ITEMS.novo_weapon = { ...C.WEAPON_ITEMS.shuriken, rarity: 'common' }; G.novo_item = { ...G.bomba_fumaca }; C.JUTSUS.novo_jutsu = { ...C.JUTSUS.shunshin };
    const looks = { male: { hairId: new Set(), eyeId: new Set(), mouthId: new Set() }, female: { hairId: new Set(), eyeId: new Set(), mouthId: new Set() } }; let it = 0, ju = 0; const N = 6000;
    for (let i = 0; i < N; i++) { const r = B.roll(i % 2 ? 'gakusei' : 'kage'); [r.weaponId, r.outfit, ...r.wear, ...r.items.map(x => x.id), ...Object.values(r.jutsuEquip)].forEach(x => x && seen.add(x)); for (const k in looks[r.body]) looks[r.body][k].add(r[k]); if (r.items.length) it++; if (Object.keys(r.jutsuEquip).length) ju++; }
    const all = [...Object.keys(C.WEAPON_ITEMS), ...Object.keys(G), ...Object.keys(C.JUTSUS)].filter(id => !seen.has(id));
    for (const k in add) delete G['novo_' + k]; delete C.WEAPON_ITEMS.novo_weapon; delete G.novo_item; delete C.JUTSUS.novo_jutsu;
    return { all, looks: Object.entries(looks).map(([b, L]) => [L.hairId.size - _X.PartCatalog.ids('hair', b).length, L.eyeId.size - 30, L.mouthId.size - 30]), it: it / N, ju: ju / N }; });
  ok(!P.all.length && P.looks.flat().every(d => d === 0), 'todo o catálogo (e um lançamento novo de cada tipo) aparece nos bots', P);
  ok(P.it > 0.9 && P.ju > 0.95, `bots com itens ${(P.it * 100).toFixed(0)}% e jutsus ${(P.ju * 100).toFixed(0)}%`, P);

  // ---- bots: usam o que levam, em partidas completas aceleradas ----
  const T = [];
  for (let m = 0; m < 10; m++) {
    await ev(v => { ninjaStrike.hubId = v; ninjaStrike.startArena(); }, m % 2 ? 'academia' : 'nevoa'); await until(() => !nsLoading.active && ninjaStrike.mode === 'play');
    T.push(await ev(async () => { const g = ninjaStrike, c = g.player, f = g.chars[1], st = { carry: [f.items.filter(Boolean).length, Object.values(f.jutsu).filter(Boolean).length], item: 0, clone: 0, tp: 0, stuck: 0, dmg: 0 }; g.frame = () => {}; g.applySaved = g.saveCharacter; g.saveCharacter = () => {};
      const ui = g.useItem.bind(g); g.useItem = s => { const n = (f.itemUses && Object.values(f.itemUses)[0]) || 0; ui(s); if (((f.itemUses && Object.values(f.itemUses)[0]) || 0) > n) st.item++; }; const ts = g.toggleSpecial.bind(g); g.toggleSpecial = s => { ts(s); if (g._cur === f) { if (f.special) st.tp++; else if (g.phase !== 'aim') st.clone++; } };
      const t0 = performance.now(); let n = 0, turn = -1, idle = 0;
      while (g.phase !== 'over' && performance.now() - t0 < 30000) { if (++n % 3000 === 0) await new Promise(r => setTimeout(r, 0)); g.update(1 / 60); if (g.turnNo !== turn) { turn = g.turnNo; idle = 0; } else if (++idle > 2700) { st.stuck++; break; }
        if (g.phase === 'aim' && g._cur === c && !g.charging) { const d = Math.abs(f.x - c.x); c.facing = f.x > c.x ? 1 : -1; c.angle = c.angleAcc = 45; g.charging = true; c.power = Math.min(100, Math.sqrt(d) * 2.05 + Math.random() * 12 - 6); g.release(); } }
      st.turns = g.turnNo; st.over = g.phase === 'over'; st.win = g.winner === f; st.dmg = f.stats && f.stats.dmg; for (const k of ['frame', 'useItem', 'toggleSpecial', 'saveCharacter', 'applySaved']) delete g[k]; requestAnimationFrame(t => g.frame(t)); return st; }));
  }
  console.log(T.map(x => JSON.stringify(x)).join('\n'));
  ok(T.every(x => x.over && !x.stuck), 'todas as partidas terminam');
  ok(T.filter(x => x.item + x.clone + x.tp > 0).length >= 8 && T.some(x => x.item) && T.some(x => x.clone) && T.some(x => x.tp), 'os bots usam itens, Jutsu de Clone e Shunshin em batalha');
  ok(!errs.length, 'sem erros na página', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
