# Vortex / Lapblitz

## Projektstruktur
- `index.html` – Benutzeroberfläche, Spielstart, Rendering und Spielintegration
- `physics.js` – Fahrphysik (Beschleunigung, Bremsen/Rückwärtsgang, Lenkung, Haftung, Drift und Untergrund)
- `rangliste.js` – Online-Rangliste
- `config.js` – externe Konfiguration
- `three.min.js` – Three.js-Bibliothek
- `sw.js` – Offline-Cache / Service Worker
- `datenbank.sql` – Datenbankstruktur

Die Spielmechanik und vorhandenen Menüs, Fahrzeuge, Skins, Strecken und Speicherfunktionen bleiben in `index.html` erhalten. Änderungen an der Fahrphysik sollen künftig möglichst nur in `physics.js` vorgenommen werden.
