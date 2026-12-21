// Cinkot – lehká fyzika: kruhy proti úsečkám a kruhům, pevný krok
import { tierR } from './data.js';

const THR = 38;       // minimální rychlost nárazu, která se platí
const VMAX = 1150;

export class World {
  constructor(m) {
    this.m = m; this.coins = []; this.pads = []; this.t = 0; this.nid = 1;
    this.e = 0.88; this.padBoost = 1; this.resOn = false; this.on = () => {};
    this.segs = m.segs || []; this.posts = m.posts || [];
    this.spin = (m.spinners || []).map((s) => ({ ...s, ang: s.phase || 0, x1: 0, y1: 0, x2: 0, y2: 0 }));
    this.fans = m.fans || []; this.gates = m.gates || []; this.rgates = m.rgates || [];
    this.portals = m.portals || []; this.magnets = m.magnets || []; this.lasers = m.lasers || [];
    this.hole = m.hole || null; this.view = m.view;
    this.gs = 1; this.flipT = 0; this.flipWarn = false; this.flipOn = false;
    const g = m.gravity; this.g = g.g; this.radial = g.type === 'radial'; this.gc = g;
    this.minB = Math.sqrt(2 * this.g * 55);
    this.laserOn = this.lasers.map(() => false);
    this.magOn = this.magnets.map(() => false);
    this.updSpin(0);
  }
  addPad(slot) {
    const h = slot.len / 2, ca = Math.cos(slot.a), sa = Math.sin(slot.a);
    const p = { x1: slot.x - ca * h, y1: slot.y - sa * h, x2: slot.x + ca * h, y2: slot.y + sa * h, rad: 4.5, flash: 0, x: slot.x, y: slot.y };
    this.pads.push(p); return p;
  }
  updSpin(dt) {
    for (const s of this.spin) {
      s.ang += s.w * dt; const c = Math.cos(s.ang), n = Math.sin(s.ang);
      s.x1 = s.x + c * s.r1; s.y1 = s.y + n * s.r1; s.x2 = s.x + c * s.r2; s.y2 = s.y + n * s.r2;
    }
  }
  spawn(tier, x, y, vx = 0, vy = 0) {
    const c = { id: this.nid++, t: tier, r: tierR(tier), x, y, vx, vy, hcd: 0, mu: 1, mt: 0, mg: false, ig: 0, pcd: 0, lcd: [0, 0, 0, 0], still: 0, tr: null, tn: 0, rcd: 0, rt: 0, born: this.t };
    this.coins.push(c); return c;
  }
  remove(c) { const i = this.coins.indexOf(c); if (i >= 0) this.coins.splice(i, 1); }

