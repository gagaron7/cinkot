// Cinkot – herní logika bez DOM (hraje se v prohlížeči i v headless simulaci)
import { MACHINES, TIERS, MAXT, UPS, META, metaCost, goalOf, machMul } from './data.js';
import { World } from './physics.js';

export const DT = 1 / 120;
export const COIN_BASE = 35;
export const SAVE_KEY = 'cinkot_v1';
const PAD_COSTS = [80, 150, 300, 450, 700, 1000, 1500, 2200];

export function newState() {
  return {
    v: 1, m: 0, best: 0, cash: 0, prog: 0, stage: 0, done: {}, up: {}, padsN: 0, coins: [], disc: [],
    cores: 0, life: 0, meta: {}, prest: 0, rate: 0, ts: Date.now(), playT: 0, goldT: 40,
    set: { snd: 1, shake: 1 }, seen: {}, st: { hits: 0, merges: 0, gold: 0, taps: 0 }, fresh: 1,
  };
}

export class Engine {
  constructor(state, hooks = {}) {
    this.s = state; this.h = hooks;
    this.merges = []; this.gold = null; this.frenzy = 0; this.amT = 0; this.asT = 0; this.rateAcc = 0; this.rateT = 0;
    this.comboT = 0; this.combo = 0; this.hitsThisSec = 0;
    this.enter(state.m, false);
  }
  H(name, ...a) { const f = this.h[name]; if (f) f(...a); }
  ml(id) { return this.s.meta[id] || 0; }
  ul(id) { return this.s.up[id] || 0; }

  // ---------- stroj ----------
  enter(m, fresh) {
    const s = this.s; s.m = m; this.mach = MACHINES[m];
    this.w = new World(this.mach);
    this.w.on = (t, a, b, c, d, e, f) => this.onW(t, a, b, c, d, e, f);
    this.merges.length = 0; this.gold = null;
    this.amT = 0; this.asT = 0;
    if (m > s.best) s.best = m;
    if (fresh) {
      s.up = {}; s.padsN = 0; s.prog = 0; s.coins = []; s.goldT = 30; s.cash = Math.ceil(110 * machMul(m));
      for (let i = 0; i < this.ml('start'); i++) this.addCoin(true);
    } else {
      for (const t of s.coins) this.w.spawn(t, this.mach.spawn.x + (Math.random() - 0.5) * 60, this.mach.spawn.y + Math.random() * 60, (Math.random() - 0.5) * 100, 0);
    }
    for (let i = 0; i < s.padsN; i++) this.w.addPad(this.mach.pads[i]);
    this.applyBounce();
    this.H('enter', m);
  }
  nextMachine() {
    const s = this.s; if (s.m + 1 >= MACHINES.length || !s.done[s.m]) return false;
    this.enter(s.m + 1, true); return true;
  }
  get goal() { return goalOf(this.s.m, this.mach.endless ? this.s.stage : 0); }
  get mmul() { return machMul(this.s.m); }
  applyBounce() { this.w.e = Math.min(0.997, 0.92 + this.ul('bounce') * 0.009 + this.ml('bounce') * 0.005); }

