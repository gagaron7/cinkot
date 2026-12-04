// Cinkot – UI, smyčka hry, panely
import { TIERS, MAXT, MACHINES, UPS, META, fmt, fmtTime, tierR } from './data.js';
import { Engine, loadState, DT, SAVE_KEY } from './engine.js';
import { Renderer, drawCoinSprite } from './render.js';
import { audio } from './audio.js';

const $ = (q) => document.querySelector(q);
const state = loadState((() => { try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; } })());
const eng = new Engine(state, {});
const R = new Renderer($('#cv'), eng);
audio.on = !!state.set.snd; R.shakeOn = !!state.set.shake;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- ukládání ----------
let saveFail = false;
function save() { try { localStorage.setItem(SAVE_KEY, eng.snapshot()); } catch (e) { if (!saveFail) { saveFail = true; toast('Ukládání je zakázané, postup se neuloží'); } } }
setInterval(save, 4000);
addEventListener('pagehide', save);

// ---------- toast / modal ----------
let toastT = 0;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2400); }
function modal(html, btns) {
  $('#md-b').innerHTML = html; const bx = $('#md-btns'); bx.innerHTML = '';
  for (const b of btns) { const el = document.createElement('button'); el.textContent = b.t; if (b.pri) el.className = 'pri'; el.onclick = () => { closeModal(); if (b.cb) b.cb(); }; bx.appendChild(el); }
  $('#modal').classList.remove('hidden'); modalOpen = true;
}
let modalOpen = false;
function closeModal() { $('#modal').classList.add('hidden'); modalOpen = false; }

