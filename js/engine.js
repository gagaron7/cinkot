// Cinkot v6 – herní logika bez DOM (prohlížeč i headless simulace)
import { MACHINES, TIERS, MAXT, UPS, META, ERAS, eraOf, CHALLENGES, metaCost, goalOf, machScale, buildMachine, VK, REMOVED_UPS, REMOVED_META } from './data.js';
import { World } from './physics.js';

export const DT = 1 / 120;
export const SAVE_KEY = 'cinkot_v1';
export const P = { coinB: 25, coinG: 1.50, mergeB: 24, mergeT: 2.6, mergeN: 1.36, padS: 1, padG: 1.88, upS: 3.0, startCash: 75, goalMul: 1, valS: 0.6 };
const PADS = [60, 140, 300, 600, 1100, 2000, 3600, 6400, 11000, 19000];

export function newState() {
  return {
    v: 6, m: 0, best: 0, cash: 0, prog: 0, stage: 0, done: {}, up: {}, padsN: 0, coins: [], disc: [], resCharge: 0, era: 0, chalIdx: 0, chalProg: 0, chalDone: 0,
    bought: 0, merged: 0, ms: 0, buys: 0,
    cores: 0, life: 0, meta: {}, prest: 0, rate: 0, ts: Date.now(), playT: 0, goldT: 40,
    set: { snd: 1, shake: 1 }, seen: {}, st: { hits: 0, merges: 0, gold: 0, taps: 0, rings: 0, bestCombo: 0 }, fresh: 1, tut: 0,
  };
}

export class Engine {
  constructor(state, hooks = {}, opt = {}) {
    this.s = state; this.h = hooks; this.stretch = opt.stretch || (() => 0);
    this.merges = []; this.gold = null; this.frenzy = 0; this.resT = 0; this.rings = []; this.ringCombo = 0; this.ringComboT = 0; this.fever = 0; this.feverT = 0;
    this.amT = 0; this.asT = 0; this.rateAcc = 0; this.rateT = 0; this.comboT = 0; this.combo = 0; this.fever = 0; this.feverT = 0;
    this.enter(state.m, !state.coins.length && !state.padsN && !state.prog);
  }
  H(name, ...a) { const f = this.h[name]; if (f) f(...a); }
  ml(id) { return this.s.meta[id] || 0; }
  ul(id) { return this.s.up[id] || 0; }

