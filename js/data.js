// Cinkot – data: tiery, stroje, vylepšení, strom Přetavení, formátování čísel
export const W = 360, H = 480;

export const TIERS = [
  { n: 'Měď',          c: '#c97b3d', c2: '#f4b27a', k: 'metal' },
  { n: 'Bronz',        c: '#b3822f', c2: '#f0cd7a', k: 'metal' },
  { n: 'Stříbro',      c: '#bfc9d6', c2: '#ffffff', k: 'metal' },
  { n: 'Zlato',        c: '#ffc61e', c2: '#fff2a8', k: 'metal' },
  { n: 'Smaragd',      c: '#19c97a', c2: '#aaffd9', k: 'gem' },
  { n: 'Safír',        c: '#2f6bff', c2: '#a9c4ff', k: 'gem' },
  { n: 'Rubín',        c: '#ee2447', c2: '#ffb0bd', k: 'gem' },
  { n: 'Diamant',      c: '#7fe3ff', c2: '#ffffff', k: 'gem' },
  { n: 'Meteorit',     c: '#6d5b52', c2: '#ff9a52', k: 'rock' },
  { n: 'Planeta',      c: '#2a9bff', c2: '#6ee08a', k: 'planet' },
  { n: 'Hvězda',       c: '#ffe14a', c2: '#ffffff', k: 'star' },
  { n: 'Černá díra',   c: '#1a0b33', c2: '#b45cff', k: 'hole' },
  { n: 'Galaxie',      c: '#8a5cff', c2: '#ff7ad9', k: 'galaxy' },
  { n: 'Supernova',    c: '#ff6a2b', c2: '#fff0a0', k: 'nova' },
  { n: 'Vesmír',       c: '#10153a', c2: '#69e6ff', k: 'cosmos' },
  { n: 'Multivesmír',  c: '#ffffff', c2: '#ff5ad0', k: 'multi' },
];
export const MAXT = TIERS.length - 1;
export const tierR = (t) => 8 + t * 0.72;

const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && Math.abs(n - Math.round(n)) > 0.05 ? n.toFixed(1) : String(Math.floor(n + 1e-9));
  let e = Math.floor(Math.log10(n) / 3);
  let m = n / Math.pow(10, e * 3);
  if (m >= 999.95) { e++; m = 1; }
  let s;
  if (e < SUF.length) s = SUF[e];
  else { const i = e - SUF.length; s = String.fromCharCode(97 + Math.floor(i / 26) % 26) + String.fromCharCode(97 + i % 26); }
  return (m < 10 ? m.toFixed(2) : m < 100 ? m.toFixed(1) : m.toFixed(0)) + s;
}
export function fmtTime(s) {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  if (h) return h + ' h ' + m + ' min';
  if (m) return m + ' min ' + (s % 60) + ' s';
  return s + ' s';
}

// ---------- geometrie ----------
const poly = (pts, close = false) => {
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) o.push([...pts[i], ...pts[i + 1]]);
  if (close) o.push([...pts[pts.length - 1], ...pts[0]]);
  return o.filter((q) => Math.hypot(q[2] - q[0], q[3] - q[1]) > 0.01);
};
const box = (x1, x2, top, bot, ch = 28) => poly([[x1, top], [x1, bot - ch], [x1 + ch, bot], [x2 - ch, bot], [x2, bot - ch], [x2, top], [x1, top]]);
const circ = (cx, cy, R, n = 48) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } return poly(p, true); };
const ringSlots = (cx, cy, radii, n = 8) => { const o = []; for (let i = 0; i < n; i++) { const r = radii[i % radii.length]; const a = -Math.PI / 2 + (i + 0.5) / n * Math.PI * 2 + (i % 2 ? 0.15 : 0); o.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, a: a + Math.PI / 2, len: 50 }); } return o; };

const DOWN = { type: 'down', g: 900 };
const radial = (g) => ({ type: 'radial', cx: 180, cy: 240, g });
const RVIEW = { x: 0, y: 55, w: 360, h: 370 };
const DVIEW = { x: 0, y: 0, w: 360, h: 480 };