// ---------- hooky z enginu ----------
const H = eng.h;
const popCol = (kind, c) => kind === 'pad' ? '#8fdcff' : kind === 'laser' ? '#ff7be5' : kind === 'hole' ? '#e0a6ff' : kind === 'gold' ? '#ffd04a' : (c && c.mu > 1.01) ? '#ffe27a' : '#5cff8a';
let hitsFrame = 0, lastAutoSnd = 0;
H.hit = (x, y, v, kind, c) => {
  const t = c ? c.t : 5; hitsFrame++;
  audio.hit(t, kind);
  if (hitsFrame < 40) R.burst(x, y, c ? TIERS[c.t].c2 : '#fff', 2 + (t > 6 ? 2 : 0) + (kind === 'pad' ? 2 : 0), 120 + t * 8, 0.45);
  const big = Math.log10(1 + v / eng.mmul);
  R.refV = Math.max(R.refV * 0.9995, v);
  if (v >= R.refV * 0.04) R.pop(x, y, '+$' + fmt(v), clamp(9 + 1.9 * big, 9, 21), popCol(kind, c));
  if (kind === 'pad') R.kick(0.5);
};
H.mergestart = () => {};
H.merge = (c, t, combo, isNew, manual) => {
  const T = TIERS[t];
  if (!manual && !isNew) { R.burst(c.x, c.y, T.c2, 10, 160, 0.5); R.ring(c.x, c.y, T.c2, 30); if (performance.now() - lastAutoSnd > 220) { lastAutoSnd = performance.now(); audio.merge(t, 0); } return; }
  audio.merge(t, combo); R.burst(c.x, c.y, T.c2, 26 + t * 2, 220, 0.8); R.burst(c.x, c.y, '#fff', 8, 120, 0.5); R.ring(c.x, c.y, T.c2, 60 + t * 4); R.kick(3 + t * 0.9);
  if (isNew) { audio.disc(); R.big(T.n.toUpperCase() + '!', T.c2, 'NOVÁ MINCE · +3 % ke všemu navždy'); R.ring(c.x, c.y, '#fff', 120); R.kick(8); save(); }
  else R.big(T.n.toUpperCase() + '!', T.c2, combo > 1 ? 'Kombo ×' + combo : '');
};
H.discover = () => { updateNav(); };
H.addcoin = () => audio.coin();
H.addpad = (p) => { audio.pad(); R.ring(p.x, p.y, '#59a9ff', 50); R.burst(p.x, p.y, '#59a9ff', 14, 140); save(); };
H.buyup = () => { audio.buy(); save(); sheetRefresh(); };
H.buymeta = () => { audio.buy(); save(); };
H.gate = (c) => { audio.gate(); R.burst(c.x, c.y, '#ffe27a', 6, 100, 0.4); };
H.laser = (x, y) => { audio.laser(); R.burst(x, y, '#ff4fd8', 14, 200, 0.5); R.ring(x, y, '#ff4fd8', 40); R.kick(1.5); };
H.portal = (c, x, y, k) => { if (!k) audio.portal(); R.burst(x, y, '#9fe8ff', 12, 160, 0.5); R.ring(x, y, '#9fe8ff', 36); };
H.hole = (x, y) => { audio.hole(); R.burst(x, y, '#c46bff', 30, 260, 0.9); R.ring(x, y, '#c46bff', 90); R.kick(6); };
H.holeout = (x, y) => { R.burst(x, y, '#fff', 14, 200, 0.5); };
H.flipwarn = () => { banner('⚠ OBRÁCENÁ GRAVITACE ZA CHVÍLI!', 'warn', 2200); audio.flip(); };
H.flip = (on) => { if (on) { banner('🔄 GRAVITACE JE OBRÁCENĚ!', 'warn', 2600); R.kick(8); } };
H.goldspawn = () => { banner('✨ Zlatý žeton! Klepni na něj', 'gold', 2200); };
H.goldtap = (kind, x, y) => {
  audio.gold(); R.burst(x, y, '#ffd04a', 40, 260, 0.9); R.ring(x, y, '#ffd04a', 90); R.kick(4);
  if (kind === 'frenzy') banner('🌟 ZLATÁ HOREČKA ×7!', 'gold', 2400);
  else if (kind === 'rain') banner('🪙 ZLATÝ DÉŠŤ! Mince zdarma', 'gold', 2400);
  else banner('💰 Zlatý bonus!', 'gold', 2000);
};
H.frenzyend = () => {};
H.stage = (n) => { audio.goal(); R.big('VLNA ' + (n + 1), '#ff7ad9', 'Cíl se zvětšil, jádra +' + 3); toast('Multivesmír: další vlna!'); };
H.goal = (m) => {
  audio.goal(); R.big('STROJ DOKONČEN!', '#4cff8a', ''); R.kick(10); save();
  const last = m + 1 >= MACHINES.length;
  setTimeout(() => {
    const nx = MACHINES[m + 1];
    const txt = last ? 'Došel jsi na konec cesty, ale Multivesmír nikdy nekončí.' : `Odemčený je další stroj. Co se v něm skrývá? Nech se překvapit.`;
    modal(`<div class="em">🎉</div><h3>${MACHINES[m].name} je hotová!</h3><p>${txt}</p><p style="color:#8e9bd0;font-size:12px">Do dalšího stroje se nepřenáší mince ani vylepšení. Zůstává Sbírka, Zlatá jádra a strom Přetavení.</p>`,
      last ? [{ t: 'Pokračovat', pri: 1 }] : [{ t: 'Další stroj ▶', pri: 1, cb: () => goNext() }, { t: 'Zůstat tady' }]);
  }, 1200);
};
H.enter = () => { R.clearFx(); R.fit(); R.bg = null; updateNav(); };

function goNext() {
  const st = $('#stage'); st.classList.add('zoomout');
  setTimeout(() => { eng.nextMachine(); st.classList.remove('zoomout'); st.classList.add('zoomin'); setTimeout(() => st.classList.remove('zoomin'), 750); introModal(); save(); sheetClose(); }, 600);
}
function introModal() {
  const m = eng.mach, i = state.m;
  if (state.seen[i]) return; state.seen[i] = 1;
  modal(`<div class="em">${m.ico}</div><h3>${i + 1} · ${m.name}</h3><p>${m.intro}</p><p style="color:#8e9bd0;font-size:12px">Cíl: vydělej $${fmt(eng.goal)}</p>`, [{ t: 'Jdeme na to', pri: 1 }]);
}

// ---------- banner ----------
let banT = 0;
function banner(t, cls, ms) { const b = $('#banner'); b.textContent = t; b.className = cls || ''; clearTimeout(banT); banT = setTimeout(() => { b.textContent = ''; }, ms); }