  // ---------- stroj ----------
  enter(m, fresh) {
    const s = this.s; s.m = m;
    this.mach = buildMachine(MACHINES[m], this.stretch(MACHINES[m]));
    this.w = new World(this.mach);
    this.w.on = (t, a, b, c, d, e, f) => this.onW(t, a, b, c, d, e, f);
    this.merges.length = 0; this.gold = null; this.resT = 0; this.w.resOn = false; this.ringCombo = 0; this.ringComboT = 0; this.fever = 0; this.feverT = 0; this.amT = 0; this.asT = 0;
    if (m > s.best) s.best = m;
    const bt = this.mach.bt;
    if (fresh) {
      s.up = {}; s.padsN = 0; s.prog = 0; s.coins = []; s.goldT = 35; s.bought = 0; s.merged = 0; s.ms = 0; s.buys = 0; s.resCharge = 0;
      s.cash = Math.ceil(P.startCash * this.sc);
      this.w.spawn(bt, this.mach.spawn.x, this.mach.spawn.y, 0, 0);
      for (let i = 0; i < this.ml('start'); i++) this.w.spawn(bt, this.mach.spawn.x + (i - 2) * 12, this.mach.spawn.y + 10, (Math.random() - 0.5) * 80, 0);
      this.noteDisc(bt);
    } else {
      for (const t0 of s.coins) { const gold = t0 < 0, t = gold ? -t0 - 1 : t0; const c = this.w.spawn(t, this.mach.spawn.x + (Math.random() - 0.5) * 60, this.mach.spawn.y + Math.random() * 60, (Math.random() - 0.5) * 100, 0); if (c && gold) c.gold = true; }
    }
    s.padsN = Math.min(s.padsN, this.mach.pads.length);
    for (let i = 0; i < s.padsN; i++) this.w.addPad(this.mach.pads[i]);
    this.applyFlow();
    this.syncRings();
    this.syncEra(false);
    this.H('enter', m);
  }
  nextMachine() {
    const s = this.s; if (s.m + 1 >= MACHINES.length || !s.done[s.m]) return false;
    this.enter(s.m + 1, true); return true;
  }
  get goal() { return goalOf(this.s.m, this.mach.endless ? this.s.stage : 0) * P.goalMul * (1 + (this.s.prest || 0)); }
  get sc() { return machScale(this.s.m); }
  get prestF() { return 1 + (this.s.prest || 0); }
  get bt() { return this.mach.bt; }
  applyFlow() {
    // Original natural fixed restitution (0.88) & minB floor; Flow branch accelerates drop speed cleanly
    this.w.e = 0.88;
    this.w.minB = Math.sqrt(2 * this.w.g * 55);
    this.w.gravMul = 1 + 0.08 * this.ul('drop') + 0.06 * this.ml('mdrop');
  }
  get ringCount() { return Math.min(3, 1 + (this.ul('ring') >= 2 ? 1 : 0) + this.ml('mring')); }
  get ringMul() { return 2 + 0.5 * this.ul('ring'); }
  get resDur() { return 6 + 1.5 * this.ul('res'); }
  get resMul() { return 2 + 0.3 * this.ul('res') + 0.15 * this.ml('mres'); }
  get resChargeRate() { return 1 + 0.15 * this.ml('mres') + 0.15 * this.ul('cwin'); }
  get comboWin() { return 0.7 + 0.3 * this.ul('cwin'); }
  get feverWin() { return 2.2 + 0.3 * this.ul('cwin'); }
  syncRings() {
    const n = this.ringCount, v = this.mach.view, cx = v.x + v.w / 2;
    const ys = [0.34, 0.58, 0.46];
    while (this.rings.length < n) {
      const i = this.rings.length;
      const rad = this.mach.rad ? 25 : 27;
      const cy = v.y + v.h * ys[i % ys.length];
      this.rings.push({ x: cx, y: cy, cx, cy, ax: this.mach.rad ? 76 : 92, ay: 20, sp: 0.72 + i * 0.22, ph: i * Math.PI, r: rad, flash: 0 });
    }
    if (this.rings.length > n) this.rings.length = n;
  }
  chargeRes(amt) {
    if (this.resT > 0) return;
    const prev = this.s.resCharge || 0;
    this.s.resCharge = Math.min(100, prev + amt * this.resChargeRate);
    if (prev < 100 && this.s.resCharge >= 100) this.H('resready');
  }
  canResonance() { return (this.s.resCharge || 0) >= 100 && this.resT <= 0; }
  activateResonance() {
    if (!this.canResonance()) return false;
    this.s.resCharge = 0; this.resT = this.resDur; this.w.resOn = true;
    this.bumpChal('res', 1); this.H('resonance', this.resT); return true;
  }
  get challenge() {
    const s = this.s, idx = (s.chalIdx || 0) % CHALLENGES.length, ch = CHALLENGES[idx];
    const top = this.w.coins.reduce((a, c) => Math.max(a, c.t), this.bt);
    const k = Math.floor((s.chalDone || 0) / CHALLENGES.length);
    const goal = ch.target(k, top);
    const prog = ch.id === 'tier' ? Math.min(goal, top + 1) : ch.id === 'combo' ? Math.min(goal, this.fever) : Math.min(goal, s.chalProg || 0);
    return { id: ch.id, ico: ch.ico, label: ch.label(goal), prog, goal };
  }
  bumpChal(kind, amt = 1) {
    const s = this.s, c = this.challenge;
    if (c.id !== kind) return;
    if (kind === 'tier' || kind === 'combo') {
      if (amt < c.goal) return;
    } else {
      s.chalProg = (s.chalProg || 0) + amt;
      if (s.chalProg < c.goal) return;
    }
    const reward = Math.max(this.coinCost() * 1.4, this.s.rate * 18, 80 * this.sc);
    s.chalDone = (s.chalDone || 0) + 1;
    s.chalIdx = ((s.chalIdx || 0) + 1) % CHALLENGES.length;
    s.chalProg = 0;
    this.earn(reward, this.mach.spawn.x, this.mach.spawn.y + 40, 'gold', null);
    this.H('chal', c, reward);
  }
  bumpFever(n = 1) {
    this.fever = Math.min(30, this.fever + n);
    if (this.fever > (this.s.st.bestCombo || 0)) this.s.st.bestCombo = this.fever;
    this.feverT = this.feverWin;
    this.bumpChal('combo', this.fever);
  }
  syncEra(announce = true) {
    const top = this.w.coins.reduce((a, c) => Math.max(a, c.t), this.bt);
    const e = eraOf(top);
    if (e > (this.s.era || 0)) { this.s.era = e; if (announce) this.H('era', e, ERAS[e]); }
    else if (!announce) this.s.era = Math.max(this.s.era || 0, e);
  }