export const MACHINES = [
  {
    id: 'garaz', bt: 0, name: 'Garáž', ico: '🏠', view: DVIEW, gravity: DOWN, spawn: { x: 180, y: 52 },
    bg: ['#2a3350', '#161c30'], accent: '#7fb2ff',
    segs: box(50, 310, 30, 450),
    pads: [{ x: 108, y: 385, a: -0.35, len: 54 }, { x: 252, y: 345, a: 0.35, len: 54 }, { x: 180, y: 300, a: 0, len: 54 }, { x: 105, y: 235, a: 0.3, len: 54 }, { x: 255, y: 205, a: -0.3, len: 54 }, { x: 180, y: 155, a: 0, len: 54 }, { x: 100, y: 120, a: -0.25, len: 46 }, { x: 260, y: 110, a: 0.25, len: 46 }],
    intro: 'Tvoje první mincovna. Garáž, jedna pohodlná šachta a pár mincí. Každý odraz je výplata.',
    gmul: 1,
  },
  {
    id: 'dilna', bt: 0, name: 'Dílna', ico: '🔧', view: DVIEW, gravity: DOWN, spawn: { x: 180, y: 52 },
    bg: ['#3a3326', '#1d1a12'], accent: '#ffc46b',
    segs: [...box(30, 330, 30, 450), [30, 170, 150, 215], [330, 290, 215, 335], [30, 330, 105, 362]],
    spinners: [{ x: 180, y: 408, r1: -42, r2: 42, w: 2.4 }],
    pads: [{ x: 200, y: 140, a: 0.25, len: 54 }, { x: 80, y: 280, a: -0.3, len: 50 }, { x: 290, y: 240, a: 0.3, len: 50 }, { x: 180, y: 300, a: 0, len: 50 }, { x: 60, y: 110, a: 0.2, len: 46 }, { x: 305, y: 130, a: -0.3, len: 46 }, { x: 150, y: 370, a: 0.35, len: 46 }, { x: 255, y: 400, a: -0.35, len: 46 }],
    intro: 'Dílna! Uprostřed se točí šroubovák, který mince rozhazuje. Nově máš vylepšení: odrazivost, hodnotu nárazů a kapacitu.',
    gmul: 1.3,
  },
  {
    id: 'tovarna', bt: 1, name: 'Továrna', ico: '🏭', view: DVIEW, gravity: DOWN, spawn: { x: 150, y: 52 },
    bg: ['#2e3a3a', '#141c1c'], accent: '#6be0c4',
    segs: [...box(30, 330, 30, 450), [296, 140, 296, 400], [40, 395, 296, 446], [296, 30, 330, 72], [30, 175, 130, 215], [250, 150, 296, 175]],
    fans: [{ x: 296, y: 60, w: 34, h: 390, ax: 0, ay: -1750 }],
    gates: [{ x: 50, y: 262, w: 230, h: 16, m: 2 }],
    pads: [{ x: 170, y: 340, a: -0.2, len: 54 }, { x: 80, y: 300, a: 0.3, len: 50 }, { x: 240, y: 210, a: -0.25, len: 50 }, { x: 180, y: 140, a: 0.15, len: 54 }, { x: 80, y: 110, a: 0.3, len: 46 }, { x: 70, y: 235, a: -0.25, len: 44 }, { x: 215, y: 300, a: 0.3, len: 46 }, { x: 150, y: 220, a: 0, len: 44 }],
    intro: 'Továrna: vpravo ventilátor vyfoukne mince zpátky nahoru a pás ×2 uprostřed zdvojnásobí hodnotu nárazů všem, kdo jím propadnou.',
    gmul: 1.7,
  },
  {
    id: 'mesto', bt: 1, name: 'Město', ico: '🏙️', view: DVIEW, gravity: DOWN, spawn: { x: 180, y: 52 },
    bg: ['#1e2b4a', '#0b1226'], accent: '#ffd96b',
    segs: [...box(30, 330, 30, 450), [30, 400, 30, 450], [30, 400, 90, 400], [90, 400, 90, 450], [150, 330, 150, 450], [150, 330, 200, 330], [200, 330, 200, 450], [260, 400, 260, 450], [260, 400, 320, 400], [320, 400, 320, 450]],
    portals: [{ a: { x: 120, y: 428, ang: -Math.PI / 2 }, b: { x: 70, y: 105, ang: 0.9 }, r: 17, col: '#ff8a3d' }, { a: { x: 230, y: 428, ang: -Math.PI / 2 }, b: { x: 290, y: 105, ang: 2.2 }, r: 17, col: '#3dd0ff' }],
    gates: [{ x: 40, y: 232, w: 280, h: 16, m: 3 }],
    pads: [{ x: 180, y: 300, a: 0, len: 52 }, { x: 80, y: 340, a: -0.3, len: 48 }, { x: 280, y: 340, a: 0.3, len: 48 }, { x: 110, y: 200, a: 0.3, len: 48 }, { x: 250, y: 190, a: -0.3, len: 48 }, { x: 180, y: 150, a: 0, len: 48 }, { x: 60, y: 270, a: 0.25, len: 40 }, { x: 300, y: 270, a: -0.25, len: 40 }],
    intro: 'Město! Mezi budovami číhají portály: mince spadne do mezery a vyletí nahoře u střech. Pás ×3 počká v půli výšky.',
    gmul: 2.2,
  },
  {
    id: 'lab', bt: 2, name: 'Laboratoř', ico: '🧪', view: DVIEW, gravity: DOWN, spawn: { x: 180, y: 52 },
    bg: ['#2b2547', '#120e24'], accent: '#c78bff',
    segs: [...box(40, 320, 30, 450), [40, 150, 128, 188], [320, 150, 232, 188]],
    lasers: [{ y: 232, x1: 44, x2: 316, period: 5, on: 1.5, phase: 0, mult: 3 }, { y: 316, x1: 44, x2: 316, period: 5, on: 1.5, phase: 1.7, mult: 3 }, { y: 394, x1: 44, x2: 316, period: 5, on: 1.5, phase: 3.4, mult: 3 }],
    magnets: [{ x: 180, y: 290, R: 120, f: 1500, period: 7, on: 2.6 }],
    pads: [{ x: 180, y: 120, a: 0, len: 48 }, { x: 90, y: 270, a: 0.3, len: 46 }, { x: 270, y: 270, a: -0.3, len: 46 }, { x: 180, y: 345, a: 0, len: 52 }, { x: 80, y: 110, a: 0.25, len: 40 }, { x: 280, y: 110, a: -0.25, len: 40 }, { x: 100, y: 420, a: -0.3, len: 44 }, { x: 260, y: 420, a: 0.3, len: 44 }],
    intro: 'Laboratoř: lasery se střídavě zapínají a zásah dá ×10 bonus. Uprostřed pulzuje magnet, který mince stahuje do chaotické kupy.',
    gmul: 2.9,
  },
  {
    id: 'mesic', bt: 3, name: 'Měsíc', ico: '🌙', view: DVIEW, gravity: { type: 'down', g: 380 }, spawn: { x: 180, y: 52 },
    bg: ['#1a1a2c', '#06060f'], accent: '#d8def0',
    segs: box(20, 340, 30, 450),
    posts: [{ x: 80, y: 452, r: 26, e: 1.05 }, { x: 180, y: 454, r: 32, e: 1.05 }, { x: 280, y: 452, r: 26, e: 1.05 }, { x: 80, y: 28, r: 26, e: 1.05 }, { x: 180, y: 26, r: 32, e: 1.05 }, { x: 280, y: 28, r: 26, e: 1.05 }, { x: 130, y: 290, r: 14, e: 1.05 }, { x: 235, y: 235, r: 14, e: 1.05 }],
    flip: { every: 24, dur: 5 },
    pads: [{ x: 130, y: 380, a: -0.2, len: 54 }, { x: 240, y: 360, a: 0.2, len: 54 }, { x: 180, y: 190, a: 0, len: 54 }, { x: 70, y: 220, a: 0.3, len: 48 }, { x: 300, y: 170, a: -0.3, len: 48 }, { x: 60, y: 120, a: 0.2, len: 44 }, { x: 180, y: 330, a: 0, len: 44 }, { x: 300, y: 300, a: -0.2, len: 44 }],
    intro: 'Měsíc: nízká gravitace, mince létají vysoko. Každých pár vteřin se gravitace OBRÁTÍ a mince spadnou na strop. Bumpery v kráterech je odpalují.',
    gmul: 4,
  },
  {
    id: 'planeta', bt: 4, name: 'Planeta', ico: '🪐', rad: { g: 900, body: { r: 46, e: 0.95, kind: 'planet' }, padR: [98, 132] },
    bg: ['#102342', '#050a18'], accent: '#6ee08a',
    intro: 'Planeta! Gravitace míří do středu světa a mince krouží kolem tvé vlastní planety. Chaos ve třech rozměrech skoro.',
    gmul: 5.2,
  },
  {
    id: 'hvezda', bt: 5, name: 'Hvězda', ico: '☀️', rad: { g: 1000, body: { r: 32, e: 1.1, kind: 'sun' }, padR: [88, 150] },
    bg: ['#3a1608', '#0e0402'], accent: '#ffb347',
    spinners: [{ x: 180, y: 240, r1: 62, r2: 112, w: 1.15, phase: 0 }, { x: 180, y: 240, r1: 62, r2: 112, w: 1.15, phase: Math.PI }],
    rgates: [{ cx: 180, cy: 240, r1: 124, r2: 142, m: 5 }],
    intro: 'Hvězda! Slunce odpaluje mince a kolem obíhají dvě ramena. Plazmový prstenec u okraje dává ×5.',
    gmul: 7,
  },
  {
    id: 'galaxie', bt: 6, name: 'Galaxie', ico: '🌌', rad: { g: 260, padR: [128, 62] },
    bg: ['#1b0f3a', '#06020f'], accent: '#d98bff',
    hole: { x: 180, y: 240, r: 20, R: 135, f: 1700, swirl: 520, mult: 6, exits: [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + 0.6; return { x: 180 + Math.cos(a) * 150, y: 240 + Math.sin(a) * 150, ang: a + Math.PI * 0.8 }; }) },
    rgates: [{ cx: 180, cy: 240, r1: 88, r2: 104, m: 3 }],
    intro: 'Galaxie! Uprostřed číhá černá díra. Co spadne za horizont událostí, vyletí kvazarem a zaplatí ×25. Mince tu opravdu zpívají.',
    gmul: 9,
  },
  {
    id: 'multi', bt: 7, name: 'Multivesmír', ico: '♾️', rad: { g: 500, padR: [100, 145] },
    bg: ['#2a0f3a', '#02030c'], accent: '#ff7ad9', endless: true,
    hole: { x: 180, y: 240, r: 18, R: 120, f: 1500, swirl: 400, mult: 8, exits: [0, 1, 2].map(i => { const a = i * Math.PI * 2 / 3 + 1; return { x: 180 + Math.cos(a) * 152, y: 240 + Math.sin(a) * 152, ang: a + Math.PI * 0.85 }; }) },
    spinners: [{ x: 180, y: 240, r1: 40, r2: 90, w: -1.6, phase: 0 }],
    rgates: [{ cx: 180, cy: 240, r1: 122, r2: 140, m: 5 }],
    portals: [{ a: { x: 90, y: 140, ang: 0.5 }, b: { x: 270, y: 340, ang: Math.PI + 0.5 }, r: 14, col: '#69e6ff' }],
    intro: 'Multivesmír: konec? Ne. Vesmír je jen další mincovní stroj. Cíle tu rostou do nekonečna, ať vydrží tvoje mince.',
    gmul: 12,
  },
];

