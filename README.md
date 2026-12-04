# Cinkot – mincová lavina

Idle hra pro mobil (HTML5 PWA, bez buildu). Mince se odrážejí v šachtě, každý náraz vydělává. Slučuj, stav podložky a postupuj přes 10 strojů od garáže po multivesmír.

- Hraj: https://gagaron7.github.io/cinkot/
- Postup se ukládá do localStorage, hra funguje offline (service worker `cinkot-vN`).
- Lehká vlastní fyzika (`js/physics.js`), ekonomika bez DOM (`js/engine.js`), takže ji jde simulovat v Node.
