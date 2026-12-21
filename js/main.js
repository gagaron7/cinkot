// Cinkot v6 – UI „Orbital“: plovoucí HUD, dok s koulemi, radiální menu, sheety s gesty, grafový strom
import { TIERS, MACHINES, UPS, META, BRANCHES, ERAS, fmt, fmtTime } from './data.js';
import { Engine, loadState, DT, SAVE_KEY } from './engine.js';
import { Renderer, drawCoinSprite } from './render.js';
import { audio } from './audio.js';
import { sprite, ic, UPI, MTI } from './icons.js';

const $ = (q) => document.querySelector(q);
const app = $('#app');
document.body.insertAdjacentHTML('afterbegin', sprite());
const state = loadState((() => { try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; } })());
const R = new Renderer($('#cv'), null);
function insets() {
  const a = app.getBoundingClientRect(), h = $('#gring').getBoundingClientRect(), d = $('#bcoin').getBoundingClientRect();
  R.insT = h.bottom - a.top + 26; R.insB = a.bottom - d.top + 10;
  return { w: a.width, h: a.height - R.insT - R.insB };
}
const stretch = (mach) => { if (!mach.rad) return 0; const r = insets(); return ((r.h / Math.max(1, r.w)) * 360 - 368) / 2; };
const eng = new Engine(state, {}, { stretch });
R.eng = eng;
audio.on = !!state.set.snd; R.shakeOn = !!state.set.shake;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const money = (v) => '$' + fmt(v);
const mIc = (i) => 'm' + i;
const buzz = (p) => { if (state.set.shake && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /**/ } };

// ---------- ukládání ----------
let saveFail = false;
function save() { try { localStorage.setItem(SAVE_KEY, eng.snapshot()); } catch (e) { if (!saveFail) { saveFail = true; toast('Saving is disabled', 'lock'); } } }
setInterval(save, 4000);
addEventListener('pagehide', save);

// ---------- toast / banner ----------
let toastT = 0, banT = 0;
function toast(t, icon = 'tap') { const e = $('#toast'); e.innerHTML = ic(icon) + '<span>' + t + '</span>'; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); }
function banner(t, icon, ms) { const b = $('#banner'); b.innerHTML = ic(icon || 'spark') + '<span>' + t + '</span>'; b.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => b.classList.remove('on'), ms); }

// ---------- scéna (místo modálních oken) ----------
let stageOpen = false, stageAuto = 0;
function stage(html, ctas, opt = {}) {
  const s = $('#stage'), box = $('#st-in');
  box.innerHTML = html + '<div class="ctas"></div>';
  const cx = box.querySelector('.ctas');
  for (const c of ctas) {
    const b = document.createElement('button'); b.className = 'bigcta' + (c.ghost ? ' ghost' : ''); b.innerHTML = (c.ic ? ic(c.ic) : '') + (c.t ? '<span>' + c.t + '</span>' : '');
    if (c.id) b.id = c.id; b.setAttribute('aria-label', c.label || c.t || c.ic);
    b.onclick = (e) => { e.stopPropagation(); closeStage(); audio.init(); buzz(8); if (c.cb) c.cb(); }; cx.appendChild(b);
  }
  s.classList.remove('off'); stageOpen = true; clearTimeout(stageAuto);
  if (opt.auto) stageAuto = setTimeout(closeStage, opt.auto);
  s.onclick = opt.tapClose ? () => closeStage() : null;
  closeRadial();
}
function closeStage() { $('#stage').classList.add('off'); stageOpen = false; clearTimeout(stageAuto); }
const emb = (icon, cls = '', badge = '') => `<div class="emb ${cls}"><div class="hxb2"></div><div class="hxb"></div>${ic(icon)}${badge ? `<div class="eb">${ic(badge)}</div>` : ''}</div>`;
const stats = (arr) => '<div class="stats">' + arr.map(([i, v]) => `<div class="stat">${i.startsWith('<') ? i : ic(i)}<b>${v}</b></div>`).join('') + '</div>';
function coinCanvas(t, size = 28) { const c = document.createElement('canvas'); c.width = c.height = size * 2; drawCoinSprite(c.getContext('2d'), t, size, size, size * 0.8); return c.toDataURL(); }
const coinImg = (t, s = 28) => `<img src="${coinCanvas(t, s)}" width="${s}" height="${s}" alt="">`;

// ---------- barvy stroje ----------
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function theme() {
  const m = eng.mach, [r, g, b] = hexRgb(m.accent);
  app.style.setProperty('--acc', m.accent);
  app.style.setProperty('--acc2', `rgb(${clamp(b + 40, 0, 255)},${clamp(r * 0.5, 0, 255) | 0},${clamp(g + 60, 0, 255)})`);
  $('#mglyph').innerHTML = ic(mIc(state.m));
  $('#rglyph').innerHTML = ic('res');
}