// ---------- stadion: kruhové stroje se na vysokém displeji natáhnou ----------
function stadium(cx, cy, R, a, n = 24) {
  const p = [];
  for (let i = 0; i <= n; i++) { const t = Math.PI + i / n * Math.PI; p.push([cx + Math.cos(t) * R, cy - a + Math.sin(t) * R]); }
  for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; p.push([cx + Math.cos(t) * R, cy + a + Math.sin(t) * R]); }
  return poly(p, true);
}
export function buildMachine(m, a = 0) {
  if (!m.rad) return { ...m, axisA: 0 };
  a = Math.max(0, Math.min(150, Math.round(a)));
  const cx = 180, cy = 240, R = 168, rd = m.rad;
  const pads = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const r = rd.padR[i % 2], t = -Math.PI / 2 + (i + 0.5) / n * Math.PI * 2 + (i % 2 ? 0.15 : 0);
    const by = Math.sin(t) < 0 ? cy - a : cy + a;
    pads.push({ x: cx + Math.cos(t) * r, y: by + Math.sin(t) * r, a: t + Math.PI / 2, len: 50 });
  }
  if (a > 50) { const r = rd.padR[0]; pads.push({ x: cx - r, y: cy, a: Math.PI / 2, len: 50 }, { x: cx + r, y: cy, a: Math.PI / 2, len: 50 }); }
  return {
    ...m, axisA: a,
    gravity: { type: 'radial', cx, cy, g: rd.g, a },
    segs: stadium(cx, cy, R, a),
    posts: rd.body ? [{ x: cx, y: cy, ...rd.body, a }] : [],
    pads, spawn: { x: cx, y: cy - a - R + 70 },
    view: { x: 0, y: cy - a - R - 14, w: 360, h: 2 * (R + 14) + 2 * a },
  };
}