// ---------- tlačítka ----------
function press(el, fn) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.init(); fn(el); });
  el.addEventListener('click', (e) => e.preventDefault());
}
function deny(el) { audio.deny(); el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); }
press($('#bcoin'), (el) => { if (eng.addCoin()) state.st.taps++; else { deny(el); if (eng.count >= eng.cap) toast('Šachta je plná, sluč mince nebo kup kapacitu'); } });
press($('#bmerge'), (el) => { if (!eng.mergeBest()) { deny(el); toast('Potřebuješ dvě stejné mince'); } });
press($('#bpad'), (el) => { if (!eng.addPad()) { deny(el); if (state.padsN >= eng.padMax) toast('Všechna místa pro podložky jsou obsazená'); } });
press($('#bnext'), () => { audio.init(); goNext(); });
$('#bfull').onclick = () => { audio.init(); fullscreen(); };
$('#bset').onclick = () => { audio.init(); openSheet('set'); };
document.querySelectorAll('#nav button').forEach((b) => b.onclick = () => { audio.init(); openSheet(b.dataset.p); });
$('#sh-x').onclick = sheetClose; $('#sheet').addEventListener('pointerdown', (e) => { if (e.target.id === 'sheet') sheetClose(); });
$('#stage').addEventListener('pointerdown', (e) => {
  audio.init(); const r = $('#cv').getBoundingClientRect(); const [x, y] = R.toWorld(e.clientX - r.left, e.clientY - r.top);
  eng.tapGold(x, y);
});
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
  modal(`<div class="em">📲</div><h3>Celá obrazovka</h3><p>${isIOS ? 'iPhone neumí v Safari přepnout na celou obrazovku, ale jde to přes plochu:' : 'Tvůj prohlížeč celou obrazovku nepovolil. Přidej si hru na plochu:'}</p><p><b>Sdílet ⬆︎ → Přidat na plochu</b><br>Pak hru spusť z ikonky Cinkot, bude bez lišt a funguje i offline.</p>`, [{ t: 'Rozumím', pri: 1 }]);
}