// ---------- hooky z enginu ----------
const H = eng.h;
const popCol = (kind, c, crit) => crit ? '#ffc65c' : kind === 'ring' ? '#6cf0b4' : kind === 'res' ? '#ff8be8' : kind === 'spark' ? '#ffe08a' : kind === 'pad' ? '#9fd0ff' : kind === 'laser' ? '#ff8be8' : kind === 'hole' ? '#d6a8ff' : kind === 'gold' ? '#ffc65c' : (c && c.mu > 1.01) ? '#ffe08a' : '#6cf0b4';
let hitsFrame = 0, lastAutoSnd = 0;
H.hit = (x, y, v, kind, c, crit, combo) => {
  const t = c ? c.t : 5; hitsFrame++;
  audio.hit(t, kind);
  if (hitsFrame < 30) R.burst(x, y, c ? TIERS[c.t].c2 : '#fff', 2 + (kind === 'pad' ? 2 : 0) + (crit ? 8 : 0), 120 + t * 6, 0.45);
  R.refV = Math.max(R.refV * 0.9995, v);
  const big = Math.log10(1 + v / (eng.sc * 0.3));
  if (crit) { R.popBudget++; R.pop(x, y - 8, '×5 ' + money(v), 16, '#ffc65c'); R.kick(2); }
  else if (combo >= 3 && eng.ul('combo')) { R.pop(x, y, '×' + (1 + 0.1 * eng.ul('combo') * combo).toFixed(1) + ' ' + money(v), clamp(11 + 2 * big, 11, 20), '#ff8be8'); }
  else if (v >= 0.1 && v >= R.refV * 0.05) R.pop(x, y, '+' + money(v), clamp(10 + 2 * big, 10, 20), c && c.gold ? '#ffd25c' : popCol(kind, c));
  if (kind === 'pad') R.kick(0.4);
};
H.merge = (c, t, combo, isNew, manual) => {
  const T = TIERS[t];
  if (!manual && !isNew) { R.burst(c.x, c.y, T.c2, 12, 160, 0.5); R.ring(c.x, c.y, T.c2, 34); if (performance.now() - lastAutoSnd > 250) { lastAutoSnd = performance.now(); audio.merge(t, 0); } return; }
  audio.merge(t, combo); buzz(isNew ? [10, 40, 18] : 10);
  R.burst(c.x, c.y, T.c2, 26 + t * 2, 220, 0.8); R.burst(c.x, c.y, '#fff', 8, 120, 0.5); R.ring(c.x, c.y, T.c2, 60 + t * 4); R.kick(3 + t * 0.8);
  if (isNew) { audio.disc(); R.big(T.n, T.c2, 'NEW · +2%'); R.ring(c.x, c.y, '#fff', 120); R.kick(8); R.confetti(40); save(); }
  else R.big(T.n, T.c2, combo > 1 ? '×' + combo : '');
};
H.addcoin = () => audio.coin();
H.golden = (c) => { R.ring(c.x, c.y, '#ffd25c', 46); R.burst(c.x, c.y, '#ffd25c', 16, 160, 0.6); R.popBudget++; R.pop(c.x, c.y - 14, 'GOLDEN ×3', 14, '#ffd25c'); buzz(8); };
H.chain = (c) => { R.ring(c.x, c.y, '#ff8be8', 60); R.popBudget++; R.pop(c.x, c.y - 16, 'CHAIN!', 15, '#ff8be8'); };
H.ringpass = (c, rg, v, combo) => { audio.ring(combo); R.burst(rg.x, rg.y, '#6cf0b4', 12, 170, 0.55); R.ring(rg.x, rg.y, '#6cf0b4', 44); R.popBudget++; R.pop(rg.x, rg.y - 10, (combo > 1 ? '♪×' + combo + ' ' : '+') + money(v), 14, '#6cf0b4'); };
H.resready = () => { banner('Resonance ready — tap it up top', 'res', 2600); audio.gold(); buzz(12); };
H.resonance = (dur) => { audio.resonance(); buzz([14, 30, 18]); R.kick(7); R.confetti(45); R.big('RESONANCE', '#6cf0b4', '×' + eng.resMul.toFixed(1) + ' · ' + Math.round(dur) + ' s'); };
H.resmerge = (c, bonus) => { R.ring(c.x, c.y, '#ff8be8', 85); R.burst(c.x, c.y, '#ff8be8', 22, 240, 0.7); R.kick(5); R.popBudget++; R.pop(c.x, c.y - 18, '+' + money(bonus), 16, '#ff8be8'); };
H.resend = () => { banner('Resonance over', 'res', 1400); };
H.spark = (c, bonus, n) => { R.burst(c.x, c.y, '#ffe08a', n * 3, 210, 0.65); R.ring(c.x, c.y, '#ffe08a', 52); R.popBudget++; R.pop(c.x, c.y - 16, '+' + money(bonus), 14, '#ffe08a'); };
H.era = (idx, era) => { audio.era(); buzz([10, 25, 16]); R.confetti(60); R.big(era.name.toUpperCase(), era.col, 'New orbit era'); banner(era.name.toUpperCase() + ' · New Orbit Era', 'spark', 1800); };
H.chal = (ch, reward) => { audio.era(); buzz([8, 20, 12]); R.confetti(35); R.big('CHALLENGE', '#ffc65c', '+' + money(reward)); };
H.addpad = (p) => { audio.pad(); R.ring(p.x, p.y, '#9fd0ff', 50); R.burst(p.x, p.y, '#9fd0ff', 14, 140); save(); };
H.buyup = () => { audio.buy(); save(); };
H.buymeta = () => { audio.buy(); save(); };
H.gate = (c) => { audio.gate(); R.burst(c.x, c.y, '#ffe08a', 6, 100, 0.4); };
H.laser = (x, y) => { audio.laser(); R.burst(x, y, '#ff4fd8', 14, 200, 0.5); R.ring(x, y, '#ff4fd8', 40); R.kick(1.5); };
H.portal = (c, x, y, k) => { if (!k) audio.portal(); R.burst(x, y, '#9fe8ff', 12, 160, 0.5); R.ring(x, y, '#9fe8ff', 36); };
H.hole = (x, y) => { audio.hole(); R.burst(x, y, '#c46bff', 30, 260, 0.9); R.ring(x, y, '#c46bff', 90); R.kick(5); };
H.holeout = (x, y) => { R.burst(x, y, '#fff', 14, 200, 0.5); };
H.flipwarn = () => { banner('Gravity flipping', 'cycle', 2200); audio.flip(); };
H.flip = (on) => { if (on) { banner('Upside down', 'cycle', 2400); R.kick(8); buzz(30); } };
H.goldspawn = () => { banner('Tap the golden token', 'spark', 2400); };
H.goldtap = (kind, x, y) => {
  audio.gold(); buzz([12, 30, 12]); R.burst(x, y, '#ffc65c', 40, 260, 0.9); R.ring(x, y, '#ffc65c', 90); R.kick(4);
  banner(kind === 'frenzy' ? 'Frenzy ×3' : kind === 'rain' ? 'Free coins' : 'Golden bonus', 'spark', 2200);
};
H.milestone = (k, gift) => { audio.goal(); buzz(20); R.confetti(50); R.big(['', '25 %', '50 %', '75 %'][k], '#ffc65c', '+' + money(gift)); R.kick(4); save(); };
H.stage = (n) => { audio.goal(); R.confetti(70); R.big('WAVE ' + (n + 1), '#ff8be8', 'goal ×4 · +3 ◆'); };
H.goal = (m) => {
  audio.goal(); buzz([20, 60, 30]); R.big('DONE', '#6cf0b4', ''); R.kick(10); R.confetti(120); save();
  if (MACHINES[m].endless) return;
  setTimeout(() => results(m), 1300);
};
H.enter = () => { R.clearFx(); R.bg = null; R.bgM = -1; theme(); };

function results(m) {
  const top = eng.w.coins.reduce((a, c) => Math.max(a, c.t), 0), last = m + 1 >= MACHINES.length;
  stage(`${emb(mIc(m), '', 'check')}<div class="st-k">${String(m + 1).padStart(2, '0')} / ${MACHINES.length}</div><div class="st-h">${MACHINES[m].name}</div>
    ${stats([['timer', fmtTime(state.mtime || 0).split(' ').slice(0, 2).join(' ')], ['coin', state.buys || 0], [coinImg(top), TIERS[top].n]])}`,
  last ? [{ ic: 'check', t: 'Next' }] : [{ ic: 'close', ghost: 1, label: 'Stay' }, { ic: 'next', t: String(m + 2).padStart(2, '0'), id: 'st-next', cb: goNext }]);
}
function goNext() {
  app.classList.add('zoomout'); sheetClose(); closeRadial();
  setTimeout(() => { insets(); eng.nextMachine(); state.mtime = 0; app.classList.remove('zoomout'); app.classList.add('zoomin'); setTimeout(() => app.classList.remove('zoomin'), 800); introStage(); save(); }, 600);
}
// Start: scéna stojí, dokud hráč neklepne
let running = false;
function startGate(extra = '') {
  running = false; save();
  const m = eng.mach, i = state.m, first = !state.seen[i]; state.seen[i] = 1;
  const p = Math.round(clamp(state.prog / eng.goal, 0, 1) * 100);
  stage(`${emb(mIc(i))}<div class="st-k">Machine ${String(i + 1).padStart(2, '0')}</div><div class="st-h">${m.name}</div>${first ? `<div class="st-p">${m.intro}</div>` : ''}${extra}${stats([['m' + i, 'Goal ' + money(eng.goal)], ['tap', p + ' %']])}`,
    [{ ic: 'play', t: 'Start', id: 'st-start', cb: () => { running = true; last = performance.now(); acc = 0; } }]);
}
const introStage = () => startGate();

