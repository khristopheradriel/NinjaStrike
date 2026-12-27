/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/jutsus_chakra.e2e.js            (SHOTS=pasta salva capturas)
   Confere o Chakra por nível, a rodada extra pelo Chakra que sobra, os selos de cada jutsu, o Jutsu de Clone
   sem bomba e o Shunshin reaparecendo no ponto exato da pedra (embaixo de plataformas, em buracos, no vazio). */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/jc_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 40000) => p.waitForFunction(f, null, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class MissionsUI {', 'window._X={Config,Stats,ValeBots,Gear};\nclass MissionsUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(250); await p.click('[data-b=male]'); await p.fill('#c-name', 'Lua'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, L = () => g.ui.roster.slots(u).find(Boolean); g.ui.roster.progress(u, L().id, { tutorialCompleted: true, villageId: 'folha', xp: 5000, gold: 1, missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'], jutsus: ['shunshin', 'clone_jutsu'], jutsuEquip: { f: 'shunshin', r: 'clone_jutsu' } }); g.selectCharacter(L()); });

  // ---- Chakra por nível ----
  const K = await ev(() => { const S = _X.Stats, R = _X.Config.RANK_DIFF; return { base: [1, 2, 10, 80].map(l => S.base(l).chk), bots: Object.entries(R).map(([id, D]) => [S.rank(id, D.lv[0]).chk, S.rank(id, D.lv[1]).chk]) }; });
  ok(K.base.join() === '240,241,249,319', 'Chakra máximo sobe a cada nível', K.base);
  ok(K.bots.every(([a, z]) => z > a) && K.bots.every(([a], i) => !i || a >= K.bots[i - 1][0]), 'bots: também sobe com o nível dentro do ranking', K.bots);

  const duel = async () => { await ev(() => { const V = _X.ValeBots; let x; do x = V.roll(ninjaStrike); while (x.rank !== 'gakusei'); ninjaStrike.startValeDuel(x); }); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.phase === 'aim'); };
  await duel();
  ok(await ev(() => { const g = ninjaStrike, a = _X.Stats.of(g.selected); return a.level > 1 && g.player.maxEnergy === a.chk && a.chk > 240 && g.chars[1].maxEnergy === _X.Stats.rank('gakusei', g.chars[1].level).chk; }), 'na batalha, jogador e bot usam o Chakra do nível');

  // ---- rodada extra pelo Chakra que sobra ----
  const X = await ev(() => { const g = ninjaStrike, [a, z] = g.chars, R = Math.random; g.ai.begin = () => { g.ai.state = 'idle'; };
    const go = (left, roll, o = {}) => { a.vel = o.vel || 100; z.vel = 100; a.maxEnergy0 = 240; g.extraBy = o.by ? a : null; g.turnIndex = 0; g._cur = a; g.phase = 'resolve'; a.energy = left; g.lastShot = o.pass ? null : { who: a }; Math.random = () => roll; g.afterResolve(); Math.random = R; return g._cur === a; };
    return { cheio: go(240, 0.14), acima: go(240, 0.16), meio: go(120, 0.07), meio2: go(120, 0.08), zero: go(0, 0), soma: go(240, 0.3, { vel: 140 }), soVel: go(0, 0.3, { vel: 140 }), teto: go(240, 0.36, { vel: 400 }), seguida: go(240, 0, { by: true }), passou: go(240, 0, { pass: true }) }; });
  ok(X.cheio && !X.acima && X.meio && !X.meio2 && !X.zero, 'quanto mais Chakra sobra, maior a chance (até 15%)', X);
  ok(X.soma && !X.soVel && !X.teto, 'soma com a VEL, com teto de 35%', X); ok(!X.seguida && !X.passou, 'nunca duas seguidas, e passar a vez não conta o Chakra', X);

  // ---- Shunshin: selo do Carneiro e o ponto exato da pedra ----
  const mine = () => ev(() => { const g = ninjaStrike; g.extraBy = null; g.turnIndex = 0; g.startTurn(); g.phase = 'aim'; g.player.energy = 300; g.player.hp = g.player.maxHp; });
  await mine();
  const names = q => ev(() => ninjaStrike.seals && ninjaStrike.seals.seq.map(i => _X.Config.SEALS.names[i]).join());
  await ev(() => ninjaStrike.toggleSpecial('f')); ok(await names() === 'Carneiro', 'Shunshin: selo do Carneiro'); await p.waitForTimeout(400); await shot('carneiro');
  const dur = await ev(() => { const g = ninjaStrike, c = g.player, o = {}; for (const [k, q] of [['um', ['Boi']], ['dois', ['Boi', 'Cão']], ['quatro', ['Tigre', 'Javali', 'Boi', 'Cão']], ['sorteado', null]]) o[k] = g.playSeals(c, q); g.seals = null; return o; });
  ok(dur.um === 2 && dur.dois === 2 && dur.sorteado === 2 && dur.quatro > 2.4 && dur.quatro < 2.8, 'duração: 1 ou 2 selos 2 s, 4 selos perto de 3 s', dur);
  // caverna larga sob a superfície (o "teto" é a parte de baixo de uma plataforma) e um poço que atravessa o mapa
  const cave = await ev(() => { const g = ninjaStrike, T = g.terrain, x = T.W * 0.5, top = T.surfaceTop(x), y = Math.min(top + 190, T.H - 130); for (let d = -150; d <= 150; d += 25) for (let e = -70; e <= 50; e += 20) T.carve(x + d, y + e, 26); g.chars[1].x = T.W * 0.2; g.chars[1].y = T.surfaceTop(T.W * 0.2);
    return { x, y, top, W: T.W, H: T.H }; });
  const tele = (x, y, vx, vy) => ev(([x, y, vx, vy]) => new Promise(done => { const g = ninjaStrike, c = g.player, w = _X.Config.WEAPONS.rock; let px = x, py = y, n = 0; while (!g.terrain.solid(px, py) && n++ < 3000) { px += vx; py += vy; }
      c.special = null; g._cur = c; g.phase = 'resolve'; g.resolveT = 0; g.afterResolve = () => {}; g.lastShot = { who: c, smoke: true, boom: null }; g.projectiles = [];
      g.explode(px, py, { w, wKey: 'rock', owner: c, vx: vx * 100, vy: vy * 100 }); const P = { hit: [px, py], at: [g.tp.x1, g.tp.y1] };
      const t = setInterval(() => { if (g.tp && g.tp.step >= 3 && P.show == null) { P.show = c.y; } if (!g.tp && (c.grounded || c.fellOut)) { clearInterval(t); done({ ...P, end: [c.x, c.y], fell: c.fellOut, inside: g.terrain.solid(c.x, c.y - 3), surf: g.terrain.surfaceTop(c.x) }); } }, 4); }), [x, y, vx, vy]);
  let u = tele(cave.x, cave.y, 0, -1); await until(() => ninjaStrike.tp && ninjaStrike.tp.t > 1.35); await shot('embaixo'); let q = await u;
  ok(q.at[1] > q.hit[1] + 50 && q.at[1] < q.hit[1] + 80 && q.hit[1] > cave.top + 30, 'teto (embaixo da plataforma): reaparece logo abaixo do ponto da pedra', q);
  ok(q.show === q.at[1] && q.end[1] > q.at[1] && q.end[1] > cave.y && !q.fell && !q.inside && q.surf < q.end[1] - 60, 'e cai até o chão de dentro, sem subir para a superfície', q); await shot('caiu');
  q = await tele(cave.x + 40, cave.y, 0, 1); ok(Math.abs(q.end[1] - q.hit[1]) < 4 && q.surf < q.end[1] - 60, 'chão dentro do buraco: fica onde a pedra caiu', q);
  q = await tele(cave.x, cave.y - 30, 1, 0); ok(q.at[0] <= q.hit[0] && q.hit[0] - q.at[0] < 14 && q.end[1] >= q.at[1] && q.surf < q.end[1] - 60, 'parede: reaparece encostado nela e cai', q);
  q = await tele(cave.W * 0.3, 0, 0, 1); ok(Math.abs(q.end[1] - q.hit[1]) < 4 && q.end[1] === q.surf, 'superfície: continua igual', q);
  q = await ev(() => { const g = ninjaStrike, T = g.terrain, x = T.W * 0.5; for (let y = T.surfaceTop(x) + 150; y < T.H + 40; y += 20) for (let d = -40; d <= 40; d += 20) T.carve(x + d, y, 26); return T.solid(x, T.H - 5); });
  q = await tele(cave.x, cave.y, 0, -1); ok(q.fell, 'sem chão embaixo: segue caindo para fora do mapa', q);

  // ---- Jutsu de Clone: sequência de selos e só fumaça ----
  for (const who of [0, 1]) {
    await duel(); await ev(who => { const g = ninjaStrike, c = g.chars[who]; g.ai.begin = () => { g.ai.state = 'idle'; }; g.turnIndex = who; g.startTurn(); g.phase = 'aim'; c.energy = 300; c.jutsu = { f: 'shunshin', r: 'clone_jutsu' };
      window.__seq = []; const D = g.drawSeals.bind(g); g.drawSeals = k => { const t = g.hud.txt; g.hud.txt = function (a, s, ...r) { if (__seq.at(-1) !== s) __seq.push(s); return t.call(this, a, s, ...r); }; D(k); g.hud.txt = t; if (g.smokes && g.smokes.length) window.__early = true; }; window.__early = false; g.toggleSpecial('r'); }, who);
    await until(() => __seq.length === 2); await p.waitForTimeout(250); await shot('selo_clone' + who); await until(() => ninjaStrike.tp && ninjaStrike.tp.t > 0.4); await shot('fumaca' + who); await until(() => !ninjaStrike.tp);
    const R = await ev(() => ({ seq: __seq.join(' → '), clones: ninjaStrike.clones.length, early: __early })), n = who ? 'bot' : 'jogador';
    ok(R.seq === 'Tigre → Javali → Boi → Cão' && !R.early, `${n}: Jutsu de Clone com Tigre → Javali → Boi → Cão antes da fumaça`, R); ok(R.clones === 1 && await ev(() => !ninjaStrike.drawTeleportBomb), `${n}: só a fumaça, sem bomba`, R);
    // câmera: o cartão de quem tem clone não leva a nenhum dos dois até o clone ser desfeito
    const cam = await ev(who => { const g = ninjaStrike, id = who ? 'cam:foe' : 'cam:me', out = {}; g.turnIndex = 1 - who; g.startTurn(); g.phase = 'aim'; const click = () => { g.camFree = null; g.onButton(id); return !!g.camFree; };
      out.hidden = click() || click(); g.clones[0].hidden = false; out.shown = click(); g.camFree = { x: 1, y: 1 }; g.onButton(id); out.pan = g.camFree && g.camFree.x === 1; g.popClone(g.clones[0]); out.after = click(); return out; }, who);
    ok(!cam.hidden && !cam.shown && cam.pan && cam.after, `${n}: câmera não vai ao original nem ao clone até ele ser desfeito`, cam);
  }
  ok(!errs.length, 'sem erros de página', errs); await b.close();
})();
