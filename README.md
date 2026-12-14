# Cinkot – mincová lavina

Idle hra pro mobil (HTML5 PWA, bez buildu). Mince se odrážejí v šachtě, každý náraz vydělává. Slučuj, stav podložky a postupuj přes 10 strojů od garáže po multivesmír.

- Hraj: https://gagaron7.github.io/cinkot/
- Postup se ukládá do localStorage, hra funguje offline (service worker `cinkot-vN`).
- Lehká vlastní fyzika (`js/physics.js`), ekonomika bez DOM (`js/engine.js`), takže ji jde simulovat v Node.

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
