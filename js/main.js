// Cinkot v2 – UI, smyčka, stromy vylepšení
import { TIERS, MACHINES, UPS, META, fmt, fmtTime } from './data.js';
import { Engine, loadState, DT, SAVE_KEY } from './engine.js';
import { Renderer, drawCoinSprite } from './render.js';
import { audio } from './audio.js';

const $ = (q) => document.querySelector(q);
const app = $('#app');
const state = loadState((() => { try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; } })());
const R = new Renderer($('#cv'), null);
function insets() {
  const a = app.getBoundingClientRect(), h = $('#hud').getBoundingClientRect(), b = $('#bar').getBoundingClientRect();
  R.insT = h.bottom - a.top + 20; R.insB = a.bottom - b.top + 4;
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

// ---------- ukládání ----------
let saveFail = false;
function save() { try { localStorage.setItem(SAVE_KEY, eng.snapshot()); } catch (e) { if (!saveFail) { saveFail = true; toast('Ukládání je v tomhle prohlížeči vypnuté'); } } }
setInterval(save, 4000);
addEventListener('pagehide', save);

// ---------- toast / modal / banner ----------
let toastT = 0, modalOpen = false, banT = 0;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2300); }
function modal(html, btns) {
  $('#md-b').innerHTML = html; const bx = $('#md-btns'); bx.innerHTML = '';
  for (const b of btns) { const el = document.createElement('button'); el.textContent = b.t; if (b.pri) el.className = 'pri'; el.onclick = () => { closeModal(); audio.init(); if (b.cb) b.cb(); }; bx.appendChild(el); }
  $('#modal').classList.remove('hidden'); modalOpen = true;
}
function closeModal() { $('#modal').classList.add('hidden'); modalOpen = false; }
function banner(t, cls, ms) { const b = $('#banner'); b.textContent = t; b.className = cls || ''; clearTimeout(banT); banT = setTimeout(() => { b.textContent = ''; }, ms); }

