// Cinkot – WebAudio zvuky (žádné soubory)
const PENTA = [0, 2, 4, 7, 9];
const note = (n) => 196 * Math.pow(2, (PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
export const audio = {
  ctx: null, on: true, master: null, lastHit: 0, hc: 0, hcT: 0, voices: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      this.ctx = new AC(); const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
      this.master = this.ctx.createGain(); this.master.gain.value = 0.55; this.master.connect(comp); comp.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  },
  tone(f, dur, type = 'sine', vol = 0.1, when = 0, slide = 0) {
    const c = this.ctx; if (!c || !this.on || this.voices > 14) return;
    const t0 = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
    this.voices++; o.onended = () => { this.voices--; };
  },
  noise(dur, vol = 0.1, hp = 800) {
    const c = this.ctx; if (!c || !this.on) return;
    const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
    s.buffer = b; s.connect(f); f.connect(g); g.connect(this.master); s.start();
  },
  hit(tier, kind) {
    const c = this.ctx; if (!c || !this.on) return; const now = c.currentTime;
    if (now - this.lastHit < 0.04) return; this.lastHit = now;
    if (now - this.hcT > 0.4) this.hc = 0; this.hcT = now; this.hc++;
    const idx = 5 + (this.hc % 14) - Math.floor(tier / 3);
    if (kind === 'pad') { this.tone(note(idx + 5), 0.17, 'triangle', 0.095, 0, 1.38); this.tone(note(idx + 10), 0.08, 'sine', 0.035, 0.02); }
    else this.tone(note(idx), 0.085 + tier * 0.006, tier > 7 ? 'triangle' : 'sine', 0.06 + Math.min(0.045, tier * 0.004));
  },
  merge(tier, combo) {
    const r = 2 + Math.min(combo, 12);
    [0, 2, 4].forEach((k, i) => this.tone(note(r + k), 0.18, 'triangle', 0.11, i * 0.06));
    this.tone(note(r + 7), 0.3, 'sine', 0.08, 0.18);
    this.tone(72 + Math.min(tier, 12) * 5, 0.28, 'sine', tier > 3 ? 0.18 : 0.1, 0, 0.55);
    this.noise(0.16, 0.055, 2600);
  },
  ring(combo = 1) {
    const idx = 7 + Math.min(combo, 12);
    this.tone(note(idx), 0.22, 'sine', 0.09, 0, 1.06);
    this.tone(note(idx + 5), 0.26, 'triangle', 0.06, 0.04);
  },
  resonance() {
    [0, 2, 4, 7, 9, 12].forEach((k, i) => this.tone(note(4 + k), 0.48, i % 2 ? 'sine' : 'triangle', 0.085, i * 0.055));
    this.tone(110, 0.6, 'sine', 0.14, 0, 1.5);
  },
  era() {
    [0, 4, 7, 10, 14].forEach((k, i) => this.tone(note(6 + k), 0.45, 'triangle', 0.085, i * 0.075));
  },
  buy() { this.tone(660, 0.07, 'square', 0.04); this.tone(990, 0.09, 'square', 0.04, 0.06); },
  coin() { this.tone(880, 0.06, 'triangle', 0.08, 0, 1.5); },
  pad() { this.tone(300, 0.2, 'sine', 0.14, 0, 2.4); },
  deny() { this.tone(130, 0.14, 'sawtooth', 0.06, 0, 0.7); },
  gate() { this.tone(520, 0.12, 'sine', 0.06, 0, 1.8); },
  laser() { this.tone(1400, 0.15, 'sawtooth', 0.05, 0, 0.3); this.noise(0.12, 0.03, 3000); },
  portal() { this.tone(220, 0.25, 'sine', 0.08, 0, 3); },
  hole() { this.tone(90, 0.5, 'sine', 0.18, 0, 4); this.tone(660, 0.4, 'triangle', 0.07, 0.1, 0.4); },
  gold() { [0, 3, 5, 7, 10].forEach((k, i) => this.tone(note(10 + k), 0.2, 'triangle', 0.08, i * 0.05)); },
  flip() { this.tone(200, 0.6, 'sawtooth', 0.07, 0, 0.35); this.noise(0.3, 0.04, 400); },
  goal() { [0, 2, 4, 7, 9, 12].forEach((k, i) => this.tone(note(5 + k), 0.4, 'triangle', 0.1, i * 0.1)); },
  disc() { [0, 4, 7, 9, 12].forEach((k, i) => this.tone(note(8 + k), 0.35, 'sine', 0.1, i * 0.08)); this.noise(0.4, 0.04, 1500); },
};
