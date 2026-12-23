# Cinkot – mincová lavina

Idle hra pro mobil (HTML5 PWA, bez buildu). Mince se odrážejí v šachtě, každý náraz vydělává. Slučuj, stav podložky a postupuj přes 10 strojů od garáže po multivesmír.

- Hraj: https://gagaron7.github.io/cinkot/
- Postup se ukládá do localStorage, hra funguje offline (service worker `cinkot-vN`).
- Lehká vlastní fyzika (`js/physics.js`), ekonomika bez DOM (`js/engine.js`), takže ji jde simulovat v Node.

## v6.4 (December 2026)
- Restored original fixed natural restitution (`e = 0.88`, `minB = sqrt(2g·55)`) with all bounce upgrades removed.
- Replaced the Bounce branch with **Flow** (*Fast Drop*, *Pad Power*, *Ring Boost*, *Zone Amplifier*, *Combo Window*) and *Swift Gravity* in Smelt; legacy bounce saves migrate cleanly with refund.

## v6.3 (December 2026)
- Merge-Ready Spark: subtle pulsing hairline arc between nearby same-tier coins (still 100% manual merge).
- Era transition banner (1.8s) and compact Run Stats strip (Merges, Best Combo, Rings, Challenges) in Settings.

## v6.2 (December 2026)
- Orbital Challenges: clean rotating micro-goals at the top with progress bar and instant celebration coin burst.
- Combo Fever visual aura (glowing orbital combo arc at 5×+) and tier-colored glow on high-tier coins.

## v6.1 (prosinec 2026)
- Celá hra v angličtině (Cinkot — Orbital Coin Drop), save kompatibilní.

## v6.0 (prosinec 2026)
- Dynamické orbitální prstence na ploše: průlet mincí násobí hodnotu, rozsvítí jiskrovou stopu a hraje stoupající pentatonický tón.
- Hráčem aktivovaná Rezonance: nabíjí se odrazy, prstenci a ručním sloučením (obvodový ukazatel + orbitální tlačítko); po klepnutí spustí 6s gravitační vír s bonusem za každé ruční sloučení.
- Rozšířený 3-větvový hex strom na 15 vylepšení (Prstence násobičů, Rezonance, Řetězové jiskry, Odrazový impuls) + 12 meta uzlů (Věčná rezonance, Prstencová aura, Vyšší start mince).
- Éry orbity (Éra kovu → krystalů → kosmu → singularity) s proměnou atmosféry, fyzikální stopy rychlých mincí a micro-screen shake.

## v5 (prosinec 2026)
- Start tlačítko, scéna stojí do startu; bez offline výdělku, bez auto-slučování a auto-mincí (v4 save se refunduje).
- Strom se 3 větvemi: Příjmy · Odrazy · Mince. Odrazivost 15 % → 90 %.
- Nové schopnosti: kombo, zesilovač zón, zlaté mince ×3, řetězová reakce, magnet.

## v2
- Nový vzhled (sklo, gradienty podle stroje, velké spodní tlačítko s cenou a ETA), stromy vylepšení (symboly + čísla, detail po klepnutí).
- Pozvolná ekonomika: placené slučování, každá položka zdražuje jen sama sebe. Bot klepající co 3–5 s: ~3–5 min na stroj, ~40 min na celou cestu.
- Kruhové stroje 7–10 jsou stadion, který se natáhne podle výšky telefonu.
- Uložení z v1 se převede (sbírka zůstane, za starý postup jsou jádra).

## v4 – redesign „Orbital“
- Hra přes celou obrazovku, plovoucí HUD (peníze + prstenec cíle), dok s koulemi (cena, prstenec dostupnosti, ETA), radiální menu.
- Vlastní SVG ikony (`js/icons.js`), písmo Space Grotesk (OFL, `fonts/`).
- Strom vylepšení i Přetavení jako graf hexagonů s pan/zoom; klepnutí = detail, druhé klepnutí/podržení = koupit.
- Místo modálních oken celoobrazovkové scény, sheety se zavírají tažením dolů, haptika přes `navigator.vibrate`.
