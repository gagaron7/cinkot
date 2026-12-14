// Cinkot – vlastní ikonografie: mřížka 24, tah 1.8, kulaté konce; .d = jemná výplň, .f = plná výplň
const P = {
  coin: '<circle cx="12" cy="12" r="8" class="d"/><path d="M12 8.5v7M8.5 12h7"/>',
  merge: '<circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.8 6.5c4 0 3.6 5.5 7.2 5.5M8.8 17.5c4 0 3.6-5.5 7.2-5.5"/><circle cx="18.6" cy="12" r="2.6" class="d"/>',
  pad: '<rect x="3" y="15.5" width="18" height="3.6" rx="1.8" class="d"/><path d="M5.5 12c1.8-5.5 4.2-5.5 6 0M12.5 12c1.4-3.6 2.8-3.6 4.2 0"/>',
  tree: '<circle cx="12" cy="5" r="2.2" class="d"/><circle cx="5.5" cy="18.5" r="2.2"/><circle cx="18.5" cy="18.5" r="2.2"/><circle cx="12" cy="18.5" r="2.2"/><path d="M12 7.2v9.1M12 11.5l-5.2 5.3M12 11.5l5.2 5.3"/>',
  orbit: '<circle cx="12" cy="12" r="2.6" class="f"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5M12 20.5A8.5 8.5 0 0 1 3.5 12"/><circle cx="20.5" cy="12" r="1" class="f"/><circle cx="3.5" cy="12" r="1" class="f"/>',
  core: '<path d="M12 3l6.5 6L12 21 5.5 9z" class="d"/><path d="M5.5 9h13M9.3 9 12 21l2.7-12M9.3 9 12 3l2.7 6"/>',
  flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-4 3.5-5.5 3.5-9.5 2.5 1.5 4 3.5 4.5 6 1-1 1.5-2.2 1.5-3.5 2 1.8 3.5 4.3 3.5 7 0 3.4-2.5 6-6.5 6z" class="d"/><path d="M12 21c-1.7 0-2.8-1.1-2.8-2.6 0-1.8 1.6-2.6 2.8-4.4 1.2 1.8 2.8 2.6 2.8 4.4 0 1.5-1.1 2.6-2.8 2.6z"/>',
  coins: '<circle cx="7.5" cy="7.5" r="3.3"/><circle cx="16.5" cy="7.5" r="3.3" class="d"/><circle cx="7.5" cy="16.5" r="3.3" class="d"/><circle cx="16.5" cy="16.5" r="3.3"/>',
  road: '<path d="M5 19c0-4.5 4-4 7-7s7-2.5 7-7"/><circle cx="5" cy="19" r="2" class="f"/><circle cx="19" cy="5" r="2"/><circle cx="12" cy="12" r="1.4" class="f"/>',
  snd: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" class="d"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" class="d"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  buzz: '<rect x="8" y="4" width="8" height="16" rx="2.2" class="d"/><path d="M4.5 9v6M19.5 9v6M2 10.8v2.4M22 10.8v2.4"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  tune: '<path d="M4 7h8.5M17.5 7H20M4 17h2.5M11.5 17H20"/><circle cx="15" cy="7" r="2.4" class="d"/><circle cx="9" cy="17" r="2.4" class="d"/>',
  trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" /><path d="M10.5 11v5.5M13.5 11v5.5"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.6" class="d"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  next: '<path d="M4.5 12h14M13 6.5l5.5 5.5-5.5 5.5"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  timer: '<circle cx="12" cy="13.5" r="7.3" class="d"/><path d="M12 9.8v3.7l2.6 1.8M10 3h4"/>',
  gift: '<rect x="4" y="9.5" width="16" height="10.5" rx="2.2" class="d"/><path d="M4 13.5h16M12 9.5V20M12 9.5C11 6.5 7 5.6 7 7.9s3.6 1.6 5 1.6 5 .6 5-1.6-4-1.4-5 1.6"/>',
  moon: '<path d="M19.5 14.5A7.8 7.8 0 1 1 9.5 4.5a6.2 6.2 0 0 0 10 10z" class="d"/>',
  tap: '<circle cx="12" cy="12" r="3" class="f"/><circle cx="12" cy="12" r="7.5"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  spark: '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z" class="d"/>',
  bolt: '<path d="M13.5 3 5.5 13.5h6L10.5 21l8-11h-6z" class="d"/>',
  hit: '<circle cx="12" cy="12" r="3.6" class="d"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  tag: '<path d="M3.5 12.3V4.5h7.8l9.2 9.2-7.8 7.8z" class="d"/><circle cx="8" cy="9" r="1.6"/>',
  ball: '<circle cx="12" cy="8.5" r="4.5" class="d"/><path d="M4 20.5h16M8.5 15.5l-1.2 2.4M15.5 15.5l1.2 2.4M12 15.8v2.4"/>',
  padup: '<rect x="3" y="16.5" width="18" height="3.4" rx="1.7" class="d"/><path d="M8 13V5.5M5.6 8 8 5.5 10.4 8M16 13V5.5M13.6 8 16 5.5 18.4 8"/>',
  magnet: '<path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4z" class="d"/><path d="M6 8h4M14 8h4"/>',
  cube: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z" class="d"/><path d="M4 8l8 4 8-4M12 12v8"/>',
  cycle: '<path d="M6.5 8a7 7 0 0 1 11.5 1M17.5 16a7 7 0 0 1-11.5-1"/><path d="M18.5 4.5V9H14M5.5 19.5V15H10"/><circle cx="12" cy="12" r="1.8" class="f"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3.2" class="d"/><path d="M12 8V5"/><circle cx="12" cy="4" r="1.2" class="f"/><circle cx="9.5" cy="13" r="1.1" class="f"/><circle cx="14.5" cy="13" r="1.1" class="f"/><path d="M9.5 16.3h5"/>',
  weight: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  stack: '<ellipse cx="10" cy="16.5" rx="6" ry="2.6" class="d"/><path d="M4 16.5V13c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6v3.5M4 13c0-1.4 2.7-2.6 6-2.6s6 1.2 6 2.6"/><path d="M19 3.5v5M16.5 6h5"/>',
  mult: '<circle cx="12" cy="12" r="8.5" class="d"/><path d="M9 9l6 6M15 9l-6 6"/>',
  rocket: '<path d="M12 3c3.5 2.5 5 6 5 10l-2.5 3h-5L7 13c0-4 1.5-7.5 5-10z" class="d"/><circle cx="12" cy="10" r="1.8"/><path d="M9.5 16.5l-1.8 4M14.5 16.5l1.8 4M12 17.5v3.5"/>',
  hammer: '<path d="M13.5 3.5l7 7-2.6 2.6-7-7z" class="d"/><path d="M12.2 8.8 3.8 17.2l3 3 8.4-8.4"/>',
  expand: '<rect x="7" y="7" width="10" height="10" rx="2.4" class="d"/><path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/>',
  spring: '<path d="M6 4h12M6 20h12M12 4v1.5l5 2-10 3 10 3-10 3 5 2V20"/>',
  nut: '<path d="M12 3.5l7.4 4.25v8.5L12 20.5l-7.4-4.25v-8.5z" class="d"/><circle cx="12" cy="12" r="3"/>',
  combo: '<path d="M4 18l4.5-4.5 3.5 3.5 7.5-7.5" /><path d="M15 9.5h4.5V14"/><circle cx="4" cy="18" r="1.4" class="f"/>',
  zone: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="2.6 3.2"/><circle cx="12" cy="12" r="4" class="d"/><circle cx="12" cy="12" r="1.2" class="f"/>',
  gcoin: '<circle cx="12" cy="12" r="8.5" class="d"/><path d="M12 7.5l1.3 2.8 3 .4-2.2 2.1.6 3L12 14.3l-2.7 1.5.6-3-2.2-2.1 3-.4z"/>',
  chain: '<rect x="2.5" y="8.5" width="11" height="7" rx="3.5"/><rect x="10.5" y="8.5" width="11" height="7" rx="3.5" class="d"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" class="d"/>',
  // stroje
  m0: '<path d="M3.5 20V9.5L12 4l8.5 5.5V20" class="d"/><path d="M7 20v-7.5h10V20M7 15.2h10M7 17.8h10"/>',
  m1: '<path d="M14.5 4a4.6 4.6 0 0 0-4.3 6.2L4 16.4 7.6 20l6.2-6.2A4.6 4.6 0 0 0 20 9.5l-2.8 2.8-3-1-1-3L16 5.5A4.6 4.6 0 0 0 14.5 4z" class="d"/>',
  m2: '<path d="M3 20V11l5 3v-3l5 3v-3l5 3V4h3v16z" class="d"/><path d="M7 17h1.5M11.5 17H13M16 17h1.5"/>',
  m3: '<path d="M3 20h18M5 20V9h5v11M10 20V4h6v16M16 20v-8h3v8" /><path d="M10 4h6v16h-6z" class="d"/>',
  m4: '<path d="M9.5 3.5h5M10.5 3.5v6L5 19a1.3 1.3 0 0 0 1.2 1.5h11.6A1.3 1.3 0 0 0 19 19l-5.5-9.5v-6"/><path d="M7.4 15h9.2l2.4 4a1.3 1.3 0 0 1-1.2 1.5H6.2A1.3 1.3 0 0 1 5 19z" class="d"/>',
  m5: '<path d="M19.5 14.5A7.8 7.8 0 1 1 9.5 4.5a6.2 6.2 0 0 0 10 10z" class="d"/><circle cx="9" cy="14" r="1.2"/>',
  m6: '<circle cx="12" cy="12" r="5.4" class="d"/><ellipse cx="12" cy="12" rx="10" ry="3.2" transform="rotate(-20 12 12)"/>',
  m7: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6-4.5-4.2 6.1-.7z" class="d"/>',
  m8: '<path d="M12 12a1.5 1.5 0 1 1 1.5 1.5A4 4 0 1 1 16 9a6.5 6.5 0 1 1-9.5-1A9 9 0 0 1 21 12"/>',
  m9: '<path d="M12 12c-2-3-3.5-4.5-6-4.5a4.5 4.5 0 0 0 0 9c2.5 0 4-1.5 6-4.5s3.5-4.5 6-4.5a4.5 4.5 0 0 1 0 9c-2.5 0-4-1.5-6-4.5z" class="d"/>',
};
// mapování vylepšení/meta → ikona
export const UPI = { hit: 'hit', crit: 'bolt', combo: 'combo', gold: 'spark', bounce: 'ball', padv: 'padup', zone: 'zone', cap: 'cube', golden: 'gcoin', chain: 'chain', magnet: 'magnet' };
export const MTI = { hit: 'weight', start: 'stack', gold: 'spark', mult: 'mult', skip: 'rocket', pad: 'hammer', coin: 'tag', cap: 'expand', bounce: 'spring' };
export function sprite() {
  let s = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>';
  for (const k in P) s += `<symbol id="i-${k}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[k].replace(/class="d"/g, 'fill="currentColor" fill-opacity=".2"').replace(/class="f"/g, 'fill="currentColor" stroke="none"')}</g></symbol>`;
  return s + '</defs></svg>';
}
export const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const icRaw = (n) => P[n];
