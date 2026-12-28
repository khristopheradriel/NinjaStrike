/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/tutoriais.e2e.js       (SHOTS=pasta salva capturas)
   Joga todas as aulas obrigatórias na ordem (Ferreiro → Mochila → … → Academia), clicando de verdade nos alvos, e confere que os
   menus só aparecem com a aula deles, que não dá para fechar nem pular e que a aula volta depois de recarregar a vila.          */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  let nshot = 0; const shot = n => SHOTS && p.screenshot({ path: `${SHOTS}/tu_${String(++nshot).padStart(2, '0')}_${n}.png` });
  const ev = (f, a) => p.evaluate(f, a), until = (f, a, t = 40000) => p.waitForFunction(f, a, { timeout: t });
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={Tour,Gear,ValeBots,MissionManager,Config,Forge};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await until(() => window.nsLoading && !nsLoading.active, null, 60000);
  await p.click('#t-reg'); await p.fill('#f-email', 'teste@exemplo.com'); await p.fill('#f-pass', 'segredo1'); await p.fill('#f-conf', 'segredo1'); await p.click('button[type=submit]');
  await until(() => !nsLoading.active && ninjaStrike.ui.screen === 'roster');
  await p.click('.slot.empty'); await p.waitForTimeout(300); await p.click('[data-b=male]'); await p.fill('#c-name', 'Teste'); await p.click('button[type=submit]'); await p.waitForTimeout(400);
  const go = hub => until(h => !nsLoading.active && ninjaStrike.mode === 'village' && ninjaStrike.village.loaded && (!h || ninjaStrike.hubId === h), hub || '');
  const say = () => ev(() => { const e = document.querySelector('.fl-box p'); return e ? e.textContent : ''; }), menus = () => ev(() => ninjaStrike.buttons.filter(b => /^v-(?!home|close)/.test(b.id)).map(b => b.id).sort().join());
  // ---- 1º treino e Ferreiro (a aula do Ferreiro tem o teste dela) ----
  await ev(() => { const g = ninjaStrike, u = g.ui.auth.user, [A] = g.ui.roster.slots(u).filter(Boolean); g.ui.roster.progress(u, A.id, { villageId: 'folha' }); g.ui.renderRoster(); });
  await p.click('.slot.filled .play'); await until(() => !nsLoading.active && ninjaStrike.mode === 'play' && ninjaStrike.tutorial);
  await ev(() => ninjaStrike.finish(ninjaStrike.player)); await ev(() => ninjaStrike.enterVillage()); await go('folha'); await p.waitForTimeout(400);
  ok(await menus() === '', 'antes das aulas nenhum menu aparece na vila', await menus());
  ok(/Ferreiro/.test(await say()) && await ev(() => document.querySelectorAll('.fl-acts button').length) === 1, 'o convite do Ferreiro não tem "Depois"'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok(/Ferreiro/.test(await say()), 'Esc não dispensa a aula');
  await p.click('.fl-acts .gold'); await p.waitForTimeout(300); await p.click('.im-x', { force: true }); await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok(await ev(() => ninjaStrike.forge.open), 'a janela do Ferreiro não fecha no meio da aula');
  await p.click('[data-t=make]'); await p.click('.fg-g1 [data-id=roupa_ninja]'); await p.click('.fg-go'); await p.waitForTimeout(1100); await p.click('.fl-acts .btn'); await p.waitForTimeout(100);
  await p.click('[data-t=up]').catch(() => {}); await p.waitForTimeout(100); await p.click('.fg-g1 .fl-hot'); for (const t of ['terra', 'terra', 'agua', 'fogo']) await p.dblclick(`.fg-g2 [data-id=tomoe_${t}_b]`); await p.click('.fg-go'); await p.waitForTimeout(1100); await p.click('.fl-acts .btn'); await p.waitForTimeout(400);
  const T = () => ev(() => { const t = ninjaStrike.tour; return { on: t.on, id: t.on && t.lesson.id, i: t.i, n: t.on && t.steps.length, way: !!(t.S && t.S.way), wait: !!t.wait, done: _X.Tour.done(ninjaStrike.selected).join() }; });
  let s = await T(); ok(s.id === 'bag' && s.i === 0 && s.done === 'forge' && await menus() === 'v-bag', 'do Ferreiro a aula segue para a Mochila, e só ela aparece', [s, await menus()]);
  // ---- conduz uma aula inteira pelos alvos e botões; em cada passo confere o cartão e os alvos ----
  const bad = [], seen = {};
  const run = async (id, each) => {
    for (let k = 0; k < 60; k++) {
      await until(id => { const t = ninjaStrike.tour; return !t.on || t.lesson.id !== id || (!t.wait && !t.hold && !nsLoading.active && !!document.querySelector('.fl-box')); }, id); await p.waitForTimeout(230);
      const t = await T(); if (!t.on || t.id !== id) return t; const key = `${id}${t.i}${t.way ? 'w' : ''}`; (seen[id] ||= []).push(key); await shot(key);
      const G = await ev(() => { const S = ninjaStrike.tour.S, q = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, b = document.querySelector('.fl-box'), B = q(b), H = [...document.querySelectorAll('.fl-ring,.fl-dash,.fl-hot,.fl-mark')].filter(e => !b.contains(e)).map(q); const over = H.some(r => Math.min(B[2], r[2]) - Math.max(B[0], r[0]) > 3 && Math.min(B[3], r[3]) - Math.max(B[1], r[1]) > 3); return { hot: document.querySelectorAll('.fl-ring,.fl-hot').length, need: !!S.hot, act: !!document.querySelector('.fl-acts .btn'), nb: document.querySelectorAll('.fl-box').length, in: B[0] >= -1 && B[1] >= -1 && B[2] <= innerWidth + 1 && B[3] <= innerHeight + 1, over, win: S.win || '', text: b.querySelector('p').textContent }; });
      if (G.nb !== 1 || !G.in || G.over || (G.need && !G.hot) || !(G.act || G.hot) || !G.text) bad.push([key, G]);
      if (each) await each(t, G);
      if (G.act) await p.click('.fl-acts .btn'); else { const B = p.locator('.eq-info .fl-hot'); await (await B.count() ? B : p.locator('.fl-ring,.fl-hot')).first().click({ timeout: 4000 }); }
      await p.waitForTimeout(120);
    }
    throw Error('a aula não termina: ' + id);
  };
  let n0; await run('bag', async (t, G) => {
    if (t.i === 1) { await p.keyboard.press('Escape'); await p.locator('.im-x').click({ force: true }); await p.mouse.click(4, 4); await p.waitForTimeout(150); ok(await ev(() => ninjaStrike.bag.open && ninjaStrike.tour.i === 1), 'a Mochila não fecha (X, Esc ou fora) durante a aula'); }
    if (t.i === 3) { await p.locator('.im-tab[data-f=all]').click({ force: true }); ok(await ev(() => ninjaStrike.bag.filter === 'outfit'), 'fora do alvo o clique não vale'); }
  });
  ok(await ev(() => _X.Gear.equippedId(ninjaStrike.selected, 'outfit') === 'roupa_ninja'), 'a Roupa Ninja criada ficou equipada');
  await run('status'); await run('look');
  await until(() => ninjaStrike.tour.on && ninjaStrike.tour.lesson.id === 'missions');
  // recarregar no meio: a aula recomeça
  await ev(() => { ninjaStrike.tour.stop(); return ninjaStrike.enterVillage(); }); await go('folha'); await p.waitForTimeout(300); s = await T(); ok(s.id === 'missions' && s.i === 0 && s.done === 'forge,bag,status,look', 'ao voltar para a vila, a aula pendente recomeça', s);
  await run('missions'); await until(() => !nsLoading.active && ninjaStrike.mode === 'play'); ok(await ev(() => ninjaStrike.match.id === 'tutorial2' && ninjaStrike.hubId === 'vale'), 'a aula de avisos leva ao Vale e ao 2º treino');
  await ev(() => ninjaStrike.finish(ninjaStrike.player)); await p.waitForTimeout(1900); const lv = await ev(() => ninjaStrike.levelOn); if (lv) { await p.waitForTimeout(1600); await shot('nivel'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); }
  ok(await ev(() => ninjaStrike.buttons.some(b => b.id === 'to-forge')), 'depois de Shunshin e Vento, volta para a vila'); await shot('fim2');
  await ev(() => ninjaStrike.onButton('to-forge')); await go('folha'); ok(await ev(() => !_X.Tour.done(ninjaStrike.selected).includes('jutsus')), 'aula de Jutsus pendente');
  await run('jutsus'); await until(() => !nsLoading.active && ninjaStrike.mode === 'play'); ok(await ev(() => ninjaStrike.match.id) === 'tutorial3', 'a aula de Jutsus leva ao 3º treino');
  await ev(() => ninjaStrike.finish(ninjaStrike.player)); await ev(() => ninjaStrike.enterVillage('vale')); await go('vale'); await p.waitForTimeout(300);
  await run('items'); await run('ninjas'); ok(await ev(() => ninjaStrike.selected.name === 'Teste'), 'a troca de ninjas volta para o mesmo ninja'); await run('vale');
  s = await T(); ok(!s.on && await menus() === 'v-appearance,v-bag,v-items,v-jutsus,v-missions,v-roster,v-status', 'no fim das aulas do Ebasu todos os menus estão liberados', [s, await menus()]); await p.waitForTimeout(300); await shot('livre');
  // ---- Iruke ----
  await ev(() => { ninjaStrike.saveCharacter({ missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5'] }); return ninjaStrike.enterVillage(); }); await go('folha'); await p.waitForTimeout(200); ok(await ev(() => ninjaStrike.tour.S && ninjaStrike.tour.S.way && document.querySelector('.fl-top b').textContent === 'Iruke'), 'depois do Jutsu de Clone, o Iruke chama para a Academia');
  await run('academy'); await run('places'); s = await T(); ok(!s.on && s.done.split(',').length === 11, 'as 11 aulas concluídas', s);
  ok(!bad.length, 'em todos os passos o cartão cabe na tela, não cobre o alvo e há como continuar', bad); console.log('passos:', Object.entries(seen).map(([k, v]) => `${k} ${v.length}`).join(', '));
  await ev(() => ninjaStrike.enterVillage()); await go('folha'); await p.waitForTimeout(300); ok(!(await T()).on, 'as aulas não se repetem');
  // ---- uma aula pendente não prende o teclado na batalha ----
  await ev(() => { ninjaStrike.tour.on = false; ninjaStrike.saveCharacter({ lessons: _X.Tour.done(ninjaStrike.selected).filter(x => x !== 'places') }); return ninjaStrike.enterVillage(); }); await go('folha'); await p.waitForTimeout(300); const pend = (await T()).on; await ev(() => ninjaStrike.startArena()); await until(() => !nsLoading.active && ninjaStrike.mode === 'play'); await p.waitForTimeout(400); ok(pend && await ev(() => !ninjaStrike.tour.on && !ninjaStrike.overlay() && !document.querySelector('.fl-box')), 'na batalha a aula sai da frente');
  // ---- quem já jogava antes das aulas ----
  const V = await ev(() => { const T = _X.Tour, q = o => (T.next(o) || {}).id || '-'; return [q({ tutorialCompleted: true, missions: ['tutorial2', 'tutorial3', 'tutorial4', 'tutorial5', 'neruto1'] }), q({ tutorialCompleted: true, missions: ['tutorial2', 'tutorial3'] }), q({ tutorialCompleted: true, missions: [] }), q({ tutorialCompleted: false })]; });
  ok(V.join() === '-,items,forge,-', 'ninja antigo só faz as aulas do ponto em que está', V);
  ok(!errs.length, 'sem erros no console', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