  // ---------- ekonomika ----------
  get cashMul() {
    const s = this.s; let d = 0; for (const x of s.disc) if (x) d++;
    return (1 + 0.04 * s.life) * (1 + 0.03 * d) * (1 + 0.25 * this.ml('hit')) * Math.pow(1.5, this.ml('mult')) * Math.pow(1.35, this.ul("hit"));
  }
  coinVal(c) { return Math.pow(3, c.t) * this.mmul * this.cashMul * c.mu * (this.frenzy > 0 ? 7 : 1); }
  get cap() { return Math.min(110, 12 + this.ul('cap') * 6 + this.ml('cap') * 6); }
  get count() { return this.w.coins.length; }
  coinCost() { if (this.count === 0) return 0; return Math.ceil(COIN_BASE * this.mmul * Math.pow(1.14, this.count) * (1 - 0.08 * this.ml('coin'))); }
  padCost() {
    const n = this.s.padsN; const b = n < PAD_COSTS.length ? PAD_COSTS[n] : PAD_COSTS[7] * Math.pow(1.5, n - 7);
    return Math.ceil(b * this.mmul * (1 - 0.12 * this.ml('pad')));
  }
  get padMax() { return this.mach.pads.length; }
  get padMul() { return 2 + this.ul('padv'); }
  upMax(id) { return UPS.find((u) => u.id === id).max; }
  upCost(id) { const u = UPS.find((x) => x.id === id); return Math.ceil(u.base * this.mmul * Math.pow(u.g, this.ul(id))); }
  upAvail(id) { const u = UPS.find((x) => x.id === id); return this.s.m >= u.unlock || (this.ml('auto') >= (id === 'amerge' ? 1 : id === 'aspawn' ? 2 : 99)); }
  get amInt() { const l = Math.max(this.ul('amerge'), this.ml('auto') >= 1 ? 1 : 0); return l ? 9 * Math.pow(0.78, l - 1) * Math.pow(0.85, Math.max(0, this.ml('auto') - 2)) : 0; }
  get asInt() { const l = Math.max(this.ul('aspawn'), this.ml('auto') >= 2 ? 1 : 0); return l ? 7 * Math.pow(0.78, l - 1) * Math.pow(0.85, Math.max(0, this.ml('auto') - 2)) : 0; }
  get goldInt() { return 75 * Math.pow(0.85, this.ul('gold')) * Math.pow(0.85, this.ml('gold')); }

  earn(v, x, y, kind, c) {
    const s = this.s; s.cash += v; s.prog += v; this.rateAcc += v; s.st.hits++;
    if (!s.done[s.m] && s.prog >= this.goal) this.complete();
    else if (this.mach.endless && s.prog >= this.goal) { s.stage++; s.life += 3; this.H('stage', s.stage); }
    this.H('hit', x, y, v, kind, c);
  }
  complete() {
    const s = this.s; s.done[s.m] = true; this.H('goal', s.m);
  }
  onW(t, a, b, c, d, e, f) {
    if (t === 'hit') {
      const co = a, x = b, y = c, kind = d, spd = e, o = f;
      let v;
      const sf = Math.max(0.45, Math.min(2.2, 0.4 + spd / 500));
      if (kind === 'coin') v = (this.coinVal(co) + this.coinVal(o)) * 0.25 * sf;
      else { v = this.coinVal(co) * sf; if (kind === 'pad') v *= this.padMul; else if (kind === 'bumper' || kind === 'sun') v *= 3; }
      this.earn(v, x, y, kind, co);
    } else if (t === 'laser') { const v = this.coinVal(a) * c * 1; this.earn(v, a.x, c === 0 ? 0 : b, 'laser', a); this.H('laser', a.x, b, v); }
    else if (t === 'gate') this.H('gate', a, b);
    else if (t === 'portal') this.H('portal', a, b, c, d);
    else if (t === 'hole') { const v = this.coinVal(a) * d; this.earn(v, b, c, 'hole', a); this.H('hole', b, c, v); }
    else if (t === 'holeout') this.H('holeout', b, c);
    else this.H(t, a, b);
  }

