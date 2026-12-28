/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/nivel_passivas.e2e.js       (SHOTS=pasta salva capturas)
   Passivas que duram só a rodada e a raposa · cartas das missões que dão fragmentos · destaque dos Tomoes · tela de subir de nível ·
   recompensas embaixo de XP e ouro na janela de Missões · 3 Bombas de Fumaça na fala do Ebasu.                                       */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; }, shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), src = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
  await p.route('**/index.html', r => r.fulfill({ body: src.replace('class AccountUI {', 'window._X={Tour,Gear,CardDraw,MissionManager,Config,Forge};\nclass AccountUI {'), contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await p.waitForFunction(() => window.nsLoading && !nsLoading.active, null, { timeout: 60000 });
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]'); await p.waitForFunction(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean); g.ui.roster.progress(u, A.id, { villageId: 'folha', xp: 0, tutorialCompleted: true, missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'], lessons: _X.Tour.LIST.map(l => l.id) }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await p.waitForFunction(() => !nsLoading.active && ninjaStrike.mode === 'village' && ninjaStrike.village.loaded); await p.waitForTimeout(300);
  // ---- janela de Missões ----
  await ev(() => ninjaStrike.openMissions()); await p.waitForTimeout(400); await shot('missoes_atual');
  const A = await ev(() => { const q = s => document.querySelector(s).getBoundingClientRect(), S = q('.ms-cur .fwin-summary'), G = q('.ms-cur .ms-gifts'), L = [...document.querySelectorAll('.ms-cur .ms-gift')].map(e => e.getBoundingClientRect()); return { below: G.top >= S.bottom - 1, mid: Math.abs((L[0].left + L[L.length - 1].right) / 2 - (S.left + S.right) / 2), row: new Set(L.map(r => Math.round(r.top))).size }; });
  ok(A.below && A.mid < 3 && A.row === 1, 'Atual: itens logo abaixo de XP e ouro, centralizados e na mesma linha', A);
  await p.click('.ms-tabs [data-t=all]'); await p.waitForTimeout(200); await shot('missoes_lista');
  const B = await ev(() => [...document.querySelectorAll('.ms-row')].every(r => { const t = r.querySelector('.ms-txt small').getBoundingClientRect(), g = r.querySelector('.ms-gifts').getBoundingClientRect(), b = r.querySelector('.ms-play').getBoundingClientRect(), R = r.getBoundingClientRect(); return g.top >= t.bottom - 2 && g.right <= b.left + 1 && g.bottom <= R.bottom + 1; })); ok(B, 'Disponíveis: itens abaixo de XP e ouro, dentro da linha e sem tocar o botão'); await p.keyboard.press('Escape');
  ok(/tell\('Leve mais três Bombas de Fumaça\./.test(src), 'o Ebasu fala em três Bombas de Fumaça');
  // ---- cartas das missões com fragmentos ----
  const C = await ev(() => { const X = _X, out = []; for (const M of X.MissionManager.LIST) { const F = X.CardDraw.focus(M, 'male'), fr = X.MissionManager.gives(M, 'male').filter(x => X.Gear.slotOf(x.id) === 'fragment' && X.Forge.recipe(X.Gear.item(x.id).of)); if (!fr.length) { if (F) out.push('foco à toa ' + M.id); continue; }
    const mats = new Set(fr.flatMap(x => X.Forge.recipe(X.Gear.item(x.id).of).materials.map(m => m.id))), els = new Set(fr.flatMap(x => X.Forge.needs(X.Gear.item(x.id).of)));
    for (let i = 0; i < 150; i++) { const D = X.CardDraw.deal({ vale: false, rank: 'genin', level: 10, won: true, gap: 0, item: 0, focus: F }, 'male'), I = D.filter(x => x.kind === 'item').map(x => x.id), m = I.filter(q => X.Gear.slotOf(q) === 'material'), t = I.filter(q => X.Gear.slotOf(q) === 'tomoe').map(q => q.split('_')[1]);
      if (D.length !== 27 || m.some(q => !mats.has(q)) || t.some(q => !els.has(q)) || [...mats].some(q => !m.includes(q)) || [...els].some(q => !t.includes(q))) { out.push(M.id); break; } } } return { out, n: X.CardDraw.focus(X.MissionManager.get('neruto1'), 'male').materials.sort().join() }; });
  ok(!C.out.length && C.n === 'barra_ferro,carvao,trapos', 'missões com fragmentos: só os materiais e Tomoes do item, todos presentes na mesa (Neruto: ferro, carvão e trapos)', C);
  // ---- passivas ----
  await ev(() => ninjaStrike.startMission('neruto1')); await p.waitForFunction(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.player); await ev(() => { ninjaStrike.talk = null; });
  const P = await ev(() => { const g = ninjaStrike, r = Math.random, me = g.player, foe = g.chars.find(c => c !== me), ids = c => c.buffs.map(b => b.id).join(), out = {}; me.passives = [{ name: 'Teste', procs: [{ buff: 'heal', chance: 0.12, value: 0.08 }, { buff: 'atk', chance: 0.15, value: 0.2 }, { buff: 'def', chance: 0.15, value: 0.2 }] }]; foe.passives = me.passives; me.hp = foe.hp = 500; g.paused = true;
    Math.random = () => 0.001; g.active = me; g.turnNo = 0; g.foxes = []; for (const c of g.chars) g.turnPassives(c, c === me); out.first = [ids(me), ids(foe), g.foxes.length]; g.foxes = []; for (const c of g.chars) g.turnPassives(c, c === foe); out.second = [ids(me), ids(foe)];
    Math.random = () => 0.99; g.foxes = []; for (const c of g.chars) g.turnPassives(c, c === me); out.off = [ids(me), ids(foe), g.foxes.length]; Math.random = r; return out; });
  ok(P.first[0] === 'heal,atk' && P.first[1] === 'def' && P.first[2] === 2, '1ª rodada já ativa: cura e ATK para quem joga, DEF para o adversário, com uma raposa para cada', P); ok(P.second[0] === 'def' && /atk/.test(P.second[1]), 'na rodada seguinte tudo é sorteado de novo', P); ok(P.off.join('|') === '||0', 'sem novo sorteio, nada passa de uma rodada para outra', P);
  const T = await ev(async () => { const g = ninjaStrike, w = ms => new Promise(r => setTimeout(r, ms)), r = Math.random; Math.random = () => 0.001; g.player.hp = 500; g.foxes = []; g.turnPassives(g.player, true); Math.random = r; await w(60); const a = g.foxes.length; for (let i = 0; i < 100 && g.foxes.length; i++) await w(100); return [a, g.foxes.length, !!g.assets.fox, !!g.assets.lvMedal, !!g.assets.lvShuriken]; }); ok(T.join() === '1,0,true,true,true', 'a raposa aparece e some como os selos de mão', T);
  // ---- cartas viradas e nível ----
  await ev(() => { const g = ninjaStrike; g.saveCharacter({ xp: 95 }); g.finish(g.player); }); for (let i = 0; i < 40 && !await ev(() => ninjaStrike.cardsOn); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(400); }
  ok(await ev(() => { const C = ninjaStrike.cards, f = C.hi({ kind: 'item', id: 'frag_kunai' }), t = C.hi({ kind: 'item', id: 'tomoe_fogo_d' }); return f && t && f.name === 'FRAGMENTOS' && t.name === 'TOMOE' && f.bg[0] !== t.bg[0] && !C.hi({ kind: 'gold' }) && !C.hi({ kind: 'item', id: 'carvao' }); }), 'Tomoes em destaque, com cor diferente dos fragmentos');
  await ev(() => { const C = ninjaStrike.cards; C.time = 60; C.t = 0.01; C.mixed = true; C.deck.forEach(x => { x.picked = true; x.at = 0; }); }); await p.waitForTimeout(1200); await shot('cartas');
  ok(await ev(() => !ninjaStrike.levelOn), 'a tela de nível espera as cartas'); await ev(() => { ninjaStrike.cards.closed = true; }); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(100); ok(await ev(() => ninjaStrike.levelOn && ninjaStrike.lvl.from === 1 && ninjaStrike.lvl.to === 2 && ninjaStrike.lvl.gain.length === 5), 'subiu de nível: a tela abre e o Enter não a fecha antes da animação'); await p.waitForTimeout(2300); await shot('nivel');
  await p.keyboard.press('Enter'); await p.waitForTimeout(600); ok(await ev(() => !ninjaStrike.levelOn && ninjaStrike.buttons.some(b => b.id !== 'lvl-ok')), 'depois dela vem o resultado');
  ok(!errs.length, 'sem erros no console', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