// ---------- barvy stroje ----------
function theme() {
  const m = eng.mach; app.style.setProperty('--acc', m.accent);
  const n = parseInt(m.accent.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  app.style.setProperty('--acc2', `rgb(${255 - r * 0.3 | 0},${g * 0.6 | 0},${Math.min(255, b + 80)})`);
  document.body.style.setProperty('--acc', m.accent);
}

// ---------- hooky z enginu ----------
const H = eng.h;
const popCol = (kind, c, crit) => crit ? '#ffe34a' : kind === 'pad' ? '#8fdcff' : kind === 'laser' ? '#ff7be5' : kind === 'hole' ? '#e0a6ff' : kind === 'gold' ? '#ffd04a' : (c && c.mu > 1.01) ? '#ffe27a' : '#5cff8a';
let hitsFrame = 0, lastAutoSnd = 0;
H.hit = (x, y, v, kind, c, crit) => {
  const t = c ? c.t : 5; hitsFrame++;
  audio.hit(t, kind);
  if (hitsFrame < 30) R.burst(x, y, c ? TIERS[c.t].c2 : '#fff', 2 + (kind === 'pad' ? 2 : 0) + (crit ? 8 : 0), 120 + t * 6, 0.45);
  R.refV = Math.max(R.refV * 0.9995, v);
  const big = Math.log10(1 + v / (eng.sc * 0.3));
  if (crit) { R.popBudget++; R.pop(x, y - 8, 'KRIT! +' + money(v), 16, '#ffe34a'); R.kick(2); }
  else if (v >= R.refV * 0.05) R.pop(x, y, '+' + money(v), clamp(10 + 2 * big, 10, 20), popCol(kind, c));
  if (kind === 'pad') R.kick(0.4);
};
H.merge = (c, t, combo, isNew, manual) => {
  const T = TIERS[t];
  if (!manual && !isNew) { R.burst(c.x, c.y, T.c2, 12, 160, 0.5); R.ring(c.x, c.y, T.c2, 34); if (performance.now() - lastAutoSnd > 250) { lastAutoSnd = performance.now(); audio.merge(t, 0); } return; }
  audio.merge(t, combo); R.burst(c.x, c.y, T.c2, 26 + t * 2, 220, 0.8); R.burst(c.x, c.y, '#fff', 8, 120, 0.5); R.ring(c.x, c.y, T.c2, 60 + t * 4); R.kick(3 + t * 0.8);
  if (isNew) { audio.disc(); R.big(T.n.toUpperCase() + '!', T.c2, '✨ nová mince · +2 % navždy'); R.ring(c.x, c.y, '#fff', 120); R.kick(8); R.confetti(40); save(); }
  else R.big(T.n.toUpperCase() + '!', T.c2, combo > 1 ? 'kombo ×' + combo : '');
};
H.addcoin = () => audio.coin();
H.addpad = (p) => { audio.pad(); R.ring(p.x, p.y, '#59a9ff', 50); R.burst(p.x, p.y, '#59a9ff', 14, 140); save(); };
H.buyup = () => { audio.buy(); save(); };
H.buymeta = () => { audio.buy(); save(); };
H.gate = (c) => { audio.gate(); R.burst(c.x, c.y, '#ffe27a', 6, 100, 0.4); };
H.laser = (x, y) => { audio.laser(); R.burst(x, y, '#ff4fd8', 14, 200, 0.5); R.ring(x, y, '#ff4fd8', 40); R.kick(1.5); };
H.portal = (c, x, y, k) => { if (!k) audio.portal(); R.burst(x, y, '#9fe8ff', 12, 160, 0.5); R.ring(x, y, '#9fe8ff', 36); };
H.hole = (x, y) => { audio.hole(); R.burst(x, y, '#c46bff', 30, 260, 0.9); R.ring(x, y, '#c46bff', 90); R.kick(5); };
H.holeout = (x, y) => { R.burst(x, y, '#fff', 14, 200, 0.5); };
H.flipwarn = () => { banner('⚠️ Gravitace se obrací…', 'warn', 2200); audio.flip(); };
H.flip = (on) => { if (on) { banner('🔄 Gravitace vzhůru nohama!', 'warn', 2600); R.kick(8); } };
H.goldspawn = () => { banner('✨ Zlatý žeton! Klepni na něj', 'gold', 2400); };
H.goldtap = (kind, x, y) => {
  audio.gold(); R.burst(x, y, '#ffd04a', 40, 260, 0.9); R.ring(x, y, '#ffd04a', 90); R.kick(4);
  banner(kind === 'frenzy' ? '🌟 Zlatá horečka ×3' : kind === 'rain' ? '🪙 Mince zdarma!' : '💰 Zlatý bonus!', 'gold', 2200);
};
H.milestone = (k, gift) => {
  audio.goal(); R.confetti(50); R.big(['', '25 %', '50 %', '75 %'][k] + ' 🎁', '#ffd24a', 'dárek +' + money(gift)); R.kick(4); save();
  const el = document.querySelector(`#goal .gift[data-k="${k}"]`); if (el) { el.classList.add('got'); el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.8)' }, { transform: 'scale(1)' }], { duration: 500 }); }
};
H.stage = (n) => { audio.goal(); R.confetti(70); R.big('VLNA ' + (n + 1), '#ff7ad9', 'cíl ×4 · +3 ◆'); };
H.goal = (m) => {
  audio.goal(); R.big('STROJ HOTOV!', '#4cff8a', ''); R.kick(10); R.confetti(120); save();
  if (MACHINES[m].endless) return;
  const top = eng.w.coins.reduce((a, c) => Math.max(a, c.t), 0);
  setTimeout(() => {
    const last = m + 1 >= MACHINES.length;
    modal(`<div class="em">🎉</div><h3>${MACHINES[m].name} hotová!</h3>
      <div class="row3"><div><span>⏱️</span>${fmtTime(state.mtime || 0)}</div><div><span>🛒</span>${state.buys || 0}</div><div><span>${coinEmoji(top)}</span>${TIERS[top].n}</div></div>
      <p>${last ? 'Konec cesty? Multivesmír nikdy nekončí.' : 'Další stroj je odemčený. Co v něm bude? 👀'}</p>`,
    last ? [{ t: 'Pokračovat', pri: 1 }] : [{ t: 'Další stroj ➜', pri: 1, cb: goNext }, { t: 'Ještě zůstanu' }]);
  }, 1300);
};
H.enter = () => { R.clearFx(); R.bg = null; R.bgM = -1; theme(); };
const coinEmoji = (t) => ['🟤', '🟠', '⚪', '🟡', '💚', '💙', '❤️', '💎', '☄️', '🪐', '⭐', '🕳️', '🌌', '💥', '🌠', '♾️'][t] || '🪙';

function goNext() {
  app.classList.add('zoomout'); sheetClose();
  setTimeout(() => { insets(); eng.nextMachine(); state.mtime = 0; app.classList.remove('zoomout'); app.classList.add('zoomin'); setTimeout(() => app.classList.remove('zoomin'), 800); introModal(); save(); }, 600);
}
function introModal() {
  const m = eng.mach, i = state.m; if (state.seen[i]) return; state.seen[i] = 1;
  modal(`<div class="em">${m.ico}</div><h3>${i + 1} · ${m.name}</h3><p>${m.intro}</p><p style="font-weight:900;color:#fff">🎯 ${money(eng.goal)}</p>`, [{ t: 'Jdeme na to', pri: 1 }]);
}

// ---------- tlačítka ----------
function press(el, fn) { el.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.init(); fn(el); }); el.addEventListener('click', (e) => e.preventDefault()); }
function deny(el) { audio.deny(); el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); }
press($('#bcoin'), (el) => { if (eng.addCoin()) { state.st.taps++; } else { deny(el); if (eng.count >= eng.cap) toast('📦 Šachta je plná, sluč mince nebo zvyš kapacitu'); } });
press($('#bmerge'), (el) => { if (!eng.mergeBest()) { deny(el); if (!eng.findPair()) toast('🔗 Potřebuješ dvě stejné mince'); } });
press($('#bpad'), (el) => { if (!eng.addPad()) { deny(el); if (state.padsN >= eng.padMax) toast('Všechna místa pro podložky jsou plná'); } });
press($('#bnext'), () => goNext());
$('#bfull').onclick = () => { audio.init(); fullscreen(); };
$('#bset').onclick = () => { audio.init(); openSheet('set'); };
$('#mchip').onclick = () => { audio.init(); openSheet('road'); };
document.querySelectorAll('.tabs button').forEach((b) => b.onclick = () => { audio.init(); openSheet(b.dataset.p); });
$('#sh-x').onclick = sheetClose; $('#sheet').addEventListener('pointerdown', (e) => { if (e.target.id === 'sheet') sheetClose(); });
$('#cv').addEventListener('pointerdown', (e) => { audio.init(); const r = $('#cv').getBoundingClientRect(); const [x, y] = R.toWorld(e.clientX - r.left, e.clientY - r.top); eng.tapGold(x, y); });
document.addEventListener('contextmenu', (e) => e.preventDefault());
['gesturestart', 'gesturechange'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault()));