  // ---------- akce ----------
  canAddCoin() { return this.count + this.merges.length * 0 < this.cap && this.s.cash >= this.coinCost(); }
  addCoin(free = false) {
    const s = this.s, w = this.w;
    if (this.count >= this.cap && !free) return false;
    const cost = this.coinCost(); if (!free) { if (s.cash < cost) return false; s.cash -= cost; }
    w.spawn(0, this.mach.spawn.x + (Math.random() - 0.5) * 24, this.mach.spawn.y, (Math.random() - 0.5) * 80, 40);
    this.noteDisc(0); this.H('addcoin'); return true;
  }
  noteDisc(t) {
    const s = this.s; if (!s.disc[t]) { s.disc[t] = 1; if (t > 0) this.H('discover', t); }
  }
  findPair(low = false) {
    const by = {};
    for (const c of this.w.coins) if (!c.mg && c.t < MAXT) (by[c.t] = by[c.t] || []).push(c);
    for (let k = 0; k < MAXT; k++) { const t = low ? k : MAXT - 1 - k; if (by[t] && by[t].length >= 2) {
      const l = by[t], a = l[0]; let b = l[1], bd = 1e9;
      for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i].x - a.x, l[i].y - a.y); if (d < bd) { bd = d; b = l[i]; } }
      return [a, b, t];
    } }
    return null;
  }
  mergeBest(manual = true) {
    const p = this.findPair(!manual && this.count >= this.cap * 0.7); if (!p) return false;
    const [a, b, t] = p; a.mg = b.mg = true;
    this.merges.push({ a, b, t, k: 0, ax: a.x, ay: a.y, bx: b.x, by: b.y, manual });
    if (manual) { this.comboT = 2.2; this.combo++; }
    this.s.st.merges++;
    this.H('mergestart', a, b, t, this.combo); return true;
  }
  addPad() {
    const s = this.s; if (s.padsN >= this.padMax) return false; const c = this.padCost(); if (s.cash < c) return false;
    s.cash -= c; const p = this.w.addPad(this.mach.pads[s.padsN]); s.padsN++; this.H('addpad', p); return true;
  }
  buyUp(id) {
    const l = this.ul(id); if (l >= this.upMax(id)) return false; const c = this.upCost(id); if (this.s.cash < c) return false;
    this.s.cash -= c; this.s.up[id] = l + 1; if (id === 'bounce') this.applyBounce(); this.H('buyup', id); return true;
  }
  metaCostOf(id) { const n = META.find((x) => x.id === id); return metaCost(n, this.ml(id)); }
  metaCan(id) {
    const n = META.find((x) => x.id === id), l = this.ml(id);
    if (l >= n.max) return 'max'; if (n.req && !this.ml(n.req)) return 'lock';
    if (id === 'skip' && this.s.best < l + 1) return 'best';
    return this.s.cores >= metaCost(n, l) ? 'ok' : 'cost';
  }
  buyMeta(id) { if (this.metaCan(id) !== 'ok') return false; this.s.cores -= this.metaCostOf(id); this.s.meta[id] = this.ml(id) + 1; this.H('buymeta', id); return true; }

  // jádra za přetavení
  coresGain() {
    const s = this.s; let g = 0;
    for (let k = 0; k < MACHINES.length; k++) if (s.done[k] || (k < this.ml('skip'))) g += Math.pow(k + 1, 1.6);
    if (this.mach.endless) g += s.stage * 25 + 40 * Math.min(1, s.prog / this.goal);
    else g += Math.pow(s.m + 1, 1.6) * Math.min(0.9, s.prog / this.goal) * 0.5;
    return Math.floor(g);
  }
  canPrestige() { return this.s.best >= 3 && this.coresGain() >= 5; }
  prestige() {
    const s = this.s; if (!this.canPrestige()) return 0;
    const g = this.coresGain(); s.cores += g; s.life += g; s.prest++; s.done = {}; s.stage = 0;
    const startM = Math.min(this.ml('skip'), s.best);
    this.enter(startM, true); this.H('prestige', g); return g;
  }

  // ---------- zlatý žeton ----------
  tapGold(x, y) {
    const g = this.gold; if (!g) return false;
    if (Math.hypot(x - g.x, y - g.y) > 34) return false;
    this.gold = null; this.s.st.gold++;
    const r = Math.random(), s = this.s;
    let kind;
    if (r < 0.5) { this.frenzy = 18 + this.ml('gold') * 4; kind = 'frenzy'; }
    else if (r < 0.8) { kind = 'rain'; for (let i = 0; i < 6; i++) { const c = this.w.spawn(Math.min(MAXT, this.s.m >= 3 ? 1 : 0), this.mach.spawn.x + (i - 3) * 14, this.mach.spawn.y, (Math.random() - 0.5) * 100, 0); this.noteDisc(c.t); } }
    else { kind = 'cash'; const v = Math.max(this.coinCost() * 8, this.s.rate * 90); this.earn(v, g.x, g.y, 'gold', null); this.H('goldcash', g.x, g.y, v); }
    this.H('goldtap', kind, g.x, g.y); return true;
  }

  // ---------- krok ----------
  step(dt) {
    const s = this.s, w = this.w;
    w.step(dt); s.playT += dt;
    if (this.frenzy > 0) { this.frenzy -= dt; if (this.frenzy <= 0) this.H('frenzyend'); }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    // slučování
    for (let i = this.merges.length - 1; i >= 0; i--) {
      const q = this.merges[i]; q.k += dt / 0.3; const k = Math.min(1, q.k), e = k * k * (3 - 2 * k);
      const mx = (q.ax + q.bx) / 2, my = (q.ay + q.by) / 2;
      q.a.x = q.ax + (mx - q.ax) * e; q.a.y = q.ay + (my - q.ay) * e; q.b.x = q.bx + (mx - q.bx) * e; q.b.y = q.by + (my - q.by) * e;
      if (q.k >= 1) {
        w.remove(q.a); w.remove(q.b); this.merges.splice(i, 1);
        const nt = q.t + 1, c = w.spawn(nt, mx, my, (Math.random() - 0.5) * 120, -260);
        const isNew = !s.disc[nt]; this.noteDisc(nt);
        this.H('merge', c, nt, q.manual ? this.combo : 0, isNew, q.manual);
      }
    }
    // auto-systémy
    const ai = this.amInt; if (ai) { this.amT += dt; if (this.amT >= ai) { this.amT = 0; if (this.merges.length < 3) this.mergeBest(false); } }
    const si = this.asInt; if (si) { this.asT += dt; if (this.asT >= si) { this.asT = 0; if (this.count < this.cap * 0.6 && this.canAddCoin() && s.cash > this.coinCost() * 1.5) this.addCoin(); } }
    // zlatý žeton
    if (this.gold) { const g = this.gold; g.t += dt; g.x = g.x0 + g.dir * g.t * 55; g.y = g.y0 + Math.sin(g.t * 2.2) * 40; if (g.t > 9) this.gold = null; }
    else if (s.m >= 1 || s.playT > 60) { s.goldT -= dt; if (s.goldT <= 0) { s.goldT = this.goldInt * (0.7 + Math.random() * 0.6); const v = this.mach.view, d = Math.random() < 0.5 ? 1 : -1; this.gold = { x0: d > 0 ? v.x - 20 : v.x + v.w + 20, y0: v.y + v.h * (0.3 + Math.random() * 0.3), dir: d, t: 0, x: 0, y: 0 }; this.H('goldspawn'); } }
    // průměrný příjem
    this.rateT += dt; if (this.rateT >= 1) { const r = this.rateAcc / this.rateT; s.rate = s.rate ? s.rate * 0.92 + r * 0.08 : r; this.rateAcc = 0; this.rateT = 0; }
    // nad strop nejde zrychlit
  }

  // ---------- ukládání ----------
  snapshot() { const s = this.s; s.coins = this.w.coins.map((c) => c.t); s.ts = Date.now(); return JSON.stringify(s); }
  offlineGain(awaySec) {
    const s = this.s; const eff = 0.4 + 0.15 * this.ml('off'), cap = (2 + 2 * this.ml('off')) * 3600;
    const t = Math.min(awaySec, cap); const v = s.rate * t * eff;
    return { v, t, eff };
  }
}
export function loadState(raw) {
  const s = newState();
  if (raw) { try { const o = JSON.parse(raw); if (o && o.v === 1) Object.assign(s, o, { set: Object.assign(s.set, o.set), st: Object.assign(s.st, o.st) }); } catch (e) { /* nový stav */ } }
  return s;
}
