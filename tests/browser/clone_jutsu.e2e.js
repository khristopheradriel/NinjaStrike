/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/clone_jutsu.e2e.js            (SHOTS=pasta salva capturas · VILA=folha|areia|nevoa|nuvem|pedra)
   Confere a missão do Iruke na Academia Ninja e a mecânica do Jutsu de Clone.                              */
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8765/index.html', VILA = process.env.VILA || 'folha', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/cj_${VILA}_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, t = 30000) => p.waitForFunction(f, null, { timeout: t });
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(v => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean);
    g.ui.roster.progress(u, A.id, { tutorialCompleted: true, villageId: v, xp: 300, gold: 100, missions: ['tutorial2', 'tutorial3'], jutsus: ['shunshin'], jutsuEquip: { f: 'shunshin' } }); g.ui.renderRoster(); }, VILA);
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'village');

  // ---- desbloqueio logo após A Fúria, dentro da Academia ----
  const academy = async () => { await ev(() => ninjaStrike.enterVillage('academia')); await until(() => !nsLoading.active && ninjaStrike.hubId === 'academia' && ninjaStrike.village && ninjaStrike.village.loaded && (ninjaStrike.assets.mentors || {}).iruke); await p.waitForTimeout(500); };
  await academy();
  ok(await ev(() => { const n = ninjaStrike.village.npcs().find(n => n.id === 'iruke'); return !!n && !ninjaStrike.village.npcHasMission(n); }), 'Iruke está na Academia, sem missão antes de A Fúria');
  await ev(() => ninjaStrike.onButton('npc:iruke')); await p.waitForTimeout(400);
  ok(await ev(() => !!ninjaStrike.village.bubble && ninjaStrike.mode === 'village'), 'antes de A Fúria ele só conversa');
  await ev(() => ninjaStrike.saveCharacter({ missions: ['tutorial2', 'tutorial3', 'tutorial4'] })); await p.waitForTimeout(4300);
  ok(await ev(() => { const V = ninjaStrike.village; return V.npcHasMission(V.npcs()[0]); }), 'missão liberada logo após A Fúria');
  await shot('academia');
  await ev(() => ninjaStrike.openMissions()); await p.waitForTimeout(500);
  ok(await ev(() => /Jutsu de Clone/.test(document.querySelector('.ms-body').textContent) && /Academia Ninja/.test(document.querySelector('.ms-body').textContent)), 'painel de Missões mostra a missão atual'); await shot('missoes');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await ev(() => ninjaStrike.onButton('npc:iruke')); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.tutorial);

  // ---- a primeira ação é a entrega do jutsu ----
  ok(await ev(() => { const T = ninjaStrike.tutorial; return T.gift && T.gift.key === 'clone_jutsu' && T.mentor.name === 'Iruke' && ninjaStrike.match.hub === 'academia'; }), 'a missão começa pela entrega da miniatura');
  await until(() => ninjaStrike.tutorial.gift && ninjaStrike.tutorial.gift.t > 0.5); await shot('entrega1');
  await until(() => ninjaStrike.tutorial.gift && ninjaStrike.tutorial.gift.t > 1.9); await shot('entrega2');
  ok(await ev(() => { const s = ninjaStrike.selected; return s.jutsus.includes('clone_jutsu') && s.jutsuEquip.r === 'clone_jutsu' && s.jutsuEquip.f === 'shunshin'; }), 'jutsu aprendido e equipado no slot livre (R) na hora', await ev(() => ninjaStrike.selected.jutsuEquip));
  const said = [];
  const talk = async (stop, max = 60) => { for (let k = 0; k < max; k++) { if (await ev(stop)) return true; const l = await ev(() => { const T = ninjaStrike.tutorial; if (T && T.line) T.typed = T.line.text.length; return T && T.line && T.line.text; }); if (l && said.at(-1) !== l) said.push(l); if (l && /Iruke/.test(l)) { await p.waitForTimeout(120); await shot('dialogo'); } await p.keyboard.press('Enter'); await p.waitForTimeout(120); } return false; };
  await until(() => !ninjaStrike.tutorial.gift);
  ok(await talk(() => ninjaStrike.tutorial.i === 0 && !ninjaStrike.tutorial.locked() && ninjaStrike.phase === 'aim'), 'explicação passo a passo até o 1º passo');
  ok(said.some(t => /Eu sou Iruke/.test(t) && /Academia Ninja/.test(t)), 'Iruke se apresenta como professor da Academia Ninja', said);

  // ---- mecânica ----
  await ev(() => { const g = ninjaStrike; window.__log = []; const u = g.updateTeleport.bind(g); g.updateTeleport = dt => { u(dt); const P = g.tp; if (P && P.clone) __log.push({ t: P.t, a: P.c.hideK, b: P.clone.hideK, step: P.step, smokes: (g.smokes || []).map(s => [Math.round(s.x), +s.t.toFixed(3)]), cam: Math.abs(g.cam.x + g.viewW / 2 - g.camHold.x), hold: g.camHold === g.chars[1] }); }; });
  const run = await ev(() => { const g = ninjaStrike; return { x: g.player.x, foe: g.chars[1].x }; });
  await p.keyboard.press('KeyR'); await until(() => ninjaStrike.tp && ninjaStrike.tp.t > 0.35); await shot('fumaca');
  await until(() => ninjaStrike.clones.length === 1 && !ninjaStrike.tp);
  const L = await ev(() => __log), after = L.filter(x => x.step >= 3), s2 = L.find(x => x.step === 2);
  ok(after.length > 5 && after.every(x => x.a === x.b), 'original e clone aparecem no mesmo quadro, com a mesma opacidade');
  ok(s2.smokes.length >= 2 && s2.smokes.at(-1)[1] === s2.smokes.at(-2)[1] && s2.smokes.at(-1)[0] !== s2.smokes.at(-2)[0], 'as duas cortinas de fumaça abrem juntas', s2);
  ok(L.every(x => x.hold) && L.at(-1).cam < 60, 'câmera presa no adversário durante a execução', L.at(-1));
  const same = await ev(() => { const g = ninjaStrike, c = g.player, k = g.clones[0], T = g.terrain;
    const f = ['name', 'level', 'rank', 'hp', 'shownHp', 'maxHp', 'look', 'equipped', 'angle', 't', 'veil', 'headTop'].filter(n => c[n] !== k[n]);
    return { diff: f, x: [c.x, k.x], foe: g.chars[1].x, ground: [c, k].map(o => Math.abs(T.surfaceTop(o.x) - o.y) < 6), hidden: k.hidden, inChars: g.chars.includes(k), target: g.targets().includes(k) }; });
  ok(!same.diff.length && same.hidden, 'clone idêntico (nome, nível, vida, aparência, arma)', same);
  ok(same.ground.every(Boolean) && Math.abs(same.x[0] - same.x[1]) > 150 && same.x.every(x => Math.abs(x - same.foe) > 100), 'posições válidas e distintas', same);
  ok(!same.inChars && same.target, 'o clone não tem turno nem ataca, mas pode ser atingido');
  if (SHOTS) {   // vista com os dois lado a lado (só para a captura)
    await ev(() => { const g = ninjaStrike, k = g.clones[0], c = g.player; window.__x = [c.x, k.x]; const m = g.terrain.W * 0.4; c.x = m - 90; k.x = m + 90; for (const o of [c, k]) { o.y = g.terrain.surfaceTop(o.x); o.facing = 1; } g.updateCamera = () => { g.cam.x = m - g.viewW / 2; }; });
    await p.waitForTimeout(500); await shot('identicos'); await ev(() => { const g = ninjaStrike; delete g.updateCamera; [g.player.x, g.clones[0].x] = __x; for (const o of [g.player, g.clones[0]]) o.y = g.terrain.surfaceTop(o.x); });
  }
  // virar fora da vez vira os dois
  await ev(() => { const g = ninjaStrike; g.faceIdle(-1); }); ok(await ev(() => ninjaStrike.clones[0].facing === -1 && ninjaStrike.player.facing === -1), 'virar fora da vez não entrega o verdadeiro');
  await talk(() => ninjaStrike.tutorial.i === 1 && !ninjaStrike.tutorial.locked());
  await until(() => ninjaStrike.tutorial.i === 2, 40000);
  ok(await ev(() => ninjaStrike.clones.length === 0), 'o adversário acerta o clone, que some no primeiro golpe');
  await talk(() => ninjaStrike.tutorial.i === 2 && !ninjaStrike.tutorial.locked() && ninjaStrike.phase === 'aim' && ninjaStrike.current === ninjaStrike.player);

  // mira automática: usa a própria simulação do jogo
  const fireAt = async who => { await ev(who => { const g = ninjaStrike, c = g.player, tg = who === 'clone' ? g.clones[0] : g.chars[1]; c.facing = tg.x > c.x ? 1 : -1; let best = null;
      for (let a = 15; a <= 85; a += 1) for (let q = 20; q <= 100; q += 1.5) { const h = g.simulate(c, a, q, 'simple'); if (!h) continue; const d = h.hit === tg ? 0 : Math.hypot(h.x - tg.x, h.y - tg.y + 34); if (!best || d < best.d) best = { a, q, d }; }
      c.angle = c.angleAcc = best.a; g.charging = true; c.power = best.q; g.release(); }, who); };
  await fireAt('foe'); await until(() => ninjaStrike.tutorial.i === 3 || (ninjaStrike.phase === 'aim' && ninjaStrike.current === ninjaStrike.chars[1]), 20000);
  ok(await ev(() => ninjaStrike.tutorial.i === 3), 'contra-ataque conclui o 3º passo');
  await talk(() => !ninjaStrike.tutorial.locked()); await until(() => ninjaStrike.clones.length === 1 && ninjaStrike.clones[0].owner === ninjaStrike.chars[1], 20000);
  ok(await ev(() => ninjaStrike.camHold === ninjaStrike.player), 'clone do BOT: câmera no jogador');
  await until(() => ninjaStrike.phase === 'aim' && ninjaStrike.current === ninjaStrike.player, 20000); ok(await ev(() => ninjaStrike.clones[0].hidden), 'na vez do jogador, o clone do BOT continua escondido'); await p.waitForTimeout(500); await shot('dois_bots');
  const hp0 = await ev(() => ninjaStrike.chars[1].hp);
  await fireAt('clone'); await until(() => ninjaStrike.clones.length === 0, 20000); await p.waitForTimeout(150); await shot('era_clone');
  ok(await ev(h => ninjaStrike.chars[1].hp === h, hp0), 'acertar o clone não tira vida do original');
  await until(() => ninjaStrike.tutorial.ending); await talk(() => ninjaStrike.phase === 'over'); await p.waitForTimeout(1600); await shot('fim');
  ok(await ev(() => { const s = ninjaStrike.selected, r = ninjaStrike.reward; return s.missions.includes('tutorial5') && r.items.some(x => x.id === 'clone_jutsu'); }), 'missão concluída e recompensa registrada');
  await ev(() => ninjaStrike.onButton('to-village')); await until(() => !nsLoading.active && ninjaStrike.mode === 'village'); ok(await ev(() => ninjaStrike.hubId === 'academia'), 'volta para a Academia Ninja');
  await ev(() => ninjaStrike.onButton('v-jutsus')); await p.waitForTimeout(600); ok(await ev(() => /Jutsu de Clone|clone_jutsu/.test(ninjaStrike.jutsus.L.innerHTML)), 'aparece no menu de Jutsus'); await shot('jutsus'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);

  // ---- combate livre: revelação, dano mínimo, queda, fim de partida e bots ----
  await ev(() => ninjaStrike.startArena()); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.phase === 'aim');
  const arena = await ev(() => { const g = ninjaStrike, c = g.player, out = {}, step = n => { for (let i = 0; i < n; i++) g.update(1 / 120); };
    const spots = []; for (let i = 0; i < 200; i++) spots.push(g.cloneSpots(c)); out.spots = spots.every(x => x && Math.abs(x[0] - x[1]) >= 130 && x.every(v => g.terrain.surfaceTop(v) < g.terrain.H - 20 && Math.abs(v - g.chars[1].x) >= 130)); out.varied = new Set(spots.flat()).size;
    const cast = o => { g._cur = o; g.turnIndex = g.chars.indexOf(o); g.phase = 'aim'; o.energy = 240; o.jutsu = { f: 'clone_jutsu' }; g.toggleSpecial('f'); for (let i = 0; i < 400 && g.tp; i++) g.updateTeleport(1 / 60); };
    cast(c); const k = g.clones[0], fake = dmg => ({ alive: true, w: { radius: 30, dmg }, owner: g.chars[1], wKey: 'simple', dmgMul: 1, color: '#fff' });
    out.energy = c.energy; let miss = 0; for (let i = 0; i < 300; i++) miss += g.guess(c) === k; out.guess = miss / 300;
    g.explode(k.x, k.y - 34, fake(0.05), k); out.zero = g.clones.length;                    // dano arredondado para 0 não desfaz
    g.explode(k.x, k.y - 34, fake(1.2), k); out.one = g.clones.length;                      // 1 de dano desfaz
    cast(c); const k2 = g.clones[0]; g.extraBy = c; g.turnIndex = 0; g.startTurn(); out.reveal = k2.hidden === false && g.clones.includes(k2);
    cast(c); out.recast = g.clones.length === 1 && g.clones[0] !== k2;
    const h = c.hp; g.explode(c.x, c.y - 34, fake(60), c); out.orig = c.hp < h && g.clones.length === 1 && !g.clones[0].hidden && g.clones[0].hp === c.hp;
    g.clones[0].y = g.terrain.H + 80; g.clones[0].update(1 / 60); out.fell = g.clones.length === 0 && c.alive;
    cast(g.chars[1]); out.bot = g.clones.length; g.chars[1].hp = 0; g.phase = 'resolve'; g.afterResolve(); out.over = g.phase === 'over' && g.winner === c && g.clones.length === 0; return out; });
  ok(arena.spots && arena.varied > 100, '200 sorteios: sempre em chão firme, distintos e longe do adversário', arena);
  ok(arena.energy === 120, 'custa 120 de Chakra', arena); ok(arena.guess > 0.35 && arena.guess < 0.65, 'a IA escolhe às cegas entre os dois', arena);
  ok(arena.zero === 1 && arena.one === 0, 'some com 1 de dano', arena); ok(arena.reveal, 'a vez do original revela o verdadeiro', arena);
  ok(arena.recast, 'usar de novo troca o clone', arena); ok(arena.orig, 'dano no original revela e mantém o clone com a mesma vida', arena); ok(arena.fell, 'clone sem chão some; o original segue vivo', arena); ok(arena.bot === 1 && arena.over, 'o clone não conta para a vitória', arena);
  if (errs.length) ok(false, 'erros de página', errs);
  if (process.env.FALAS) console.log(said.join('\n'));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