// ---------- dok ----------
const ring = '<svg class="rg" viewBox="0 0 84 84"><circle class="t" cx="42" cy="42" r="40"/><circle class="p" cx="42" cy="42" r="40" pathLength="100"/></svg>';
$('#bcoin').innerHTML = ring + ic('coin') + '<b class="pc" id="pcoin"></b><i class="eta" data-l="Coin"></i>';
$('#bmerge').innerHTML = ring + ic('merge') + '<b class="pc" id="pmerge"></b><span class="tag" id="mtag"></span><i class="eta" data-l="Merge"></i>';
$('#bpad').innerHTML = ring + ic('pad') + '<b class="pc" id="ppad"></b><span class="tag" id="ptag"></span><i class="eta" data-l="Pad"></i>';
$('#btree').insertAdjacentHTML('beforeend', '<i class="eta">Tree</i>');
$('#bmenu').insertAdjacentHTML('beforeend', '<i class="eta">Menu</i>');
$('#btree').insertAdjacentHTML('afterbegin', ic('tree'));
$('#bmenu').insertAdjacentHTML('afterbegin', ic('orbit'));
$('#sh-x').innerHTML = ic('close');
function press(el, fn) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.init(); el.classList.add('press'); fn(el); });
  const up = () => el.classList.remove('press'); el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
  el.addEventListener('click', (e) => e.preventDefault());
}
function deny(el) { audio.deny(); buzz([6, 30, 6]); el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); }
press($('#bcoin'), (el) => { if (eng.addCoin()) { state.st.taps++; buzz(6); } else { deny(el); if (eng.count >= eng.cap) toast('Full · merge or raise capacity', 'cube'); } });
press($('#bmerge'), (el) => { if (!eng.mergeBest()) { deny(el); if (!eng.findPair()) toast('No pair yet', 'merge'); } });
press($('#bpad'), (el) => { if (!eng.addPad()) { deny(el); if (state.padsN >= eng.padMax) toast('All pads built', 'pad'); } else buzz(8); });
press($('#btree'), () => openSheet('up'));
press($('#bmenu'), () => toggleRadial());
$('#bnext').addEventListener('click', () => { audio.init(); goNext(); });
$('#gring').addEventListener('click', () => { audio.init(); openSheet('road'); });
$('#cv').addEventListener('pointerdown', (e) => { audio.init(); const r = $('#cv').getBoundingClientRect(); const [x, y] = R.toWorld(e.clientX - r.left, e.clientY - r.top); eng.tapGold(x, y); });
document.addEventListener('contextmenu', (e) => e.preventDefault());
['gesturestart', 'gesturechange'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault()));

// ---------- radiální menu ----------
const RAD = [
  { k: 'meta', i: 'flame' }, { k: 'col', i: 'coins' }, { k: 'road', i: 'road' }, { k: 'snd', i: 'snd' }, { k: 'set', i: 'tune' },
];
function buildRadial() {
  const r = $('#radial'); r.innerHTML = '';
  const mb = $('#bmenu').getBoundingClientRect(), dk = $('#bcoin').getBoundingClientRect(), a = app.getBoundingClientRect();
  const sx = mb.left + mb.width / 2 - a.left, sy = mb.top + mb.height / 2 - a.top;
  const cx = a.width / 2, cy = dk.top - a.top + 10, Rr = Math.min(140, a.width * 0.36);
  RAD.forEach((it, i) => {
    const ang = (198 + i * (144 / (RAD.length - 1))) * Math.PI / 180;
    const tx = cx + Math.cos(ang) * Rr, ty = cy + Math.sin(ang) * Rr * 0.92;
    const b = document.createElement('button'); b.className = 'ri'; b.dataset.k = it.k; b.setAttribute('aria-label', it.k);
    b.style.left = (sx - 28) + 'px'; b.style.top = (sy - 28) + 'px';
    b.style.setProperty('--dx', (tx - sx) + 'px'); b.style.setProperty('--dy', (ty - sy) + 'px');
    b.style.transitionDelay = (i * 0.03) + 's';
    b.innerHTML = ic(it.k === 'snd' && !audio.on ? 'mute' : it.i) + '<b></b><i class="rl">' + ({ meta: 'Smelt', col: 'Collection', road: 'Road', snd: 'Sound', set: 'Settings' })[it.k] + '</i>';
    b.onclick = (e) => { e.stopPropagation(); audio.init(); buzz(6); radialPick(it.k); };
    r.appendChild(b);
  });
  radialRefresh();
}
function radialRefresh() {
  const r = $('#radial'); if (!r.classList.contains('on')) return;
  const set = (k, txt, cls) => { const b = r.querySelector(`[data-k="${k}"]`); if (!b) return; const t = b.querySelector('b'); t.textContent = txt; t.style.display = txt ? '' : 'none'; b.className = 'ri ' + (cls || ''); };
  const metaOpen = state.best >= 2 || state.prest;
  set('meta', metaOpen ? '+' + eng.coresGain() : '', !metaOpen ? 'lk' : eng.canPrestige() ? 'hot' : '');
  set('col', eng.discN + '/' + TIERS.length);
  set('road', String(state.m + 1).padStart(2, '0'));
  set('snd', ''); set('set', '');
}
function toggleRadial() { const r = $('#radial'); if (r.classList.contains('on')) closeRadial(); else { radAt = performance.now(); buildRadial(); requestAnimationFrame(() => { r.classList.add('on'); radialRefresh(); }); } }
function closeRadial() { $('#radial').classList.remove('on'); }
let radAt = 0;
$('#radial').addEventListener('click', () => { if (performance.now() - radAt > 400) closeRadial(); });
function radialPick(k) {
  if (k === 'snd') { audio.on = !audio.on; state.set.snd = audio.on ? 1 : 0; if (audio.on) audio.coin(); toast(audio.on ? 'Sound on' : 'Sound off', audio.on ? 'snd' : 'mute'); buildRadial(); $('#radial').classList.add('on'); radialRefresh(); return; }
  closeRadial(); openSheet(k);
}