  // ---------- ekonomika ----------
  get discN() { let d = 0; for (const x of this.s.disc) if (x) d++; return d; }
  get cashMul() {
    const s = this.s;
    return (1 + 0.01 * s.life) * (1 + 0.02 * this.discN) * (1 + 0.1 * this.ml('hit')) * Math.pow(1.4, this.ml('mult')) * (1 + 0.3 * this.ul('hit'));
  }
  coinVal(c) { return P.valS * VK[this.s.m] * Math.pow(3, c.t - this.bt) * this.sc * this.cashMul * c.mu * (c.gold ? 3 : 1) * (this.frenzy > 0 ? 3 : 1) * (this.resT > 0 ? this.resMul : 1); }
  get zoneMul() { return 1 + 0.4 * this.ul('zone'); }
  get magMul() { return 1 + 0.6 * this.ul('magnet'); }
  get cap() { return Math.min(60, 10 + this.ul('cap') * 3 + this.ml('cap') * 3); }
  get count() { return this.w.coins.length; }
  coinCost() { if (this.count === 0) return 0; return Math.ceil(P.coinB * this.sc * this.prestF * Math.pow(P.coinG, this.s.bought) * (1 - 0.08 * this.ml('coin'))); }
  mergeCostT(t) {
    const k = t - this.bt;
    return Math.ceil(P.mergeB * this.sc * this.prestF * Math.pow(P.mergeT, k) * Math.pow(P.mergeN, this.s.merged) * (1 - 0.08 * this.ml('coin')));
  }
  mergeCost() { const p = this.findPair(); return p ? this.mergeCostT(p[2]) : Infinity; }
  padCost() {
    const n = this.s.padsN; const b = n < PADS.length ? PADS[n] : PADS[PADS.length - 1] * Math.pow(1.8, n - PADS.length + 1);
    return Math.ceil(b * P.padS * this.sc * this.prestF * Math.pow(P.padG, n) * (1 - 0.1 * this.ml('pad')));
  }
  get padMax() { return this.mach.pads.length; }
  get padMul() { return 2 + 0.6 * this.ul('padv'); }
  upDef(id) { return UPS.find((x) => x.id === id); }
  upMax(id) { return this.upDef(id).max; }
  upCost(id) { const u = this.upDef(id); return Math.ceil(u.base * P.upS * this.sc * this.prestF * Math.pow(u.g, this.ul(id))); }
  // stav uzlu: ok | cost | max | lock (rodič) | mach (stroj)
  upState(id) {
    const u = this.upDef(id), l = this.ul(id);
    if (l >= u.max) return 'max';
    if (this.s.m < u.unlock) return 'mach';
    if (u.req && !this.ul(u.req)) return 'lock';
    return this.s.cash >= this.upCost(id) ? 'ok' : 'cost';
  }
  upAvail(id) { const st = this.upState(id); return st === 'ok' || st === 'cost'; }
  get goldInt() { return 70 * Math.pow(0.8, this.ul('gold')) * Math.pow(0.88, this.ml('gold')); }

