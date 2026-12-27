/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/cartas.e2e.js                 (SHOTS=pasta salva capturas)
   Confere: ranking do jogador nos cartões, nota da partida (D a SS), baralho e sorteio das cartas,
   contador de 10 s, quantas podem ser viradas por nota, prêmio salvo e saída no meio.             */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/ct_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class MissionsUI {', 'window._X={Config,CardDraw,BattleGrade,Gear,Rarity,Jutsu,MissionManager,AIController};\nclass MissionsUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(250); await p.click('[data-b=female]'); await p.fill('#c-name', 'Lua'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, L = () => g.ui.roster.slots(u).find(Boolean); g.ui.roster.progress(u, L().id, { tutorialCompleted: true, villageId: 'folha', xp: 650, gold: 100, missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'] }); g.selectCharacter(L()); g.hubId = 'academia'; });
  const arena = async () => { await ev(() => { ninjaStrike.hubId = 'academia'; ninjaStrike.startArena(); }); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.phase === 'aim' && !ninjaStrike.cards); };

  // ---- ranking nos cartões ----
  await arena(); await p.waitForTimeout(2800); const rk = await ev(() => { const g = ninjaStrike, f = g.chars[1]; return [g.hud.rankOfChar(g.player).id, g.hud.rankOfChar(f).id, f.level]; }); ok(rk[0] === 'gakusei' && rk[1] === 'gakusei' && rk[2] === 4, 'jogador e adversário têm ranking', rk);
  await ev(() => { const g = ninjaStrike; g.ai.begin = () => { g.ai.state = 'idle'; }; g.turnIndex = 0; g.startTurn(); }); await p.waitForTimeout(3300); await shot('rank_jogador'); await ev(() => { const g = ninjaStrike; g.turnIndex = 1; g.startTurn(); }); await p.waitForTimeout(3300); await shot('rank_adversario');

  // ---- notas: contas ----
  const N = await ev(() => { const B = _X.BattleGrade, o = {}, base = { won: true, shots: 10, hp: 1000, maxHp: 1000, foeHp: 1000, dmg: 1000, par: 6 };
    o.perfeita = B.of({ ...base, hits: 8, turns: 5 }); o.boa = B.of({ ...base, hits: 5, hp: 700, turns: 7 }); o.media = B.of({ ...base, hits: 4, hp: 400, turns: 9 }); o.apertada = B.of({ ...base, hits: 2, hp: 80, turns: 15 });
    o.derrotaBoa = B.of({ ...base, won: false, hits: 6, hp: 0, dmg: 900, turns: 8 }); o.derrota = B.of({ ...base, won: false, hits: 0, hp: 0, dmg: 0, turns: 4 }); o.max = B.of({ ...base, hits: 10, turns: 1, diff: 5 });
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [v.id, v.score, v.picks]])); });
  console.log(JSON.stringify(N));
  ok(N.perfeita[0] === 'SS' && N.derrota[0] === 'D' && N.derrotaBoa[0] === 'C' && N.max[1] === 100 && ['C', 'D'].includes(N.apertada[0]) && ['S', 'A'].includes(N.boa[0]) && N.media[0] === 'B', 'as notas acompanham o desempenho', N);
  ok(await ev(() => JSON.stringify(_X.Config.GRADE.picks)) === '{"D":1,"C":1,"B":2,"A":2,"S":3,"SS":4}', 'D e C viram 1 carta, B e A 2, S 3 e SS 4');

  // ---- baralho ----
  const D = await ev(() => { const { CardDraw: C, Config: K, Gear, Rarity, Jutsu } = _X, cnt = {}, gold = {}, n = 6000; let size = true, items = 0, bad = 0, tot = 0, g = 0, bombs = 0;
    K.GEAR_ITEMS.novo_raro = { ...K.GEAR_ITEMS.bomba_fumaca, rarity: 'rare' }; let novo = 0;
    for (let i = 0; i < n; i++) { const L = C.deal(); if (L.length !== 27) size = false; for (const x of L) { tot++; cnt[x.rank] = (cnt[x.rank] || 0) + 1; if (x.kind === 'gold') { g += x.qty; const v = gold[x.rank] ||= [1e9, 0]; v[0] = Math.min(v[0], x.qty); v[1] = Math.max(v[1], x.qty); } else { items++; bombs += x.qty; if (x.id === 'novo_raro') { novo++; if ('DC'.includes(x.rank)) bad++; } if (Rarity.rank(Gear.item(x.id).rarity) > Rarity.rank(Jutsu.rarity(x.rank))) bad++; } } }
    delete K.GEAR_ITEMS.novo_raro; return { size, por: Object.fromEntries(Object.entries(cnt).map(([k, v]) => [k, +(v / n).toFixed(2)])), gold, ouroPorCarta: +(g / tot).toFixed(1), itensPorCarta: +(bombs / tot).toFixed(2), novo, bad }; });
  console.log(JSON.stringify(D)); const q = D.por; ok(D.size && q.D > q.C && q.C > q.B && q.B > q.A && q.A > q.S && q.S > q.SS && q.SS > 0.2, 'mais cartas de ranking baixo do que alto', q);
  ok(D.novo > 0 && !D.bad, 'item novo entra sozinho, só nas cartas do ranking dele para cima', D); ok(D.gold.D[1] < D.gold.C[0] && D.gold.C[1] < D.gold.B[0] && D.gold.B[1] < D.gold.A[0] && D.gold.A[1] < D.gold.S[0] && D.gold.S[1] < D.gold.SS[0], 'quanto maior o ranking, maior o prêmio', D.gold);

  // ---- baralho conforme o adversário vencido ----
  const F = await ev(() => { const C = _X.CardDraw, o = [], val = foe => { let v = 0; for (let i = 0; i < 12000; i++) for (const x of C.deal(foe)) if (x.kind === 'gold') v += x.qty; return +(v / 12000 / 27).toFixed(1); };
    for (const [rank, D] of Object.entries(_X.Config.RANK_DIFF)) for (const level of D.lv) { const T = C.table({ rank, level }); o.push([rank, level, Object.values(T.deck), +T.ss.toFixed(2), +T.mult.toFixed(2), val({ rank, level })]); }
    return { o, derrota: C.table({ rank: 'kage', level: 80, won: false }) }; });
  for (const l of F.o) console.log(JSON.stringify(l));
  ok(F.o.every((x, i) => x[2].reduce((a, b) => a + b, 0) === 26 && x[2].every((n, k) => !k || n >= x[2][k - 1]) && (!i || (x[5] > F.o[i - 1][5] * 0.99 && x[3] >= F.o[i - 1][3]))), 'quanto mais forte o adversário, melhor o baralho, ainda com mais cartas de ranking baixo', F.o);
  ok(F.derrota.deck.D === 11 && F.derrota.ss === 0.4, 'na derrota vale o baralho básico', F.derrota);

  // ---- na partida ----
  const end = async (o) => { await arena(); await ev(o => { const g = ninjaStrike, c = g.player, f = g.chars[1]; Object.assign(c.stats, { shots: 10, hits: o.hits, dmg: f.maxHp * o.dmg, turns: o.turns }); c.hp = c.maxHp * o.hp; g.finish(o.win ? c : f); }, o); };
  // personagem salvo: ouro e quantidade de cada item (bombas, Tomoes, fragmentos…)
  const bag = () => ev(() => { const g = ninjaStrike, s = g.ui.roster.slots(g.ui.auth.user).find(x => x && x.id === g.selected.id); return { gold: s.gold, ...Object.fromEntries((s.inventory || []).map(x => [x.id, _X.Gear.qty(s, x.id)])) }; });
  const card = i => ev(i => { const g = ninjaStrike, L = g.cards.layout().cards[i], r = g.cv.getBoundingClientRect(); return [r.left + (L.x + L.w / 2) * g.scale, r.top + (L.y + L.h / 2) * g.scale]; }, i);
  const click = async i => { const [x, y] = await card(i); await p.mouse.click(x, y); await p.waitForTimeout(120); };
  await end({ win: true, hits: 9, dmg: 1, turns: 3, hp: 1 }); ok(await ev(() => ninjaStrike.cards.grade.id === 'SS' && ninjaStrike.cards.left === 4), 'nota SS libera 4 cartas');
  await until(() => ninjaStrike.cards.t > 0.6); await shot('mesa'); const b0 = await bag();
  // um prêmio de cada tipo: item comum, fragmentos, Tomoe (Ferreiro) e ouro
  await ev(() => { const D = ninjaStrike.cards.deck, put = (i, rank, id, qty) => { D[i] = { rank, kind: id === 'gold' ? 'gold' : 'item', id, qty, picked: false, at: null }; }; put(9, 'C', 'bomba_fumaca', 2); put(11, 'B', 'frag_bomba_fumaca', 3); put(17, 'A', 'tomoe_fogo_a', 1); put(19, 'SS', 'gold', 150); });
  for (const i of [9, 11, 17, 19]) await click(i); await click(3); await click(9);
  const W = await ev(() => { const c = ninjaStrike.cards; return { left: c.left, won: c.won.map(x => [x.id, x.qty]), pick: c.deck.filter(x => x.picked).length }; }), b1 = await bag();
  ok(W.left === 0 && W.pick === 4, 'só as 4 cartas viram, sem repetir', W);
  const gain = {}, diff = {}; for (const [id, q] of W.won) gain[id] = (gain[id] || 0) + q;
  for (const id of new Set([...Object.keys(b0), ...Object.keys(b1)])) if ((b1[id] || 0) !== (b0[id] || 0)) diff[id] = (b1[id] || 0) - (b0[id] || 0);
  const flat = o => JSON.stringify(Object.entries(o).sort()); ok(Object.keys(gain).length === 4 && flat(gain) === flat(diff), 'prêmios salvos na hora (ouro, item, Tomoe e fragmentos)', { gain, diff });
  await p.waitForTimeout(550); await shot('viradas'); await until(() => ninjaStrike.cards.ready); await p.waitForTimeout(700); await shot('reveladas');
  const T = await ev(() => ninjaStrike.cards.time); ok(T > 0 && T < 10, 'o contador para quando as cartas acabam', T);
  await p.keyboard.press('Enter'); await until(() => !ninjaStrike.cardsOn && ninjaStrike.overT > 1.6); await shot('resultado'); ok(await ev(() => ninjaStrike.buttons.some(b => b.id === 'again')), 'depois das cartas vem a tela de resultado');

  await end({ win: false, hits: 1, dmg: 0.1, turns: 5, hp: 0 }); ok(await ev(() => ninjaStrike.cards.grade.id === 'D' && ninjaStrike.cards.left === 1), 'derrota fraca: nota D, 1 carta');
  await until(() => ninjaStrike.cards.t > 0.1); const t0 = Date.now(); await p.keyboard.press('Enter'); ok(await ev(() => ninjaStrike.cardsOn), 'Enter não pula a escolha'); await until(() => ninjaStrike.cards.left === 0, 30000); const s = (Date.now() - t0) / 1000;
  ok(s > 9 && s < 25, `sem escolher, a carta vira sozinha quando acabam os 10 s (${s.toFixed(1)} s)`); await p.waitForTimeout(600); await shot('tempo');

  await end({ win: true, hits: 4, dmg: 1, turns: 6, hp: 0.6 }); const g0 = await ev(() => [ninjaStrike.cards.grade.id, ninjaStrike.cards.left]); await until(() => ninjaStrike.cards.t > 0.1); console.log(JSON.stringify(g0));
  await ev(() => { window._c = ninjaStrike.cards; ninjaStrike.onButton('exit'); }); ok(await ev(() => _c.left === 0 && _c.won.length === _c.grade.picks), 'sair no meio entrega as cartas que faltavam'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  await ev(() => ninjaStrike.startTraining('tutorial4')); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.tutorial); await ev(() => ninjaStrike.finish(ninjaStrike.player)); ok(await ev(() => !ninjaStrike.cards), 'treinos não têm nota nem cartas');

  // ---- notas em partidas completas (o jogador é jogado por uma IA parecida com a do bot) ----
  if (process.env.SIM) { const R = {}; for (let m = 0; m < +process.env.SIM; m++) { await arena(); const r = await ev(async e => { const g = ninjaStrike, c = g.player, f = g.chars[1]; g.frame = () => {}; const A = new _X.AIController(g); A.aimError = e; const up = g.updateAim.bind(g); let turn = -1, n = 0;
      delete g.ai.begin; while (g.phase !== 'over' && n < 400000) { if (++n % 3000 === 0) await new Promise(r => setTimeout(r, 0)); if (g._cur === c && g.phase === 'aim') { if (turn !== g.turnNo) { turn = g.turnNo; A.begin(c, g.guess(f)); } A.update(1 / 60); } g.update(1 / 60); }
      delete g.frame; requestAnimationFrame(t => g.frame(t)); const G = g.cards.grade; return [e, g.winner === c ? 'V' : 'D', G.id, G.score, G.parts.map(x => x.got).join('/'), c.stats.turns]; }, [0.6, 1.2, 2.4, 4][m % 4]); console.log(JSON.stringify(r)); } }
  ok(!errs.length, 'sem erros na página', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