function fullscreen() {
  const el = document.documentElement, fs = document.fullscreenElement || document.webkitFullscreenElement;
  if (fs) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (req && !isIOS) { try { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(iosHint); } catch (e) { iosHint(); } return; }
  iosHint();
}
function iosHint() {
  if (standalone) { toast('Already fullscreen', 'full'); return; }
  stage(`${emb('full')}<div class="st-h">Home screen</div><div class="eq"><div class="q">${ic('next')}</div><i>Share</i><i>→</i><i>Add to Home Screen</i></div><div class="st-p">Launch Cinkot from the icon: no browser bars, works offline.</div>`, [{ ic: 'check', t: 'OK' }], { tapClose: 1 });
}

// ---------- sheet s gestem ----------
let sheetKind = null, sel = null;
const sheetEl = $('#sheet'), shEl = sheetEl.querySelector('.sh');
function sheetClose() { sheetKind = null; sel = null; sheetEl.classList.add('off'); sheetEl.setAttribute('aria-hidden', 'true'); shEl.style.transform = ''; }
let openedAt = 0;
sheetEl.querySelector('.scrim').addEventListener('click', () => { if (performance.now() - openedAt > 400) sheetClose(); });
$('#sh-x').addEventListener('click', sheetClose);
(() => { // tažení dolů zavře
  let y0 = null, dy = 0;
  const start = (e) => { y0 = e.clientY; dy = 0; shEl.classList.add('drag'); };
  for (const el of [shEl.querySelector('.grab'), shEl.querySelector('.shh')]) el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; start(e); el.setPointerCapture(e.pointerId); });
  addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); shEl.style.transform = `translateY(${dy}px)`; });
  addEventListener('pointerup', () => { if (y0 === null) return; y0 = null; shEl.classList.remove('drag'); if (dy > 90) sheetClose(); else shEl.style.transform = ''; });
})();
function openSheet(k) {
  if (k === 'meta' && state.best < 2 && !state.prest) { toast('Unlocks at machine 03', 'lock'); return; }
  if (k === 'up' && state.tut === 3) state.tut = 4;
  openedAt = performance.now(); sheetKind = k; sel = null; sheetEl.classList.remove('off'); sheetEl.setAttribute('aria-hidden', 'false'); buzz(5); sheetBuild();
}
function sheetBuild() {
  const k = sheetKind, b = $('#sh-b'); if (!k) return;
  b.className = ''; b.scrollTop = 0;
  if (k === 'up' || k === 'meta') { b.className = 'tv'; buildTree(k); }
  else if (k === 'col') {
    const d = eng.discN;
    let h = `<div class="kpis"><div class="kpi">${ic('coins')}<b>${d}/${TIERS.length}</b></div><div class="kpi">${ic('mult')}<b>+${d * 2} %</b></div><div class="kpi">${ic('merge')}<b>${fmt(state.st.merges)}</b></div></div><div class="coll">`;
    TIERS.forEach((t, i) => { const kn = state.disc[i]; h += `<div class="cc ${kn ? '' : 'unk'}"><canvas data-t="${i}" width="128" height="128"></canvas><b>${kn ? t.n : '?'}</b><span>×${fmt(Math.pow(3, i))}</span></div>`; });
    b.innerHTML = h + '</div>';
    b.querySelectorAll('canvas[data-t]').forEach((c) => drawCoinSprite(c.getContext('2d'), +c.dataset.t, 64, 64, 50));
  } else if (k === 'road') {
    let h = '<div class="road">';
    MACHINES.forEach((m, i) => {
      const kn = i <= state.best, cur = i === state.m, dn = state.done[i];
      h += `<div class="rn ${cur ? 'cur' : ''} ${dn ? 'done' : ''} ${kn ? '' : 'lk'}" style="--c:${m.accent}"><div class="rh">${ic(kn ? mIc(i) : 'lock')}</div><div class="rt"><b>${kn ? m.name : '· · ·'}</b><span>${dn ? ic('check') + 'done' : cur ? ic('tap') + Math.round(clamp(state.prog / eng.goal, 0, 1) * 100) + ' %' : ''}</span></div><div class="nn">${String(i + 1).padStart(2, '0')}</div></div>`;
    });
    b.innerHTML = h + '</div>';
  } else if (k === 'set') {
    b.innerHTML = `<div class="tiles">
      <button class="tile ${audio.on ? 'on' : ''}" data-s="snd">${ic(audio.on ? 'snd' : 'mute')}<b>Sound</b><i class="sw"></i></button>
      <button class="tile ${R.shakeOn ? 'on' : ''}" data-s="shake">${ic('buzz')}<b>Haptics</b><i class="sw"></i></button>
      <button class="tile" data-s="full">${ic('full')}<b>Fullscreen</b></button>
      <button class="tile" data-s="hint">${ic('next')}<b>Home screen</b></button>
      <button class="tile warn" data-s="reset"><i class="fill"></i>${ic('trash')}<b>Hold = reset</b></button>
    </div><div class="rstats"><div class="rs">${ic('merge')}<b>${state.st.merges || 0}</b><i>Merges</i></div><div class="rs">${ic('combo')}<b>${state.st.bestCombo || 0}×</b><i>Best Combo</i></div><div class="rs">${ic('ring')}<b>${state.st.rings || 0}</b><i>Rings</i></div><div class="rs">${ic('gcoin')}<b>${state.chalDone || 0}</b><i>Challenges</i></div></div><div class="ver">Cinkot 6.3 · works offline · saved in your browser</div>`;
  }
  sheetTitle();
}
function sheetTitle() {
  const k = sheetKind; if (!k) return;
  const t = $('#sh-t');
  const html = k === 'up' ? ic('tree') + `<span class="num">${money(state.cash)}</span>` : k === 'meta' ? ic('core') + `<span class="num">${fmt(state.cores)}</span><small>+${(state.life * 1).toFixed(0)} %</small>` : k === 'col' ? ic('coins') + 'Collection' : k === 'road' ? ic('road') + 'Road' : ic('tune') + 'Settings';
  if (t.dataset.h !== html) { t.dataset.h = html; t.innerHTML = html; }
}
$('#sh-b').addEventListener('click', (e) => {
  const t = e.target.closest('[data-s]'); if (!t) return; audio.init(); buzz(6);
  const s = t.dataset.s;
  if (s === 'snd') { audio.on = !audio.on; state.set.snd = audio.on ? 1 : 0; if (audio.on) audio.coin(); sheetBuild(); }
  else if (s === 'shake') { R.shakeOn = !R.shakeOn; state.set.shake = R.shakeOn ? 1 : 0; sheetBuild(); }
  else if (s === 'full') fullscreen();
  else if (s === 'hint') iosHint();
});
(() => { // podržení = smazat
  let tm = 0;
  $('#sh-b').addEventListener('pointerdown', (e) => {
    const t = e.target.closest('[data-s="reset"]'); if (!t) return;
    t.classList.add('holding'); buzz(10);
    tm = setTimeout(() => { buzz([30, 50, 30]); try { localStorage.removeItem(SAVE_KEY); } catch (er) { /**/ } location.reload(); }, 1250);
    const stop = () => { clearTimeout(tm); t.classList.remove('holding'); removeEventListener('pointerup', stop); };
    addEventListener('pointerup', stop); t.addEventListener('pointerleave', stop, { once: true });
  });
})();

