/* ===========================================================
   TRACKGUIDE – NEU (19.12.2026)
   Du fährst eine Runde, das Dashboard nimmt dabei deinen Bildschirm auf
   (wie beim Bildschirm-Teilen) und setzt die Brems-, Gas-weg- und Gaspunkte
   einer Garage-61-Runde als Linien auf die Strecke. Raus kommt eine MP4.

   Ablauf:
   1. Runde wählen (Garage 61 oder CSV): daraus kommen Linien und Titel.
   2. Aufnahme: der Team-Trainer muss laufen. Er bekommt die Runde als
      Referenz, der Coach läuft mit und meldet jedes Start/Ziel mit genauer
      Uhrzeit. Nach einer ganzen Runde hört die Aufnahme von selbst auf.
      Die Bilder bekommen dieselbe Uhrzeit, so passen Video und Strecke.
   3. Linien ausrichten: zweimal die Linie auf den Zielstrich ziehen
      (weit und nah) – einmal pro Auto, wird im Browser gemerkt.
   4. Video erstellen: 16:9 oder 9:16, Titelbild, Linien, herunterladen.

   Videos werden nicht hochgeladen, alles bleibt auf dem PC im Browser.
   Braucht: trainer-lokal.js (Runde lesen wie im Helfer) und
   vendor/mediabunny.min.js (Video aufnehmen und schreiben, Chrome/Edge).
   =========================================================== */