// ---------- panely ----------
let sheetKind = null;
function sheetClose() { sheetKind = null; $('#sheet').classList.add('hidden'); }
function openSheet(k) {
  if (k === 'meta' && state.best < 2 && !state.prest) { toast('Přetavení se odemkne ve třetím stroji'); return; }
  if (k === 'up' && state.m < 1 && !eng.ml('auto')) { toast('Vylepšení se odemknou ve 2. stroji (Dílna)'); return; }
  sheetKind = k; $('#sheet').classList.remove('hidden'); sheetBuild();
}
const sbody = () => $('#sh-b');
function sheetBuild() {
  const k = sheetKind, b = sbody(); if (!k) return;
  const T = { up: 'Vylepšení stroje', meta: 'Přetavení', col: 'Sbírka mincí', road: 'Cesta', set: 'Nastavení' };
  $('#sh-t').textContent = T[k]; let h = '';
  if (k === 'up') {
    h += `<p class="note">Vylepšení platí jen v tomto stroji. V dalším začínáš znovu, dlouhodobé bonusy jsou ve stromu Přetavení.</p>`;
    for (const u of UPS) {
      if (!eng.upAvail(u.id)) { if (u.unlock <= state.best + 1 || true) h += `<div class="row" style="opacity:.4"><div class="ic">🔒</div><div class="tx"><b>${u.name}</b><span>Odemkne se ve stroji ${u.unlock + 1}</span></div></div>`; continue; }
      h += `<div class="row"><div class="ic">${u.ico}</div><div class="tx"><b>${u.name}</b><span data-d="${u.id}"></span><div class="lv" data-l="${u.id}"></div></div><button class="buy" data-up="${u.id}"></button></div>`;
    }
  } else if (k === 'meta') {
    const g = eng.coresGain(), can = eng.canPrestige();
    h += `<div class="cores"><div><div style="font-size:12px;color:#d9b66a">Zlatá jádra</div><b data-cores></b></div><div style="text-align:right;font-size:12px;color:#d9b66a">Celkem získáno: ${fmt(state.life)}<br>Každé jádro: +4 % ke všemu</div></div>`;
    h += `<button class="buy core ${can ? '' : 'off'}" id="presbtn" style="width:100%;padding:14px;font-size:15px;margin:4px 0"></button>`;
    h += `<p class="note" data-pnote></p>`;
    let br = '', first = true;
    for (const n of META) {
      if (n.br !== br) { br = n.br; first = true; h += `<div class="br">${br}</div>`; }
      h += `<div class="node ${first ? 'first' : ''}" data-node="${n.id}"><div class="row"><div class="ic">${n.ico}</div><div class="tx"><b>${n.name}</b><span data-md="${n.id}"></span><div class="lv" data-ml="${n.id}"></div></div><button class="buy core" data-meta="${n.id}"></button></div></div>`; first = false;
    }
  } else if (k === 'col') {
    let d = 0; for (const x of state.disc) if (x) d++;
    h += `<p class="note">Objevených mincí: <b>${d} / ${TIERS.length}</b>. Každá nová dává +3 % ke všem příjmům navždy (teď +${d * 3} %). Sloučením dvou stejných vznikne vždy další.</p><div class="grid" id="tgrid">`;
    TIERS.forEach((t, i) => { const k2 = state.disc[i]; h += `<div class="tc ${k2 ? '' : 'unk'}"><canvas data-t="${i}" width="88" height="88"></canvas>${k2 ? t.n : '???'}<br><span style="color:#8e9bd0;font-weight:600">×${fmt(Math.pow(3, i))}</span></div>`; });
    h += `</div><p class="note">Statistiky: ${fmt(state.st.hits)} nárazů, ${fmt(state.st.merges)} sloučení, ${state.st.gold} zlatých žetonů, ${state.prest}× přetaveno, hráno ${fmtTime(state.playT)}.</p>`;
  } else if (k === 'road') {
    h += `<p class="note">Každý stroj přidá novou hračku a větší měřítko. Co je dál, je překvapení.</p>`;
    MACHINES.forEach((m, i) => {
      const known = i <= state.best, cur = i === state.m;
      h += `<div class="road ${cur ? 'cur' : ''} ${known ? '' : 'lk'}"><div class="n">${known ? m.ico : '❓'}</div><div><b>${i + 1} · ${known ? m.name : '???'}</b><small>${known ? (state.done[i] ? '✓ dokončeno' : cur ? 'právě hraješ' : 'odemčeno') : 'zatím neodemčeno'}</small></div></div>`;
    });
  } else if (k === 'set') {
    h += `<div class="sw"><span>🔊 Zvuky</span><button class="t ${audio.on ? 'on' : ''}" data-s="snd">${audio.on ? 'Zapnuto' : 'Vypnuto'}</button></div>
      <div class="sw"><span>📳 Třesení obrazovky</span><button class="t ${R.shakeOn ? 'on' : ''}" data-s="shake">${R.shakeOn ? 'Zapnuto' : 'Vypnuto'}</button></div>
      <div class="sw"><span>⛶ Celá obrazovka</span><button class="t" data-s="full">Přepnout</button></div>
      <div class="sw"><span>📲 Přidat na plochu</span><button class="t" data-s="hint">Jak?</button></div>
      <div class="sw"><span>🗑 Smazat postup</span><button class="w" data-s="reset">Smazat</button></div>
      <p class="note">Cinkot v1.0. Postup se ukládá v tomhle prohlížeči a hra funguje i bez internetu.</p>`;
  }
  b.innerHTML = h; b.scrollTop = 0;
  if (k === 'col') b.querySelectorAll('canvas[data-t]').forEach((c) => { const t = +c.dataset.t, g = c.getContext('2d'); drawCoinSprite(g, t, 44, 44, 32); });
  sheetRefresh();
}
function sheetRefresh() {
  const k = sheetKind, b = sbody(); if (!k) return;
  if (k === 'up') {
    for (const u of UPS) {
      const btn = b.querySelector(`[data-up="${u.id}"]`); if (!btn) continue; const l = eng.ul(u.id), max = l >= u.max, c = eng.upCost(u.id);
      b.querySelector(`[data-d="${u.id}"]`).textContent = u.d(l); b.querySelector(`[data-l="${u.id}"]`).textContent = `Úroveň ${l} / ${u.max}`;
      btn.textContent = max ? 'MAX' : '$' + fmt(c); btn.className = 'buy' + (max ? ' max' : state.cash >= c ? '' : ' off');
    }
  } else if (k === 'meta') {
    b.querySelector('[data-cores]').textContent = fmt(state.cores);
    const g = eng.coresGain(), can = eng.canPrestige(), pb = b.querySelector('#presbtn');
    pb.textContent = can ? `🔥 PŘETAVIT TEĎ: +${g} jader` : '🔥 Přetavení zatím nejde'; pb.className = 'buy core' + (can ? '' : ' off');
    b.querySelector('[data-pnote]').textContent = can ? 'Vrátíš se na začátek cesty (nebo do stroje z Raketového startu), ale jádra a strom ti zůstanou. Čím dál jsi, tím víc jader dostaneš.' : 'Odemkne se, když dojdeš aspoň do 4. stroje a máš za sebou pár dokončených (jádra za rozdělanou práci se počítají taky).';
    for (const n of META) {
      const l = eng.ml(n.id), st = eng.metaCan(n.id), btn = b.querySelector(`[data-meta="${n.id}"]`), node = b.querySelector(`[data-node="${n.id}"]`);
      b.querySelector(`[data-md="${n.id}"]`).textContent = n.d(l); b.querySelector(`[data-ml="${n.id}"]`).textContent = `Úroveň ${l} / ${n.max}` + (st === 'best' ? ' · potřebuje dojít dál' : '');
      btn.textContent = st === 'max' ? 'MAX' : st === 'lock' ? '🔒' : st === 'best' ? '🔒' : eng.metaCostOf(n.id) + ' ◆';
      btn.className = 'buy core' + (st === 'ok' ? '' : ' off') + (st === 'max' ? ' max' : ''); node.classList.toggle('locked', st === 'lock');
    }
  }
}
$('#sh-b').addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return; audio.init();
  if (t.dataset.up) { if (!eng.buyUp(t.dataset.up)) deny(t); }
  else if (t.dataset.meta) { if (!eng.buyMeta(t.dataset.meta)) deny(t); else sheetRefresh(); }
  else if (t.id === 'presbtn') {
    if (!eng.canPrestige()) { deny(t); return; }
    const g = eng.coresGain(), sm = Math.min(eng.ml('skip'), state.best);
    modal(`<div class="em">🔥</div><h3>Přetavit za ${g} jader?</h3><p>Začneš znovu ve stroji ${sm + 1} (${MACHINES[sm].name}) s prázdnými šachtami. Mince, podložky a vylepšení strojů zmizí. Sbírka, jádra a strom zůstávají a jsou silnější.</p>`,
      [{ t: '🔥 Přetavit', pri: 1, cb: () => { const gg = eng.prestige(); save(); R.big('PŘETAVENO!', '#ffd04a', '+' + gg + ' jader'); audio.goal(); sheetBuild(); updateNav(); introModal(); } }, { t: 'Zatím ne' }]);
  } else if (t.dataset.s) {
    const s = t.dataset.s;
    if (s === 'snd') { audio.on = !audio.on; state.set.snd = audio.on ? 1 : 0; if (audio.on) audio.coin(); sheetBuild(); }
    else if (s === 'shake') { R.shakeOn = !R.shakeOn; state.set.shake = R.shakeOn ? 1 : 0; sheetBuild(); }
    else if (s === 'full') fullscreen();
    else if (s === 'hint') iosHint();
    else if (s === 'reset') modal('<div class="em">🗑</div><h3>Smazat veškerý postup?</h3><p>Zmizí vše včetně jader a sbírky. Tohle nejde vrátit.</p>', [{ t: 'Ano, smazat', cb: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /**/ } location.reload(); } }, { t: 'Ne', pri: 1 }]);
  }
});