// ---------- strom (graf uzlů, pan/zoom) ----------
const HEX = (r) => { let d = ''; for (let k = 0; k < 6; k++) { const a = (-90 + 60 * k) * Math.PI / 180; d += (k ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } return d + 'Z'; };
let tv = null; // {kind, nodes, pos, x, y, k, w, h}
function nodeList(kind) { return kind === 'up' ? UPS : META; }
function nodeIcon(kind, n) { return kind === 'up' ? UPI[n.id] : MTI[n.id]; }
function layoutTree(nodes) {
  const pos = {}, RS = 104;
  for (const n of nodes) pos[n.id] = [(n.col - 1) * (102 + n.row * 10), -(n.row + 1) * RS];
  pos._root = [0, 66];
  return pos;
}
function edgePath(a, b) { const my = (a[1] + b[1]) / 2; return `M${a[0]} ${a[1]}C${a[0]} ${my} ${b[0]} ${my} ${b[0]} ${b[1]}`; }
function buildTree(kind) {
  const nodes = nodeList(kind), pos = layoutTree(nodes), b = $('#sh-b');
  let edges = '', nds = '';
  for (const n of nodes) {
    const from = n.req ? pos[n.req] : pos._root;
    edges += `<path class="ed b${n.col}" data-e="${n.id}" d="${edgePath(from, pos[n.id])}"/>`;
    const [x, y] = pos[n.id];
    nds += `<g class="nd b${n.col}" data-n="${n.id}" transform="translate(${x} ${y})"><circle r="50" fill="transparent"/><path class="gl" d="${HEX(44)}"/><path class="sr" d="${HEX(41)}"/><path class="hx" d="${HEX(33)}"/><path class="hl" d="${HEX(37)}" pathLength="100"/><path class="hp" d="${HEX(37)}" pathLength="100"/><use class="ni" href="#i-${nodeIcon(kind, n)}" x="-14" y="-17" width="28" height="28"/><text class="nl" y="22"></text><text class="nc" y="58"></text></g>`;
  }
  const RS = 104, topY = -(Math.max(...nodes.map((n) => n.row)) + 1) * RS - 68;
  let heads = ''; BRANCHES.forEach((br, c) => { const x = (c - 1) * 152; heads += `<g class="bh b${c}" transform="translate(${x} ${topY})"><use href="#i-${br.ico}" x="-11" y="-30" width="22" height="22"/><text y="6">${br.name}</text></g>`; });
  const [rx, ry] = pos._root;
  const root = `<g class="nd root" data-n="_root" transform="translate(${rx} ${ry})"><circle r="56" fill="transparent"/><path class="hx" d="${HEX(42)}"/><use class="ni" href="#i-${kind === 'up' ? mIc(state.m) : 'flame'}" x="-18" y="-18" width="36" height="36"/><text y="66"></text></g>`;
  let dots = ''; for (let gx = -420; gx <= 420; gx += 42) for (let gy = -720; gy <= 200; gy += 42) dots += `<circle class="bgdot" cx="${gx}" cy="${gy}" r="1.2"/>`;
  b.innerHTML = `<div class="tvw" id="tvw"><svg id="tsvg"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc2)"/></linearGradient></defs><g id="tg">${dots}${edges}${heads}${root}${nds}</g></svg></div><div class="card" id="card"></div>`;
  // velikost pohledu
  const vw = b.clientWidth, vh = b.clientHeight;
  const xs = Object.values(pos).map((p) => p[0]), ys = Object.values(pos).map((p) => p[1]).concat([topY - 20]);
  const bw = Math.max(...xs) - Math.min(...xs) + 130, bh = Math.max(...ys) - Math.min(...ys) + 170;
  const k = clamp(Math.min(vw / bw, (vh - 155) / bh), 0.50, 1.12);
  const cxw = (Math.max(...xs) + Math.min(...xs)) / 2, cyw = (Math.max(...ys) + Math.min(...ys)) / 2;
  tv = { kind, nodes, pos, k, x: vw / 2 - cxw * k, y: (vh - 155) / 2 - cyw * k + 4, k0: k };
  applyTv(); treeRefresh(); bindTree();
}
function applyTv() { const g = $('#tg'); if (g && tv) g.setAttribute('transform', `translate(${tv.x.toFixed(1)} ${tv.y.toFixed(1)}) scale(${tv.k.toFixed(3)})`); }
function nodeInfo(kind, n) {
  if (kind === 'up') {
    const l = eng.ul(n.id), st = eng.upState(n.id), c = eng.upCost(n.id);
    return { l, st, cost: c, price: money(c), chip: st === 'max' ? 'MAX' : st === 'mach' ? 'machine ' + String(n.unlock + 1).padStart(2, '0') : st === 'lock' ? '' : money(c), lockWhy: st === 'mach' ? 'mach' : st === 'lock' ? 'req' : '' };
  }
  const l = eng.ml(n.id), s0 = eng.metaCan(n.id), st = s0 === 'best' ? 'lock' : s0, c = eng.metaCostOf(n.id);
  return { l, st, cost: c, price: c + ' ◆', chip: st === 'max' ? 'MAX' : s0 === 'best' ? 'go further' : st === 'lock' ? '' : c + ' ◆', lockWhy: s0 === 'best' ? 'best' : st === 'lock' ? 'req' : '' };
}
function treeRefresh() {
  if (!tv || !(sheetKind === 'up' || sheetKind === 'meta')) return;
  const kind = tv.kind, b = $('#sh-b');
  for (const n of tv.nodes) {
    const el = b.querySelector(`[data-n="${n.id}"]`); if (!el) continue; const I = nodeInfo(kind, n);
    const cls = 'nd b' + n.col + ' ' + (I.st === 'mach' || I.st === 'lock' ? 'lock' : I.st) + (I.l > 0 && I.st !== 'max' ? ' own' : '') + (sel === n.id ? ' sel' : '') + (el.classList.contains('pop') ? ' pop' : '') + (el.classList.contains('hold') ? ' hold' : '');
    if (el.getAttribute('class') !== cls) el.setAttribute('class', cls);
    const hl = el.querySelector('.hl'); hl.style.strokeDasharray = `${(I.l / n.max * 100).toFixed(1)} 100`; hl.style.opacity = I.l ? 1 : 0;
    const lock = I.st === 'mach' || I.st === 'lock';
    const ni = el.querySelector('.ni'), want = '#i-' + (lock ? 'lock' : nodeIcon(kind, n)); if (ni.getAttribute('href') !== want) ni.setAttribute('href', want);
    el.querySelector('.nl').textContent = lock ? '' : I.l + '/' + n.max;
    el.querySelector('.nc').textContent = I.chip;
    const ed = b.querySelector(`[data-e="${n.id}"]`); if (ed) ed.setAttribute('class', 'ed b' + n.col + (I.l > 0 ? ' on' : !lock ? (I.st === 'ok' ? ' flow' : ' on') : ''));
  }
  const root = b.querySelector('.root');
  if (root) {
    if (kind === 'up') root.querySelector('text').textContent = money(state.cash);
    else { const can = eng.canPrestige(); root.setAttribute('class', 'nd root' + (can ? '' : ' off')); root.querySelector('text').textContent = state.best < 3 ? '04' : '+' + eng.coresGain() + ' ◆'; }
  }
  cardRefresh();
  sheetTitle();
}
function cardRefresh() {
  const c = $('#card'); if (!c) return;
  if (!sel) { c.classList.remove('on'); return; }
  const kind = tv.kind;
  if (sel === '_root') {
    if (kind === 'up') { c.classList.remove('on'); return; }
    const can = eng.canPrestige(), g = eng.coresGain();
    const key = 'root' + can + g;
    if (c.dataset.key !== key) {
      c.dataset.key = key;
      c.innerHTML = `<div class="cg">${ic('flame')}</div><div><div class="cn">Smelt</div><div class="cd">New run: cores, tree and collection stay. Goals ×${state.prest + 2}.</div><div class="cv">${ic('core')}<em>+${g}</em></div></div><button class="cta ${can ? 'gold' : 'off'}" id="cbuy">${ic(can ? 'flame' : 'lock')}<span>${can ? '+' + g : state.best < 3 ? '04' : '5 ◆'}</span></button>`;
    }
    c.classList.add('on'); return;
  }
  const n = tv.nodes.find((q) => q.id === sel), I = nodeInfo(kind, n), nx = I.l < n.max ? n.v(I.l + 1) : null;
  const key = sel + I.st + I.l + I.price;
  if (c.dataset.key !== key) {
    c.dataset.key = key;
    const lock = I.st === 'mach' || I.st === 'lock';
    const btn = I.st === 'max' ? `${ic('check')}<span>MAX</span>` : lock ? `${ic('lock')}<span>${I.lockWhy === 'mach' ? String(n.unlock + 1).padStart(2, '0') : I.lockWhy === 'best' ? (I.l + 2 + '').padStart(2, '0') : ''}</span>` : `${ic('plus')}<span>${I.price}</span>`;
    c.innerHTML = `<div class="cg">${ic(nodeIcon(kind, n))}</div><div><div class="cn">${n.name}</div><div class="cd">${n.d}</div><div class="cv"><span>${n.v(I.l)}</span>${nx ? ic('next') + '<em>' + nx + '</em>' : ''}</div></div><button class="cta ${kind === 'meta' ? 'gold' : ''} ${I.st === 'ok' ? '' : 'off'}" id="cbuy">${btn}</button>`;
  } else { const bb = $('#cbuy'); if (bb) bb.classList.toggle('off', I.st !== 'ok'); }
  c.classList.add('on');
}
function buyNode(id) {
  if (!tv) return false;
  if (id === '_root') { if (tv.kind === 'meta') prestigeAsk(); return false; }
  const ok = tv.kind === 'up' ? eng.buyUp(id) : eng.buyMeta(id);
  const el = $(`#sh-b [data-n="${id}"]`);
  if (!ok) { audio.deny(); buzz([6, 30, 6]); const c = $('#cbuy'); if (c) { c.classList.remove('deny'); void c.offsetWidth; } return false; }
  buzz(12); if (el) { el.classList.remove('pop'); void el.getBoundingClientRect(); el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 460); }
  const [x, y] = tv.pos[id]; treeBurst(x, y); treeRefresh(); return true;
}
function treeBurst(x, y) {
  const g = $('#tg'); if (!g) return;
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'path'); c.setAttribute('d', HEX(36)); c.setAttribute('transform', `translate(${x} ${y})`); c.setAttribute('fill', 'none'); c.setAttribute('stroke', 'var(--mint)'); c.setAttribute('stroke-width', '3');
  g.appendChild(c); c.animate([{ transform: `translate(${x}px,${y}px) scale(1)`, opacity: 1 }, { transform: `translate(${x}px,${y}px) scale(1.9)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => c.remove();
}
function bindTree() {
  const w = $('#tvw'); const pts = new Map(); let moved = 0, pinch = null, holdT = 0, holdId = null, start = null;
  const nodeAt = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); const g = el && el.closest && el.closest('[data-n]'); return g ? g.dataset.n : null; };
  const cancelHold = () => { clearTimeout(holdT); if (holdId) { const el = $(`#sh-b [data-n="${holdId}"]`); if (el) el.classList.remove('hold'); } holdId = null; };
  w.addEventListener('pointerdown', (e) => {
    w.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) {
      moved = 0; start = { x: tv.x, y: tv.y, px: e.clientX, py: e.clientY };
      const id = nodeAt(e);
      if (id && id !== '_root') { holdId = id; const el = $(`#sh-b [data-n="${id}"]`); holdT = setTimeout(() => { if (moved < 8) { sel = id; buyNode(id); holdId = 'done'; } }, 480); if (el && nodeInfo(tv.kind, tv.nodes.find((q) => q.id === id)).st === 'ok') el.classList.add('hold'); }
    } else if (pts.size === 2) { cancelHold(); const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: tv.k, x: tv.x, y: tv.y, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; moved = 99; }
  });
  w.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    const r = w.getBoundingClientRect();
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), nk = clamp(pinch.k * d / pinch.d, 0.45, 2.2);
      const mx = pinch.mx - r.left, my = pinch.my - r.top; tv.x = mx - (mx - pinch.x) * nk / pinch.k; tv.y = my - (my - pinch.y) * nk / pinch.k; tv.k = nk; applyTv();
    } else if (pts.size === 1 && start) {
      const dx = e.clientX - start.px, dy = e.clientY - start.py; moved = Math.max(moved, Math.hypot(dx, dy));
      if (moved > 8) { cancelHold(); tv.x = start.x + dx; tv.y = start.y + dy; applyTv(); }
    }
  });
  const end = (e) => {
    if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
    if (pts.size === 0) {
      const wasHold = holdId === 'done'; cancelHold(); pinch = null;
      if (moved < 8 && !wasHold) {
        const id = nodeAt(e); audio.init();
        if (!id) { sel = null; treeRefresh(); return; }
        if (sel === id && id !== '_root') buyNode(id);
        else if (sel === id && id === '_root') prestigeAsk();
        else { sel = id; buzz(5); audio.tone(720, 0.05, 'sine', 0.05); treeRefresh(); }
      }
      start = null;
    }
  };
  w.addEventListener('pointerup', end); w.addEventListener('pointercancel', end);
  w.addEventListener('wheel', (e) => { e.preventDefault(); const r = w.getBoundingClientRect(), nk = clamp(tv.k * (e.deltaY < 0 ? 1.1 : 0.9), 0.45, 2.2), mx = e.clientX - r.left, my = e.clientY - r.top; tv.x = mx - (mx - tv.x) * nk / tv.k; tv.y = my - (my - tv.y) * nk / tv.k; tv.k = nk; applyTv(); }, { passive: false });
  $('#card').addEventListener('click', (e) => { const b = e.target.closest('#cbuy'); if (b && sel) { audio.init(); if (sel === '_root') prestigeAsk(); else buyNode(sel); } });
}
function prestigeAsk() {
  if (!eng.canPrestige()) { audio.deny(); toast(state.best < 3 ? 'From machine 04' : 'Need at least 5 ◆', 'lock'); return; }
  const g = eng.coresGain(), sm = Math.min(eng.ml('skip'), state.best);
  stage(`${emb('flame', 'gold')}<div class="st-h">Smelt</div><div class="st-big">+${g} ◆</div>${stats([[mIc(sm), String(sm + 1).padStart(2, '0')], ['timer', '×' + (state.prest + 2)], ['coins', eng.discN]])}<div class="st-p">Coins, pads and upgrades reset. Cores, tree and collection stay.</div>`,
    [{ ic: 'close', ghost: 1, label: 'Back' }, { ic: 'flame', t: 'Smelt', id: 'st-pres', cb: () => { const gg = eng.prestige(); state.mtime = 0; save(); R.big('SMELTED', '#ffc65c', '+' + gg + ' ◆'); R.confetti(100); audio.goal(); buzz([30, 60, 30]); if (sheetKind) sheetBuild(); introStage(); } }]);
}