(function () {
  "use strict";

  const H = "http://127.0.0.1:47888";          // Team-Trainer (Helfer) auf dem PC
  const AUGE = 1.05;                            // angenommene Augenhöhe im Auto (m) – nur für die Breite der Linien
  const BREITE = 7.5;                           // halbe Straßenbreite (m)
  const SICHT = 300;                            // Linien ab so vielen Metern vorher zeigen
  const NAH = 6;                                // näher als das: Linie ist unter dem Auto
  const TITEL_SEK = 3;                          // Titelbild am Anfang
  const KAL_WEIT = 40, KAL_NAH = 15;            // Abstände zum Zielstrich beim Ausrichten (m) – da ist der Strich noch gut zu sehen
  const LUPE = 3;                               // Vergrößerung der Lupe beim Ausrichten
  const FARBE = { "Bremsen": "#e5383b", "Gas weg": "#f4a226", "Beschleunigen": "#2ecc71" };
  const DISP = '"Saira Condensed", Impact, sans-serif', BODY = '"Barlow", system-ui, sans-serif';

  let C = null, root = null, alive = 0, tab = "video";
  const TG = {
    ref: null,        // gewählte Runde (Linien + Titel)
    rec: null,        // Aufnahme {datei, speicher, c1, c2, m, t, Lown, k, auto}
    lauf: null,       // laufende Aufnahme
    kal: null,        // Ausrichtung {hor, K} als Anteil der Bildhöhe
    kalNeu: null,     // Ausrichten läuft gerade
    fmt: "16:9",
    vid: null,        // fertiges Video {url, name, groesse, speicher}
    baut: false,
    erstesMal: true,  // beim ersten Öffnen alte Reste im Browser-Speicher wegräumen
    g61: { kombis: null, kombi: "", ich: "", runden: null, top: null, fehler: "" },
  };

  /* ---------------- Team-Trainer ---------------- */
  async function hcall(path, opts = {}, timeout = 6000) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), timeout);
    try {
      const r = await fetch(H + path, {
        method: opts.method || (opts.body !== undefined || opts.raw ? "POST" : "GET"),
        headers: opts.raw ? { "Content-Type": "text/csv", "X-Filename": encodeURIComponent(opts.name || "runde.csv") }
          : opts.body !== undefined ? { "Content-Type": "application/json" } : {},
        body: opts.raw || (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
        signal: ctl.signal,
      });
      let d = {};
      try { d = await r.json(); } catch (e) { /* leer */ }
      if (!r.ok) { const e = new Error(d.error || "Team-Trainer: Fehler " + r.status); e.status = r.status; throw e; }
      return d;
    } finally { clearTimeout(t); }
  }
  const post = (p, b, t) => hcall(p, { body: b || {} }, t);

  /* ---------------- Video-Werkzeug erst bei Bedarf laden ---------------- */
  let MBP = null;
  const mb = () => MBP || (MBP = import("/team/vendor/mediabunny.min.js?v=1.66.8").catch(() => {
    MBP = null; throw new Error("Das Video-Werkzeug konnte nicht geladen werden. Seite neu laden und nochmal versuchen.");
  }));
  const kannVideo = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && window.VideoEncoder && window.VideoDecoder && "MediaStreamTrackProcessor" in window);

  /* ---------------- Speicher für die großen Videos ----------------
     Aufnahme und fertiges Video kommen in den Speicher des Browsers (OPFS), nicht in
     den Arbeitsspeicher – so gehen auch lange Strecken wie die Nordschleife.
     Gibt es den nicht, geht es wie bisher über den Arbeitsspeicher. */
  const PRE = "trackguide-";
  async function speicherNeu(name) {
    try {
      if (!navigator.storage || !navigator.storage.getDirectory) return null;
      const dir = await navigator.storage.getDirectory();
      const h = await dir.getFileHandle(PRE + name, { create: true });
      if (!h.createWritable) return null;
      return { name: PRE + name, h, w: await h.createWritable() };
    } catch (e) { return null; }
  }
  async function speicherWeg(name) {
    if (!name) return;
    try { await (await navigator.storage.getDirectory()).removeEntry(name); } catch (e) { /* schon weg */ }
  }
  // Reste von früher (Seite neu geladen) wegräumen
  async function speicherAufraeumen() {
    try {
      const dir = await navigator.storage.getDirectory(), weg = [];
      for await (const n of dir.keys()) if (n.startsWith(PRE)) weg.push(n);
      for (const n of weg) await dir.removeEntry(n).catch(() => {});
    } catch (e) { /* egal */ }
  }
  const zielFuer = (MB, D) => D ? new MB.StreamTarget(D.w, { chunked: true, chunkSize: 8 * 1024 * 1024 }) : new MB.BufferTarget();
  const dateiAus = async (output, D) => D ? await D.h.getFile() : new Blob([output.target.buffer], { type: "video/mp4" });

  // Zeitgeber, der auch im Hintergrund weiterläuft (beim Fahren liegt der Tab hinter iRacing)
  function ticker(ms, fn) {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms});`], { type: "text/javascript" }));
    const w = new Worker(url);
    w.onmessage = fn;
    return () => { w.terminate(); URL.revokeObjectURL(url); };
  }

  /* ---------------- Rechnen ---------------- */
  function suche(x, xp) {
    const n = xp.length;
    if (x <= xp[0]) return 0;
    if (x >= xp[n - 1]) return n - 2;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xp[m] <= x) lo = m; else hi = m; }
    return lo;
  }
  function interp1(x, xp, fp) {
    const n = xp.length;
    if (n === 1) return fp[0];
    if (x <= xp[0]) return fp[0];
    if (x >= xp[n - 1]) return fp[n - 1];
    const j = suche(x, xp), d = xp[j + 1] - xp[j];
    return d ? fp[j] + (fp[j + 1] - fp[j]) * (x - xp[j]) / d : fp[j];
  }
  // gleitender Mittelwert über eine geschlossene Runde
  function kreisGlatt(a, w) {
    const n = a.length, h = w >> 1, out = new Float64Array(n), pre = new Float64Array(n + 2 * h + 1);
    for (let i = 0; i < n + 2 * h; i++) pre[i + 1] = pre[i] + a[((i - h) % n + n) % n];
    for (let i = 0; i < n; i++) out[i] = (pre[i + 2 * h + 1] - pre[i]) / (2 * h + 1);
    return out;
  }
  function gradient(f) {
    const n = f.length, g = new Float64Array(n);
    g[0] = f[1] - f[0]; g[n - 1] = f[n - 1] - f[n - 2];
    for (let i = 1; i < n - 1; i++) g[i] = (f[i + 1] - f[i - 1]) / 2;
    return g;
  }
  const zeitText = s => { const m = Math.floor(s / 60), r = s - m * 60; return m + ":" + (r < 10 ? "0" : "") + r.toFixed(3); };
  const sauber = s => String(s || "").replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim();

  // Runde aus der CSV: Strecke als Linie (GPS), Stellen für Bremsen / Gas weg / Beschleunigen
  function referenzAus(text, name, extra) {
    const lap = window.F2FTrainerLokal.runde(text, name);
    const c = lap.cols, L = lap.track_length;
    if (!c.Lat || !c.Lon || !(L > 500) || L === 4000) throw new Error("In dieser Runde fehlen die GPS-Daten. Nimm eine Runde aus Garage 61.");
    const info = window.F2FTrainerLokal.info(lap);
    const d = c.LapDistPct, dd = [], xx = [], yy = [];
    let la0 = 0, lo0 = 0, k0 = 0;
    for (let i = 0; i < d.length; i++) if (Number.isFinite(c.Lat[i]) && Number.isFinite(c.Lon[i]) && !(Math.abs(c.Lat[i]) < 1e-9 && Math.abs(c.Lon[i]) < 1e-9)) { la0 += c.Lat[i]; lo0 += c.Lon[i]; k0++; }
    la0 /= k0; lo0 /= k0;
    const kx = Math.cos(la0 * Math.PI / 180) * 111320.0;
    for (let i = 0; i < d.length; i++) {
      const a = c.Lat[i], b = c.Lon[i];
      if (Number.isFinite(a) && Number.isFinite(b) && !(Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9) && (!dd.length || d[i] > dd[dd.length - 1])) {
        dd.push(d[i]); xx.push((b - lo0) * kx); yy.push((a - la0) * 110540.0);
      }
    }
    if (dd.length < 50) throw new Error("In dieser Runde fehlen die GPS-Daten. Nimm eine Runde aus Garage 61.");
    const dA = Array.from(d), num = a => Array.from(a, v => Number.isFinite(v) ? v : 0);
    const thr = num(c.Throttle), brk = num(c.Brake), spd = num(c.Speed), gear = num(c.Gear);
    const n = Math.floor(L), X = new Float64Array(n), Y = new Float64Array(n), TH = new Float64Array(n), BR = new Float64Array(n), V = new Float64Array(n), G = new Int32Array(n);
    for (let s = 0; s < n; s++) {
      const p = s / L;
      X[s] = interp1(p, dd, xx); Y[s] = interp1(p, dd, yy);
      TH[s] = interp1(p, dA, thr); BR[s] = interp1(p, dA, brk); V[s] = interp1(p, dA, spd) * 3.6;
      let j = 0, lo = 0, hi = dA.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (dA[m] < p) lo = m + 1; else hi = m; }
      j = Math.min(dA.length - 1, lo);
      G[s] = Math.trunc(gear[j]);
    }
    // Straßenmitte: geglättete Linie, höchstens 5 m neben der Fahrlinie (wie in der Probe)
    const Xs = kreisGlatt(X, 121), Ys = kreisGlatt(Y, 121);
    const gx = gradient(kreisGlatt(X, 9)), gy = gradient(kreisGlatt(Y, 9));
    const CX = new Float64Array(n), CY = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const l = Math.hypot(gx[i], gy[i]) || 1, nx = -gy[i] / l, ny = gx[i] / l;
      const dev = Math.max(-5, Math.min(5, (Xs[i] - X[i]) * nx + (Ys[i] - Y[i]) * ny));
      CX[i] = X[i] + nx * dev; CY[i] = Y[i] + ny * dev;
    }
    const cgx = gradient(kreisGlatt(CX, 15)), cgy = gradient(kreisGlatt(CY, 15));
    const LX = new Float64Array(n), LY = new Float64Array(n), RX = new Float64Array(n), RY = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const l = Math.hypot(cgx[i], cgy[i]) || 1, nx = -cgy[i] / l, ny = cgx[i] / l;
      LX[i] = CX[i] + nx * BREITE; LY[i] = CY[i] + ny * BREITE; RX[i] = CX[i] - nx * BREITE; RY[i] = CY[i] - ny * BREITE;
    }
    // Stellen
    let ev = [], zustand = "gas";
    const alle = (a, b, f) => { for (let k = a; k < Math.min(b, n); k++) if (!f(k)) return false; return true; };
    for (let i = 0; i < n; i++) {
      if (BR[i] > 0.08 && zustand !== "bremse") { ev.push({ name: "Bremsen", i }); zustand = "bremse"; }
      else if (BR[i] <= 0.08 && TH[i] < 0.6 && zustand === "gas" && alle(i, i + 12, k => TH[k] < 0.6)) { ev.push({ name: "Gas weg", i }); zustand = "weg"; }
      else if (TH[i] > 0.6 && BR[i] <= 0.08 && (zustand === "bremse" || zustand === "weg") && alle(i, i + 6, k => TH[k] > 0.6)) { ev.push({ name: "Beschleunigen", i }); zustand = "gas"; }
    }
    ev = ev.filter((e, k) => !(e.name === "Gas weg" && ev[k + 1] && ev[k + 1].name === "Bremsen" && ev[k + 1].i - e.i < 40));
    for (const e of ev) {
      if (e.name === "Bremsen") {
        const nach = ev.find(q => q.i > e.i && q.name === "Beschleunigen"), j = nach ? nach.i : e.i;
        let vmin = Infinity; for (let k = e.i; k <= j; k++) vmin = Math.min(vmin, V[k]);
        e.info = `runter in den ${G[Math.min(j, n - 1)]}. Gang · ${Math.round(vmin)} km/h`;
      } else if (e.name === "Beschleunigen") e.info = `${G[e.i]}. Gang · ${Math.round(V[e.i])} km/h`;
      else e.info = `${Math.round(V[e.i])} km/h · ${G[e.i]}. Gang`;
    }
    const unb = v => !v || v === "?";
    const strecke = (extra && extra.strecke) || lap.track, auto = (extra && extra.auto) || lap.car;
    const zeit = !unb(lap.laptime) ? lap.laptime : zeitText((d.length - 1) / 60).replace(/(\.\d)\d\d$/, "$1");
    return { text, name, L, n, X, Y, LX, LY, RX, RY, ev, strecke: unb(strecke) ? "" : strecke, auto: unb(auto) ? "" : auto,
      fahrer: (extra && extra.fahrer) || (unb(info.fahrer) ? "" : info.fahrer) || "", zeit };
  }

  /* ---------------- Bild: Kamera und Linien ---------------- */
  const idx = i => ((i % TG.ref.n) + TG.ref.n) % TG.ref.n;
  function pose(s) {
    const R = TG.ref, i0 = Math.floor(s), fr = s - i0, a = idx(i0), b = idx(i0 + 1);
    let hx = R.X[idx(i0 + 14)] - R.X[idx(i0 - 2)], hy = R.Y[idx(i0 + 14)] - R.Y[idx(i0 - 2)];
    const l = Math.hypot(hx, hy) || 1;
    return { x: R.X[a] + (R.X[b] - R.X[a]) * fr, y: R.Y[a] + (R.Y[b] - R.Y[a]) * fr, hx: hx / l, hy: hy / l };
  }
  // Kamera in Pixeln des aufgenommenen Bildes
  function kamera(sw, sh) {
    const K = TG.kal.K * sh;
    return { cx: sw / 2, hor: TG.kal.hor * sh, K, f: K / AUGE };
  }
  function proj(px, py, P, cam) {
    const rx = px - P.x, ry = py - P.y, fwd = rx * P.hx + ry * P.hy, rgt = rx * P.hy - ry * P.hx;
    if (fwd < 0.8) return null;
    return [cam.cx + cam.f * rgt / fwd, cam.hor + cam.K / fwd, fwd];
  }
  // Zeit (Unix-Sekunden) <-> Meter auf der Runde
  function sBei(w) {
    const R = TG.rec, tau = Math.max(0, Math.min(R.t[R.t.length - 1], (w - R.c1) * R.k));
    return interp1(tau, R.t, R.m) / R.Lown * TG.ref.L;
  }
  function wBeiS(sRef) {
    const R = TG.rec, m = sRef / TG.ref.L * R.Lown;
    return R.c1 + interp1(m, R.m, R.t) / R.k;
  }

  // Linien und Schrift auf ein Bild. tr: wie das Aufnahmebild ins Ausgabebild gelegt wurde
  function overlay(g, w, tr, ow, oh) {
    const R = TG.ref, cam = kamera(tr.sw, tr.sh), s = sBei(w), P = pose(s);
    const X = x => tr.ox + x * tr.sc, Y = y => tr.oy + y * tr.sc;
    const vorne = R.ev.map(e => ({ e, ab: ((e.i - s) % R.n + R.n) % R.n })).filter(o => o.ab > NAH && o.ab < SICHT).sort((a, b) => a.ab - b.ab);
    const einh = Math.min(ow, oh) / 1080, hoch = ow < oh;
    // erst die weiten, dann die nahen (die nahe liegt oben drauf)
    for (const { e, ab } of vorne.slice().reverse()) {
      const j = e.i, j2 = idx(e.i + 5);
      const p1 = proj(R.LX[j], R.LY[j], P, cam), p2 = proj(R.RX[j], R.RY[j], P, cam), q1 = proj(R.LX[j2], R.LY[j2], P, cam), q2 = proj(R.RX[j2], R.RY[j2], P, cam);
      if (!p1 || !p2) continue;
      const alpha = Math.min(1, (SICHT - ab) / 80);
      g.globalAlpha = alpha * 0.9; g.fillStyle = FARBE[e.name];
      g.beginPath(); g.moveTo(X(p1[0]), Y(p1[1])); g.lineTo(X(p2[0]), Y(p2[1]));
      if (q1 && q2) { g.lineTo(X(q2[0]), Y(q2[1])); g.lineTo(X(q1[0]), Y(q1[1])); }
      g.closePath(); g.fill();
      g.lineWidth = Math.max(3, 4 * einh); g.strokeStyle = FARBE[e.name];
      g.beginPath(); g.moveTo(X(p1[0]), Y(p1[1])); g.lineTo(X(p2[0]), Y(p2[1])); g.stroke();
      g.globalAlpha = 1;
    }
    // Schrift an der nächsten Linie
    const nah = vorne[0];
    if (nah && nah.ab < 250) {
      const j = nah.e.i, p1 = proj(R.LX[j], R.LY[j], P, cam), p2 = proj(R.RX[j], R.RY[j], P, cam);
      if (p1 && p2) {
        const my = Math.min(Y(p1[1]), Y(p2[1]));
        const gr = Math.max(26, Math.min(64, 2600 / nah.ab)) * einh * (hoch ? 1.3 : 1);
        g.font = `700 ${gr}px ${DISP}`;
        const halb = Math.max(g.measureText(nah.e.name.toUpperCase()).width, (g.font = `600 ${gr * 0.5}px ${BODY}`, g.measureText(nah.e.info).width)) / 2 + 20 * einh;
        const mx = Math.max(halb, Math.min(ow - halb, (X(p1[0]) + X(p2[0])) / 2));
        g.textAlign = "center"; g.lineJoin = "round";
        g.font = `700 ${gr}px ${DISP}`; g.lineWidth = gr * 0.16; g.strokeStyle = "rgba(0,0,0,.75)";
        g.strokeText(nah.e.name.toUpperCase(), mx, my - gr * 0.95); g.fillStyle = FARBE[nah.e.name]; g.fillText(nah.e.name.toUpperCase(), mx, my - gr * 0.95);
        g.font = `600 ${gr * 0.5}px ${BODY}`; g.lineWidth = gr * 0.1;
        g.strokeText(nah.e.info, mx, my - gr * 0.3); g.fillStyle = "#fff"; g.fillText(nah.e.info, mx, my - gr * 0.3);
        g.textAlign = "left";
      }
    }
    kopf(g, ow, oh, vorne[0]);
  }
  // Leiste oben: Strecke, Auto, von wem die Punkte sind; darunter die nächste Stelle
  // Schrift so groß wie möglich, aber nicht breiter als maxB
  function passend(g, text, gewicht, groesse, art, maxB) {
    let gr = groesse;
    g.font = `${gewicht} ${gr}px ${art}`;
    while (gr > 10 && g.measureText(text).width > maxB) { gr -= 1; g.font = `${gewicht} ${gr}px ${art}`; }
  }
  function kopf(g, ow, oh, naechste) {
    const R = TG.ref, hoch = ow < oh, e = Math.min(ow, oh) / 1080, bh = (hoch ? 170 : 96) * e;
    g.fillStyle = "rgba(10,10,14,.72)"; g.fillRect(0, 0, ow, bh);
    g.fillStyle = "#e5383b"; g.fillRect(0, 0, 8 * e, bh);
    g.textAlign = "left"; g.fillStyle = "#fff";
    const rechts = hoch ? 0 : 260 * e;
    passend(g, String(R.strecke).toUpperCase(), 700, (hoch ? 50 : 40) * e, DISP, ow - 60 * e - rechts);
    g.fillText(String(R.strecke).toUpperCase(), 30 * e, (hoch ? 62 : 46) * e);
    g.fillStyle = "#cfd0d6";
    const von = vonText(R);
    if (hoch) {
      passend(g, R.auto, 500, 30 * e, BODY, ow - 60 * e); g.fillText(R.auto, 30 * e, 108 * e);
      passend(g, von, 500, 30 * e, BODY, ow - 60 * e); g.fillText(von, 30 * e, 148 * e);
    } else {
      const unter = `${R.auto}  ·  ${von}`;
      passend(g, unter, 500, 22 * e, BODY, ow - 60 * e - rechts); g.fillText(unter, 30 * e, 80 * e);
      g.textAlign = "right"; g.fillStyle = "#e5383b"; g.font = `700 ${26 * e}px ${DISP}`; g.fillText("F2F TRACKGUIDE", ow - 30 * e, 58 * e); g.textAlign = "left";
    }
    if (naechste && naechste.ab < 400) {
      const t = `${naechste.e.name} in ${Math.round(naechste.ab)} m`, fh = (hoch ? 46 : 34) * e;
      g.font = `700 ${fh}px ${DISP}`;
      const bw = g.measureText(t).width + 50 * e, bx = (ow - bw) / 2, by = bh + 14 * e;
      g.fillStyle = "rgba(10,10,14,.72)"; g.fillRect(bx, by, bw, fh * 1.5);
      g.fillStyle = FARBE[naechste.e.name]; g.textAlign = "center"; g.fillText(t, ow / 2, by + fh * 1.12); g.textAlign = "left";
    }
  }
  const vonText = R => R.fahrer ? `Punkte von ${R.fahrer} · ${R.zeit}` : `Punkte aus der Runde ${R.zeit}`;
  // Titelbild am Anfang
  function titelbild(g, ow, oh, alpha) {
    const R = TG.ref, e = Math.min(ow, oh) / 1080, hoch = ow < oh;
    g.fillStyle = "#101014"; g.fillRect(0, 0, ow, oh);
    g.globalAlpha = alpha;
    // Streckenform
    let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
    for (let i = 0; i < R.n; i += 4) { mnx = Math.min(mnx, R.X[i]); mxx = Math.max(mxx, R.X[i]); mny = Math.min(mny, R.Y[i]); mxy = Math.max(mxy, R.Y[i]); }
    const box = hoch ? [ow * 0.12, oh * 0.50, ow * 0.76, oh * 0.38] : [ow * 0.56, oh * 0.16, ow * 0.38, oh * 0.68];
    const sk = Math.min(box[2] / (mxx - mnx), box[3] / (mxy - mny));
    const ox = box[0] + (box[2] - (mxx - mnx) * sk) / 2, oy = box[1] + box[3] - (box[3] - (mxy - mny) * sk) / 2;
    g.strokeStyle = "#e5383b"; g.lineWidth = 8 * e; g.lineJoin = "round"; g.beginPath();
    for (let i = 0; i < R.n; i += 4) { const x = ox + (R.X[i] - mnx) * sk, y = oy - (R.Y[i] - mny) * sk; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.stroke();
    for (const ev of R.ev) { g.fillStyle = FARBE[ev.name]; g.beginPath(); g.arc(ox + (R.X[ev.i] - mnx) * sk, oy - (R.Y[ev.i] - mny) * sk, 7 * e, 0, Math.PI * 2); g.fill(); }
    const x0 = hoch ? ow * 0.08 : ow * 0.07, y0 = hoch ? oh * 0.14 : oh * 0.30;
    g.fillStyle = "#e5383b"; g.font = `700 ${34 * e}px ${DISP}`; g.fillText("F2F TRACKGUIDE", x0, y0);
    g.fillStyle = "#fff"; g.font = `700 ${(hoch ? 84 : 92) * e}px ${DISP}`;
    // langer Name: in zwei Zeilen
    const woerter = String(R.strecke).split(" "), zeilen = [];
    let z = "";
    for (const w of woerter) { const t = z ? z + " " + w : w; if (g.measureText(t).width > (hoch ? ow * 0.84 : ow * 0.46) && z) { zeilen.push(z); z = w; } else z = t; }
    if (z) zeilen.push(z);
    zeilen.slice(0, 3).forEach((t, k) => g.fillText(t, x0, y0 + (95 + k * 92) * e));
    const yy = y0 + (95 + Math.min(3, zeilen.length) * 92) * e;
    g.fillStyle = "#cfd0d6"; g.font = `500 ${40 * e}px ${BODY}`;
    g.fillText(R.auto, x0, yy + 10 * e);
    g.fillText(vonText(R), x0, yy + 62 * e);
    g.font = `500 ${28 * e}px ${BODY}`;
    [["Bremsen", "Bremsen"], ["Gas weg", "Gas weg"], ["Beschleunigen", "Beschleunigen"]].forEach(([k, t], i) => {
      g.fillStyle = FARBE[k]; g.fillRect(x0 + i * 230 * e, yy + 110 * e, 34 * e, 10 * e);
      g.fillStyle = "#cfd0d6"; g.fillText(t, x0 + i * 230 * e + 44 * e, yy + 120 * e);
    });
    g.globalAlpha = 1;
  }

  /* ---------------- Oberfläche ---------------- */
  function stil() {
    if (document.getElementById("tg-stil")) return;
    const s = document.createElement("style");
    s.id = "tg-stil";
    s.textContent = `
      .tg-step{display:flex;gap:16px;padding:18px;margin-bottom:14px;border:1px solid rgba(255,255,255,.08);border-radius:14px;background:rgba(255,255,255,.02)}
      .tg-step.aus{opacity:.5}
      .tg-n{flex:0 0 38px;height:38px;border-radius:50%;background:#e5383b;color:#fff;display:flex;align-items:center;justify-content:center;font:700 20px ${DISP}}
      .tg-step.aus .tg-n{background:#3a3a42}
      .tg-b{flex:1;min-width:0}
      .tg-b h4{margin:2px 0 6px;font:700 22px ${DISP};letter-spacing:.02em;text-transform:uppercase}
      .tg-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px}
      .tg-row .tm-select{width:auto;max-width:100%}
      .tg-ref{margin-top:12px;padding:12px 14px;border-radius:10px;background:rgba(255,255,255,.04)}
      .tg-ref b{font:700 20px ${DISP}}
      .tg-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
      .tg-chip{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding:3px 10px;border-radius:20px;background:rgba(255,255,255,.06)}
      .tg-chip i{width:10px;height:10px;border-radius:2px;display:inline-block}
      .tg-hinweise{margin:8px 0 0;padding-left:18px;color:#b9bac2;font-size:14px;line-height:1.6}
      .tg-rec{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 14px;border-radius:10px;background:rgba(229,56,59,.1);border:1px solid rgba(229,56,59,.35)}
      .tg-rec .dot{width:12px;height:12px;border-radius:50%;background:#e5383b;animation:tgblink 1s infinite}
      .tg-was{flex:0 0 100%;font-size:15px}
      .tg-was2{flex:0 0 100%;font-size:13px;margin-top:-6px}
      @keyframes tgblink{50%{opacity:.25}}
      .tg-cv{display:block;width:100%;max-width:960px;border-radius:10px;background:#000;touch-action:none;cursor:ns-resize}
      .tg-cv.still{cursor:default}
      .tg-lupe{cursor:ns-resize}
      .tg-fmt{display:flex;gap:10px;flex-wrap:wrap}
      .tg-fmt button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.15);background:transparent;color:inherit;cursor:pointer;text-align:left}
      .tg-fmt button b{font:700 20px ${DISP}}
      .tg-fmt button small{color:#b9bac2}
      .tg-fmt button.on{border-color:#e5383b;background:rgba(229,56,59,.12)}
      .tg-bar{height:10px;border-radius:5px;background:rgba(255,255,255,.08);overflow:hidden;max-width:520px}
      .tg-bar i{display:block;height:100%;width:0;background:#e5383b;transition:width .2s}
      .tg-vid{display:block;max-width:100%;max-height:480px;border-radius:10px;background:#000;margin-top:12px}
      .tg-anl{display:grid;gap:14px}
      .tg-anl .tg-step svg{flex:0 0 220px;max-width:42%;height:auto;border-radius:10px;background:#15151b}
      @media (max-width:700px){.tg-anl .tg-step{flex-direction:column}.tg-anl .tg-step svg{max-width:100%}}
    `;
    document.head.appendChild(s);
  }
  const btn = (t, attr = "", cls = "sm") => `<button class="tm-btn ${cls}" ${attr}><span>${t}</span></button>`;
  const el = id => document.getElementById(id);

  function mount(element, ctx, adr) {
    unmount();
    C = ctx; root = element; tab = adr === "trackguide/anleitung" ? "anleitung" : "video";
    stil();
    root.innerHTML = C.panelHead("trackguide", "Trackguide") + `<div id="tg"></div>`;
    if (tab === "anleitung") return anleitung();
    if (!kannVideo()) {
      el("tg").innerHTML = `<div class="tm-box"><p>Der Trackguide geht nur am PC in <b>Chrome</b> oder <b>Edge</b> – dort kann das Dashboard deinen Bildschirm aufnehmen und das Video bauen.</p></div>`;
      return;
    }
    if (TG.erstesMal) { TG.erstesMal = false; if (!TG.rec && !TG.lauf && !TG.vid) speicherAufraeumen(); }
    el("tg").innerHTML = `
      <div class="tg-step" id="tg-s1"></div>
      <div class="tg-step" id="tg-s2"></div>
      <div class="tg-step" id="tg-s3"></div>
      <div class="tg-step" id="tg-s4"></div>`;
    s1(); s2(); s3(); s4();
  }
  function unmount() {
    alive++;
    // eine laufende Aufnahme oder Videoerstellung läuft weiter, auch wenn man kurz woanders klickt
    root = null;
  }
  const lebt = () => root && document.body.contains(root);

  /* ---------- 1: Runde wählen ---------- */
  async function s1() {
    const box = el("tg-s1");
    if (!box) return;
    const G = TG.g61;
    box.innerHTML = `<div class="tg-n">1</div><div class="tg-b">
      <h4>Runde wählen</h4>
      <p class="tm-muted">Von dieser Runde kommen die Linien (Bremsen, Gas weg, Beschleunigen) und der Titel im Video.</p>
      <div class="tg-row">
        <select class="tm-select" id="tg-kombi" title="Strecke und Auto"><option value="">Garage 61 lädt …</option></select>
        <select class="tm-select" id="tg-runde" title="Runde aus Garage 61"></select>
        ${btn("Diese Runde nehmen", 'id="tg-g61" title="Holt die gewählte Runde aus Garage 61"', "sm red")}
        <label class="tm-btn sm" title="Eine Runde als CSV-Datei von deinem PC nehmen"><span>CSV-Datei laden</span><input type="file" id="tg-csv" accept=".csv,text/csv" hidden></label>
      </div>
      <p class="tm-muted" id="tg-g61hin" style="margin:8px 0 0"></p>
      <div id="tg-refbox"></div></div>`;
    zeigeRef();
    el("tg-csv").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { setzeRef(referenzAus(await f.text(), f.name)); }
      catch (x) { C.toast(x.message); }
      e.target.value = "";
    };
    el("tg-g61").onclick = g61Nehmen;
    if (!G.kombis) {
      try {
        const d = await C.api("/trainer/g61/kombis");
        if (!d.ready) { ohneG61("Garage 61 ist im Dashboard noch nicht eingerichtet – nimm eine CSV-Datei."); return; }
        G.kombis = d.kombis || []; G.ich = d.ich || "";
        const eigene = G.kombis.filter(x => G.ich && x.zuletzt && x.zuletzt[G.ich]).sort((a, b) => b.zuletzt[G.ich].localeCompare(a.zuletzt[G.ich]));
        const k = eigene[0] || G.kombis[0];
        G.kombi = k ? k.t + "|" + k.c : "";
      } catch (x) { ohneG61(x.message); return; }
    }
    kombiListe();
    if (!G.runden) await rundenLaden();
    else rundenListe();
  }
  // Garage 61 geht nicht: Auswahl ausgrauen, nur CSV
  function ohneG61(text) {
    const k = el("tg-kombi"), r = el("tg-runde"), b = el("tg-g61"), h = el("tg-g61hin");
    if (k) { k.innerHTML = '<option value="">Garage 61 nicht verfügbar</option>'; k.disabled = true; }
    if (r) { r.innerHTML = ""; r.disabled = true; }
    if (b) b.disabled = true;
    if (h) h.textContent = text;
  }
  function kombiListe() {
    const G = TG.g61, s = el("tg-kombi");
    if (!s) return;
    s.innerHTML = G.kombis.length ? G.kombis.map(k => `<option value="${C.esc(k.t + "|" + k.c)}">${C.esc(k.tn + " · " + k.cn)}</option>`).join("") : '<option value="">Keine Runden in Garage 61</option>';
    s.value = G.kombi;
    s.onchange = () => { G.kombi = s.value; G.runden = null; G.top = null; rundenLaden(); };
  }
  async function rundenLaden() {
    const G = TG.g61, [t, c] = (G.kombi || "").split("|");
    if (!t || !c) { G.runden = []; return rundenListe(); }
    const fuer = G.kombi;
    G.fehler = ""; rundenListe(true);
    try {
      const d = await C.api(`/trainer/g61/runden?track=${encodeURIComponent(t)}&car=${encodeURIComponent(c)}`, { cache: "no-store" });
      if (fuer !== G.kombi) return;
      G.runden = (d.runden || []).slice().sort((a, b) => a.zeit - b.zeit);
    } catch (x) { if (fuer !== G.kombi) return; G.runden = []; G.fehler = x.message; }
    rundenListe();
  }
  async function topLaden() {
    const G = TG.g61, [t, c] = (G.kombi || "").split("|");
    if (!t || !c) return;
    const fuer = G.kombi;
    if (el("tg-g61hin")) el("tg-g61hin").textContent = "Top 20 aus Garage 61 laden …";
    try {
      const d = await C.api(`/trainer/g61/runden?quelle=top&track=${encodeURIComponent(t)}&car=${encodeURIComponent(c)}`, { cache: "no-store" });
      if (fuer !== G.kombi) return;
      G.top = (d.runden || []).slice().sort((a, b) => a.zeit - b.zeit);
    } catch (x) { G.fehler = x.message; }
    rundenListe();
  }
  function rundenListe(laedt) {
    const G = TG.g61, s = el("tg-runde"), hin = el("tg-g61hin");
    if (!s) return;
    if (laedt) { s.innerHTML = '<option value="">Runden laden …</option>'; return; }
    const opt = r => `<option value="${C.esc(r.id)}">${C.esc(zeitText(r.zeit) + " · " + r.fahrer + (r.at ? " · " + String(r.at).slice(0, 10) : ""))}</option>`;
    s.innerHTML = (G.runden && G.runden.length ? `<optgroup label="Team">${G.runden.map(opt).join("")}</optgroup>` : "")
      + (G.top && G.top.length ? `<optgroup label="Top 20 aus Garage 61">${G.top.map(opt).join("")}</optgroup>` : "")
      || '<option value="">Keine Runden für Strecke und Auto</option>';
    if (hin) hin.innerHTML = (G.fehler ? C.esc(G.fehler) + " · " : "") + (G.top ? "" : `<a href="#" id="tg-top">Top 20 aus ganz Garage 61 dazuholen</a> – schnellste Runden aller Fahrer für diese Strecke und dieses Auto`);
    const a = el("tg-top"); if (a) a.onclick = e => { e.preventDefault(); topLaden(); };
  }
  async function g61Nehmen() {
    const G = TG.g61, id = el("tg-runde") && el("tg-runde").value;
    const r = [...(G.runden || []), ...(G.top || [])].find(x => x.id === id);
    const k = (G.kombis || []).find(x => x.t + "|" + x.c === G.kombi) || {};
    if (!r) return C.toast("Erst eine Runde auswählen.");
    const b = el("tg-g61"); if (b) { b.disabled = true; b.querySelector("span").textContent = "lädt …"; }
    try {
      const res = await fetch("/api/team/trainer/g61/csv?id=" + encodeURIComponent(id), { credentials: "same-origin" });
      if (!res.ok) { let m = "Fehler " + res.status; try { m = (await res.json()).error || m; } catch (e) { /* leer */ } throw new Error(m); }
      const text = await res.text();
      const teil = s => String(s || "").replace(/\s+-\s+/g, " ").replace(/[\\/:*?"<>|]/g, " ").trim();
      const name = `G61 - ${teil(r.fahrer)} - ${teil(k.cn)} - ${teil(k.tn)} - ${zeitText(r.zeit).replace(":", ".")}.csv`;
      setzeRef(referenzAus(text, name, { strecke: k.tn, auto: k.cn, fahrer: r.fahrer }));
    } catch (x) { C.toast(x.message); }
    finally { const b2 = el("tg-g61"); if (b2) { b2.disabled = false; b2.querySelector("span").textContent = "Diese Runde nehmen"; } }
  }
  function setzeRef(ref) {
    if (TG.baut) return C.toast("Erst warten, bis das Video fertig ist.");
    // andere Strecke als in der Aufnahme? Dann passt die Aufnahme nicht mehr
    if (TG.rec && Math.abs(TG.rec.Lown - ref.L) > ref.L * 0.06) {
      speicherWeg(TG.rec.speicher); TG.rec = null; INP = null;
      C.toast("Andere Strecke gewählt – die Aufnahme passt nicht dazu und wurde verworfen.");
    }
    TG.ref = ref; videoWeg();
    zeigeRef(); s2(); s3(); s4();
  }
  function zeigeRef() {
    const box = el("tg-refbox"), R = TG.ref;
    if (!box) return;
    if (!R) { box.innerHTML = ""; return; }
    const zahl = n => R.ev.filter(e => e.name === n).length;
    const fehlt = !R.strecke || !R.auto;
    box.innerHTML = `<div class="tg-ref"><b>${C.esc(R.strecke || "Strecke?")}</b> · ${C.esc(R.auto || "Auto?")}<br>
      <span class="tm-muted">${C.esc(vonText(R))} · ${Math.round(R.L)} m</span>
      ${fehlt ? `<p style="margin:10px 0 4px">Im Dateinamen stehen Strecke oder Auto nicht – bitte eintragen, das kommt in den Titel vom Video:</p>
        <div class="tg-row" style="margin-top:4px">
          <input class="tm-input" id="tg-strecke" placeholder="Strecke, z. B. Silverstone" value="${C.esc(R.strecke)}" style="max-width:260px">
          <input class="tm-input" id="tg-auto" placeholder="Auto, z. B. Porsche 911 GT3 R" value="${C.esc(R.auto)}" style="max-width:260px">
        </div>` : ""}
      <div class="tg-chips">${["Bremsen", "Gas weg", "Beschleunigen"].map(n => `<span class="tg-chip"><i style="background:${FARBE[n]}"></i>${zahl(n)}× ${n}</span>`).join("")}</div></div>`;
    if (fehlt) {
      el("tg-strecke").oninput = e => { R.strecke = e.target.value.trim(); videoWeg(); };
      el("tg-auto").oninput = e => { R.auto = e.target.value.trim(); videoWeg(); };
    }
  }

  /* ---------- 2: Aufnahme ---------- */
  async function s2() {
    const box = el("tg-s2");
    if (!box) return;
    const kopf2 = `<div class="tg-n">2</div><div class="tg-b"><h4>Runde fahren und aufnehmen</h4>`;
    if (!TG.ref) { box.className = "tg-step aus"; box.innerHTML = kopf2 + `<p class="tm-muted">Erst oben eine Runde wählen.</p></div>`; return; }
    box.className = "tg-step";
    if (TG.lauf) { box.innerHTML = kopf2 + `<div id="tg-laeuft"></div></div>`; return laufAnzeige(); }
    if (TG.rec) {
      box.innerHTML = kopf2 + `<p>Aufnahme fertig: deine Runde ${zeitText(TG.rec.c2 - TG.rec.c1)} · ${C.esc(TG.rec.auto)}</p>
        <div class="tg-row">${btn("Neu aufnehmen", 'id="tg-neu" title="Die Aufnahme verwerfen und nochmal fahren"')}</div></div>`;
      el("tg-neu").onclick = () => {
        if (TG.baut) return C.toast("Erst warten, bis das Video fertig ist.");
        speicherWeg(TG.rec.speicher); TG.rec = null; INP = null; videoWeg();
        s2(); s3(); s4();
      };
      return;
    }
    let st = null;
    try { st = await hcall("/status", {}, 2000); } catch (e) { /* läuft nicht */ }
    if (!lebt() || !el("tg-s2")) return;
    if (!st) {
      box.innerHTML = kopf2 + `<p>Dafür muss der <b>Team-Trainer</b> auf deinem PC laufen – er sagt dem Dashboard, wann du über Start/Ziel fährst.</p>
        <div class="tg-row"><a class="tm-btn sm" href="kreidstrainer://start"><span>▶ Team-Trainer starten</span></a>${btn("Verbinden", 'id="tg-verb" title="Prüfen, ob der Team-Trainer jetzt läuft"')}</div></div>`;
      el("tg-verb").onclick = () => s2();
      return;
    }
    if (!st.authorized) {
      box.innerHTML = kopf2 + `<p>Der Team-Trainer läuft, ist aber noch nicht angemeldet. Öffne einmal <a href="#trainer/live">Team-Trainer → Live-Coach</a>, dort verbindet er sich, dann hierher zurück.</p>
        <div class="tg-row">${btn("Nochmal prüfen", 'id="tg-verb"')}</div></div>`;
      el("tg-verb").onclick = () => s2();
      return;
    }
    const ab28 = v => { const [x, y] = String(v || "0").split(".").map(Number); return x > 2 || (x === 2 && y >= 8); };
    const neuer = !ab28(st.version) && st.latest && ab28(st.latest.version)
      ? `<p class="tm-muted" style="margin:6px 0 0">Mit der neuen Version reicht immer Ausfahrt + 1 Runde: <a href="/api/team/trainer/download">Team-Trainer v${C.esc(st.latest.version)} herunterladen</a>, Dateien in den Team-Trainer-Ordner kopieren und überschreiben, Team-Trainer neu starten.</p>` : "";
    box.innerHTML = kopf2 + `<p class="tm-muted" style="margin:0">Team-Trainer verbunden (v${C.esc(st.version || "?")}).</p>${neuer}
      <ul class="tg-hinweise">
        <li>iRacing im <b>Fenster</b> oder <b>randlos</b> laufen lassen (bei echtem Vollbild bleibt die Aufnahme schwarz).</li>
        <li>In iRacing die <b>Kopfbewegung</b> ausschalten, sonst wackeln die Linien.</li>
        <li>Aufnahme in der Box starten, rausfahren und fahren. Sobald <b>eine ganze Runde</b> drin ist, hört die Aufnahme von selbst auf – hier steht immer, was gerade passiert.</li>
        <li>Die gewählte Runde wird dabei auch als Referenz in den Live-Coach geladen.</li>
      </ul>
      <div class="tg-row">${btn("Aufnahme starten", 'id="tg-start" title="Chrome fragt gleich, was aufgenommen werden soll – iRacing auswählen"', "red")}</div></div>`;
    el("tg-start").onclick = aufnahmeStarten;
  }

  async function aufnahmeStarten() {
    if (TG.lauf) return;
    const R = TG.ref;
    let stream = null, output = null, stopTick = null, D = null;
    // at: genaue Start/Ziel-Zeiten vom Team-Trainer · ausfahrt: Start/Ziel ohne Zeit (Runde zählt der Coach nicht)
    const L = TG.lauf = { start: Date.now(), at: [], ausfahrt: false, status: "", fertig: false, logId: 0, atZeit: 0, offen: 0,
      neu: false, wl: [], startUnix: Infinity, datei: null };   // neu: Team-Trainer ab 2.8 meldet jedes Start/Ziel
    s2();
    const ende = async (fehler) => {
      if (L.fertig) return; L.fertig = true;
      if (stopTick) stopTick();
      post("/coach/stop").catch(() => {});
      let datei = null;
      try { if (output && output.state === "started") { await output.finalize(); datei = await dateiAus(output, D); } }
      catch (e) { fehler = fehler || "Die Aufnahme konnte nicht gespeichert werden: " + e.message; }
      if (stream) stream.getTracks().forEach(t => t.stop());
      if (!fehler) {
        try {
          const [c1, c2] = L.at.slice(-2);
          const own = await post("/einzel", { a: L.datei ? { typ: "eigen", id: L.datei } : { typ: "letzte" } }, 30000);
          const m = [], t = [];
          own.m.forEach((v, i) => { const tt = own.t[i]; if (Number.isFinite(v) && Number.isFinite(tt) && (!t.length || tt > t[t.length - 1])) { m.push(v); t.push(tt); } });
          if (m.length < 50) throw new Error("Der Team-Trainer hat die Runde nicht mitgeschrieben.");
          const dauer = c2 - c1;
          if (Math.abs(t[t.length - 1] - dauer) > Math.max(2, dauer * 0.03)) throw new Error("Die mitgeschriebene Runde passt nicht zur Aufnahme. Bitte nochmal aufnehmen.");
          TG.rec = { datei, speicher: D && D.name, c1, c2, m, t, Lown: own.laenge, k: t[t.length - 1] / dauer, auto: (own.a && own.a.auto) || R.auto };
          INP = null;
          TG.kal = kalLaden(TG.rec.auto);
          TG.kalNeu = TG.kal ? null : { schritt: 0, y: [null, null], d: [KAL_WEIT, KAL_NAH] };
        } catch (e) { fehler = e.message; }
      }
      if (fehler && D) speicherWeg(D.name);
      TG.lauf = null;
      if (fehler) C.toast(fehler);
      else C.toast(TG.kalNeu ? "Aufnahme fertig – jetzt die Linien ausrichten." : "Aufnahme fertig – jetzt das Video erstellen.", true);
      s2(); s3(); s4();
    };
    L.abbrechen = () => ende("Aufnahme abgebrochen.");
    try {
      // Runde als Referenz in den Team-Trainer, Coach neu starten (er meldet Start/Ziel mit genauer Uhrzeit)
      await hcall("/lap/upload?zweck=ref", { raw: new TextEncoder().encode(R.text), name: R.name }, 30000);
      try { await post("/coach/stop"); } catch (e) { /* lief nicht */ }
      await post("/coach/start");
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "window", frameRate: { ideal: 60, max: 60 }, width: { ideal: 1920, max: 1920 }, height: { ideal: 1080, max: 1080 } },
        audio: false, selfBrowserSurface: "exclude", surfaceSwitching: "exclude",
      });
      const track = stream.getVideoTracks()[0];
      track.onended = () => { if (!L.fertig && !L.stoppAb) ende("Bildschirm-Teilen wurde beendet, bevor eine ganze Runde aufgenommen war."); };
      const MB = await mb();
      D = await speicherNeu("aufnahme-" + Date.now() + ".mp4");
      output = new MB.Output({ format: new MB.Mp4OutputFormat(), target: zielFuer(MB, D) });
      const src = new MB.MediaStreamVideoTrackSource(track, { codec: "avc", bitrate: 10e6 }, { timestampBase: "unix", frameRate: null });
      src.errorPromise.catch(e => ende("Aufnahme-Fehler: " + e.message));
      output.addVideoTrack(src, { frameRate: 60 });
      await output.start();
      L.start = Date.now();
      L.startUnix = Date.now() / 1000 + 0.5;      // die Runde muss nach dem Aufnahme-Start beginnen
      const st0 = await hcall("/status", {}, 3000);
      let letzteAt = st0.lastLap && st0.lastLap.at, warten = false;
      for (const z of st0.log || []) L.logId = Math.max(L.logId, z.id);
      stopTick = ticker(250, async () => {
        if (warten || L.fertig) return;
        warten = true;
        try {
          const s = await hcall("/status?since=" + L.logId, {}, 1500);
          L.status = (s.coach && s.coach.status) || "";
          for (const z of s.log || []) L.logId = Math.max(L.logId, z.id);
          if (Array.isArray(s.wraps)) {
            // Team-Trainer ab 2.8: jedes Start/Ziel mit Uhrzeit, Box und mitgeschriebener Datei
            L.neu = true;
            for (const w of s.wraps) if (!L.wl.some(x => x.n === w.n && x.at === w.at)) L.wl.push(w);
            L.wl.sort((a, b) => a.at - b.at);
            if (!L.stoppAb) for (let k = L.wl.length - 1; k >= 1; k--) {
              const b = L.wl[k], a = L.wl[k - 1];
              if (b.voll && b.datei && a.n === b.n - 1 && a.at >= L.startUnix && b.at - a.at >= 20 && b.at - a.at <= 900) {
                L.at = [a.at, b.at]; L.datei = b.datei; L.stoppAb = Date.now() + 1500; break;
              }
            }
          } else {
            const at = s.lastLap && s.lastLap.at;
            if (at && at !== letzteAt) { letzteAt = at; L.at.push(at); L.atZeit = Date.now(); L.offen = 0; }
            // „Runde mitgeschrieben“ = Start/Ziel überfahren. Kam dazu keine Zeit, zählt der Coach diese Runde nicht (Ausfahrt).
            for (const z of s.log || []) if (/^Runde mitgeschrieben/.test(z.t) && Date.now() - L.atZeit > 2500) L.offen = Date.now();
            if (L.offen && Date.now() - L.offen > 2500) { L.ausfahrt = true; L.offen = 0; }
            if (L.at.length >= 2 && !L.stoppAb) {
              const [a, b] = L.at.slice(-2);
              if (b - a >= 20 && b - a <= 900) L.stoppAb = Date.now() + 1500;
              else L.at = [b];
            }
          }
        } catch (e) { L.status = "Team-Trainer antwortet nicht"; }
        warten = false;
        if (L.stoppAb && Date.now() >= L.stoppAb) ende();
        laufAnzeige();
      });
      laufAnzeige();
    } catch (e) {
      if (stream) stream.getTracks().forEach(t => t.stop());
      if (stopTick) stopTick();
      try { if (output && output.state === "started") await output.cancel(); } catch (x) { /* egal */ }
      if (D) { try { await D.w.abort(); } catch (x) { /* egal */ } speicherWeg(D.name); }
      post("/coach/stop").catch(() => {});
      TG.lauf = null;
      const msg = e && e.name === "NotAllowedError" ? "Aufnahme nicht erlaubt – beim Bildschirm-Teilen iRacing auswählen und „Teilen“ drücken." : (e.status ? e.message : (e.message || String(e)));
      C.toast(/fetch|Failed|abort/i.test(msg) ? "Der Team-Trainer antwortet nicht. Läuft er?" : msg);
      s2();
    }
  }
  function laufAnzeige() {
    const box = el("tg-laeuft"), L = TG.lauf;
    if (!box || !L) return;
    const sek = Math.floor((Date.now() - L.start) / 1000), mm = Math.floor(sek / 60), ss = String(sek % 60).padStart(2, "0");
    let was;
    if (L.stoppAb || L.at.length >= 2) was = "Fertig – die Aufnahme wird gespeichert …";
    else if (L.neu) {
      const w = L.wl.filter(x => x.at >= L.startUnix).pop();
      was = !w ? "Fahr los – die Runde beginnt am nächsten Start/Ziel."
        : w.pit ? "Start/Ziel in der Boxengasse – die Runde beginnt am nächsten Start/Ziel auf der Strecke."
        : "Runde läuft – am nächsten Start/Ziel ist die Aufnahme fertig. Nicht in die Box fahren.";
    } else was = L.at.length === 1 ? "Runde läuft – am nächsten Start/Ziel ist die Aufnahme fertig."
      : L.ausfahrt ? "Start/Ziel überfahren – diese Runde zählt der Team-Trainer noch nicht. Einfach weiterfahren: ab dem nächsten Start/Ziel wird eine ganze Runde aufgenommen."
      : "Fahr los – die Runde beginnt am nächsten Start/Ziel.";
    box.innerHTML = `<div class="tg-rec"><span class="dot"></span><b>Aufnahme läuft · ${mm}:${ss}</b><span class="kt-sp" style="flex:1"></span>${btn("Abbrechen", 'id="tg-abbr" title="Aufnahme beenden und verwerfen"')}
      <div class="tg-was">${C.esc(was)}</div>${L.status ? `<div class="tm-muted tg-was2">Team-Trainer: ${C.esc(L.status)}</div>` : ""}</div>`;
    el("tg-abbr").onclick = () => L.abbrechen && L.abbrechen();
  }

  /* ---------- 3: Linien ausrichten ---------- */
  const kalSchluessel = auto => "tg-kal:" + sauber(auto).toLowerCase();
  function kalLaden(auto) { try { const k = JSON.parse(localStorage.getItem(kalSchluessel(auto)) || "null"); return k && k.K > 0 ? k : null; } catch (e) { return null; } }
  function kalSpeichern(auto, k) { try { localStorage.setItem(kalSchluessel(auto), JSON.stringify(k)); localStorage.setItem("tg-kal-letzte", JSON.stringify(k)); } catch (e) { /* egal */ } }
  // Startwert für die Linie beim Ausrichten: letzte Ausrichtung (anderes Auto) oder ein üblicher Wert
  function kalStart() { try { const k = JSON.parse(localStorage.getItem("tg-kal-letzte") || "null"); if (k && k.K > 0) return k; } catch (e) { /* egal */ } return { hor: 0.45, K: 1.15 }; }

  let INP = null;     // geöffnete Aufnahme zum Lesen {input, vt, sink, sw, sh, rec}
  async function aufnahmeLesen() {
    const rec = TG.rec;
    if (INP && INP.rec === rec) return INP;
    const MB = await mb();
    const input = new MB.Input({ source: new MB.BlobSource(rec.datei), formats: MB.ALL_FORMATS });
    const vt = await input.getPrimaryVideoTrack();
    if (!vt) throw new Error("In der Aufnahme ist kein Bild.");
    INP = { input, vt, sink: new MB.CanvasSink(vt, { poolSize: 2 }), sw: vt.displayWidth, sh: vt.displayHeight, rec };
    return INP;
  }
  // Bild zur Zeit w – mit der genauen Zeit des Bildes (die Bilder kommen nur alle 1/60 s)
  async function bildBei(w) {
    const I = await aufnahmeLesen();
    return await I.sink.getCanvas(w);
  }

  async function s3() {
    const box = el("tg-s3");
    if (!box) return;
    const kopf3 = `<div class="tg-n">3</div><div class="tg-b"><h4>Linien ausrichten</h4>`;
    if (!TG.rec) { box.className = "tg-step aus"; box.innerHTML = kopf3 + `<p class="tm-muted">Kommt nach der Aufnahme. Einmal pro Auto: zweimal eine Linie auf den Zielstrich ziehen.</p></div>`; return; }
    box.className = "tg-step";
    const K = TG.kalNeu;
    if (!K) {
      box.innerHTML = kopf3 + `<p>Ausgerichtet für <b>${C.esc(TG.rec.auto)}</b>. So liegen die Linien:</p>
        <canvas class="tg-cv still" id="tg-cv"></canvas>
        <div class="tg-row">${btn("Neu ausrichten", 'id="tg-kneu" title="Nochmal zweimal die Linie auf den Zielstrich ziehen"')}</div></div>`;
      el("tg-kneu").onclick = () => {
        if (TG.baut) return C.toast("Erst warten, bis das Video fertig ist.");
        TG.kalNeu = { schritt: 0, y: [null, null], d: [KAL_WEIT, KAL_NAH] }; s3(); s4();
      };
      return vorschau();
    }
    const nr = K.schritt + 1;
    box.innerHTML = kopf3 + `<p><b>Bild ${nr} von 2:</b> Zieh die rote Linie genau auf den <b>Zielstrich</b> (Start/Ziel-Linie) – er ist hier etwa <b>${K.d[K.schritt]} m</b> vor dir.</p>
      <canvas class="tg-cv" id="tg-cv" title="Linie ziehen"></canvas>
      <p class="tm-muted" style="margin:10px 0 4px">Lupe (${LUPE}-fach) – hier fein schieben oder mit ▲ ▼:</p>
      <canvas class="tg-cv tg-lupe" id="tg-lupe" title="Fein schieben"></canvas>
      <div class="tg-row">
        ${btn("▲", 'id="tg-hoch" title="Linie ein Stück höher"')}${btn("▼", 'id="tg-runter" title="Linie ein Stück tiefer"')}
        ${btn("◀ weiter weg", 'id="tg-weg" title="Anderes Bild: Zielstrich weiter weg"')}${btn("näher ▶", 'id="tg-naeher" title="Anderes Bild: Zielstrich näher"')}
        <span style="flex:1"></span>
        ${nr === 1 ? btn("Weiter", 'id="tg-kok" title="Weiter zu Bild 2"', "red") : btn("Fertig", 'id="tg-kok" title="Ausrichtung speichern"', "red")}
      </div>
      <p class="tm-muted" style="margin:6px 0 0">Ist der Strich nicht zu sehen (Auto davor, Kurve, Armaturenbrett)? Mit „weiter weg“ / „näher“ ein anderes Bild nehmen.</p></div>`;
    const cv = el("tg-cv"), g = cv.getContext("2d"), lupe = el("tg-lupe"), lg = lupe.getContext("2d");
    let frame = null, sw = 0, sh = 0;
    const lupeBox = () => { const bw = lupe.width / LUPE, bh = lupe.height / LUPE; return { bw, bh, bx: sw / 2 - bw / 2, by: K.y[K.schritt] - bh / 2 }; };
    const zeichne = () => {
      if (!frame) return;
      const yq = K.y[K.schritt], y = yq * cv.height / sh;
      g.drawImage(frame, 0, 0, cv.width, cv.height);
      g.globalAlpha = 0.8; g.strokeStyle = "#ff2d2d"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.lineTo(cv.width, y); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(8, y - 30, 150, 24); g.fillStyle = "#fff"; g.font = "600 15px " + BODY; g.fillText("auf den Zielstrich", 16, y - 13);
      // Lupe: Ausschnitt um die Linie, Pixel scharf; Linie nur dünn, damit der Strich sichtbar bleibt
      const L2 = lupeBox();
      lg.imageSmoothingEnabled = false;
      lg.fillStyle = "#000"; lg.fillRect(0, 0, lupe.width, lupe.height);
      lg.drawImage(frame, L2.bx, L2.by, L2.bw, L2.bh, 0, 0, lupe.width, lupe.height);
      const ly = lupe.height / 2;
      lg.globalAlpha = 0.55; lg.strokeStyle = "#ff2d2d"; lg.lineWidth = 1; lg.beginPath(); lg.moveTo(0, ly); lg.lineTo(lupe.width, ly); lg.stroke(); lg.globalAlpha = 1;
      lg.fillStyle = "#ff2d2d";
      for (const x of [0, lupe.width]) { const r = x ? -1 : 1; lg.beginPath(); lg.moveTo(x, ly - 9); lg.lineTo(x + r * 16, ly); lg.lineTo(x, ly + 9); lg.closePath(); lg.fill(); }
    };
    const laden = async () => {
      const w = wBeiS(TG.ref.L - K.d[K.schritt]);
      try {
        const I = await aufnahmeLesen(); sw = I.sw; sh = I.sh;
        const wc = await bildBei(w);
        if (!wc) throw new Error("In der Aufnahme fehlt das Bild an dieser Stelle.");
        frame = wc.canvas;
        // genauer Abstand zum Zielstrich in genau diesem Bild
        K.dEcht = K.dEcht || [null, null];
        K.dEcht[K.schritt] = Math.max(1, TG.ref.L - sBei(wc.timestamp));
      } catch (e) { C.toast(e.message); return; }
      if (!frame || !el("tg-cv")) return;
      cv.width = Math.min(960, cv.clientWidth || 960); cv.height = Math.round(cv.width * sh / sw);
      lupe.width = cv.width; lupe.height = 180;
      if (K.y[K.schritt] == null) { const st = kalStart(); K.y[K.schritt] = sh * (st.hor + st.K / K.d[K.schritt]); }
      zeichne();
    };
    const zuY = ev => { const r = cv.getBoundingClientRect(); return Math.max(0, Math.min(sh, (ev.clientY - r.top) / r.height * sh)); };
    let ziehen = false;
    cv.onpointerdown = ev => { ziehen = true; cv.setPointerCapture(ev.pointerId); K.y[K.schritt] = zuY(ev); zeichne(); };
    cv.onpointermove = ev => { if (ziehen) { K.y[K.schritt] = zuY(ev); zeichne(); } };
    cv.onpointerup = () => { ziehen = false; };
    // in der Lupe: Ziehen verschiebt die Linie fein (1 Pixel im Bild = LUPE Pixel in der Lupe)
    let fein = null;
    lupe.onpointerdown = ev => { lupe.setPointerCapture(ev.pointerId); fein = { y0: ev.clientY, k0: K.y[K.schritt], h: lupe.getBoundingClientRect().height }; };
    lupe.onpointermove = ev => { if (!fein) return; K.y[K.schritt] = Math.max(0, Math.min(sh, fein.k0 + (ev.clientY - fein.y0) / fein.h * (lupe.height / LUPE))); zeichne(); };
    lupe.onpointerup = () => { fein = null; };
    el("tg-hoch").onclick = () => { K.y[K.schritt] -= 0.5; zeichne(); };
    el("tg-runter").onclick = () => { K.y[K.schritt] += 0.5; zeichne(); };
    el("tg-weg").onclick = () => { K.d[K.schritt] = Math.min(150, K.d[K.schritt] + 5); K.y[K.schritt] = null; s3(); };
    el("tg-naeher").onclick = () => { K.d[K.schritt] = Math.max(8, K.d[K.schritt] - (K.d[K.schritt] > 20 ? 5 : 2)); K.y[K.schritt] = null; s3(); };
    el("tg-kok").onclick = () => {
      if (K.schritt === 0) { K.schritt = 1; return s3(); }
      const [dA, dB] = K.dEcht || K.d, [yA, yB] = K.y;
      const Kp = (yB - yA) / (1 / dB - 1 / dA), hor = yA - Kp / dA;
      if (!(Kp > 0) || Math.abs(dA - dB) < 3 || hor < -sh || hor > sh) { C.toast("Die zwei Linien passen nicht zusammen – im näheren Bild muss die Linie tiefer liegen. Bitte nochmal."); K.schritt = 0; K.y = [null, null]; return s3(); }
      TG.kal = { hor: hor / sh, K: Kp / sh };
      kalSpeichern(TG.rec.auto, TG.kal);
      TG.kalNeu = null; videoWeg();
      s3(); s4();
    };
    laden();
  }
  // Vorschau: ein Bild kurz vor der ersten Bremsstelle mit den Linien
  async function vorschau() {
    const cv = el("tg-cv");
    if (!cv || !TG.kal) return;
    const R = TG.ref, e = R.ev.find(x => x.name === "Bremsen") || R.ev[0];
    if (!e) return;
    const w = wBeiS(Math.max(5, e.i - 35));
    let I, wc;
    try { I = await aufnahmeLesen(); wc = await bildBei(w); } catch (x) { C.toast(x.message); return; }
    if (!wc || !el("tg-cv")) return;
    const frame = wc.canvas;
    cv.width = Math.min(960, cv.clientWidth || 960); cv.height = Math.round(cv.width * I.sh / I.sw);
    const g = cv.getContext("2d"), sc = cv.width / I.sw;
    g.drawImage(frame, 0, 0, cv.width, cv.height);
    overlay(g, wc.timestamp, { sw: I.sw, sh: I.sh, sc, ox: 0, oy: 0 }, cv.width, cv.height);
  }

  /* ---------- 4: Video erstellen ---------- */
  function s4() {
    const box = el("tg-s4");
    if (!box) return;
    const kopf4 = `<div class="tg-n">4</div><div class="tg-b"><h4>Video erstellen</h4>`;
    if (!TG.rec || !TG.kal || TG.kalNeu) { box.className = "tg-step aus"; box.innerHTML = kopf4 + `<p class="tm-muted">Kommt nach dem Ausrichten.</p></div>`; return; }
    box.className = "tg-step";
    box.innerHTML = kopf4 + `
      <div class="tg-fmt">
        <button type="button" data-fmt="16:9" class="${TG.fmt === "16:9" ? "on" : ""}"><b>16:9</b><small>für YouTube</small></button>
        <button type="button" data-fmt="9:16" class="${TG.fmt === "9:16" ? "on" : ""}"><b>9:16</b><small>für Shorts und Instagram</small></button>
      </div>
      <div class="tg-row">${btn(TG.baut ? "Wird erstellt …" : "Video erstellen", `id="tg-bau" title="Baut das Video mit Titelbild und Linien" ${TG.baut ? "disabled" : ""}`, "red")}</div>
      <div id="tg-fort" ${TG.baut ? "" : "hidden"} style="margin-top:10px"><div class="tg-bar"><i id="tg-bar"></i></div><p class="tm-muted" id="tg-fort-t" style="margin:6px 0 0"></p></div>
      <div id="tg-erg"></div></div>`;
    box.querySelectorAll("[data-fmt]").forEach(b => b.onclick = () => { if (TG.baut) return; TG.fmt = b.dataset.fmt; s4(); });
    el("tg-bau").onclick = videoBauen;
    ergebnis();
  }
  function ergebnis() {
    const box = el("tg-erg"), V = TG.vid;
    if (!box) return;
    if (!V) { box.innerHTML = ""; return; }
    box.innerHTML = `<video class="tg-vid" src="${V.url}" controls playsinline></video>
      <div class="tg-row"><a class="tm-btn sm red" href="${V.url}" download="${C.esc(V.name)}"><span>⬇ Herunterladen (${(V.groesse / 1048576).toFixed(0)} MB)</span></a><span class="tm-muted">${C.esc(V.name)}</span></div>`;
  }

  async function videoBauen() {
    if (TG.baut || !TG.rec || !TG.kal) return;
    TG.baut = true; s4();
    const fort = (anteil, text) => { const b = el("tg-bar"), t = el("tg-fort-t"); if (b) b.style.width = Math.round(anteil * 100) + "%"; if (t) t.textContent = text; };
    let D = null, output = null;
    try {
      if (document.fonts) await Promise.all([document.fonts.load(`700 40px ${DISP}`), document.fonts.load(`500 20px ${BODY}`)]).catch(() => {});
      const MB = await mb(), I = await aufnahmeLesen(), R = TG.rec;
      const hoch = TG.fmt === "9:16", ow = hoch ? 1080 : 1920, oh = hoch ? 1920 : 1080;
      const cv = document.createElement("canvas"); cv.width = ow; cv.height = oh;
      const g = cv.getContext("2d");
      // Aufnahme füllt das Bild (bei 9:16 die Mitte)
      const sc = Math.max(ow / I.sw, oh / I.sh), tr = { sw: I.sw, sh: I.sh, sc, ox: (ow - I.sw * sc) / 2, oy: (oh - I.sh * sc) / 2 };
      videoWeg(); ergebnis();
      D = await speicherNeu("video-" + Date.now() + ".mp4");
      output = new MB.Output({ format: new MB.Mp4OutputFormat(), target: zielFuer(MB, D) });
      const src = new MB.CanvasSource(cv, { codec: "avc", bitrate: hoch ? 10e6 : 12e6 });
      output.addVideoTrack(src, { frameRate: 60 });
      await output.start();
      const fps = 30, n0 = TITEL_SEK * fps;
      for (let k = 0; k < n0; k++) {
        titelbild(g, ow, oh, Math.min(1, k / 8));
        await src.add(k / fps, 1 / fps);
      }
      const dauer = R.c2 - R.c1;
      let erstes = null;
      for await (const wc of I.sink.canvases(R.c1, R.c2 + 0.3)) {
        if (erstes === null) erstes = wc.timestamp;
        g.fillStyle = "#000"; g.fillRect(0, 0, ow, oh);
        g.drawImage(wc.canvas, tr.ox, tr.oy, I.sw * sc, I.sh * sc);
        overlay(g, wc.timestamp, tr, ow, oh);
        // weicher Übergang vom Titelbild
        const seit = wc.timestamp - R.c1;
        if (seit < 0.6) { g.fillStyle = `rgba(16,16,20,${1 - seit / 0.6})`; g.fillRect(0, 0, ow, oh); }
        await src.add(TITEL_SEK + Math.max(0, wc.timestamp - R.c1), Math.max(1 / 120, wc.duration || 1 / 60));
        fort(Math.min(1, seit / dauer), `Video wird erstellt … ${Math.round(Math.min(1, seit / dauer) * 100)} %`);
      }
      if (erstes === null) throw new Error("In der Aufnahme fehlen die Bilder dieser Runde.");
      fort(1, "Wird gespeichert …");
      await output.finalize();
      const datei = await dateiAus(output, D);
      const name = sauber(`Trackguide ${TG.ref.strecke} ${TG.ref.auto} ${TG.ref.zeit.replace(/:/g, "-")} ${TG.fmt.replace(":", "x")}`) + ".mp4";
      TG.vid = { url: URL.createObjectURL(datei), name, groesse: datei.size, speicher: D && D.name };
      C.toast("Video fertig.", true);
    } catch (e) {
      try { if (output && output.state === "started") await output.cancel(); } catch (x) { /* egal */ }
      if (D) speicherWeg(D.name);
      C.toast("Video konnte nicht erstellt werden: " + e.message);
    }
    TG.baut = false;
    s4();
  }
  function videoWeg() {
    if (!TG.vid) return;
    const box = el("tg-erg");
    if (box) { const v = box.querySelector("video"); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } box.innerHTML = ""; }
    URL.revokeObjectURL(TG.vid.url);
    speicherWeg(TG.vid.speicher);
    TG.vid = null;
  }

  /* ---------------- Anleitung (mit Bildern) ---------------- */
  function anleitung() {
    const bild = inhalt => `<svg viewBox="0 0 220 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inhalt}</svg>`;
    const strasse = (strich, linie) => `<rect width="220" height="130" fill="#20242c"/><rect y="0" width="220" height="52" fill="#3c4a5c"/>
      <path d="M70 130 L104 52 L116 52 L150 130 Z" fill="#3a3a40"/><path d="M70 130 L104 52 M150 130 L116 52" stroke="#ddd" stroke-width="1.5"/>
      ${strich ? `<path d="M88 92 L132 92" stroke="#fff" stroke-width="3"/>` : ""}${linie ? `<path d="M30 ${linie} L190 ${linie}" stroke="#ff2d2d" stroke-width="2.5"/>` : ""}`;
    const schritte = [
      ["Runde wählen", "Trackguide → Video erstellen → bei 1 Strecke und Auto wählen, dann die Runde (schnellste oben) → „Diese Runde nehmen“. Oder eine CSV-Datei laden. Von dieser Runde kommen die Linien.",
        bild(`<rect width="220" height="130" fill="#15151b"/><rect x="16" y="20" width="188" height="22" rx="5" fill="#2a2a33"/><text x="26" y="35" fill="#ddd" font-size="11">Silverstone · Porsche 911 GT3 R</text>
          <rect x="16" y="50" width="188" height="22" rx="5" fill="#2a2a33"/><text x="26" y="65" fill="#ddd" font-size="11">1:57.215 · Anastas Laskov</text>
          <rect x="16" y="84" width="120" height="26" rx="6" fill="#e5383b"/><text x="26" y="101" fill="#fff" font-size="11" font-weight="700">Diese Runde nehmen</text>`)],
      ["Team-Trainer starten", "Der Team-Trainer muss auf dem PC laufen (F2F-Symbol unten rechts). Läuft er nicht: bei 2 auf „Team-Trainer starten“, dann „Verbinden“.",
        bild(`<rect width="220" height="130" fill="#15151b"/><rect x="0" y="100" width="220" height="30" fill="#24242c"/><circle cx="196" cy="115" r="9" fill="#e5383b"/><text x="190" y="119" fill="#fff" font-size="9" font-weight="700">F2F</text>
          <rect x="20" y="30" width="150" height="28" rx="6" fill="#2a2a33" stroke="#555"/><text x="32" y="48" fill="#fff" font-size="11">▶ Team-Trainer starten</text>`)],
      ["Aufnahme starten", "Bei 2 „Aufnahme starten“ drücken. Chrome fragt, was aufgenommen werden soll: das iRacing-Fenster (oder den Bildschirm mit iRacing) wählen und „Teilen“ drücken. iRacing im Fenster oder randlos, Kopfbewegung aus.",
        bild(`<rect width="220" height="130" fill="#15151b"/><rect x="20" y="14" width="180" height="104" rx="8" fill="#f2f2f4"/><text x="32" y="34" fill="#222" font-size="11" font-weight="700">Bildschirm teilen</text>
          <rect x="32" y="44" width="70" height="44" rx="4" fill="#3a3a40" stroke="#1a73e8" stroke-width="3"/><text x="40" y="70" fill="#fff" font-size="9">iRacing</text><rect x="112" y="44" width="70" height="44" rx="4" fill="#cfd0d6"/>
          <rect x="136" y="96" width="52" height="16" rx="8" fill="#1a73e8"/><text x="148" y="108" fill="#fff" font-size="9">Teilen</text>`)],
      ["Fahren", "In der Box los, rausfahren und fahren. Sobald eine ganze Runde drin ist, hört die Aufnahme von selbst auf – bei 2 steht immer, was gerade passiert. Das Tempo ist egal, die Linien kommen aus der gewählten Runde.",
        bild(`<rect width="220" height="130" fill="#15151b"/><path d="M40 100 C10 60 50 20 100 30 C160 40 200 30 190 80 C180 120 90 120 40 100 Z" fill="none" stroke="#cfd0d6" stroke-width="6"/>
          <path d="M120 106 L120 124" stroke="#fff" stroke-width="4"/><text x="128" y="122" fill="#fff" font-size="10">1 ganze Runde</text>`)],
      ["Linien ausrichten", "Bei 3 zweimal die rote Linie genau auf den Zielstrich ziehen: einmal weiter weg, einmal näher. Fein geht es in der Lupe darunter oder mit ▲ ▼. Das musst du nur einmal pro Auto machen.",
        bild(strasse(true, 92))],
      ["Video erstellen", "Bei 4 das Format wählen – 16:9 für YouTube, 9:16 für Shorts und Instagram – und „Video erstellen“. Danach „Herunterladen“. Das Video bleibt auf deinem PC, es wird nichts hochgeladen.",
        bild(`${strasse(false, 0)}<path d="M84 100 L136 100 L131 90 L89 90 Z" fill="#e5383b"/><text x="110" y="82" fill="#e5383b" font-size="13" font-weight="700" text-anchor="middle">BREMSEN</text>
          <rect width="220" height="18" fill="rgba(0,0,0,.6)"/><text x="8" y="13" fill="#fff" font-size="10" font-weight="700">SILVERSTONE · PORSCHE 911 GT3 R</text>`)],
    ];
    el("tg").innerHTML = `<div class="tg-anl">${schritte.map(([t, txt, svg], i) => `
      <div class="tg-step">${svg}<div class="tg-b"><h4>${i + 1}. ${C.esc(t)}</h4><p>${C.esc(txt)}</p></div></div>`).join("")}
      <div class="tm-box"><p class="tm-muted" style="margin:0">Linien: <b style="color:${FARBE["Bremsen"]}">rot = Bremsen</b> · <b style="color:${FARBE["Gas weg"]}">orange = Gas weg</b> · <b style="color:${FARBE["Beschleunigen"]}">grün = Beschleunigen</b>. Die Stellen kommen aus der gewählten Runde, nicht aus deiner Fahrt.</p></div></div>`;
  }

  window.F2FTrackguide = { mount, unmount, _test: { TG, referenzAus, sBei, wBeiS, overlay, kamera, proj, pose } };
})();
