/* Ficha Técnica 360 · Pratos em 3D (three.js), modelados em código.
 * Cada prato é montado aqui com geometria procedural: superfícies deformadas por ruído, bordas arredondadas,
 * grãos de arroz e gergelim espalhados um a um, e texturas desenhadas em canvas (nenhuma imagem externa).
 * Expõe: FT.p3d.MODELOS, criar(id), thumb(id), mostrar(el, id), esconder(), mesa(el, ids, aoMudar), modeloDe(item)
 */
(function () {
  window.FT = window.FT || {};
  const T = window.THREE;
  if (!T) { FT.p3d = null; return; }
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;

  /* ---------- aleatório reproduzível ---------- */
  let semente = 1;
  const R = () => { semente = (semente + 0x6D2B79F5) | 0; let t = Math.imul(semente ^ (semente >>> 15), 1 | semente); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rs = (a, b) => a + (b - a) * R();
  const esc = arr => arr[(R() * arr.length) | 0];
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const PI = Math.PI, TAU = PI * 2;
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const Y = V3(0, 1, 0);

  /* ---------- ruído 3D suave (value noise) e fbm ---------- */
  const PERM = new Uint8Array(512);
  (() => { let s = 20261214; const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; })();
  const hv = (x, y, z) => PERM[(PERM[(PERM[x & 255] + y) & 255] + z) & 255] / 127.5 - 1;
  const lerp = (a, b, t) => a + (b - a) * t;
  function ruido(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    return lerp(lerp(lerp(hv(xi, yi, zi), hv(xi + 1, yi, zi), u), lerp(hv(xi, yi + 1, zi), hv(xi + 1, yi + 1, zi), u), v),
      lerp(lerp(hv(xi, yi, zi + 1), hv(xi + 1, yi, zi + 1), u), lerp(hv(xi, yi + 1, zi + 1), hv(xi + 1, yi + 1, zi + 1), u), v), w);
  }
  function fbm(x, y, z, oit = 4) { let a = .5, f = 1, s = 0, n = 0; for (let i = 0; i < oit; i++) { s += a * ruido(x * f, y * f, z * f); n += a; a *= .5; f *= 2.03; } return s / n; }

  /* ---------- texturas desenhadas em canvas ---------- */
  const TX = {};
  function tex(chave, w, h, desenhar, repetir) {
    if (TX[chave]) return TX[chave];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); const s0 = semente; semente = hash(chave); desenhar(g, w, h); semente = s0;
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    if (repetir) t.wrapS = t.wrapT = T.RepeatWrapping;
    TX[chave] = t; return t;
  }
  const rep = (t, x, y) => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(x, y); return c; };
  const elipse = (g, x, y, rx, ry, a, cor) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fillStyle = cor; g.fill(); g.restore(); };
  const pontos = (g, w, h, n, cores, tam = 1.5) => { for (let i = 0; i < n; i++) { g.fillStyle = cores[(R() * cores.length) | 0]; g.fillRect(R() * w, R() * h, tam * rs(.5, 1.5), tam * rs(.5, 1.5)); } };
  const mancha = (g, x, y, r, cor) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, cor); rg.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)')); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); };

  const X = {
    ruido: () => tex('ruido', 256, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 128 + 110 * fbm(x / 22, y / 22, 3.3, 5); const i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }, true),
    arroz: () => tex('arroz', 256, 256, (g, w, h) => {
      g.fillStyle = '#e6e0d2'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) { const x = R() * w, y = R() * h, a = R() * PI; elipse(g, x + 1, y + 1.5, 6.5, 2.8, a, 'rgba(140,130,110,.35)'); elipse(g, x, y, 6, 2.6, a, R() < .5 ? '#fbfaf5' : '#f1ede2'); }
    }, true),
    nori: () => tex('nori', 256, 256, (g, w, h) => {
      g.fillStyle = '#18221a'; g.fillRect(0, 0, w, h);
      pontos(g, w, h, 6000, ['rgba(52,74,46,.55)', 'rgba(6,10,6,.6)', 'rgba(74,96,62,.35)', 'rgba(30,48,34,.5)'], 1.7);
      g.strokeStyle = 'rgba(90,110,80,.16)'; for (let i = 0; i < 50; i++) { g.beginPath(); const y = R() * h; g.moveTo(0, y); g.lineTo(w, y + rs(-6, 6)); g.lineWidth = rs(.5, 1.5); g.stroke(); }
    }, true),
    salmao: () => tex('salmao', 512, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#e9612b'); gr.addColorStop(.5, '#f47e45'); gr.addColorStop(1, '#ec6a32');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = -3; i < 14; i++) {
        const x0 = i * 40 + rs(-6, 6);
        g.beginPath(); g.moveTo(x0, 0); g.bezierCurveTo(x0 + 55, h * .28, x0 - 30, h * .62, x0 + 38, h);
        g.lineWidth = rs(5, 9); g.strokeStyle = 'rgba(255,226,206,.92)'; g.stroke();
        g.lineWidth = rs(10, 16); g.strokeStyle = 'rgba(255,190,150,.25)'; g.stroke();
      }
      pontos(g, w, h, 900, ['rgba(255,170,120,.25)', 'rgba(200,70,30,.22)'], 2.5);
    }, true),
    atum: () => tex('atum', 512, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#9c1430'); gr.addColorStop(.5, '#bd2640'); gr.addColorStop(1, '#a51a33');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = -2; i < 16; i++) { g.beginPath(); const x0 = i * 34; g.moveTo(x0, 0); g.bezierCurveTo(x0 + 40, h * .3, x0 - 20, h * .7, x0 + 26, h); g.lineWidth = rs(1.5, 3.5); g.strokeStyle = 'rgba(240,150,160,.28)'; g.stroke(); }
      pontos(g, w, h, 1200, ['rgba(255,120,130,.15)', 'rgba(90,0,20,.25)'], 2);
    }, true),
    corteUramaki: () => tex('corteUramaki', 256, 256, (g, w) => {
      const c = w / 2;
      g.save(); g.beginPath(); g.arc(c, c, c, 0, TAU); g.clip(); g.drawImage(X.arroz().image, 0, 0);
      g.beginPath(); g.arc(c, c, c * .6, 0, TAU); g.lineWidth = 8; g.strokeStyle = '#141d16'; g.stroke(); g.restore();
    }),
    corteHosso: () => tex('corteHosso', 256, 256, (g, w) => {
      const c = w / 2;
      g.save(); g.beginPath(); g.arc(c, c, c, 0, TAU); g.clip(); g.drawImage(X.arroz().image, 0, 0); g.restore();
      g.beginPath(); g.arc(c, c, c - 5, 0, TAU); g.lineWidth = 10; g.strokeStyle = '#141d16'; g.stroke();
    }),
    madeira: () => tex('madeira', 512, 512, (g, w, h) => {
      g.fillStyle = '#b07a44'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { g.beginPath(); const y = R() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * .018 + i) * 7 + rs(-1.5, 1.5)); g.lineWidth = rs(.8, 3.5); g.strokeStyle = R() < .55 ? 'rgba(95,52,20,.26)' : 'rgba(225,178,118,.2)'; g.stroke(); }
      for (let i = 0; i < 4; i++) { const x = R() * w, y = R() * h; for (let k = 6; k > 0; k--) elipse(g, x, y, k * 5, k * 2.2, 0, `rgba(110,60,25,${.07 * k / 6})`); }
    }, true),
    ardosia: () => tex('ardosia', 512, 512, (g, w, h) => {
      g.fillStyle = '#25262b'; g.fillRect(0, 0, w, h);
      pontos(g, w, h, 9000, ['rgba(72,74,82,.45)', 'rgba(12,12,15,.55)', 'rgba(95,97,105,.25)'], 2.2);
      g.strokeStyle = 'rgba(80,82,92,.25)'; for (let i = 0; i < 40; i++) { g.beginPath(); const y = R() * h; g.moveTo(0, y); g.lineTo(w, y + rs(-20, 20)); g.lineWidth = rs(.5, 2); g.stroke(); }
    }, true),
    borda: () => tex('borda', 256, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c4823c'); gr.addColorStop(.5, '#e0aa62'); gr.addColorStop(1, '#b97a39');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) mancha(g, R() * w, R() * h, rs(3, 10), 'rgba(110,52,16,.55)');
      pontos(g, w, h, 600, ['rgba(255,232,190,.35)'], 1.5);
    }, true),
    topoPizza: tipo => tex('topoPizza-' + tipo, 1024, 1024, (g, w) => {
      const c = w / 2;
      // massa (fração 0,86 a 1 do raio) com manchas de forno
      const gm = g.createRadialGradient(c, c, c * .84, c, c, c); gm.addColorStop(0, '#d7a35c'); gm.addColorStop(.45, '#c98739'); gm.addColorStop(.8, '#b26f2c'); gm.addColorStop(1, '#9a5c22');
      g.fillStyle = gm; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
      for (let i = 0; i < 260; i++) { const a = R() * TAU, r = c * rs(.87, .99); mancha(g, c + Math.cos(a) * r, c + Math.sin(a) * r, rs(4, 16), `rgba(${R() < .3 ? '40,22,10' : '120,62,20'},${rs(.3, .7).toFixed(2)})`); }
      pontos(g, w, w, 2500, ['rgba(250,225,180,.35)', 'rgba(90,50,20,.3)'], 2);
      if (tipo === 'chocolate') {
        const gr = g.createRadialGradient(c - 90, c - 90, 10, c, c, c * .9); gr.addColorStop(0, '#6e3c22'); gr.addColorStop(1, '#3b1d10');
        g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * .87, 0, TAU); g.fill();
        for (let i = 0; i < 80; i++) elipse(g, c + rs(-380, 380), c + rs(-380, 380), rs(14, 46), rs(5, 14), R() * PI, 'rgba(150,90,55,.22)');
        return;
      }
      // molho aparecendo na borda do queijo
      g.fillStyle = '#a8291a'; g.beginPath(); g.arc(c, c, c * .875, 0, TAU); g.fill();
      for (let i = 0; i < 160; i++) { const a = R() * TAU, r = c * rs(.78, .87); mancha(g, c + Math.cos(a) * r, c + Math.sin(a) * r, rs(5, 12), 'rgba(120,20,10,.5)'); }
      // queijo derretido com bolhas tostadas
      const cq = tipo === 'frango' ? '#f6e2a8' : '#f3cf6a';
      g.fillStyle = cq; g.beginPath();
      for (let a = 0; a <= TAU + .01; a += .02) { const r = c * (.83 + .025 * Math.sin(a * 11) + .018 * Math.sin(a * 29 + 1) + .01 * Math.sin(a * 53)); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
      g.fill();
      for (let i = 0; i < 380; i++) { const a = R() * TAU, r = Math.sqrt(R()) * c * .8; elipse(g, c + Math.cos(a) * r, c + Math.sin(a) * r, rs(12, 40), rs(7, 22), R() * PI, R() < .5 ? 'rgba(255,238,170,.55)' : 'rgba(226,170,70,.4)'); }
      for (let i = 0; i < 110; i++) { const a = R() * TAU, r = Math.sqrt(R()) * c * .8, x = c + Math.cos(a) * r, y = c + Math.sin(a) * r; const rr = rs(8, 26); mancha(g, x, y, rr, 'rgba(176,100,30,.7)'); if (R() < .35) mancha(g, x, y, rr * .4, 'rgba(110,55,15,.7)'); }
      for (let i = 0; i < 60; i++) { const a = R() * TAU, r = Math.sqrt(R()) * c * .78; mancha(g, c + Math.cos(a) * r, c + Math.sin(a) * r, rs(6, 14), 'rgba(225,120,40,.35)'); }
    }),
    calabresa: () => tex('calabresa', 256, 256, (g, w) => {
      const c = w / 2; const gr = g.createRadialGradient(c, c, 10, c, c, c); gr.addColorStop(0, '#cf5c63'); gr.addColorStop(.85, '#a83a45'); gr.addColorStop(1, '#5e1820');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 70; i++) { const a = R() * TAU, r = Math.sqrt(R()) * c * .8; elipse(g, c + Math.cos(a) * r, c + Math.sin(a) * r, rs(4, 10), rs(3, 8), R() * PI, R() < .8 ? '#f4d6cd' : '#e9b9ad'); }
      pontos(g, w, w, 300, ['rgba(60,10,10,.4)'], 2.5);
      g.beginPath(); g.arc(c, c, c - 6, 0, TAU); g.lineWidth = 12; g.strokeStyle = '#5a1720'; g.stroke();
    }),
    tomate: () => tex('tomate', 256, 256, (g, w) => {
      const c = w / 2; g.fillStyle = '#c4261d'; g.fillRect(0, 0, w, w);
      const gr = g.createRadialGradient(c, c, 10, c, c, c - 12); gr.addColorStop(0, '#f06a52'); gr.addColorStop(1, '#de3c2c'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, c - 14, 0, TAU); g.fill();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .2; elipse(g, c + Math.cos(a) * 58, c + Math.sin(a) * 58, 34, 22, a, 'rgba(250,160,120,.9)'); for (let k = 0; k < 7; k++) elipse(g, c + Math.cos(a) * rs(44, 70), c + Math.sin(a) * rs(44, 70), 5, 3, a, '#f5d777'); }
      g.fillStyle = '#e44a3a'; g.beginPath(); g.arc(c, c, 22, 0, TAU); g.fill();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .2 + TAU / 12; g.strokeStyle = '#e0483a'; g.lineWidth = 9; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * 100, c + Math.sin(a) * 100); g.stroke(); }
    }),
    paoTopo: () => tex('paoTopo', 256, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8e4512'); gr.addColorStop(.3, '#a9581b'); gr.addColorStop(.62, '#c77a32'); gr.addColorStop(.86, '#e0a95c'); gr.addColorStop(1, '#efcb8e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 140; i++) mancha(g, R() * w, R() * h * .8, rs(4, 14), 'rgba(140,70,20,.25)');
      pontos(g, w, h, 1500, ['rgba(255,230,190,.25)', 'rgba(110,55,15,.2)'], 2);
    }),
    paoBase: () => tex('paoBase', 256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e9b56d'); gr.addColorStop(1, '#c98a44');
      g.fillStyle = gr; g.fillRect(0, 0, w, h); pontos(g, w, h, 900, ['rgba(255,230,190,.3)', 'rgba(110,55,15,.2)'], 2);
    }),
    miolo: () => tex('miolo', 256, 256, (g, w, h) => {
      g.fillStyle = '#f0d59e'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) elipse(g, R() * w, R() * h, rs(1.5, 5), rs(1, 3), R() * PI, R() < .6 ? 'rgba(196,150,82,.55)' : 'rgba(255,244,216,.7)');
    }),
    carne: () => tex('carne', 512, 512, (g, w, h) => {
      g.fillStyle = '#4d2817'; g.fillRect(0, 0, w, h);
      pontos(g, w, h, 16000, ['rgba(120,66,38,.55)', 'rgba(28,14,8,.65)', 'rgba(150,92,56,.35)', 'rgba(70,36,20,.5)'], 2.8);
      for (let i = 0; i < 60; i++) mancha(g, R() * w, R() * h, rs(8, 22), 'rgba(20,10,5,.35)');
    }, true),
    grelha: cor => tex('grelha-' + cor, 512, 512, (g, w, h) => {
      g.fillStyle = cor; g.fillRect(0, 0, w, h);
      pontos(g, w, h, 6000, ['rgba(255,240,210,.22)', 'rgba(90,50,20,.25)'], 3);
      for (let i = 0; i < 40; i++) mancha(g, R() * w, R() * h, rs(10, 30), 'rgba(140,80,30,.25)');
      g.lineCap = 'round';
      for (let i = -6; i < 16; i++) { g.beginPath(); g.moveTo(i * 44, 0); g.lineTo(i * 44 + 140, h); g.lineWidth = 15; g.strokeStyle = 'rgba(60,28,10,.55)'; g.stroke(); g.lineWidth = 8; g.strokeStyle = 'rgba(40,18,6,.75)'; g.stroke(); }
    }, true),
    alface: () => tex('alface', 512, 512, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#d9efb0'); gr.addColorStop(.45, '#94cc58'); gr.addColorStop(1, '#5fa333');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.lineCap = 'round';
      for (let i = 0; i < 22; i++) { const a = i * TAU / 22 + rs(-.05, .05); g.beginPath(); g.moveTo(w / 2, h / 2); g.quadraticCurveTo(w / 2 + Math.cos(a + .25) * 120, h / 2 + Math.sin(a + .25) * 120, w / 2 + Math.cos(a) * 260, h / 2 + Math.sin(a) * 260); g.lineWidth = rs(3, 6); g.strokeStyle = 'rgba(235,250,200,.7)'; g.stroke(); }
      pontos(g, w, h, 2000, ['rgba(50,120,30,.3)', 'rgba(190,230,140,.3)'], 3);
    }),
    folha: cor => tex('folha-' + cor, 256, 256, (g, w, h) => {
      g.fillStyle = cor; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
      g.lineWidth = 1.5; for (let i = 1; i < 9; i++) { const x = i * w / 9; g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 18, h / 2 - 40, x + 40, 10); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 18, h / 2 + 40, x + 40, h - 10); g.stroke(); }
      pontos(g, w, h, 900, ['rgba(0,40,0,.18)', 'rgba(255,255,255,.08)'], 2);
    }),
    bacon: () => tex('bacon', 512, 128, (g, w, h) => {
      const faixas = [['#8f2a2e', 22], ['#f0cdb9', 12], ['#a63b3d', 20], ['#ecd1bd', 10], ['#7e2428', 18], ['#e7c4ac', 14], ['#952f32', 32]];
      let y = 0; faixas.forEach(([c, hh], i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * .03 + i) * 4); g.lineTo(w, y + hh + 6); g.lineTo(0, y + hh + 6); g.fill(); y += hh; });
      for (let i = 0; i < 50; i++) mancha(g, R() * w, R() * h, rs(6, 18), 'rgba(70,20,10,.4)');
    }),
    caixaFritas: () => tex('caixaFritas', 512, 256, (g, w, h) => {
      g.fillStyle = '#0f1b3d'; g.fillRect(0, 0, w, h);
      const ouro = g.createLinearGradient(0, 0, w, 0); ouro.addColorStop(0, '#9a6c20'); ouro.addColorStop(.5, '#edd08a'); ouro.addColorStop(1, '#a0741f');
      g.fillStyle = ouro; g.fillRect(0, h * .66, w, 12); g.fillRect(0, h * .74, w, 4);
      g.strokeStyle = ouro; g.lineWidth = 7; for (let k = 0; k < 2; k++) { const x = w * (.25 + k * .5); g.beginPath(); g.arc(x, h * .36, 30, .3, TAU - .5); g.stroke(); }
      pontos(g, w, h, 1500, ['rgba(255,255,255,.04)'], 2);
    }),
    lata: () => tex('lata', 1024, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c4131f'); gr.addColorStop(.5, '#d81e2a'); gr.addColorStop(1, '#b01019');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d9d9dc'; g.fillRect(0, 0, w, 28); g.fillRect(0, h - 28, w, 28);
      g.fillStyle = '#f6f2ea'; g.beginPath(); g.moveTo(0, 300); for (let x = 0; x <= w; x += 8) g.lineTo(x, 300 + Math.sin(x / w * TAU * 2) * 34); g.lineTo(w, 350); for (let x = w; x >= 0; x -= 8) g.lineTo(x, 350 + Math.sin(x / w * TAU * 2 + .5) * 34); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold italic 120px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('Refri', w * .25, 230); g.fillText('Refri', w * .75, 230);
      g.font = 'bold 34px Arial, sans-serif'; g.fillText('350 ml', w * .25, 440); g.fillText('350 ml', w * .75, 440);
      for (let i = 0; i < 160; i++) mancha(g, R() * w, rs(40, h - 40), rs(2, 6), 'rgba(255,255,255,.45)');
    }),
    citrico: () => tex('citrico', 256, 256, (g, w) => {
      const c = w / 2; g.fillStyle = '#8fbf2f'; g.fillRect(0, 0, w, w);
      g.fillStyle = '#f2f6d6'; g.beginPath(); g.arc(c, c, c - 9, 0, TAU); g.fill();
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10; g.fillStyle = '#d4e870'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c - 18, a + .05, a + TAU / 10 - .05); g.fill(); for (let k = 0; k < 14; k++) { const aa = a + rs(.1, TAU / 10 - .1), r = rs(20, c - 24); elipse(g, c + Math.cos(aa) * r, c + Math.sin(aa) * r, 4, 1.5, aa, 'rgba(240,250,190,.7)'); } }
    }),
    canudo: () => tex('canudo', 64, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c99a42'; for (let y = -64; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 24); g.lineTo(w, y + 36); g.lineTo(0, y + 12); g.fill(); } }, true),
    molhoFeijao: () => tex('molhoFeijao', 256, 256, (g, w, h) => { g.fillStyle = '#3a1f13'; g.fillRect(0, 0, w, h); pontos(g, w, h, 2500, ['rgba(110,60,35,.5)', 'rgba(20,10,5,.5)'], 3); }, true),
    aluminio: () => tex('aluminio', 512, 256, (g, w, h) => {
      g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '90,95,105'},${rs(.05, .22).toFixed(2)})`; g.fillRect(x, 0, 2, h); }
      pontos(g, w, h, 2000, ['rgba(255,255,255,.2)', 'rgba(80,85,95,.2)'], 2);
    }, true)
  };

  /* ---------- materiais ---------- */
  const MC = {};
  const mat = (chave, f) => MC[chave] || (MC[chave] = f());
  const std = o => new T.MeshStandardMaterial(Object.assign({ roughness: .6, metalness: 0, side: T.DoubleSide }, o));
  const fis = o => new T.MeshPhysicalMaterial(Object.assign({ roughness: .5, metalness: 0, side: T.DoubleSide }, o));
  const M = {
    louca: () => mat('louca', () => fis({ color: '#f8f7f3', roughness: .2, clearcoat: .8, clearcoatRoughness: .15 })),
    loucaEscura: () => mat('loucaEscura', () => fis({ color: '#1a2036', roughness: .25, clearcoat: 1, clearcoatRoughness: .1 })),
    ardosia: () => mat('ardosia', () => std({ map: rep(X.ardosia(), 1, 1), bumpMap: rep(X.ardosia(), 1, 1), bumpScale: .6, roughness: .85, side: T.FrontSide })),
    madeira: () => mat('madeira', () => std({ map: rep(X.madeira(), 1, 1), bumpMap: rep(X.madeira(), 1, 1), bumpScale: .3, roughness: .7 })),
    arroz: (rx = 1, ry = 1) => mat('arroz' + rx + ry, () => std({ map: rep(X.arroz(), rx, ry), bumpMap: rep(X.arroz(), rx, ry), bumpScale: .8, roughness: .8 })),
    grao: () => mat('grao', () => fis({ color: '#ffffff', roughness: .42, clearcoat: .25, side: T.FrontSide })),
    gergelim: () => mat('gergelim', () => std({ color: '#ffffff', roughness: .45, side: T.FrontSide })),
    nori: () => mat('nori', () => std({ map: rep(X.nori(), 3, 2), bumpMap: rep(X.nori(), 3, 2), bumpScale: .9, roughness: .72 })),
    salmao: () => mat('salmao', () => fis({ map: X.salmao(), roughness: .32, clearcoat: .55, clearcoatRoughness: .3 })),
    atum: () => mat('atum', () => fis({ map: X.atum(), roughness: .3, clearcoat: .6, clearcoatRoughness: .25 })),
    cream: () => mat('cream', () => fis({ color: '#fbf8ee', roughness: .38, clearcoat: .3 })),
    aluminio: () => mat('aluminio', () => std({ map: rep(X.aluminio(), 3, 1), bumpMap: rep(X.ruido(), 3, 2), bumpScale: .4, color: '#e9ebef', metalness: .7, roughness: .5 })),
    ouro: () => mat('ouro', () => std({ color: '#c9973a', metalness: 1, roughness: .28 })),
    marinho: () => mat('marinho', () => std({ color: '#0b1530', roughness: .3, metalness: .15 })),
    fritura: () => mat('fritura', () => std({ color: '#ffffff', vertexColors: true, roughness: .55, bumpMap: rep(X.ruido(), 2, 2), bumpScale: .4 }))
  };

  /* ---------- ferramentas de modelagem ---------- */
  const malha = (geo, m) => new T.Mesh(geo, m);
  const add = (g, o, x = 0, y = 0, z = 0) => { o.position.x += x; o.position.y += y; o.position.z += z; g.add(o); return o; };
  const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), typeof s === 'number' ? V3(s, s, s) : s);

  /* desloca cada vértice por uma função da posição (vértices repetidos andam juntos, sem rachaduras) */
  function costura(geo) {
    const p = geo.attributes.position, n = geo.attributes.normal, mapa = new Map();
    for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4); (mapa.get(k) || mapa.set(k, []).get(k)).push(i); }
    const a = V3(), b = V3();
    mapa.forEach(lista => {
      if (lista.length < 2) return;
      lista.forEach(i => { a.fromBufferAttribute(n, i); const soma = V3(); lista.forEach(j => { b.fromBufferAttribute(n, j); if (a.dot(b) > .6) soma.add(b); }); soma.normalize(); n.setXYZ(i, soma.x, soma.y, soma.z); });
    });
    n.needsUpdate = true; return geo;
  }
  function deformar(geo, f) { const p = geo.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v, i); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return costura(geo); }
  /* superfície paramétrica u,v ∈ [0,1] */
  function superficie(nu, nv, f) {
    const pos = [], uv = [], idx = [], p = V3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; f(u, v, p); pos.push(p.x, p.y, p.z); uv.push(u, v); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return costura(g);
  }
  /* caixa com cantos arredondados (normais suaves) */
  function caixaArred(w, h, d, r, s = 5) {
    r = Math.min(r, w / 2, h / 2, d / 2) * .999;
    const g = new T.BoxGeometry(w, h, d, s * 2, s * 2, s * 2), p = g.attributes.position, n = g.attributes.normal;
    const lim = V3(w / 2 - r, h / 2 - r, d / 2 - r), neg = lim.clone().negate(), v = V3(), c = V3(), dir = V3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.copy(v).clamp(neg, lim); dir.subVectors(v, c);
      if (dir.lengthSq() < 1e-12) dir.fromBufferAttribute(n, i); dir.normalize();
      p.setXYZ(i, c.x + dir.x * r, c.y + dir.y * r, c.z + dir.z * r); n.setXYZ(i, dir.x, dir.y, dir.z);
    }
    return g;
  }
  const torno = (pts, segs = 96) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), segs);
  /* coordenadas de textura vistas de cima (para pizza, queijo, ovo) */
  function uvPlanar(geo, raio, cx = 0, cz = 0) { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - cx) / (2 * raio) + .5; uv[i * 2 + 1] = .5 - (p.getZ(i) - cz) / (2 * raio); } geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); return geo; }
  /* cor por vértice */
  function coresVertice(geo, f) { const p = geo.attributes.position, c = new Float32Array(p.count * 3), v = V3(), col = new T.Color(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v, col); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } geo.setAttribute('color', new T.BufferAttribute(c, 3)); return geo; }

  /* sorteia pontos sobre a superfície de uma geometria, proporcional à área */
  function amostrador(geo) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, idx = geo.index, n = idx ? idx.count / 3 : pos.count / 3;
    const tri = new Uint32Array(n * 3), ac = new Float64Array(n); let tot = 0;
    const a = V3(), b = V3(), c = V3(), t1 = V3(), t2 = V3();
    for (let i = 0; i < n; i++) {
      const ia = idx ? idx.getX(i * 3) : i * 3, ib = idx ? idx.getX(i * 3 + 1) : i * 3 + 1, ic = idx ? idx.getX(i * 3 + 2) : i * 3 + 2;
      tri[i * 3] = ia; tri[i * 3 + 1] = ib; tri[i * 3 + 2] = ic;
      a.fromBufferAttribute(pos, ia); b.fromBufferAttribute(pos, ib); c.fromBufferAttribute(pos, ic);
      tot += t1.subVectors(b, a).cross(t2.subVectors(c, a)).length() / 2; ac[i] = tot;
    }
    return (P, N) => {
      const r = R() * tot; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (ac[m] < r) lo = m + 1; else hi = m; }
      const ia = tri[lo * 3], ib = tri[lo * 3 + 1], ic = tri[lo * 3 + 2]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v;
      P.set(0, 0, 0).addScaledVector(a.fromBufferAttribute(pos, ia), w).addScaledVector(b.fromBufferAttribute(pos, ib), u).addScaledVector(c.fromBufferAttribute(pos, ic), v);
      N.set(0, 0, 0).addScaledVector(a.fromBufferAttribute(nor, ia), w).addScaledVector(b.fromBufferAttribute(nor, ib), u).addScaledVector(c.fromBufferAttribute(nor, ic), v).normalize();
    };
  }
  /* junta muitas peças pequenas iguais (grãos, sementes, ervas) numa só malha instanciada */
  function coletor(geo, m) {
    const ms = [], cs = [], d = new T.Object3D();
    return {
      add(pos, quat, esc, cor) { d.position.copy(pos); d.quaternion.copy(quat); d.scale.copy(esc); d.updateMatrix(); ms.push(d.matrix.clone()); cs.push(cor || '#ffffff'); },
      malha() {
        const im = new T.InstancedMesh(geo, m, Math.max(ms.length, 1)); const c = new T.Color();
        ms.forEach((mm, i) => { im.setMatrixAt(i, mm); im.setColorAt(i, c.set(cs[i])); });
        if (!ms.length) im.count = 0;
        if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.userData.instancias = true; return im;
      }
    };
  }
  const QT = new T.Quaternion(), QT2 = new T.Quaternion(), QT3 = new T.Quaternion(), EU = new T.Euler();
  /* espalha n peças sobre a superfície: deitadas na superfície, girando à vontade */
  function espalhar(geo, n, col, { filtro, alt = .5, tam, cor, incl = .35 }) {
    const am = amostrador(geo), P = V3(), N = V3(), E = V3(); let ok = 0, t = 0;
    while (ok < n && t < n * 12) {
      t++; am(P, N); if (filtro && !filtro(P, N)) continue;
      QT.setFromUnitVectors(Y, N); QT2.setFromAxisAngle(Y, R() * TAU); QT3.setFromEuler(EU.set(rs(-incl, incl), 0, rs(-incl, incl)));
      QT.multiply(QT2).multiply(QT3);
      const s = tam(); E.set(s[0], s[1], s[2]);
      col.add(P.clone().addScaledVector(N, s[1] * alt), QT, E, typeof cor === 'function' ? cor() : cor); ok++;
    }
  }
  const GRAO = new T.SphereGeometry(1, 9, 6);
  const CORES_ARROZ = ['#fbfaf5', '#f6f3ea', '#efeadf', '#fffdf8', '#f3efe5'];
  const corArroz = () => esc(CORES_ARROZ);
  const tamGrao = (k = 1) => () => [.031 * k * rs(.85, 1.15), .0125 * k, .015 * k * rs(.9, 1.1)];
  const tamGergelim = () => [.013, .0045, .0085];
  const corGergelim = () => R() < .8 ? esc(['#ecdaa8', '#e3cb90', '#f1e2b8']) : '#2a231f';
  const nGraos = (geo, dens) => { const am = geo.boundingSphere || (geo.computeBoundingSphere(), geo.boundingSphere); return Math.round(dens * am.radius * am.radius); };
  void nGraos;

  /* ---------- peças de apoio ---------- */
  function prato(r = 1.05) {
    const pts = []; const perfil = [[0, .042], [r * .6, .042], [r * .66, .046], [r * .72, .06], [r * .86, .09], [r * .95, .108], [r, .112], [r * .995, .1], [r * .94, .088], [r * .74, .036], [r * .68, .012], [r * .62, 0], [0, 0]];
    perfil.forEach(p => pts.push(p));
    const geo = new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(p[0], p[1]))).getPoints(80), 128);
    return malha(geo, M.louca());
  }
  function tigela(r = .82, h = .42, m = M.louca()) {
    const perfil = [[0, .06], [r * .45, .06], [r * .7, h * .4], [r * .92, h * .85], [r, h], [r * .985, h + .012], [r * .97, h * .98], [r * .9, h * .78], [r * .68, h * .3], [r * .55, .03], [r * .5, 0], [0, 0]];
    return malha(new T.LatheGeometry(new T.SplineCurve(perfil.map(p => new T.Vector2(p[0], p[1]))).getPoints(80), 128), m);
  }
  function tabua(w, d, h, m) { const geo = caixaArred(w, h, d, .025, 4); geo.translate(0, h / 2, 0); return malha(geo, m); }
  function tabuaRedonda(r, h = .07, m = M.madeira()) {
    const geo = torno([[0, 0], [r - .03, 0], [r - .006, .008], [r, h * .5], [r - .006, h - .008], [r - .03, h], [0, h]], 128);
    uvPlanar(geo, r); return malha(geo, m);
  }
  /* contorno orgânico para carnes e claras */
  function formaOrganica(rx, rz, onda = .12, fase = 0, n = 96) {
    const s = new T.Shape();
    for (let i = 0; i <= n; i++) { const a = i / n * TAU; const k = 1 + onda * fbm(Math.cos(a) * 1.4 + fase, Math.sin(a) * 1.4, fase, 3) * 1.6; const x = Math.cos(a) * rx * k, y = Math.sin(a) * rz * k; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    return s;
  }
  function pedacoCarne(rx, rz, h, m, fase = 0, rugos = .012) {
    const geo = new T.ExtrudeGeometry(formaOrganica(rx, rz, .1, fase), { depth: h, bevelEnabled: true, bevelThickness: h * .55, bevelSize: Math.min(rx, rz) * .1, bevelSegments: 5, curveSegments: 96, steps: 2 });
    geo.rotateX(-PI / 2);
    deformar(geo, v => { const k = fbm(v.x * 7 + fase, v.y * 7, v.z * 7, 4); v.y += rugos * k + (v.y > h * .3 ? .5 * rugos * Math.sin(v.x * 30) * .3 : 0); v.x *= 1 + .02 * k; v.z *= 1 + .02 * k; });
    uvPlanar(geo, Math.max(rx, rz) * 1.2);
    return malha(geo, m);
  }
  /* rodelas de cebola, arcos translúcidos */
  function cebolas(g, n, cx, cy, cz, esp, raio = [.05, .1], cor = '#efdcc3') {
    const m = mat('cebola-' + cor, () => fis({ color: cor, roughness: .3, transparent: true, opacity: .72, clearcoat: .5 }));
    for (let i = 0; i < n; i++) { const o = malha(new T.TorusGeometry(rs(raio[0], raio[1]), .011, 10, 40, rs(2.2, 5.6)), m); o.rotation.set(PI / 2 + rs(-.35, .35), rs(-.3, .3), R() * TAU); add(g, o, cx + rs(-esp[0], esp[0]), cy + rs(0, .03), cz + rs(-esp[1], esp[1])); }
  }
  function salsinha(g, n, cx, cy, cz, esp) {
    const c = coletor(new T.BoxGeometry(1, 1, 1), mat('erva', () => std({ roughness: .6 })));
    for (let i = 0; i < n; i++) c.add(V3(cx + rs(-esp, esp), cy, cz + rs(-esp, esp)), new T.Quaternion().setFromEuler(new T.Euler(rs(-.4, .4), R() * TAU, rs(-.4, .4))), V3(rs(.012, .022), .004, rs(.01, .02)), esc(['#3d7f2a', '#2f6a20', '#4f9334']));
    g.add(c.malha());
  }
  function wasabiGengibre(g, x, z, base) {
    const wg = new T.SphereGeometry(.11, 48, 24);
    deformar(wg, v => { const r = Math.hypot(v.x, v.z); v.y = v.y > 0 ? v.y * .75 + .07 * Math.max(0, 1 - r / .06) ** 2 : v.y * .25; const k = fbm(v.x * 18, v.y * 18, v.z * 18); v.x *= 1 + .1 * k; v.z *= 1 + .1 * k; v.y += .01 * k; });
    add(g, malha(wg, mat('wasabi', () => std({ color: '#93bd45', roughness: .75, bumpMap: rep(X.ruido(), 3, 3), bumpScale: 1.2 }))), x, base + .025, z - .2);
    const mg = mat('gari', () => fis({ color: '#f4b8ac', roughness: .3, transparent: true, opacity: .88, clearcoat: .7 }));
    for (let i = 0; i < 7; i++) {
      const fase = R() * 10;
      const pg = superficie(18, 10, (u, v, p) => { const xx = (u - .5) * .16, zz = (v - .5) * .2 * (1 - .3 * Math.abs(u - .5)); p.set(xx, .25 * xx * xx * 8 + .02 * Math.sin(v * PI) + .008 * fbm(u * 4 + fase, v * 4, 1), zz); });
      const o = malha(pg, mg); o.rotation.set(rs(-.7, .2), i * .9 + rs(-.2, .2), rs(-.5, .5)); add(g, o, x + rs(-.04, .04), base + .03 + i * .012, z + .16 + rs(-.04, .04));
    }
  }
  function graosDeArroz(geo, n, col, filtro, k = 1) { espalhar(geo, n, col, { filtro, alt: .45, tam: tamGrao(k), cor: corArroz, incl: .45 }); }
  function monteArroz(g, col, rx, ry, rz, x, y, z, dens = 900, fase = 0) {
    const geo = new T.SphereGeometry(1, 64, 32, 0, TAU, 0, PI / 2);
    deformar(geo, v => { const k = fbm(v.x * 2.2 + fase, v.y * 2.2, v.z * 2.2 + fase, 4); v.x *= rx * (1 + .1 * k); v.z *= rz * (1 + .1 * k); v.y *= ry * (1 + .14 * k); });
    geo.translate(x, y, z);
    g.add(malha(geo, M.arroz(3, 2)));
    graosDeArroz(geo, Math.round(dens * rx * rz * 4), col, (P, N) => N.y > .05);
    return geo;
  }

  /* ---------- pratos ---------- */
  const PRATOS = {
    uramaki() {
      const g = new T.Group(), H = .07;
      add(g, tabua(2.3, 1.35, H, M.ardosia()));
      const graos = coletor(GRAO, M.grao()), gerg = coletor(GRAO, M.gergelim());
      const lado = mat('uraLado', () => std({ map: rep(X.arroz(), 3, 1), bumpMap: rep(X.arroz(), 3, 1), bumpScale: .8, roughness: .8 }));
      const corte = mat('uraCorte', () => std({ map: X.corteUramaki(), bumpMap: X.corteUramaki(), bumpScale: .6, roughness: .62 }));
      const noriAnel = mat('noriAnel', () => std({ color: '#141d16', roughness: .7 }));
      for (let i = 0; i < 8; i++) {
        const r = .2, h = .17, o = rs(0, 60);
        const geo = new T.CylinderGeometry(r, r, h, 64, 6);
        deformar(geo, v => { const k = 1 + .05 * fbm(v.x * 8 + o, v.y * 8, v.z * 8 + o); v.x *= k; v.z *= k; v.y += .007 * fbm(v.x * 14 + o, 3, v.z * 14); });
        const m = mtx(-.78 + ((i / 2) | 0) * .43 + rs(-.02, .02), H + h / 2, (i % 2 ? .24 : -.24) + rs(-.02, .02), rs(-.09, .09), R() * TAU, rs(-.09, .09));
        const mi = m.clone().invert();
        geo.applyMatrix4(m); g.add(malha(geo, [lado, corte, lado]));
        const anel = new T.CylinderGeometry(.123, .123, h + .004, 48, 1, true); anel.applyMatrix4(m); g.add(malha(anel, noriAnel));
        const s = caixaArred(.085, .024, .13, .009); s.applyMatrix4(mtx(-.026, h / 2 + .003, 0, 0, 0, 0)); s.applyMatrix4(m); g.add(malha(s, M.salmao()));
        const c = caixaArred(.05, .022, .12, .01); c.applyMatrix4(mtx(.044, h / 2 + .002, 0)); c.applyMatrix4(m); g.add(malha(c, M.cream()));
        const lp = V3(), ln = V3();
        const local = (P, N) => { lp.copy(P).applyMatrix4(mi); ln.copy(N).transformDirection(mi); };
        graosDeArroz(geo, 190, graos, (P, N) => { local(P, N); return ln.y < -.6 ? false : ln.y > .6 ? Math.hypot(lp.x, lp.z) > .135 : true; });
        espalhar(geo, 55, gerg, { filtro: (P, N) => { local(P, N); return Math.abs(ln.y) < .6 || (ln.y > .6 && Math.hypot(lp.x, lp.z) > .15); }, alt: .7, tam: tamGergelim, cor: corGergelim });
      }
      g.add(graos.malha()); g.add(gerg.malha());
      wasabiGengibre(g, .9, 0, H);
      return g;
    },
    hossomaki() {
      const g = new T.Group(), H = .07;
      add(g, tabua(2.1, 1.2, H, M.ardosia()));
      const graos = coletor(GRAO, M.grao());
      const lado = mat('hosLado', () => std({ map: rep(X.nori(), 3, 1), bumpMap: rep(X.nori(), 3, 1), bumpScale: 1, roughness: .72 }));
      const corte = mat('hosCorte', () => std({ map: X.corteHosso(), roughness: .6 }));
      const casca = mat('pepinoCasca', () => fis({ color: '#2f6b22', roughness: .35, clearcoat: .5 }));
      const polpa = mat('pepinoPolpa', () => fis({ color: '#cfe8a2', roughness: .3, clearcoat: .5, transparent: true, opacity: .95 }));
      for (let i = 0; i < 8; i++) {
        const r = .14, h = .2, o = rs(0, 60);
        const geo = new T.CylinderGeometry(r, r, h, 56, 6);
        deformar(geo, v => { const k = 1 + .035 * fbm(v.x * 9 + o, v.y * 6, v.z * 9); v.x *= k; v.z *= k; });
        const m = mtx(-.75 + (i % 4) * .34, H + h / 2, i < 4 ? -.2 : .2, rs(-.05, .05), R() * TAU, rs(-.05, .05)); const mi = m.clone().invert();
        geo.applyMatrix4(m); g.add(malha(geo, [lado, corte, lado]));
        const p1 = caixaArred(.064, h + .006, .064, .012); p1.applyMatrix4(m); g.add(malha(p1, casca));
        const p2 = caixaArred(.046, h + .012, .046, .01); p2.applyMatrix4(m); g.add(malha(p2, polpa));
        const lp = V3(), ln = V3();
        graosDeArroz(geo, 55, graos, (P, N) => { lp.copy(P).applyMatrix4(mi); ln.copy(N).transformDirection(mi); const d = Math.hypot(lp.x, lp.z); return ln.y > .6 && d < .125 && (Math.abs(lp.x) > .045 || Math.abs(lp.z) > .045); }, .85);
      }
      g.add(graos.malha());
      wasabiGengibre(g, .78, 0, H);
      return g;
    },
    temaki() {
      const g = new T.Group(), Hb = .07;
      add(g, tabua(1.5, 1.2, Hb, M.ardosia()));
      // suporte de madeira
      const sup = torno([[0, 0], [.36, 0], [.4, .015], [.41, .05], [.36, .2], [.34, .215], [.2, .215], [.12, .08], [0, .08]], 96);
      add(g, malha(sup, mat('laca', () => fis({ color: '#1d120c', roughness: .25, clearcoat: 1, clearcoatRoughness: .1 }))), 0, Hb, 0);
      const cone = new T.Group();
      const H = 1.15, Rt = .42, voltas = 1.2;
      const ng = superficie(160, 60, (u, v, p) => {
        const th = u * voltas * TAU, topo = H * (.74 + .26 * Math.cos(th)), y = v * topo;
        const extra = th > TAU ? .01 + .004 * (th - TAU) : 0;
        const rr = (Rt * y / H + extra * Math.min(1, v * 6)) * (1 + .035 * fbm(Math.cos(th) * 2.5, y * 6, Math.sin(th) * 2.5));
        p.set(Math.cos(th) * rr, y + .012 * fbm(th * 2, v * 9, 1) * v, Math.sin(th) * rr);
      });
      cone.add(malha(ng, M.nori()));
      const graos = coletor(GRAO, M.grao()), gerg = coletor(GRAO, M.gergelim());
      const arrozTopo = monteArroz(cone, graos, .29, .2, .29, -.03, H * .7, 0, 620, 3);
      // salmão em cubos
      for (let i = 0; i < 15; i++) {
        const geo = caixaArred(rs(.09, .13), rs(.07, .1), rs(.09, .12), .02, 3);
        deformar(geo, v => { v.x += .006 * fbm(v.x * 20, v.y * 20, v.z * 20 + i); v.y += .006 * fbm(v.x * 20 + 5, v.y * 20, v.z * 20); });
        geo.applyMatrix4(mtx(rs(-.24, .12), H * .7 + .17 + rs(-.03, .11), rs(-.2, .2), R() * 3, R() * 3, R() * 3));
        cone.add(malha(geo, M.salmao()));
      }
      // cream cheese
      for (let i = 0; i < 4; i++) { const geo = new T.SphereGeometry(.09, 40, 20); deformar(geo, v => { v.y *= .6; const k = fbm(v.x * 22 + i, v.y * 22, v.z * 22); v.x *= 1 + .18 * k; v.z *= 1 + .18 * k; v.y += .01 * k; }); geo.translate(rs(-.2, .08), H * .7 + .2 + rs(0, .05), rs(-.15, .15)); cone.add(malha(geo, M.cream())); }
      // cebolinha em anéis e talos
      const anel = coletor(new T.CylinderGeometry(1, 1, 1, 14, 1, true), mat('cebolinha', () => fis({ color: '#ffffff', roughness: .35, clearcoat: .4 })));
      for (let i = 0; i < 46; i++) anel.add(V3(rs(-.26, .14), H * .7 + rs(.24, .34), rs(-.22, .22)), new T.Quaternion().setFromEuler(new T.Euler(R() * 3, R() * 3, R() * 3)), V3(.018, .012, .018), esc(['#4f9c2f', '#62ad3a', '#3e8a26', '#7cc24c']));
      cone.add(anel.malha());
      for (let i = 0; i < 2; i++) { const t = malha(new T.CylinderGeometry(.008, .009, .3, 12, 1, true), mat('talo', () => fis({ color: '#4c9a2c', roughness: .35, clearcoat: .4 }))); t.rotation.set(rs(-.5, .5), 0, rs(-.9, -.3) * (i % 2 ? 1 : -1)); add(cone, t, rs(-.1, .05), H * .7 + .36, rs(-.1, .1)); }
      espalhar(arrozTopo, 90, gerg, { filtro: (P, N) => N.y > .3, alt: .8, tam: tamGergelim, cor: corGergelim });
      cone.add(graos.malha()); cone.add(gerg.malha());
      cone.position.set(0, Hb + .17, 0); cone.rotation.set(-.22, PI / 2 + .35, 0);
      g.add(cone);
      wasabiGengibre(g, .55, .3, Hb);
      return g;
    },
    sashimi() {
      const g = new T.Group();
      const s = new T.Shape(); const w = 1.1, d = .68, rr = .2;
      s.moveTo(-w + rr, -d); s.lineTo(w - rr, -d); s.quadraticCurveTo(w, -d, w, -d + rr); s.lineTo(w, d - rr); s.quadraticCurveTo(w, d, w - rr, d); s.lineTo(-w + rr, d); s.quadraticCurveTo(-w, d, -w, d - rr); s.lineTo(-w, -d + rr); s.quadraticCurveTo(-w, -d, -w + rr, -d);
      const pg = new T.ExtrudeGeometry(s, { depth: .04, bevelEnabled: true, bevelThickness: .03, bevelSize: .04, bevelSegments: 6, curveSegments: 24 }); pg.rotateX(-PI / 2);
      add(g, malha(pg, M.loucaEscura()), 0, .03, 0);
      // nabo ralado (cama de daikon)
      const nabo = coletor(new T.CylinderGeometry(1, 1, 1, 5), mat('nabo', () => fis({ color: '#ffffff', roughness: .35, transparent: true, opacity: .92 })));
      for (let i = 0; i < 520; i++) nabo.add(V3(rs(-.78, .5), .1 + R() * .1, rs(-.36, .36)), new T.Quaternion().setFromEuler(new T.Euler(PI / 2 + rs(-.4, .4), 0, rs(-1.2, 1.2))), V3(.006, rs(.25, .5), .006), esc(['#fbfbf5', '#f1f3ea', '#ffffff']));
      g.add(nabo.malha());
      // folha de shissô
      const folhaMat = mat('shiso', () => fis({ map: X.folha('#3c7d2a'), roughness: .4, clearcoat: .4 }));
      const fg = superficie(30, 14, (u, v, p) => { const larg = Math.sin(u * PI) ** .8 * .28 * (1 + .06 * Math.sin(u * 60)); const vv = (v - .5) * 2; p.set(u * .8, .07 * Math.abs(vv) + .04 * Math.sin(u * PI), vv * larg); });
      const f1 = add(g, malha(fg, folhaMat), -.62, .16, -.02); f1.rotation.y = .25;
      // fatias de salmão, uma encostada na outra
      for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
        const geo = caixaArred(.21, .08, .5, .025, 4);
        deformar(geo, v => { v.y += .05 * (1 - (v.z / .25) ** 2) * 0; v.x += .03 * (v.z / .25) ** 2; v.y += .006 * fbm(v.x * 20, v.y * 20, v.z * 20 + i + row * 7); });
        geo.applyMatrix4(mtx(-.42 + i * .15, .23, row ? .19 : -.19, 0, row ? .08 : -.08, -.62));
        g.add(malha(geo, M.salmao()));
      }
      wasabiGengibre(g, .82, 0, .07);
      return g;
    },
    niguiri() {
      const g = new T.Group(), H = .07;
      add(g, tabua(1.7, 1.05, H, M.ardosia()));
      const graos = coletor(GRAO, M.grao());
      for (let k = 0; k < 2; k++) {
        const m = mtx(k ? .32 : -.32, H, k ? .12 : -.12, 0, .45 + rs(-.1, .1), 0);
        const arroz = new T.SphereGeometry(1, 64, 32);
        deformar(arroz, v => { v.x *= .29; v.z *= .135; v.y = v.y < 0 ? v.y * .04 : v.y * .125; const kk = fbm(v.x * 10 + k * 9, v.y * 10, v.z * 10, 4); v.x *= 1 + .05 * kk; v.z *= 1 + .08 * kk; v.y += .008 * kk; });
        arroz.translate(0, .045, 0); arroz.applyMatrix4(m);
        g.add(malha(arroz, M.arroz(2, 1)));
        graosDeArroz(arroz, 460, graos, (P, N) => N.y > -.2, .95);
        // fatia de atum: cantos arredondados, corte em viés e dobrada sobre o arroz
        const p = caixaArred(.7, .055, .3, .022, 6);
        deformar(p, v => { const t = v.x / .35; v.z *= 1 - .18 * t * t; v.x += v.z * .3; v.y -= 1.05 * v.x * v.x - .02; v.y += .004 * fbm(v.x * 25, v.y * 25, v.z * 25 + k); });
        p.applyMatrix4(mtx(0, .19, 0)); p.applyMatrix4(m);
        g.add(malha(p, M.atum()));
      }
      g.add(graos.malha());
      wasabiGengibre(g, .68, .05, H);
      return g;
    },
    pizza(tipo = 'calabresa') {
      const g = new T.Group(); const E = tipo === 'chocolate' ? .78 : 1, Rp = E;
      add(g, tabuaRedonda(1.14 * E));
      const H0 = .07;
      // massa com borda estufada e irregular
      const perfil = [[0, .045], [Rp * .8, .045], [Rp * .86, .055], [Rp * .9, .085], [Rp * .94, .11], [Rp * .975, .105], [Rp * .995, .08], [Rp, .045], [Rp * .985, .012], [Rp * .95, 0], [0, 0]];
      const base = new T.LatheGeometry(new T.SplineCurve(perfil.map(p => new T.Vector2(p[0], p[1]))).getPoints(90), 192);
      deformar(base, v => { const r = Math.hypot(v.x, v.z); if (r > Rp * .82) { const a = Math.atan2(v.z, v.x); const k = fbm(Math.cos(a) * 3, Math.sin(a) * 3, v.y * 4, 4); const t = Math.min(1, (r - Rp * .82) / (Rp * .1)); v.y += t * (.025 * k + .012 * fbm(v.x * 14, v.y * 14, v.z * 14)); const s = 1 + t * .025 * k; v.x *= s; v.z *= s; } });
      uvPlanar(base, Rp * 1.03);
      const topo = mat('topo-' + tipo, () => fis({ map: X.topoPizza(tipo), bumpMap: X.topoPizza(tipo), bumpScale: .5, roughness: tipo === 'chocolate' ? .3 : .55, clearcoat: tipo === 'chocolate' ? .8 : .15 }));
      add(g, malha(base, topo), 0, H0, 0);
      // cobertura derretida com relevo (queijo ou chocolate)
      const Rq = Rp * .84;
      const cob = superficie(220, 48, (u, v, p) => { const a = u * TAU, r = v * Rq * (1 + .02 * Math.sin(a * 11)); const x = Math.cos(a) * r, z = Math.sin(a) * r; const borda = Math.max(0, (v - .88) / .12); p.set(x, .05 + .014 * Math.max(0, fbm(x * 6, 1.7, z * 6, 4)) + .006 * fbm(x * 18, 3, z * 18) - .008 * borda * borda, z); });
      uvPlanar(cob, Rp * 1.03);
      add(g, malha(cob, topo), 0, H0, 0);
      const y = H0 + .065; const ocupado = [];
      const lugar = (rmax, dmin) => { for (let t = 0; t < 60; t++) { const a = R() * TAU, r = Math.sqrt(R()) * rmax; const p = [Math.cos(a) * r, Math.sin(a) * r]; if (ocupado.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > dmin)) { ocupado.push(p); return p; } } return [rs(-rmax, rmax) * .7, rs(-rmax, rmax) * .7]; };
      const rodela = (r, topoM, ladoM, conc = 1.4) => { const geo = new T.CylinderGeometry(r, r * .97, .022, 40, 2); deformar(geo, v => { const d = Math.hypot(v.x, v.z) / r; v.y += conc * .02 * d * d + .003 * fbm(v.x * 30, 0, v.z * 30); }); return malha(geo, [ladoM, topoM, ladoM]); };
      const oregano = () => { const c = coletor(new T.BoxGeometry(1, 1, 1), mat('oregano', () => std({ roughness: .8 }))); for (let i = 0; i < 380; i++) { const a = R() * TAU, r = Math.sqrt(R()) * Rq * .95; c.add(V3(Math.cos(a) * r, y + .012, Math.sin(a) * r), new T.Quaternion().setFromEuler(new T.Euler(rs(-.5, .5), R() * 3, rs(-.5, .5))), V3(rs(.008, .016), .003, rs(.006, .013)), esc(['#4e6b2a', '#3b5520', '#5e7a32', '#2f441a'])); } g.add(c.malha()); };
      const azeitonas = (n, inteiras) => {
        const m = mat('azeitona', () => fis({ color: '#1b1816', roughness: .2, clearcoat: 1, clearcoatRoughness: .1 }));
        for (let i = 0; i < n; i++) { const p = lugar(.74, .16); let o; if (inteiras) { o = malha(new T.SphereGeometry(.05, 28, 16), m); o.scale.set(1, .75, 1.3); o.rotation.y = R() * 3; add(g, o, p[0], y + .03, p[1]); } else { o = malha(new T.TorusGeometry(.03, .017, 14, 28), m); o.rotation.set(PI / 2 + rs(-.15, .15), 0, R()); add(g, o, p[0], y + .012, p[1]); } }
      };
      if (tipo === 'calabresa') {
        const tm = mat('calab', () => fis({ map: X.calabresa(), roughness: .35, clearcoat: .5 })), lm = mat('calabLado', () => std({ color: '#5e1820', roughness: .5 }));
        for (let i = 0; i < 20; i++) { const p = lugar(.76, .19); const o = rodela(.1, tm, lm); o.rotation.set(rs(-.1, .1), R() * 3, rs(-.1, .1)); add(g, o, p[0], y + .005, p[1]); }
        cebolas(g, 16, 0, y + .02, 0, [.65, .65], [.05, .09], '#e6d2d4');
        azeitonas(6); oregano();
      } else if (tipo === 'mussarela') {
        const tm = mat('tomTopo', () => fis({ map: X.tomate(), roughness: .25, clearcoat: .6 })), lm = mat('tomLado', () => fis({ color: '#c62b22', roughness: .3, clearcoat: .6 }));
        for (let i = 0; i < 7; i++) { const p = lugar(.68, .27); add(g, rodela(.12, tm, lm, .6), p[0], y + .005, p[1]); }
        azeitonas(8, true); oregano();
      } else if (tipo === 'frango') {
        const fr = coletor(caixaArred(1, 1, 1, .3, 2), mat('frangoDesfiado', () => std({ roughness: .65 })));
        for (let i = 0; i < 320; i++) { const a = R() * TAU, r = Math.sqrt(R()) * Rq * .92; fr.add(V3(Math.cos(a) * r, y + rs(.005, .025), Math.sin(a) * r), new T.Quaternion().setFromEuler(new T.Euler(rs(-.4, .4), R() * TAU, rs(-.4, .4))), V3(rs(.05, .1), rs(.012, .02), rs(.014, .024)), esc(['#e7c48c', '#d9ac6c', '#f0d6a6', '#c99a5a'])); }
        g.add(fr.malha());
        const req = mat('requeijao', () => fis({ color: '#fbf7ec', roughness: .25, clearcoat: .6 }));
        for (let i = 0; i < 9; i++) { const geo = new T.SphereGeometry(.1, 36, 18); deformar(geo, v => { v.y = v.y > 0 ? v.y * .35 : v.y * .05; const k = fbm(v.x * 12 + i, v.y * 12, v.z * 12); v.x *= 1 + .25 * k; v.z *= 1 + .25 * k; }); const p = lugar(.66, .24); add(g, malha(geo, req), p[0], y + .01, p[1]); }
        oregano();
      } else if (tipo === 'margherita') {
        const bm = mat('bufala', () => fis({ color: '#fbf6e8', roughness: .3, clearcoat: .4 }));
        for (let i = 0; i < 8; i++) { const geo = new T.SphereGeometry(.16, 40, 20); deformar(geo, v => { v.y = v.y > 0 ? v.y * .24 : v.y * .05; const k = fbm(v.x * 9 + i, v.y * 9, v.z * 9); v.x *= 1 + .22 * k; v.z *= 1 + .22 * k; }); const p = lugar(.68, .26); add(g, malha(geo, bm), p[0], y, p[1]); }
        const tm = mat('tomTopo', () => fis({ map: X.tomate(), roughness: .25, clearcoat: .6 })), lm = mat('tomLado', () => fis({ color: '#c62b22', roughness: .3, clearcoat: .6 }));
        for (let i = 0; i < 6; i++) { const p = lugar(.72, .2); add(g, rodela(.1, tm, lm, .6), p[0], y + .005, p[1]); }
        const fm = mat('manjericao', () => fis({ map: X.folha('#2d7a2f'), roughness: .3, clearcoat: .7 }));
        for (let i = 0; i < 10; i++) {
          const L = rs(.17, .24), fase = R() * 9;
          const fg = superficie(24, 10, (u, v, p) => { const larg = Math.sin(u * PI) ** .7 * L * .32; const vv = (v - .5) * 2; p.set(u * L, .05 * Math.abs(vv) * larg / (L * .32) + .03 * Math.sin(u * PI) + .006 * fbm(u * 5 + fase, v * 3, 2), vv * larg); });
          const o = malha(fg, fm); o.rotation.set(rs(-.15, .15), R() * TAU, rs(-.15, .15)); const p = lugar(.7, .12); add(g, o, p[0], y + .03, p[1]);
        }
      } else if (tipo === 'chocolate') {
        const pts = []; for (let i = 0; i < 14; i++) pts.push(V3(-.55 + i * .085, y + .015, (i % 2 ? .48 : -.48) * (1 - Math.abs(i - 6.5) / 10)));
        add(g, malha(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 300, .018, 10), mat('chocBranco', () => fis({ color: '#fbf5e6', roughness: .25, clearcoat: .8 }))));
        const gr = coletor(new T.CapsuleGeometry(1, 2, 4, 8), mat('granulado', () => fis({ roughness: .3, clearcoat: .7 })));
        for (let i = 0; i < 260; i++) { const a = R() * TAU, r = Math.sqrt(R()) * Rq * .9; gr.add(V3(Math.cos(a) * r, y + .006, Math.sin(a) * r), new T.Quaternion().setFromEuler(new T.Euler(PI / 2, 0, R() * TAU)), V3(.006, .006, .006), esc(['#2a140b', '#3b1e10', '#4a2614'])); }
        g.add(gr.malha());
      }
      return g;
    },
    burger(tipo = 'simples') {
      const g = new T.Group();
      add(g, tabuaRedonda(.98));
      let y = .07;
      const fase = R() * 10;
      const ondula = (k, amp) => v => { const a = Math.atan2(v.z, v.x); const n = fbm(Math.cos(a) * 2 + k, v.y * 3, Math.sin(a) * 2 + k, 4); const s = 1 + amp * n; v.x *= s; v.z *= s; v.y += amp * .4 * fbm(v.x * 8 + k, v.y * 8, v.z * 8); };
      // pão de baixo: casca nas laterais e miolo em cima
      const pb = torno([[0, 0], [.52, 0], [.58, .012], [.615, .05], [.62, .09], [.6, .125], [.575, .14]], 96); deformar(pb, ondula(fase, .025));
      add(g, malha(pb, mat('paoBase', () => fis({ map: X.paoBase(), roughness: .55, clearcoat: .2 }))), 0, y);
      const mi = new T.CircleGeometry(.578, 96); mi.rotateX(-PI / 2); deformar(mi, v => { v.y = .14 + .006 * fbm(v.x * 14, 1, v.z * 14); const a = Math.atan2(v.z, v.x); const s = 1 + .025 * fbm(Math.cos(a) * 2 + fase, 1.2, Math.sin(a) * 2 + fase, 4); v.x *= s; v.z *= s; });
      add(g, malha(mi, mat('miolo', () => std({ map: X.miolo(), bumpMap: X.miolo(), bumpScale: 1.2, roughness: .9 }))), 0, y);
      y += .14;
      // carne: borda irregular, crosta grelhada
      const cg = torno([[0, 0], [.56, 0], [.645, .02], [.675, .08], [.66, .15], [.6, .185], [0, .19]], 128);
      deformar(cg, v => { const a = Math.atan2(v.z, v.x); const k = fbm(Math.cos(a) * 3 + 7, Math.sin(a) * 3, v.y * 5, 5); const r = Math.hypot(v.x, v.z); const s = 1 + .05 * k * Math.min(1, r / .5); v.x *= s; v.z *= s; v.y += .022 * fbm(v.x * 9, v.y * 9 + 3, v.z * 9, 4) * Math.min(1, r / .3); });
      coresVertice(cg, (v, c) => { const n = fbm(v.x * 22, v.y * 22, v.z * 22, 4), m = fbm(v.x * 6 + 4, v.y * 6, v.z * 6); c.set(n > .25 ? '#2a140a' : n > 0 ? '#4a2614' : n > -.25 ? '#62341d' : '#7a4528'); if (m > .3) c.multiplyScalar(.7); });
      add(g, malha(cg, mat('carneV', () => std({ vertexColors: true, bumpMap: rep(X.ruido(), 6, 6), bumpScale: 2, roughness: .6 }))), 0, y);
      y += .19;
      // queijo derretendo pelas bordas
      const qg = superficie(64, 64, (u, v, p) => {
        const x = (u - .5) * 1.16, z = (v - .5) * 1.16, d = Math.hypot(x, z);
        let yy = .006 * fbm(x * 8, 2, z * 8); if (d > .55) yy -= Math.min(.13, (d - .55) * 1.1 + (d - .55) ** 2 * 2.5);
        const pin = Math.min(.04, Math.max(0, fbm(x * 4, 4, z * 4)) * Math.max(0, d - .6) * .5); p.set(x * (1 - .04 * Math.max(0, d - .6)), yy - pin, z * (1 - .04 * Math.max(0, d - .6)));
      });
      const q = add(g, malha(qg, mat('queijo', () => fis({ color: '#ee8a00', roughness: .42, clearcoat: .3, clearcoatRoughness: .3 }))), 0, y + .01); q.rotation.y = PI / 4;
      y += .02;
      if (tipo === 'bacon') {
        const mb = mat('bacon', () => fis({ map: X.bacon(), bumpMap: X.bacon(), bumpScale: 1, roughness: .4, clearcoat: .5 }));
        for (let i = 0; i < 3; i++) {
          const L = 1.5, Wd = .2, fase2 = R() * 9;
          const bg = superficie(90, 6, (u, v, p) => { const x = (u - .5) * L, z = (v - .5) * Wd * (1 + .1 * Math.sin(u * 20)); const dz = Math.max(0, Math.abs(x) - .6); p.set(x, .055 * Math.sin(u * 13 + i + fase2) + .02 * Math.sin(v * PI) - dz * .55, z + .015 * Math.sin(u * 9)); });
          const o = add(g, malha(bg, mb), 0, y + .04 + i * .02, -.2 + i * .2); o.rotation.y = rs(-.35, .35);
        }
        y += .1;
      }
      if (tipo === 'salada') {
        const tm = mat('tomTopo', () => fis({ map: X.tomate(), roughness: .25, clearcoat: .6 })), lm = mat('tomLado', () => fis({ color: '#c62b22', roughness: .3, clearcoat: .6 }));
        [[-.2, .06], [.23, -.05]].forEach(([x, z]) => { const geo = new T.CylinderGeometry(.33, .33, .055, 56, 2); deformar(geo, v => { v.y += .004 * fbm(v.x * 10, v.y * 10, v.z * 10); }); add(g, malha(geo, [lm, tm, lm]), x, y + .03, z); });
        y += .06;
        const fg = superficie(240, 28, (u, v, p) => {
          const a = u * TAU, r0 = .12 + v * .66, k = 1 + .09 * Math.sin(a * 9) * v + .05 * fbm(Math.cos(a) * 3, Math.sin(a) * 3, v * 2) * v;
          const ondas = (.055 * Math.sin(a * 23 + v * 3) + .03 * Math.sin(a * 41)) * v * v;
          p.set(Math.cos(a) * r0 * k, ondas - v * v * v * .09, Math.sin(a) * r0 * k);
        });
        add(g, malha(fg, mat('alface', () => fis({ map: X.alface(), roughness: .35, clearcoat: .5 }))), 0, y + .01);
        y += .05;
      }
      const molho = new T.SphereGeometry(.42, 48, 16); deformar(molho, v => { v.y *= .1; const k = fbm(v.x * 6, 1, v.z * 6); v.x *= 1 + .15 * k; v.z *= 1 + .15 * k; });
      add(g, malha(molho, mat('maionese', () => fis({ color: '#f7f0d6', roughness: .2, clearcoat: .8 }))), 0, y + .01);
      y += .015;
      // pão de cima: cúpula dourada e brilhante com gergelim
      const perfilTopo = [[0, 0], [.55, 0], [.6, .015], [.63, .06], [.62, .12], [.58, .2], [.5, .28], [.38, .35], [.2, .395], [0, .41]];
      const pt = new T.LatheGeometry(new T.SplineCurve(perfilTopo.map(p => new T.Vector2(p[0], p[1]))).getPoints(60), 128);
      deformar(pt, ondula(fase + 3, .02));
      pt.translate(.02, y, 0);
      add(g, malha(pt, mat('paoTopo', () => fis({ map: X.paoTopo(), roughness: .45, clearcoat: .5, clearcoatRoughness: .4 }))));
      const gerg = coletor(GRAO, M.gergelim());
      espalhar(pt, 130, gerg, { filtro: (P, N) => N.y > .45, alt: .6, tam: () => [.022, .0075, .013], cor: () => esc(['#f4e7c4', '#efdcae', '#f8edd2']), incl: .2 });
      g.add(gerg.malha());
      return g;
    },
    fritas() {
      const g = new T.Group();
      add(g, tabuaRedonda(.95));
      // caixinha de papel com boca recortada
      const cx = -.12, cz = -.05;
      const caixa = superficie(160, 20, (u, v, p) => {
        const th = u * TAU, c = Math.cos(th), s = Math.sin(th), e = 2 / 6;
        const topo = .8 - .16 * Math.max(0, s) ** 1.5, yy = v * topo, a = .2 + .07 * v, b = .14 + .05 * v;
        p.set(Math.sign(c) * Math.abs(c) ** e * a + cx, .07 + yy, Math.sign(s) * Math.abs(s) ** e * b + cz);
      });
      add(g, malha(caixa, mat('caixaFritas', () => fis({ map: X.caixaFritas(), roughness: .55, clearcoat: .3 }))));
      const fundo = new T.PlaneGeometry(.38, .26); fundo.rotateX(-PI / 2); fundo.translate(cx, .075, cz); add(g, malha(fundo, mat('caixaFundo', () => std({ color: '#0f1b3d' }))));
      const frita = fritaGeo(.068, .7);
      const col = coletor(frita, M.fritura());
      for (let i = 0; i < 64; i++) col.add(V3(cx + rs(-.17, .17), .5 + rs(.0, .3), cz + rs(-.12, .12)), new T.Quaternion().setFromEuler(new T.Euler(PI / 2 + rs(-.3, .3), R() * 3, rs(-.3, .3))), V3(rs(.85, 1.1), 1, rs(.8, 1.05)), esc(['#f4c45a', '#f0b947', '#f7d06e', '#e8aa3a']));
      for (let i = 0; i < 9; i++) col.add(V3(.3 + rs(-.15, .15), .1 + i * .018, .42 + rs(-.12, .12)), new T.Quaternion().setFromEuler(new T.Euler(rs(-.1, .1), R() * 3, rs(-.1, .1))), V3(1, 1, rs(.6, 1)), esc(['#f4c45a', '#f0b947', '#e8aa3a']));
      g.add(col.malha());
      sal(g, 120, .3, .16, .42, .2);
      // ramequim de ketchup
      add(g, tigela(.22, .15), .56, .07, -.36);
      const kg = new T.CircleGeometry(.2, 48); kg.rotateX(-PI / 2); deformar(kg, v => { v.y = .006 * fbm(v.x * 20, 1, v.z * 20); });
      add(g, malha(kg, mat('ketchup', () => fis({ color: '#a8140c', roughness: .15, clearcoat: 1 }))), .56, .07 + .125, -.36);
      return g;
    },
    mandioca() {
      const g = new T.Group();
      add(g, tigela(.95, .38));
      const m = mat('mandioca', () => fis({ vertexColors: true, roughness: .5, clearcoat: .35, bumpMap: rep(X.ruido(), 2, 2), bumpScale: .8 }));
      for (let i = 0; i < 26; i++) {
        const geo = caixaArred(rs(.12, .16), rs(.11, .14), rs(.5, .64), .035, 3), f = R() * 20;
        deformar(geo, v => { const k = fbm(v.x * 8 + f, v.y * 8, v.z * 5, 4); v.x *= 1 + .18 * k; v.y *= 1 + .18 * k; v.x += .02 * Math.sin(v.z * 4 + f); });
        coresVertice(geo, (v, c) => { const n = fbm(v.x * 14 + f, v.y * 14, v.z * 9, 3); c.set(n > .12 ? '#b8731f' : n > -.1 ? '#d69a3a' : '#e8b955'); });
        const a = R() * TAU, r = Math.sqrt(R()) * .52;
        geo.applyMatrix4(mtx(Math.cos(a) * r, .2 + R() * .26, Math.sin(a) * r, rs(-.6, .6), R() * PI, rs(-.5, .5)));
        g.add(malha(geo, m));
      }
      salsinha(g, 120, 0, .5, 0, .45); sal(g, 160, 0, .48, 0, .5);
      return g;
    },
    marmita(tipo = 'frango') {
      const g = new T.Group();
      // bandeja de alumínio com parede frisada e borda dobrada
      const a0 = .6, b0 = .36;
      const perfil = [[-b0 + .002, 0], [-.2, 0], [-.05, 0], [-.01, .006], [0, .03], [.02, .12], [.04, .21], [.055, .27], [.065, .295], [.08, .305], [.1, .308], [.112, .3], [.112, .286]];
      const band = superficie(240, perfil.length - 1, (u, v, p) => {
        const j = Math.round(v * (perfil.length - 1)), [off, yy] = perfil[j], th = u * TAU, c = Math.cos(th), s = Math.sin(th), e = 2 / 7;
        const fr = j >= 4 && j <= 7 ? .006 * Math.sin(th * 140) : 0;
        p.set(Math.sign(c) * Math.abs(c) ** e * (a0 + off + fr), yy, Math.sign(s) * Math.abs(s) ** e * (b0 + off + fr));
      });
      add(g, malha(band, M.aluminio()));
      const col = coletor(GRAO, M.grao());
      monteArroz(g, col, .34, .2, .3, -.3, .01, 0, 1400, 1);
      g.add(col.malha());
      const feijao = (cx, cz, rx, rz) => {
        const mg = new T.SphereGeometry(1, 48, 16, 0, TAU, 0, PI / 2); deformar(mg, v => { const k = fbm(v.x * 3 + 5, v.y * 3, v.z * 3); v.x *= rx * (1 + .08 * k); v.z *= rz * (1 + .08 * k); v.y *= .11 * (1 + .1 * k); });
        mg.translate(cx, .01, cz); add(g, malha(mg, mat('caldo', () => fis({ map: X.molhoFeijao(), roughness: .2, clearcoat: .9 }))));
        const fj = coletor(new T.SphereGeometry(1, 14, 10), mat('feijao', () => fis({ roughness: .45, clearcoat: .35 })));
        espalhar(mg, 150, fj, { filtro: (P, N) => N.y > .4, alt: .2, tam: () => [.026, .014, .017], cor: () => esc(['#4a2a1c', '#3a2014', '#5a3522', '#2e180f']), incl: .5 });
        g.add(fj.malha());
      };
      const frango = mat('grelhaFrango', () => fis({ map: rep(X.grelha('#e0b77c'), 2, 2), bumpMap: rep(X.ruido(), 2, 2), bumpScale: 1, roughness: .5, clearcoat: .3 }));
      const bife = mat('grelhaCarne', () => fis({ map: rep(X.grelha('#6e3a22'), 2, 2), bumpMap: rep(X.carne(), 2, 2), bumpScale: 1.5, roughness: .45, clearcoat: .35 }));
      if (tipo === 'frango') {
        feijao(.3, -.18, .25, .14);
        const f = pedacoCarne(.25, .13, .045, frango, 1); f.rotation.y = .15; add(g, f, .3, .04, .17);
        salsinha(g, 50, .3, .14, .17, .15);
      } else if (tipo === 'bife') {
        feijao(.3, -.18, .25, .14);
        const b = pedacoCarne(.27, .15, .04, bife, 2, .016); b.rotation.y = -.12; add(g, b, .3, .04, .16);
        cebolas(g, 12, .3, .14, .16, [.16, .08], [.045, .075], '#e2b874');
      } else {
        const f = pedacoCarne(.25, .12, .045, frango, 1); add(g, f, .3, .04, -.2);
        brocolis(g, [[.18, .17], [.33, .12], [.47, .2], [.25, .27]]);
        const cen = mat('cenoura', () => fis({ color: '#ec7e22', roughness: .35, clearcoat: .5 }));
        for (let i = 0; i < 9; i++) { const geo = new T.CylinderGeometry(.055, .055, .022, 28); add(g, malha(geo, cen), .48 + rs(-.07, .07), .1 + i * .008, .05 + rs(-.1, .1)).rotation.set(rs(-.7, .7), 0, rs(-.7, .7)); }
      }
      return g;
    },
    pratoBife() {
      const g = new T.Group(); add(g, prato(1.1));
      const b = pedacoCarne(.42, .27, .05, mat('grelhaCarne', () => fis({ map: rep(X.grelha('#6e3a22'), 2, 2), bumpMap: rep(X.carne(), 2, 2), bumpScale: 1.5, roughness: .45, clearcoat: .35 })), 2, .018);
      b.rotation.y = .3; add(g, b, -.22, .045, -.08);
      cebolas(g, 18, -.22, .14, -.08, [.25, .15], [.05, .1], '#e2b874');
      salsinha(g, 60, -.22, .17, -.08, .2);
      const col = coletor(fritaGeo(.062, .5), M.fritura());
      for (let i = 0; i < 22; i++) col.add(V3(.5 + rs(-.13, .13), .08 + (i % 4) * .045, .2 + rs(-.2, .2)), new T.Quaternion().setFromEuler(new T.Euler(rs(-.2, .2), rs(-1.2, 1.2), rs(-.2, .2))), V3(1, 1, 1), esc(['#f4c45a', '#f0b947', '#e8aa3a']));
      g.add(col.malha());
      return g;
    },
    pratoExecutivo() {
      const g = new T.Group(); add(g, prato(1.1));
      const col = coletor(GRAO, M.grao());
      monteArroz(g, col, .32, .17, .3, -.36, .04, -.1, 1400, 2);
      g.add(col.malha());
      const mg = new T.SphereGeometry(1, 48, 16, 0, TAU, 0, PI / 2); deformar(mg, v => { v.x *= .25; v.z *= .18; v.y *= .08; }); mg.translate(.25, .04, -.38);
      add(g, malha(mg, mat('caldo', () => fis({ map: X.molhoFeijao(), roughness: .2, clearcoat: .9 }))));
      const fj = coletor(new T.SphereGeometry(1, 14, 10), mat('feijao', () => fis({ roughness: .45, clearcoat: .35 })));
      espalhar(mg, 110, fj, { filtro: (P, N) => N.y > .4, alt: .2, tam: () => [.026, .014, .017], cor: () => esc(['#4a2a1c', '#3a2014', '#5a3522']), incl: .5 });
      g.add(fj.malha());
      const f = pedacoCarne(.3, .15, .045, mat('grelhaFrango', () => fis({ map: rep(X.grelha('#e0b77c'), 2, 2), bumpMap: rep(X.ruido(), 2, 2), bumpScale: 1, roughness: .5, clearcoat: .3 })), 1); f.rotation.y = -.3; add(g, f, .35, .045, .15);
      const alf = mat('alface', () => fis({ map: X.alface(), roughness: .35, clearcoat: .5 }));
      for (let i = 0; i < 3; i++) { const fase = R() * 9; const fg = superficie(48, 10, (u, v, p) => { const a = u * TAU, r = v * .2 * (1 + .12 * Math.sin(a * 7 + fase)); p.set(Math.cos(a) * r, .04 * Math.sin(a * 11 + fase) * v * v + .02 * v, Math.sin(a) * r); }); add(g, malha(fg, alf), -.32 + i * .1, .06 + i * .01, .4 + rs(-.04, .04)).rotation.set(rs(-.3, .3), R() * 3, rs(-.3, .3)); }
      const tm = mat('tomTopo', () => fis({ map: X.tomate(), roughness: .25, clearcoat: .6 })), lm = mat('tomLado', () => fis({ color: '#c62b22', roughness: .3, clearcoat: .6 }));
      [[-.14, .38], [-.05, .46]].forEach(([x, z]) => add(g, malha(new T.CylinderGeometry(.1, .1, .03, 40), [lm, tm, lm]), x, .12, z).rotation.set(rs(-.3, .3), 0, rs(-.3, .3)));
      return g;
    },
    ovo() {
      const g = new T.Group(); add(g, prato(.85));
      const fase = R() * 9;
      const cl = superficie(160, 30, (u, v, p) => { const a = u * TAU; const r = v * .42 * (1 + .14 * fbm(Math.cos(a) * 1.6 + fase, Math.sin(a) * 1.6, 1, 4)); const x = Math.cos(a) * r, z = Math.sin(a) * r * .88; p.set(x, .025 * (1 - v * v) + .006 * Math.max(0, fbm(x * 18, 2, z * 18)) * v, z); });
      coresVertice(cl, (v, c) => { const r = Math.hypot(v.x, v.z / .88); c.set(r > .4 ? '#b07a3e' : r > .36 ? '#e9d7b8' : '#fdfcf7'); });
      add(g, malha(cl, mat('clara', () => fis({ vertexColors: true, roughness: .25, clearcoat: .7 }))), 0, .045, 0);
      const gema = new T.SphereGeometry(.15, 48, 24, 0, TAU, 0, PI / 2); gema.scale(1, .62, 1);
      add(g, malha(gema, mat('gema', () => fis({ color: '#f39a10', roughness: .1, clearcoat: 1, clearcoatRoughness: .05 }))), .06, .068, -.03);
      sal(g, 40, .06, .16, -.03, .18);
      return g;
    },
    lata() {
      const g = new T.Group();
      add(g, tabuaRedonda(.48, .04, M.marinho()));
      const y0 = .04;
      const perfil = [[0, .025], [.2, .012], [.24, 0], [.27, .008], [.3, .05], [.3, .84], [.295, .87], [.255, .955], [.252, .975], [.258, .985], [.25, .995], [.235, .985], [.235, .975]];
      const lado = new T.LatheGeometry(perfil.map(p => new T.Vector2(p[0], p[1])), 128);
      const latM = mat('lataMetal', () => std({ color: '#d8dade', metalness: .95, roughness: .22 }));
      const corpo = new T.CylinderGeometry(.3005, .3005, .79, 128, 1, true); corpo.translate(0, .445, 0);
      add(g, malha(lado, latM), 0, y0);
      const rot = add(g, malha(corpo, mat('lata', () => fis({ map: X.lata(), metalness: .55, roughness: .25, clearcoat: .8 }))), 0, y0); rot.rotation.y = -.6;
      const tampa = torno([[0, .962], [.12, .962], [.16, .965], [.2, .962], [.23, .972], [.235, .975]], 96); add(g, malha(tampa, latM), 0, y0);
      const s = new T.Shape(); s.absellipse(0, 0, .07, .045, 0, TAU); const furo = new T.Path(); furo.absellipse(.012, 0, .035, .022, 0, TAU); s.holes.push(furo);
      const anel = new T.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 32 }); anel.rotateX(-PI / 2);
      add(g, malha(anel, latM), .05, y0 + .975, 0);
      const gotas = coletor(new T.SphereGeometry(1, 10, 8), mat('gota', () => fis({ color: '#ffffff', roughness: 0, transparent: true, opacity: .35, clearcoat: 1 })));
      for (let i = 0; i < 160; i++) { const a = R() * TAU, h = rs(.1, .8); gotas.add(V3(Math.cos(a) * .303, y0 + h, Math.sin(a) * .303), new T.Quaternion().setFromUnitVectors(Y, V3(Math.cos(a), 0, Math.sin(a))), V3(rs(.006, .012), .003, rs(.006, .014)), '#ffffff'); }
      g.add(gotas.malha());
      return g;
    },
    limonada() {
      const g = new T.Group();
      add(g, tabuaRedonda(.55, .04, M.marinho()));
      const y0 = .04;
      const vidro = mat('vidro', () => fis({ color: '#ffffff', roughness: .04, transmission: 1, thickness: .05, ior: 1.5, transparent: true, opacity: 1 }));
      add(g, malha(torno([[0, 0], [.29, 0], [.3, .01], [.345, 1.08], [.34, 1.1], [.325, 1.1], [.284, .07], [0, .07]], 96), vidro), 0, y0);
      const liq = new T.CylinderGeometry(.318, .29, .78, 64); liq.translate(0, .07 + .39, 0);
      add(g, malha(liq, mat('limonada', () => fis({ color: '#f2f4b4', roughness: .15, transmission: .55, thickness: .5, transparent: true, opacity: .92 }))), 0, y0);
      const gelo = mat('gelo', () => fis({ color: '#ffffff', roughness: .1, transmission: .9, thickness: .15, transparent: true, opacity: .95 }));
      for (let i = 0; i < 6; i++) { const c = malha(caixaArred(.13, .13, .13, .025, 3), gelo); c.rotation.set(R(), R(), R()); add(g, c, rs(-.13, .13), y0 + .74 + rs(0, .13), rs(-.13, .13)); }
      const fatia = malha(new T.CylinderGeometry(.18, .18, .035, 48), [mat('casca', () => fis({ color: '#86b52e', roughness: .4, clearcoat: .5 })), mat('citrico', () => fis({ map: X.citrico(), roughness: .3, clearcoat: .6 })), mat('citrico', () => fis({ map: X.citrico() }))]);
      fatia.rotation.set(PI / 2, 0, .2); add(g, fatia, .3, y0 + 1.04, 0);
      const fm = mat('hortela', () => fis({ map: X.folha('#3f8f2e'), roughness: .35, clearcoat: .6 }));
      for (let i = 0; i < 3; i++) { const fg = superficie(18, 8, (u, v, p) => { const larg = Math.sin(u * PI) ** .7 * .07; const vv = (v - .5) * 2; p.set(u * .2, .03 * Math.abs(vv) + .03 * u * u, vv * larg); }); add(g, malha(fg, fm), rs(-.1, .05), y0 + 1.02, rs(-.1, .1)).rotation.set(rs(-.4, .4), R() * TAU, rs(.1, .6)); }
      const canudo = malha(new T.CylinderGeometry(.025, .025, 1.25, 16, 1, true), mat('canudo', () => fis({ map: rep(X.canudo(), 1, 3), roughness: .3, clearcoat: .5 }))); canudo.rotation.z = -.22; add(g, canudo, -.08, y0 + .9, .05);
      return g;
    }
  };
  /* batata palito: cantos arredondados, leve curva e pontas mais tostadas */
  function fritaGeo(lado, comp) {
    const geo = caixaArred(lado, lado, comp, lado * .22, 3);
    deformar(geo, v => { v.x += .012 * Math.sin(v.z / comp * PI + .4); v.y += .006 * fbm(v.x * 30, v.y * 30, v.z * 12); });
    coresVertice(geo, (v, c) => { const t = Math.abs(v.z) / (comp / 2); c.setRGB(1, 1, 1).lerp(new T.Color('#9a5a1c'), Math.max(0, t - .8) * 2.4); });
    return geo;
  }
  function sal(g, n, cx, cy, cz, esp) { const c = coletor(new T.BoxGeometry(1, 1, 1), mat('sal', () => fis({ color: '#ffffff', roughness: .1, clearcoat: 1 }))); for (let i = 0; i < n; i++) c.add(V3(cx + rs(-esp, esp), cy + rs(0, .03), cz + rs(-esp, esp)), new T.Quaternion().setFromEuler(new T.Euler(R() * 3, R() * 3, R() * 3)), V3(.006, .006, .006), '#ffffff'); g.add(c.malha()); }
  function brocolis(g, lugares) {
    const caule = mat('brocCaule', () => fis({ color: '#9cc46a', roughness: .45, clearcoat: .3 }));
    lugares.forEach(([x, z], i) => {
      const br = new T.Group();
      const cg = new T.CylinderGeometry(.028, .04, .14, 16); cg.translate(0, .07, 0); br.add(malha(cg, caule));
      const cab = new T.SphereGeometry(.085, 32, 16, 0, TAU, 0, PI / 2); cab.scale(1, .8, 1); cab.translate(0, .13, 0);
      deformar(cab, v => { const k = fbm(v.x * 25 + i, v.y * 25, v.z * 25); v.x *= 1 + .1 * k; v.z *= 1 + .1 * k; });
      br.add(malha(cab, mat('brocCab', () => std({ color: '#2f6a22', roughness: .8 }))));
      const fl = coletor(new T.IcosahedronGeometry(1, 1), mat('brocFlor', () => std({ roughness: .85 })));
      espalhar(cab, 140, fl, { filtro: (P, N) => N.y > .05, alt: .4, tam: () => { const s = rs(.012, .02); return [s, s, s]; }, cor: () => esc(['#2e6b21', '#3c7d2a', '#255a1a', '#4a8a30']) });
      br.add(fl.malha());
      br.rotation.set(rs(-.5, .5), R() * 3, rs(-.5, .5)); add(g, br, x, .04, z);
    });
  }

  const MODELOS = [
    ['uramaki', 'Uramaki', () => PRATOS.uramaki()], ['hossomaki', 'Hossomaki', () => PRATOS.hossomaki()], ['temaki', 'Temaki', () => PRATOS.temaki()],
    ['sashimi', 'Sashimi', () => PRATOS.sashimi()], ['niguiri', 'Niguiri', () => PRATOS.niguiri()],
    ['pizza-calabresa', 'Pizza de calabresa', () => PRATOS.pizza('calabresa')], ['pizza-mussarela', 'Pizza de muçarela', () => PRATOS.pizza('mussarela')],
    ['pizza-frango', 'Pizza de frango', () => PRATOS.pizza('frango')], ['pizza-margherita', 'Pizza margherita', () => PRATOS.pizza('margherita')],
    ['pizza-chocolate', 'Pizza doce de chocolate', () => PRATOS.pizza('chocolate')],
    ['burger', 'Hambúrguer com queijo', () => PRATOS.burger('simples')], ['burger-salada', 'Hambúrguer com salada', () => PRATOS.burger('salada')], ['burger-bacon', 'Hambúrguer com bacon', () => PRATOS.burger('bacon')],
    ['fritas', 'Batata frita', () => PRATOS.fritas()], ['mandioca', 'Mandioca frita', () => PRATOS.mandioca()],
    ['marmita-frango', 'Marmita de frango', () => PRATOS.marmita('frango')], ['marmita-bife', 'Marmita de bife', () => PRATOS.marmita('bife')], ['marmita-fit', 'Marmita fit', () => PRATOS.marmita('fit')],
    ['prato-executivo', 'Prato executivo', () => PRATOS.pratoExecutivo()], ['prato-bife', 'Bife acebolado com fritas', () => PRATOS.pratoBife()],
    ['ovo', 'Ovo frito', () => PRATOS.ovo()], ['lata', 'Bebida em lata', () => PRATOS.lata()], ['limonada', 'Suco ou limonada', () => PRATOS.limonada()]
  ];
  /* caixa de limites só das malhas comuns (as instanciadas atrapalham a conta no three r149) */
  function caixaDe(obj) { obj.updateMatrixWorld(true); const b = new T.Box3(); obj.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); return b; }

  const porId = Object.fromEntries(MODELOS.map(m => [m[0], m]));

  function criar(id) {
    const m = porId[id]; if (!m) return null;
    semente = hash(id);
    const g = m[2]();
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }

  /* ---------- cena, luz e reflexos ---------- */
  function ambiente(renderer) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, '#e9e9ea'); gr.addColorStop(.55, '#9a9da6'); gr.addColorStop(1, '#3a3e4a');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    [[110, 50], [380, 60], [250, 30]].forEach(([x, y]) => { const r = g.createRadialGradient(x, y, 0, x, y, 70); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(x - 70, y - 70, 140, 140); });
    g.fillStyle = 'rgba(227,192,109,.35)'; g.fillRect(0, 120, 512, 10);
    const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.encoding = T.sRGBEncoding;
    const pm = new T.PMREMGenerator(renderer); const rt = pm.fromEquirectangular(t); pm.dispose(); t.dispose();
    return rt.texture;
  }
  function luzes(cena, alcance = 3) {
    cena.add(new T.HemisphereLight(0xffffff, 0x7a6a55, .55));
    const k = new T.DirectionalLight(0xfff6ea, 1.5); k.position.set(3, 7, 4); k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -alcance, right: alcance, top: alcance, bottom: -alcance, near: .5, far: 30 }); k.shadow.bias = -0.0004; k.shadow.normalBias = .02;
    cena.add(k);
    const f = new T.DirectionalLight(0xdfe6ff, .45); f.position.set(-5, 3, -2); cena.add(f);
    return k;
  }
  function novoRenderer(canvas, alpha = true) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, alpha, preserveDrawingBuffer: false });
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0x000000, 0);
    return r;
  }
  const sombraChao = (tam = 8) => { const p = new T.Mesh(new T.PlaneGeometry(tam, tam), new T.ShadowMaterial({ opacity: .22 })); p.rotation.x = -PI / 2; p.receiveShadow = true; return p; };
  function enquadrar(camera, obj, elev = .62, azim = .5, folga = 1.18) {
    const box = caixaDe(obj); const s = box.getSize(new T.Vector3()); const c = box.getCenter(new T.Vector3());
    const raio = box.getBoundingSphere(new T.Sphere()).radius * folga;
    const dist = raio / Math.sin(camera.fov * PI / 360) * .66;
    camera.position.set(c.x + Math.sin(azim) * Math.cos(elev) * dist, c.y + Math.sin(elev) * dist, c.z + Math.cos(azim) * Math.cos(elev) * dist);
    camera.lookAt(c.x, c.y, c.z); camera.near = dist / 20; camera.far = dist * 6; camera.updateProjectionMatrix();
  }

  /* ---------- miniaturas (imagem PNG gerada uma vez por modelo) ---------- */
  let TH = null; const CACHE = {};
  function thumb(id) {
    if (CACHE[id]) return CACHE[id];
    if (!porId[id]) return null;
    try {
      if (!TH) {
        const canvas = document.createElement('canvas'); canvas.width = 480; canvas.height = 360;
        const r = novoRenderer(canvas); r.setSize(480, 360, false);
        const cena = new T.Scene(); cena.environment = ambiente(r); luzes(cena, 2.2); cena.add(sombraChao());
        TH = { r, cena, cam: new T.PerspectiveCamera(30, 480 / 360, .1, 100), canvas };
      }
      const obj = criar(id); TH.cena.add(obj);
      enquadrar(TH.cam, obj, .6, .55, 1.08);
      TH.r.render(TH.cena, TH.cam);
      CACHE[id] = TH.canvas.toDataURL('image/png');
      TH.cena.remove(obj);
      return CACHE[id];
    } catch (e) { return null; }
  }

  /* imagens <img data-p3d="id"> sem src são preenchidas uma de cada vez, sem travar a página */
  const fila = []; let ocupado = false;
  function processar() {
    if (ocupado) return; ocupado = true;
    const passo = () => { const img = fila.shift(); if (!img) { ocupado = false; return; } if (img.isConnected && !img.getAttribute('src')) { const src = thumb(img.dataset.p3d); if (src) img.src = src; } setTimeout(passo, 0); };
    setTimeout(passo, 30);
  }
  function procurar(raiz) { if (raiz.matches && raiz.matches('img[data-p3d]:not([src])')) fila.push(raiz); if (raiz.querySelectorAll) raiz.querySelectorAll('img[data-p3d]:not([src])').forEach(i => fila.push(i)); if (fila.length) processar(); }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) procurar(n); }))).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== 'loading') procurar(document.body); else document.addEventListener('DOMContentLoaded', () => procurar(document.body));

  /* ---------- visualizador girando (um só, reaproveitado) ---------- */
  let V = null;
  function mostrar(el, id) {
    if (!porId[id]) return false;
    if (!V) {
      const canvas = document.createElement('canvas');
      const r = novoRenderer(canvas);
      const cena = new T.Scene(); cena.environment = ambiente(r); luzes(cena, 2.2); cena.add(sombraChao());
      V = { r, cena, cam: new T.PerspectiveCamera(30, 4 / 3, .1, 100), canvas, obj: null, id: null, el: null, raf: 0, t0: 0 };
      V.ro = new ResizeObserver(() => ajustar());
    }
    if (V.id !== id) { if (V.obj) V.cena.remove(V.obj); V.obj = criar(id); V.cena.add(V.obj); V.id = id; enquadrar(V.cam, V.obj, .55, .5, 1.12); }
    if (V.el !== el) { if (V.el) V.ro.unobserve(V.el); V.el = el; el.appendChild(V.canvas); V.ro.observe(el); }
    ajustar();
    cancelAnimationFrame(V.raf); V.t0 = performance.now();
    const passo = t => { if (!V.el || !V.canvas.isConnected) return; V.obj.rotation.y = (t - V.t0) / 1000 * .6; V.r.render(V.cena, V.cam); V.raf = requestAnimationFrame(passo); };
    V.raf = requestAnimationFrame(passo);
    return true;
  }
  function ajustar() { if (!V || !V.el) return; const w = V.el.clientWidth || 300, h = V.el.clientHeight || 225; V.r.setPixelRatio(Math.min(devicePixelRatio, 2)); V.r.setSize(w, h, false); V.cam.aspect = w / h; V.cam.updateProjectionMatrix(); }
  function esconder() { if (!V) return; cancelAnimationFrame(V.raf); if (V.el) V.ro.unobserve(V.el); if (V.canvas.parentNode) V.canvas.remove(); V.el = null; }

  /* ---------- mesa giratória do site ---------- */
  function mesa(el, ids, aoMudar) {
    const canvas = document.createElement('canvas'); canvas.className = 'mesa-canvas'; el.appendChild(canvas);
    const r = novoRenderer(canvas);
    const cena = new T.Scene(); cena.environment = ambiente(r);
    const key = luzes(cena, 5.5); key.position.set(4, 9, 6);
    const cam = new T.PerspectiveCamera(30, 1, .1, 100);
    const RAIO = 2.85, N = ids.length, PASSO = PI * 2 / N;
    const giro = new T.Group(); cena.add(giro);
    const tampo = new T.Mesh(new T.CylinderGeometry(4.25, 4.25, .2, 128), M.marinho()); tampo.position.y = -.1; tampo.receiveShadow = true; giro.add(tampo);
    const aro = new T.Mesh(new T.TorusGeometry(4.25, .07, 16, 200), M.ouro()); aro.rotation.x = PI / 2; giro.add(aro);
    const aro2 = new T.Mesh(new T.TorusGeometry(1.55, .025, 12, 160), M.ouro()); aro2.rotation.x = PI / 2; aro2.position.y = .005; giro.add(aro2);
    const centro = new T.Mesh(new T.CylinderGeometry(.55, .62, .14, 64), M.ouro()); centro.position.y = .07; centro.castShadow = true; giro.add(centro);
    const pe = new T.Mesh(new T.CylinderGeometry(1.2, 1.6, .5, 64), M.marinho()); pe.position.y = -.45; cena.add(pe);
    const vagas = ids.map((id, i) => {
      const vaga = new T.Group(); const a = i * PASSO; vaga.position.set(Math.sin(a) * RAIO, 0, Math.cos(a) * RAIO); vaga.rotation.y = a;
      const interno = new T.Group(); vaga.add(interno); giro.add(vaga);
      return { vaga, interno, id };
    });
    const ordem = [0]; for (let k = 1; ordem.length < N; k++) { if (k < N) ordem.push(k); if (N - k > k) ordem.push(N - k); }
    const montarVaga = () => {
      const i = ordem.shift(); if (i == null) return; const v = vagas[i];
      const obj = criar(v.id) || new T.Group();
      const box = caixaDe(obj); const s = box.getSize(new T.Vector3());
      const k = Math.min(1.75 / Math.max(s.x, s.z, 1.2), 1.15 / Math.max(s.y, .01)); obj.scale.setScalar(k);
      v.interno.add(obj); setTimeout(montarVaga, 30);
    };
    montarVaga();
    let atual = 0, rot = 0, alvo = 0, arrastando = false, x0 = 0, rot0 = 0, ultimoToque = performance.now(), visivel = true, raf = 0, tAnt = performance.now();
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tamanho() {
      const w = el.clientWidth, h = el.clientHeight; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false);
      cam.aspect = w / h; const estreito = w / h < 1.3;
      cam.fov = 32;
      cam.position.set(0, estreito ? 5.6 : 3.7, estreito ? 11.6 : 8.4); cam.lookAt(0, estreito ? 0 : .3, RAIO * (estreito ? .3 : .62)); cam.updateProjectionMatrix();
    }
    function ir(i, avisar = true) {
      atual = ((i % N) + N) % N;
      let alvoBruto = -atual * PASSO; while (alvoBruto - rot > PI) alvoBruto -= PI * 2; while (alvoBruto - rot < -PI) alvoBruto += PI * 2;
      alvo = alvoBruto; ultimoToque = performance.now();
      if (avisar && aoMudar) aoMudar(atual);
    }
    function quadro(t) {
      const dt = Math.min((t - tAnt) / 1000, .05); tAnt = t;
      if (!arrastando) rot += (alvo - rot) * Math.min(1, dt * 5);
      giro.rotation.y = rot;
      vagas.forEach((v, i) => {
        const ativo = i === atual && !arrastando;
        v.interno.rotation.y = ativo && !calmo ? v.interno.rotation.y + dt * .55 : v.interno.rotation.y * (1 - Math.min(1, dt * 3));
        const ly = ativo ? .12 : 0, le = ativo ? 1.22 : 1; v.interno.position.y += (ly - v.interno.position.y) * Math.min(1, dt * 4); const e = v.interno.scale.x + (le - v.interno.scale.x) * Math.min(1, dt * 4); v.interno.scale.setScalar(e);
      });
      if (!calmo && !arrastando && t - ultimoToque > 5500) ir(atual + 1);
      r.render(cena, cam);
      raf = visivel ? requestAnimationFrame(quadro) : 0;
    }
    const io = new IntersectionObserver(es => { visivel = es[0].isIntersecting; if (visivel && !raf) { tAnt = performance.now(); raf = requestAnimationFrame(quadro); } });
    io.observe(el);
    new ResizeObserver(tamanho).observe(el); tamanho();
    canvas.addEventListener('pointerdown', e => { arrastando = true; x0 = e.clientX; rot0 = rot; canvas.setPointerCapture(e.pointerId); el.classList.add('arrastando'); });
    canvas.addEventListener('pointermove', e => { if (!arrastando) return; rot = rot0 + (e.clientX - x0) * .006; });
    const soltar = () => { if (!arrastando) return; arrastando = false; el.classList.remove('arrastando'); ir(Math.round(-rot / PASSO)); };
    canvas.addEventListener('pointerup', soltar); canvas.addEventListener('pointercancel', soltar);
    raf = requestAnimationFrame(quadro);
    return { ir, prox: () => ir(atual + 1), ant: () => ir(atual - 1), get atual() { return atual; } };
  }

  /* Qual modelo 3D combina com o item, pelo campo modelo3d ou pelo nome */
  const REGRAS = [
    [/temaki/, 'temaki'], [/uramaki|calif[oó]rnia|filad[eé]lfia/, 'uramaki'], [/hoss?omaki|kappa|maki/, 'hossomaki'],
    [/sashimi/, 'sashimi'], [/ni[gq]u?iri|sushi/, 'niguiri'],
    [/pizza.*(chocolate|doce|brigadeiro|nutella|banana)/, 'pizza-chocolate'], [/margh?erita|marguerita/, 'pizza-margherita'],
    [/pizza.*frango|frango.*catupiry/, 'pizza-frango'], [/calabresa|pepperoni/, 'pizza-calabresa'], [/pizza|mu[çc]arela|mussarela/, 'pizza-mussarela'],
    [/marmita.*(bife|carne)/, 'marmita-bife'], [/marmita.*(fit|legume)/, 'marmita-fit'], [/marmita|quentinha/, 'marmita-frango'],
    [/bacon/, 'burger-bacon'], [/x-?salada|x-?tudo|salada/, 'burger-salada'], [/burger|x-|hamb[uú]rguer|lanche|sandu[ií]che/, 'burger'],
    [/mandioca|aipim|macaxeira/, 'mandioca'], [/bife|fil[eé]|picanha|alcatra|carne/, 'prato-bife'], [/batata|fritas/, 'fritas'],
    [/executivo|prato|almo[çc]o|\bpf\b|frango/, 'prato-executivo'], [/\bovo/, 'ovo'],
    [/refri|lata|cerveja|coca|guaran[aá]/, 'lata'], [/suco|limonada|drink|bebida|caipirinha/, 'limonada']
  ];
  function modeloDe(item) {
    if (!item) return null;
    if (item.modelo3d === 'nenhum') return null;
    if (item.modelo3d && porId[item.modelo3d]) return item.modelo3d;
    const n = String(item.nome || '').toLowerCase();
    const r = REGRAS.find(([re]) => re.test(n));
    return r ? r[1] : null;
  }

  FT.p3d = { MODELOS: MODELOS.map(m => ({ id: m[0], nome: m[1] })), criar, thumb, pronto: id => CACHE[id] || null, mostrar, esconder, mesa, modeloDe, existe: id => !!porId[id] };
})();