// ---------- ekonomika v2: pozvolný růst, každý nákup je rozhodnutí ----------
export const machScale = (m) => Math.pow(3, MACHINES[m].bt) * Math.pow(1.5, m);
export const VK = [1.0074, 0.7971, 0.4371, 0.2585, 1.0965, 0.6098, 0.9819, 0.1515, 0.4731, 0.1292];
export const GOALS = [7500, 10500, 27000, 15000, 15000, 13500, 15000, 37500, 39000, 39000];
export const goalOf = (m, stage = 0) => GOALS[m] * machScale(m) * Math.pow(4, stage);

// ---------- strom vylepšení stroje (resetuje se s každým strojem) ----------
// 3 větve: col 0 = Příjmy, col 1 = Odrazy a podložky, col 2 = Schopnosti mincí
export const BRANCHES = [{ id: 'inc', name: 'Příjmy', ico: 'hit' }, { id: 'pad', name: 'Odrazy', ico: 'padup' }, { id: 'coin', name: 'Mince', ico: 'gcoin' }];
export const bounceE = (l) => 0.15 + 0.075 * l; // 15 % → 90 %
export const ERAS = [
  { name: 'Éra kovu', minT: 0, col: '#7fb2ff', glow: 'rgba(127,178,255,0)' },
  { name: 'Éra krystalů', minT: 4, col: '#58f0b8', glow: 'rgba(56,232,176,0.14)' },
  { name: 'Éra kosmu', minT: 8, col: '#b892ff', glow: 'rgba(154,108,255,0.18)' },
  { name: 'Éra singularity', minT: 12, col: '#ff8be8', glow: 'rgba(255,110,220,0.22)' },
];
export const eraOf = (topT) => { let e = 0; for (let i = 0; i < ERAS.length; i++) if (topT >= ERAS[i].minT) e = i; return e; };

