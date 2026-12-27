/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/cabelos_femininos.e2e.js            (SHOTS=pasta salva a grade parada e andando)
   Confere que nenhum dos 30 cabelos femininos cobre a bochecha e a boca (parado e nos quadros da caminhada), que a parte
   de trás continua existindo atrás do corpo (HairCatalog.CUT) e que vale também para a reserva recortada da sheet. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={Config,HairCatalog,PartCatalog};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await p.waitForFunction(() => window.nsLoading && !nsLoading.active, null, { timeout: 60000 });
  await p.waitForFunction(() => { const A = ninjaStrike.assets, F = _X.HairCatalog.FILES.female; return A.bodyImg.female && A.walkImg.female && (A.hairSheets.female || []).filter(Boolean).length === 2 && (A.eyeSheets.female || [])[0] && (A.mouthSheets.female || [])[0] && Object.keys(F).every(id => A.hairFiles['female:' + id]); }, null, { timeout: 60000 });

  const run = () => p.evaluate(() => {
    const A = ninjaStrike.assets, C = A.composer, X = _X, FACE = [660, 950, 210, 160];   // bochechas e boca, abaixo da franja e entre as mechas da frente, em px da base
    C.clear(); const R = 0.25, [x, y, w, h] = FACE, out = { bad: [], noBack: [], empty: [] }, ids = X.PartCatalog.ids('hair', 'female').slice(0, 30);
    const shot = (id, f) => { const c = document.createElement('canvas'); c.width = w * R; c.height = h * R; const g = c.getContext('2d', { willReadFrequently: true }), L = C.lookOf({ body: 'female', hairId: id, eyeId: '01', mouthId: '01' });
      f < 0 ? C.drawLayers(g, L, R, x, y) : C.drawWalkLayers(g, L, f, R, x, y); return g.getImageData(0, 0, c.width, c.height).data; };
    for (const f of [-1, 0, 1, 2, 3]) { const ref = shot('none', f);
      for (const id of ids) { const d = shot(id, f); let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - ref[i]) + Math.abs(d[i + 1] - ref[i + 1]) + Math.abs(d[i + 2] - ref[i + 2]) > 40) n++; if (n) out.bad.push([id, f, n]); } }
    for (const id of Object.keys(X.HairCatalog.CUT.female)) { const q = X.HairCatalog.place('female', id, A); if (!q || !q.back) { out.noBack.push(id); continue; }
      const d = q.back.getContext('2d').getImageData(0, 0, q.back.width, q.back.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; if (n < 500) out.empty.push([id, n]); }
    out.n = ids.length; return out;
  });
  const a = await run();
  ok(a.n === 30 && !a.bad.length, 'os 30 cabelos deixam o rosto limpo, parado e andando', a);
  ok(!a.noBack.length && !a.empty.length, 'a parte separada continua na camada de trás', a);
  if (SHOTS) for (const m of ['parado', 'andando']) fs.writeFileSync(path.join(SHOTS, `cabelos_${m}.png`), Buffer.from((await p.evaluate(m => {
    const C = ninjaStrike.assets.composer, S = 300, c = document.createElement('canvas'); c.width = S * 6; c.height = S * 5; const g = c.getContext('2d'); g.fillStyle = '#7fb8c8'; g.fillRect(0, 0, c.width, c.height);
    _X.PartCatalog.ids('hair', 'female').slice(0, 30).forEach((hairId, i) => { const L = { body: 'female', hairId, eyeId: '01', mouthId: '01' }, x = i % 6 * S, y = (i / 6 | 0) * S;
      if (m === 'parado') g.drawImage(C.portrait(L, S), x, y); else { const [hx, hy, side] = _X.Config.BODIES.female.head, t = document.createElement('canvas'); t.width = t.height = S; C.drawWalkLayers(t.getContext('2d'), C.lookOf(L), i % 4, S / side, hx - side / 2, hy - side / 2); g.drawImage(t, x, y); }
      g.fillStyle = '#000'; g.font = 'bold 22px sans-serif'; g.fillText(hairId, x + 5, y + 22); });
    return c.toDataURL('image/png'); }, m)).split(',')[1], 'base64'));

  // sem os arquivos individuais, o cabelo volta para a sheet e o corte acompanha
  await p.evaluate(() => { const A = ninjaStrike.assets; for (const id of Object.keys(_X.HairCatalog.FILES.female)) delete A.hairFiles['female:' + id]; });
  const s = await run(); ok(!s.bad.length && !s.noBack.length && !s.empty.length, 'o corte vale também para a reserva da sheet', s);
  ok(!errs.length, 'sem erros de página', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
