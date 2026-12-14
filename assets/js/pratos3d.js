/* Ficha Técnica 360 · Pratos em 3D (three.js), modelados em código.
 * Cada prato é montado com geometrias e texturas desenhadas aqui (nenhuma imagem externa).
 * Expõe: FT.p3d.MODELOS, FT.p3d.criar(modelo), FT.p3d.thumb(modelo), FT.p3d.mostrar(el, modelo),
 *        FT.p3d.esconder(), FT.p3d.mesa(el, modelos, aoMudar)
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
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const PI = Math.PI;

  /* ---------- texturas desenhadas em canvas ---------- */
  const TX = {};
  function tex(chave, w, h, desenhar, repetir) {
    if (TX[chave]) return TX[chave];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); const s0 = semente; semente = hash(chave); desenhar(g, w, h); semente = s0;
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    if (repetir) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    TX[chave] = t; return t;
  }
  const rep = (t, x, y) => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(x, y); return c; };
  const elipse = (g, x, y, rx, ry, a, cor) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, PI * 2); g.fillStyle = cor; g.fill(); g.restore(); };
  const ruido = (g, w, h, n, cores, tam = 1.5) => { for (let i = 0; i < n; i++) { g.fillStyle = cores[(R() * cores.length) | 0]; g.fillRect(R() * w, R() * h, tam * rs(.5, 1.5), tam * rs(.5, 1.5)); } };

  const X = {
    arroz: () => tex('arroz', 256, 256, (g, w, h) => {
      g.fillStyle = '#e9e3d6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) { const x = R() * w, y = R() * h, a = R() * PI; elipse(g, x + 1, y + 1.5, 6.5, 2.8, a, 'rgba(150,140,120,.35)'); elipse(g, x, y, 6, 2.6, a, R() < .5 ? '#fbfaf5' : '#f3efe4'); }
    }, true),
    arrozGergelim: () => tex('arrozGergelim', 256, 256, (g, w, h) => {
      g.drawImage(X.arroz().image, 0, 0);
      for (let i = 0; i < 90; i++) elipse(g, R() * w, R() * h, 4, 2.2, R() * PI, R() < .8 ? '#e7cf95' : '#2a231d');
    }, true),
    nori: () => tex('nori', 256, 256, (g, w, h) => {
      g.fillStyle = '#1b261b'; g.fillRect(0, 0, w, h);
      ruido(g, w, h, 5000, ['rgba(52,72,46,.55)', 'rgba(8,12,8,.6)', 'rgba(70,92,60,.35)'], 1.6);
      g.strokeStyle = 'rgba(80,100,70,.18)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(0, R() * h); g.lineTo(w, R() * h); g.stroke(); }
    }, true),
    salmao: () => tex('salmao', 256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ee6a33'); gr.addColorStop(.5, '#f58a52'); gr.addColorStop(1, '#ef7038');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = -2; i < 9; i++) { g.beginPath(); const x0 = i * 34; g.moveTo(x0, 0); g.bezierCurveTo(x0 + 40, h * .3, x0 - 20, h * .7, x0 + 30, h); g.lineWidth = rs(3, 6); g.strokeStyle = 'rgba(255,236,220,.85)'; g.stroke(); }
      ruido(g, w, h, 600, ['rgba(255,180,140,.25)', 'rgba(210,80,40,.25)'], 2);
    }, true),
    atum: () => tex('atum', 256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#a3172f'); gr.addColorStop(1, '#c53148');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(i * 28, 0); g.quadraticCurveTo(i * 28 + 30, h / 2, i * 28, h); g.lineWidth = 2; g.strokeStyle = 'rgba(255,170,170,.25)'; g.stroke(); }
    }, true),
    corteUramaki: () => tex('corteUramaki', 256, 256, (g, w) => {
      const c = w / 2;
      g.save(); g.beginPath(); g.arc(c, c, c, 0, PI * 2); g.clip(); g.drawImage(X.arroz().image, 0, 0);
      g.beginPath(); g.arc(c, c, c * .6, 0, PI * 2); g.lineWidth = 7; g.strokeStyle = '#18221a'; g.stroke();
      g.save(); g.beginPath(); g.arc(c, c, c * .57, 0, PI * 2); g.clip();
      g.drawImage(X.salmao().image, c - 60, c - 52, 72, 104);
      g.fillStyle = '#fbf8ef'; g.beginPath(); g.roundRect ? g.roundRect(c + 14, c - 46, 44, 92, 14) : g.rect(c + 14, c - 46, 44, 92); g.fill();
      g.restore(); g.restore();
      for (let i = 0; i < 70; i++) { const a = R() * PI * 2, r = c * rs(.72, .97); elipse(g, c + Math.cos(a) * r, c + Math.sin(a) * r, 4, 2, R() * PI, R() < .85 ? '#e2c98c' : '#2a231d'); }
    }),
    corteHosso: () => tex('corteHosso', 256, 256, (g, w) => {
      const c = w / 2;
      g.save(); g.beginPath(); g.arc(c, c, c, 0, PI * 2); g.clip(); g.drawImage(X.arroz().image, 0, 0); g.restore();
      g.beginPath(); g.arc(c, c, c - 7, 0, PI * 2); g.lineWidth = 14; g.strokeStyle = '#18221a'; g.stroke();
      g.fillStyle = '#4f8f33'; g.fillRect(c - 26, c - 26, 52, 52); g.fillStyle = '#bfe08f'; g.fillRect(c - 18, c - 18, 36, 36);
      g.fillStyle = 'rgba(255,255,230,.6)'; for (let i = 0; i < 6; i++) elipse(g, c + rs(-10, 10), c + rs(-10, 10), 3, 1.5, R() * PI, 'rgba(240,250,210,.8)');
    }),
    madeira: () => tex('madeira', 512, 512, (g, w, h) => {
      g.fillStyle = '#a8713c'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { g.beginPath(); const y = R() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * .02 + i) * 6 + rs(-2, 2)); g.lineWidth = rs(1, 4); g.strokeStyle = R() < .5 ? 'rgba(95,52,20,.28)' : 'rgba(220,170,110,.18)'; g.stroke(); }
    }, true),
    ardosia: () => tex('ardosia', 256, 256, (g, w, h) => { g.fillStyle = '#26272c'; g.fillRect(0, 0, w, h); ruido(g, w, h, 3000, ['rgba(70,72,80,.5)', 'rgba(15,15,18,.6)'], 2); }, true),
    borda: () => tex('borda', 256, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c98b45'); gr.addColorStop(.5, '#e0aa62'); gr.addColorStop(1, '#b97a39');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { const x = R() * w, y = R() * h, r = rs(3, 10); const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(120,60,20,.55)'); rg.addColorStop(1, 'rgba(120,60,20,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
      ruido(g, w, h, 500, ['rgba(255,230,180,.35)'], 1.5);
    }, true),
    topoPizza: tipo => tex('topoPizza-' + tipo, 512, 512, (g, w) => {
      const c = w / 2;
      g.fillStyle = '#d49a52'; g.beginPath(); g.arc(c, c, c, 0, PI * 2); g.fill();
      if (tipo === 'chocolate') {
        const gr = g.createRadialGradient(c - 60, c - 60, 10, c, c, c); gr.addColorStop(0, '#6a3b22'); gr.addColorStop(1, '#3a1d10');
        g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * .9, 0, PI * 2); g.fill();
        for (let i = 0; i < 40; i++) elipse(g, c + rs(-200, 200), c + rs(-200, 200), rs(10, 30), rs(4, 10), R() * PI, 'rgba(140,80,45,.35)');
      } else {
        g.fillStyle = '#b3301c'; g.beginPath(); g.arc(c, c, c * .92, 0, PI * 2); g.fill();
        g.fillStyle = tipo === 'frango' ? '#f3d88f' : '#f2cb63';
        g.beginPath(); for (let a = 0; a <= PI * 2 + .01; a += .05) { const r = c * (.86 + Math.sin(a * 9) * .015 + Math.sin(a * 23) * .01); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.fill();
        for (let i = 0; i < 160; i++) { const a = R() * PI * 2, r = R() * c * .82; elipse(g, c + Math.cos(a) * r, c + Math.sin(a) * r, rs(8, 26), rs(5, 14), R() * PI, R() < .5 ? 'rgba(250,226,150,.75)' : 'rgba(222,170,70,.55)'); }
        for (let i = 0; i < 45; i++) { const a = R() * PI * 2, r = R() * c * .8, x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, rr = rs(6, 18); const rg = g.createRadialGradient(x, y, 0, x, y, rr); rg.addColorStop(0, 'rgba(176,104,36,.75)'); rg.addColorStop(1, 'rgba(176,104,36,0)'); g.fillStyle = rg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
        for (let i = 0; i < 420; i++) { const a = R() * PI * 2, r = R() * c * .85; g.fillStyle = R() < .6 ? '#4b6a2a' : '#2f4418'; g.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r, rs(1.5, 3.5), rs(1.5, 3)); }
      }
      g.strokeStyle = 'rgba(120,70,30,.35)'; g.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const a = i * PI / 4; g.beginPath(); g.moveTo(c - Math.cos(a) * c * .9, c - Math.sin(a) * c * .9); g.lineTo(c + Math.cos(a) * c * .9, c + Math.sin(a) * c * .9); g.stroke(); }
    }),
    calabresa: () => tex('calabresa', 128, 128, (g, w) => {
      const c = w / 2; const gr = g.createRadialGradient(c, c, 5, c, c, c); gr.addColorStop(0, '#c85660'); gr.addColorStop(1, '#a23843');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 26; i++) elipse(g, c + rs(-44, 44), c + rs(-44, 44), rs(3, 6), rs(2, 5), R() * PI, '#f3cfc6');
      g.beginPath(); g.arc(c, c, c - 4, 0, PI * 2); g.lineWidth = 8; g.strokeStyle = '#6e1f29'; g.stroke();
    }),
    tomate: () => tex('tomate', 128, 128, (g, w) => {
      const c = w / 2; g.fillStyle = '#d02c22'; g.fillRect(0, 0, w, w);
      g.fillStyle = '#e8553f'; g.beginPath(); g.arc(c, c, c - 9, 0, PI * 2); g.fill();
      for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5; elipse(g, c + Math.cos(a) * 28, c + Math.sin(a) * 28, 17, 11, a, '#f39a72'); for (let k = 0; k < 4; k++) elipse(g, c + Math.cos(a) * rs(22, 34), c + Math.sin(a) * rs(22, 34), 3, 2, a, '#f4d36b'); }
      g.fillStyle = '#e1473a'; g.beginPath(); g.arc(c, c, 11, 0, PI * 2); g.fill();
    }),
    pao: () => tex('pao', 256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d79446'); gr.addColorStop(.6, '#b9681f'); gr.addColorStop(1, '#a95a18');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) elipse(g, R() * w, rs(h * .25, h * .95), 4.5, 2.2, R() * PI, '#f4e3b8');
    }, true),
    miolo: () => tex('miolo', 128, 128, (g, w, h) => { g.fillStyle = '#efd39c'; g.fillRect(0, 0, w, h); ruido(g, w, h, 900, ['rgba(200,160,90,.5)', 'rgba(255,240,210,.6)'], 2); }),
    carne: () => tex('carne', 256, 256, (g, w, h) => {
      g.fillStyle = '#5a301e'; g.fillRect(0, 0, w, h);
      ruido(g, w, h, 4000, ['rgba(130,75,45,.6)', 'rgba(35,18,10,.7)', 'rgba(160,100,60,.4)'], 2.5);
    }, true),
    grelha: cor => tex('grelha-' + cor, 256, 256, (g, w, h) => {
      g.fillStyle = cor; g.fillRect(0, 0, w, h);
      ruido(g, w, h, 1800, ['rgba(255,240,210,.25)', 'rgba(90,50,20,.25)'], 2.5);
      g.strokeStyle = 'rgba(70,35,12,.75)'; g.lineWidth = 9; g.lineCap = 'round';
      for (let i = -4; i < 10; i++) { g.beginPath(); g.moveTo(i * 34, 0); g.lineTo(i * 34 + 90, h); g.stroke(); }
    }, true),
    alface: () => tex('alface', 256, 256, (g, w, h) => {
      g.fillStyle = '#7cbf48'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(220,245,180,.6)'; g.lineWidth = 3;
      for (let i = 0; i < 14; i++) { const a = i * PI * 2 / 14; g.beginPath(); g.moveTo(w / 2, h / 2); g.quadraticCurveTo(w / 2 + Math.cos(a + .3) * 60, h / 2 + Math.sin(a + .3) * 60, w / 2 + Math.cos(a) * 128, h / 2 + Math.sin(a) * 128); g.stroke(); }
      ruido(g, w, h, 800, ['rgba(60,130,30,.35)', 'rgba(170,220,120,.35)'], 3);
    }),
    bacon: () => tex('bacon', 256, 64, (g, w, h) => {
      const faixas = ['#a8343a', '#f0cdbf', '#b8454a', '#ead1c2', '#9c2f35'];
      let y = 0; faixas.forEach((c, i) => { const hh = i % 2 ? 9 : 16; g.fillStyle = c; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * .05 + i) * 3); g.lineTo(w, y + hh + 4); g.lineTo(0, y + hh + 4); g.fill(); y += hh; });
    }),
    papel: () => tex('papel', 256, 256, (g, w, h) => { g.fillStyle = '#c79c64'; g.fillRect(0, 0, w, h); ruido(g, w, h, 2500, ['rgba(150,110,60,.4)', 'rgba(230,200,150,.35)'], 2); }, true),
    lata: () => tex('lata', 512, 256, (g, w, h) => {
      g.fillStyle = '#b8121f'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d9d9dc'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18);
      g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(0, 150); for (let x = 0; x <= w; x += 8) g.lineTo(x, 150 + Math.sin(x / w * PI * 4) * 16); g.lineTo(w, 175); for (let x = w; x >= 0; x -= 8) g.lineTo(x, 175 + Math.sin(x / w * PI * 4) * 16); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 54px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('REFRI', w * .25, 115); g.fillText('REFRI', w * .75, 115);
    }),
    citrico: () => tex('citrico', 128, 128, (g, w) => {
      const c = w / 2; g.fillStyle = '#9cc63a'; g.fillRect(0, 0, w, w);
      g.fillStyle = '#f4f7d8'; g.beginPath(); g.arc(c, c, c - 6, 0, PI * 2); g.fill();
      for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9; g.fillStyle = '#d6e86a'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c - 12, a + .06, a + PI * 2 / 9 - .06); g.fill(); }
    }),
    canudo: () => tex('canudo', 64, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c99a42'; for (let y = -64; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 24); g.lineTo(w, y + 36); g.lineTo(0, y + 12); g.fill(); } }, true),
    molhoFeijao: () => tex('molhoFeijao', 128, 128, (g, w, h) => { g.fillStyle = '#3c2014'; g.fillRect(0, 0, w, h); ruido(g, w, h, 900, ['rgba(110,60,35,.5)', 'rgba(20,10,5,.5)'], 3); }, true)
  };

  /* ---------- materiais ---------- */
  const MC = {};
  const mat = (chave, f) => MC[chave] || (MC[chave] = f());
  const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: .6, metalness: 0 }, o));
  const M = {
    louca: () => mat('louca', () => std({ color: '#f7f6f2', roughness: .18 })),
    ardosia: () => mat('ardosia', () => std({ map: rep(X.ardosia(), 2, 2), roughness: .85 })),
    madeira: () => mat('madeira', () => std({ map: rep(X.madeira(), 1, 1), roughness: .7 })),
    arroz: (rx = 1, ry = 1) => mat('arroz' + rx + ry, () => std({ map: rep(X.arroz(), rx, ry), roughness: .8 })),
    nori: () => mat('nori', () => std({ map: rep(X.nori(), 2, 1), roughness: .75, side: T.DoubleSide })),
    salmao: () => mat('salmao', () => std({ map: rep(X.salmao(), 1, 1), roughness: .35 })),
    atum: () => mat('atum', () => std({ map: rep(X.atum(), 1, 1), roughness: .35 })),
    cream: () => mat('cream', () => std({ color: '#fbf8ef', roughness: .45 })),
    borda: () => mat('borda', () => std({ map: rep(X.borda(), 6, 1), roughness: .75 })),
    aluminio: () => mat('aluminio', () => std({ color: '#d3d6db', metalness: .9, roughness: .3, side: T.DoubleSide })),
    ouro: () => mat('ouro', () => std({ color: '#c9973a', metalness: 1, roughness: .28 })),
    marinho: () => mat('marinho', () => std({ color: '#0b1530', roughness: .3, metalness: .15 })),
    verde: () => mat('verde', () => std({ color: '#3f8a2c', roughness: .6 })),
    fritas: () => mat('fritas', () => std({ color: '#ffffff', roughness: .65 }))
  };

  /* ---------- peças básicas ---------- */
  const malha = (geo, m) => new T.Mesh(geo, m);
  const torno = (pts, m, seg = 64) => malha(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg), m);
  function prato(r = 1.05) {
    return torno([[0, 0], [r * .6, 0], [r * .64, .015], [r * .7, .03], [r * .93, .07], [r, .095], [r * .985, .108], [r * .92, .088], [r * .66, .042], [0, .042]], M.louca(), 72);
  }
  function tigela(r = .82, h = .42) {
    return torno([[0, 0], [r * .5, 0], [r * .55, .03], [r * .85, h * .55], [r, h], [r * .97, h + .02], [r * .82, h * .55], [r * .48, .06], [0, .06]], M.louca(), 72);
  }
  function tabua(w, d, h, m) { const geo = new T.BoxGeometry(w, h, d); const o = malha(geo, m); o.position.y = h / 2; return o; }
  function tabuaRedonda(r, h = .07, m = M.madeira()) { const o = malha(new T.CylinderGeometry(r, r, h, 72), m); o.position.y = h / 2; return o; }
  function formaBolha(rx, rz, onda = .12, fase = 0, n = 48) {
    const s = new T.Shape();
    for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; const k = 1 + onda * Math.sin(3 * a + fase) + onda * .5 * Math.sin(5 * a + fase * 2); const x = Math.cos(a) * rx * k, y = Math.sin(a) * rz * k; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    return s;
  }
  function bolha(rx, rz, alt, m, onda, fase) {
    const geo = new T.ExtrudeGeometry(formaBolha(rx, rz, onda, fase), { depth: alt, bevelEnabled: true, bevelThickness: alt * .6, bevelSize: Math.min(rx, rz) * .12, bevelSegments: 4, curveSegments: 32 });
    geo.rotateX(-PI / 2); return malha(geo, m);
  }
  function monte(rx, ry, rz, m) { const o = malha(new T.SphereGeometry(1, 40, 20, 0, PI * 2, 0, PI / 2), m); o.scale.set(rx, ry, rz); return o; }
  function instancias(geo, m, n, f) {
    const im = new T.InstancedMesh(geo, m, n); const d = new T.Object3D(); const cor = new T.Color();
    for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); const c = f(i, d); d.updateMatrix(); im.setMatrixAt(i, d.matrix); if (c) im.setColorAt(i, cor.set(c)); }
    if (im.instanceColor) im.instanceColor.needsUpdate = true; return im;
  }
  const add = (g, o, x = 0, y = 0, z = 0) => { o.position.x += x; o.position.y += y; o.position.z += z; g.add(o); return o; };
  function wasabiGengibre(g, x, z) {
    const w = add(g, malha(new T.IcosahedronGeometry(.11, 2), std({ color: '#8dba3c', roughness: .8 })), x, .1, z - .2); w.scale.set(1, .7, 1.1);
    for (let i = 0; i < 4; i++) { const p = add(g, malha(new T.SphereGeometry(.13, 20, 10, 0, PI * 2, 0, PI / 3), std({ color: '#f3b2a6', roughness: .5, side: T.DoubleSide })), x + rs(-.04, .04), .08 + i * .02, z + .16 + rs(-.03, .03)); p.scale.set(1, .5, .7); p.rotation.set(rs(-.4, .4), R() * PI, rs(-.3, .3)); }
  }

  /* ---------- pratos ---------- */
  function pecaRolo(r, h, lado, corte) {
    const geo = new T.CylinderGeometry(r, r, h, 40);
    return malha(geo, [lado, corte, corte]);
  }
  const PRATOS = {
    uramaki() {
      const g = new T.Group();
      add(g, tabua(2.3, 1.35, .08, M.ardosia()));
      const lado = mat('uraLado', () => std({ map: rep(X.arrozGergelim(), 3, 1), roughness: .8 }));
      const corte = mat('uraCorte', () => std({ map: X.corteUramaki(), roughness: .55 }));
      for (let i = 0; i < 8; i++) {
        const p = pecaRolo(.2, .17, lado, corte); const row = i % 2, col = (i / 2) | 0;
        p.rotation.set(rs(-.06, .06), R() * PI * 2, rs(-.06, .06));
        add(g, p, -.78 + col * .43, .08 + .085, (row ? .24 : -.24) + rs(-.02, .02));
      }
      wasabiGengibre(g, .9, 0);
      return g;
    },
    hossomaki() {
      const g = new T.Group();
      add(g, tabua(2.1, 1.2, .08, M.ardosia()));
      const lado = mat('hosLado', () => std({ map: rep(X.nori(), 3, 1), roughness: .75 }));
      const corte = mat('hosCorte', () => std({ map: X.corteHosso(), roughness: .6 }));
      for (let i = 0; i < 8; i++) { const p = pecaRolo(.14, .2, lado, corte); p.rotation.y = R() * PI; add(g, p, -.75 + (i % 4) * .34, .18, i < 4 ? -.2 : .2); }
      wasabiGengibre(g, .78, 0);
      return g;
    },
    temaki() {
      const g = new T.Group();
      add(g, tabua(1.5, 1.2, .08, M.ardosia()));
      const suporte = add(g, malha(new T.CylinderGeometry(.34, .4, .22, 40), M.madeira()), 0, .19, 0);
      void suporte;
      const cone = new T.Group();
      const h = 1.15, r = .42;
      const casca = malha(new T.ConeGeometry(r, h, 48, 1, true), M.nori()); casca.rotation.x = PI; cone.add(casca);
      const aba = malha(new T.ConeGeometry(r * 1.05, h * .92, 48, 1, true, 0, 2.6), M.nori()); aba.rotation.x = PI; aba.position.y = -h * .04; cone.add(aba);
      const topo = h / 2;
      const arroz = monte(.38, .22, .38, M.arroz(2, 1)); arroz.position.y = topo - .04; cone.add(arroz);
      for (let i = 0; i < 10; i++) { const c = malha(new T.BoxGeometry(.13, .1, .12), M.salmao()); c.position.set(rs(-.2, .2), topo + rs(.1, .2), rs(-.18, .18)); c.rotation.set(R(), R() * 3, R()); cone.add(c); }
      for (let i = 0; i < 3; i++) { const b = malha(new T.SphereGeometry(.09, 20, 12), M.cream()); b.scale.set(1, .6, 1); b.position.set(rs(-.15, .15), topo + .14, rs(-.15, .15)); cone.add(b); }
      for (let i = 0; i < 14; i++) { const c = malha(new T.CylinderGeometry(.014, .014, .05, 8), std({ color: '#4f9a2e', roughness: .6 })); c.position.set(rs(-.22, .22), topo + rs(.16, .26), rs(-.2, .2)); c.rotation.set(R() * 3, 0, R() * 3); cone.add(c); }
      cone.position.y = .3 + h / 2 - .1; cone.rotation.z = .22; cone.rotation.x = -.12;
      g.add(cone);
      wasabiGengibre(g, .55, .25);
      return g;
    },
    sashimi() {
      const g = new T.Group();
      const s = new T.Shape(); const w = 1.1, d = .68, rr = .18;
      s.moveTo(-w + rr, -d); s.lineTo(w - rr, -d); s.quadraticCurveTo(w, -d, w, -d + rr); s.lineTo(w, d - rr); s.quadraticCurveTo(w, d, w - rr, d); s.lineTo(-w + rr, d); s.quadraticCurveTo(-w, d, -w, d - rr); s.lineTo(-w, -d + rr); s.quadraticCurveTo(-w, -d, -w + rr, -d);
      const pg = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .02, bevelSize: .03, bevelSegments: 3 }); pg.rotateX(-PI / 2);
      add(g, malha(pg, mat('loucaEscura', () => std({ color: '#1c2238', roughness: .25 }))), 0, .02, 0);
      add(g, instancias(new T.CylinderGeometry(.008, .008, .45, 5), std({ color: '#f4f4ee', roughness: .5 }), 220, (i, o) => { o.position.set(rs(-.75, .45), .09 + R() * .08, rs(-.32, .32)); o.rotation.set(PI / 2 + rs(-.3, .3), 0, rs(-1, 1)); }));
      const folha = new T.Shape(); folha.moveTo(0, 0); folha.quadraticCurveTo(.3, .22, .7, 0); folha.quadraticCurveTo(.3, -.22, 0, 0);
      const fg = new T.ShapeGeometry(folha, 16); fg.rotateX(-PI / 2);
      const f1 = add(g, malha(fg, std({ color: '#3b7d2b', roughness: .55, side: T.DoubleSide })), -.55, .17, -.05); f1.rotation.y = .3;
      for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
        const fat = malha(new T.BoxGeometry(.22, .08, .52, 1, 1, 1), M.salmao());
        fat.rotation.set(0, row ? .08 : -.08, -.62);
        add(g, fat, -.45 + i * .15, .2, row ? .2 : -.2);
      }
      wasabiGengibre(g, .82, 0);
      return g;
    },
    niguiri() {
      const g = new T.Group();
      add(g, tabua(1.7, 1.05, .08, M.ardosia()));
      for (let k = 0; k < 2; k++) {
        const p = new T.Group();
        const a = malha(new T.CapsuleGeometry(.13, .32, 8, 20), M.arroz(1, 1)); a.rotation.z = PI / 2; a.scale.set(1, 1, .8); a.position.y = .11; p.add(a);
        const pg = new T.BoxGeometry(.66, .05, .3, 24, 1, 6); const pos = pg.attributes.position;
        for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, pos.getY(i) - 1.1 * x * x - .6 * z * z); }
        pg.computeVertexNormals();
        const peixe = malha(pg, M.atum()); peixe.position.y = .25; p.add(peixe);
        p.rotation.y = .45; p.position.set(k ? .32 : -.32, .08, k ? .12 : -.12); g.add(p);
      }
      wasabiGengibre(g, .68, .05);
      return g;
    },
    pizza(tipo = 'calabresa') {
      const g = new T.Group(); const esc = tipo === 'chocolate' ? .78 : 1;
      add(g, tabuaRedonda(1.14 * esc));
      const base = malha(new T.CylinderGeometry(esc, esc, .05, 80), [M.borda(), mat('topo-' + tipo, () => std({ map: X.topoPizza(tipo), roughness: tipo === 'chocolate' ? .35 : .6 })), M.borda()]);
      add(g, base, 0, .095, 0);
      const borda = malha(new T.TorusGeometry(esc * .955, .07 * esc, 16, 96), M.borda()); borda.rotation.x = PI / 2; add(g, borda, 0, .125, 0);
      const y = .122; const ocupado = [];
      const lugar = (rmax, dmin) => { for (let t = 0; t < 40; t++) { const a = R() * PI * 2, r = Math.sqrt(R()) * rmax; const p = [Math.cos(a) * r, Math.sin(a) * r]; if (ocupado.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > dmin)) { ocupado.push(p); return p; } } return [rs(-rmax, rmax) * .7, rs(-rmax, rmax) * .7]; };
      const rodela = (r, m) => malha(new T.CylinderGeometry(r, r, .025, 28), [std({ color: '#7e2a30', roughness: .5 }), m, m]);
      const azeitonas = n => { for (let i = 0; i < n; i++) { const p = lugar(.75, .15); const o = malha(new T.TorusGeometry(.035, .02, 10, 20), std({ color: '#1d1a17', roughness: .25 })); o.rotation.x = PI / 2; add(g, o, p[0], y + .02, p[1]); } };
      if (tipo === 'calabresa') {
        const m = mat('calab', () => std({ map: X.calabresa(), roughness: .45 }));
        for (let i = 0; i < 18; i++) { const p = lugar(.78, .2); const o = rodela(.105, m); o.rotation.set(rs(-.08, .08), R() * 3, rs(-.08, .08)); add(g, o, p[0], y + .01, p[1]); }
        for (let i = 0; i < 12; i++) { const o = malha(new T.TorusGeometry(rs(.06, .09), .012, 8, 28), std({ color: '#efe4cf', roughness: .4, transparent: true, opacity: .85 })); o.rotation.set(PI / 2 + rs(-.2, .2), 0, R() * 3); add(g, o, rs(-.7, .7) * .9, y + .03, rs(-.7, .7) * .9); }
        azeitonas(6);
      } else if (tipo === 'mussarela') {
        const m = mat('tomateTopo', () => std({ map: X.tomate(), roughness: .35 }));
        for (let i = 0; i < 7; i++) { const p = lugar(.7, .26); add(g, rodela(.12, m), p[0], y + .01, p[1]); }
        azeitonas(7);
      } else if (tipo === 'frango') {
        add(g, instancias(new T.BoxGeometry(.07, .025, .03), std({ roughness: .7 }), 90, (i, o) => { const a = R() * PI * 2, r = Math.sqrt(R()) * .8; o.position.set(Math.cos(a) * r, y + .015, Math.sin(a) * r); o.rotation.set(rs(-.3, .3), R() * 3, rs(-.3, .3)); return R() < .5 ? '#d9a35e' : '#c98d45'; }));
        add(g, instancias(new T.BoxGeometry(.02, .006, .02), std({ color: '#ffffff' }), 160, (i, o) => { const a = R() * PI * 2, r = Math.sqrt(R()) * .82; o.position.set(Math.cos(a) * r, y + .03, Math.sin(a) * r); o.rotation.y = R() * 3; return R() < .5 ? '#4b6a2a' : '#2f4418'; }));
        for (let i = 0; i < 6; i++) { const o = malha(new T.SphereGeometry(.15, 24, 12), std({ color: '#fbf8f0', roughness: .35 })); o.scale.set(1, .22, 1); const p = lugar(.65, .3); add(g, o, p[0], y + .02, p[1]); }
      } else if (tipo === 'margherita') {
        const mt = mat('tomateTopo', () => std({ map: X.tomate(), roughness: .35 }));
        for (let i = 0; i < 7; i++) { const o = malha(new T.SphereGeometry(.16, 24, 12), std({ color: '#fbf5e3', roughness: .4 })); o.scale.set(1, .25, 1); const p = lugar(.7, .25); add(g, o, p[0], y + .02, p[1]); }
        for (let i = 0; i < 6; i++) { const p = lugar(.72, .22); add(g, rodela(.11, mt), p[0], y + .01, p[1]); }
        const folha = new T.Shape(); folha.moveTo(0, 0); folha.quadraticCurveTo(.07, .08, .2, 0); folha.quadraticCurveTo(.07, -.08, 0, 0);
        for (let i = 0; i < 9; i++) { const fg = new T.ShapeGeometry(folha, 10); fg.rotateX(-PI / 2); const o = malha(fg, std({ color: '#2f7d32', roughness: .5, side: T.DoubleSide })); o.rotation.y = R() * PI * 2; add(g, o, rs(-.6, .6), y + .05, rs(-.6, .6)); }
      } else if (tipo === 'chocolate') {
        const pts = []; for (let i = 0; i < 12; i++) pts.push(new T.Vector3(-.55 + i * .1, y + .03, (i % 2 ? .45 : -.45) * (1 - Math.abs(i - 5.5) / 9)));
        add(g, malha(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, .02, 8), std({ color: '#fbf6e6', roughness: .3 })));
      }
      return g;
    },
    burger(tipo = 'simples') {
      const g = new T.Group();
      add(g, tabuaRedonda(.98));
      let y = .07;
      const miolo = mat('miolo', () => std({ map: X.miolo(), roughness: .8 }));
      const paoLado = mat('paoLado', () => std({ map: rep(X.pao(), 3, 1), roughness: .5 }));
      add(g, malha(new T.CylinderGeometry(.6, .55, .16, 56), [paoLado, miolo, paoLado]), 0, y + .08); y += .16;
      const carneGeo = new T.CylinderGeometry(.66, .64, .18, 56, 3); const pos = carneGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z); if (r > .5) { const a = Math.atan2(z, x), k = 1 + .03 * Math.sin(a * 7) + .02 * Math.sin(a * 13); pos.setX(i, x * k); pos.setZ(i, z * k); } }
      carneGeo.computeVertexNormals();
      add(g, malha(carneGeo, mat('carne', () => std({ map: rep(X.carne(), 2, 1), roughness: .75 }))), 0, y + .09); y += .18;
      const queijoGeo = new T.PlaneGeometry(1.22, 1.22, 28, 28); queijoGeo.rotateX(-PI / 2); const qp = queijoGeo.attributes.position;
      for (let i = 0; i < qp.count; i++) { const x = qp.getX(i), z = qp.getZ(i), d = Math.hypot(x, z); if (d > .56) qp.setY(i, -(d - .56) * 1.1); }
      queijoGeo.computeVertexNormals();
      const q = add(g, malha(queijoGeo, std({ color: '#ffbe2e', roughness: .3, side: T.DoubleSide })), 0, y + .015); q.rotation.y = PI / 4; y += .02;
      if (tipo === 'bacon') {
        const mb = mat('bacon', () => std({ map: X.bacon(), roughness: .45, side: T.DoubleSide }));
        for (let i = 0; i < 3; i++) { const bg = new T.PlaneGeometry(1.5, .2, 40, 1); bg.rotateX(-PI / 2); const bp = bg.attributes.position; for (let k = 0; k < bp.count; k++) bp.setY(k, .05 * Math.sin(bp.getX(k) * 11 + i) - Math.max(0, Math.abs(bp.getX(k)) - .6) * .5); bg.computeVertexNormals(); const o = add(g, malha(bg, mb), 0, y + .03 + i * .015, -.18 + i * .18); o.rotation.y = rs(-.3, .3); }
        y += .08;
      }
      if (tipo === 'salada') {
        add(g, malha(new T.CylinderGeometry(.34, .34, .055, 32), [std({ color: '#c62b22', roughness: .4 }), mat('tomateTopo', () => std({ map: X.tomate(), roughness: .35 })), std({ color: '#c62b22' })]), -.2, y + .03, .05);
        add(g, malha(new T.CylinderGeometry(.34, .34, .055, 32), [std({ color: '#c62b22', roughness: .4 }), mat('tomateTopo', () => std({ map: X.tomate(), roughness: .35 })), std({ color: '#c62b22' })]), .22, y + .035, -.04);
        y += .06;
        const fg = new T.RingGeometry(0, .72, 96, 6); fg.rotateX(-PI / 2); const fp = fg.attributes.position;
        for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); const k = 1 + .08 * Math.sin(a * 9); fp.setX(i, x * k); fp.setZ(i, z * k); fp.setY(i, .05 * Math.sin(a * 17) * (r / .72) ** 2 - (r / .72) ** 3 * .05); }
        fg.computeVertexNormals();
        add(g, malha(fg, std({ map: X.alface(), roughness: .5, side: T.DoubleSide })), 0, y + .01); y += .04;
      }
      const molho = malha(new T.SphereGeometry(.4, 32, 12), std({ color: '#f6efd8', roughness: .3 })); molho.scale.set(1, .12, 1); add(g, molho, 0, y + .01); y += .02;
      const dome = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * PI / 2; dome.push([Math.cos(a) * .6, Math.sin(a) * .42]); } dome.unshift([0, 0]);
      const paoTopo = torno(dome.reverse().concat([[0, 0]]).reverse(), mat('paoTopo', () => std({ map: X.pao(), roughness: .45 })), 64);
      add(g, paoTopo, .02, y, 0);
      return g;
    },
    fritas() {
      const g = new T.Group();
      add(g, tabuaRedonda(.95));
      const caixa = malha(new T.CylinderGeometry(.5, .36, .78, 4, 1, true), mat('papel', () => std({ map: rep(X.papel(), 2, 1), roughness: .9, side: T.DoubleSide })));
      caixa.rotation.y = PI / 4; add(g, caixa, -.12, .07 + .39, -.05);
      const faixa = malha(new T.CylinderGeometry(.505, .48, .12, 4, 1, true), mat('faixaOuro', () => std({ color: '#c9973a', metalness: .6, roughness: .35, side: T.DoubleSide }))); faixa.rotation.y = PI / 4; add(g, faixa, -.12, .07 + .62, -.05);
      const fritaGeo = new T.BoxGeometry(.075, .7, .075);
      add(g, instancias(fritaGeo, M.fritas(), 46, (i, o) => { o.position.set(-.12 + rs(-.24, .24), .5 + rs(.05, .32), -.05 + rs(-.24, .24)); o.rotation.set(rs(-.28, .28), R() * 3, rs(-.28, .28)); return ['#f1bd4c', '#f4c95d', '#e7a93a', '#f6d273'][i % 4]; }));
      add(g, instancias(new T.BoxGeometry(.07, .07, .55), M.fritas(), 7, (i, o) => { o.position.set(.35 + rs(-.12, .12), .1 + i * .015, .45 + rs(-.1, .1)); o.rotation.y = rs(-1, 1); return '#f0bb48'; }));
      const cuia = add(g, tigela(.22, .14), .55, .07, -.35); void cuia;
      const k = malha(new T.CylinderGeometry(.2, .2, .02, 32), std({ color: '#b5150f', roughness: .25 })); add(g, k, .55, .07 + .12, -.35);
      return g;
    },
    mandioca() {
      const g = new T.Group();
      add(g, tigela(.95, .38));
      add(g, instancias(new T.BoxGeometry(.14, .13, .62, 1, 1, 1), mat('mandioca', () => std({ color: '#ffffff', roughness: .55 })), 30, (i, o) => { const a = R() * PI * 2, r = Math.sqrt(R()) * .55; o.position.set(Math.cos(a) * r, .2 + R() * .3, Math.sin(a) * r); o.rotation.set(rs(-.5, .5), R() * PI, rs(-.4, .4)); return ['#e9b84f', '#dca43c', '#f0c868', '#d49433'][i % 4]; }));
      return g;
    },
    marmita(tipo = 'frango') {
      const g = new T.Group();
      const al = M.aluminio();
      const parede = malha(new T.CylinderGeometry(.78, .66, .3, 4, 1, true), al); parede.rotation.y = PI / 4; parede.scale.set(1.25, 1, .85); add(g, parede, 0, .15, 0);
      const fundo = malha(new T.PlaneGeometry(1.32, .8), al); fundo.rotation.x = -PI / 2; add(g, fundo, 0, .005, 0);
      const s = new T.Shape(); s.moveTo(-.88, -.6); s.lineTo(.88, -.6); s.lineTo(.88, .6); s.lineTo(-.88, .6); s.lineTo(-.88, -.6);
      const furo = new T.Path(); furo.moveTo(-.69, -.47); furo.lineTo(.69, -.47); furo.lineTo(.69, .47); furo.lineTo(-.69, .47); furo.lineTo(-.69, -.47); s.holes.push(furo);
      const bg = new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2 }); bg.rotateX(-PI / 2);
      add(g, malha(bg, al), 0, .29, 0);
      const arroz = monte(.38, .26, .4, M.arroz(2, 2)); add(g, arroz, -.33, .05, 0);
      const grelhaFrango = mat('grelhaFrango', () => std({ map: rep(X.grelha('#e2bd85'), 2, 2), roughness: .6 }));
      const grelhaCarne = mat('grelhaCarne', () => std({ map: rep(X.grelha('#7a4128'), 2, 2), roughness: .55 }));
      const feijao = () => { add(g, monte(.28, .13, .2, mat('molhoF', () => std({ map: X.molhoFeijao(), roughness: .35 }))), .33, .08, -.22); add(g, instancias(new T.SphereGeometry(.034, 10, 8), std({ roughness: .3 }), 34, (i, o) => { const a = R() * PI * 2, r = Math.sqrt(R()); o.position.set(.33 + Math.cos(a) * r * .22, .16 + (1 - r * r) * .05, -.22 + Math.sin(a) * r * .15); o.scale.set(1.5, 1, 1); o.rotation.y = R() * 3; return R() < .5 ? '#5c3322' : '#4a2618'; })); };
      if (tipo === 'frango') {
        feijao();
        const f = bolha(.26, .14, .05, grelhaFrango, .1, 1); f.rotation.y = .2; add(g, f, .3, .14, .17);
        add(g, instancias(new T.BoxGeometry(.1, .09, .1), std({ roughness: .6 }), 8, (i, o) => { o.position.set(-.08 + rs(-.1, .1), .2 + rs(0, .04), .25 + rs(-.08, .08)); o.rotation.set(R(), R(), R()); return '#f1d48a'; }));
      } else if (tipo === 'bife') {
        feijao();
        const b = bolha(.28, .15, .05, grelhaCarne, .14, 2); b.rotation.y = -.15; add(g, b, .3, .14, .17);
        for (let i = 0; i < 9; i++) { const o = malha(new T.TorusGeometry(rs(.05, .08), .013, 8, 24), std({ color: '#e7c27d', roughness: .3, transparent: true, opacity: .9 })); o.rotation.set(PI / 2 + rs(-.4, .4), 0, R() * 3); add(g, o, .3 + rs(-.15, .15), .24 + rs(0, .03), .17 + rs(-.07, .07)); }
      } else {
        const f = bolha(.26, .14, .05, grelhaFrango, .1, 1); add(g, f, .3, .14, -.2);
        for (let i = 0; i < 5; i++) { const br = new T.Group(); br.add(malha(new T.CylinderGeometry(.025, .035, .12, 8), std({ color: '#9cc46a' }))); for (let k = 0; k < 7; k++) { const s2 = malha(new T.IcosahedronGeometry(.05, 1), M.verde()); s2.position.set(rs(-.05, .05), .08 + rs(0, .03), rs(-.05, .05)); br.add(s2); } br.rotation.z = rs(-.5, .5); add(br === null ? g : g, br, .15 + (i % 3) * .14, .14, .14 + ((i / 3) | 0) * .14); }
        add(g, instancias(new T.CylinderGeometry(.06, .06, .025, 18), std({ color: '#ef8a24', roughness: .45 }), 9, (i, o) => { o.position.set(.5 + rs(-.08, .08), .12 + i * .012, .2 + rs(-.12, .12)); o.rotation.set(rs(-.6, .6), 0, rs(-.6, .6)); }));
      }
      return g;
    },
    pratoBife() {
      const g = new T.Group(); add(g, prato(1.1));
      const b = bolha(.42, .27, .06, mat('grelhaCarne', () => std({ map: rep(X.grelha('#7a4128'), 2, 2), roughness: .55 })), .15, 2); b.rotation.y = .3; add(g, b, -.22, .06, -.08);
      for (let i = 0; i < 14; i++) { const o = malha(new T.TorusGeometry(rs(.06, .1), .015, 8, 26), std({ color: '#e5bd73', roughness: .3, transparent: true, opacity: .9 })); o.rotation.set(PI / 2 + rs(-.5, .5), 0, R() * 3); add(g, o, -.22 + rs(-.25, .25), .17 + rs(0, .05), -.08 + rs(-.15, .15)); }
      add(g, instancias(new T.BoxGeometry(.065, .065, .5), M.fritas(), 18, (i, o) => { o.position.set(.48 + rs(-.12, .12), .09 + (i % 4) * .045, .2 + rs(-.2, .2)); o.rotation.set(rs(-.2, .2), rs(-1.2, 1.2), rs(-.2, .2)); return ['#f1bd4c', '#f4c95d', '#e7a93a'][i % 3]; }));
      return g;
    },
    pratoExecutivo() {
      const g = new T.Group(); add(g, prato(1.1));
      add(g, monte(.34, .18, .34, M.arroz(2, 2)), -.35, .05, -.1);
      add(g, monte(.26, .1, .2, mat('molhoF', () => std({ map: X.molhoFeijao(), roughness: .35 }))), .25, .05, -.38);
      add(g, instancias(new T.SphereGeometry(.032, 10, 8), std({ roughness: .3 }), 28, (i, o) => { const a = R() * PI * 2, r = Math.sqrt(R()); o.position.set(.25 + Math.cos(a) * r * .2, .12, -.38 + Math.sin(a) * r * .14); o.scale.set(1.5, 1, 1); return '#5c3322'; }));
      const f = bolha(.3, .16, .05, mat('grelhaFrango', () => std({ map: rep(X.grelha('#e2bd85'), 2, 2), roughness: .6 })), .1, 1); f.rotation.y = -.3; add(g, f, .35, .06, .15);
      const fg = new T.CircleGeometry(.22, 40); fg.rotateX(-PI / 2); const fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const a = Math.atan2(fp.getZ(i), fp.getX(i)); fp.setY(i, .03 * Math.sin(a * 8)); } fg.computeVertexNormals();
      add(g, malha(fg, std({ map: X.alface(), roughness: .5, side: T.DoubleSide })), -.3, .09, .42);
      add(g, malha(new T.CylinderGeometry(.11, .11, .03, 24), [std({ color: '#c62b22' }), mat('tomateTopo', () => std({ map: X.tomate(), roughness: .35 })), std({ color: '#c62b22' })]), -.15, .13, .4);
      return g;
    },
    ovo() {
      const g = new T.Group(); add(g, prato(.85));
      add(g, bolha(.42, .36, .015, std({ color: '#fbfbf6', roughness: .3 }), .1, 3), 0, .05, 0);
      const gema = malha(new T.SphereGeometry(.16, 32, 16, 0, PI * 2, 0, PI / 2), std({ color: '#f4a21c', roughness: .15 })); gema.scale.y = .7; add(g, gema, .06, .09, -.03);
      return g;
    },
    lata() {
      const g = new T.Group();
      const p = [[0, 0], [.27, 0], [.3, .035], [.3, .86], [.26, .96], [.245, .985], [0, .985]];
      const lado = torno(p, mat('lata', () => std({ map: X.lata(), metalness: .55, roughness: .3 })), 64);
      lado.rotation.y = -.6; add(g, lado);
      const topo = malha(new T.CircleGeometry(.24, 40), std({ color: '#cfd2d6', metalness: .9, roughness: .25 })); topo.rotation.x = -PI / 2; add(g, topo, 0, .986, 0);
      const anel = malha(new T.TorusGeometry(.05, .012, 8, 20), std({ color: '#c0c3c8', metalness: .9, roughness: .3 })); anel.rotation.x = -PI / 2; add(g, anel, .06, .995, 0);
      const desc = add(g, tabuaRedonda(.48, .04, M.marinho())); desc.position.y = -.02; g.children.forEach(c => { if (c !== desc) c.position.y += .02; });
      return g;
    },
    limonada() {
      const g = new T.Group();
      add(g, tabuaRedonda(.55, .04, M.marinho()));
      const copo = torno([[0, .04], [.3, .04], [.34, 1.1], [.32, 1.1], [.28, .08], [0, .08]], new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .22, roughness: .05, side: T.DoubleSide, depthWrite: false }), 48);
      const liquido = malha(new T.CylinderGeometry(.315, .275, .8, 40), std({ color: '#eef0a8', transparent: true, opacity: .78, roughness: .1 })); add(g, liquido, 0, .48, 0);
      for (let i = 0; i < 5; i++) { const c = malha(new T.BoxGeometry(.13, .13, .13), new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .45, roughness: .05 })); c.rotation.set(R(), R(), R()); add(g, c, rs(-.13, .13), .72 + rs(0, .12), rs(-.13, .13)); }
      const fatia = malha(new T.CylinderGeometry(.18, .18, .04, 32), [std({ color: '#86b52e' }), mat('citrico', () => std({ map: X.citrico(), roughness: .4 })), mat('citrico', () => std({ map: X.citrico() }))]);
      fatia.rotation.set(PI / 2, 0, .2); add(g, fatia, .3, 1.05, 0);
      const canudo = malha(new T.CylinderGeometry(.025, .025, 1.25, 12), mat('canudo', () => std({ map: rep(X.canudo(), 1, 3), roughness: .4 }))); canudo.rotation.z = -.22; add(g, canudo, -.08, .95, .05);
      add(g, copo);
      return g;
    }
  };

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
    const box = new T.Box3().setFromObject(obj); const s = box.getSize(new T.Vector3()); const c = box.getCenter(new T.Vector3());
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
      const obj = criar(id) || new T.Group();
      const box = new T.Box3().setFromObject(obj); const s = box.getSize(new T.Vector3());
      const k = Math.min(1.75 / Math.max(s.x, s.z, 1.2), 1.15 / s.y); obj.scale.setScalar(k);
      const interno = new T.Group(); interno.add(obj); vaga.add(interno); giro.add(vaga);
      return { vaga, interno };
    });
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

  FT.p3d = { MODELOS: MODELOS.map(m => ({ id: m[0], nome: m[1] })), criar, thumb, mostrar, esconder, mesa, modeloDe, existe: id => !!porId[id] };
})();