  earn(v, x, y, kind, c, crit, combo = 0) {
    const s = this.s; s.cash += v; s.prog += v; this.rateAcc += v; s.st.hits++;
    const g = this.goal;
    if (!this.mach.endless) {
      while (s.ms < 3 && s.prog >= g * (s.ms + 1) / 4) { s.ms++; this.milestone(s.ms); }
      if (!s.done[s.m] && s.prog >= g) this.complete();
    } else if (s.prog >= g) { if (!s.done[s.m]) this.complete(); s.stage++; s.life += 3; s.prog = 0; s.ms = 0; this.H('stage', s.stage); }
    this.H('hit', x, y, v, kind, c, crit, combo);
  }
  milestone(k) {
    const gift = Math.max(this.coinCost() * 0.5, this.s.rate * 8);
    this.s.cash += gift; this.H('milestone', k, gift);
  }
  complete() { const s = this.s; s.done[s.m] = true; this.H('goal', s.m); }
  onW(t, a, b, c, d, e, f) {
    if (t === 'hit') {
      const co = a, kind = d, spd = e, o = f;
      const sf = Math.max(0.45, Math.min(2.2, 0.4 + spd / 500));
      let v;
      if (kind === 'coin') v = (this.coinVal(co) + this.coinVal(o)) * 0.25 * sf * this.magMul;
      else { v = this.coinVal(co) * sf; if (kind === 'pad') v *= this.padMul; else if (kind === 'bumper' || kind === 'sun') v *= 2 * this.zoneMul; else if (kind === 'spin') v *= this.zoneMul; }
      // kombo: rychlé nárazy jedné mince za sebou
      const cb = this.ul('combo'), now = this.s.playT; let combo = 0;
      if (now - (co.lh || -9) < this.comboWin) co.cs = Math.min(5, (co.cs || 0) + 1); else co.cs = 0;
      co.lh = now; if (cb && co.cs) { combo = co.cs; v *= 1 + 0.1 * cb * co.cs; }
      let crit = false; const cl = this.ul('crit'); if (cl && kind !== 'coin' && Math.random() < cl * 0.05) { v *= 5; crit = true; }
      this.chargeRes(kind === 'pad' ? (1.5 + 0.2 * this.ul('padv')) : 0.45);
      if (kind === 'pad') { this.bumpChal('pad', 1); this.bumpFever(1); }
      this.earn(v, b, c, kind, co, crit, combo);
    } else if (t === 'laser') { const v = this.coinVal(a) * d * this.zoneMul; this.earn(v, b, c, 'laser', a); this.H('laser', b, c, v); }
    else if (t === 'gate') this.H('gate', a, b);
    else if (t === 'portal') this.H('portal', a, b, c, d);
    else if (t === 'hole') { const v = this.coinVal(a) * d * this.zoneMul; this.earn(v, b, c, 'hole', a); this.H('hole', b, c, v); }
    else if (t === 'holeout') this.H('holeout', b, c);
    else this.H(t, a, b);
  }