  step(dt) {
    const m = this.m; this.t += dt;
    // události gravitace (Měsíc)
    if (m.flip) {
      this.flipT += dt; const P = m.flip.every + m.flip.dur, ph = this.flipT % P;
      const on = ph >= m.flip.every, warn = !on && ph >= m.flip.every - 2;
      if (warn !== this.flipWarn) { this.flipWarn = warn; if (warn) this.on('flipwarn'); }
      if (on !== this.flipOn) { this.flipOn = on; this.gs = on ? -1 : 1; this.on('flip', on); }
    }
    for (let i = 0; i < this.lasers.length; i++) {
      const L = this.lasers[i], on = ((this.t + L.phase) % L.period) < L.on;
      if (on !== this.laserOn[i]) { this.laserOn[i] = on; if (on) this.on('laseron', i); }
    }
    for (let i = 0; i < this.magnets.length; i++) { const M = this.magnets[i]; this.magOn[i] = (this.t % M.period) < M.on; }
    this.updSpin(dt);
    const coins = this.coins, n = coins.length, e = this.e;
    for (let i = 0; i < n; i++) {
      const c = coins[i]; if (c.mg) continue;
      let ax = 0, ay = 0;
      const gf = this.resOn ? 0.72 : 1;
      if (this.radial) { const A = this.gc.a || 0, py = c.y < this.gc.cy - A ? this.gc.cy - A : c.y > this.gc.cy + A ? this.gc.cy + A : c.y; const dx = this.gc.cx - c.x, dy = py - c.y, d = Math.hypot(dx, dy) || 1; ax = dx / d * this.g * gf; ay = dy / d * this.g * gf; }
      else ay = this.g * this.gs * gf;
      if (this.resOn) { const cx = this.view.x + this.view.w / 2, cy = this.view.y + this.view.h * 0.5, dx = cx - c.x, dy = cy - c.y, d = Math.hypot(dx, dy) || 1; ax += (-dy / d * 190 + dx / d * 55); ay += (dx / d * 190 + dy / d * 55); }
      for (const f of this.fans) if (c.x > f.x && c.x < f.x + f.w && c.y > f.y && c.y < f.y + f.h) { ax += f.ax; ay += f.ay; c.vx *= 1 - 0.9 * dt; }
      for (let k = 0; k < this.magnets.length; k++) if (this.magOn[k]) {
        const M = this.magnets[k], dx = M.x - c.x, dy = M.y - c.y, d = Math.hypot(dx, dy);
        if (d < M.R && d > 2) { const s = M.f * (1 - d / M.R) / d; ax += dx * s; ay += dy * s; }
      }
      const H = this.hole;
      if (H) {
        const dx = H.x - c.x, dy = H.y - c.y, d = Math.hypot(dx, dy);
        if (d < H.R && d > 1) { const q = 1 - d / H.R, s = H.f * q * q / d; ax += dx * s; ay += dy * s; const sw = H.swirl * q / d; ax += -dy * sw; ay += dx * sw; }
      }
      c.vx += ax * dt; c.vy += ay * dt;
      const sp = Math.hypot(c.vx, c.vy); if (sp > VMAX) { c.vx *= VMAX / sp; c.vy *= VMAX / sp; }
      c.px = c.x; c.py = c.y;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.hcd > 0) c.hcd -= dt;
      if (c.rcd > 0) c.rcd -= dt;
      if (c.rt > 0) c.rt -= dt;
      if (c.pcd > 0) c.pcd -= dt;
      for (let k = 0; k < 4; k++) if (c.lcd[k] > 0) c.lcd[k] -= dt;
      if (c.mt > 0) { c.mt -= dt; if (c.mt <= 0) c.mu = 1; }
      // kolize se statikou
      for (const s of this.segs) this.cs(c, s[0], s[1], s[2], s[3], 0, e, 'wall', null);
      for (const p of this.posts) { if (p.a) this.cs(c, p.x, p.y - p.a, p.x, p.y + p.a, p.r, p.e || e, p.kind || 'wall', null); else this.cc(c, p, e); }
      for (const s of this.spin) this.cs(c, s.x1, s.y1, s.x2, s.y2, 3.5, 0.9, 'spin', s);
      for (const p of this.pads) { if (this.cs(c, p.x1, p.y1, p.x2, p.y2, p.rad, e, 'pad', null)) p.flash = 1; }
      // zóny
      this.zones(c, dt);
      // zaseknuté mince
      if (c.vx * c.vx + c.vy * c.vy < 64) { c.still += dt; if (c.still > 1.2) { c.still = 0; c.vy -= 260; c.vx += (Math.random() - 0.5) * 240; } } else c.still = 0;
      // únik z mapy
      const v = this.view; if (c.x < v.x - 60 || c.x > v.x + v.w + 60 || c.y < v.y - 60 || c.y > v.y + v.h + 60) { c.x = this.m.spawn.x; c.y = this.m.spawn.y; c.vx = 0; c.vy = 0; }
    }
    // mince mezi sebou
    for (let i = 0; i < n; i++) {
      const a = coins[i]; if (a.mg) continue;
      for (let j = i + 1; j < n; j++) {
        const b = coins[j]; if (b.mg) continue;
        const dx = b.x - a.x, rr = a.r + b.r; if (dx > rr || dx < -rr) continue;
        const dy = b.y - a.y; const d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue;
        let d = Math.sqrt(d2), nx, ny; if (d < 1e-4) { nx = 1; ny = 0; d = 0; } else { nx = dx / d; ny = dy / d; }
        const ma = a.r * a.r, mb = b.r * b.r, ov = rr - d, ia = 1 / ma, ib = 1 / mb, is = ia + ib;
        a.x -= nx * ov * ia / is; a.y -= ny * ov * ia / is; b.x += nx * ov * ib / is; b.y += ny * ov * ib / is;
        const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (vn > 0) {
          const j2 = (1 + 0.86 * (e + 0.1)) * vn / is;
          a.vx -= j2 * ia * nx; a.vy -= j2 * ia * ny; b.vx += j2 * ib * nx; b.vy += j2 * ib * ny;
          if (vn > THR && (a.hcd <= 0 || b.hcd <= 0)) { a.hcd = b.hcd = 0.045; this.on('hit', a, (a.x + b.x) / 2, (a.y + b.y) / 2, 'coin', vn, b); }
        }
      }
    }
  }

  // kruh vs úsečka (volitelně pohyblivá)
  cs(c, x1, y1, x2, y2, rad, e, kind, sp) {
    const ex = x2 - x1, ey = y2 - y1, l2 = ex * ex + ey * ey || 1e-9;
    let t = ((c.x - x1) * ex + (c.y - y1) * ey) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = x1 + ex * t, py = y1 + ey * t;
    let dx = c.x - px, dy = c.y - py; const rr = c.r + rad, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return false;
    let d = Math.sqrt(d2), nx, ny;
    if (d < 1e-5) { const l = Math.sqrt(l2); nx = -ey / l; ny = ex / l; d = 0; } else { nx = dx / d; ny = dy / d; }
    c.x = px + nx * rr; c.y = py + ny * rr;
    let sx = 0, sy = 0; if (sp) { sx = -sp.w * (py - sp.y); sy = sp.w * (px - sp.x); }
    const vn = (c.vx - sx) * nx + (c.vy - sy) * ny;
    if (vn < 0) {
      const imp = -vn; let out = imp * e;
      if (kind === 'pad') out = Math.max(imp * (1.12 + (this.padBoost - 1) * 0.35), 520 * this.padBoost);
      else if (e > 1) out = Math.max(out, this.minB * 1.25);
      else if (kind === 'spin') out = Math.max(imp * 0.95, 220);
      else if (imp > 22 && out < this.minB) out = this.minB;
      c.vx += (out - vn) * nx; c.vy += (out - vn) * ny;
      if (imp > THR && c.hcd <= 0) { c.hcd = 0.045; this.on('hit', c, px, py, kind, imp, null); }
    }
    return true;
  }
  cc(c, p, e) {
    const dx = c.x - p.x, dy = c.y - p.y, rr = c.r + p.r, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return;
    const d = Math.sqrt(d2) || 1e-5, nx = dx / d, ny = dy / d;
    c.x = p.x + nx * rr; c.y = p.y + ny * rr;
    const vn = c.vx * nx + c.vy * ny;
    if (vn < 0) {
      const imp = -vn; const ee = p.e || e; let out = imp * ee; const mb = ee > 1 ? this.minB * 1.25 : this.minB; if (imp > 22 && out < mb) out = mb;
      c.vx += (out - vn) * nx; c.vy += (out - vn) * ny;
      if (imp > THR && c.hcd <= 0) { c.hcd = 0.045; this.on('hit', c, p.x + nx * p.r, p.y + ny * p.r, p.kind || (ee > 1 ? 'bumper' : 'wall'), imp, null); }
    }
  }
  zones(c, dt) {
    let inG = 0, gm = 1;
    for (const g of this.gates) if (c.x > g.x && c.x < g.x + g.w && c.y > g.y && c.y < g.y + g.h) { inG = 1; gm = Math.max(gm, g.m); }
    for (const g of this.rgates) { const A = this.gc.a || 0, gy = c.y < g.cy - A ? g.cy - A : c.y > g.cy + A ? g.cy + A : c.y; const d = Math.hypot(c.x - g.cx, c.y - gy); if (d > g.r1 && d < g.r2) { inG = 1; gm = Math.max(gm, g.m); } }
    if (inG) { if (!c.ig && gm > c.mu * 0.99) this.on('gate', c, gm); c.mu = Math.max(c.mu, gm); c.mt = 4; }
    c.ig = inG;
    for (let k = 0; k < this.lasers.length; k++) {
      const L = this.lasers[k];
      if (this.laserOn[k] && c.lcd[k] <= 0 && c.x > L.x1 && c.x < L.x2 && ((c.py - L.y) * (c.y - L.y) <= 0)) { c.lcd[k] = 0.8; this.on('laser', c, c.x, L.y, L.mult); }
    }
    if (c.pcd <= 0) for (const P of this.portals) {
      for (let s = 0; s < 2; s++) {
        const A = s ? P.b : P.a, B = s ? P.a : P.b;
        if (Math.hypot(c.x - A.x, c.y - A.y) < P.r * 0.9) {
          const sp = Math.max(300, Math.hypot(c.vx, c.vy));
          this.on('portal', c, A.x, A.y, 0, 0, B);
          c.x = B.x + Math.cos(B.ang) * (P.r + c.r); c.y = B.y + Math.sin(B.ang) * (P.r + c.r);
          c.vx = Math.cos(B.ang) * sp; c.vy = Math.sin(B.ang) * sp; c.pcd = 0.6; c.tn = 0; c.px = c.x; c.py = c.y;
          this.on('portal', c, B.x, B.y, 1, 0, A);
          return;
        }
      }
    }
    const H = this.hole;
    if (H && Math.hypot(c.x - H.x, c.y - H.y) < H.r) {
      const X = H.exits[(Math.random() * H.exits.length) | 0];
      this.on('hole', c, H.x, H.y, H.mult);
      c.x = X.x; c.y = X.y; c.px = c.x; c.py = c.y; c.vx = Math.cos(X.ang) * 480; c.vy = Math.sin(X.ang) * 480; c.tn = 0;
      this.on('holeout', c, X.x, X.y);
    }
  }
}
