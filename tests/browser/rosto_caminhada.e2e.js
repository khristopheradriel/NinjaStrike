/* Teste no navegador (opcional; precisa do Playwright e da pasta servida por http):
     python3 -m http.server 8765        (na raiz do repositório)
     node tests/browser/rosto_caminhada.e2e.js
   Confere que o rosto dos quadros da caminhada é igual ao da arte parada (sem a sobrancelha, os olhos e a boca de rascunho
   das folhas), nos dois gêneros, sem roupa e com cada roupa, e que a troca não deixa buraco na cabeça. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html';
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (c, m, x = '') => { console.log(c ? 'ok    ' : 'FALHOU', m, c ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace('class AccountUI {', 'window._X={Config};\nclass AccountUI {');
  await p.route('**/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await p.goto(URL); await p.waitForFunction(() => window.nsLoading && !nsLoading.active, null, { timeout: 60000 });
  const sheets = () => Object.entries(_X.Config.GEAR_ITEMS).flatMap(([id, it]) => Object.entries(it.art || {}).filter(([, a]) => a.walk).map(([b]) => [b, id]));
  await p.waitForFunction(`(() => { const A = ninjaStrike.assets, L = (${sheets})(); return A.walkImg.female && A.walkImg.male && L.every(([b, id]) => A.outfitWalk[id + ':' + b] && A.outfitImg[id + ':' + b]); })()`, null, { timeout: 60000 });
  const list = [['female', null], ['male', null], ...await p.evaluate(`(${sheets})()`)];
  const R = await p.evaluate(list => {
    const A = ninjaStrike.assets, C = A.composer, S = 0.25, bad = [], holes = []; C.bases.clear();
    const box = [430, 610, 560, 440], W = box[2] * S, H = box[3] * S;   // testa, olhos e boca, em px da base
    const read = fn => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); fn(g); return g.getImageData(0, 0, W, H).data; };
    for (const [body, outfit] of list) { const img = A.bodyImg[body], ref = read(g => g.drawImage(C.baseAt(body, S, outfit), -box[0] * S, -box[1] * S, img.width * S, img.height * S));
      for (let f = 0; f < 4; f++) { const r = C.walkRect(body, f, outfit), o = C.walkBob(body, f, outfit);
        const d = read(g => g.drawImage(C.walkCut(body, f, S, outfit), (r.x - o.x - box[0]) * S, (r.y - o.y - box[1]) * S, r.w * S, r.h * S)); let n = 0, h = 0;
        for (let i = 0; i < d.length; i += 4) { const px = box[0] + (i / 4 % W) / S, py = box[1] + Math.floor(i / 4 / W) / S; if (py >= 1000 && (px < 490 || px > 950)) continue;   // traço do queixo
          if (d[i + 3] < 250 && ref[i + 3] > 254) h++; if (Math.abs(d[i] - ref[i]) + Math.abs(d[i + 1] - ref[i + 1]) + Math.abs(d[i + 2] - ref[i + 2]) > 60) n++; }
        if (n > 20) bad.push([body, outfit, f, n]); if (h > 20) holes.push([body, outfit, f, h]); } }
    return { bad, holes };
  }, list);
  ok(list.length >= 6 && !R.bad.length, `rosto da caminhada igual ao parado (${list.length} folhas × 4 quadros)`, R.bad); ok(!R.holes.length, 'sem buracos na cabeça', R.holes);
  ok(!errs.length, 'sem erros de página', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
