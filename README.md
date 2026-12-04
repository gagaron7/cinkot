# Cinkot – mincová lavina

Idle hra pro mobil (HTML5 PWA, bez buildu). Mince se odrážejí v šachtě, každý náraz vydělává. Slučuj, stav podložky a postupuj přes 10 strojů od garáže po multivesmír.

- Hraj: https://gagaron7.github.io/cinkot/
- Postup se ukládá do localStorage, hra funguje offline (service worker `cinkot-vN`).
- Lehká vlastní fyzika (`js/physics.js`), ekonomika bez DOM (`js/engine.js`), takže ji jde simulovat v Node.

## v2
- Nový vzhled (sklo, gradienty podle stroje, velké spodní tlačítko s cenou a ETA), stromy vylepšení (symboly + čísla, detail po klepnutí).
- Pozvolná ekonomika: placené slučování, inflace cen s každým nákupem, nižší cíle. Bot klepající co 3–5 s: ~4–5 min na stroj, ~45 min na celou cestu.
- Kruhové stroje 7–10 jsou stadion, který se natáhne podle výšky telefonu.
- Uložení z v1 se převede (sbírka zůstane, za starý postup jsou jádra).
