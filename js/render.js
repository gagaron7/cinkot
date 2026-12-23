// Cinkot – vykreslování (canvas 2D), částice, vyskakovací čísla
import { TIERS, tierR, fmt, MACHINES, ERAS } from './data.js';

const TAU = Math.PI * 2;
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// ---------- sprity mincí ----------
function poly(g, cx, cy, R, n, rot) { g.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }
export function drawCoinSprite(g, t, cx, cy, R) {
  const T = TIERS[t], c = T.c, c2 = T.c2;
  const rg = (r0, r1, x, y, st) => { const q = g.createRadialGradient(x, y, r0, cx, cy, r1); st.forEach(([o, col]) => q.addColorStop(o, col)); return q; };
  g.save(); g.lineJoin = 'round';
  if (T.k === 'metal') {
    g.fillStyle = rg(R * 0.1, R, cx - R * 0.35, cy - R * 0.4, [[0, c2], [0.55, c], [1, shade(c, -0.45)]]);
    g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    g.lineWidth = R * 0.14; g.strokeStyle = shade(c, -0.35); g.stroke();
    g.lineWidth = R * 0.08; g.strokeStyle = shade(c2, 0.1); g.globalAlpha = 0.7; g.beginPath(); g.arc(cx, cy, R * 0.66, 0, TAU); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = shade(c, -0.25); g.font = `900 ${R * 0.95}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(t + 1), cx, cy + R * 0.06);
  } else if (T.k === 'gem') {
    poly(g, cx, cy, R, 8, TAU / 16); g.fillStyle = rg(R * 0.1, R, cx - R * 0.3, cy - R * 0.4, [[0, c2], [0.5, c], [1, shade(c, -0.5)]]); g.fill();
    g.lineWidth = R * 0.12; g.strokeStyle = shade(c, -0.4); g.stroke();
    poly(g, cx, cy, R * 0.55, 8, TAU / 16); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); g.lineWidth = R * 0.06; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke();
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = TAU / 16 + i / 8 * TAU; g.moveTo(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.stroke();
  } else if (T.k === 'rock') {
    g.fillStyle = rg(R * 0.1, R, cx - R * 0.3, cy - R * 0.3, [[0, '#a08a7c'], [0.6, c], [1, '#2a211d']]); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    g.fillStyle = 'rgba(0,0,0,.35)'; [[-.3, -.2, .28], [.35, .1, .22], [-.05, .45, .18], [.2, -.5, .14]].forEach(([x, y, r]) => { g.beginPath(); g.arc(cx + x * R, cy + y * R, r * R, 0, TAU); g.fill(); });
    g.lineWidth = R * 0.16; g.strokeStyle = c2; g.globalAlpha = 0.85; g.beginPath(); g.arc(cx, cy, R * 0.94, -2.6, -0.4); g.stroke(); g.globalAlpha = 1;
  } else if (T.k === 'planet') {
    g.fillStyle = rg(R * 0.1, R, cx - R * 0.35, cy - R * 0.35, [[0, '#9fdcff'], [0.55, c], [1, '#0b2a66']]); g.beginPath(); g.arc(cx, cy, R * 0.8, 0, TAU); g.fill();
    g.fillStyle = c2; g.beginPath(); g.ellipse(cx - R * 0.15, cy - R * 0.1, R * 0.28, R * 0.18, 0.5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(cx + R * 0.25, cy + R * 0.25, R * 0.18, R * 0.12, -0.4, 0, TAU); g.fill();
    g.lineWidth = R * 0.12; g.strokeStyle = '#ffe9b3'; g.beginPath(); g.ellipse(cx, cy, R * 1.0, R * 0.32, -0.4, 0, TAU); g.stroke();
  } else if (T.k === 'star') {
    g.fillStyle = 'rgba(255,225,74,.35)'; poly(g, cx, cy, R, 16, 0); g.fill();
    g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? R * 0.62 : R; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fill();
    g.fillStyle = rg(0, R * 0.6, cx, cy, [[0, '#fff'], [1, '#ffd23a']]); g.beginPath(); g.arc(cx, cy, R * 0.58, 0, TAU); g.fill();
  } else if (T.k === 'hole') {
    g.lineWidth = R * 0.22; g.strokeStyle = c2; g.shadowColor = c2; g.shadowBlur = R * 0.6; g.beginPath(); g.arc(cx, cy, R * 0.82, 0, TAU); g.stroke(); g.shadowBlur = 0;
    g.lineWidth = R * 0.1; g.strokeStyle = '#ffd1ff'; g.beginPath(); g.arc(cx, cy, R * 0.9, 0.3, 2.2); g.stroke();
    g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R * 0.66, 0, TAU); g.fill();
  } else if (T.k === 'galaxy') {
    g.fillStyle = rg(0, R, cx, cy, [[0, '#2a1060'], [1, '#0a0420']]); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    g.lineWidth = R * 0.2; g.lineCap = 'round';
    for (let a = 0; a < 2; a++) { g.strokeStyle = a ? c : c2; g.beginPath(); for (let i = 0; i <= 18; i++) { const q = i / 18, th = q * 4 + a * Math.PI, r = q * R * 0.85; const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, R * 0.18, 0, TAU); g.fill();
  } else if (T.k === 'nova') {
    g.fillStyle = rg(0, R, cx, cy, [[0, c2], [0.5, c], [1, 'rgba(255,60,0,.2)']]); g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? R * 0.7 : R; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, R * 0.32, 0, TAU); g.fill();
  } else if (T.k === 'cosmos') {
    g.fillStyle = rg(0, R, cx, cy, [[0, '#2a3a9a'], [1, c]]); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    const r = rnd(7); g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.85; g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, R * 0.1, R * 0.1); }
    g.lineWidth = R * 0.12; g.strokeStyle = c2; g.beginPath(); g.arc(cx, cy, R * 0.94, 0, TAU); g.stroke();
  } else {
    for (let i = 0; i < 12; i++) { g.fillStyle = `hsl(${i * 30},95%,60%)`; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, i / 12 * TAU, (i + 1) / 12 * TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(cx, cy, R * 0.45, 0, TAU); g.fill();
    g.fillStyle = '#c0239a'; g.font = `900 ${R * 0.8}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('∞', cx, cy + R * 0.05);
  }
  g.restore();
  // lesk
  if (T.k === 'metal' || T.k === 'gem' || T.k === 'rock' || T.k === 'planet') {
    g.save(); g.globalAlpha = 0.5; g.strokeStyle = '#fff'; g.lineWidth = R * 0.1; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, R * 0.8, Math.PI * 1.08, Math.PI * 1.45); g.stroke(); g.restore();
  }
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export class Renderer {
  constructor(cv, eng) {
    this.cv = cv; this.g = cv.getContext('2d'); this.eng = eng; this.dpr = 1; this.cw = 300; this.ch = 400;
    this.sprites = []; this.bg = null; this.bgM = -1;
    this.NP = 360; this.pt = new Float32Array(this.NP * 7); this.pc = new Array(this.NP).fill('#fff'); this.pn = 0; this.pi = 0;
    this.pops = []; for (let i = 0; i < 40; i++) this.pops.push({ life: 0, x: 0, y: 0, txt: '', size: 12, col: '#5cff8a' });
    this.pp = 0; this.popBudget = 0; this.refV = 0;
    this.rings = []; this.bigs = []; this.shake = 0; this.t = 0; this.shakeOn = true;
    this.beams = [];
  }
  resize() {
    const r = this.cv.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1); this.cw = Math.max(100, r.width); this.ch = Math.max(100, r.height);
    this.cv.width = Math.round(this.cw * this.dpr); this.cv.height = Math.round(this.ch * this.dpr);
    this.cv.style.width = this.cw + 'px'; this.cv.style.height = this.ch + 'px';
    this.fit(); this.sprites = []; this.bg = null;
  }
  fit() {
    const v = this.eng.mach.view, top = this.insT || 0, bot = this.insB || 0, ah = Math.max(100, this.ch - top - bot);
    this.sc = Math.min(this.cw / v.w, ah / v.h);
    this.ox = (this.cw - v.w * this.sc) / 2 - v.x * this.sc; this.oy = top + (ah - v.h * this.sc) / 2 - v.y * this.sc;
  }
  toWorld(px, py) { return [(px - this.ox) / this.sc, (py - this.oy) / this.sc]; }
  sprite(t) {
    let s = this.sprites[t]; if (s) return s;
    const R = tierR(t), k = this.sc * this.dpr, pad = 4, size = Math.ceil((R * 2 + pad * 2) * k);
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
    drawCoinSprite(g, t, size / 2, size / 2, R * k);
    return (this.sprites[t] = c);
  }
  // ----- efekty -----
  burst(x, y, col, n, spd = 160, life = 0.6) {
    for (let k = 0; k < n; k++) {
      const i = this.pi; this.pi = (this.pi + 1) % this.NP; const o = i * 7, a = Math.random() * TAU, s = spd * (0.3 + Math.random() * 0.9);
      this.pt[o] = x; this.pt[o + 1] = y; this.pt[o + 2] = Math.cos(a) * s; this.pt[o + 3] = Math.sin(a) * s - 30; this.pt[o + 4] = life * (0.6 + Math.random() * 0.6); this.pt[o + 5] = life; this.pt[o + 6] = 1.5 + Math.random() * 2.2;
      this.pc[i] = col;
    }
  }
  pop(x, y, txt, size, col) {
    if (this.popBudget <= 0) return; this.popBudget--;
    const p = this.pops[this.pp]; this.pp = (this.pp + 1) % this.pops.length;
    p.life = 0.75; p.x = x + (Math.random() - 0.5) * 10; p.y = y - 4; p.txt = txt; p.size = size; p.col = col;
  }
  confetti(n = 60) {
    const v = this.eng.mach.view, cols = ['#ffd24a', '#3ef08f', '#ff5fae', '#5fd6ff', '#c48bff', '#fff'];
    for (let k = 0; k < n; k++) { const i = this.pi; this.pi = (this.pi + 1) % this.NP; const o = i * 7;
      this.pt[o] = v.x + Math.random() * v.w; this.pt[o + 1] = v.y - 10; this.pt[o + 2] = (Math.random() - 0.5) * 120; this.pt[o + 3] = 60 + Math.random() * 200; this.pt[o + 4] = 1.6 + Math.random(); this.pt[o + 5] = 2.6; this.pt[o + 6] = 3 + Math.random() * 3; this.pc[i] = cols[k % cols.length]; }
  }
  ring(x, y, col, R = 70) { this.rings.push({ x, y, col, R, t: 0 }); if (this.rings.length > 12) this.rings.shift(); }
  big(txt, col, sub) { this.bigs.push({ txt, col, sub, t: 0 }); if (this.bigs.length > 3) this.bigs.shift(); }
  kick(a) { if (this.shakeOn) this.shake = Math.min(14, Math.max(this.shake, a)); }
  clearFx() { this.refV = 0; this.pn = 0; this.pt.fill(0); this.rings.length = 0; this.bigs.length = 0; for (const p of this.pops) p.life = 0; }

  // ----- pozadí -----
  makeBg() {
    const m = this.eng.mach, c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, m.bg[0]); gr.addColorStop(1, m.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    g.setTransform(this.sc * this.dpr, 0, 0, this.sc * this.dpr, this.ox * this.dpr, this.oy * this.dpr);
    const r = rnd(11 + this.eng.s.m * 7), id = m.id, v = m.view;
    const stars = (n, a = 1) => { g.fillStyle = '#fff'; for (let i = 0; i < n; i++) { g.globalAlpha = (0.2 + r() * 0.7) * a; const s = r() < 0.1 ? 1.8 : 0.9; g.fillRect(-100 + r() * 560, -100 + r() * 700, s, s); } g.globalAlpha = 1; };
    if (id === 'garaz') { g.fillStyle = 'rgba(255,255,255,.07)'; for (let y = -100; y < 620; y += 22) for (let x = -100; x < 460; x += 22) { g.beginPath(); g.arc(x, y, 1, 0, TAU); g.fill(); } }
    else if (id === 'dilna') { g.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 10; y < 480; y += 24) for (let x = -90; x < 460; x += 24) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(255,200,100,.07)'; g.lineWidth = 8; g.beginPath(); g.moveTo(-100, 90); g.lineTo(460, 90); g.stroke(); }
    else if (id === 'tovarna') { g.strokeStyle = 'rgba(120,255,220,.07)'; g.lineWidth = 14; for (const y of [70, 210, 340]) { g.beginPath(); g.moveTo(-100, y); g.lineTo(460, y); g.stroke(); } g.lineWidth = 10; for (const x of [10, 190]) { g.beginPath(); g.moveTo(x, -50); g.lineTo(x, 560); g.stroke(); } }
    else if (id === 'mesto') { for (let i = 0; i < 16; i++) { const x = -60 + i * 30, h = 90 + r() * 200; g.fillStyle = 'rgba(10,18,40,.8)'; g.fillRect(x, 460 - h, 26, h + 40); g.fillStyle = 'rgba(255,217,107,.35)'; for (let yy = 460 - h + 6; yy < 450; yy += 12) for (let xx = x + 4; xx < x + 22; xx += 8) if (r() < 0.35) g.fillRect(xx, yy, 4, 5); } stars(40, 0.6); }
    else if (id === 'lab') { g.strokeStyle = 'rgba(200,140,255,.07)'; g.lineWidth = 1; for (let x = -80; x < 460; x += 28) { g.beginPath(); g.moveTo(x, -50); g.lineTo(x, 560); g.stroke(); } for (let y = -40; y < 560; y += 28) { g.beginPath(); g.moveTo(-100, y); g.lineTo(460, y); g.stroke(); } }
    else if (id === 'mesic') { stars(160); g.fillStyle = 'rgba(230,235,255,.9)'; g.beginPath(); g.arc(300, 90, 24, 0, TAU); g.fill(); g.fillStyle = 'rgba(100,140,255,.35)'; g.beginPath(); g.arc(70, 160, 40, 0, TAU); g.fill(); }
    else if (id === 'planeta') { stars(180); const q = g.createRadialGradient(180, 240, 160, 180, 240, 260); q.addColorStop(0, 'rgba(110,224,138,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-100, -100, 560, 700); }
    else if (id === 'hvezda') { stars(120, 0.7); const q = g.createRadialGradient(180, 240, 30, 180, 240, 250); q.addColorStop(0, 'rgba(255,170,60,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-100, -100, 560, 700); }
    else { stars(220); for (let k = 0; k < 3; k++) { const q = g.createRadialGradient(80 + k * 100, 120 + k * 90, 5, 80 + k * 100, 120 + k * 90, 140); q.addColorStop(0, ['rgba(180,90,255,.22)', 'rgba(255,100,200,.16)', 'rgba(80,160,255,.16)'][k]); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-100, -100, 560, 700); } }
    // vnitřek šachty
    const poly = m.segs; if (m.rad) {
      g.fillStyle = 'rgba(255,255,255,.035)'; g.beginPath(); g.moveTo(poly[0][0], poly[0][1]); for (const s of poly) g.lineTo(s[2], s[3]); g.closePath(); g.fill();
    } else {
      g.fillStyle = 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(poly[0][0], poly[0][1]); for (const s of poly) g.lineTo(s[2], s[3]); g.closePath(); g.fill();
    }
    this.bg = c; this.bgM = this.eng.s.m;
  }

  // ----- kreslení -----
  draw(dt) {
    const g = this.g, eng = this.eng, w = eng.w, m = eng.mach, dpr = this.dpr; this.t += dt;
    if (this.bgM !== eng.s.m || !this.bg) { this.fit(); this.sprites = []; this.makeBg(); }
    this.popBudget = 4;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.bg, 0, 0);
    let sx = 0, sy = 0; if (this.shake > 0.1) { sx = (Math.random() - 0.5) * this.shake; sy = (Math.random() - 0.5) * this.shake; this.shake *= Math.pow(0.0008, dt); } else this.shake = 0;
    g.setTransform(this.sc * dpr, 0, 0, this.sc * dpr, (this.ox + sx) * dpr, (this.oy + sy) * dpr);
    const t = this.t, acc = m.accent;
    // atmosféra éry orbity + aura Rezonance
    const era = ERAS[eng.s.era || 0];
    if (era && eng.s.era > 0) {
      const v = m.view, eg = g.createRadialGradient(v.x + v.w / 2, v.y + v.h * 0.45, 20, v.x + v.w / 2, v.y + v.h * 0.45, v.w * 0.72);
      eg.addColorStop(0, era.glow); eg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = eg; g.fillRect(v.x - 40, v.y - 40, v.w + 80, v.h + 80);
    }
    if (eng.resT > 0) {
      const v = m.view, p = Math.min(1, eng.resT * 0.8);
      const rg = g.createRadialGradient(v.x + v.w / 2, v.y + v.h * 0.5, 10, v.x + v.w / 2, v.y + v.h * 0.5, v.w * 0.75);
      rg.addColorStop(0, `rgba(108,240,180,${0.14 * p})`); rg.addColorStop(0.55, `rgba(255,139,232,${0.1 * p})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(v.x - 40, v.y - 40, v.w + 80, v.h + 80);
    }
    // zóny
    for (const f of w.fans) { g.fillStyle = 'rgba(120,255,220,.09)'; g.fillRect(f.x, f.y, f.w, f.h); g.strokeStyle = 'rgba(120,255,220,.45)'; g.lineWidth = 2; for (let y = f.y + f.h - ((t * 90) % 40); y > f.y; y -= 40) { g.beginPath(); g.moveTo(f.x + 8, y); g.lineTo(f.x + f.w / 2, y - 12); g.lineTo(f.x + f.w - 8, y); g.stroke(); } }
    for (const q of w.gates) { const gr = g.createLinearGradient(0, q.y, 0, q.y + q.h); gr.addColorStop(0, 'rgba(255,214,80,0)'); gr.addColorStop(0.5, 'rgba(255,214,80,.55)'); gr.addColorStop(1, 'rgba(255,214,80,0)'); g.fillStyle = gr; g.fillRect(q.x, q.y - 4, q.w, q.h + 8); g.fillStyle = '#ffe27a'; g.font = '900 13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('×' + q.m, q.x + q.w - 18, q.y + q.h / 2); g.fillText('×' + q.m, q.x + 18, q.y + q.h / 2); }
    for (const q of w.rgates) { const A = m.axisA || 0, rr = (q.r1 + q.r2) / 2; g.strokeStyle = 'rgba(255,214,80,.35)'; g.lineWidth = q.r2 - q.r1; g.beginPath(); g.arc(q.cx, q.cy - A, rr, Math.PI, TAU); g.arc(q.cx, q.cy + A, rr, 0, Math.PI); g.closePath(); g.stroke(); g.fillStyle = '#ffe27a'; g.font = '900 12px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + t * 0.2; g.fillText('×' + q.m, q.cx + Math.cos(a) * (q.r1 + q.r2) / 2, q.cy + Math.sin(a) * (q.r1 + q.r2) / 2); } }
    for (let k = 0; k < w.magnets.length; k++) { const M = w.magnets[k], on = w.magOn[k]; g.strokeStyle = on ? 'rgba(255,120,255,.7)' : 'rgba(255,120,255,.2)'; g.lineWidth = 2; for (let j = 0; j < 3; j++) { const p = on ? 1 - ((t * 1.2 + j / 3) % 1) : 0.3 + j * 0.15; g.beginPath(); g.arc(M.x, M.y, M.R * p, 0, TAU); g.globalAlpha = on ? p : 0.4; g.stroke(); } g.globalAlpha = 1; g.fillStyle = on ? '#ff8bff' : '#7a4a7a'; g.beginPath(); g.arc(M.x, M.y, 8, 0, TAU); g.fill(); }
    for (let k = 0; k < w.lasers.length; k++) { const L = w.lasers[k], on = w.laserOn[k], ph = (t + L.phase) % L.period; const warn = !on && ph > L.period - 0.8;
      g.lineWidth = on ? 4 + Math.sin(t * 60) : 1.5; g.strokeStyle = on ? '#ff4fd8' : warn ? 'rgba(255,80,200,.7)' : 'rgba(255,80,200,.18)'; if (!on) g.setLineDash([4, 8]); if (on) { g.shadowColor = '#ff4fd8'; g.shadowBlur = 12; }
      g.beginPath(); g.moveTo(L.x1, L.y); g.lineTo(L.x2, L.y); g.stroke(); g.setLineDash([]); g.shadowBlur = 0; g.fillStyle = '#ff4fd8'; g.fillRect(L.x1 - 4, L.y - 5, 6, 10); g.fillRect(L.x2 - 2, L.y - 5, 6, 10); }
    for (const P of w.portals) for (const E of [P.a, P.b]) { for (let j = 0; j < 3; j++) { g.strokeStyle = P.col; g.globalAlpha = 0.9 - j * 0.25; g.lineWidth = 2.5; g.beginPath(); g.ellipse(E.x, E.y, P.r - j * 4, (P.r - j * 4) * (0.8 + 0.2 * Math.sin(t * 4 + j)), t * (2 + j), 0, TAU); g.stroke(); } g.globalAlpha = 1; g.fillStyle = P.col; g.globalAlpha = 0.25; g.beginPath(); g.arc(E.x, E.y, P.r, 0, TAU); g.fill(); g.globalAlpha = 1; }
    const H = w.hole; if (H) {
      for (const X of H.exits) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(X.x, X.y, 5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,200,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(X.x, X.y, 9 + Math.sin(t * 5) * 2, 0, TAU); g.stroke(); }
      for (let j = 0; j < 4; j++) { g.strokeStyle = `hsla(${280 + j * 20},90%,65%,${0.5 - j * 0.1})`; g.lineWidth = 5 - j; g.beginPath(); g.ellipse(H.x, H.y, 38 + j * 12, 14 + j * 4, t * (0.6 - j * 0.1), t, t + 4.4); g.stroke(); }
      g.fillStyle = '#000'; g.shadowColor = '#c46bff'; g.shadowBlur = 18; g.beginPath(); g.arc(H.x, H.y, H.r, 0, TAU); g.fill(); g.shadowBlur = 0;
    }
    // dynamické orbitální prstence (v6)
    for (const rg of (eng.rings || [])) {
      const rr = rg.r + 4 * eng.ul('ring'), fl = rg.flash || 0;
      const col = eng.resT > 0 ? '#ff8be8' : '#6cf0b4';
      g.save();
      g.strokeStyle = col; g.globalAlpha = 0.25 + fl * 0.55; g.lineWidth = 6 + fl * 5;
      g.beginPath(); g.arc(rg.x, rg.y, rr + 2, 0, TAU); g.stroke();
      g.globalAlpha = 0.9; g.lineWidth = 2.4 + fl * 1.5; g.shadowColor = col; g.shadowBlur = 10 + fl * 14;
      g.beginPath(); g.arc(rg.x, rg.y, rr, t * 1.8, t * 1.8 + TAU * 0.72); g.stroke();
      g.beginPath(); g.arc(rg.x, rg.y, rr - 4, -t * 1.4, -t * 1.4 + TAU * 0.55); g.stroke();
      g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.85; g.font = '700 11px "Space Grotesk", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('×' + eng.ringMul.toFixed(1).replace('.0', ''), rg.x, rg.y);
      g.restore();
    }
    // statika
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 8; g.beginPath(); for (const s of w.segs) { g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); } g.stroke();
    g.strokeStyle = eng.resT > 0 ? '#6cf0b4' : shade(acc, -0.1); g.lineWidth = eng.resT > 0 ? 5.2 : 4.5;
    if (eng.resT > 0) { g.shadowColor = '#6cf0b4'; g.shadowBlur = 14; }
    g.beginPath(); for (const s of w.segs) { g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); } g.stroke(); g.shadowBlur = 0;
    // obvodový ukazatel nabití Rezonance po stěnách šachty
    const rc = (eng.s.resCharge || 0) / 100;
    if (rc > 0.01 && eng.resT <= 0 && w.segs.length) {
      const kSeg = Math.max(1, Math.round(w.segs.length * rc));
      g.strokeStyle = rc >= 1 ? '#ff8be8' : 'rgba(108,240,180,.65)'; g.lineWidth = rc >= 1 ? 3.5 : 2.2;
      g.beginPath(); for (let i = 0; i < kSeg; i++) { const s = w.segs[i]; g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); } g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.4; g.beginPath(); for (const s of w.segs) { g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); } g.stroke();
    for (const p of w.posts) {
      const k = p.kind; const gr = p.a ? g.createLinearGradient(p.x - p.r, p.y, p.x + p.r, p.y) : g.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, 1, p.x, p.y, p.r);
      if (k === 'planet') { gr.addColorStop(0, '#9fe8b0'); gr.addColorStop(0.6, '#2a9bff'); gr.addColorStop(1, '#0b2a66'); }
      else if (k === 'sun') { gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#ffd23a'); gr.addColorStop(1, '#ff6a1a'); g.shadowColor = '#ff8a2a'; g.shadowBlur = 22; }
      else { gr.addColorStop(0, '#d8e0ff'); gr.addColorStop(1, '#5a6a9a'); }
      g.fillStyle = gr; g.beginPath(); if (p.a) { g.arc(p.x, p.y - p.a, p.r, Math.PI, TAU); g.arc(p.x, p.y + p.a, p.r, 0, Math.PI); g.closePath(); } else g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); g.shadowBlur = 0;
    }
    for (const s of w.spin) { g.strokeStyle = '#2a2f3a'; g.lineWidth = 9; g.beginPath(); g.moveTo(s.x1, s.y1); g.lineTo(s.x2, s.y2); g.stroke(); g.strokeStyle = '#ffb347'; g.lineWidth = 6; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(s.x1, s.y1); g.lineTo(s.x2, s.y2); g.stroke(); g.setLineDash([]); g.fillStyle = '#ddd'; g.beginPath(); g.arc(s.x, s.y, 4, 0, TAU); g.fill(); }
    // podložky
    for (const p of w.pads) { p.flash = Math.max(0, p.flash - dt * 4); g.lineWidth = 9 + p.flash * 3; g.strokeStyle = 'rgba(30,110,255,.35)'; g.shadowColor = '#3fa0ff'; g.shadowBlur = 6 + p.flash * 18; g.beginPath(); g.moveTo(p.x1, p.y1); g.lineTo(p.x2, p.y2); g.stroke(); g.shadowBlur = 0; g.lineWidth = 6.5; g.strokeStyle = p.flash > 0.3 ? '#bfe0ff' : '#2f86ff'; g.beginPath(); g.moveTo(p.x1, p.y1); g.lineTo(p.x2, p.y2); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(p.x1, p.y1 - 1.5); g.lineTo(p.x2, p.y2 - 1.5); g.stroke(); }
    // spawner
    g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(m.spawn.x, m.spawn.y - 10, 5, 0, TAU); g.fill();
    // fyzikální stopy rychlých mincí + prstencové a rezonanční jiskrové stopy (v6)
    let nTr = 0;
    for (const c of w.coins) {
      if (c.mg) continue;
      const spd = Math.hypot(c.vx, c.vy);
      const hot = c.rt > 0 || eng.resT > 0 || c.t >= 4 || spd > 340;
      if (!hot) { if (c.tr && c.tr.length) c.tr.length = 0; continue; }
      if (!c.tr) c.tr = [];
      c.tr.push(c.x, c.y); const maxL = (c.rt > 0 || eng.resT > 0) ? 18 : 12;
      if (c.tr.length > maxL) c.tr.splice(0, c.tr.length - maxL);
      if (nTr > 40 || c.tr.length < 6) continue; nTr++;
      const col = c.rt > 0 ? '#6cf0b4' : eng.resT > 0 ? '#ff8be8' : TIERS[c.t].c2;
      const baseA = c.rt > 0 ? 0.65 : eng.resT > 0 ? 0.55 : c.t >= 4 ? 0.45 : 0.28;
      g.strokeStyle = col; g.lineCap = 'round';
      for (let i = 2; i < c.tr.length; i += 2) { g.globalAlpha = (i / c.tr.length) * baseA; g.lineWidth = c.r * (c.rt > 0 ? 1.45 : 1.15) * i / c.tr.length; g.beginPath(); g.moveTo(c.tr[i - 2], c.tr[i - 1]); g.lineTo(c.tr[i], c.tr[i + 1]); g.stroke(); }
      g.globalAlpha = 1;
    }
    // Merge-Ready Spark: subtle pulsing hairline arc between nearby same-tier coins (zero auto-merge)
    let mArcs = 0;
    for (let i = 0; i < w.coins.length && mArcs < 4; i++) {
      const a = w.coins[i]; if (a.mg || a.t >= TIERS.length - 1) continue;
      for (let j = i + 1; j < w.coins.length && mArcs < 4; j++) {
        const b = w.coins[j]; if (b.mg || b.t !== a.t) continue;
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if (d > a.r + b.r && d < 76) {
          mArcs++;
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 10 * Math.sin(t * 5 + i);
          g.save(); g.strokeStyle = TIERS[a.t].c2; g.globalAlpha = (1 - d / 76) * (0.35 + 0.25 * Math.sin(t * 8 + i));
          g.lineWidth = 1.4; g.setLineDash([4, 4]);
          g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(mx, my, b.x, b.y); g.stroke();
          g.restore();
        }
      }
    }
    // slučování – záblesk mezi mincemi
    for (const q of eng.merges) { const k = Math.min(1, q.k); g.strokeStyle = `rgba(255,255,255,${0.3 + k * 0.6})`; g.lineWidth = 2 + k * 5; g.beginPath(); g.moveTo(q.a.x, q.a.y); g.lineTo(q.b.x, q.b.y); g.stroke(); g.fillStyle = `rgba(255,255,255,${k * 0.8})`; g.beginPath(); g.arc((q.a.x + q.b.x) / 2, (q.a.y + q.b.y) / 2, 4 + k * 12, 0, TAU); g.fill(); }
    // mince
    for (const c of w.coins) {
      const r = c.r, sp = this.sprite(c.t);
      if (c.t >= 3) { g.fillStyle = TIERS[c.t].c2; g.globalAlpha = 0.16 + Math.sin(t * 6 + c.id) * 0.04; g.beginPath(); g.arc(c.x, c.y, r + 5, 0, TAU); g.fill(); g.globalAlpha = 1; }
      if (c.mu > 1.01 || eng.frenzy > 0) { g.fillStyle = eng.frenzy > 0 ? 'rgba(255,220,80,.35)' : 'rgba(255,230,120,.28)'; g.beginPath(); g.arc(c.x, c.y, r + 4 + Math.sin(t * 12) * 1.2, 0, TAU); g.fill(); }
      g.drawImage(sp, c.x - r - 4, c.y - r - 4, r * 2 + 8, r * 2 + 8);
      if (c.gold) { g.strokeStyle = '#ffd25c'; g.lineWidth = 2.2; g.shadowColor = '#ffc65c'; g.shadowBlur = 10; g.beginPath(); g.arc(c.x, c.y, r + 3, 0, TAU); g.stroke(); g.shadowBlur = 0; const a = t * 3 + c.id; g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(c.x + Math.cos(a) * (r + 3), c.y + Math.sin(a) * (r + 3), 1.8, 0, TAU); g.fill(); }
      if (c.cs > 1 && eng.ul('combo')) { g.strokeStyle = `rgba(255,139,232,${0.25 + c.cs * 0.12})`; g.lineWidth = 1.5; g.beginPath(); g.arc(c.x, c.y, r + 6 + c.cs, 0, TAU); g.stroke(); }
    }
    // Combo Fever orbital arc (combo >= 5)
    if (eng.fever >= 5 && eng.feverT > 0) {
      const v = m.view, cx = v.x + v.w / 2, cy = v.y + 34, fp = Math.min(1, eng.feverT / (eng.feverWin || 2.2));
      const col = eng.fever >= 12 ? '#ff8be8' : '#ffc65c';
      g.save();
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 24, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
      g.strokeStyle = col; g.lineWidth = 3.5; g.shadowColor = col; g.shadowBlur = 10; g.beginPath(); g.arc(cx, cy, 24, Math.PI * 0.15, Math.PI * (0.15 + 0.7 * fp)); g.stroke();
      g.shadowBlur = 0; g.fillStyle = col; g.font = '700 12px "Space Grotesk", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('COMBO ×' + eng.fever, cx, cy + 4);
      g.restore();
    }
    // zlatý žeton
    const gd = eng.gold; if (gd) { const pr = 1 + Math.sin(t * 8) * 0.12; const gr = g.createRadialGradient(gd.x, gd.y, 2, gd.x, gd.y, 34 * pr); gr.addColorStop(0, 'rgba(255,240,120,1)'); gr.addColorStop(0.35, 'rgba(255,200,40,.7)'); gr.addColorStop(1, 'rgba(255,180,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(gd.x, gd.y, 34 * pr, 0, TAU); g.fill(); g.fillStyle = '#7a4a00'; g.font = `900 ${22 * pr}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', gd.x, gd.y + 1); }
    // kruhové vlny
    for (let i = this.rings.length - 1; i >= 0; i--) { const q = this.rings[i]; q.t += dt * 2.2; if (q.t >= 1) { this.rings.splice(i, 1); continue; } g.strokeStyle = q.col; g.globalAlpha = 1 - q.t; g.lineWidth = 6 * (1 - q.t) + 1; g.beginPath(); g.arc(q.x, q.y, 8 + q.R * q.t, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    // částice
    for (let i = 0; i < this.NP; i++) {
      const o = i * 7; let l = this.pt[o + 4]; if (l <= 0) continue; l -= dt; this.pt[o + 4] = l;
      this.pt[o + 3] += 420 * dt; this.pt[o] += this.pt[o + 2] * dt; this.pt[o + 1] += this.pt[o + 3] * dt;
      g.globalAlpha = Math.max(0, l / this.pt[o + 5]); g.fillStyle = this.pc[i]; const s = this.pt[o + 6]; g.fillRect(this.pt[o] - s / 2, this.pt[o + 1] - s / 2, s, s);
    }
    g.globalAlpha = 1;
    // čísla
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const p of this.pops) { if (p.life <= 0) continue; p.life -= dt; p.y -= 34 * dt; const a = Math.min(0.95, p.life * 2.2); g.globalAlpha = a; g.font = `700 ${p.size}px 'Space Grotesk', system-ui, sans-serif`; g.lineWidth = 2.5; g.strokeStyle = 'rgba(0,20,0,.8)'; g.strokeText(p.txt, p.x, p.y); g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y); }
    g.globalAlpha = 1;
    // velké nápisy (pevná obrazovka)
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.bigs.length) {
      const b = this.bigs[0]; b.t += dt * (this.bigs.length > 1 ? 1.8 : 1); if (b.t > 1.8) this.bigs.shift();
    }
    for (let i = 0; i < Math.min(1, this.bigs.length); i++) {
      const b = this.bigs[i];
      const k = b.t, sc = k < 0.18 ? 0.3 + k / 0.18 * 1.0 : k < 0.3 ? 1.3 - (k - 0.18) / 0.12 * 0.3 : 1, a = k > 1.2 ? 1 - (k - 1.2) / 0.6 : 1;
      const cx = this.cw / 2, cy = this.ch * 0.3 - k * 14;
      g.save(); g.translate(cx, cy); g.scale(sc, sc); g.globalAlpha = a; g.font = `700 ${Math.min(40, this.cw / 9)}px 'Space Grotesk', system-ui, sans-serif`; g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(b.txt, 0, 0); g.fillStyle = b.col; g.shadowColor = b.col; g.shadowBlur = 16; g.fillText(b.txt, 0, 0); g.shadowBlur = 0;
      if (b.sub) { g.font = `600 ${Math.min(15, this.cw / 24)}px 'Space Grotesk', system-ui`; g.lineWidth = 4; g.strokeText(b.sub, 0, 30); g.fillStyle = '#fff'; g.fillText(b.sub, 0, 30); }
      g.restore();
    }
  }
}
export { shade };