function updateNav() {
  const nm = $('#nmeta'), nu = $('#nup');
  nm.classList.toggle('lock', state.best < 2 && !state.prest); nu.classList.toggle('lock', state.m < 1 && !eng.ml('auto'));
  nm.classList.toggle('dot', eng.canPrestige() && state.prest === 0);
}

// ---------- HUD ----------
let hudT = 0, lastCash = '';
function hud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.1;
  const s = state, m = eng.mach;
  const c = '$' + fmt(s.cash); if (c !== lastCash) { lastCash = c; $('#cash').textContent = c; }
  $('#mtxt').textContent = (s.m + 1) + ' · ' + m.name; $('#mico').textContent = m.ico;
  const goal = eng.goal, p = clamp(s.prog / goal, 0, 1);
  $('#barf').style.width = (p * 100).toFixed(1) + '%';
  const done = s.done[s.m], endless = m.endless;
  $('#barl').textContent = endless ? `Vlna ${s.stage + 1}: $${fmt(s.prog)} / $${fmt(goal)}` : done ? '✓ DOKONČENO' : `Cíl $${fmt(goal)} · ${(p * 100).toFixed(p < 0.1 ? 1 : 0)} %`;
  $('#bnext').classList.toggle('hidden', !(done && !endless && s.m + 1 < MACHINES.length) || modalOpen);
  // tlačítka
  const cc = eng.coinCost(), full = eng.count >= eng.cap, bc = $('#bcoin');
  $('#pcoin').textContent = full ? 'PLNO' : '$' + fmt(cc); bc.classList.toggle('off', full || s.cash < cc);
  const pair = eng.findPair(), bm = $('#bmerge');
  $('#pmerge').textContent = pair ? `2× ${TIERS[pair[2]].n} → ${TIERS[pair[2] + 1].n}` : 'žádný pár'; bm.classList.toggle('off', !pair); bm.classList.toggle('ready', !!pair && !eng.amInt);
  const pmax = s.padsN >= eng.padMax, pc = eng.padCost(), bp = $('#bpad');
  $('#ppad').textContent = pmax ? 'MAX' : '$' + fmt(pc); bp.classList.toggle('off', pmax || s.cash < pc);
  if (eng.frenzy > 0) banner('🌟 ZLATÁ HOREČKA ×7 · ' + Math.ceil(eng.frenzy) + ' s', 'gold', 400);
  if (sheetKind === 'up' || sheetKind === 'meta') sheetRefresh();
  updateNavSoft();
}
let navT = 0; function updateNavSoft() { if (++navT % 10 === 0) updateNav(); }
$('#pmerge').style.fontSize = '11px';