  // ---------- akce ----------
  canAddCoin() { return this.count < this.cap && this.s.cash >= this.coinCost(); }
  addCoin(free = false) {
    const s = this.s, w = this.w;
    if (this.count >= this.cap && !free) return false;
    if (!free) { const cost = this.coinCost(); if (s.cash < cost) return false; s.cash -= cost; s.bought++; s.buys++; }
    const t = this.ml('mtier') && this.bt < MAXT && Math.random() < 0.12 * this.ml('mtier') ? this.bt + 1 : this.bt;
    const c = w.spawn(t, this.mach.spawn.x + (Math.random() - 0.5) * 24, this.mach.spawn.y, (Math.random() - 0.5) * 80, 40);
    this.rollGold(c); this.noteDisc(t); this.syncEra(true); this.H('addcoin', c); return true;
  }
  rollGold(c) { if (c && !c.gold && Math.random() < 0.07 * this.ul('golden')) { c.gold = true; this.H('golden', c); } }
  chainTry(c) {
    const l = this.ul('chain'); if (!l || c.t >= MAXT || Math.random() >= 0.12 * l) return;
    let b = null, bd = 1e9; for (const o of this.w.coins) if (o !== c && !o.mg && o.t === c.t) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; b = o; } }
    if (!b) return; c.mg = b.mg = true; this.s.st.merges++;
    this.merges.push({ a: c, b, t: c.t, k: 0, ax: c.x, ay: c.y, bx: b.x, by: b.y, manual: false, chain: true }); this.H('chain', c);
  }
  noteDisc(t) { const s = this.s; if (!s.disc[t]) { s.disc[t] = 1; this.H('discover', t); } }
  findPair(low = false) {
    const by = {};
    for (const c of this.w.coins) if (!c.mg && c.t < MAXT) (by[c.t] = by[c.t] || []).push(c);
    for (let k = 0; k < MAXT; k++) {
      const t = low ? k : MAXT - 1 - k;
      if (by[t] && by[t].length >= 2) {
        const l = by[t], a = l[0]; let b = l[1], bd = 1e9;
        for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i].x - a.x, l[i].y - a.y); if (d < bd) { bd = d; b = l[i]; } }
        return [a, b, t];
      }
    }
    return null;
  }
  mergeBest(manual = true) {
    const p = this.findPair(!manual && this.count >= this.cap * 0.7); if (!p) return false;
    const [a, b, t] = p, cost = this.mergeCostT(t);
    if (this.s.cash < cost) return false;
    this.s.cash -= cost; this.s.merged++;
    a.mg = b.mg = true;
    this.merges.push({ a, b, t, k: 0, ax: a.x, ay: a.y, bx: b.x, by: b.y, manual });
    if (manual) { this.comboT = 3; this.combo++; }
    this.s.st.merges++;
    this.H('mergestart', a, b, t, this.combo); return true;
  }
  addPad() {
    const s = this.s; if (s.padsN >= this.padMax) return false; const c = this.padCost(); if (s.cash < c) return false;
    s.cash -= c; s.buys++; const p = this.w.addPad(this.mach.pads[s.padsN]); s.padsN++; this.H('addpad', p); return true;
  }
  buyUp(id) {
    if (this.upState(id) !== 'ok') return false;
    this.s.cash -= this.upCost(id); this.s.buys++; this.s.up[id] = this.ul(id) + 1; if (id === 'drop') this.applyFlow(); if (id === 'ring') this.syncRings(); this.H('buyup', id); return true;
  }
  metaCostOf(id) { const n = META.find((x) => x.id === id); return metaCost(n, this.ml(id)); }
  metaCan(id) {
    const n = META.find((x) => x.id === id), l = this.ml(id);
    if (l >= n.max) return 'max'; if (n.req && !this.ml(n.req)) return 'lock';
    if (id === 'skip' && this.s.best < l + 1) return 'best';
    return this.s.cores >= metaCost(n, l) ? 'ok' : 'cost';
  }
  buyMeta(id) { if (this.metaCan(id) !== 'ok') return false; this.s.cores -= this.metaCostOf(id); this.s.meta[id] = this.ml(id) + 1; if (id === 'mring') this.syncRings(); if (id === 'mdrop') this.applyFlow(); this.H('buymeta', id); return true; }

  coresGain() {
    const s = this.s; let g = 0;
    for (let k = 0; k < MACHINES.length; k++) if (s.done[k] || (k < this.ml('skip') && k < s.m)) g += Math.pow(k + 1, 1.5);
    if (this.mach.endless) g += s.stage * 20 + 20 * Math.min(1, s.prog / this.goal);
    else g += Math.pow(s.m + 1, 1.5) * Math.min(0.9, s.prog / this.goal) * 0.5;
    return Math.floor(g);
  }
  canPrestige() { return this.s.best >= 3 && this.coresGain() >= 5; }
  prestige() {
    const s = this.s; if (!this.canPrestige()) return 0;
    const g = this.coresGain(); s.cores += g; s.life += g; s.prest++; s.done = {}; s.stage = 0;
    this.enter(Math.min(this.ml('skip'), s.best), true); this.H('prestige', g); return g;
  }

  // ---------- zlatý žeton ----------
  tapGold(x, y) {
    const g = this.gold; if (!g) return false;
    if (Math.hypot(x - g.x, y - g.y) > 36) return false;
    this.gold = null; this.s.st.gold++;
    const r = Math.random(); let kind;
    if (r < 0.45) { this.frenzy = 12 + this.ml('gold') * 4; kind = 'frenzy'; }
    else if (r < 0.75 && this.count < this.cap) { kind = 'rain'; const n = Math.min(4, this.cap - this.count); for (let i = 0; i < n; i++) this.w.spawn(this.bt, this.mach.spawn.x + (i - 2) * 14, this.mach.spawn.y, (Math.random() - 0.5) * 100, 0); }
    else { kind = 'cash'; const v = Math.max(this.coinCost(), this.s.rate * 20); this.earn(v, g.x, g.y, 'gold', null); }
    this.H('goldtap', kind, g.x, g.y); return true;
  }

  // ---------- krok ----------
  step(dt) {
    const s = this.s, w = this.w;
    w.step(dt); s.playT += dt;
    if (this.frenzy > 0) { this.frenzy -= dt; if (this.frenzy <= 0) this.H('frenzyend'); }
    if (this.resT > 0) { this.resT -= dt; if (this.resT <= 0) { this.resT = 0; this.w.resOn = false; this.H('resend'); } }
    if (this.ringComboT > 0) { this.ringComboT -= dt; if (this.ringComboT <= 0) this.ringCombo = 0; }
    if (this.feverT > 0) { this.feverT -= dt; if (this.feverT <= 0) this.fever = 0; }
    // dynamické orbitální prstence
    for (const rg of this.rings) {
      rg.flash = Math.max(0, rg.flash - dt * 3);
      const t = s.playT * rg.sp + rg.ph;
      rg.x = rg.cx + Math.sin(t) * rg.ax;
      rg.y = rg.cy + Math.sin(t * 0.7) * rg.ay;
      const rr = rg.r + 4 * this.ul('ring');
      for (const c of w.coins) {
        if (c.mg || c.rcd > 0) continue;
        if (Math.hypot(c.x - rg.x, c.y - rg.y) < rr + c.r * 0.4) {
          c.rcd = 0.65; c.rt = 1.8; rg.flash = 1;
          this.ringComboT = 2.4; this.ringCombo = Math.min(12, this.ringCombo + 1);
          const v = this.coinVal(c) * this.ringMul * this.zoneMul * (1 + 0.08 * (this.ringCombo - 1));
          this.s.st.rings = (this.s.st.rings || 0) + 1; this.chargeRes(6); this.bumpFever(2); this.bumpChal('ring', 1);
          this.earn(v, rg.x, rg.y, 'ring', c, false, this.ringCombo);
          this.H('ringpass', c, rg, v, this.ringCombo);
        }
      }
    }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    for (let i = this.merges.length - 1; i >= 0; i--) {
      const q = this.merges[i]; q.k += dt / 0.32; const k = Math.min(1, q.k), e = k * k * (3 - 2 * k);
      const mx = (q.ax + q.bx) / 2, my = (q.ay + q.by) / 2;
      q.a.x = q.ax + (mx - q.ax) * e; q.a.y = q.ay + (my - q.ay) * e; q.b.x = q.bx + (mx - q.bx) * e; q.b.y = q.by + (my - q.by) * e;
      if (q.k >= 1) {
        w.remove(q.a); w.remove(q.b); this.merges.splice(i, 1);
        const nt = q.t + 1, c = w.spawn(nt, mx, my, (Math.random() - 0.5) * 120, -260);
        if (q.a.gold || q.b.gold) c.gold = true; else this.rollGold(c);
        const isNew = !s.disc[nt]; this.noteDisc(nt); this.syncEra(true); this.bumpChal('tier', nt + 1);
        if (q.manual) {
          this.bumpFever(2); this.bumpChal('merge', 1);
          this.chargeRes(14);
          if (this.resT > 0) {
            const rb = this.coinVal(c) * (3 + this.ul('res'));
            this.earn(rb, c.x, c.y, 'res', c, false, 0);
            this.H('resmerge', c, rb);
          }
          const sl = this.ul('spark');
          if (sl > 0) {
            const sb = this.coinVal(c) * (1.2 + 0.8 * sl);
            this.chargeRes(4 + sl * 2);
            this.earn(sb, c.x, c.y, 'spark', c, false, 0);
            this.H('spark', c, sb, 3 + sl * 2);
          }
        }
        this.H('merge', c, nt, q.manual ? this.combo : 0, isNew, q.manual || q.chain);
        this.chainTry(c);
      }
    }
    const ml = this.ul('magnet'); if (ml) { const cs = w.coins, F = 90 + 60 * ml; for (let i = 0; i < cs.length; i++) { const p = cs[i]; if (p.mg) continue; for (let j = i + 1; j < cs.length; j++) { const q = cs[j]; if (q.mg || q.t !== p.t) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > 4 && d < 140) { const f = F * dt / d; p.vx += dx * f; p.vy += dy * f; q.vx -= dx * f; q.vy -= dy * f; } } } }
    if (this.gold) { const g = this.gold; g.t += dt; g.x = g.x0 + g.dir * g.t * 50; g.y = g.y0 + Math.sin(g.t * 2.2) * 40; if (g.t > 9) this.gold = null; }
    else if (s.m >= 1 || s.playT > 90) { s.goldT -= dt; if (s.goldT <= 0) { s.goldT = this.goldInt * (0.7 + Math.random() * 0.6); const v = this.mach.view, d = Math.random() < 0.5 ? 1 : -1; this.gold = { x0: d > 0 ? v.x - 20 : v.x + v.w + 20, y0: v.y + v.h * (0.3 + Math.random() * 0.3), dir: d, t: 0, x: 0, y: 0 }; this.H('goldspawn'); } }
    this.rateT += dt; if (this.rateT >= 1) { const r = this.rateAcc / this.rateT; s.rate = s.rate ? s.rate * 0.9 + r * 0.1 : r; this.rateAcc = 0; this.rateT = 0; }
  }
  eta(cost) { const s = this.s; if (s.cash >= cost) return 0; return s.rate > 0 ? (cost - s.cash) / s.rate : Infinity; }

  // ---------- ukládání ----------
  snapshot() { const s = this.s; s.coins = this.w.coins.map((c) => c.gold ? -c.t - 1 : c.t); s.ts = Date.now(); return JSON.stringify(s); }
}
const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
export function loadState(raw) {
  const s = newState(); let migrated = false;
  if (raw) {
    try {
      const o = JSON.parse(raw);
      if (o && o.v >= 2 && o.v <= 6) {
        Object.assign(s, o, { set: Object.assign(s.set, o.set), st: Object.assign(s.st, o.st) });
        if (o.v < 5) { // v4 → v5: odebraná vylepšení vrátit jako peníze / jádra
          let cash = 0, cores = 0; const sc = machScale(s.m || 0) * P.upS * (1 + (s.prest || 0));
          for (const id in REMOVED_UPS) { const l = (s.up && s.up[id]) || 0, [bs, g] = REMOVED_UPS[id]; for (let i = 0; i < l; i++) cash += Math.ceil(bs * sc * Math.pow(g, i)); if (s.up) delete s.up[id]; }
          for (const id in REMOVED_META) { const l = (s.meta && s.meta[id]) || 0, [bs, g] = REMOVED_META[id]; for (let i = 0; i < l; i++) cores += Math.ceil(bs * Math.pow(g, i)); if (s.meta) delete s.meta[id]; }
          for (const u of UPS) if (s.up[u.id] > u.max) s.up[u.id] = u.max;
          s.cash += cash; s.cores += cores; s.v = 6; s._refund = { cash, cores };
        } else {
          // Cleanly migrate v5/v6.x saves: remove legacy bounce/impulse upgrades and refund silently
          const sc = machScale(s.m || 0) * P.upS * (1 + (s.prest || 0));
          for (const id of ['bounce', 'impulse']) { const l = (s.up && s.up[id]) || 0; if (l) { const [bs, g] = REMOVED_UPS[id]; for (let i = 0; i < l; i++) s.cash += Math.ceil(bs * sc * Math.pow(g, i)); delete s.up[id]; } }
          if (s.meta && s.meta.bounce) { const l = s.meta.bounce, [bs, g] = REMOVED_META.bounce; for (let i = 0; i < l; i++) s.cores += Math.ceil(bs * Math.pow(g, i)); delete s.meta.bounce; }
          s.v = 6;
        }
      }
      else if (o && o.v === 1) {
        // v1 → v2: nová ekonomika, postup ve strojích se resetuje; sbírka, nastavení a statistiky zůstávají, jádra se vrací
        migrated = true;
        s.disc = o.disc || []; s.set = Object.assign(s.set, o.set); s.st = Object.assign(s.st, o.st); s.playT = o.playT || 0;
        s.cores = Math.round((o.life || 0) * 0.5); s.life = s.cores; s.best = 0; s.fresh = 0; s.tut = 9; s.cash = 60; s.seen = { 0: 1 };
      }
    } catch (e) { /* nový stav */ }
  }
  s._migrated = migrated;
  return s;
}