function fullscreen() {
  const el = document.documentElement, fs = document.fullscreenElement || document.webkitFullscreenElement;
  if (fs) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (req && !isIOS) { try { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(iosHint); } catch (e) { iosHint(); } return; }
  iosHint();
}
function iosHint() {
  if (standalone) { toast('Hra už běží na celou obrazovku 👍'); return; }
  modal(`<div class="em">📲</div><h3>Celá obrazovka</h3><p>${isIOS ? 'Na iPhonu to jde přes plochu:' : 'Prohlížeč to nepovolil, přidej si hru na plochu:'}</p><p><b>Sdílet ⬆︎ → Přidat na plochu</b></p><p>Pak spusť Cinkot z ikony: bez lišt a i offline.</p>`, [{ t: 'Rozumím', pri: 1 }]);
}

// ---------- panely ----------
let sheetKind = null, sel = null;
function sheetClose() { sheetKind = null; sel = null; $('#sheet').classList.add('hidden'); }
function openSheet(k) {
  if (k === 'meta' && state.best < 2 && !state.prest) { toast('🔥 Přetavení se odemkne ve 3. stroji'); return; }
  sheetKind = k; sel = null; if (k === 'up' && state.tut === 3) state.tut = 4;
  $('#sheet').classList.remove('hidden'); sheetBuild();
}
const T_ = { up: '🌳 Vylepšení', meta: '🔥 Přetavení', col: '📖 Sbírka', road: '🗺️ Cesta', set: '⚙️ Nastavení' };
function treeHTML(nodes, kind) {
  const rows = Math.max(...nodes.map((n) => n.row)) + 1, RH = 116, H0 = 48;
  const X = (c) => ((c * 2 + 1) / 6 * 100) + '%', Y = (r) => (H0 + r * RH) + 'px';
  let svg = `<svg><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc2)"/></linearGradient></defs>`;
  for (const n of nodes) if (n.req) { const p = nodes.find((q) => q.id === n.req); svg += `<line data-l="${n.id}" x1="${X(p.col)}" y1="${Y(p.row)}" x2="${X(n.col)}" y2="${Y(n.row)}"/>`; }
  svg += '</svg>';
  let h = `<div class="tree" style="height:${H0 + (rows - 1) * RH + 56}px">${svg}`;
  for (const n of nodes) h += `<button class="node" data-${kind}="${n.id}" style="left:${X(n.col)};top:${Y(n.row)}"><span class="ring"></span><span class="core"></span><span class="ni">${n.ico}</span><span class="nl"></span><span class="nc"></span></button>`;
  return h + '</div><div id="detail"></div>';
}
function sheetBuild() {
  const k = sheetKind, b = $('#sh-b'); if (!k) return;
  $('#sh-t').textContent = T_[k]; let h = '';
  if (k === 'up') {
    h += `<div class="heads"><span>💥</span><span>🏀</span><span>🤖</span></div>` + treeHTML(UPS, 'up');
  } else if (k === 'meta') {
    h += `<div class="cores"><div class="cv">◆ <span data-cores></span></div><div class="cx">Zlatá jádra<br>každé = +3 % navždy</div></div><button class="pres" id="presbtn"></button>` + treeHTML(META, 'meta');
  } else if (k === 'col') {
    const d = eng.discN;
    h += `<div class="stat"><div><b>${d}/${TIERS.length}</b>mincí</div><div><b>+${d * 2} %</b>bonus</div><div><b>${fmt(state.st.merges)}</b>sloučení</div><div><b>${fmtTime(state.playT).split(' ').slice(0, 2).join(' ')}</b>hraní</div></div><div class="grid">`;
    TIERS.forEach((t, i) => { const kn = state.disc[i]; h += `<div class="tc ${kn ? '' : 'unk'}"><canvas data-t="${i}" width="92" height="92"></canvas>${kn ? t.n : '???'}<small>×${fmt(Math.pow(3, i))}</small></div>`; });
    h += '</div>';
  } else if (k === 'road') {
    h += '<div class="road">';
    MACHINES.forEach((m, i) => { const kn = i <= state.best, cur = i === state.m; h += `<div class="rs ${cur ? 'cur' : ''} ${state.done[i] ? 'done' : ''} ${kn ? '' : 'lk'}"><div class="rb">${kn ? m.ico : '❔'}</div><div><b>${i + 1} · ${kn ? m.name : '???'}</b><small>${state.done[i] ? '✓ hotovo' : cur ? '▶ právě teď' : kn ? 'odemčeno' : '🔒'}</small></div></div>`; });
    h += '</div>';
  } else if (k === 'set') {
    h += `<div class="sw"><span class="si">🔊</span><span class="st">Zvuk</span><button class="tg ${audio.on ? 'on' : ''}" data-s="snd"></button></div>
      <div class="sw"><span class="si">📳</span><span class="st">Třesení</span><button class="tg ${R.shakeOn ? 'on' : ''}" data-s="shake"></button></div>
      <div class="sw"><span class="si">⛶</span><span class="st">Celá obrazovka</span><button class="sbtn" data-s="full">Přepnout</button></div>
      <div class="sw"><span class="si">📲</span><span class="st">Na plochu</span><button class="sbtn" data-s="hint">Jak?</button></div>
      <div class="sw"><span class="si">🗑️</span><span class="st">Smazat postup</span><button class="sbtn w" data-s="reset">Smazat</button></div>
      <div class="ver">Cinkot 2.0 · ukládá se v tomhle prohlížeči · funguje offline</div>`;
  }
  b.innerHTML = h; b.scrollTop = 0;
  if (k === 'col') b.querySelectorAll('canvas[data-t]').forEach((c) => drawCoinSprite(c.getContext('2d'), +c.dataset.t, 46, 46, 34));
  sheetRefresh();
}
// stav uzlu ve stromu
function nodeInfo(kind, n) {
  if (kind === 'up') {
    const l = eng.ul(n.id), st = eng.upState(n.id), c = eng.upCost(n.id);
    return { l, st, cost: money(c), chip: st === 'max' ? 'MAX' : st === 'mach' ? '🔒 #' + (n.unlock + 1) : st === 'lock' ? '🔒' : money(c), why: st === 'mach' ? `🔒 stroj ${n.unlock + 1}` : st === 'lock' ? '🔒 nejdřív ↑' : '' };
  }
  const l = eng.ml(n.id), s0 = eng.metaCan(n.id), st = s0 === 'best' ? 'lock' : s0, c = eng.metaCostOf(n.id);
  return { l, st, cost: c + ' ◆', chip: st === 'max' ? 'MAX' : s0 === 'best' ? '🔒 🏁' : st === 'lock' ? '🔒' : c + ' ◆', why: s0 === 'best' ? '🔒 dojdi dál' : st === 'lock' ? '🔒 nejdřív ↑' : '' };
}
function sheetRefresh() {
  const k = sheetKind, b = $('#sh-b'); if (!k) return;
  if (k === 'up') $('#sh-r').textContent = money(state.cash);
  else if (k === 'meta') $('#sh-r').textContent = '◆ ' + fmt(state.cores);
  else $('#sh-r').textContent = '';
  if (k !== 'up' && k !== 'meta') return;
  const nodes = k === 'up' ? UPS : META;
  for (const n of nodes) {
    const el = b.querySelector(`[data-${k}="${n.id}"]`); if (!el) continue; const I = nodeInfo(k, n);
    el.className = 'node ' + I.st + (sel === n.id ? ' sel' : ''); el.style.setProperty('--p', Math.round(I.l / n.max * 100));
    el.querySelector('.nl').textContent = I.l + '/' + n.max; el.querySelector('.nc').textContent = I.chip;
    const ln = b.querySelector(`[data-l="${n.id}"]`); if (ln) ln.classList.toggle('on', I.st !== 'lock' && I.st !== 'mach');
  }
  if (k === 'meta') {
    $('[data-cores]').textContent = fmt(state.cores);
    const can = eng.canPrestige(), pb = $('#presbtn');
    pb.textContent = can ? `🔥 Přetavit  +${eng.coresGain()} ◆` : (state.best < 3 ? '🔒 Přetavení od stroje 4' : `🔥 +${eng.coresGain()} ◆ (potřeba 5)`); pb.className = 'pres' + (can ? '' : ' off');
  }
  const d = $('#detail'); if (!d) return;
  if (!sel) { d.className = 'hint0'; d.textContent = '👆 Klepni na symbol, ukáže se co dělá'; return; }
  const n = nodes.find((q) => q.id === sel), I = nodeInfo(k, n), nx = I.l < n.max ? n.v(I.l + 1) : null;
  const key = sel + I.st + I.l;
  if (d.dataset.key !== key) {
    d.dataset.key = key; d.className = 'detail';
    d.innerHTML = `<div class="di">${n.ico}</div><div><b>${n.name}</b><div class="dd">${n.d}</div></div><button class="buy ${k === 'meta' ? 'core' : ''}" id="dbuy"></button><div class="dv">${n.v(I.l)}${nx ? ` → <em>${nx}</em>` : ''}</div>`;
  }
  const bb = $('#dbuy'); bb.textContent = I.st === 'max' ? 'MAX' : I.why || I.cost; bb.className = 'buy' + (k === 'meta' ? ' core' : '') + (I.st === 'ok' ? '' : ' off');
}
$('#sh-b').addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return; audio.init();
  if (t.dataset.up || t.dataset.meta) { sel = t.dataset.up || t.dataset.meta; audio.tone(700, 0.05, 'sine', 0.05); sheetRefresh(); return; }
  if (t.id === 'dbuy' && sel) {
    const ok = sheetKind === 'up' ? eng.buyUp(sel) : eng.buyMeta(sel);
    if (!ok) { deny(t); return; }
    const el = $(`[data-${sheetKind}="${sel}"]`); if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    sheetRefresh(); return;
  }
  if (t.id === 'presbtn') {
    if (!eng.canPrestige()) { deny(t); return; }
    const g = eng.coresGain(), sm = Math.min(eng.ml('skip'), state.best);
    modal(`<div class="em">🔥</div><h3>Přetavit?</h3><div class="row3"><div><span>◆</span>+${g}</div><div><span>${MACHINES[sm].ico}</span>start #${sm + 1}</div><div><span>🎯</span>cíle ×${state.prest + 2}</div></div><p>Mince, podložky a vylepšení strojů zmizí. Jádra, strom a sbírka zůstanou. Další běh: vyšší cíle, ale silnější start.</p>`,
      [{ t: '🔥 Přetavit', pri: 1, cb: () => { const gg = eng.prestige(); state.mtime = 0; save(); R.big('PŘETAVENO!', '#ffd04a', '+' + gg + ' ◆'); R.confetti(100); audio.goal(); sheetBuild(); introModal(); } }, { t: 'Zatím ne' }]);
    return;
  }
  const s = t.dataset.s; if (!s) return;
  if (s === 'snd') { audio.on = !audio.on; state.set.snd = audio.on ? 1 : 0; if (audio.on) audio.coin(); sheetBuild(); }
  else if (s === 'shake') { R.shakeOn = !R.shakeOn; state.set.shake = R.shakeOn ? 1 : 0; sheetBuild(); }
  else if (s === 'full') fullscreen();
  else if (s === 'hint') iosHint();
  else if (s === 'reset') modal('<div class="em">🗑️</div><h3>Smazat všechno?</h3><p>Zmizí i jádra a sbírka. Nejde to vrátit.</p>', [{ t: 'Ano, smazat', cb: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /**/ } location.reload(); } }, { t: 'Ne', pri: 1 }]);
});

