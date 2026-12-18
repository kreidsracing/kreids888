/* ===========================================================
   STINTPLANER  Flag to Flag Motorsport
   Event anlegen → Fahrzeuge (Teams) anlegen → Fahrer tragen sich ein
   → pro Fahrzeug: Verfügbarkeit, Fahrer & Werte, Stintplan, Live.
   Wird von team.js eingebunden (window.F2FStint.mount).
   Hash: #stint · #stint/neu · #stint/<id> · #stint/<id>/bearbeiten
         #stint/<id>/neu · #stint/<id>/<key> · #stint/<id>/<key>/bearbeiten
   =========================================================== */
(function () {
  let C = null, root = null, META = null, ABS = null;
  let alive = 0;
  const S = { id: null, plan: null, av: {}, me: null, canDelete: false, key: null, draft: null, dirty: false, step: "verf", evTab: "autos", live: null, liveAt: 0, liveT: null, g61: {} };
  const LIVE_MS = 60 * 1000;   // Live alle Minute neu (Spotting), Garage 61 kommt vom Server höchstens alle 5 Min. neu
  const VCOL = { 2: "ja", 1: "evtl", 0: "nein" };
  const VTXT = { 2: "Verfügbar", 1: "Vielleicht", 0: "Nicht verfügbar" };
  const PIT_STD = { tank: 100, reserve: 0.5, rate: 2.5, lane: 60, reifen: 20, wechsel: 0, reifenAlle: 1, parallel: true };

  /* ---------------- Helfer ---------------- */
  const esc = (s) => C.esc(s);
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];
  const pad = (n) => String(n).padStart(2, "0");
  const uhr = (ms) => { const d = new Date(ms); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const tagUhr = (ms) => new Date(ms).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const datumLang = (ms) => new Date(ms).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
  const dauer = (ms) => { const m = Math.round(ms / 60000); const h = Math.floor(m / 60); return (h ? h + " h " : "") + pad(m % 60) + " min"; };
  const fmtLap = (s) => { if (!(s > 0)) return ""; const m = Math.floor(s / 60), r = s - m * 60; return m + ":" + (r < 10 ? "0" : "") + r.toFixed(3); };
  const parseLap = (v) => {
    v = String(v || "").trim().replace(",", ".");
    if (!v) return 0;
    const m = v.match(/^(\d+):(\d{1,2}(?:\.\d+)?)$/);
    if (m) return Number(m[1]) * 60 + Number(m[2]);
    const x = Number(v);
    return Number.isFinite(x) && x > 0 ? x : 0;
  };
  const num = (v, d = 0) => { const x = Number(String(v).replace(",", ".")); return Number.isFinite(x) ? x : d; };
  const toLocalInput = (ms) => { const d = new Date(ms); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const fromLocalInput = (v) => { const t = new Date(v).getTime(); return Number.isFinite(t) ? t : null; };
  const datumWert = (ms) => toLocalInput(ms).slice(0, 10);
  const zeitWert = (ms) => toLocalInput(ms).slice(11, 16);
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const kopie = (o) => JSON.parse(JSON.stringify(o));
  const loading = '<div class="tm-loading"><span></span><span></span><span></span></div>';
  const memberName = (uid) => { const m = META && META.members.find(x => x.id === uid); if (m) return m.name; for (const c of (S.plan ? S.plan.cars : [])) { const d = c.drivers.find(x => x.uid === uid); if (d && d.name) return d.name; } return "Unbekannt"; };
  const fehler = (msg) => { root.innerHTML = C.panelHead("stint", "Stintplaner") + `<div class="tm-box tm-err">${esc(msg)}</div><a class="tm-btn" href="#stint"><span>Zur Übersicht</span></a>`; };
  const carByKey = (k) => S.plan && S.plan.cars.find(c => c.key === k);

  // Fahrzeug-Silhouette in Teamfarbe
  function teamFarbe(name) {
    const n = norm(name);
    if (/black|schwarz/.test(n)) return ["#30343d", "#8b929c"];
    if (/white|weiss/.test(n)) return ["#e9ecf1", "#8b929c"];
    if (/silver|silber|grey|grau/.test(n)) return ["#a7afba", "#5a616b"];
    if (/blue|blau/.test(n)) return ["#2f6fe0", "#173a7a"];
    if (/green|grun/.test(n)) return ["#2ecc71", "#17703d"];
    if (/yellow|gelb|gold/.test(n)) return ["#ffb020", "#8a5d0a"];
    return ["#e11324", "#7a0a14"];
  }
  function silhouette(name) {
    const [f, d] = teamFarbe(name);
    const kurz = String(name || "").split(/[-–·]/).pop().trim().split(" ").pop() || "F2F";
    const hell = /white|weiss|silver|silber/.test(norm(name));
    return `<div class="sp-emb${hell ? " hell" : ""}" style="--t1:${f};--t2:${d}" aria-hidden="true"><img src="/team/bilder/f2f-logo.webp" alt=""><span>${esc(kurz)}</span></div>`;
  }


  function g61Vorschlag(uid, name) {
    if (!META) return "";
    if (META.map[uid] && META.g61drivers.some(x => x.slug === META.map[uid])) return META.map[uid];
    const n = norm(name);
    if (!n) return "";
    const hit = META.g61drivers.find(x => norm(x.name) === n)
      || META.g61drivers.find(x => { const g = norm(x.name); return g && (g.includes(n) || n.includes(g)); })
      || META.g61drivers.find(x => norm(x.name).split(" ")[0] === n.split(" ")[0]);
    return hit ? hit.slug : "";
  }
  // ältere Pläne: Startzeit/Boxenwerte lagen beim Rennen, Stint-Zeiten am Plan
  function normalisiere(p) {
    for (const c of p.cars) {
      if (!c.start) c.start = p.start;
      if (!c.pit) c.pit = { ...PIT_STD, ...(p.pit || {}) };
      c.stops = c.stops || [];
      c.stints = c.stints || [];
    }
    delete p.pit;
    if (p.cars.length) p.start = Math.min(...p.cars.map(c => c.start));
    return p;
  }

  /* ---------------- Berechnung ---------------- */
  // NEU (28.11.2026): Serverstart = Zeitfenster (Server geht auf, Training/Quali). Gerechnet wird ab dem Rennstart:
  // echter Start aus dem Spotting (grüne Flagge), sonst Serverstart + „Rennstart nach Serverstart“ vom Event
  function serverStart(car) { return car.start || S.plan.start; }
  function spotFuer(car) { const a = S.live && S.live.spot && S.live.spot.autos && S.live.spot.autos[car.key]; return a || null; }
  function carStart(car) { const sp = spotFuer(car); return sp && sp.rennstart ? sp.rennstart : serverStart(car) + (S.plan.vorlauf || 0) * 60000; }
  function raceEnd(car) { return S.plan.mode === "zeit" ? carStart(car) + S.plan.dauerMin * 60000 : null; }
  // iRacing-Name aus dem Spotting → Fahrer im Plan (über Garage 61 oder den Namen; Zahlen am Ende wie „Millar2“ egal)
  function uidVonName(car, name) {
    const teile = (x) => norm(x).split(" ").map(w => w.replace(/\d+$/, "")).filter(w => w.length >= 2);
    const t = teile(name);
    if (!t.length) return "";
    const g = META && META.g61drivers.find(x => teile(x.name).join(" ") === t.join(" "));
    const dg = g && car.drivers.find(d => d.g61 === g.slug);
    if (dg) return dg.uid;
    const passt = (x) => { const u = teile(x); return u.length && (u.join(" ") === t.join(" ") || (t.length >= 2 && t.every(w => u.includes(w))) || (u.length >= 2 && u.every(w => t.includes(w)))); };
    const d = car.drivers.find(d => passt(memberName(d.uid)) || passt(d.name));
    return d ? d.uid : "";
  }

  // live = echte Stints aus Garage 61 für dieses Auto (oder null); sonst zählen von Hand eingetragene Stopps
  function rechne(car, live) {
    const P = car.pit, plan = S.plan;
    const drv = {};
    car.drivers.forEach(d => (drv[d.uid] = d));
    const mitPace = car.drivers.filter(d => d.pace > 0);
    const mitSprit = car.drivers.filter(d => d.fuel > 0);
    const avgPace = mitPace.length ? mitPace.reduce((a, d) => a + d.pace, 0) / mitPace.length : 0;
    const avgFuel = mitSprit.length ? mitSprit.reduce((a, d) => a + d.fuel, 0) / mitSprit.length : 0;
    const uidVonG61 = (sl) => (car.drivers.find(d => d.g61 && d.g61 === sl) || {}).uid || "";
    // GEÄNDERT (18.12.2026): Stints ohne festen Fahrer wählen selbst – nach Verfügbarkeit, max. Stints, Doppelstint-Wunsch, gleichmäßig
    const autoWahl = {};
    const fahrerFuer = (i, tStart) => {
      const a = car.stints[i];
      if (a && drv[a.d]) return a.d;
      if (!car.drivers.length) return "";
      if (autoWahl[i] !== undefined) return autoWahl[i];
      const ts = Number.isFinite(tStart) ? tStart : carStart(car);
      const zahl = {};
      rows.forEach(x => { if (x.uid) zahl[x.uid] = (zahl[x.uid] || 0) + 1; });
      const vor = rows[rows.length - 1];
      let best = car.drivers[i % car.drivers.length].uid, bs = -Infinity;
      for (const d of car.drivers) {
        const w = werte(d.uid), dauerMs = Math.max(1, maxRunden(w.fuel)) * w.pace * 1000;
        const v = verfuegbar(d.uid, ts, ts + dauerMs), wu = wunschVon(d.uid), n = zahl[d.uid] || 0;
        let sc = v === 2 ? 100 : v === 1 ? 40 : v === -1 ? 10 : -1000;
        if (wu.max && n >= wu.max) sc -= 500;
        if (vor && vor.uid === d.uid) sc -= wu.doppel === false ? 400 : wu.doppel === true ? 0 : 25;
        sc -= n * 15;
        if (sc > bs) { bs = sc; best = d.uid; }
      }
      return (autoWahl[i] = best);
    };
    const werte = (uid) => { const d = drv[uid] || {}; return { pace: d.pace > 0 ? d.pace : avgPace, fuel: d.fuel > 0 ? d.fuel : avgFuel }; };
    const maxRunden = (fuel, liter) => fuel > 0 ? Math.max(1, Math.floor(((liter ?? P.tank) - P.reserve) / fuel)) : 0;
    const ende = raceEnd(car);
    let rest = plan.mode === "runden" ? plan.runden : Infinity;
    let t = carStart(car);
    let tankJetzt = P.tank, ersterFahrer = "";
    const rows = [];
    const fehlerListe = [];
    if (!car.drivers.length) fehlerListe.push("Keine Fahrer im Fahrzeug");
    if (!(avgPace > 0)) fehlerListe.push("Keine Rundenzeiten eingetragen (Schritt 2)");
    if (!(avgFuel > 0)) fehlerListe.push("Kein Spritverbrauch eingetragen (Schritt 2)");
    if (fehlerListe.length) return { rows, fehler: fehlerListe, quelle: "" };

    function boxStopp(i, uid, uidNext, brauche, verbraucht) {
      const rein = Math.max(0, Math.min(P.tank, brauche) - Math.max(0, P.tank - verbraucht));
      const a = car.stints[i + 1] || {};
      const reifen = a.reifen === true || a.reifen === false ? a.reifen : P.reifenAlle > 0 && (i + 1) % P.reifenAlle === 0;
      const wechsel = !!uidNext && uidNext !== uid;
      const tankS = rein / P.rate;
      const teile = [tankS, reifen ? P.reifen : 0, wechsel ? P.wechsel : 0];
      const steh = P.parallel ? Math.max(...teile) : teile.reduce((x, y) => x + y, 0);
      return { rein, tankS, reifen, wechsel, steh, total: P.lane + steh };
    }

    let quelle = "", laufend = null;
    if (live && live.stints && live.stints.length) {
      quelle = live.quelle || "g61";
      for (const s of live.stints) {
        const uid = s.uid !== undefined ? s.uid : uidVonG61(s.g61);
        if (s.fertig) {
          rows.push({ i: rows.length, uid, name: uid ? memberName(uid) : s.name, von: s.von, bis: s.bis, laps: s.laps, pace: s.pace, fuel: s.fuel > 0 ? s.fuel : s.laps * werte(uid).fuel, real: "fertig" });
          rest -= s.laps;
        } else laufend = { ...s, uid };
      }
      if (rows.length && !laufend) {
        const letzte = rows[rows.length - 1];
        const n = werte(fahrerFuer(rows.length, letzte.bis));
        letzte.pit = boxStopp(rows.length - 1, letzte.uid, fahrerFuer(rows.length, letzte.bis), maxRunden(n.fuel) * n.fuel + P.reserve, letzte.fuel);
        t = letzte.bis + letzte.pit.total * 1000;
      }
    } else if (car.stops && car.stops.length) {
      // von Hand eingetragene Boxenstopps: Uhrzeit = Boxenausfahrt, Runde = Gesamtrunde beim Stopp
      quelle = "hand";
      let vorLap = 0, vorT = carStart(car), vorUid = fahrerFuer(0, carStart(car)), tankStart = P.tank;
      for (const s of car.stops) {
        const laps = Math.max(0, s.lap - vorLap);
        const w = werte(vorUid);
        const verbr = laps * w.fuel;
        const naechster = s.u || fahrerFuer(rows.length + 1, s.at);
        rows.push({ i: rows.length, uid: vorUid, name: memberName(vorUid), von: vorT, bis: s.at, laps, pace: laps ? Math.max(0, (s.at - vorT) / 1000 / laps) : w.pace, fuel: verbr, real: "hand",
          pit: { hand: true, rein: s.fuel, reifen: s.reifen, wechsel: naechster !== vorUid, total: 0 } });
        rest -= laps;
        tankStart = s.fuel > 0 ? Math.min(P.tank, Math.max(0, tankStart - verbr) + s.fuel) : P.tank;
        vorLap = s.lap; vorT = s.at; vorUid = naechster;
      }
      t = vorT; tankJetzt = tankStart; ersterFahrer = vorUid;
    }

    let guard = 0, erster = true;
    while (guard++ < 300) {
      if (ende !== null && t >= ende && !laufend) break;
      if (ende === null && rest <= 0) break;
      const i = rows.length;
      let uid = erster && ersterFahrer ? ersterFahrer : fahrerFuer(i, t), w = werte(uid);
      const a = car.stints[i] || {};
      const max = maxRunden(w.fuel, erster ? tankJetzt : P.tank);
      let laps = a.laps > 0 ? Math.min(a.laps, max) : max;
      let row;
      if (laufend) {
        uid = laufend.uid || uid; w = werte(uid);
        const lmax = maxRunden(w.fuel);
        const geplant = a.laps > 0 ? Math.min(a.laps, lmax) : lmax;
        const offen = Math.max(0, geplant - laufend.laps);
        const tl = laufend.bis || laufend.von;
        const restLaps = ende !== null ? Math.min(offen, Math.max(0, Math.ceil((ende - tl) / 1000 / w.pace))) : Math.min(offen, Math.max(0, rest - laufend.laps));
        laps = laufend.laps + restLaps;
        row = { i, uid, name: uid ? memberName(uid) : laufend.name, von: laufend.von, bis: tl + restLaps * w.pace * 1000, laps, pace: laufend.pace || w.pace, fuel: laps * w.fuel, real: "laufend", gefahren: laufend.laps };
        laufend = null;
      } else {
        if (ende !== null) {
          const bisEnde = Math.max(1, Math.ceil((ende - t) / 1000 / w.pace));
          if (laps >= bisEnde) laps = bisEnde;
        } else if (laps >= rest) laps = rest;
        row = { i, uid, name: memberName(uid), von: t, bis: t + laps * w.pace * 1000, laps, pace: w.pace, fuel: laps * w.fuel };
      }
      erster = false;
      rows.push(row);
      rest -= row.laps;
      const fertig = ende !== null ? row.bis >= ende : rest <= 0;
      if (fertig) { row.letzter = true; break; }
      const tNach = row.bis + (P.lane + (P.tank / P.rate)) * 1000;
      const uidN = fahrerFuer(i + 1, tNach), wn = werte(uidN);
      const an = car.stints[i + 1] || {};
      let lapsN = an.laps > 0 ? Math.min(an.laps, maxRunden(wn.fuel)) : maxRunden(wn.fuel);
      if (ende !== null) lapsN = Math.min(lapsN, Math.max(1, Math.ceil((ende - tNach) / 1000 / wn.pace)));
      else lapsN = Math.min(lapsN, rest);
      row.pit = boxStopp(i, uid, uidN, lapsN * wn.fuel + P.reserve, row.fuel);
      t = row.bis + row.pit.total * 1000;
    }
    return { rows, fehler: [], quelle };
  }

  /* ---------------- Verfügbarkeit ---------------- */
  function fenster(car) {
    const s = serverStart(car);   // verfügbar ab Serverstart (Training/Quali gehören dazu)
    let e = raceEnd(car);
    if (e === null) { const r = rechne(car, null).rows; e = r.length ? r[r.length - 1].bis : s + 3 * 3600000; }
    return { von: s, bis: Math.max(e, s + 1800000) };
  }
  // Verfügbarkeit wird in 15-Minuten-Stücken gespeichert (Schlüssel = Startzeit). Angezeigt wird pro Stint.
  // Ein Stück gehört zu dem Zeitraum, in dem seine Mitte liegt, so zählt jedes Stück genau einmal.
  const Q = 15 * 60000;
  function viertel(von, bis) {
    const out = [];
    let t = Math.floor(von / Q) * Q;
    while (t < bis && out.length < 800) { if (t + Q / 2 >= von && t + Q / 2 < bis) out.push(t); t += Q; }
    return out;
  }
  // gespeicherte Stücke eines Fahrers; ältere Einträge (30/60-Min.-Raster) werden in 15-Min.-Stücke umgerechnet
  function slotsVon(uid) {
    const a = S.av[uid];
    if (!a || !a.slots) return null;
    if (a.v === 2) return a.slots;
    if (!a._q) {
      const keys = Object.keys(a.slots).map(Number).sort((x, y) => x - y);
      let L = 1800000;
      for (let i = 1; i < keys.length; i++) { const d = keys[i] - keys[i - 1]; if (d > 0 && d < L) L = d; }
      const q = {};
      for (const k of keys) for (let t = k; t < k + Math.min(L, 3600000); t += Q) q[t] = a.slots[k];
      a._q = q;
    }
    return a._q;
  }
  // NEU (18.12.2026): eingetragene Abwesenheiten zählen als „kann nicht“, wo der Fahrer selbst nichts eingetragen hat
  function absenzenVon(uid) { return (ABS || []).filter(a => a.uid === uid); }
  function avWert(a, abw, t) {
    const v = a ? a[t] : undefined;
    if (v !== undefined || !abw.length) return v;
    const m = t + Q / 2;
    return abw.some(x => m >= x.von && m < x.bis) ? 0 : undefined;
  }
  // schlechteste Verfügbarkeit im Zeitraum: 2 ja, 1 vielleicht, 0 nein, -1 nichts eingetragen
  function verfuegbar(uid, von, bis) {
    const a = slotsVon(uid), abw = absenzenVon(uid);
    if (!a && !abw.length) return -1;
    let schlecht = 3, offen = false;
    for (const t of viertel(von, bis)) { const v = avWert(a, abw, t); if (v === undefined) offen = true; else schlecht = Math.min(schlecht, v); }
    if (schlecht === 0) return 0;
    if (offen) return schlecht === 3 ? -1 : 1;
    return schlecht === 3 ? -1 : schlecht;
  }
  // Fahrer-Status im Zeitraum des Autos: ja / evtl / nein / fehlt
  function fahrerAv(uid, car) {
    const a = slotsVon(uid);
    if (!a) return "fehlt";
    const f = fenster(car);
    let best = -1;
    for (const t of viertel(f.von, f.bis)) { const v = a[t]; if (v !== undefined) best = Math.max(best, v); }
    return best === 2 ? "ja" : best === 1 ? "evtl" : best === 0 ? "nein" : "fehlt";
  }
  // Spalten des Verfügbarkeits-Rasters: die geplanten Stints; solange Pace/Sprit fehlen, ganze Stunden
  function spalten(c) {
    const r = rechne(c, null);
    if (!r.fehler.length && r.rows.length) return { stints: true, cols: r.rows.map(x => ({ von: x.von, bis: x.bis, kopf: "Stint " + (x.i + 1), zeit: uhr(x.von) + "–" + uhr(x.bis), d: x.uid })) };
    const f = fenster(c), cols = [];
    let t = Math.floor(f.von / 3600000) * 3600000;
    while (t < f.bis && cols.length < 72) { cols.push({ von: t, bis: t + 3600000, kopf: uhr(t), zeit: "", d: "" }); t += 3600000; }
    return { stints: false, cols };
  }
  // zusammengefasster Wert einer Spalte: 2/1/0, undefined = leer, "mix" = gemischt
  function spaltenWert(a, col) {
    const ws = viertel(col.von, col.bis).map(t => a ? a[t] : undefined);
    if (!ws.length || ws.every(v => v === undefined)) return undefined;
    return ws.every(v => v === ws[0]) ? ws[0] : "mix";
  }
  const AVTXT = { ja: "Verfügbar", evtl: "Vielleicht", nein: "Nicht verfügbar", fehlt: "Verfügbarkeit fehlt" };
  // Wunsch eines Fahrers: maximale Stints + Doppelstint ok?
  function wunschVon(uid) { const a = S.av[uid] || {}; return { max: a.max || null, doppel: a.doppel === true ? true : a.doppel === false ? false : null }; }
  const wunschText = (w) => [w.max ? "max. " + w.max + " Stints" : "", w.doppel === true ? "Doppelstint ok" : w.doppel === false ? "kein Doppelstint" : ""].filter(Boolean).join(" · ");
  // Verstöße gegen die Wünsche im geplanten Ablauf
  function wunschProbleme(c, rows) {
    const out = [], zahl = {};
    rows.forEach(x => { if (x.uid) zahl[x.uid] = (zahl[x.uid] || 0) + 1; });
    const maxe = c.drivers.map(d => wunschVon(d.uid).max);
    if (c.drivers.length && maxe.every(Boolean) && maxe.reduce((a, b) => a + b, 0) < rows.length) out.push("Zu wenig Fahrer: zusammen max. " + maxe.reduce((a, b) => a + b, 0) + " von " + rows.length + " Stints");
    for (const [u, n] of Object.entries(zahl)) { const w = wunschVon(u); if (w.max && n > w.max) out.push(memberName(u) + " fährt " + n + " Stints, will max. " + w.max); }
    rows.forEach((x, i) => { const v = rows[i - 1]; if (v && x.uid && v.uid === x.uid && !x.real && wunschVon(x.uid).doppel === false) out.push(memberName(x.uid) + ": Stint " + (v.i + 1) + "+" + (x.i + 1) + " hintereinander, will keinen Doppelstint"); });
    return out;
  }
  // GEÄNDERT (18.12.2026): „Automatisch verteilen“ = feste Zuordnungen lösen. Jeder Stint wählt dann selbst
  // (Verfügbarkeit, max. Stints, Doppelstint-Wunsch, gleichmäßig) und passt sich an, wenn jemand seine Zeit ändert.
  function autoVerteilen(c) { c.stints = (c.stints || []).map(x => ({ ...x, d: "" })); }
  const vonHand = (c) => (c.stints || []).some(x => x && x.d);
  // Status + Liste, was fehlt und bei wem
  function carStatus(c, r) {
    const was = [];
    if (!c.carId) was.push("Fahrzeugmodell fehlt");
    if (!S.plan.trackId) was.push("Strecke beim Event fehlt");
    if (!c.drivers.length) was.push("Noch keine Fahrer");
    const ohneAv = c.drivers.filter(d => fahrerAv(d.uid, c) === "fehlt").map(d => memberName(d.uid));
    if (ohneAv.length) was.push("Verfügbarkeit fehlt: " + ohneAv.join(", "));
    const ohneWerte = c.drivers.filter(d => !(d.pace > 0 && d.fuel > 0)).map(d => memberName(d.uid));
    if (ohneWerte.length) was.push("Pace/Sprit fehlt: " + ohneWerte.join(", "));
    if (was.length) return ["fehlt", "Angaben fehlen", was];
    const konflikte = r.rows.filter(x => !x.real && x.uid && verfuegbar(x.uid, x.von, x.bis, c) !== 2)
      .map(x => { const v = verfuegbar(x.uid, x.von, x.bis, c); return "Stint " + (x.i + 1) + " (" + uhr(x.von) + "): " + memberName(x.uid) + " " + (v === 0 ? "nicht verfügbar" : v === 1 ? "nur vielleicht oder teils offen" : "nichts eingetragen"); });
    konflikte.push(...wunschProbleme(c, r.rows));
    return konflikte.length ? ["arbeit", "In Arbeit", konflikte] : ["ok", "Plan vollständig", []];
  }
  const statusListe = (st) => st[2] && st[2].length ? `<ul class="sp-was">${st[2].slice(0, 6).map(x => `<li>${esc(x)}</li>`).join("")}${st[2].length > 6 ? `<li>… und ${st[2].length - 6} weitere</li>` : ""}</ul>` : "";
  // Live: zuerst die echten Stints aus dem Spotting (Toolbox / F2F Overlay), sonst Garage 61 (NEU 28.11.2026)
  function liveFuer(c) {
    const sp = spotFuer(c);
    if (sp && sp.stints && sp.stints.length) return { quelle: "spot", stints: sp.stints.map(x => ({ ...x, uid: uidVonName(c, x.name), pace: x.laps > 0 ? Math.round((x.bis - x.von) / x.laps) / 1000 : 0, fuel: 0 })) };
    return S.live && S.live.status === "live" && S.live.autos ? S.live.autos[c.key] : null;
  }

  /* ---------------- Mount / Laden ---------------- */
  async function mount(el, ctx, sub) {
    C = ctx; root = el; alive++;
    root.classList.add("sp-root");
    const mine = alive;
    ABS = null;
    clearInterval(S.liveT);
    root.innerHTML = C.panelHead("stint", "Stintplaner") + loading;
    try { if (!META) META = await C.api("/stint/meta"); }
    catch (e) { return fehler(e.message); }
    if (mine !== alive) return;
    const teile = (sub || "").split("/").filter(Boolean);
    if (!teile.length) return renderListe(mine);
    // NEU (18.12.2026): Abwesenheiten zählen im Plan als „kann nicht“
    try { ABS = (await C.api("/abwesend")).list || []; } catch (e) { ABS = []; }
    if (mine !== alive) return;
    if (teile[0] === "neu") { S.plan = null; return eventWizard(); }
    if (!(await ladePlan(teile[0], mine))) return;
    if (teile.length === 1) return renderEvent();
    if (teile[1] === "bearbeiten") return eventForm(S.plan);
    if (teile[1] === "neu") return carForm(null);
    const car = carByKey(teile[1]);
    if (!car) return fehler("Fahrzeug nicht gefunden");
    if (teile[2] === "bearbeiten") return carForm(car);
    // direkt zu einem Schritt springen, z. B. #stint/<id>/<key>/plan ("Mein Stintplan")
    if (["verf", "werte", "plan", "live"].includes(teile[2])) { S.nextStep = teile[2]; if (S.key === car.key) { S.step = teile[2]; } }
    if (S.key !== car.key || !S.dirty) { S.draft = kopie(car); S.dirty = false; }
    if (S.key !== car.key) { S.step = istLive(car) ? "live" : car.drivers.some(d => d.uid === S.me) && fahrerAv(S.me, car) === "fehlt" ? "verf" : "plan"; S.live = null; }
    if (S.nextStep) { S.step = S.nextStep; S.nextStep = null; }
    S.key = car.key;
    renderCar();
    autoG61(S.draft);
    planSync(S.draft);
  }
  async function ladePlan(id, mine) {
    let d;
    try { d = await C.api("/stint/plan?id=" + encodeURIComponent(id)); }
    catch (e) { fehler(e.message); return false; }
    if (mine !== alive) return false;
    if (S.id !== d.plan.id) { S.key = null; S.dirty = false; S.live = null; }
    S.id = d.plan.id; S.plan = normalisiere(d.plan); S.av = d.av || {}; S.me = d.me; S.canDelete = d.canDelete;
    return true;
  }
  function istLive(c) { const now = Date.now(), s = serverStart(c), e = raceEnd(c) || s + 48 * 3600000; return now > s - 1800000 && now < e + 2 * 3600000; }
  window.addEventListener("beforeunload", (e) => { if (S.dirty && root && document.body.contains(root)) { flush(); e.preventDefault(); e.returnValue = ""; } });
  window.addEventListener("hashchange", () => { if (S.dirty) flush(); });
  function weg(e) { if (S.dirty && !confirm("Ungespeicherte Änderungen am Fahrzeug verwerfen?")) { e.preventDefault(); return; } S.dirty = false; }

  /* ================================================================
     ÜBERSICHT (alle Events)
     ================================================================ */
  async function renderListe(mine) {
    S.dirty = false;
    let d;
    try { d = await C.api("/stint/list"); } catch (e) { return fehler(e.message); }
    if (mine !== alive) return;
    const now = Date.now(), meinId = C.ME.user.id;
    const ende = (p) => Math.max(p.start, ...p.cars.map(c => c.start || p.start)) + (p.vorlauf || 0) * 60000 + (p.mode === "zeit" ? p.dauerMin * 60000 : 6 * 3600000);
    const karte = (p) => {
      const ich = p.cars.some(c => c.drivers.includes(meinId));
      const laenge = p.mode === "runden" ? p.runden + " Runden" : dauer(p.dauerMin * 60000);
      const status = p.start > now ? "" : now < ende(p) + 3600000 ? '<span class="tm-badge live">Läuft</span>' : '<span class="tm-badge grey">Vorbei</span>';
      return `<a class="sp-card" href="#stint/${esc(p.id)}">
        <div class="sp-card-h"><b>${esc(p.name)}</b>${status}${ich ? '<span class="tm-badge">Du fährst</span>' : ""}</div>
        <div class="sp-card-m">${esc(p.track || "Strecke offen")}</div>
        <div class="sp-card-f"><span>${C.ICONS.calendar}${p.von ? (p.bis && p.bis !== p.von ? fmtTag(p.von) + " bis " + fmtTag(p.bis) : fmtTag(p.von)) : tagUhr(p.start)}</span><span>${C.ICONS.clock}${laenge}</span><span>${C.ICONS.car}${p.cars.length} ${p.cars.length === 1 ? "Fahrzeug" : "Fahrzeuge"}</span></div>
        ${p.cars.map(c => `<div class="sp-card-car">
          <div class="sp-card-carh"><b>${esc(c.name)}</b>${c.carName ? `<span>${esc(c.carName)}</span>` : ""}${c.start && p.cars.length > 1 ? `<small>${tagUhr(c.start)}</small>` : ""}</div>
          ${c.drivers.length ? `<div class="sp-card-drv">${c.drivers.map(u => { const ok = p.av ? p.av[u] : null; return `<span class="${u === meinId ? "ich" : ""}">${ok === true ? '<i class="ok" title="Verfügbarkeit eingetragen">✓</i>' : ok === false ? '<i class="fehlt" title="Verfügbarkeit fehlt noch">!</i>' : ""}${esc(memberName(u))}</span>`; }).join("")}</div>` : '<div class="sp-card-drv"><em>Noch keine Fahrer</em></div>'}
        </div>`).join("")}
        ${p.av && Object.values(p.av).some(v => !v) ? `<div class="sp-card-hint">Verfügbarkeit fehlt noch: ${Object.entries(p.av).filter(([, v]) => !v).map(([u]) => esc(memberName(u))).join(", ")}</div>` : ""}
      </a>`;
    };
    const kommend = d.list.filter(p => ende(p) + 3600000 > now);
    const alt = d.list.filter(p => !kommend.includes(p)).reverse();
    root.innerHTML = C.panelHead("stint", "Stintplaner") + `
      <div class="sp-top"><p class="tm-muted">Event anlegen, Fahrzeuge mit euren Teams anlegen, Fahrer tragen sich ein und geben ihre Verfügbarkeit an. Pace, Sprit und Boxenstopps kommen aus Garage 61.</p>
        <a class="tm-btn red" href="#stint/neu"><span>+ Neues Event</span></a></div>
      <div class="td-label">Kommende Events</div>
      ${kommend.length ? `<div class="sp-cards">${kommend.map(karte).join("")}</div>` : '<div class="tm-box"><p class="tm-muted">Noch kein Event geplant.</p></div>'}
      ${alt.length ? `<div class="td-label">Vergangene Events</div><div class="sp-cards alt">${alt.map(karte).join("")}</div>` : ""}
      ${META.isAdmin ? `<p class="tm-muted" style="margin-top:18px">Standard-Kanal, Pings und Teams stellst du unter <a class="r" href="#team-zugang/stint">Verwaltung → Team &amp; Zugang → Stintplaner</a> ein.</p>` : ""}`;
  }

  /* ================================================================
     EVENT ANLEGEN / BEARBEITEN
     ================================================================ */
  function stdKanal() { const k = (META.channels || []).find(c => c.id === META.channel); return k ? k.name : ""; }
  const fmtTag = (iso) => { const [y, m, d] = String(iso).split("-"); return d + "." + m + "." + String(y).slice(2); };
  function zeitraumText(p) {
    if (p.von && p.bis && p.von !== p.bis) return fmtTag(p.von) + " bis " + fmtTag(p.bis);
    if (p.von) return fmtTag(p.von);
    return "";
  }
  // Zeitfenster aus iRacing: feste Startzeitpunkte, Tag und Uhrzeit gehören zusammen
  const slotTxt = (t) => new Date(t).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }) + " · " + uhr(t) + " Uhr";
  function slotsSetzen(ev, sl) {
    ev.slots = [...new Set((sl || []).map(Number).filter(Number.isFinite))].sort((a, b) => a - b).slice(0, 48);
    if (!ev.slots.length) return;
    ev.von = datumWert(ev.slots[0]); ev.bis = datumWert(ev.slots[ev.slots.length - 1]);
    ev.zeiten = [...new Set(ev.slots.map(zeitWert))].sort();
  }
  function tageVon(ev) {
    const out = [];
    if (!ev.von) return out;
    const d = new Date(ev.von + "T12:00");
    const ende = new Date((ev.bis || ev.von) + "T12:00");
    while (d <= ende && out.length < 31) { out.push(datumWert(d.getTime())); d.setDate(d.getDate() + 1); }
    return out;
  }
  // Tag + Uhrzeit für ein Fahrzeug: Tage aus dem Event-Zeitraum, Uhrzeiten aus den möglichen Startzeiten (oder frei)
  function startFelder(start, pre, ev) {
    const sl = ev.slots || [];
    if (sl.length) {
      const drin = sl.includes(start);
      return `<label class="sp-f sp-f-slot"><span>Zeitfenster</span><select class="tm-select" data-s="${pre}sl">${sl.map((t, i) => `<option value="${t}" ${t === start ? "selected" : ""}>#${i + 1} · ${slotTxt(t)}</option>`).join("")}<option value="andere" ${drin ? "" : "selected"}>Andere Zeit …</option></select>
        <input class="tm-input" style="margin-top:6px" type="datetime-local" data-s="${pre}dt" value="${toLocalInput(start)}" ${drin ? "hidden" : ""}></label>`;
    }
    const tage = tageVon(ev), datum = datumWert(start), zeit = zeitWert(start), zs = ev.zeiten || [];
    const tagTxt = (t) => new Date(t + "T12:00").toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "2-digit" });
    const dFeld = tage.length
      ? `<select class="tm-select" data-s="${pre}d">${tage.map(t => `<option value="${t}" ${t === datum ? "selected" : ""}>${tagTxt(t)}</option>`).join("")}${tage.includes(datum) ? "" : `<option value="${datum}" selected>${tagTxt(datum)} (außerhalb)</option>`}</select>`
      : `<input class="tm-input" type="date" data-s="${pre}d" value="${datum}" ${ev.von ? `min="${ev.von}"` : ""} ${ev.bis ? `max="${ev.bis}"` : ""}>`;
    const zFeld = zs.length
      ? `<select class="tm-select" data-s="${pre}z">${zs.map(z => `<option value="${z}" ${z === zeit ? "selected" : ""}>${z} Uhr</option>`).join("")}<option value="andere" ${zs.includes(zeit) ? "" : "selected"}>Andere Uhrzeit …</option></select><input class="tm-input" style="margin-top:6px" type="time" data-s="${pre}zf" value="${zeit}" ${zs.includes(zeit) ? "hidden" : ""}>`
      : `<input class="tm-input" type="time" data-s="${pre}zf" value="${zeit}">`;
    return `<label class="sp-f"><span>Tag</span>${dFeld}</label><label class="sp-f"><span>Uhrzeit</span>${zFeld}</label>`;
  }
  // Start passend zum Event: Tag außerhalb des Zeitraums -> erster Tag; Uhrzeit nicht in den Startzeiten -> erste Startzeit
  function startAnpassen(start, ev, zeitAuch) {
    const sl = ev.slots || [];
    if (sl.length) return sl.includes(start) || !zeitAuch ? start : sl[0];
    const tage = tageVon(ev), zs = ev.zeiten || [];
    let d = datumWert(start), z = zeitWert(start);
    if (tage.length && !tage.includes(d)) d = tage[0];
    if (zeitAuch && zs.length && !zs.includes(z)) z = zs[0];
    return fromLocalInput(d + "T" + z) || start;
  }
  function bindStartFelder(box, pre) {
    const z = box.querySelector(`[data-s="${pre}z"]`), zf = box.querySelector(`[data-s="${pre}zf"]`);
    if (z) z.onchange = () => { zf.hidden = z.value !== "andere"; };
    const sl = box.querySelector(`[data-s="${pre}sl"]`), dt = box.querySelector(`[data-s="${pre}dt"]`);
    if (sl) sl.addEventListener("change", () => { dt.hidden = sl.value !== "andere"; });
  }
  function leseStart(box, pre) {
    const sl = box.querySelector(`[data-s="${pre}sl"]`);
    if (sl) return sl.value !== "andere" ? Number(sl.value) : fromLocalInput(box.querySelector(`[data-s="${pre}dt"]`).value);
    const d = box.querySelector(`[data-s="${pre}d"]`);
    const z = box.querySelector(`[data-s="${pre}z"]`), zf = box.querySelector(`[data-s="${pre}zf"]`);
    const zeit = z && z.value !== "andere" ? z.value : zf.value;
    return d && d.value ? fromLocalInput(d.value + "T" + (zeit || "00:00")) : null;
  }
  function ava(uid, gr = 28) {
    const m = META && META.members.find(x => x.id === uid);
    const n = memberName(uid);
    const ini = n.split(/\s+/).map(x => x[0] || "").join("").slice(0, 2).toUpperCase();
    return `<span class="sp-ava" style="width:${gr}px;height:${gr}px;font-size:${Math.round(gr * .4)}px">${m && m.avatar ? `<img src="${esc(m.avatar)}" alt="" loading="lazy">` : esc(ini)}</span>`;
  }

  // Gemeinsame Felder „Was wird gefahren?“ (Assistent + Bearbeiten)
  function wasFelder(ev, ohneVorlauf) {
    const h = Math.floor(ev.dauerMin / 60), m = ev.dauerMin % 60;
    return `
      <div class="tm-row"><label for="ev-name">Eventname</label><input class="tm-input" id="ev-name" maxlength="80" placeholder="z. B. 6h Watkins Glen" value="${esc(ev.name)}"></div>
      <div class="tm-row"><label for="ev-track">Strecke</label>
        <div><input class="tm-input" id="ev-track" list="ev-tracks" placeholder="Strecke suchen …" value="${esc(ev.trackName)}"><datalist id="ev-tracks">${META.tracks.map(t => `<option value="${esc(t.name)}">`).join("")}</datalist></div></div>
      <div class="tm-row"><div class="lbl">Rennlänge</div>
        <div class="sp-inline"><div class="sp-seg" id="ev-mode"><button type="button" data-m="zeit" class="${ev.mode === "zeit" ? "on" : ""}">Zeit</button><button type="button" data-m="runden" class="${ev.mode === "runden" ? "on" : ""}">Runden</button></div>
        ${ev.mode === "zeit"
          ? `<input class="tm-input sp-num" id="ev-h" type="number" min="0" max="48" value="${h}"><span>Std.</span><input class="tm-input sp-num" id="ev-m" type="number" min="0" max="59" step="5" value="${m}"><span>Min.</span>`
          : `<input class="tm-input sp-num" id="ev-runden" type="number" min="1" max="5000" value="${ev.runden}"><span>Runden</span>`}</div></div>
      ${ohneVorlauf ? "" : `<div class="tm-row"><div class="lbl">Rennstart<small>Training + Quali davor, 0 = Rennen beginnt sofort</small></div>
        <div class="sp-inline"><input class="tm-input sp-num" id="ev-vorlauf" type="number" min="0" max="600" step="5" value="${ev.vorlauf || 0}"><span>Min. nach Serverstart</span></div></div>`}`;
  }
  function wannFelder(ev) {
    if ((ev.slots || []).length) return `
      <div class="sp-f"><span>Zeitfenster aus iRacing<small>Tag und Uhrzeit wie im iRacing-Kalender, in deiner Ortszeit</small></span>
        <div class="sp-slots">${ev.slots.map((t, i) => `<span class="sp-chipx"><b>#${i + 1}</b> ${slotTxt(t)}<button type="button" data-sldel="${i}" title="Entfernen">✕</button></span>`).join("")}</div>
        <div class="tm-actions" style="margin-top:10px">${C.btn("Von Hand einstellen", "sm", 'id="ev-slaus"')}</div></div>`;
    return `
      <div class="sp-grid">
        <label class="sp-f"><span>Erster Tag</span><input class="tm-input" type="date" id="ev-von" value="${ev.von}"></label>
        <label class="sp-f"><span>Letzter Tag<small>leer = nur ein Tag</small></span><input class="tm-input" type="date" id="ev-bis" value="${ev.bis && ev.bis !== ev.von ? ev.bis : ""}"></label>
      </div>
      <div class="sp-f" style="margin-top:14px"><span>Startzeiten</span>
        <div class="sp-zeiten">${ev.zeiten.map((z, i) => `<span class="sp-chipx">${z} Uhr<button type="button" data-zdel="${i}" title="Entfernen">✕</button></span>`).join("")}
          <input class="tm-input" type="time" id="ev-zneu">${C.btn("+ Startzeit", "sm", 'id="ev-zadd"')}</div></div>`;
  }
  function leseWas(ev) {
    const v = (id) => root.querySelector("#" + id);
    if (!v("ev-name")) return;
    ev.name = v("ev-name").value;
    if (v("ev-h")) ev.dauerMin = Math.max(10, Math.round(num(v("ev-h").value) * 60 + num(v("ev-m").value)));
    if (v("ev-runden")) ev.runden = Math.max(1, Math.round(num(v("ev-runden").value, 100)));
    if (v("ev-vorlauf")) ev.vorlauf = Math.max(0, Math.min(600, Math.round(num(v("ev-vorlauf").value, 0))));
    const tv = v("ev-track").value.trim();
    const t = META.tracks.find(x => x.name === tv) || META.tracks.find(x => norm(x.name) === norm(tv));
    ev.trackName = t ? t.name : tv; ev.trackId = t ? t.id : 0;
  }
  function leseWann(ev) {
    const v = (id) => root.querySelector("#" + id);
    if (!v("ev-von")) return;
    ev.von = v("ev-von").value; ev.bis = v("ev-bis").value || ev.von;
    if (ev.bis && ev.von && ev.bis < ev.von) [ev.von, ev.bis] = [ev.bis, ev.von];
  }
  function zeitHinzu(ev) {
    const z = root.querySelector("#ev-zneu").value;
    if (!/^\d{2}:\d{2}$/.test(z)) { C.toast("Uhrzeit eingeben"); return false; }
    if (!ev.zeiten.includes(z)) ev.zeiten.push(z);
    ev.zeiten.sort();
    return true;
  }

  // NEU (18.12.2026): Neues Event auf EINER Seite – 1 Rennen (iRacing), 2 Teams (= Autos), 3 Fahrer, Ankündigung.
  // Event und Autos werden mit einem Knopf zusammen angelegt.
  function eventWizard() {
    // Standard-Notiz für neue Events (kann hier angepasst werden)
    const STANDARD_NOTIZ = "Das nächste Event ist im Teamdashboard unter Rennen → Events angelegt! Schaut mal rein und meldet euch schon mal bei einem Fahrzeug an.\n\nDie Verfügbarkeit hat noch Zeit, die könnt ihr später in Ruhe eintragen. Der Bot erinnert euch rechtzeitig.\n\nKonstanz bis ins Ziel! 🏁";
    const teams = META.teams || [];
    const stdAuto = (META.teamCars || [])[0] || null;
    const w = { name: "", trackId: 0, trackName: "", mode: "zeit", dauerMin: 360, runden: 100, vorlauf: 0, notiz: STANDARD_NOTIZ, channel: "", von: datumWert(Date.now() + 7 * 864e5), bis: "", zeiten: ["14:00"], slots: [],
      teams: [], autos: {}, starts: {}, fahrer: {}, irOffen: !!window.F2FIracing, gewaehlt: false, irHinweis: "" };
    const startVon = (n) => w.starts[n] || startAnpassen(fromLocalInput(w.von + "T" + (w.zeiten[0] || "14:00")), w, true);
    const basisStart = () => w.teams.length ? startVon(w.teams[0]) : (w.slots || []).length ? w.slots[0] : fromLocalInput(w.von + "T" + (w.zeiten[0] || "14:00"));
    const autoVon = (n) => w.autos[n] || (stdAuto ? { id: stdAuto.id, name: stdAuto.name } : { id: 0, name: "" });
    const v = (id) => root.querySelector("#" + id);
    const lese = () => {
      if (v("ev-name")) leseWas(w);
      if (v("ev-von")) leseWann(w);
      if (v("ev-chan")) w.channel = v("ev-chan").value;
      if (v("ev-notiz")) w.notiz = v("ev-notiz").value;
      $$(".sp-wz-team").forEach(box => {
        const n = box.dataset.wt;
        const t = leseStart(box, "wz" + teams.indexOf(n)); if (t) w.starts[n] = t;
        const sel = box.querySelector("[data-wauto]");
        if (sel) { const id = Number(sel.value) || 0; const f = (META.teamCars || []).find(x => x.id === id) || META.cars.find(x => x.id === id); w.autos[n] = f ? { id: f.id, name: f.name } : { id: 0, name: "" }; }
      });
      // Rennstart als Uhrzeit → Minuten nach Serveröffnung (gilt für alle Teams im gleichen Abstand)
      const rs = v("wz-rs");
      if (rs && /^\d{2}:\d{2}$/.test(rs.value)) {
        const b = new Date(basisStart()), [hh, mm] = rs.value.split(":").map(Number);
        let diff = hh * 60 + mm - (b.getHours() * 60 + b.getMinutes());
        if (diff < 0) diff += 1440;
        w.vorlauf = Math.min(600, diff);
      }
    };
    const zeichne = () => {
      const iro = w.irOffen && window.F2FIracing;
      const rennen = iro ? '<div id="ir-box"></div>' : `
        ${window.F2FIracing ? `<div class="sp-wz-gew"><span>${w.gewaehlt ? "Aus dem iRacing-Kalender übernommen – bitte kurz prüfen." : "Eigenes Rennen ohne iRacing-Kalender."}</span>${C.btn(w.gewaehlt ? "Anderes Rennen wählen" : "Doch aus iRacing wählen", "sm", 'id="wz-ir"')}</div>` : ""}
        ${w.irHinweis ? `<div class="ir-hinweis">${esc(w.irHinweis)}</div>` : ""}
        ${wasFelder(w, true)}
        <div class="sp-wz-wann">${wannFelder(w)}</div>`;
      const rsBasis = basisStart();
      const teamsHtml = `
        <div class="sp-teamwahl">${teams.map(n => `<button type="button" class="sp-teamchip ${w.teams.includes(n) ? "on" : ""}" data-team="${esc(n)}" style="--t1:${teamFarbe(n)[0]}"><i></i>${esc(n)}</button>`).join("") || '<span class="tm-muted">Keine Teams eingestellt (Verwaltung → Team &amp; Zugang → Stintplaner).</span>'}</div>
        ${w.teams.map(n => `<div class="sp-wz-team" data-wt="${esc(n)}">
            <b><i style="background:${teamFarbe(n)[0]}"></i>${esc(n)}<em>Rennstart ${uhr(startVon(n) + (w.vorlauf || 0) * 60000)} Uhr</em></b>
            <div class="sp-grid">
              <label class="sp-f"><span>Auto<small>Teamfahrzeuge stehen oben</small></span>${autoAuswahl({ carId: autoVon(n).id, carName: autoVon(n).name }, 'data-wauto="1"')}</label>
              ${startFelder(startVon(n), "wz" + teams.indexOf(n), w)}
            </div></div>`).join("")}
        <div class="sp-wz-rs"><label class="sp-f"><span>Rennstart<small>Server öffnet ${uhr(rsBasis)} Uhr${w.teams.length > 1 ? " (" + esc(w.teams[0]) + ")" : ""} – Training und Quali davor</small></span><input class="tm-input" type="time" id="wz-rs" value="${uhr(rsBasis + (w.vorlauf || 0) * 60000)}"></label>
          ${w.teams.length > 1 ? '<small class="tm-muted">Gilt für alle Teams im gleichen Abstand zur Serveröffnung.</small>' : ""}</div>`;
      const belegt = (uid, n) => w.teams.some(t => t !== n && (w.fahrer[t] || []).includes(uid));
      const fahrerHtml = w.teams.length ? w.teams.map(n => `<div class="sp-wz-fz"><b>${esc(n)}</b><div class="sp-wz-chips">${META.members.filter(m => !belegt(m.id, n)).map(m => {
          const on = (w.fahrer[n] || []).includes(m.id);
          return `<button type="button" class="sp-chip2 ${on ? "on" : ""}" data-fz="${esc(n)}" data-uid="${esc(m.id)}">${on ? "✓ " : ""}${esc(m.name)}</button>`;
        }).join("")}</div></div>`).join("") + '<p class="sp-kurz">Wer schon in einem Team ist, verschwindet beim anderen.</p>'
        : '<p class="tm-muted">Erst oben ein Team antippen.</p>';
      const fahrerZahl = w.teams.reduce((a, n) => a + (w.fahrer[n] || []).length, 0);
      root.innerHTML = `
        <a class="sp-back" href="#stint">← Alle Events</a>
        <div class="sp-wz3">
          <div class="sp-wz3-h"><h3>Neues Event</h3><span>Alles auf einer Seite: drei Fragen, ein Knopf.</span></div>
          <section class="tm-box sp-wz3-q"><div class="sp-wz3-k"><span>1</span><h4>Welches Rennen?</h4><small>${iro ? "Aus dem iRacing-Kalender – Strecke, Länge und Zeitfenster kommen von selbst" : "Name, Strecke, Länge und Zeiten"}</small></div>${rennen}</section>
          <section class="tm-box sp-wz3-q"><div class="sp-wz3-k"><span>2</span><h4>Welche Teams fahren?</h4><small>Antippen – jedes Team ist ein Auto</small></div>${teamsHtml}</section>
          <section class="tm-box sp-wz3-q"><div class="sp-wz3-k"><span>3</span><h4>Wer fährt?</h4><small>Antippen – oder leer lassen, dann tragen sich die Fahrer selbst ein</small></div>${fahrerHtml}</section>
          <section class="tm-box sp-wz3-q"><div class="sp-wz3-k"><span class="ic">${C.ICONS.discord}</span><h4>Ankündigung in Discord</h4><small>${VS() ? "Nach dem Anlegen siehst du die Ankündigung und entscheidest, ob sie rausgeht" : "Beim Anlegen kündigt der Bot das Event in diesem Kanal an"}</small></div>
            <div class="tm-row"><label for="ev-chan">Discord-Kanal</label><select class="tm-select" id="ev-chan"><option value="">Standard${stdKanal() ? " (# " + esc(stdKanal()) + ")" : ""}</option>${(META.channels || []).map(c => `<option value="${c.id}" ${c.id === w.channel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div>
            <div class="tm-row"><label for="ev-notiz">Notiz<small>für die Ankündigung und die Event-Seite</small></label><textarea class="tm-input" id="ev-notiz" rows="4" maxlength="1500" placeholder="z. B. Pflichtstopps, Regeln …">${esc(w.notiz)}</textarea></div>
          </section>
          <div class="sp-wz3-fuss">
            <span class="sp-wz3-sum"><b>${esc(w.name || "Noch kein Rennen gewählt")}</b><small>${w.teams.length} ${w.teams.length === 1 ? "Auto" : "Autos"} · ${fahrerZahl} Fahrer · danach tragen alle ihre Zeit ein, der Stintplan rechnet sich von selbst</small></span>
            <a class="sp-back" href="#stint">Abbrechen</a>
            <button type="button" class="sp-btn2 rot" id="wz-done"><b>Event anlegen</b><small>${w.teams.length ? "Autos werden gleich mit angelegt" : "Autos kannst du auch später anlegen"}</small></button>
          </div>
        </div>`;
      // iRacing-Kalender direkt auf der Seite
      if (iro) window.F2FIracing.zeige(v("ir-box"), {
        C, tracks: META.tracks,
        onZurueck: () => { lese(); w.irOffen = false; w.gewaehlt = false; zeichne(); },
        onPick: (ev) => { lese(); const { hinweis, slots, ...felder } = ev; Object.assign(w, felder); slotsSetzen(w, slots); w.irHinweis = hinweis; w.irOffen = false; w.gewaehlt = true; w.starts = {}; zeichne(); C.toast("Aus iRacing übernommen, bitte kurz prüfen", true); }
      });
      if (v("wz-ir")) v("wz-ir").onclick = () => { lese(); w.irOffen = true; zeichne(); };
      $$("#ev-mode [data-m]").forEach(b => b.onclick = () => { lese(); w.mode = b.dataset.m; zeichne(); });
      if (v("ev-zadd")) v("ev-zadd").onclick = () => { lese(); if (zeitHinzu(w)) zeichne(); };
      $$("[data-zdel]").forEach(b => b.onclick = () => { lese(); w.zeiten.splice(Number(b.dataset.zdel), 1); zeichne(); });
      $$("[data-sldel]").forEach(b => b.onclick = () => { lese(); const sl = [...w.slots]; sl.splice(Number(b.dataset.sldel), 1); slotsSetzen(w, sl); zeichne(); });
      if (v("ev-slaus")) v("ev-slaus").onclick = () => { lese(); w.slots = []; zeichne(); };
      $$(".sp-wz-team").forEach(box => {
        bindStartFelder(box, "wz" + teams.indexOf(box.dataset.wt));
        box.querySelectorAll("select,input").forEach(el => el.addEventListener("change", () => { lese(); zeichne(); }));
      });
      if (v("wz-rs")) v("wz-rs").onchange = () => { lese(); zeichne(); };
      if (v("ev-von")) ["ev-von", "ev-bis"].forEach(id => { const el = v(id); if (el) el.onchange = () => { lese(); w.starts = {}; zeichne(); }; });
      $$("[data-team]").forEach(b => b.onclick = () => {
        lese();
        const n = b.dataset.team;
        if (w.teams.includes(n)) { w.teams = w.teams.filter(x => x !== n); delete w.fahrer[n]; }
        else if (w.teams.length >= 4) return C.toast("Maximal 4 Autos");
        else {
          w.teams.push(n);
          // beim ersten Team fährst du selbst mit (abwählbar)
          if (w.teams.length === 1 && !Object.values(w.fahrer).some(l => l.includes(C.ME.user.id))) w.fahrer[n] = [C.ME.user.id];
        }
        zeichne();
      });
      $$("[data-fz]").forEach(b => b.onclick = () => {
        lese();
        const n = b.dataset.fz, uid = b.dataset.uid, l = w.fahrer[n] || (w.fahrer[n] = []);
        if (l.includes(uid)) l.splice(l.indexOf(uid), 1);
        else if (l.length >= 8) return C.toast("Maximal 8 Fahrer pro Auto");
        else l.push(uid);
        zeichne();
      });
      v("wz-done").onclick = async () => {
        lese();
        if (!w.name.trim()) return C.toast("Bitte ein Rennen wählen oder einen Eventnamen eintragen");
        if (!(w.slots || []).length && !w.von) return C.toast("Bitte den ersten Tag wählen");
        if (!(w.slots || []).length && !w.zeiten.length) return C.toast("Bitte mindestens eine Startzeit hinzufügen");
        const b = v("wz-done"); b.disabled = true;
        try {
          const ersterStart = w.teams.length ? Math.min(...w.teams.map(startVon)) : basisStart();
          const still = VS() ? { still: true } : {};
          const r = await C.api("/stint/event", { method: "POST", body: { event: { name: w.name, trackId: w.trackId, trackName: w.trackName, mode: w.mode, dauerMin: w.dauerMin, runden: w.runden, vorlauf: w.vorlauf || 0, notiz: w.notiz, channel: w.channel, von: w.von, bis: w.bis || w.von, zeiten: w.zeiten, slots: w.slots, start: ersterStart }, ...still } });
          const angelegt = [];
          for (const n of w.teams) {
            const a = autoVon(n);
            const drivers = (w.fahrer[n] || []).map(uid => { const name = memberName(uid); return { uid, name, g61: g61Vorschlag(uid, name), pace: 0, fuel: 0 }; });
            await C.api("/stint/car", { method: "POST", body: { id: r.id, car: { name: n, carId: a.id, carName: a.name, start: startVon(n), pit: { ...PIT_STD }, drivers, stints: [] }, ...still } })
              .then(x => angelegt.push({ key: x.key, name: n, uids: drivers.map(d => d.uid).filter(u => u !== (S.me || (C.ME && C.ME.user && C.ME.user.id))) })).catch(x => C.toast(n + ": " + x.message));
          }
          if (window.F2FEvNav) window.F2FEvNav.refresh();
          location.hash = "stint/" + r.id;
          if (VS()) { C.toast("Event angelegt", true); neuesEventPosten(r.id, w.name, angelegt); return; }
          C.toast(r.info || "Event angelegt", !r.warn);
          if (r.warn) S.evHinweis = { id: r.id, txt: r.info };
        } catch (x) { C.toast(x.message); b.disabled = false; }
      };
    };
    zeichne();
  }

  // Neues Event ist angelegt (ohne Discord): Ankündigung und „Du bist eingeteilt“ zeigen, erst „Senden“ schickt sie (NEU 18.12.2026)
  async function neuesEventPosten(id, name, autos) {
    const teile = [];
    try { (await vorschau("/stint/ankuendigen", { id })).forEach(n => teile.push({ ...n, ueber: "Ankündigung", art: "ankuendigen" })); } catch (x) { /* kein Kanal: keine Ankündigung */ }
    for (const a of autos) {
      if (!a.uids.length) continue;
      try { (await vorschau("/stint/nachricht", { id, key: a.key, art: "eingeteilt", uids: a.uids })).forEach(n => teile.push({ ...n, ueber: "Einteilung " + a.name, art: "eingeteilt", key: a.key, uids: a.uids })); } catch (x) { /* nichts */ }
    }
    if (!teile.length) return;
    await dc({ titel: "„" + name + "“ in Discord ankündigen?", text: "Das Event ist angelegt. Diese " + (teile.length === 1 ? "Nachricht kann" : teile.length + " Nachrichten können") + " jetzt an Discord gehen:", nachrichten: teile,
      knoepfe: [{ t: "Nicht senden" }, { t: teile.length === 1 ? "Senden" : "Alle senden", w: "senden", rot: true }],
      aktion: async () => {
        for (const n of teile) {
          if (n.art === "fertig") continue;
          if (n.art === "ankuendigen") await C.api("/stint/ankuendigen", { method: "POST", body: { id } });
          else await C.api("/stint/nachricht", { method: "POST", body: { id, key: n.key, art: "eingeteilt", uids: n.uids } });
          n.art = "fertig";
        }
        C.toast("In Discord gepostet", true);
      } });
  }

  // Event bearbeiten: alles auf einer Seite, speichert automatisch
  function eventForm(p) {
    const ev = { name: p.name, trackId: p.trackId, trackName: p.trackName, mode: p.mode, dauerMin: p.dauerMin, runden: p.runden, vorlauf: p.vorlauf || 0, notiz: p.notiz || "", channel: p.channel || "", von: p.von || "", bis: p.bis || "", zeiten: [...(p.zeiten || [])], slots: [...(p.slots || [])] };
    const sig = (c) => JSON.stringify({ ...c, schedule: undefined, crev: undefined });
    const orig = {}, origFahrer = {};
    let cars = p.cars.map(c => { orig[c.key] = sig(c); origFahrer[c.key] = c.drivers.map(d => d.uid); return kopie(c); });
    let evSig = JSON.stringify(ev);
    const teams = META.teams || [];
    let stTxt = "", stCls = "", t = null, laeuft = false;
    const v = (id) => root.querySelector("#" + id);
    const status = (txt, cls) => { stTxt = txt; stCls = cls || ""; const el = v("ev-stat"); if (el) { el.textContent = txt; el.className = "sp-save " + stCls; } };
    const sync = () => {
      if (!v("ev-name")) return;
      leseWas(ev); leseWann(ev);
      ev.notiz = v("ev-notiz").value; ev.channel = v("ev-chan").value;
      $$(".sp-ecar").forEach(box => {
        const c = cars[Number(box.dataset.i)];
        const ts = box.querySelector("[data-e=team]"); if (ts) c.name = ts.value;
        const id = Number(box.querySelector("[data-e=car]").value) || 0;
        const f = (META.teamCars || []).find(x => x.id === id) || META.cars.find(x => x.id === id);
        c.carId = f ? f.id : (id || 0); c.carName = f ? f.name : (id ? c.carName : "");
        const st = leseStart(box, "c" + box.dataset.i); if (st) c.start = st;
      });
    };
    const plane = () => { status("Speichert …", "laeuft"); clearTimeout(t); t = setTimeout(speichern, 700); };
    async function speichern() {
      t = null;
      if (laeuft) { clearTimeout(t); t = setTimeout(speichern, 400); return; }
      sync();
      if (!ev.name.trim()) return status("Eventname fehlt", "err");
      if (new Set(cars.map(c => c.name)).size !== cars.length) return status("Ein Team ist doppelt", "err");
      laeuft = true;
      try {
        // Rennstart oder Renndauer geändert: Stintzeiten (für die Erinnerungen) bei allen Fahrzeugen neu rechnen
        const altEv = JSON.parse(evSig), zeitNeu = ["vorlauf", "mode", "dauerMin", "runden"].some(k => ev[k] !== altEv[k]);
        if (JSON.stringify(ev) !== evSig) {
          await C.api("/stint/event", { method: "POST", body: { id: p.id, event: { ...ev, start: cars.length ? Math.min(...cars.map(c => c.start)) : fromLocalInput((ev.von || datumWert(Date.now())) + "T" + (ev.zeiten[0] || "14:00")) } } });
          evSig = JSON.stringify(ev);
        }
        const altPlan = S.plan;
        S.plan = { ...p, ...ev, cars };
        for (const c of cars) {
          if (orig[c.key] === sig(c) && !zeitNeu) continue;
          c.schedule = rechne(c, null).rows.filter(x => !x.real).map(x => ({ i: x.i, u: x.uid, v: Math.round(x.von) }));
          const r = await C.api("/stint/car", { method: "POST", body: { id: p.id, crev: c.crev || 0, car: c, ...(VS() ? { still: true } : {}) } });
          c.crev = r.crev; orig[c.key] = sig(c);
          const jetzt = c.drivers.map(d => d.uid), f = fahrerDiff(origFahrer[c.key] || [], jetzt);
          origFahrer[c.key] = jetzt;
          fahrerNachricht(p.id, c.key, f.neu, f.weg);
        }
        S.plan = altPlan;
        status("✓ Gespeichert", "ok");
        if (window.F2FEvNav) window.F2FEvNav.refresh();
      } catch (x) { status("Nicht gespeichert", "err"); C.toast(x.message); }
      finally { laeuft = false; }
    }
    const zeichne = () => {
      const vergeben = (n, c) => cars.some(x => x !== c && x.name === n);
      root.innerHTML = `
        <div class="sp-head"><a class="sp-back" href="#stint/${esc(p.id)}" id="ev-fertig0">← Zurück zum Event</a>
          <div class="sp-title"><h3>Event bearbeiten</h3><small>Änderungen werden automatisch gespeichert</small></div>
          <div class="sp-actions"><span class="sp-save ${stCls}" id="ev-stat">${esc(stTxt)}</span><a class="tm-btn red" href="#stint/${esc(p.id)}" id="ev-fertig"><span>Fertig</span></a></div></div>
        <div class="tm-box"><h5>Was wird gefahren?</h5>${wasFelder(ev)}
          <div class="tm-row"><label for="ev-chan">Discord-Kanal</label><select class="tm-select" id="ev-chan"><option value="">Standard${stdKanal() ? " (# " + esc(stdKanal()) + ")" : ""}</option>${(META.channels || []).map(c => `<option value="${c.id}" ${c.id === ev.channel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div>
          <div class="tm-row"><label for="ev-notiz">Notizen</label><textarea class="tm-input" id="ev-notiz" rows="3" maxlength="1500" placeholder="z. B. Pflichtstopps, Regeln …">${esc(ev.notiz)}</textarea></div>
        </div>
        <div class="tm-box"><h5>Wann wird gefahren?</h5>
          ${window.F2FIracing ? `<div class="ir-start">${C.btn("🏁 Zeitfenster aus iRacing", "red sm", 'id="ev-ir"')}<small>übernimmt Tag und Uhrzeit wie im iRacing-Kalender, Name und Strecke bleiben</small></div><div id="ev-ir-box"></div>` : ""}
          ${wannFelder(ev)}</div>
        <div class="tm-box" ${cars.length ? "" : "hidden"}><h5>Fahrzeuge</h5>
          ${cars.map((c, i) => `<div class="sp-ecar" data-i="${i}">
            <div class="sp-ecar-h"><span class="sp-ecar-emb">${silhouette(c.name)}</span><b>${esc(c.name)}</b><button type="button" class="sp-iconbtn" data-cdel="${i}" title="Fahrzeug löschen">✕</button></div>
            <div class="sp-ecar-grid">
              <label class="sp-f"><span>Team</span><select class="tm-select" data-e="team">${[...new Set([c.name, ...teams].filter(Boolean))].map(n => `<option value="${esc(n)}" ${n === c.name ? "selected" : ""} ${vergeben(n, c) ? "disabled" : ""}>${esc(n)}</option>`).join("")}</select></label>
              <label class="sp-f"><span>Fahrzeug</span>${autoAuswahl(c, 'data-e="car"')}</label>
              ${startFelder(c.start, "c" + i, ev)}
            </div>
            <div class="sp-chips">${c.drivers.map((d, di) => `<span class="sp-chipx">${ava(d.uid, 22)}${esc(memberName(d.uid))}<button type="button" data-rmd="${i}:${di}" title="Austragen">✕</button></span>`).join("")}
              ${c.drivers.length < 8 ? `<select class="tm-select" data-addd="${i}"><option value="">+ Fahrer</option>${META.members.filter(mm => !c.drivers.some(d => d.uid === mm.id)).map(mm => `<option value="${mm.id}">${esc(mm.name)}${mm.gast ? " (Gast)" : ""}</option>`).join("")}</select>` : ""}
            </div>
          </div>`).join("")}
        </div>
        ${S.canDelete ? `<div class="tm-actions">${C.btn("Event löschen", "sm", 'id="ev-del"')}</div>` : ""}`;
      // jede Änderung speichert automatisch
      root.querySelectorAll("input,select,textarea").forEach(el => {
        if (el.id === "ev-zneu" || el.dataset.addd !== undefined) return;
        el.addEventListener(el.matches("input[type=text],input:not([type]),textarea") ? "input" : "change", plane);
      });
      $$(".sp-ecar").forEach(box => bindStartFelder(box, "c" + box.dataset.i));
      const nachziehen = (zeitAuch) => cars.forEach(c => { c.start = startAnpassen(c.start, ev, zeitAuch); });
      $$("#ev-mode [data-m]").forEach(b => b.onclick = () => { sync(); ev.mode = b.dataset.m; zeichne(); plane(); });
      ["ev-von", "ev-bis"].forEach(id => v(id) && v(id).addEventListener("change", () => { sync(); nachziehen(false); zeichne(); plane(); }));
      if (v("ev-zadd")) v("ev-zadd").onclick = () => { sync(); const erste = !ev.zeiten.length; if (!zeitHinzu(ev)) return; if (erste) nachziehen(true); zeichne(); plane(); };
      $$("[data-zdel]").forEach(b => b.onclick = () => { sync(); ev.zeiten.splice(Number(b.dataset.zdel), 1); nachziehen(true); zeichne(); plane(); });
      // Zeitfenster aus iRacing: einzeln entfernen, ganz abschalten oder neu aus dem Kalender holen
      $$("[data-sldel]").forEach(b => b.onclick = () => { sync(); const sl = [...ev.slots]; sl.splice(Number(b.dataset.sldel), 1); slotsSetzen(ev, sl); nachziehen(true); zeichne(); plane(); });
      if (v("ev-slaus")) v("ev-slaus").onclick = () => { sync(); ev.slots = []; zeichne(); plane(); };
      if (v("ev-ir")) v("ev-ir").onclick = () => {
        sync();
        window.F2FIracing.zeige(v("ev-ir-box"), {
          C, tracks: META.tracks,
          onZurueck: () => zeichne(),
          onPick: (e) => {
            if (e.slots && e.slots.length) slotsSetzen(ev, e.slots);
            else { ev.slots = []; ev.von = e.von; ev.bis = e.bis; if (e.zeiten.length) ev.zeiten = e.zeiten; }
            nachziehen(true); zeichne(); plane();
            C.toast(e.slots && e.slots.length ? e.slots.length + " Zeitfenster übernommen" : "Zeitraum übernommen, Startzeiten bitte prüfen", true);
          }
        });
      };
      $$("[data-e=team]").forEach(s => s.addEventListener("change", () => { sync(); zeichne(); }));
      const gleich = () => { clearTimeout(t); status("Speichert …", "laeuft"); speichern(); };
      $$("[data-rmd]").forEach(b => b.onclick = () => { sync(); const [ci, di] = b.dataset.rmd.split(":").map(Number); cars[ci].drivers.splice(di, 1); cars[ci].stints = (cars[ci].stints || []).map(s => ({ ...s, d: "" })); zeichne(); gleich(); });
      $$("[data-addd]").forEach(s => s.onchange = () => {
        if (!s.value) return;
        sync();
        const c = cars[Number(s.dataset.addd)], name = memberName(s.value);
        c.drivers.push({ uid: s.value, name, g61: g61Vorschlag(s.value, name), pace: 0, fuel: 0, src: "", quelle: "" });
        zeichne(); gleich();
      });
      $$("[data-cdel]").forEach(b => b.onclick = async () => {
        sync();
        const c = cars[Number(b.dataset.cdel)];
        if (!confirm("Fahrzeug „" + c.name + "“ wirklich löschen? Das geht nicht rückgängig.")) return;
        try { await C.api("/stint/car/delete", { method: "POST", body: { id: p.id, key: c.key } }); cars = cars.filter(x => x !== c); status("✓ Fahrzeug gelöscht", "ok"); zeichne(); if (window.F2FEvNav) window.F2FEvNav.refresh(); }
        catch (x) { C.toast(x.message); }
      });
      const fertig = async (e) => { if (t || laeuft) { e.preventDefault(); clearTimeout(t); await speichern(); location.hash = "stint/" + p.id; } };
      v("ev-fertig").onclick = fertig; v("ev-fertig0").onclick = fertig;
      const del = v("ev-del");
      if (del) del.onclick = async () => {
        if (!confirm("Dieses Event mit allen Fahrzeugen wirklich löschen? Das geht nicht rückgängig.")) return;
        try { const r = await C.api("/stint/plan/delete", { method: "POST", body: { id: p.id } }); C.toast(r.info, true); if (window.F2FEvNav) window.F2FEvNav.refresh(); location.hash = "stint"; }
        catch (x) { C.toast(x.message); }
      };
    };
    zeichne();
  }

  /* ================================================================
     EVENT-SEITE (Fahrzeuge & Teams, Zeitplan, Notizen)
     ================================================================ */
  // Aufgaben auf der Event-Seite: was muss ICH tun?
  function evAufgaben(p, infos, istDrin) {
    let liste = [];
    if (!p.cars.length) return `<div class="sp-tasks"><div class="sp-task ich"><i class="sp-task-dot"></i><span>Noch kein Fahrzeug angelegt</span><a class="tm-btn red sm" href="#stint/${esc(p.id)}/neu"><span>Fahrzeug anlegen →</span></a></div></div>`;
    if (!istDrin) return `<div class="sp-tasks"><div class="sp-task ich"><i class="sp-task-dot"></i><span>Du fährst noch nicht mit. Such dir unten ein Fahrzeug aus.</span></div></div>`;
    const info = infos.find(x => x.c === istDrin);
    liste = aufgaben(istDrin, info ? info.r : null).filter(t => t.ich && t.a !== "join");
    if (!liste.length) return `<div class="sp-tasks"><div class="sp-task ok"><i class="sp-task-dot ok"></i><span>Bei dir ist alles erledigt (${esc(istDrin.name)}).</span><a class="tm-btn sm" href="#stint/${esc(p.id)}/${esc(istDrin.key)}"><span>Mein Fahrzeug →</span></a></div></div>`;
    return `<div class="sp-tasks">${liste.map(t => `<div class="sp-task ich"><i class="sp-task-dot"></i><span>${esc(t.t)}</span><button type="button" class="tm-btn red sm" data-evtask="${esc(istDrin.key)}|${t.a}"><span>${esc(t.b)} →</span></button></div>`).join("")}</div>`;
  }
  function renderEvent() {
    const p = S.plan, now = Date.now();
    const infos = p.cars.map(c => { const r = rechne(c, liveFuer(c)); return { c, r, st: carStatus(c, r) }; });
    const fertig = infos.filter(x => x.st[0] === "ok").length;
    const modelle = [...new Set(p.cars.map(c => c.carName).filter(Boolean))];
    const laenge = p.mode === "runden" ? p.runden + " Runden" : dauer(p.dauerMin * 60000).replace(" 00 min", "").replace(" h", " Stunden");
    const istDrin = p.cars.find(c => c.drivers.some(d => d.uid === S.me));
    const status = now < p.start ? "Kommendes Event" : infos.some(x => istLive(x.c)) ? "Aktives Event" : "Vergangenes Event";
    if (S.evTab !== "zeit") S.evTab = "autos";   // GEÄNDERT (18.12.2026): nur noch Fahrzeuge + Zeitplan, die Notiz steht direkt oben

    const karte = ({ c, r, st }) => {
      const nx = r.rows.find(x => x.von >= now - 60000 && !x.real) || null;
      const ich = c.drivers.some(d => d.uid === S.me);
      const fahrer = c.drivers.map(d => { const a = fahrerAv(d.uid, c); return `<div class="sp-drvline ${d.uid === S.me ? "ich" : ""}">${ava(d.uid, 24)}<i class="sp-av-dot ${a}"></i><span>${esc(memberName(d.uid))}</span><em class="${a}">${AVTXT[a]}</em></div>`; }).join("") || '<div class="tm-muted">Noch niemand eingetragen</div>';
      const offen = st[2] && st[2].length;
      return `<div class="sp-vcard sp-vc2" data-open="${esc(c.key)}" tabindex="0" role="link" style="--team:${teamFarbe(c.name)[0]}">
        <div class="sp-vc-kopf">
          <div class="sp-vcard-pic">${silhouette(c.name)}</div>
          <div class="sp-vc-titel"><b title="${esc(c.name)}">${esc(c.name)}</b>
            <div class="sp-vc-fakten"><span>${C.ICONS.car}${esc(c.carName || "Fahrzeug offen")}</span><span>${C.ICONS.clock}${p.vorlauf ? "Server " + tagUhr(serverStart(c)) + " · Rennstart " + uhr(carStart(c)) : tagUhr(carStart(c))}</span></div></div>
          <span class="sp-st ${st[0]}">${st[1]}</span>
          <div class="sp-vcard-go">›</div>
        </div>
        <div class="sp-vc-teile">
          <div class="sp-vc-teil"><div class="sp-mini-h">Fahrer (${c.drivers.length})</div>${fahrer}</div>
          <div class="sp-vc-teil"><div class="sp-mini-h">Nächster Stint</div>${nx
            ? `<div class="sp-nx">${C.ICONS.clock}<span><b>Stint ${nx.i + 1} · ${uhr(nx.von)} Uhr</b><br><small>Fahrer: <b>${esc(nx.name || "noch offen")}</b></small></span></div>`
            : '<div class="tm-muted">Kein weiterer Stint</div>'}</div>
          <div class="sp-vc-teil"><div class="sp-mini-h">${offen ? "Offen" : "Stand"}</div>${offen ? statusListe(st) : '<div class="sp-vc-ok">Alles eingetragen</div>'}
            ${ich ? "" : `<button type="button" class="tm-btn sm" data-join="${esc(c.key)}"><span>Mitfahren</span></button>`}</div>
        </div>
      </div>`;
    };
    const zeitplan = () => {
      const alle = infos.flatMap(({ c, r }) => r.rows.map(x => ({ ...x, car: c })));
      alle.sort((a, b) => a.von - b.von);
      if (!alle.length) return '<div class="tm-box"><p class="tm-muted">Noch keine Stints berechenbar. In den Fahrzeugen Fahrer, Rundenzeiten und Sprit eintragen.</p></div>';
      return `<div class="sp-tbl-wrap"><table class="sp-tbl"><thead><tr><th>Zeit</th><th>Fahrzeug</th><th>Stint</th><th>Fahrer</th><th>Runden</th></tr></thead><tbody>
        ${alle.map(x => `<tr class="${x.real ? "real " + x.real : ""}"><td>${tagUhr(x.von)}<small>bis ${uhr(x.bis)}</small></td><td><b>${esc(x.car.name)}</b></td><td>${x.i + 1}</td><td><div class="sp-fz">${x.uid ? `<span class="sp-dot ${VCOL[verfuegbar(x.uid, x.von, x.bis, x.car)] || ""}"></span>` : ""}${esc(x.name || "–")}</div></td><td>${x.laps}</td></tr>`).join("")}
      </tbody></table></div>`;
    };
    // Knöpfe mit Erklärung: was passiert beim Klick
    const knopf = (id, titel, unter, rot, attr = "") => `<button type="button" class="sp-btn2${rot ? " rot" : ""}" id="${id}" ${attr}><b>${esc(titel)}</b><small>${esc(unter)}</small></button>`;
    root.innerHTML = `
      <a class="sp-back" href="#stint">← Alle Events</a>
      <section class="sp-hero" style="--img:url('/team/bilder/f2f-cars.webp')">
        <div class="sp-hero-in">
          <span class="sp-hero-tag">${status}</span>
          <h3>${esc(p.name)} <a class="sp-pen" href="#stint/${esc(p.id)}/bearbeiten" title="Event bearbeiten">✎</a></h3>
          <div class="sp-hero-facts">
            <span>${C.ICONS.calendar}${zeitraumText(p) || datumLang(p.start)}</span>
            <span>${C.ICONS.clock}${(p.zeiten || []).length ? "Startzeiten: " + p.zeiten.join(", ") + " Uhr" : uhr(p.start) + " Uhr (Start)"}${p.vorlauf ? " · Rennstart " + p.vorlauf + " Min. nach Serverstart" : ""}</span>
            <span>${C.ICONS.flag}${laenge}</span>
            <span>${C.ICONS.pin}${esc(p.trackName || "Strecke offen")}</span>
            <span>${C.ICONS.car}${modelle.length ? esc(modelle.join(", ")) : "Fahrzeuge offen"}</span>
          </div>
        </div>
        <div class="sp-hero-st"><b>Planungsstatus</b><span>${fertig} / ${p.cars.length} Fahrzeuge fertig</span><div class="sp-bar"><i style="width:${p.cars.length ? Math.round(fertig / p.cars.length * 100) : 0}%"></i></div></div>
      </section>
      ${p.notiz ? `<div class="tm-box sp-notizbox"><h5>Notiz</h5><p class="sp-notiz">${esc(p.notiz)}</p></div>` : ""}
      ${S.evHinweis && S.evHinweis.id === p.id ? `<div class="sp-tasks"><div class="sp-task warn"><i class="sp-task-dot"></i><span>${esc(S.evHinweis.txt)}</span><button type="button" class="tm-btn sm" id="sp-ank2"><span>Nochmal posten</span></button><button type="button" class="sp-iconbtn" id="sp-hinweg" title="Ausblenden">✕</button></div></div>` : ""}
      ${evAufgaben(p, infos, istDrin)}
      <div class="sp-evakt">
        ${istDrin ? `<a class="sp-btn2 rot" href="#stint/${esc(p.id)}/${esc(istDrin.key)}"><b>Mein Fahrzeug: ${esc(istDrin.name)}</b><small>Plan und deine Zeit</small></a>` : ""}
        <a class="sp-btn2" href="#stint/${esc(p.id)}/bearbeiten"><b>Event bearbeiten</b><small>Name, Zeiten, Autos</small></a>
        ${knopf("sp-ank", "In Discord ankündigen", "du siehst vorher, was rausgeht")}
        ${p.cars.length ? knopf("sp-post", "Plan in Discord", "mit Vorschau", false, META.channel || p.channel ? "" : 'disabled title="Kein Discord-Kanal eingestellt"') + knopf("sp-erinn", "Fehlende erinnern", "du siehst vorher, wer gepingt wird") : ""}
      </div>
      ${VS() ? '<div id="sp-auto"></div>' : ""}
      <div class="g6-tabs sp-tabs">${[["autos", "Fahrzeuge (" + p.cars.length + ")"], ["zeit", "Zeitplan"]].map(([k, l]) => `<button type="button" data-evtab="${k}" class="${S.evTab === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <div id="sp-evbody">
        ${S.evTab === "zeit" ? zeitplan()
          : `${p.cars.length < 4 ? `<div class="sp-vhead"><span></span><a class="sp-btn2" href="#stint/${esc(p.id)}/neu"><b>+ Fahrzeug anlegen</b><small>weiteres Team für dieses Event</small></a></div>` : ""}
             ${infos.length ? `<div class="sp-vlist">${infos.map(karte).join("")}</div>` : '<div class="tm-box"><p class="tm-muted">Noch kein Fahrzeug. Lege das erste an und wähle dein Team.</p></div>'}`}
      </div>`;
    $$("[data-evtab]").forEach(b => b.onclick = () => { S.evTab = b.dataset.evtab; renderEvent(); });
    $$("[data-evtask]").forEach(b => b.onclick = () => { const [k, st] = b.dataset.evtask.split("|"); S.key = null; S.nextStep = st; location.hash = "stint/" + p.id + "/" + k; });
    $$("[data-open]").forEach(el => {
      const go = () => (location.hash = "stint/" + p.id + "/" + el.dataset.open);
      el.onclick = (e) => { if (!e.target.closest("button")) go(); };
      el.onkeydown = (e) => { if (e.key === "Enter") go(); };
    });
    $$("[data-join]").forEach(b => b.onclick = async (e) => {
      e.stopPropagation();
      if (istDrin && !confirm("Du bist schon in „" + istDrin.name + "“. Trotzdem zusätzlich hier mitfahren?")) return;
      b.disabled = true;
      try { const r = await C.api("/stint/join", { method: "POST", body: { id: p.id, key: b.dataset.join } }); C.toast(r.info, true); S.key = null; S.nextStep = "verf"; location.hash = "stint/" + p.id + "/" + b.dataset.join; }
      catch (x) { C.toast(x.message); b.disabled = false; }
    });
    const ank = $("#sp-ank"); if (ank) ank.onclick = () => ankuendigen(p, renderEvent);
    const ank2 = $("#sp-ank2"); if (ank2) ank2.onclick = () => ankuendigen(p, renderEvent);
    const hw = $("#sp-hinweg"); if (hw) hw.onclick = () => { S.evHinweis = null; renderEvent(); };
    const er = $("#sp-erinn"); if (er) er.onclick = () => erinnern(p);
    const po = $("#sp-post"); if (po) po.onclick = () => planPosten(p);
    ladeAuto(p);
  }

  /* ---------------- Discord: jede Nachricht vorher ansehen (NEU 18.12.2026) ----------------
     Mit dem neuen Worker (META.vorschau) kommt der genaue Text vom Worker, gesendet wird erst nach „Senden“.
     Mit dem alten Worker bleibt alles wie vorher (Beschreibung statt genauer Vorschau). */
  const VS = () => !!(META && META.vorschau && C && C.discord);
  function kanalName() { const id = (S.plan && S.plan.channel) || META.channel; const k = (META.channels || []).find(c => c.id === id); return k ? k.name : ""; }
  const kanalVon = (id) => { const k = (META.channels || []).find(c => c.id === id); return k ? k.name : ""; };
  const dc = (o) => C.discord.dialog({ kanal: kanalVon, name: memberName, ...o });
  const SENDEN = [{ t: "Abbrechen" }, { t: "Senden", w: "senden", rot: true }];
  const dcNachricht = (html) => `<div class="sp-dc"><img src="/team/bilder/f2f-logo.webp" alt=""><div><b>F2F Bot</b><div class="sp-dc-txt">${html}</div></div></div>`;
  function vorschauDialog(titel, inhalt, knopfText, senden) {
    const alt = document.getElementById("sp-dlg"); if (alt) alt.remove();
    const d = document.createElement("div");
    d.id = "sp-dlg"; d.className = "sp-dlg";
    d.innerHTML = `<div class="sp-dlg-in" role="dialog" aria-modal="true" aria-label="${esc(titel)}"><h4>${esc(titel)}</h4>${inhalt}
      <div class="sp-dlg-akt"><button type="button" class="tm-btn" data-x="1"><span>Abbrechen</span></button><button type="button" class="tm-btn red" data-ok="1"><span>${esc(knopfText)}</span></button></div></div>`;
    document.body.appendChild(d);
    const taste = (e) => { if (e.key === "Escape") zu(); };
    const zu = () => { d.remove(); document.removeEventListener("keydown", taste); };
    document.addEventListener("keydown", taste);
    d.onclick = (e) => { if (e.target === d || e.target.closest("[data-x]")) zu(); };
    const ok = d.querySelector("[data-ok]");
    ok.focus();
    ok.onclick = async () => { ok.disabled = true; try { await senden(); zu(); } catch (x) { C.toast(x.message); ok.disabled = false; } };
  }
  // erst die Vorschau vom Worker holen (nichts wird gespeichert oder gesendet)
  const vorschau = (pfad, body) => C.api(pfad, { method: "POST", body: { ...body, vorschau: true } }).then(r => r.vorschau || []);
  // Plan posten: die Zeilen baut der Planer selbst – genau die gehen raus
  async function planPosten(p) {
    const cars = p.cars.map(c => { const r = rechne(c, liveFuer(c)); return { name: c.name + (c.carName ? " · " + c.carName : "") + " · Rennstart " + tagUhr(carStart(c)), lines: r.rows.map(s => `${s.i + 1}. ${uhr(s.von)} bis ${uhr(s.bis)} · ${s.name} · ${s.laps} Rd.`) }; });
    const senden = async () => { const x = await C.api("/stint/post", { method: "POST", body: { id: p.id, cars } }); C.toast(x.info, true); };
    if (VS()) {
      let n; try { n = await vorschau("/stint/post", { id: p.id, cars }); } catch (x) { return C.toast(x.message); }
      return dc({ titel: "Plan in Discord posten", nachrichten: n, knoepfe: SENDEN, aktion: senden });
    }
    const k = kanalName();
    vorschauDialog("Plan in Discord posten", `<p class="sp-kurz">${k ? "Kanal: # " + esc(k) + ". " : ""}Diese Zeilen gehen raus:</p>` + dcNachricht(cars.map(x => `<b>${esc(x.name)}</b><br>${x.lines.length ? x.lines.map(esc).join("<br>") : "Noch keine Stints"}`).join("<br><br>")),
      "Jetzt posten", senden);
  }
  async function ankuendigen(p, nachher) {
    const senden = async () => { const x = await C.api("/stint/ankuendigen", { method: "POST", body: { id: p.id } }); C.toast(x.info, true); S.evHinweis = null; if (nachher) nachher(); };
    if (VS()) {
      let n; try { n = await vorschau("/stint/ankuendigen", { id: p.id }); } catch (x) { return C.toast(x.message); }
      return dc({ titel: "Event in Discord ankündigen", nachrichten: n, knoepfe: SENDEN, aktion: senden });
    }
    const k = kanalName();
    vorschauDialog("Event in Discord ankündigen", `<p class="sp-kurz">Der Bot kündigt „${esc(p.name)}“${k ? " in # " + esc(k) : ""} an – mit den Event-Infos${p.notiz ? " und dieser Notiz" : ""}.</p>${p.notiz ? dcNachricht(esc(p.notiz).replace(/\n/g, "<br>")) : ""}`,
      "Jetzt ankündigen", senden);
  }
  async function erinnern(p) {
    const senden = async () => { const x = await C.api("/stint/erinnern", { method: "POST", body: { id: p.id } }); C.toast(x.info, true); };
    if (VS()) {
      let r; try { r = await C.api("/stint/erinnern", { method: "POST", body: { id: p.id, vorschau: true } }); } catch (x) { return C.toast(x.message); }
      if (!(r.vorschau || []).length) return C.toast(r.info || "Niemandem fehlt etwas, keine Erinnerung nötig", true);
      return dc({ titel: "Fehlende in Discord erinnern", nachrichten: r.vorschau, knoepfe: SENDEN, aktion: senden });
    }
    const l = [];
    for (const c of p.cars) for (const d of c.drivers) {
      const was = [];
      if (fahrerAv(d.uid, c) === "fehlt") was.push("Zeit fehlt");
      if (!(d.pace > 0 && d.fuel > 0)) was.push("Pace/Sprit fehlt");
      if (was.length) l.push(memberName(d.uid) + " (" + c.name + "): " + was.join(", "));
    }
    vorschauDialog("Fehlende in Discord erinnern", `<p class="sp-kurz">Der Bot pingt alle an, bei denen noch Angaben fehlen. Laut Plan sind das:</p>${l.length ? `<ul class="sp-was">${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : '<p class="tm-muted">Niemand – es ist alles eingetragen.</p>'}`,
      "Jetzt erinnern", senden);
  }
  // Nach dem Speichern: Fahrer neu im Auto oder ausgetragen → Nachricht zeigen, erst „Senden“ schickt sie
  async function fahrerNachricht(id, key, neu, weg) {
    if (!VS() || (!neu.length && !weg.length)) return;
    const teile = [];
    for (const [art, uids] of [["eingeteilt", neu], ["abmeldung", weg]]) {
      if (!uids.length) continue;
      try { (await vorschau("/stint/nachricht", { id, key, art, uids })).forEach(n => teile.push({ ...n, art, uids })); } catch (x) { /* kein Kanal o. ä.: dann geht auch nichts raus */ }
    }
    if (!teile.length) return;
    const namen = (l) => l.map(memberName).join(", ");
    await dc({ titel: "Discord Bescheid geben?", text: [neu.length ? "Eingetragen: <b>" + esc(namen(neu)) + "</b>." : "", weg.length ? "Ausgetragen: <b>" + esc(namen(weg)) + "</b>." : ""].filter(Boolean).join(" ") + " Gespeichert ist es schon. Soll der Bot diese Nachricht schicken?",
      nachrichten: teile, knoepfe: [{ t: "Nicht senden" }, { t: "Senden", w: "senden", rot: true }],
      aktion: async () => { for (const n of teile) { if (n.fertig) continue; await C.api("/stint/nachricht", { method: "POST", body: { id, key, art: n.art, uids: n.uids } }); n.fertig = true; } C.toast("In Discord gepostet", true); } });
  }
  // Was vor dem Speichern drin war, was jetzt drin ist (ohne mich selbst bei „neu“, wie im Worker)
  const fahrerDiff = (vorher, jetzt) => ({ neu: jetzt.filter(u => !vorher.includes(u) && u !== S.me), weg: vorher.filter(u => !jetzt.includes(u)) });

  /* ---------------- Automatische Nachrichten des Bots (NEU 18.12.2026) ---------------- */
  async function ladeAuto(p) {
    const el = document.getElementById("sp-auto");
    if (!el || !VS()) return;
    let a;
    try { a = await C.api("/stint/auto?id=" + encodeURIComponent(p.id)); } catch (x) { el.innerHTML = ""; return; }
    if (!document.body.contains(el)) return;
    const k = kanalVon(a.kanal), ek = kanalVon(a.ek);
    const zeilen = [];
    if (!a.erinnernAn) zeilen.push(`<div class="sp-auto-z aus"><span class="sp-auto-t">–</span><span>Erinnerung an Fahrer mit fehlenden Angaben<small>in der Verwaltung ausgeschaltet</small></span><span></span></div>`);
    a.erinnern.forEach((x, i) => zeilen.push(`<div class="sp-auto-z"><span class="sp-auto-t">${tagUhr(x.at)}</span><span>Erinnerung an Fahrer mit fehlenden Angaben (${x.tage === 1 ? "1 Tag" : x.tage + " Tage"} vorher)<small>${x.body ? "Kanal: # " + esc(ek || "–") + " · wird nur gesendet, wenn dann noch etwas fehlt" : "Im Moment fehlt nichts – dann geht nichts raus"}</small></span>${x.body ? `<button type="button" class="tm-btn sm" data-av="e${i}"><span>Vorschau</span></button>` : "<span></span>"}</div>`));
    if (!a.stintsAn) zeilen.push(`<div class="sp-auto-z aus"><span class="sp-auto-t">–</span><span>„Gleich bist du dran“ vor jedem Stint<small>in der Verwaltung ausgeschaltet</small></span><span></span></div>`);
    else if (a.stints.length) zeilen.push(`<div class="sp-auto-z"><span class="sp-auto-t">ab ${tagUhr(a.stints[0].at)}</span><span>„Gleich bist du dran“ – ${a.stints.length} ${a.stints.length === 1 ? "Nachricht" : "Nachrichten"}, jeweils ${a.vorlauf} Min. vor dem Stint<small>Kanal: # ${esc(k || "–")} · pingt den Fahrer an · Zeiten laut gespeichertem Plan</small></span><button type="button" class="tm-btn sm" data-av="s0"><span>Vorschau</span></button></div>`);
    else zeilen.push(`<div class="sp-auto-z"><span class="sp-auto-t">–</span><span>„Gleich bist du dran“ vor jedem Stint<small>noch keine Stints geplant</small></span><span></span></div>`);
    el.innerHTML = `<div class="tm-box sp-auto${a.an ? "" : " ist-aus"}">
      <div class="sp-auto-kopf"><h5>Automatisch vom Bot</h5>
        <label class="tm-switch"><input type="checkbox" id="sp-auto-an" ${a.an ? "checked" : ""}><span class="s"></span>${a.an ? "An für dieses Event" : "Aus für dieses Event"}</label></div>
      <p class="sp-kurz">${a.an ? "Diese Nachrichten schickt der Bot ohne Knopfdruck. Mit „Vorschau“ siehst du genau, was rausgeht." : "Für dieses Event schickt der Bot nichts von selbst."}</p>
      <div class="sp-auto-l">${zeilen.join("")}</div></div>`;
    el.querySelectorAll("[data-av]").forEach(b => b.onclick = () => {
      const x = b.dataset.av[0] === "e" ? a.erinnern[Number(b.dataset.av.slice(1))] : a.stints[0];
      dc({ titel: x.tage ? "Erinnerung " + (x.tage === 1 ? "1 Tag" : x.tage + " Tage") + " vorher" : "„Gleich bist du dran“",
        text: x.tage ? "So würde die Erinnerung am " + esc(tagUhr(x.at)) + " Uhr aussehen, wenn bis dahin nichts nachgetragen wird." : "Das ist die nächste, am " + esc(tagUhr(x.at)) + " Uhr. Die anderen sehen genauso aus, nur mit dem jeweiligen Fahrer und Stint.",
        nachrichten: [{ kanal: x.kanal, body: x.body }], knoepfe: [{ t: "Schließen", rot: true }] });
    });
    const sw = document.getElementById("sp-auto-an");
    sw.onchange = async () => {
      sw.disabled = true;
      const f = { name: p.name, trackId: p.trackId, trackName: p.trackName, mode: p.mode, dauerMin: p.dauerMin, runden: p.runden, vorlauf: p.vorlauf || 0, notiz: p.notiz || "", channel: p.channel || "", von: p.von || "", bis: p.bis || "", zeiten: p.zeiten || [], slots: p.slots || [], start: p.start, auto: sw.checked };
      try { await C.api("/stint/event", { method: "POST", body: { id: p.id, event: f } }); p.auto = sw.checked; C.toast(sw.checked ? "Automatische Nachrichten für dieses Event an" : "Automatische Nachrichten für dieses Event aus", true); }
      catch (x) { C.toast(x.message); }
      ladeAuto(p);
    };
  }

  /* ================================================================
     FAHRZEUG ANLEGEN / BEARBEITEN
     ================================================================ */
  function autoAuswahl(c, attr = 'id="cf-car"') {
    const team = META.teamCars || [];
    const opt = (x) => `<option value="${x.id}" ${x.id === c.carId ? "selected" : ""}>${esc(x.name)}</option>`;
    const rest = META.cars.filter(x => !team.some(t => t.id === x.id));
    const unbekannt = c.carId && !team.some(t => t.id === c.carId) && !META.cars.some(x => x.id === c.carId);
    return `<select class="tm-select" ${attr}><option value="">Fahrzeug wählen …</option>
      ${unbekannt ? `<option value="${c.carId}" selected>${esc(c.carName || "Fahrzeug #" + c.carId)}</option>` : ""}
      ${team.length ? `<optgroup label="Teamfahrzeuge (in den letzten 90 Tagen gefahren)">${team.map(opt).join("")}</optgroup>` : ""}
      ${rest.length ? `<optgroup label="Alle Fahrzeuge">${rest.map(opt).join("")}</optgroup>` : ""}</select>`;
  }
  function carForm(car) {
    const p = S.plan;
    const vergeben = (n) => p.cars.some(x => (!car || x.key !== car.key) && x.name === n);
    const teams = [...(META.teams || [])];
    if (car && car.name && !teams.includes(car.name)) teams.unshift(car.name);
    const frei = teams.find(n => !vergeben(n));
    const vorlage = p.cars[p.cars.length - 1];
    const grund = vorlage ? vorlage.start : (() => { const d = new Date(); d.setDate(d.getDate() + 7); d.setHours(14, 0, 0, 0); return d.getTime(); })();
    // neues Fahrzeug startet im Event-Zeitraum zur ersten Startzeit
    const c = car ? kopie(car) : { name: frei || "", carId: vorlage ? vorlage.carId : 0, carName: vorlage ? vorlage.carName : "", start: startAnpassen(grund, p, true), pit: { ...(vorlage ? vorlage.pit : PIT_STD) }, drivers: [], stints: [] };
    root.innerHTML = `
      <div class="sp-head"><a class="sp-back" href="#stint/${esc(p.id)}${car ? "/" + esc(car.key) : ""}">← Zurück</a>
        <div class="sp-title"><h3>${car ? "Fahrzeug bearbeiten" : "Fahrzeug anlegen"}</h3><small>${esc(p.name)}</small></div></div>
      <div class="tm-box"><h5>Fahrzeug</h5>
        <div class="tm-row"><label for="cf-team">Team<small>vergebene Teams sind gesperrt</small></label>
          <div>${teams.length ? `<select class="tm-select" id="cf-team">${teams.map(n => `<option value="${esc(n)}" ${n === c.name ? "selected" : ""} ${vergeben(n) ? "disabled" : ""}>${esc(n)}${vergeben(n) ? " (schon vergeben)" : ""}</option>`).join("")}</select>` : '<p class="tm-muted">Keine Teams angelegt (Verwaltung → Team &amp; Zugang → Stintplaner → Teams).</p>'}</div></div>
        <div class="tm-row"><label for="cf-car">Fahrzeug<small>aus Garage 61</small></label><div>${autoAuswahl(c)}</div></div>
        <div class="tm-row"><div class="lbl">Serverstart<small>deine Ortszeit</small></div>
          <div class="sp-grid" id="cf-start">${startFelder(c.start, "cf", p)}</div></div>
        ${car ? "" : `<div class="tm-row"><div class="lbl">Fahrer</div><label class="sp-check" style="margin-top:4px"><input type="checkbox" id="cf-ich" checked> Ich fahre selbst mit</label></div>`}
        <div class="tm-actions">${C.btn(car ? "Speichern" : "Fahrzeug anlegen", "red", 'id="cf-save"')}${car && (S.canDelete || car.by === S.me || META.isAdmin) ? C.btn("Fahrzeug löschen", "sm", 'id="cf-del"') : ""}</div>
      </div>`;
    bindStartFelder($("#cf-start"), "cf");
    $("#cf-save").onclick = async () => {
      const tsel = $("#cf-team");
      if (!tsel || !tsel.value) return C.toast("Bitte ein Team wählen");
      c.name = tsel.value;
      const id = Number($("#cf-car").value) || 0;
      const t = (META.teamCars || []).find(x => x.id === id) || META.cars.find(x => x.id === id);
      c.carId = t ? t.id : 0; c.carName = t ? t.name : "";
      const st = leseStart($("#cf-start"), "cf");
      if (!st) return C.toast("Bitte Datum und Uhrzeit angeben");
      c.start = st;
      if (!car && $("#cf-ich").checked) c.drivers.push({ uid: S.me, name: C.ME.user.name, g61: g61Vorschlag(S.me, C.ME.user.name), pace: 0, fuel: 0 });
      $("#cf-save").disabled = true;
      try {
        const r = await C.api("/stint/car", { method: "POST", body: { id: p.id, crev: car ? car.crev || 0 : undefined, car: c, ...(VS() ? { still: true } : {}) } });
        C.toast(VS() ? (car ? "Fahrzeug gespeichert" : "Fahrzeug angelegt") : r.info, true);
        S.key = null; S.dirty = false;
        location.hash = "stint/" + p.id + "/" + r.key;
      } catch (x) { C.toast(x.message); $("#cf-save").disabled = false; }
    };
    const del = $("#cf-del");
    if (del) del.onclick = async () => {
      if (!confirm("Fahrzeug „" + car.name + "“ wirklich löschen?")) return;
      try { const r = await C.api("/stint/car/delete", { method: "POST", body: { id: p.id, key: car.key } }); C.toast(r.info, true); S.key = null; S.dirty = false; location.hash = "stint/" + p.id; }
      catch (x) { C.toast(x.message); }
    };
  }

  /* ================================================================
     FAHRZEUG-SEITE (GEÄNDERT 18.12.2026): eine Seite „Plan“ (Zeitstrahl + Stints),
     „Werte“ nur bei Bedarf, „Live“ während des Rennens
     ================================================================ */

  // Was ist als Nächstes zu tun? (eigene Aufgaben zuerst, dann Hinweise zum Fahrzeug)
  function aufgaben(c, r) {
    const out = [];
    const ich = c.drivers.find(d => d.uid === S.me);
    if (!ich) out.push({ t: "Du fährst hier nicht mit", b: "Mitfahren", a: "join", ich: true });
    else {
      if (fahrerAv(S.me, c) === "fehlt") out.push({ t: "Trag deine Verfügbarkeit ein", b: "Jetzt eintragen", a: "verf", ich: true });
      if (!(ich.pace > 0 && ich.fuel > 0)) out.push({ t: "Deine Rundenzeit und dein Sprit fehlen", b: "Eintragen", a: "werte", ich: true });
    }
    if (!c.carId) out.push({ t: "Fahrzeugmodell fehlt", b: "Wählen", a: "kopf" });
    const andere = c.drivers.filter(d => d.uid !== S.me && fahrerAv(d.uid, c) === "fehlt").map(d => memberName(d.uid));
    if (andere.length) out.push({ t: "Warten auf Verfügbarkeit: " + andere.join(", "), b: "Erinnern", a: "erinnern" });
    const ohne = c.drivers.filter(d => d.uid !== S.me && !(d.pace > 0 && d.fuel > 0)).map(d => memberName(d.uid));
    if (ohne.length) out.push({ t: "Pace/Sprit fehlt: " + ohne.join(", "), b: "Ansehen", a: "werte" });
    if (r && !r.fehler.length) {
      wunschProbleme(c, r.rows).forEach(t => out.push(/^Zu wenig Fahrer/.test(t) ? { t, b: "Fahrer eintragen", a: "werte" } : { t, b: "Automatisch verteilen", a: "verteilen" }));
      const k = r.rows.filter(x => !x.real && x.uid && verfuegbar(x.uid, x.von, x.bis) === 0);
      if (k.length) out.push({ t: k.length === 1 ? `Stint ${k[0].i + 1}: ${memberName(k[0].uid)} kann nicht` : `${k.length} Stints mit Fahrern, die nicht können`, b: "Fahrer tauschen", a: "plan" });
    }
    return out;
  }

  function renderCar() {
    const p = S.plan;
    root.innerHTML = `
      <a class="sp-back" href="#stint/${esc(p.id)}" id="sp-back">← ${esc(p.name)}</a>
      <div class="sp-chead" id="sp-ckopf"></div>
      <div id="sp-tasks"></div>
      <div class="sp-stepper" id="sp-stepper"></div>
      <div id="sp-body"></div>`;
    $("#sp-back").onclick = () => flush();
    zeichneKopf();
    zeigeStep();
  }
  // Kopf, Aufgaben und Schrittleiste (ohne den Inhalt des Schritts, damit Eingaben dort erhalten bleiben)
  function zeichneKopf() {
    const p = S.plan, c = S.draft;
    if (!$("#sp-ckopf")) return;
    const r = rechne(c, liveFuer(c));
    const st = carStatus(c, r);
    const ich = c.drivers.some(d => d.uid === S.me);
    const darfLoeschen = S.canDelete || c.by === S.me || META.isAdmin;
    const teams = [...new Set([c.name, ...(META.teams || [])].filter(Boolean))];
    const vergeben = (n) => p.cars.some(x => x.key !== c.key && x.name === n);
    $("#sp-ckopf").innerHTML = `
      <div class="sp-chead-in">
        <div class="sp-chead-pic">${silhouette(c.name)}</div>
        <div class="sp-chead-main">
          <select class="sp-inl-team" id="ck-team" title="Team ändern">${teams.map(n => `<option value="${esc(n)}" ${n === c.name ? "selected" : ""} ${vergeben(n) ? "disabled" : ""}>${esc(n)}</option>`).join("")}</select>
          <div class="sp-inl-row">
            <div class="sp-inl-f sp-inl-car">${C.ICONS.car}${autoAuswahl(c, 'id="ck-car"')}</div>
            <div class="sp-inl-f sp-inl-start" id="ck-start">${C.ICONS.calendar}${startFelder(c.start, "ck", p)}</div>
          </div>
        </div>
        <div class="sp-chead-act">
          <span class="sp-save ${S.saveCls || ""}" id="sp-savest">${esc(S.saveTxt || "")}</span>
          ${ich ? C.btn("Abmelden", "sm", 'id="sp-leave"') : C.btn("Mitfahren", "red sm", 'id="sp-join"')}
          ${darfLoeschen ? `<button type="button" class="sp-iconbtn" id="sp-cdel" title="Fahrzeug löschen">✕</button>` : ""}
        </div>
      </div>`;
    const tasks = aufgaben(c, r);
    $("#sp-tasks").innerHTML = tasks.length
      ? `<div class="sp-tasks">${tasks.map((t, i) => `<div class="sp-task ${t.ich ? "ich" : ""}"><i class="sp-task-dot ${t.ich ? "" : "info"}"></i><span>${esc(t.t)}</span>${t.b ? `<button type="button" class="tm-btn ${t.ich ? "red" : ""} sm" data-task="${i}"><span>${esc(t.b)} →</span></button>` : ""}</div>`).join("")}</div>`
      : `<div class="sp-tasks"><div class="sp-task ok"><i class="sp-task-dot ok"></i><span>Alles erledigt, der Plan steht.</span></div></div>`;
    const live = istLive(c) || S.step === "live";
    $("#sp-stepper").innerHTML = S.step === "werte"
      ? `<button type="button" class="sp-zur" data-step="plan">← Zurück zum Plan</button>`
      : live ? `<div class="g6-tabs sp-tabs">${[["live", "Live"], ["plan", "Plan"]].map(([k, l]) => `<button type="button" data-step="${k}" class="${S.step === k ? "on" : ""}">${l}</button>`).join("")}</div>` : "";
    // direkt bearbeiten: Team, Fahrzeug, Tag, Uhrzeit
    $("#ck-team").onchange = (e) => { c.name = e.target.value; dirty(); zeichneKopf(); };
    $("#ck-car").onchange = (e) => {
      const id = Number(e.target.value) || 0;
      const f = (META.teamCars || []).find(x => x.id === id) || META.cars.find(x => x.id === id);
      c.carId = f ? f.id : 0; c.carName = f ? f.name : "";
      dirty(); zeichneKopf(); autoG61(c);
    };
    const sb = $("#ck-start");
    bindStartFelder(sb, "ck");
    sb.querySelectorAll("select,input").forEach(el => el.addEventListener("change", () => {
      const z = sb.querySelector('[data-s="ckz"]');
      if (z && z.value === "andere" && el === z) return;
      const t = leseStart(sb, "ck");
      if (t && t !== c.start) { c.start = t; dirty(); zeichneKopf(); zeigeStep(); }
    }));
    $$("[data-task]").forEach(b => b.onclick = () => {
      const t = tasks[Number(b.dataset.task)];
      if (t.a === "join") return mitfahren(true, b);
      if (t.a === "verteilen") { autoVerteilen(c); dirty(); S.step = "plan"; zeichneKopf(); zeigeStep(); C.toast("Fahrer verteilen sich jetzt von selbst nach euren Zeiten", true); return; }
      if (t.a === "erinnern") return erinnern(p);
      if (t.a === "kopf") { const s = $("#ck-car"); if (s) { s.focus(); s.classList.add("sp-blink"); } return; }
      if (t.a === "verf") { S.step = "plan"; S.zuMir = true; } else if (t.a === "plan") { S.step = "plan"; S.zuListe = true; } else S.step = t.a;
      zeichneKopf(); zeigeStep();
      if (S.step === "werte") window.scrollTo({ top: 0, behavior: "smooth" });
    });
    $$("[data-step]").forEach(b => b.onclick = () => { S.step = b.dataset.step; zeichneKopf(); zeigeStep(); });
    const cdel = $("#sp-cdel");
    if (cdel) cdel.onclick = async () => {
      if (!confirm("Fahrzeug „" + c.name + "“ mit allen Fahrern und Stints wirklich löschen? Das geht nicht rückgängig.")) return;
      try { const x = await C.api("/stint/car/delete", { method: "POST", body: { id: p.id, key: c.key } }); C.toast(x.info, true); S.key = null; S.dirty = false; if (window.F2FEvNav) window.F2FEvNav.refresh(); location.hash = "stint/" + p.id; }
      catch (x) { C.toast(x.message); }
    };
    const j = $("#sp-join"), l = $("#sp-leave");
    if (j) j.onclick = () => mitfahren(true, j);
    if (l) l.onclick = () => abmelden(c, l);
  }
  function zeigeStep() {
    const body = $("#sp-body");
    if (!body) return;
    clearInterval(S.liveT);
    if (S.step === "verf") { S.step = "plan"; S.zuMir = true; }
    if (S.step === "werte") return stepWerte(body);
    if (S.step === "live") return stepLive(body);
    S.step = "plan";
    return stepPlan(body);
  }

  // ---------- automatisch speichern ----------
  let saveT = null, saving = false;
  S.aend = 0;
  function speicherStatus(txt, cls) {
    S.saveTxt = txt; S.saveCls = cls || "";
    const el = $("#sp-savest");
    if (el) { el.textContent = txt; el.className = "sp-save " + (cls || ""); }
  }
  function dirty() {
    S.dirty = true; S.aend++;
    speicherStatus("Speichert …", "laeuft");
    clearTimeout(saveT);
    saveT = setTimeout(autoSpeichern, 800);
  }
  function flush() { if (S.dirty) { clearTimeout(saveT); autoSpeichern(); } }
  async function autoSpeichern() {
    if (saving) { clearTimeout(saveT); saveT = setTimeout(autoSpeichern, 400); return; }
    const c = S.draft;
    if (!c || !S.dirty) return;
    saving = true;
    const stand = S.aend;
    c.schedule = rechne(c, null).rows.filter(x => !x.real).map(x => ({ i: x.i, u: x.uid, v: Math.round(x.von) }));
    const vorher = ((S.plan.cars.find(x => x.key === c.key) || {}).drivers || []).map(d => d.uid);
    try {
      const r = await C.api("/stint/car", { method: "POST", body: { id: S.id, crev: c.crev || 0, car: c, ...(VS() ? { still: true } : {}) } });
      c.crev = r.crev;
      const i = S.plan.cars.findIndex(x => x.key === c.key);
      if (i >= 0) S.plan.cars[i] = kopie(c);
      if (S.aend === stand) { S.dirty = false; speicherStatus("✓ Gespeichert", "ok"); }
      if (VS()) { const f = fahrerDiff(vorher, c.drivers.map(d => d.uid)); fahrerNachricht(S.id, c.key, f.neu, f.weg); }
      else if (/benachrichtigt|fehlgeschlagen/.test(r.info || "")) C.toast(r.info, !/fehlgeschlagen/.test(r.info));
      if (S.draft === c && !S.dirty) zeichneKopf();
      if (window.F2FEvNav) window.F2FEvNav.refresh();
    } catch (x) {
      speicherStatus("Nicht gespeichert", "err");
      C.toast(x.message);
      if (/inzwischen/.test(x.message)) { S.dirty = false; await neuLaden(); }
    } finally { saving = false; }
  }
  async function neuLaden() {
    const mine = alive;
    if (!(await ladePlan(S.id, mine))) return;
    const car = carByKey(S.key);
    if (!car) { location.hash = "stint/" + S.id; return; }
    if (!S.dirty) S.draft = kopie(car);
    else { S.draft.crev = car.crev; S.draft.stops = car.stops; }
    renderCar();
  }
  // Abmelden: mit neuem Worker erst die Nachricht zeigen, dann „Abmelden und senden“ oder „Nur abmelden“ (NEU 18.12.2026)
  async function abmelden(c, b) {
    if (!VS()) { if (confirm("Wirklich aus „" + c.name + "“ abmelden? Das Team bekommt eine Nachricht in Discord.")) mitfahren(false, b); return; }
    if (S.dirty) { clearTimeout(saveT); await autoSpeichern(); }
    let n;
    try { n = await vorschau("/stint/leave", { id: S.id, key: S.key }); } catch (x) { return C.toast(x.message); }
    await dc({ titel: "Aus „" + c.name + "“ abmelden", text: n.length ? "Deine Stints werden frei. Diese Nachricht kann an das Team gehen:" : "Deine Stints werden frei. Es geht keine Nachricht raus (kein Discord-Kanal eingestellt).", nachrichten: n,
      knoepfe: n.length ? [{ t: "Abbrechen" }, { t: "Nur abmelden", w: "still" }, { t: "Abmelden und senden", w: "senden", rot: true }] : [{ t: "Abbrechen" }, { t: "Abmelden", w: "still", rot: true }],
      aktion: (w) => mitfahren(false, b, w === "still") });
  }
  async function mitfahren(rein, b, still) {
    if (S.dirty) { clearTimeout(saveT); await autoSpeichern(); }
    b.disabled = true;
    try {
      const r = await C.api(rein ? "/stint/join" : "/stint/leave", { method: "POST", body: { id: S.id, key: S.key, ...(still && VS() ? { still: true } : {}) } });
      C.toast(r.info, true);
      S.dirty = false;
      if (rein) S.step = "verf";
      if (window.F2FEvNav) window.F2FEvNav.refresh();
      await neuLaden();
    } catch (x) { C.toast(x.message); b.disabled = false; }
  }

  async function ladeAbsenzen(c) {
    try { if (!ABS) ABS = (await C.api("/abwesend")).list || []; } catch (e) { return; }
    const f = fenster(c);
    const treffer = ABS.filter(a => c.drivers.some(d => d.uid === a.uid) && a.von < f.bis && a.bis > f.von);
    const el = document.getElementById("sp-abs");
    if (!el || !treffer.length) return;
    el.innerHTML = `<div class="tm-box sp-warn"><h5>Abwesenheiten im Rennzeitraum</h5><p class="sp-kurz">Zählen im Plan als „kann nicht“, wo nichts anderes eingetragen ist.</p>${treffer.map(a => `<div>⚠️ <b>${esc(a.name)}</b>: ${tagUhr(a.von)} bis ${tagUhr(a.bis)}${a.text ? " · " + esc(a.text) : ""}</div>`).join("")}</div>`;
  }

  /* ---------- Schritt 2: Fahrer & Werte ---------- */
  function stepWerte(body) {
    const c = S.draft;
    body.innerHTML = `
      <div class="tm-box"><h5>Fahrer, Rundenzeit und Sprit</h5>
        <p class="sp-kurz">Kommt automatisch aus Garage 61. Hier nur ändern, wenn etwas fehlt oder nicht passt. Eigene Werte bleiben stehen, speichert automatisch.</p>
        <div class="sp-drv-wrap"><table class="sp-drv">
          <thead><tr><th>Fahrer</th><th>Garage-61-Fahrer</th><th>Pace<small>Ø Runde</small></th><th>Sprit<small>L pro Runde</small></th><th></th></tr></thead>
          <tbody>${c.drivers.map((d, di) => `<tr data-d="${di}">
            <td><div class="sp-drv-who" style="--c:${FAHRER_FARBEN[di % FAHRER_FARBEN.length]}">${ava(d.uid, 30)}<div><b>${esc(memberName(d.uid))}</b><small class="sp-av-st-${fahrerAv(d.uid, c)}">${AVTXT[fahrerAv(d.uid, c)]}</small></div></div></td>
            <td><select class="tm-select" data-g="g61"><option value="">Nicht verknüpft</option>${META.g61drivers.map(g => `<option value="${esc(g.slug)}" ${g.slug === d.g61 ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select></td>
            <td><input class="tm-input" data-g="pace" placeholder="1:58.500" value="${fmtLap(d.pace)}">${d.quelle ? `<small class="sp-quelle-d ${d.src === "hand" ? "hand" : /^Ältere/.test(d.quelle) ? "alt" : ""}">${esc(d.quelle)}</small>` : ""}</td>
            <td><input class="tm-input" data-g="fuel" type="number" step="0.01" min="0" placeholder="3.20" value="${d.fuel || ""}"></td>
            <td><button type="button" class="sp-x" data-rmd="${di}" title="Aus dem Fahrzeug nehmen">✕</button></td></tr>`).join("") || '<tr><td colspan="5" class="tm-muted">Noch keine Fahrer.</td></tr>'}</tbody></table></div>
        <div class="sp-inline" style="margin-top:12px">
          ${c.drivers.length < 8 ? `<select class="tm-select" id="sp-add"><option value="">+ Fahrer eintragen …</option>${META.members.filter(m => !c.drivers.some(d => d.uid === m.id)).map(m => { const b = S.plan.cars.find(x => x.key !== c.key && x.drivers.some(d => d.uid === m.id)); return `<option value="${m.id}">${esc(m.name)}${m.gast ? " (Gast)" : ""}${b ? " (schon in " + esc(b.name) + ")" : ""}</option>`; }).join("")}</select>` : ""}
          ${C.btn("Werte aus Garage 61", "sm", `id="sp-g61" ${META.g61Ready ? "" : "disabled"}`)}
        </div>
        <div class="sp-g61info">${g61Info(c)}</div>

      </div>
      ${pitBox(c)}`;
    const add = $("#sp-add");
    if (add) add.onchange = () => {
      const uid = add.value;
      if (!uid) return;
      const name = memberName(uid);
      const d = { uid, name, g61: g61Vorschlag(uid, name), pace: 0, fuel: 0, src: "", quelle: "" };
      uebernimmG61(c, d);
      c.drivers.push(d); dirty(); stepWerte(body); flush();
    };
    $$("tr[data-d]").forEach(tr => {
      const d = c.drivers[Number(tr.dataset.d)];
      tr.querySelector("[data-g=g61]").onchange = (e) => { d.g61 = e.target.value; if (d.src !== "hand") { d.src = ""; uebernimmG61(c, d, false); } dirty(); stepWerte(body); autoG61(c); };
      tr.querySelector("[data-g=pace]").onchange = (e) => { d.pace = parseLap(e.target.value); d.src = "hand"; d.quelle = "Von Hand"; dirty(); stepWerte(body); };
      tr.querySelector("[data-g=fuel]").onchange = (e) => { d.fuel = Math.max(0, num(e.target.value)); d.src = "hand"; d.quelle = "Von Hand"; dirty(); stepWerte(body); };
      tr.querySelector("[data-rmd]").onclick = () => {
        c.drivers.splice(Number(tr.dataset.d), 1);
        c.stints.forEach(s => { if (s.d === d.uid) s.d = ""; });
        dirty(); stepWerte(body); flush();
      };
    });
    const gb = $("#sp-g61");
    gb.onclick = () => holeG61(c, gb, body);
    bindPit(body, c);
  }
  function g61Info(c) {
    const g = S.g61[S.plan.trackId + "/" + c.carId];
    if (!g) return "";
    const at = new Date(g.at).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    const fehlen = c.drivers.filter(d => d.g61 && !g.drivers[d.g61]).map(d => memberName(d.uid));
    const pt = g.pit || {};
    const box = !pt.stopps ? "Boxenstopp: keine Stopps auf dieser Kombi gefunden, Werte bleiben wie eingetragen."
      : pt.rate ? `Boxenstopp: aus ${pt.stopps} Stopps ermittelt (Boxengasse ${pt.lane} s, Tanken ${pt.rate} L/s).`
      : `Boxenstopp: aus ${pt.stopps} Stopps ermittelt (im Schnitt ${Math.round(pt.verlust)} s inkl. ${Math.round(pt.rein)} L Tanken). Tankrate ließ sich nicht trennen, bleibt wie eingetragen.`;
    return `<small class="tm-muted">Garage 61 (Stand ${at}): ${Object.keys(g.drivers).length} Fahrer mit Runden auf dieser Kombi.${fehlen.length ? " Keine Runden von: " + esc(fehlen.join(", ")) + " (Teamschnitt wird benutzt oder Werte selbst eintragen)." : ""}${pt.tank ? " Tank ca. " + pt.tank + " L." : ""} ${box}</small>`;
  }
  function uebernimmG61(c, d, force) {
    const g = S.g61[S.plan.trackId + "/" + c.carId];
    const x = g && d.g61 && g.drivers[d.g61];
    if (!x || (!force && d.src === "hand")) return false;
    const neu = d.pace !== x.pace || d.fuel !== x.fuel || d.quelle !== (x.quelle || "") || d.src !== "g61";
    d.pace = x.pace; d.fuel = x.fuel; d.quelle = x.quelle || ""; d.src = "g61";
    return neu || force;
  }
  // beim Öffnen eines Fahrzeugs: G61-Werte still nachziehen (Server-Cache 6 Std.), von Hand geänderte bleiben
  async function autoG61(c) {
    if (!META.g61Ready || !S.plan.trackId || !c.carId || !c.drivers.some(d => d.g61 && d.src !== "hand")) return;
    const k = S.plan.trackId + "/" + c.carId;
    try { if (!S.g61[k]) S.g61[k] = await C.api(`/stint/g61?track=${S.plan.trackId}&car=${c.carId}`); } catch (e) { return; }
    if (S.draft !== c) return;
    let neu = false;
    for (const d of c.drivers) if (uebernimmG61(c, d, false)) neu = true;
    if (!c.pitHand && uebernimmPit(c, S.g61[k], true)) neu = true;
    if (!neu) return;
    dirty();
    zeichneKopf();
    if (S.step === "werte" || S.step === "plan" || S.step === "verf") zeigeStep();
  }

  function uebernimmPit(c, g, nurAenderung) {
    const pt = g.pit || {};
    let n = 0;
    const set = (k, v) => { if (c.pit[k] !== v) { c.pit[k] = v; n++; } else if (!nurAenderung) n++; };
    if (pt.tank > 5) set("tank", pt.tank);
    if (pt.rate > 0 && pt.lane > 0) { set("rate", pt.rate); set("lane", pt.lane); }
    else if (pt.stopps && pt.verlust > 0) set("lane", Math.max(5, Math.round(pt.verlust - pt.rein / (c.pit.rate || 2.5))));
    return n;
  }
  async function holeG61(c, b, body) {
    if (!S.plan.trackId) { C.toast("Beim Event erst eine Strecke aus der Garage-61-Liste wählen"); return; }
    if (!c.carId) { C.toast("Erst ein Fahrzeugmodell wählen (Bearbeiten)"); return; }
    b.disabled = true;
    try {
      const g = await C.api(`/stint/g61?track=${S.plan.trackId}&car=${c.carId}`);
      S.g61[S.plan.trackId + "/" + c.carId] = g;
      let n = 0;
      for (const d of c.drivers) if (uebernimmG61(c, d, true)) n++;
      c.pitHand = false;
      const np = uebernimmPit(c, g);
      if (n || np) dirty();
      const teile = [n ? `Pace und Sprit für ${n} Fahrer` : "", np ? "Boxenstopp-Werte" : ""].filter(Boolean);
      C.toast(teile.length ? teile.join(" und ") + " übernommen. Speichern nicht vergessen." : "Keine passenden Runden in Garage 61 gefunden", !!teile.length);
      stepWerte(body);
    } catch (e) { C.toast(e.message); b.disabled = false; }
  }

  /* ---------- Werte: Boxenstopp (eigene Ansicht „Werte ändern“, nichts zum Aufklappen) ---------- */
  const feld = (k, l, s, v, step = 1) => `<label class="sp-f"><span>${l}<small>${s}</small></span><input class="tm-input" type="number" min="0" step="${step}" data-pit="${k}" value="${v}"></label>`;
  const FAHRER_FARBEN = ["#e11324", "#3d8bfd", "#2ecc71", "#ffb020", "#b36bff", "#00c2c7", "#ff6bb5", "#9aa4b2"];
  function pitBox(c) {
    return `<div class="tm-box" id="sp-pitbox"><h5>Boxenstopp-Werte</h5>
        <p class="sp-kurz">Kommen von selbst aus Garage 61, sobald es Stopps auf dieser Kombi gibt. Was du hier änderst, bleibt stehen.</p>
        <div class="sp-grid">
          ${feld("tank", "Tankgröße", "Liter", c.pit.tank)}
          ${feld("reserve", "Sprit-Reserve", "Liter pro Stint", c.pit.reserve, 0.1)}
          ${feld("rate", "Tanken", "Liter pro Sekunde", c.pit.rate, 0.1)}
          ${feld("lane", "Zeitverlust Boxengasse", "Sekunden, ohne Stehzeit", c.pit.lane)}
          ${feld("reifen", "Reifenwechsel", "Sekunden", c.pit.reifen)}
          ${feld("wechsel", "Fahrerwechsel", "Sekunden", c.pit.wechsel)}
          ${feld("reifenAlle", "Reifen wechseln", "alle X Stopps (0 = nie)", c.pit.reifenAlle)}
        </div>
        <label class="sp-check"><input type="checkbox" id="sp-par" ${c.pit.parallel ? "checked" : ""}> Tanken, Reifen und Fahrerwechsel laufen gleichzeitig (wie in iRacing)</label>
      </div>`;
  }
  function bindPit(body, c) {
    $$("[data-pit]").forEach(i => i.onchange = () => { c.pit[i.dataset.pit] = Math.max(0, num(i.value, c.pit[i.dataset.pit])); c.pitHand = true; dirty(); zeichneKopf(); });
    const par = $("#sp-par");
    if (par) par.onchange = (e) => { c.pit.parallel = e.target.checked; c.pitHand = true; dirty(); zeichneKopf(); };
  }
  // kurze Übersicht der Werte im Plan (Ändern nur bei Bedarf)
  function werteKurz(c) {
    const g = S.g61[S.plan.trackId + "/" + c.carId];
    const zeilen = c.drivers.map(d => {
      const ok = d.pace > 0 && d.fuel > 0;
      return `<b>${esc(memberName(d.uid))}</b><span class="${ok ? "" : "sp-warn-t"}">${ok ? `${fmtLap(d.pace)} · ${String(d.fuel.toFixed(2)).replace(".", ",")} L${d.quelle ? ` <small>${esc(d.quelle)}</small>` : ""}` : "fehlt – Teamschnitt wird genutzt"}</span>`;
    }).join("");
    const P = c.pit;
    return `<div class="tm-box sp-wk"><h5>Werte</h5>
      <div class="sp-wk-grid">${zeilen || '<span class="tm-muted">Noch keine Fahrer.</span>'}</div>
      <p class="sp-wk-box">Box: Tank ${P.tank} L · Boxengasse ${P.lane} s · Tanken ${String(P.rate).replace(".", ",")} L/s · Reifen ${P.reifenAlle > 0 ? (P.reifenAlle === 1 ? "bei jedem Stopp" : "alle " + P.reifenAlle + " Stopps") : "nie"}${c.pitHand ? " · von Hand" : g && g.pit && g.pit.stopps ? " · aus Garage 61" : ""}</p>
      <div class="tm-actions"><button type="button" class="sp-btn2" data-step="werte"><b>Werte ändern</b><small>Pace, Sprit, Garage 61, Box</small></button></div></div>`;
  }

  /* ---------- Plan (NEU 18.12.2026): EIN Zeitstrahl – wer kann wann (deine Zeile ziehen), wer fährt wann (Stints) ---------- */
  let avT = null;
  function stepPlan(body) {
    const c = S.draft;
    const r = rechne(c, null);
    const rows = r.fehler.length ? [] : r.rows;
    const ich = c.drivers.some(d => d.uid === S.me);
    const meine = { ...(slotsVon(S.me) || {}) };
    const wunsch = wunschVon(S.me);
    const farbe = (uid) => FAHRER_FARBEN[Math.max(0, c.drivers.findIndex(d => d.uid === uid)) % FAHRER_FARBEN.length];
    const f = fenster(c);
    const von0 = Math.floor(Math.min(f.von, rows.length ? rows[0].von : f.von) / Q) * Q;
    const bis0 = Math.ceil(Math.max(f.bis, rows.length ? rows[rows.length - 1].bis : f.bis) / Q) * Q;
    const span = Math.max(Q, bis0 - von0);
    const pct = (t) => Math.max(0, Math.min(100, (t - von0) / span * 100));
    const schritt = span > 14 * 3600000 ? 2 * 3600000 : 3600000;
    let ticks = "";
    for (let t = Math.ceil(von0 / schritt) * schritt; t < bis0; t += schritt) ticks += `<span style="left:${pct(t)}%">${uhr(t)}</span>`;
    const sel = S.selStint;
    const avKl = (v) => v === 2 ? "ja" : v === 1 ? "evtl" : v === 0 ? "nein" : "fehlt";
    const avTx = (v) => v === 2 ? "kann" : v === 1 ? "vielleicht" : v === 0 ? "kann nicht" : "nichts eingetragen";
    // Verfügbarkeit als Farbbänder (Abwesenheiten zählen als „kann nicht“, wo nichts eingetragen ist)
    const baender = (a, uid) => {
      const abw = absenzenVon(uid), out = [];
      let lauf = null;
      for (let t = von0; t < bis0; t += Q) {
        const v = avWert(a, abw, t), k = v === undefined ? "x" : String(v);
        if (lauf && lauf.k === k) lauf.bis = t + Q; else { if (lauf) out.push(lauf); lauf = { k, von: t, bis: t + Q }; }
      }
      if (lauf) out.push(lauf);
      return out.filter(b => b.k !== "x").map(b => `<i class="sp-sw-av v${b.k}" style="left:${pct(b.von)}%;width:${pct(b.bis) - pct(b.von)}%"></i>`).join("");
    };
    const zahl = {}, zeit = {};
    rows.forEach(x => { if (x.uid) { zahl[x.uid] = (zahl[x.uid] || 0) + 1; zeit[x.uid] = (zeit[x.uid] || 0) + (x.bis - x.von); } });
    const bloecke = (uid) => rows.filter(x => x.uid === uid).map(x => {
      const v = x.real ? 2 : verfuegbar(x.uid, x.von, x.bis);
      return `<div class="sp-sw-b ${x.real ? "real" : ""} ${sel === x.i ? "on" : ""} av-${avKl(v)}" data-st="${x.i}" style="left:${pct(x.von)}%;width:${Math.max(0.6, pct(x.bis) - pct(x.von))}%"
          title="Stint ${x.i + 1}: ${uhr(x.von)} bis ${uhr(x.bis)} · ${x.laps} Runden · ${avTx(v)}"><b>${x.i + 1}</b></div>`;
    }).join("");
    const uids = c.drivers.map(d => d.uid);
    if (ich) { uids.splice(uids.indexOf(S.me), 1); uids.unshift(S.me); }
    const zeile = (uid) => {
      const mein = uid === S.me, n = zahl[uid] || 0, w = wunschVon(uid), zuviel = w.max && n > w.max, st = fahrerAv(uid, c);
      const unter = [rows.length ? n + (n === 1 ? " Stint" : " Stints") + (w.max ? " / max. " + w.max : "") : "", st === "fehlt" ? "Zeit fehlt" : "", w.doppel === false ? "kein Doppelstint" : w.doppel === true ? "Doppel ok" : ""].filter(Boolean).join(" · ");
      return `<div class="sp-sw-row ${mein ? "ich" : ""}" data-row="${esc(uid)}" style="--c:${farbe(uid)}">
          <div class="sp-sw-name">${ava(uid, 30)}<div><b>${esc(memberName(uid))}${mein ? " (du)" : ""}</b><small class="${zuviel ? "zuviel" : st === "fehlt" ? "fehlt" : ""}">${esc(unter)}</small></div></div>
          <div class="sp-sw-lane${mein ? " mal" : ""}"${mein ? ' id="sp-mal"' : ""}><div class="sp-av-lage"${mein ? ' id="sp-mal-av"' : ""}>${baender(mein ? meine : slotsVon(uid), uid)}</div>${bloecke(uid)}</div>
        </div>`;
    };

    // Stint-Liste
    const fahrerKnopf = (x) => {
      if (x.real) return `<div class="sp-dk fix">${x.uid ? ava(x.uid, 26) : ""}<span>${esc(x.name || "unbekannt")}</span></div>`;
      const v = verfuegbar(x.uid, x.von, x.bis);
      return `<button type="button" class="sp-dk" data-dk="${x.i}" style="--c:${farbe(x.uid)}">${ava(x.uid, 26)}<span>${esc(memberName(x.uid))}</span><i class="sp-av-dot ${avKl(v)}"></i><em>▾</em></button>`;
    };
    const stepper = (x) => {
      if (x.real) return `<div class="sp-rs fix"><b>${x.laps}</b><span>Runden${x.real === "laufend" ? ", " + x.gefahren + " gefahren" : ""}</span></div>`;
      const a = c.stints[x.i] || {}, voll = !(a.laps > 0);
      return `<div class="sp-rs"><button type="button" data-rm="${x.i}" title="eine Runde weniger">−</button><b>${x.laps}</b><button type="button" data-rp="${x.i}" title="eine Runde mehr">+</button></div>
        <button type="button" class="sp-voll ${voll ? "on" : ""}" data-rv="${x.i}" title="So viele Runden, wie der Tank reicht">Voll</button>`;
    };
    const hinweis = (x) => {
      if (x.real) return `<span class="sp-hw real">${x.real === "laufend" ? "läuft" : "gefahren"}</span>`;
      const v = verfuegbar(x.uid, x.von, x.bis);
      return v === 2 ? "" : `<span class="sp-hw ${avKl(v)}">${avTx(v)}</span>`;
    };
    const boxZeile = (x) => {
      if (!x.pit) return x.letzter ? `<div class="sp-sl-ziel">🏁 Ziel ca. ${uhr(x.bis)} Uhr</div>` : "";
      if (x.pit.hand) return `<div class="sp-sl-pit"><span class="sp-pit-ic">⛽</span>Boxenstopp von Hand${x.pit.rein > 0 ? " · +" + x.pit.rein.toFixed(1) + " L" : ""}${x.pit.wechsel ? " · Fahrerwechsel" : ""}${x.pit.reifen ? " · Reifen" : ""}</div>`;
      return `<div class="sp-sl-pit"><span class="sp-pit-ic">⛽</span>Box <b>${Math.round(x.pit.total)} s</b>${x.pit.rein > 0.05 ? ` · +${x.pit.rein.toFixed(1)} L` : ""}${x.pit.wechsel ? " · Fahrerwechsel" : ""}
        <label class="sp-rf2" title="Reifen bei diesem Stopp wechseln"><input type="checkbox" data-sr="${x.i + 1}" ${x.pit.reifen ? "checked" : ""}><span>Reifen</span></label></div>`;
    };
    const liste = rows.map(x => `
      <div class="sp-sl-row ${x.real ? "real" : ""} ${sel === x.i ? "on" : ""}" id="sp-st-${x.i}" style="--c:${farbe(x.uid)}">
        <span class="sp-sl-nr">${x.i + 1}</span>
        <div class="sp-sl-zeit"><b>${uhr(x.von)} bis ${uhr(x.bis)}</b><small>${dauer(x.bis - x.von)}</small></div>
        <div class="sp-sl-fahrer">${fahrerKnopf(x)}</div>
        <div class="sp-sl-runden">${stepper(x)}</div>
        <div class="sp-sl-werte"><span>Ø ${fmtLap(x.pace)}</span><span>${x.fuel.toFixed(1)} L</span></div>
        <div class="sp-sl-hw">${hinweis(x)}</div>
      </div>${boxZeile(x)}`).join("");
    const stopps = rows.filter(x => x.pit).length, runden = rows.reduce((a, x) => a + x.laps, 0), sprit = rows.reduce((a, x) => a + x.fuel, 0);
    const manuell = vonHand(c);
    const knopf = (id, titel, unter, rot) => `<button type="button" class="sp-btn2${rot ? " rot" : ""}" id="${id}"><b>${esc(titel)}</b><small>${esc(unter)}</small></button>`;

    body.innerHTML = `
      ${r.fehler.length ? `<div class="tm-box sp-warn"><h5>Stints noch nicht berechenbar</h5>${r.fehler.map(x => `<div>• ${esc(x)}</div>`).join("")}<div class="tm-actions" style="margin-top:10px"><button type="button" class="sp-btn2" data-step="werte"><b>Werte eintragen</b><small>Pace und Sprit</small></button></div></div>` : ""}
      <div class="sp-plan-kopf">
        <div class="sp-pk-werte">${rows.length ? `<span><b>${rows.length}</b>Stints</span><span><b>${stopps}</b>Stopps</span><span><b>${runden}</b>Runden</span><span><b>${Math.round(sprit)}</b>Liter</span><span><b>${uhr(rows[rows.length - 1].bis)}</b>Ziel ca.</span>` : "<span><b>–</b>Stints</span>"}</div>
        <div class="sp-pk-akt">
          ${rows.length ? knopf("sp-rot", "Automatisch verteilen", manuell ? "von Hand geändert – neu verteilen" : "läuft – passt sich an eure Zeiten an", manuell) : ""}
          ${rows.length ? knopf("sp-dc", "Plan in Discord", "mit Vorschau") : ""}
        </div>
      </div>
      <div class="sp-sw sp-sw3" id="sp-sw">
        <div class="sp-sw3-k"><h4>Wer kann wann – wer fährt wann</h4>
          <span class="sp-sw3-leg"><span><i class="v2"></i>kann</span><span><i class="v0"></i>kann nicht</span>${uids.some(u => Object.values(slotsVon(u) || {}).includes(1)) ? '<span><i class="v1"></i>vielleicht (alt)</span>' : ""}<span><i class="vx"></i>nichts eingetragen</span>${rows.length ? "<span><i class=\"st\"></i>Stint</span>" : ""}</span></div>
        <div class="sp-sw-kopf"><div class="sp-sw-name"><small>Fahrer</small></div><div class="sp-sw-achse">${ticks}</div></div>
        ${uids.length ? uids.map(zeile).join("") : '<p class="tm-muted" style="padding:10px 0">Noch keine Fahrer in diesem Fahrzeug.</p>'}
        ${rows.length ? '<div class="sp-sw-fuss"><em>Stint in eine andere Fahrerzeile ziehen = Fahrer tauschen · anklicken = in der Liste zeigen</em></div>' : ""}
      </div>
      ${ich ? `<div class="sp-mein">
          <span class="sp-mein-t"><b>Deine Zeile:</b> ziehen = <em class="ja">kann</em> · über Grün nochmal ziehen = <em class="nein">kann nicht</em> · speichert von selbst</span>
          <span class="sp-inline">${C.btn("Ich kann die ganze Zeit", "sm", 'id="sp-all2"')}${C.btn("Leeren", "sm", 'id="sp-all0"')}</span>
          <label class="sp-inl-f"><span>Max. Stints</span><select class="tm-select" id="sp-max"><option value="">egal</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<option value="${n}" ${wunsch.max === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <div class="sp-inl-f"><span>Doppelstint</span><div class="sp-seg" id="sp-doppel"><button type="button" data-d="ja" class="${wunsch.doppel === true ? "on" : ""}">Ja</button><button type="button" data-d="egal" class="${wunsch.doppel === null ? "on" : ""}">Egal</button><button type="button" data-d="nein" class="${wunsch.doppel === false ? "on" : ""}">Nein</button></div></div>
        </div>` : ""}
      <div id="sp-abs"></div>
      ${rows.length ? `<div class="sp-sl" id="sp-sl">${liste}</div>` : ""}
      ${werteKurz(c)}
      <div class="sp-pop" id="sp-pop" hidden></div>`;

    // ---- Ansichten / Knöpfe ----
    $$("#sp-body [data-step]").forEach(b => b.onclick = () => { S.step = b.dataset.step; zeichneKopf(); zeigeStep(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    const rot = $("#sp-rot");
    if (rot) rot.onclick = () => { autoVerteilen(c); dirty(); zeichneKopf(); stepPlan(body); C.toast("Fahrer verteilen sich jetzt von selbst nach euren Zeiten", true); };
    const dc = $("#sp-dc"); if (dc) dc.onclick = () => planPosten(S.plan);
    ladeAbsenzen(c);

    // ---- deine Zeile: ziehen = kann, über Grün ziehen = kann nicht (kein Pinsel nötig) ----
    if (ich) {
      const lane = $("#sp-mal"), lage = $("#sp-mal-av");
      const malen = () => { lage.innerHTML = baender(meine, S.me) + (Object.keys(meine).some(t => t >= von0 && t < bis0) ? "" : '<span class="sp-av-leer">Hier ziehen, um deine Zeit einzutragen</span>'); };
      const setze = (von, bis, v) => { for (let t = Math.floor(von / Q) * Q; t < bis; t += Q) { if (v === "x") delete meine[t]; else meine[t] = v; } };
      let zug = null;
      const speichern = () => {
        speicherStatus("Speichert …", "laeuft");
        clearTimeout(avT);
        avT = setTimeout(async () => {
          try {
            await C.api("/stint/avail", { method: "POST", body: { id: S.id, slots: meine, v: 2, max: wunsch.max, doppel: wunsch.doppel } });
            S.av[S.me] = { slots: { ...meine }, v: 2, max: wunsch.max, doppel: wunsch.doppel, at: Date.now() };
            speicherStatus("✓ Gespeichert", "ok");
            if (window.F2FEvNav) window.F2FEvNav.refresh();
            if (zug || S.draft !== c || !document.body.contains(body)) return;
            planSync(c);
            zeichneKopf();
            stepPlan(body);
          } catch (e) { speicherStatus("Nicht gespeichert", "err"); C.toast(e.message); }
        }, 700);
      };
      const zeitBei = (x) => { const rr = lane.getBoundingClientRect(); return von0 + Math.max(0, Math.min(1, (x - rr.left) / rr.width)) * span; };
      lane.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || e.target.closest(".sp-sw-b")) return;
        e.preventDefault();
        clearTimeout(avT);
        lane.setPointerCapture(e.pointerId);
        const t = Math.floor(zeitBei(e.clientX) / Q) * Q;
        zug = { t0: t, basis: { ...meine }, wert: avWert(meine, absenzenVon(S.me), t) === 2 ? 0 : 2 };
        setze(t, t + Q, zug.wert); malen();
      });
      lane.addEventListener("pointermove", (e) => {
        if (!zug) return;
        const t = Math.floor(zeitBei(e.clientX) / Q) * Q;
        const a = Math.min(zug.t0, t), b = Math.max(zug.t0, t) + Q;
        Object.keys(meine).forEach(k => delete meine[k]); Object.assign(meine, zug.basis);
        setze(a, b, zug.wert); malen();
      });
      const ende = () => { if (!zug) return; zug = null; speichern(); };
      lane.addEventListener("pointerup", ende);
      lane.addEventListener("pointercancel", ende);
      $("#sp-max").onchange = (e) => { wunsch.max = Number(e.target.value) || null; speichern(); };
      $$("#sp-doppel [data-d]").forEach(b => b.onclick = () => { wunsch.doppel = b.dataset.d === "ja" ? true : b.dataset.d === "nein" ? false : null; $$("#sp-doppel [data-d]").forEach(x => x.classList.toggle("on", x === b)); speichern(); });
      $("#sp-all2").onclick = () => { setze(von0, bis0, 2); malen(); speichern(); };
      $("#sp-all0").onclick = () => { if (!confirm("Deine ganze Zeit für dieses Event löschen?")) return; setze(von0, bis0, "x"); malen(); speichern(); };
      malen();
    }
    // Sprung zu deiner Zeile / zur Liste (aus den Aufgaben)
    if (S.zuMir && ich) { S.zuMir = false; const el = $("#sp-mal"); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("sp-blink"); } }
    if (S.zuListe) { S.zuListe = false; const el = $("#sp-sl"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
    if (!rows.length) return;

    // ---- Stints bearbeiten ----
    const ensure = (i) => { while (c.stints.length <= i) c.stints.push({ d: "", laps: 0, reifen: null }); return c.stints[i]; };
    const fixe = () => { rechne(c, null).rows.forEach(x => { if (x.real) return; const s = ensure(x.i); if (!s.d) s.d = x.uid; }); };
    const neu = () => { dirty(); zeichneKopf(); stepPlan(body); };
    const setzeFahrer = (i, uid) => { fixe(); ensure(i).d = uid; S.selStint = i; neu(); };
    const waehle = (i, scroll) => {
      S.selStint = i;
      $$(".sp-sl-row.on,.sp-sw-b.on").forEach(e => e.classList.remove("on"));
      const z = $("#sp-st-" + i); if (z) { z.classList.add("on"); if (scroll) z.scrollIntoView({ behavior: "smooth", block: "center" }); }
      $$(`.sp-sw-b[data-st="${i}"]`).forEach(e => e.classList.add("on"));
    };
    $$("[data-rm]").forEach(b => b.onclick = () => { const x = rows[Number(b.dataset.rm)]; fixe(); ensure(x.i).laps = Math.max(1, x.laps - 1); S.selStint = x.i; neu(); });
    $$("[data-rp]").forEach(b => b.onclick = () => {
      const x = rows[Number(b.dataset.rp)]; fixe(); ensure(x.i).laps = x.laps + 1; S.selStint = x.i;
      const vorher = x.laps; dirty(); zeichneKopf(); stepPlan(body);
      const jetzt = rechne(c, null).rows[x.i];
      if (jetzt && jetzt.laps === vorher) { ensure(x.i).laps = vorher; C.toast("Mehr Runden reicht der Tank nicht"); }
    });
    $$("[data-rv]").forEach(b => b.onclick = () => { fixe(); ensure(Number(b.dataset.rv)).laps = 0; S.selStint = Number(b.dataset.rv); neu(); });
    $$("[data-sr]").forEach(s => s.onchange = () => { fixe(); ensure(Number(s.dataset.sr)).reifen = s.checked; neu(); });
    // Fahrer-Auswahl mit Verfügbarkeit genau für dieses Zeitfenster
    const pop = $("#sp-pop");
    const zu = () => { pop.hidden = true; };
    $$("[data-dk]").forEach(b => b.onclick = (e) => {
      e.stopPropagation();
      const x = rows[Number(b.dataset.dk)];
      pop.innerHTML = `<div class="sp-pop-h">Stint ${x.i + 1} · ${uhr(x.von)} bis ${uhr(x.bis)}</div>` + c.drivers.map(d => {
        const v = verfuegbar(d.uid, x.von, x.bis), n = zahl[d.uid] || 0, w = wunschVon(d.uid);
        return `<button type="button" class="sp-pop-f ${d.uid === x.uid ? "on" : ""}" data-pf="${esc(d.uid)}">${ava(d.uid, 26)}<span><b>${esc(memberName(d.uid))}</b><small>${n} Stints${w.max ? " / max. " + w.max : ""}</small></span><em class="${avKl(v)}"><i class="sp-av-dot ${avKl(v)}"></i>${avTx(v)}</em></button>`;
      }).join("");
      const rb = b.getBoundingClientRect(), rh = body.getBoundingClientRect();
      pop.style.left = Math.max(0, Math.min(rb.left - rh.left, rh.width - 320)) + "px";
      pop.style.top = (rb.bottom - rh.top + 6) + "px";
      pop.hidden = false;
      pop.querySelectorAll("[data-pf]").forEach(fb => fb.onclick = () => { zu(); if (fb.dataset.pf !== x.uid) setzeFahrer(x.i, fb.dataset.pf); });
      waehle(x.i, false);
    });
    pop.onclick = (e) => e.stopPropagation();
    if (S.popZu) document.removeEventListener("click", S.popZu);
    S.popZu = zu; document.addEventListener("click", zu);
    // Zeitstrahl: Stint anklicken = in der Liste zeigen, in andere Fahrerzeile ziehen = Fahrer tauschen
    $$(".sp-sw-b").forEach(bl => bl.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      const i = Number(bl.dataset.st), x = rows[i];
      const y0 = e.clientY, x0 = e.clientX;
      let zieht = false, ziel = null, geist = null, vorschau = null;
      bl.setPointerCapture(e.pointerId);
      bl.onpointermove = (ev) => {
        if (x.real) return;
        if (!zieht && Math.hypot(ev.clientY - y0, ev.clientX - x0) < 5) return;
        if (!zieht) {
          zieht = true;
          const rr = bl.getBoundingClientRect();
          geist = bl.cloneNode(true);
          geist.classList.remove("on");
          geist.classList.add("sp-sw-geist");
          Object.assign(geist.style, { left: rr.left + "px", top: rr.top + "px", width: rr.width + "px", height: rr.height + "px", bottom: "auto" });
          geist.style.setProperty("--c", getComputedStyle(bl).getPropertyValue("--c"));
          document.body.appendChild(geist);
          bl.classList.add("quelle");
        }
        geist.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px)`;
        const unter = document.elementFromPoint(ev.clientX, ev.clientY);
        const row = unter && unter.closest(".sp-sw-row[data-row]");
        const neuZiel = row && row.dataset.row !== x.uid ? row : null;
        if (neuZiel === ziel) return;
        if (ziel) ziel.classList.remove("ziel");
        if (vorschau) { vorschau.remove(); vorschau = null; }
        ziel = neuZiel;
        if (!ziel) return;
        ziel.classList.add("ziel");
        vorschau = document.createElement("div");
        vorschau.className = "sp-sw-b sp-sw-vorschau";
        vorschau.style.left = bl.style.left; vorschau.style.width = bl.style.width;
        vorschau.innerHTML = `<b>${i + 1}</b>`;
        ziel.querySelector(".sp-sw-lane").appendChild(vorschau);
      };
      bl.onpointerup = bl.onpointercancel = () => {
        bl.onpointermove = bl.onpointerup = bl.onpointercancel = null;
        if (geist) geist.remove();
        if (vorschau) vorschau.remove();
        bl.classList.remove("quelle");
        $$(".sp-sw-row.ziel").forEach(z => z.classList.remove("ziel"));
        if (zieht && ziel) setzeFahrer(i, ziel.dataset.row);
        else if (!zieht) waehle(i, true);
      };
    });
  }
  // Stintzeiten für die Erinnerungen aktuell halten: weicht der gespeicherte Ablauf ab, wird das Fahrzeug gespeichert
  function planSync(c) {
    if (!c || !(c.drivers.some(d => d.uid === S.me) || META.isAdmin)) return;
    const r = rechne(c, null);
    if (r.fehler.length) return;
    const neu = r.rows.filter(x => !x.real).map(x => ({ i: x.i, u: x.uid, v: Math.round(x.von) }));
    if (JSON.stringify(neu) !== JSON.stringify(c.schedule || [])) dirty();
  }

  function stintTabelle(c, r, live) {
    if (r.fehler.length) return `<div class="tm-box sp-warn"><h5>Noch nicht berechenbar</h5>${r.fehler.map(f => `<div>• ${esc(f)}</div>`).join("")}</div>`;
    const rows = r.rows;
    const stopps = rows.filter(x => x.pit).length;
    const runden = rows.reduce((a, x) => a + x.laps, 0);
    const sprit = rows.reduce((a, x) => a + x.fuel, 0);
    const ende = rows.length ? rows[rows.length - 1].bis : 0;
    const zeitFahrer = {};
    rows.forEach(x => { if (x.uid) zeitFahrer[x.uid] = (zeitFahrer[x.uid] || 0) + (x.bis - x.von); });
    const avDot = (x) => {
      if (!x.uid || x.real) return "";
      const v = verfuegbar(x.uid, x.von, x.bis, c);
      return `<span class="sp-dot ${v === -1 ? "" : VCOL[v]}" title="${v === -1 ? "Nichts eingetragen" : VTXT[v]}"></span>`;
    };
    const fahrerSel = (x) => {
      if (live || x.real) return `<b>${esc(x.name || "–")}</b>`;
      return `<select class="tm-select sp-sel" data-sd="${x.i}">${c.drivers.map(d => `<option value="${d.uid}" ${d.uid === x.uid ? "selected" : ""}>${esc(memberName(d.uid))}</option>`).join("")}</select>`;
    };
    const rundenFeld = (x) => {
      if (live || x.real) return `<b>${x.laps}</b>${x.real === "laufend" ? `<small>${x.gefahren} gefahren</small>` : ""}`;
      const a = c.stints[x.i] || {};
      return `<input class="tm-input sp-laps" data-sl="${x.i}" type="number" min="0" max="999" placeholder="${x.laps}" value="${a.laps > 0 ? a.laps : ""}">`;
    };
    const box = (x) => {
      if (!x.pit) return x.letzter ? '<span class="sp-ziel">🏁 Ziel</span>' : "";
      if (x.pit.hand) return `<span class="sp-pit">von Hand${x.pit.rein > 0 ? " · +" + x.pit.rein.toFixed(1) + " L" : ""}${x.pit.wechsel ? " · Fahrerwechsel" : ""}${x.pit.reifen ? " · Reifen" : ""}</span>`;
      const teile = [`${Math.round(x.pit.total)} s`, x.pit.rein > 0.05 ? `+${x.pit.rein.toFixed(1)} L` : "", x.pit.wechsel ? "Fahrerwechsel" : ""].filter(Boolean).join(" · ");
      const reifen = live || x.real ? (x.pit.reifen ? " · Reifen" : "") : ` <label class="sp-rf" title="Reifen wechseln"><input type="checkbox" data-sr="${x.i + 1}" ${x.pit.reifen ? "checked" : ""}>Reifen</label>`;
      return `<span class="sp-pit">${teile}${reifen}</span>`;
    };
    const zustand = (x) => x.real === "fertig" ? " · gefahren" : x.real === "hand" ? " · gefahren (von Hand)" : x.real === "laufend" ? " · läuft" : "";
    const FARBEN = ["#e11324", "#3d8bfd", "#2ecc71", "#ffb020", "#b36bff", "#00c2c7", "#ff6bb5", "#9aa4b2"];
    const farbe = (uid) => FARBEN[Math.max(0, c.drivers.findIndex(d => d.uid === uid)) % FARBEN.length];
    const gesamt = rows.length ? rows[rows.length - 1].bis - rows[0].von : 1;
    const gantt = rows.length ? `<div class="sp-gantt">${rows.map((x, k) => `<div class="sp-gseg ${x.real ? "real " + x.real : ""}" style="--g:${Math.max(1, Math.round((x.bis - x.von) / gesamt * 1000))};--c:${farbe(x.uid)}" title="Stint ${x.i + 1}: ${esc(x.name || "–")} · ${uhr(x.von)} bis ${uhr(x.bis)} · ${x.laps} Runden"><b>${x.i + 1} · ${esc((x.name || "–").split(" ")[0])}</b><small>${uhr(x.von)} · ${x.laps} Rd.</small></div>${k < rows.length - 1 ? '<i class="sp-gpit"></i>' : ""}`).join("")}</div>
      <div class="sp-gachse"><span>${tagUhr(rows[0].von)}</span><span>Ziel ca. ${uhr(ende)}</span></div>` : "";
    return `
      ${gantt}
      <div class="sp-flegende">${Object.entries(zeitFahrer).map(([u, ms]) => { const n = rows.filter(x => x.uid === u).length, w = wunschVon(u), zuviel = w.max && n > w.max; return `<span class="${zuviel ? "zuviel" : ""}" style="--c:${farbe(u)}"><i></i>${ava(u, 22)}${esc(memberName(u))} · ${n} ${n === 1 ? "Stint" : "Stints"}${w.max ? " / max. " + w.max : ""} · ${dauer(ms)}</span>`; }).join("")}</div>
      <div class="wk-tiles sp-tiles">
        <div class="wk-tile"><small>Stints</small><b>${rows.length}</b></div>
        <div class="wk-tile"><small>Boxenstopps</small><b>${stopps}</b></div>
        <div class="wk-tile"><small>Runden gesamt</small><b>${runden}</b></div>
        <div class="wk-tile"><small>Sprit gesamt</small><b>${Math.round(sprit)} L</b></div>
        <div class="wk-tile"><small>Zieleinlauf ca.</small><b>${ende ? uhr(ende) : "–"}</b></div>
      </div>
      <div class="sp-tbl-wrap"><table class="sp-tbl">
        <thead><tr><th>#</th><th>Fahrer</th><th>Zeit</th><th>Runden</th><th>Ø Runde</th><th>Sprit</th><th>Boxenstopp danach</th></tr></thead>
        <tbody>${rows.map(x => `<tr class="${x.real ? "real " + x.real : ""}">
          <td class="sp-nr">${x.i + 1}</td>
          <td><div class="sp-fz">${avDot(x)}${fahrerSel(x)}</div></td>
          <td class="sp-zt">${uhr(x.von)} bis ${uhr(x.bis)}<small>${dauer(x.bis - x.von)}${zustand(x)}</small></td>
          <td class="sp-rd">${rundenFeld(x)}</td>
          <td>${fmtLap(x.pace)}</td>
          <td>${x.fuel.toFixed(1)} L</td>
          <td>${box(x)}</td></tr>`).join("")}</tbody>
      </table></div>
      <p class="tm-muted sp-legende"><span class="sp-dot ja"></span> verfügbar <span class="sp-dot evtl"></span> vielleicht <span class="sp-dot nein"></span> nicht verfügbar <span class="sp-dot"></span> nichts eingetragen</p>`;
  }
  function bindStintEdit(body, c, neu) {
    const ensure = (i) => { while (c.stints.length <= i) c.stints.push({ d: "", laps: 0, reifen: null }); return c.stints[i]; };
    const fixe = () => { rechne(c, null).rows.forEach(x => { if (x.real) return; const s = ensure(x.i); if (!s.d) s.d = x.uid; }); };
    body.querySelectorAll("[data-sd]").forEach(s => s.onchange = () => { fixe(); ensure(Number(s.dataset.sd)).d = s.value; dirty(); neu(body); });
    body.querySelectorAll("[data-sl]").forEach(s => s.onchange = () => { fixe(); ensure(Number(s.dataset.sl)).laps = Math.max(0, Math.round(num(s.value))); dirty(); neu(body); });
    body.querySelectorAll("[data-sr]").forEach(s => s.onchange = () => { fixe(); ensure(Number(s.dataset.sr)).reifen = s.checked; dirty(); neu(body); });
  }

  /* ---------- Schritt 4: Live (Garage 61) + Boxenstopp von Hand ---------- */
  async function stepLive(body) {
    const c = S.draft, mine = alive;
    // NEU (28.11.2026): zuerst Spotting (Toolbox / F2F Overlay), sonst Garage 61; jede Minute und per Knopf
    const kopf = () => {
      const l = S.live, sp = spotFuer(c);
      let txt = "Lädt …", live = false;
      if (sp && sp.stints && sp.stints.length) {
        live = true;
        txt = `Aus dem Spotting · Stand ${uhr(sp.at)} · ${sp.stints.length} ${sp.stints.length === 1 ? "Stint" : "Stints"}` + (sp.rennstart ? ` · Rennstart ${uhr(sp.rennstart)} (grüne Flagge)` : "");
      } else if (l) {
        if (l.status === "live") { live = true; const n = l.autos && l.autos[c.key] ? l.autos[c.key].laps : 0; txt = `Kein Spotting für dieses Fahrzeug · ${n} Runden aus Garage 61, Stand ${uhr(l.at)}`; }
        else txt = "Kein Spotting für dieses Fahrzeug. " + (l.info || l.status);
      }
      return `<div class="tm-box sp-livebox"><h5>Live <span class="tm-badge ${live ? "live" : "grey"}">${live ? "Live" : "Info"}</span></h5>
        <p class="hint">${esc(txt)}</p>
        ${sp && sp.spaet && sp.stints && sp.stints.length ? `<p class="hint">Das Spotting lief erst ab ${uhr(sp.stints[0].von)}, die Stints davor fehlen.</p>` : ""}
        <p class="sp-kurz">Holt jede Minute die echten Stints aus dem Spotting (Toolbox / F2F Overlay), sonst aus Garage 61. Gefahrene Stints werden markiert, der Rest ab jetzt neu gerechnet. Nächste Aktualisierung ${S.liveAt ? uhr(S.liveAt + LIVE_MS) : "gleich"}.</p>
        <div class="tm-actions">${C.btn("↻ Jetzt aktualisieren", "red sm", 'id="sp-lv"')}</div></div>`;
    };
    const handBox = () => {
      const stops = c.stops || [];
      const naechste = rechne(c, null).rows.find(x => !x.real);
      return `<details class="tm-box sp-hand" ${stops.length ? "open" : ""}><summary><h5>Boxenstopp von Hand eintragen</h5><span class="tm-muted">Notlösung, wenn Garage 61 nichts liefert</span></summary>
        <div class="sp-grid" style="margin-top:12px">
          <label class="sp-f"><span>Runde<small>Gesamtrunde beim Stopp</small></span><input class="tm-input" type="number" min="1" id="hs-lap" placeholder="z. B. 32"></label>
          <label class="sp-f"><span>Boxenausfahrt<small>Datum und Uhrzeit</small></span><input class="tm-input" type="datetime-local" id="hs-at" value="${toLocalInput(Date.now())}"></label>
          <label class="sp-f"><span>Fahrer danach</span><select class="tm-select" id="hs-u">${c.drivers.map(d => `<option value="${d.uid}" ${naechste && naechste.uid === d.uid ? "selected" : ""}>${esc(memberName(d.uid))}</option>`).join("")}</select></label>
          <label class="sp-f"><span>Getankt<small>Liter, leer = voll</small></span><input class="tm-input" type="number" min="0" step="0.1" id="hs-fuel"></label>
        </div>
        <label class="sp-check"><input type="checkbox" id="hs-reifen"> Reifen gewechselt</label>
        <div class="tm-actions" style="margin-top:10px">${C.btn("Boxenstopp eintragen", "red sm", 'id="hs-save"')}</div>
        ${stops.length ? `<div class="td-label">Eingetragen</div>${stops.map((s, i) => `<div class="sp-hs-row"><b>Runde ${s.lap}</b><span>${tagUhr(s.at)} · danach ${esc(memberName(s.u))}${s.fuel ? " · +" + s.fuel + " L" : ""}${s.reifen ? " · Reifen" : ""}${s.by ? " · von " + esc(s.by) : ""}</span><button type="button" class="sp-x" data-hsdel="${i}" title="Löschen">✕</button></div>`).join("")}` : ""}
      </details>`;
    };
    const zeichne = () => {
      if (mine !== alive || S.step !== "live" || !document.body.contains(body)) return;
      const lc = liveFuer(c);
      const r = rechne(c, lc);
      const quelle = r.quelle === "spot" ? '<p class="tm-muted sp-quelle">Grundlage: echte Stints aus dem Spotting</p>' : r.quelle === "g61" ? '<p class="tm-muted sp-quelle">Grundlage: echte Runden aus Garage 61</p>' : r.quelle === "hand" ? '<p class="tm-muted sp-quelle">Grundlage: von Hand eingetragene Boxenstopps</p>' : "";
      body.innerHTML = kopf() + quelle + stintTabelle(c, r, true) + handBox();
      const lv = $("#sp-lv");
      if (lv) lv.onclick = () => holen(true);
      const hs = $("#hs-save");
      if (hs) hs.onclick = async () => {
        const lap = Math.round(num($("#hs-lap").value));
        const at = fromLocalInput($("#hs-at").value);
        if (!(lap > 0) || !at) return C.toast("Runde und Uhrzeit angeben");
        hs.disabled = true;
        try {
          const x = await C.api("/stint/stop", { method: "POST", body: { id: S.id, key: c.key, stop: { lap, at, u: $("#hs-u").value, fuel: num($("#hs-fuel").value), reifen: $("#hs-reifen").checked } } });
          C.toast(x.info, true); await neuLaden();
        } catch (e) { C.toast(e.message); hs.disabled = false; }
      };
      $$("[data-hsdel]").forEach(b => b.onclick = async () => {
        if (!confirm("Diesen Boxenstopp löschen?")) return;
        try { const x = await C.api("/stint/stop/delete", { method: "POST", body: { id: S.id, key: c.key, idx: Number(b.dataset.hsdel) } }); C.toast(x.info, true); await neuLaden(); }
        catch (e) { C.toast(e.message); }
      });
    };
    const holen = async (manuell) => {
      if (mine !== alive) return;
      const lv = $("#sp-lv"); if (lv) lv.disabled = true;
      try { S.live = await C.api("/stint/live?id=" + encodeURIComponent(S.id)); S.liveAt = Date.now(); }
      catch (e) { S.live = { status: "fehler", info: e.message }; }
      // nicht neu zeichnen, während jemand gerade einen Boxenstopp eintippt
      const fokus = document.activeElement;
      if (!manuell && fokus && fokus.closest && fokus.closest(".sp-hand")) return;
      zeichne();
      if (manuell) { const sp = spotFuer(c); if (sp && sp.stints && sp.stints.length) C.toast("Aktualisiert", true); else if (S.live && S.live.status !== "live") C.toast("Kein Spotting. " + (S.live.info || "Keine Live-Daten")); else C.toast("Aktualisiert (Garage 61)", true); }
    };
    zeichne();
    if (!S.live || Date.now() - S.liveAt > LIVE_MS - 5000) await holen(false);
    clearInterval(S.liveT);
    S.liveT = setInterval(() => {
      if (mine !== alive || !document.body.contains(body)) { clearInterval(S.liveT); return; }
      if (S.step === "live" && document.visibilityState === "visible" && Date.now() - S.liveAt >= LIVE_MS) holen(false);
    }, 30000);
  }

  // Licht folgt der Maus auf Karten im Dashboard (nur Optik)
  if (!window.__f2fSpot) {
    window.__f2fSpot = true;
    document.addEventListener("pointermove", (e) => {
      const k = e.target.closest && e.target.closest(".td .tm-box, .td .tp-widget, .td .td-q, .td .lk-card, .td .tn-card, .td .sp-card, .td .sp-vcard");
      if (!k) return;
      const r = k.getBoundingClientRect();
      k.style.setProperty("--mx", (e.clientX - r.left) + "px");
      k.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }
  window.F2FStint = { mount };
})();