// ---------- onboarding (coach) ----------
const coach = $('#coach'), spot = $('#spot'), bub = $('#bubble');
let coachKey = '';
function showCoach(text, target, icon = 'tap') {
  if (!text || stageOpen || sheetKind) { coach.classList.add('off'); document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse')); coachKey = ''; return; }
  coach.classList.remove('off');
  const a = app.getBoundingClientRect();
  document.querySelectorAll('.pulse').forEach((e) => { if (e !== target) e.classList.remove('pulse'); });
  const key = text + (target ? target.id : '');
  if (key !== coachKey) { coachKey = key; bub.innerHTML = ic(icon) + '<span>' + text + '</span>'; }
  if (target) {
    target.classList.add('pulse'); const r = target.getBoundingClientRect(), pad = 8;
    spot.className = ''; Object.assign(spot.style, { left: (r.left - a.left - pad) + 'px', top: (r.top - a.top - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
    const bw = bub.offsetWidth, cx = clamp(r.left - a.left + r.width / 2, bw / 2 + 12, a.width - bw / 2 - 12);
    bub.style.left = cx + 'px'; bub.style.top = (r.top - a.top - pad - bub.offsetHeight - 18) + 'px';
  } else {
    spot.className = 'none'; Object.assign(spot.style, { left: '50%', top: '50%', width: '0px', height: '0px' });
    const d = $('#bcoin').getBoundingClientRect();
    bub.style.left = (a.width / 2) + 'px'; bub.style.top = (d.top - a.top - bub.offsetHeight - 30) + 'px';
  }
}
let tutT = 0;
function tutorial(dt) {
  const s = state;
  if (s.m > 0 && s.tut < 5) s.tut = 5;
  if (s.tut >= 5) { if (coachKey) showCoach(null); return; }
  if (s.tut === 0) { if (s.bought >= 1) s.tut = 1; else return showCoach('Add a coin', $('#bcoin'), 'coin'); }
  if (s.tut === 1) {
    if (s.merged >= 1) { s.tut = 2; tutT = 0; }
    else if (eng.findPair()) return showCoach('Merge a pair · ×3', $('#bmerge'), 'merge');
    else return showCoach('One more', eng.canAddCoin() ? $('#bcoin') : null, 'coin');
  }
  if (s.tut === 2) {
    if (s.padsN >= 1) { s.tut = 3; tutT = 0; }
    else if (state.cash >= eng.padCost()) return showCoach('Pad · more bounces', $('#bpad'), 'pad');
    else { tutT += dt; return showCoach(tutT < 7 ? 'Watch them clink' : null, null, 'tap'); }
  }
  if (s.tut === 3) {
    tutT += dt;
    if (UPS.some((u) => eng.upState(u.id) === 'ok')) return showCoach('Upgrade tree', $('#btree'), 'tree');
    return showCoach(tutT < 6 ? 'Save up for bigger buys' : null, null, 'timer');
  }
  if (s.tut === 4) s.tut = 5;
  showCoach(null);
}

// ---------- HUD ----------
let hudT = 0, dispCash = state.cash, lastCashTxt = '';
const ticks = $('#gticks');
ticks.innerHTML = [1, 2, 3].map((k) => { const a = k / 4 * Math.PI * 2; return `<circle data-k="${k}" cx="${36 + Math.cos(a) * 30}" cy="${36 + Math.sin(a) * 30}" r="4"/>`; }).join('');
function setOrb(el, pcId, cost, ok, state2, rec) {
  el.classList.toggle('off', !ok); el.classList.toggle('can', ok && !rec); el.classList.toggle('ready', ok && rec);
  const p = isFinite(cost) && cost > 0 ? clamp(state.cash / cost, 0, 1) : 0;
  el.querySelector('.rg .p').style.strokeDasharray = `${(p * 100).toFixed(1)} 100`;
  const pc = $(pcId); const t = state2 || (isFinite(cost) ? money(cost) : '—');
  if (pc.dataset.t !== t) { pc.dataset.t = t; pc.textContent = t; }
  const et = el.querySelector('.eta'); let e = '';
  if (!ok && !state2 && isFinite(cost)) { const s = eng.eta(cost); if (s > 0 && s < 3600) e = s < 60 ? Math.ceil(s) + 's' : Math.ceil(s / 60) + 'm'; }
  const lt = et.dataset.l + (e ? ' · ' + e : ''); if (et.textContent !== lt) et.textContent = lt;
}
function hud(dt) {
  const s = state, m = eng.mach;
  dispCash += (s.cash - dispCash) * Math.min(1, dt * 9); if (Math.abs(s.cash - dispCash) < 0.5) dispCash = s.cash;
  const ct = fmt(dispCash); if (ct !== lastCashTxt) { lastCashTxt = ct; $('#cash').innerHTML = '<span class="cur">$</span>' + ct; }
  hudT -= dt; if (hudT > 0) return; hudT = 0.12;
  $('#rate').innerHTML = '<i class="dot"></i>+' + money(s.rate) + '/s';
  const er = ERAS[s.era || 0];
  const ee = $('#era'); if (ee) { const eh = `<i style="background:${er.col};box-shadow:0 0 8px ${er.col}"></i>${er.name}`; if (ee.dataset.h !== eh) { ee.dataset.h = eh; ee.innerHTML = eh; } }
  // Orbital Challenge pill
  const ch = eng.challenge, ci = $('#ch-ic'), ct2 = $('#ch-t'), cp = $('#ch-p'), cf = $('#ch-f');
  if (ci && ct2 && cp && cf) {
    if (ci.dataset.k !== ch.ico) { ci.dataset.k = ch.ico; ci.innerHTML = ic(ch.ico); }
    if (ct2.textContent !== ch.label) ct2.textContent = ch.label;
    const pt = ch.prog + '/' + ch.goal; if (cp.textContent !== pt) cp.textContent = pt;
    cf.style.width = (clamp(ch.prog / Math.max(1, ch.goal), 0, 1) * 100).toFixed(1) + '%';
  }
  // Rezonance orb
  const rb = $('#bres'), rp = $('#rprog'), rt = $('#restxt');
  if (rb && rp && rt) {
    const active = eng.resT > 0, ready = eng.canResonance(), pct = active ? (eng.resT / eng.resDur) * 100 : (s.resCharge || 0);
    rb.classList.toggle('ready', ready); rb.classList.toggle('active', active);
    rp.style.strokeDasharray = `${clamp(pct, 0, 100).toFixed(1)} 100`;
    const rtxt = active ? eng.resT.toFixed(1) + ' s' : ready ? 'Resonance!' : Math.floor(pct) + ' %';
    if (rt.textContent !== rtxt) rt.textContent = rtxt;
  }
  const goal = eng.goal, p = clamp(s.prog / goal, 0, 1), done = s.done[s.m], endless = m.endless;
  $('#gprog').style.strokeDasharray = `${(p * 100).toFixed(1)} 100`;
  $('#goaltxt').textContent = endless ? `Wave ${s.stage + 1} · ${money(goal)}` : done ? 'Done ✓' : 'Goal ' + money(goal);
  ticks.querySelectorAll('circle').forEach((g) => { g.classList.toggle('got', s.ms >= +g.dataset.k); g.style.display = endless ? 'none' : ''; });
  const nb = $('#bnext'), showN = done && !endless && s.m + 1 < MACHINES.length && !stageOpen;
  nb.classList.toggle('off', !showN);
  if (showN) { const h = ic('next') + `<b>${String(s.m + 2).padStart(2, '0')}</b>` + ic(mIc(s.m + 1)); if (nb.dataset.h !== h) { nb.dataset.h = h; nb.innerHTML = h; } }
  const cc = eng.coinCost(), full = eng.count >= eng.cap, okc = !full && s.cash >= cc;
  const pair = eng.findPair(), mc = pair ? eng.mergeCostT(pair[2]) : Infinity, okm = !!pair && s.cash >= mc;
  const pmax = s.padsN >= eng.padMax, pc = eng.padCost(), okp = !pmax && s.cash >= pc;
  const rec = okm ? 'm' : okp ? 'p' : okc ? 'c' : '';
  setOrb($('#bcoin'), '#pcoin', cc, okc, full ? 'MAX' : null, rec === 'c');
  setOrb($('#bmerge'), '#pmerge', mc, okm, null, rec === 'm');
  const mt = $('#mtag'), mtt = pair ? '×3' : ''; if (mt.textContent !== mtt) mt.textContent = mtt; mt.style.display = pair ? '' : 'none';
  setOrb($('#bpad'), '#ppad', pc, okp, pmax ? 'MAX' : null, rec === 'p');
  const pt = $('#ptag'), ptt = s.padsN + '/' + eng.padMax; if (pt.textContent !== ptt) pt.textContent = ptt;
  if (eng.resT > 0) banner('Resonance ×' + eng.resMul.toFixed(1) + ' · ' + Math.ceil(eng.resT) + ' s', 'res', 350);
  else if (eng.frenzy > 0) banner('Frenzy ×3 · ' + Math.ceil(eng.frenzy) + 's', 'spark', 400);
  const anyUp = UPS.some((u) => eng.upState(u.id) === 'ok');
  $('#btree').classList.toggle('dot', anyUp);
  $('#bmenu').classList.toggle('dot', eng.canPrestige() || (state.prest > 0 && META.some((n) => eng.metaCan(n.id) === 'ok')));
  if (sheetKind === 'up' || sheetKind === 'meta') treeRefresh();
  radialRefresh();
}

// ---------- smyčka ----------
let last = performance.now(), acc = 0, lastActive = Date.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; lastActive = Date.now();
  hitsFrame = 0;
  if (running) { acc += dt; let n = 0; while (acc >= DT && n < 6) { eng.step(DT); acc -= DT; n++; } if (n >= 6) acc = 0; state.mtime = (state.mtime || 0) + dt; }
  R.draw(dt); hud(dt); tutorial(dt);
}
function resize() { insets(); R.resize(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', resize);

// ---------- bez offline výdělku: při odchodu se hra zastaví ----------
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); running = false; } else { last = performance.now(); acc = 0; if (!stageOpen || $('#st-start')) startGate(); } });
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// ---------- start ----------
$('#bres').onclick = () => {
  audio.init();
  if (!running) return;
  if (eng.activateResonance()) return;
  if (eng.resT > 0) toast('Resonance on — merge for a bonus!', 'res');
  else toast('Resonance ' + Math.floor(state.resCharge || 0) + '% · charged by bounces, rings and merges', 'res');
};
theme(); resize();
if (state._migrated) {
  delete state._migrated; save();
  startGate(`${stats([['coins', eng.discN + '/' + TIERS.length], ['core', '+' + state.cores]])}<div class="st-p">New economy, machines restart. Your collection stays and you got cores.</div>`);
} else if (state.fresh) {
  state.fresh = 0;
  startGate(`<div class="eq"><div class="q">${ic('coin')}</div><i>→</i><div class="q">${ic('hit')}</div><i>→</i><b>$</b></div><div class="eq"><div class="q">${ic('merge')}</div><b>×3</b><i>·</i><div class="q">${ic('pad')}</div><b>↑</b></div><div class="st-p">Every hit pays. Watch, save, buy smart.</div>${isIOS && !standalone ? `<div class="st-p">Fullscreen: Share → Add to Home Screen</div>` : ''}`);
} else if (state._refund) {
  const r = state._refund; delete state._refund;
  startGate(`<div class="st-p">Auto-merge, auto-coins and offline earnings are gone. The tree has 3 branches and bounciness starts from zero.</div>${r.cash || r.cores ? stats([['coin', '+' + money(r.cash)], ['core', '+' + r.cores]]) : ''}`);
} else startGate();
requestAnimationFrame(frame);
window.__cinkot = { eng, R, state, audio, save, openSheet, sheetClose, goNext, closeStage, results, prestigeAsk, startGate, get running() { return running; } };
