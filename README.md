# Lapblitz / Vortex

## Physik-Update
Die Fahrphysik wurde überarbeitet, ohne Spieloberfläche oder bestehende Spielsysteme zu entfernen.

- Festzeitschritt-Physik (bis zu 120 Updates pro Sekunde) für stabileres Fahrverhalten
- Geschwindigkeitsabhängige Lenkung und selbstständige Rückstellung
- Trägheit, Luft- und Rollwiderstand sowie progressives Bremsen
- Unterschiedliche Reifenhaftung auf Asphalt, Schotter, Sand, Schlamm, Schnee und Eis
- Kontrollierbares Über-/Untersteuern und Driftverhalten
- Hangneigung, Offroad-Verhalten und Streckenbegrenzung bleiben integriert

## Dateien
`index.html` enthält das Spiel. `rangliste.js`, `config.js`, `datenbank.sql`, `three.min.js`, PWA-Manifest, Service Worker und Grafiken bleiben Bestandteil des Projekts.

## Hinweis zur Aktualisierung
Der Service-Worker-Cache wurde auf `lapblitz-2` erhöht, damit installierte PWAs die neue Version laden können.