export const UPS = [
  { id: 'hit', name: 'Síla nárazu', col: 0, row: 0, unlock: 0, max: 10, base: 90, g: 2.5, v: (l) => '×' + (1 + 0.3 * l).toFixed(1), d: 'Každý náraz vydělá víc.' },
  { id: 'crit', name: 'Kritický zásah', col: 0, row: 1, req: 'hit', unlock: 0, max: 8, base: 240, g: 2.6, v: (l) => (l * 5) + ' %', d: 'Šance, že náraz zaplatí ×5.' },
  { id: 'combo', name: 'Kombo', col: 0, row: 2, req: 'crit', unlock: 1, max: 5, base: 650, g: 2.8, v: (l) => 'max ×' + (1 + 0.5 * l).toFixed(1), d: 'Mince, která naráží rychle za sebou, platí čím dál víc (až 5 nárazů v řadě).' },
  { id: 'res', name: 'Rezonance', col: 0, row: 3, req: 'combo', unlock: 1, max: 5, base: 900, g: 2.7, v: (l) => (6 + l * 1.5).toFixed(0) + 's · ×' + (2 + 0.3 * l).toFixed(1), d: 'Delší a silnější Rezonance s větším bonusem za ruční sloučení.' },
  { id: 'gold', name: 'Zlatý žeton', col: 0, row: 4, req: 'res', unlock: 2, max: 5, base: 1400, g: 2.8, v: (l) => Math.round(70 * Math.pow(0.8, l)) + ' s', d: 'Zlatý žeton (horečka ×3) přilétá častěji.' },
  { id: 'bounce', name: 'Odrazivost', col: 1, row: 0, unlock: 0, max: 10, base: 45, g: 2.05, v: (l) => Math.round(bounceE(l) * 100) + ' %', d: 'Na začátku mince skoro neskáčou. Čím víc skáčou, tím víc nárazů a peněz.' },
  { id: 'padv', name: 'Síla podložek', col: 1, row: 1, req: 'bounce', unlock: 0, max: 8, base: 210, g: 2.6, v: (l) => '×' + (2 + 0.6 * l).toFixed(1), d: 'Náraz do podložky platí víc a odrazí minci razantněji.' },
  { id: 'ring', name: 'Prstence násobičů', col: 1, row: 2, req: 'padv', unlock: 0, max: 6, base: 480, g: 2.6, v: (l) => '×' + (2 + 0.5 * l).toFixed(1) + (l >= 2 ? ' (2)' : ''), d: 'Orbitální prstence násobí průlet mincí, spouští jiskrovou stopu a nabíjí Rezonanci.' },
  { id: 'zone', name: 'Zesilovač zón', col: 1, row: 3, req: 'ring', unlock: 2, max: 6, base: 850, g: 2.7, v: (l) => '×' + (1 + 0.4 * l).toFixed(1), d: 'Brány, nárazníky, lasery, portály, prstence a díra platí víc.' },
  { id: 'impulse', name: 'Odrazový impuls', col: 1, row: 4, req: 'zone', unlock: 3, max: 5, base: 1300, g: 2.7, v: (l) => '+' + (l * 12) + ' %', d: 'Podložky a nárazníky udělují mincím silnější výstřel a rychlostní bonus.' },
  { id: 'cap', name: 'Kapacita', col: 2, row: 0, unlock: 0, max: 10, base: 140, g: 2.3, v: (l) => String(10 + l * 3), d: 'Víc mincí v šachtě najednou.' },
  { id: 'golden', name: 'Zlatá mince', col: 2, row: 1, req: 'cap', unlock: 0, max: 6, base: 280, g: 2.6, v: (l) => (l * 7) + ' %', d: 'Šance, že nová mince je zlatá a navždy platí ×3.' },
  { id: 'spark', name: 'Řetězové jiskry', col: 2, row: 2, req: 'golden', unlock: 1, max: 5, base: 560, g: 2.7, v: (l) => (3 + l * 2) + ' jisker', d: 'Ruční sloučení vystřelí jiskry, které nabíjí Rezonanci a přidají okamžitý bonus.' },
  { id: 'chain', name: 'Řetězová reakce', col: 2, row: 3, req: 'spark', unlock: 2, max: 5, base: 880, g: 2.8, v: (l) => (l * 12) + ' %', d: 'Po sloučení se nová mince může zdarma sloučit znovu.' },
  { id: 'magnet', name: 'Magnet párů', col: 2, row: 4, req: 'chain', unlock: 3, max: 5, base: 1350, g: 2.8, v: (l) => '×' + (1 + 0.6 * l).toFixed(1), d: 'Stejné mince se přitahují a srážky mincí platí víc.' },
];