// ---------- smyčka ----------
let last = performance.now(), acc = 0, lastActive = Date.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; lastActive = Date.now();
  if (!modalOpen || true) { acc += dt; let n = 0; hitsFrame = 0; while (acc >= DT && n < 6) { eng.step(DT); acc -= DT; n++; } if (n >= 6) acc = 0; }
  R.draw(dt); hud(dt);
}
function resize() { R.resize(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
if (window.visualViewport) visualViewport.addEventListener('resize', resize);

// ---------- offline výdělek ----------
function applyAway(sec) {
  if (sec < 90 || state.rate <= 0) return;
  const o = eng.offlineGain(sec); if (o.v < 1) return;
  state.cash += o.v; state.prog += o.v; if (!state.done[state.m] && state.prog >= eng.goal) { state.done[state.m] = true; }
  modal(`<div class="em">🌙</div><h3>Vítej zpět!</h3><p>Byl jsi pryč ${fmtTime(sec)}. Mince cinkaly dál (${Math.round(o.eff * 100)} % tempa, nejvýš ${fmtTime(o.t >= sec ? sec : o.t)}).</p><div class="big2">+$${fmt(o.v)}</div>`, [{ t: 'Super!', pri: 1 }]);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); } else { const away = (Date.now() - lastActive) / 1000; last = performance.now(); acc = 0; applyAway(away); }
});

// ---------- servisní worker ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// ---------- start ----------
resize(); updateNav();
const away0 = (Date.now() - (state.ts || Date.now())) / 1000;
if (state.fresh) {
  state.fresh = 0; state.seen[0] = 1;
  const extra = isIOS && !standalone ? '<p style="font-size:12px;color:#8e9bd0">📲 iPhone: pro celou obrazovku dej Sdílet → Přidat na plochu.</p>' : '';
  modal(`<div class="em">🪙</div><h3>Cinkot</h3><p>Mince se odrážejí a <b>každý náraz vydělává</b>. Přidávej mince, <b>sluč dvě stejné</b> do vzácnější (hodnota ×3) a stav modré <b>podložky</b>, aby se to odrazilo ještě víc.</p><p>Dojdi na cíl nahoře, odemkneš další stroj. A pak další. A pak… nech se překvapit.</p>${extra}`, [{ t: 'Cinkáme!', pri: 1, cb: () => { audio.init(); eng.addCoin(true); eng.addCoin(true); } }]);
  state.cash = 110;
} else applyAway(away0);
requestAnimationFrame(frame);
window.__cinkot = { eng, R, state, audio, save, openSheet, sheetClose, goNext, closeModal };
