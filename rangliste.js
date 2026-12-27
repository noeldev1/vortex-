/
// ==========================================
// NACHTFAHRT – ONLINE RANGLISTE
// Supabase Verbindung
// ==========================================

(() => {
  const cfg = window.RANGLISTE || {};

  if (!cfg.url || !cfg.key) {
    console.error("Nachtfahrt: Supabase-Konfiguration fehlt!");
    return;
  }

  const basis = cfg.url.replace(/\/+$/, "") + "/rest/v1/zeiten";

  const kopf = {
    apikey: cfg.key,
    Authorization: "Bearer " + cfg.key,
    "Content-Type": "application/json"
  };

  // Spieler-ID erstellen und speichern
  let spielerId;

  try {
    spielerId = localStorage.getItem("spielerId");

    if (!spielerId) {
      spielerId =
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 10);

      localStorage.setItem("spielerId", spielerId);
    }
  } catch (e) {
    spielerId = "spieler-" + Date.now();
  }

  // Aktive Ranglisten-Abfragen
  const horcher = new Set();

  function aktualisieren() {
    horcher.forEach(f => f());
  }

  // Daten speichern
  async function speichern(pfad, daten) {
    const teile = pfad.split("/");
    const liste = teile[0];
    const spieler = teile[1];

    if (!liste || !spieler) {
      throw new Error("Ungültiger Ranglisten-Pfad");
    }

    if (!Number.isFinite(Number(daten.zeit)) ||
        Number(daten.zeit) <= 0) {
      throw new Error("Ungültige Rennzeit");
    }

    const url = new URL(basis);

    url.searchParams.set("on_conflict", "liste,spieler");

    const antwort = await fetch(url, {
      method: "POST",
      headers: {
        ...kopf,
        Prefer: "resolution=merge-duplicates"
      },
      body: JSON.stringify({
        liste,
        spieler,
        name: String(daten.name || "Unbekannt").slice(0, 30),
        land: String(daten.land || "DE").slice(0, 5),
        zeit: Number(daten.zeit)
      })
    });

    if (!antwort.ok) {
      const fehler = await antwort.text();
      throw new Error("Supabase Fehler: " + fehler);
    }

    aktualisieren();
  }

  // Rangliste laden
  function rangliste(liste, anzahl) {
    return async function(zeigen) {

      let aktiv = true;

      const laden = async () => {
        if (!aktiv) return;

        try {
          const url = new URL(basis);

          url.searchParams.set("select", "name,land,zeit");
          url.searchParams.set("liste", "eq." + liste);
          url.searchParams.set("order", "zeit.asc");
          url.searchParams.set("limit", String(anzahl));

          const antwort = await fetch(url, {
            headers: kopf,
            cache: "no-store"
          });

          if (!antwort.ok) {
            throw new Error(await antwort.text());
          }

          const daten = await antwort.json();

          if (!aktiv) return;

          zeigen({
            docs: daten.map(eintrag => ({
              data: () => eintrag
            }))
          });

        } catch (fehler) {
          console.error("Rangliste konnte nicht geladen werden:", fehler);
        }
      };

      horcher.add(laden);

      await laden();

      const timer = setInterval(laden, 10000);

      return () => {
        aktiv = false;
        clearInterval(timer);
        horcher.delete(laden);
      };
    };
  }

  // Datenbank-Schnittstelle für das Spiel
  const db = {
    doc: pfad => ({
      set: daten => speichern(pfad, daten)
    }),

    collection: liste => ({
      orderBy: () => ({
        limit: anzahl => ({
          onSnapshot: callback => rangliste(liste, anzahl)(callback)
        })
      })
    })
  };

  // Schnittstelle bereitstellen
  window.claude = {
    use: async name => {
      if (name === "db") return db;

      if (name === "user") {
        return {
          id: async () => spielerId
        };
      }

      return null;
    }
  };

  // Bei erneuter Internetverbindung aktualisieren
  window.addEventListener("online", aktualisieren);

  console.log("Nachtfahrt: Online-Rangliste verbunden!");
})();