// ---------- strom Přetavení (stejné 3 větve) ----------
export const META = [
  { id: 'hit', col: 0, row: 0, name: 'Pevnější mince', max: 10, base: 2, g: 1.7, v: (l) => '+' + l * 10 + ' %', d: 'Všechny nárazy platí víc, navždy.' },
  { id: 'mult', col: 0, row: 1, name: 'Kosmický násobič', max: 5, base: 10, g: 2.5, req: 'hit', v: (l) => '×' + Math.pow(1.4, l).toFixed(1), d: 'Násobí všechny příjmy.' },
  { id: 'gold', col: 0, row: 2, name: 'Zlatá horečka', max: 5, base: 4, g: 1.8, req: 'mult', v: (l) => '+' + l * 4 + ' s', d: 'Delší zlatá horečka a častější žetony.' },
  { id: 'mres', col: 0, row: 3, name: 'Věčná rezonance', max: 5, base: 6, g: 2.0, req: 'gold', v: (l) => '+' + l * 15 + ' %', d: 'Rezonance se nabíjí rychleji a platí víc, navždy.' },
  { id: 'pad', col: 1, row: 0, name: 'Rychlá stavba', max: 5, base: 3, g: 1.8, v: (l) => '−' + l * 10 + ' %', d: 'Levnější podložky.' },
  { id: 'bounce', col: 1, row: 1, name: 'Pružné mince', max: 5, base: 4, g: 1.8, req: 'pad', v: (l) => '+' + l * 4 + ' %', d: 'Vyšší odrazivost už od startu.' },
  { id: 'skip', col: 1, row: 2, name: 'Raketový start', max: 6, base: 6, g: 2.2, req: 'bounce', v: (l) => 'stroj ' + (l + 1), d: 'Nový běh začne v pozdějším stroji (musíš do něj už jednou dojít).' },
  { id: 'mring', col: 1, row: 3, name: 'Prstencová aura', max: 2, base: 8, g: 2.4, req: 'skip', v: (l) => '+' + l, d: 'Extra orbitální prstenec na ploše už od startu.' },
  { id: 'start', col: 2, row: 0, name: 'Štědrý start', max: 5, base: 3, g: 1.7, v: (l) => '+' + l, d: 'Mince zdarma na startu každého stroje.' },
  { id: 'cap', col: 2, row: 1, name: 'Větší stroj', max: 6, base: 3, g: 1.7, req: 'start', v: (l) => '+' + l * 3, d: 'Větší kapacita mincí v každém stroji.' },
  { id: 'coin', col: 2, row: 2, name: 'Levné mince', max: 5, base: 3, g: 1.8, req: 'cap', v: (l) => '−' + l * 8 + ' %', d: 'Levnější mince i slučování.' },
  { id: 'mtier', col: 2, row: 3, name: 'Vyšší start mince', max: 5, base: 7, g: 2.1, req: 'coin', v: (l) => (l * 12) + ' %', d: 'Šance, že nová mince rovnou přeskočí na vyšší úroveň.' },
];
// odebraná vylepšení (refund při migraci na v5)
export const REMOVED_UPS = { amerge: [600, 3], aspawn: [900, 3], mdisc: [900, 3] };
export const REMOVED_META = { auto: [6, 2.0], off: [3, 1.8] };
export const metaCost = (n, l) => Math.ceil(n.base * Math.pow(n.g, l));