// ---------- onboarding ----------
const tip = $('#tip');
function showTip(text, target) {
  if (!text || modalOpen || sheetKind) { tip.classList.add('hidden'); document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse')); return; }
  if (tip.dataset.t !== text) { tip.dataset.t = text; $('#tiptx').textContent = text; tip.classList.remove('hidden'); tip.style.animation = 'none'; void tip.offsetWidth; tip.style.animation = ''; }
  tip.classList.remove('hidden');
  const a = app.getBoundingClientRect(), br = $('#bar').getBoundingClientRect();
  document.querySelectorAll('.pulse').forEach((e) => { if (e !== target) e.classList.remove('pulse'); });
  if (target) {
    target.classList.add('pulse'); const r = target.getBoundingClientRect();
    tip.style.bottom = (a.bottom - (target.closest('.tabs') ? br.top : r.top) + 12) + 'px';
    const tw = tip.offsetWidth, cx = r.left + r.width / 2 - a.left, left = clamp(cx, tw / 2 + 8, a.width - tw / 2 - 8);
    tip.style.left = left + 'px'; tip.style.setProperty('--ax', (50 + (cx - left) / tw * 100) + '%');
  } else { tip.style.bottom = (a.bottom - br.top + 14) + 'px'; tip.style.left = '50%'; tip.style.setProperty('--ax', '-100%'); }
}
let tutT = 0;
function tutorial(dt) {
  const s = state;
  if (s.tut >= 5 || s.m > 0 && s.tut < 5) { if (s.m > 0) s.tut = 5; showTip(null); return; }
  if (s.tut === 0) { if (s.bought >= 1) s.tut = 1; else return showTip('Klepni a přidej minci 🪙', $('#bcoin')); }
  if (s.tut === 1) {
    if (s.merged >= 1) { s.tut = 2; tutT = 0; }
    else if (eng.findPair()) return showTip('Dvě stejné? Sluč je, hodnota ×3 🔗', $('#bmerge'));
    else return showTip('Ještě jednu minci, ať máš pár', eng.canAddCoin() ? $('#bcoin') : null);
  }
  if (s.tut === 2) {
    if (s.padsN >= 1) { s.tut = 3; tutT = 0; }
    else if (state.cash >= eng.padCost()) return showTip('Podložka = silnější odrazy, víc peněz', $('#bpad'));
    else { tutT += dt; return showTip(tutT < 8 ? 'Teď se dívej, jak mince cinkají 👀' : null); }
  }
  if (s.tut === 3) {
    tutT += dt;
    if (UPS.some((u) => eng.upState(u.id) === 'ok')) return showTip('Vylepšení najdeš ve stromu 🌳', $('#nup'));
    return showTip(tutT < 6 ? 'Šetři na dražší nákupy, růst je pozvolný ⏳' : null);
  }
  if (s.tut === 4) { s.tut = 5; }
  showTip(null);
}

// ---------- HUD ----------
let hudT = 0, dispCash = state.cash, lastCashTxt = '';
function hud(dt) {
  const s = state, m = eng.mach;
  dispCash += (s.cash - dispCash) * Math.min(1, dt * 9); if (Math.abs(s.cash - dispCash) < 0.5) dispCash = s.cash;
  const ct = money(dispCash); if (ct !== lastCashTxt) { lastCashTxt = ct; $('#cash').textContent = ct; }
  hudT -= dt; if (hudT > 0) return; hudT = 0.12;
  $('#rate').textContent = '+' + money(s.rate) + '/s';
  $('#mico').textContent = m.ico; $('#mnum').textContent = s.m + 1;
  const goal = eng.goal, p = clamp(s.prog / goal, 0, 1), done = s.done[s.m], endless = m.endless;
  $('#goalfill').style.width = (p * 100).toFixed(1) + '%';
  $('#goaltxt').textContent = endless ? `vlna ${s.stage + 1} · 🎯 ${money(goal)}` : done ? '✓ hotovo' : `🎯 ${money(goal)}`;
  document.querySelectorAll('#goal .gift').forEach((g) => { g.classList.toggle('got', s.ms >= +g.dataset.k); g.style.display = endless ? 'none' : ''; });
  const nb = $('#bnext'); nb.classList.toggle('hidden', !(done && !endless && s.m + 1 < MACHINES.length) || modalOpen);
  nb.style.bottom = (app.getBoundingClientRect().bottom - $('#bar').getBoundingClientRect().top + 14) + 'px';
  const chip = (el, cost, ok) => { const e = eng.eta(cost); el.textContent = ok || !isFinite(cost) ? (isFinite(cost) ? money(cost) : '—') : (e < 600 ? money(cost) + ' · ' + Math.ceil(e) + 's' : money(cost)); };
  const cc = eng.coinCost(), full = eng.count >= eng.cap, bc = $('#bcoin'), okc = !full && s.cash >= cc;
  if (full) $('#pcoin').textContent = '📦 plno'; else chip($('#pcoin'), cc, okc); bc.classList.toggle('off', !okc);
  const pair = eng.findPair(), mc = pair ? eng.mergeCostT(pair[2]) : Infinity, bm = $('#bmerge'), okm = pair && s.cash >= mc;
  chip($('#pmerge'), mc, okm); bm.classList.toggle('off', !okm);
  $('#imerge').textContent = pair ? coinEmoji(pair[2] + 1) : '🔗';
  const pmax = s.padsN >= eng.padMax, pc = eng.padCost(), bp = $('#bpad'), okp = !pmax && s.cash >= pc;
  if (pmax) $('#ppad').textContent = 'max'; else chip($('#ppad'), pc, okp); bp.classList.toggle('off', !okp);
  [bc, bm, bp].forEach((b) => b.classList.remove('ready'));
  if (okm) bm.classList.add('ready'); else if (okp) bp.classList.add('ready');
  if (eng.frenzy > 0) banner('🌟 Zlatá horečka ×3 · ' + Math.ceil(eng.frenzy) + ' s', 'gold', 400);
  // tabs
  const anyUp = UPS.some((u) => eng.upState(u.id) === 'ok');
  $('#nup').classList.toggle('dot', anyUp); $('#nmeta').classList.toggle('lock', state.best < 2 && !state.prest);
  $('#nmeta').classList.toggle('dot', eng.canPrestige() && (state.prest === 0 || META.some((n) => eng.metaCan(n.id) === 'ok')));
  if (sheetKind) sheetRefresh();
}

// ---------- smyčka ----------
let last = performance.now(), acc = 0, lastActive = Date.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; lastActive = Date.now();
  acc += dt; let n = 0; hitsFrame = 0; while (acc >= DT && n < 6) { eng.step(DT); acc -= DT; n++; } if (n >= 6) acc = 0;
  state.mtime = (state.mtime || 0) + dt;
  R.draw(dt); hud(dt); tutorial(dt);
}
function resize() { insets(); R.resize(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', resize);

// ---------- offline ----------
function applyAway(sec) {
  if (sec < 90 || state.rate <= 0) return;
  const o = eng.offlineGain(sec); if (o.v < 1) return;
  state.cash += o.v; state.prog += o.v; if (!state.done[state.m] && state.prog >= eng.goal && !eng.mach.endless) state.done[state.m] = true;
  modal(`<div class="em">🌙</div><h3>Vítej zpět!</h3><div class="big2">+${money(o.v)}</div><div class="row3"><div><span>⏱️</span>${fmtTime(Math.min(sec, o.t))}</div><div><span>⚡</span>${Math.round(o.eff * 100)} %</div></div>`, [{ t: 'Super!', pri: 1 }]);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { const away = (Date.now() - lastActive) / 1000; last = performance.now(); acc = 0; applyAway(away); } });
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// ---------- start ----------
theme(); resize();
const away0 = (Date.now() - (state.ts || Date.now())) / 1000;
if (state._migrated) {
  delete state._migrated;
  modal(`<div class="em">✨</div><h3>Cinkot 2.0</h3><p>Nový vzhled, pomalejší a hezčí tempo, placené slučování a stromy vylepšení. Postup ve strojích začíná znovu.</p><div class="row3"><div><span>📖</span>sbírka zůstává</div><div><span>◆</span>+${state.cores} jader</div></div>`, [{ t: 'Pojďme na to', pri: 1 }]);
  save();
} else if (state.fresh) {
  state.fresh = 0; state.seen[0] = 1;
  const extra = isIOS && !standalone ? '<p style="font-size:12.5px">📲 Celá obrazovka: Sdílet → Přidat na plochu</p>' : '';
  modal(`<div class="em">🪙</div><h3>Cinkot</h3><div class="row3"><div><span>🪙</span>přidej</div><div><span>💥</span>cinká</div><div><span>🔗</span>sluč ×3</div><div><span>▬</span>odraz</div></div><p>Každý náraz mince vydělává. Nespěchej: dívej se, šetři a kupuj chytře.</p>${extra}`, [{ t: 'Cinkáme!', pri: 1 }]);
} else applyAway(away0);
requestAnimationFrame(frame);
window.__cinkot = { eng, R, state, audio, save, openSheet, sheetClose, goNext, closeModal };
