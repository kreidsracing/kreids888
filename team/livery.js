/* ===========================================================
   LIVERY-EDITOR  Flag to Flag Motorsport
   iRacing-Lackierungen im Browser bauen:
   Vorlage (PSD) laden → Teile werden erkannt → Nahtstellen verbinden
   → Verläufe, Formen, Logos, Text, Teile umfärben, Oberfläche (Spec-Map)
   → TGA direkt in den iRacing-Ordner speichern.
   Auf dem Server wird nichts gespeichert. Den Stand speichert jeder als Datei,
   Teile und Nahtstellen pro Vorlage im eigenen Browser.
   Wird von team.js eingebunden (window.F2FLivery.mount).
   =========================================================== */
(function () {
  "use strict";
  let C = null, root = null, cvs = null, vctx = null, ro = null;
  const LS_KUNDE = "f2f-livery-kunde", LS_PROFIL = "f2f-livery-profil:";
  const PSD_JS = "/team/agpsd.min.js?v=34.2.6";

  // Oberfläche (Spec-Map von iRacing): Rot = Metallic, Grün = Rauheit, Blau = Klarlack
  const FINISH = [
    ["erbe", "Wie darunter", "ändert die Oberfläche nicht", null],
    ["glanz", "Glänzend", "normaler Lack mit Klarlack", [0, 28, 255]],
    ["seide", "Seidenmatt", "leicht matt", [0, 110, 140]],
    ["matt", "Matt", "stumpf, ohne Glanz", [0, 215, 0]],
    ["metall", "Metallic", "Farbe wirkt in iRacing dunkler – etwas heller wählen", [255, 70, 255]],
    ["chrom", "Chrom", "spiegelt – am besten Weiß oder Hellgrau nehmen", [255, 6, 255]]
  ];
  const GRUND_FINISH = [["std", "Standard von iRacing", "keine eigene Oberflächen-Datei nötig", [0, 28, 255]]].concat(FINISH.slice(1));
  const TEIL_NAMEN = ["Spiegel", "Spoiler-Flaps", "Spoiler", "Scheibe", "Dach", "Motorhaube", "Heckdeckel", "Frontsplitter", "Diffusor", "Seitenschweller"];
  const SCHRIFTEN = [
    ["Saira Condensed", 900, "saira-condensed-latin-900-normal"],
    ["Russo One", 400, "russo-one-latin-400-normal"],
    ["Orbitron", 900, "orbitron-latin-900-normal"],
    ["Exo 2", 900, "exo-2-latin-900-normal"],
    ["Bebas Neue", 400, "bebas-neue-latin-400-normal"],
    ["Anton", 400, "anton-latin-400-normal"],
    ["Racing Sans One", 400, "racing-sans-one-latin-400-normal"],
    ["Teko", 700, "teko-latin-700-normal"],
    ["Michroma", 400, "michroma-latin-400-normal"],
    ["Audiowide", 400, "audiowide-latin-400-normal"],
    ["Black Ops One", 400, "black-ops-one-latin-400-normal"],
    ["Permanent Marker", 400, "permanent-marker-latin-400-normal"],
    ["Kaushan Script", 400, "kaushan-script-latin-400-normal"]
  ];
  const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];

  /* ---------------- Stand ---------------- */
  const neuerStand = () => ({
    v: 1, name: "", art: "auto", nummer: "iracing", groesse: 2048,
    grund: { farbe: "#e9ecf0", finish: "std" },
    untergrund: null, linien: null, vorlageName: "", linienEbene: "",
    teile: [], nahte: [], ebenen: []
  });
  let S = neuerStand();
  const A = {};          // Bilder: id → { url, img }
  let KUNDE = "";
  const V = { sel: null, modus: null, teilId: null, nahtPkte: [], zoom: 0.3, px: 0, py: 0, linien: true, inseln: false, test: false,
    drag: null, dirty: false, schnell: null, zeigeNaht: null, eingepasst: false };
  const VER = { insel: 0, naht: 0, teil: 0, font: 0 };
  let ISL = null;        // erkannte Teile (Inseln) der Vorlage
  let PSD_EBENEN = null; // Ebenen der zuletzt geladenen PSD (nur im Speicher)
  let LINIEN_CV = null, LINIEN_OV = null, INSEL_OV = null, TEST_OV = null;
  let ERG = null;        // fertiges Bild
  const CACHE = new Map();
  let TMP1 = null, TMP2 = null, TEIL_TINT = { key: "", cv: null };
  let ORDNER = null;     // Ordner-Zugriff (Chrome/Edge)
  let globalGebunden = false, rafId = 0, braucht = false;

  /* ---------------- Helfer ---------------- */
  const esc = (s) => C.esc(s);
  const $ = (sel) => root.querySelector(sel);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const neuCv = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const rgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || "")); const n = m ? parseInt(m[1], 16) : 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const klemm = (v, a, b) => v < a ? a : v > b ? b : v;
  const zahl = (v, d = 0) => { const x = Number(String(v).replace(",", ".")); return Number.isFinite(x) ? x : d; };
  const toast = (t, ok) => C.toast(t, ok);
  const aktiv = () => !!(root && root.isConnected);
  const dateiName = (s) => String(s || "").replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  const finishName = (k, liste = FINISH) => (liste.find((f) => f[0] === k) || liste[0])[1];

  // Matrix [a,b,c,d,e,f]: x' = a·x + c·y + e, y' = b·x + d·y + f (wie canvas setTransform)
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const inv = (m) => { const det = m[0] * m[3] - m[1] * m[2] || 1e-9;
    return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det]; };
  const app = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const IDENT = [1, 0, 0, 1, 0, 0];

  /* ---------------- Speicher im Browser (Ordner-Zugriff) ---------------- */
  const IDB = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((ok, nein) => {
        const r = indexedDB.open("f2f-livery", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("kv");
        r.onsuccess = () => { this.db = r.result; ok(this.db); };
        r.onerror = () => nein(r.error);
      });
    },
    async get(k) { const db = await this.open(); return new Promise((ok) => { const r = db.transaction("kv").objectStore("kv").get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); },
    async set(k, v) { const db = await this.open(); return new Promise((ok) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = () => ok(); t.onerror = () => ok(); }); }
  };

  /* ---------------- Schriften ---------------- */
  const fontGeladen = new Set();
  function schrift(name) {
    const s = SCHRIFTEN.find((x) => x[0] === name) || SCHRIFTEN[0];
    const fam = "LV " + s[0];
    if (!fontGeladen.has(fam)) {
      fontGeladen.add(fam);
      try {
        const ff = new FontFace(fam, `url(/fonts/${s[2]}.woff2) format("woff2")`, { weight: String(s[1]) });
        document.fonts.add(ff);
        ff.load().then(() => { VER.font++; planen(); }).catch(() => {});
      } catch (e) { /* alter Browser */ }
    }
    return { fam, w: s[1] };
  }

  /* ---------------- Bilder (Assets) ---------------- */
  function assetNeu(url) {
    const id = uid();
    A[id] = { url, img: null };
    assetLaden(id);
    return id;
  }
  function assetLaden(id) {
    const a = A[id];
    if (!a || a.img || a.laedt) return;
    a.laedt = true;
    const im = new Image();
    im.onload = () => { a.img = im; a.laedt = false; planen(); };
    im.onerror = () => { a.laedt = false; };
    im.src = a.url;
  }
  const leseDatei = (f, art) => new Promise((ok, nein) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => nein(new Error("Datei konnte nicht gelesen werden"));
    if (art === "url") r.readAsDataURL(f); else r.readAsArrayBuffer(f);
  });
  const bildAusUrl = (url) => new Promise((ok, nein) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => nein(new Error("Bild konnte nicht geöffnet werden")); im.src = url; });

  /* ---------------- TGA lesen und schreiben ---------------- */
  function tgaLesen(buf) {
    const b = new Uint8Array(buf);
    const idLen = b[0], cmType = b[1], typ = b[2];
    const cmLen = b[5] | (b[6] << 8), cmSize = b[7];
    const w = b[12] | (b[13] << 8), h = b[14] | (b[15] << 8), bpp = b[16], desc = b[17];
    if (![2, 3, 10, 11].includes(typ) || !w || !h) throw new Error("Dieses TGA-Format wird nicht unterstützt");
    const grau = typ === 3 || typ === 11, rle = typ >= 9, by = bpp >> 3;
    if (grau ? by !== 1 : by !== 3 && by !== 4) throw new Error("Nur 24- oder 32-Bit-TGA wird unterstützt");
    let p = 18 + idLen + (cmType ? cmLen * Math.ceil(cmSize / 8) : 0);
    const px = new Uint8ClampedArray(w * h * 4), total = w * h;
    let n = 0;
    const lies = (o) => { if (grau) { px[o] = px[o + 1] = px[o + 2] = b[p]; px[o + 3] = 255; } else { px[o] = b[p + 2]; px[o + 1] = b[p + 1]; px[o + 2] = b[p]; px[o + 3] = by === 4 ? b[p + 3] : 255; } };
    while (n < total && p < b.length) {
      if (rle) {
        const k = b[p++], cnt = (k & 127) + 1;
        if (k & 128) { for (let i = 0; i < cnt && n < total; i++, n++) lies(n * 4); p += by; }
        else for (let i = 0; i < cnt && n < total; i++, n++) { lies(n * 4); p += by; }
      } else { lies(n * 4); p += by; n++; }
    }
    // Alpha bei Lackierungen oft leer → als undurchsichtig behandeln
    if (by === 4) { let leer = true; for (let i = 3; i < px.length; i += 4097) if (px[i]) { leer = false; break; } if (leer) for (let i = 3; i < px.length; i += 4) px[i] = 255; }
    const cv = neuCv(w, h), x = cv.getContext("2d"), img = x.createImageData(w, h);
    if (desc & 0x20) img.data.set(px);
    else for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    x.putImageData(img, 0, 0);
    return cv;
  }
  // 24 Bit, RLE (so wie iRacing es empfiehlt), Ursprung unten links
  function tgaSchreiben(cv) {
    const w = cv.width, h = cv.height, d = cv.getContext("2d").getImageData(0, 0, w, h).data;
    const out = new Uint8Array(18 + w * h * 3 + h * w + 64);
    out.set([0, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 24, 0]);
    let o = 18;
    const gleich = (i, j) => d[i] === d[j] && d[i + 1] === d[j + 1] && d[i + 2] === d[j + 2];
    for (let y = h - 1; y >= 0; y--) {
      const row = y * w;
      let x = 0;
      while (x < w) {
        const i = (row + x) * 4;
        let run = 1;
        while (x + run < w && run < 128 && gleich(i, (row + x + run) * 4)) run++;
        if (run > 1) { out[o++] = 128 | (run - 1); out[o++] = d[i + 2]; out[o++] = d[i + 1]; out[o++] = d[i]; x += run; continue; }
        let n = 1;
        while (x + n < w && n < 128 && !(x + n + 1 < w && gleich((row + x + n) * 4, (row + x + n + 1) * 4))) n++;
        out[o++] = n - 1;
        for (let k = 0; k < n; k++) { const j = (row + x + k) * 4; out[o++] = d[j + 2]; out[o++] = d[j + 1]; out[o++] = d[j]; }
        x += n;
      }
    }
    return out.slice(0, o);
  }

  /* ---------------- Teile (Inseln) aus den Linien der Vorlage erkennen ---------------- */
  function inselnBerechnen(lineCv) {
    const w = lineCv.width, h = lineCv.height, N = w * h;
    const d = lineCv.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const L = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (d[i * 4 + 3] > 60) L[i] = 1;
    // Linien 1 Pixel dicker: kleine Lücken in den Linien schließen
    const L2 = L.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!L[i]) continue;
      if (x > 0) L2[i - 1] = 1; if (x < w - 1) L2[i + 1] = 1; if (y > 0) L2[i - w] = 1; if (y < h - 1) L2[i + w] = 1;
    }
    // freie Flächen (zwischen den Linien) suchen; was den Rand berührt, ist „außen"
    const comp = new Int32Array(N), stack = new Int32Array(N);
    const cArea = [0], cRand = [0];
    let nc = 0;
    for (let s = 0; s < N; s++) {
      if (L2[s] || comp[s]) continue;
      nc++;
      let sp = 0, area = 0, rand = 0;
      stack[sp++] = s; comp[s] = nc;
      while (sp) {
        const i = stack[--sp]; area++;
        const x = i % w, y = (i - x) / w;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) rand = 1;
        if (x > 0 && !L2[i - 1] && !comp[i - 1]) { comp[i - 1] = nc; stack[sp++] = i - 1; }
        if (x < w - 1 && !L2[i + 1] && !comp[i + 1]) { comp[i + 1] = nc; stack[sp++] = i + 1; }
        if (y > 0 && !L2[i - w] && !comp[i - w]) { comp[i - w] = nc; stack[sp++] = i - w; }
        if (y < h - 1 && !L2[i + w] && !comp[i + w]) { comp[i + w] = nc; stack[sp++] = i + w; }
      }
      cArea.push(area); cRand.push(rand);
    }
    const aussen = new Uint8Array(nc + 1);
    for (let c = 1; c <= nc; c++) aussen[c] = cRand[c];
    let innen = 0;
    for (let i = 0; i < N; i++) if (!(comp[i] && aussen[comp[i]])) innen++;
    if (innen > N * 0.85) for (let c = 1; c <= nc; c++) if (cArea[c] > N * 0.02) aussen[c] = 1;   // Vorlage mit Rahmen
    const istAussen = (i) => comp[i] !== 0 && aussen[comp[i]] === 1;
    // zusammenhängende Teile nummerieren
    const roh = new Int32Array(N);
    const rA = [0], rB = [null], rS = [null];
    let n = 0;
    for (let s = 0; s < N; s++) {
      if (roh[s] || istAussen(s)) continue;
      n++;
      let sp = 0, area = 0, sx = 0, sy = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
      stack[sp++] = s; roh[s] = n;
      while (sp) {
        const i = stack[--sp]; area++;
        const x = i % w, y = (i - x) / w;
        sx += x; sy += y;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && !roh[i - 1] && !istAussen(i - 1)) { roh[i - 1] = n; stack[sp++] = i - 1; }
        if (x < w - 1 && !roh[i + 1] && !istAussen(i + 1)) { roh[i + 1] = n; stack[sp++] = i + 1; }
        if (y > 0 && !roh[i - w] && !istAussen(i - w)) { roh[i - w] = n; stack[sp++] = i - w; }
        if (y < h - 1 && !roh[i + w] && !istAussen(i + w)) { roh[i + w] = n; stack[sp++] = i + w; }
      }
      rA.push(area); rB.push([x0, y0, x1, y1]); rS.push([sx / area, sy / area]);
    }
    // Krümel (unter 40 Pixel) weglassen
    const neuId = new Int32Array(n + 1);
    const box = [null], area = [0], cx = [0], cy = [0];
    let m = 0;
    for (let k = 1; k <= n; k++) if (rA[k] >= 40) { neuId[k] = ++m; box.push(rB[k]); area.push(rA[k]); cx.push(rS[k][0]); cy.push(rS[k][1]); }
    const lab = new Int32Array(N);
    for (let i = 0; i < N; i++) if (roh[i]) lab[i] = neuId[roh[i]];
    // labD: Teile 3 Pixel größer (für saubere Kanten und Übergänge)
    let labD = lab.slice(), tmp = new Int32Array(N);
    for (let pass = 0; pass < 3; pass++) {
      tmp.set(labD);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (labD[i]) continue;
        const v = (x > 0 && labD[i - 1]) || (x < w - 1 && labD[i + 1]) || (y > 0 && labD[i - w]) || (y < h - 1 && labD[i + w]) || 0;
        if (v) tmp[i] = v;
      }
      const t = labD; labD = tmp; tmp = t;
    }
    return { w, h, n: m, lab, labD, box, area, cx, cy, masks: new Map() };
  }
  const inselAn = (x, y, genau) => {
    if (!ISL) return 0;
    const xi = Math.floor(x), yi = Math.floor(y);
    if (xi < 0 || yi < 0 || xi >= ISL.w || yi >= ISL.h) return 0;
    const i = yi * ISL.w + xi;
    return genau ? ISL.lab[i] : ISL.lab[i] || ISL.labD[i];
  };
  function inselMaske(id) {
    if (ISL.masks.has(id)) return ISL.masks.get(id);
    const b = ISL.box[id], w = ISL.w;
    const x0 = Math.max(0, b[0] - 4), y0 = Math.max(0, b[1] - 4), x1 = Math.min(w - 1, b[2] + 4), y1 = Math.min(ISL.h - 1, b[3] + 4);
    const mw = x1 - x0 + 1, mh = y1 - y0 + 1, cv = neuCv(mw, mh), x = cv.getContext("2d"), img = x.createImageData(mw, mh), d = img.data;
    for (let y = 0; y < mh; y++) for (let xx = 0; xx < mw; xx++) if (ISL.labD[(y + y0) * w + xx + x0] === id) d[(y * mw + xx) * 4 + 3] = 255;
    x.putImageData(img, 0, 0);
    const r = { cv, x: x0, y: y0, w: mw, h: mh };
    ISL.masks.set(id, r);
    return r;
  }
  function teilFlags(teilId) {
    const t = S.teile.find((x) => x.id === teilId);
    if (!t || !ISL) return null;
    const f = new Uint8Array(ISL.n + 1);
    for (const p of t.pkte) { const id = inselAn(p[0], p[1]); if (id) f[id] = 1; }
    return f;
  }
  const teilAnzahl = (t) => { if (!ISL) return 0; const s = new Set(); for (const p of t.pkte) { const id = inselAn(p[0], p[1]); if (id) s.add(id); } return s.size; };
  const TEILMASKE = new Map();
  function teilMaske(teilId) {
    const key = teilId + "|" + VER.teil + "|" + VER.insel;
    const c = TEILMASKE.get(teilId);
    if (c && c.key === key) return c.cv;
    const f = teilFlags(teilId), w = S.groesse, cv = neuCv(w), x = cv.getContext("2d");
    if (f && ISL && ISL.w === w) {
      const img = x.createImageData(w, w), d = img.data, lab = ISL.labD;
      for (let i = 0; i < lab.length; i++) if (f[lab[i]]) d[i * 4 + 3] = 255;
      x.putImageData(img, 0, 0);
    }
    TEILMASKE.set(teilId, { key, cv });
    return cv;
  }

  /* ---------------- Nahtstellen: Teile, die am Auto zusammengehören ---------------- */
  // Ähnlichkeits-Abbildung: Punkte q1,q2 (Teil B) → p1,p2 (Teil A); gespiegelt, wenn die Vorlage das Teil gespiegelt hat
  function simil(q1, q2, p1, p2, spiegel) {
    const dqx = q2[0] - q1[0], dqy = q2[1] - q1[1], dpx = p2[0] - p1[0], dpy = p2[1] - p1[1];
    const qq = dqx * dqx + dqy * dqy || 1;
    if (!spiegel) {
      const sr = (dpx * dqx + dpy * dqy) / qq, si = (dpy * dqx - dpx * dqy) / qq;
      return [sr, si, -si, sr, p1[0] - sr * q1[0] + si * q1[1], p1[1] - si * q1[0] - sr * q1[1]];
    }
    const sr = (dpx * dqx - dpy * dqy) / qq, si = (dpy * dqx + dpx * dqy) / qq;
    return [sr, si, si, -sr, p1[0] - sr * q1[0] - si * q1[1], p1[1] - si * q1[0] + sr * q1[1]];
  }
  function nahtMatrix(nt, a, b) {
    const [p1, p2] = nt.a, [q1, q2] = nt.b;
    const seite = (p) => Math.sign((p2[0] - p1[0]) * (p[1] - p1[1]) - (p2[1] - p1[1]) * (p[0] - p1[0]));
    const sA = seite([ISL.cx[a], ISL.cy[a]]);
    const m0 = simil(q1, q2, p1, p2, false);
    const cB = app(m0, ISL.cx[b], ISL.cy[b]);
    return seite(cB) !== sA ? m0 : simil(q1, q2, p1, p2, true);
  }
  let GRAPH = null, REL = null;
  function nahtGraph() {
    if (!ISL) return null;
    if (GRAPH && GRAPH.ver === VER.naht + ":" + VER.insel) return GRAPH;
    const kanten = new Map();
    const dazu = (von, nach, m) => { if (!kanten.has(von)) kanten.set(von, []); kanten.get(von).push([nach, m]); };
    for (const nt of S.nahte) {
      const a = inselAn(nt.a[0][0], nt.a[0][1], true) || inselAn(nt.a[0][0], nt.a[0][1]);
      const b = inselAn(nt.b[0][0], nt.b[0][1], true) || inselAn(nt.b[0][0], nt.b[0][1]);
      if (!a || !b || a === b) continue;
      const T = nahtMatrix(nt, a, b);   // B → A
      dazu(a, b, T); dazu(b, a, inv(T));
    }
    const grp = new Int32Array(ISL.n + 1), M = [], glieder = [null];
    let g = 0;
    for (const start of kanten.keys()) {
      if (grp[start]) continue;
      g++; glieder.push([]);
      grp[start] = g; M[start] = IDENT; glieder[g].push(start);
      const q = [start];
      while (q.length) {
        const x = q.shift();
        for (const [y, T] of kanten.get(x) || []) {
          if (grp[y]) continue;
          grp[y] = g; M[y] = mul(M[x], T); glieder[g].push(y); q.push(y);
        }
      }
    }
    GRAPH = { ver: VER.naht + ":" + VER.insel, grp, M, glieder };
    REL = new Map();
    return GRAPH;
  }
  // für einen Bezugs-Teil K: Abbildung jedes anderen Teils seiner Gruppe in die Koordinaten von K
  function relativ(K) {
    const G = nahtGraph();
    if (!G || !K || !G.grp[K]) return null;
    if (REL.has(K)) return REL.get(K);
    const n = ISL.n, f = new Uint8Array(n + 1), m = new Float64Array((n + 1) * 6), liste = [];
    const iK = inv(G.M[K]);
    for (const X of G.glieder[G.grp[K]]) {
      if (X === K) continue;
      f[X] = 1; m.set(mul(iK, G.M[X]), X * 6); liste.push(X);
    }
    const r = { f, m, liste };
    REL.set(K, r);
    return r;
  }
  function anker(e) {
    if (!ISL || !S.nahte.length) return 0;
    if (e.typ === "verlauf") return inselAn(e.p1[0], e.p1[1]) || inselAn((e.p1[0] + e.p2[0]) / 2, (e.p1[1] + e.p2[1]) / 2);
    return inselAn(e.x, e.y);
  }

  /* ---------------- Ebenen zeichnen ---------------- */
  function tmpCv(nr) {
    const w = S.groesse;
    if (nr === 1) { if (!TMP1 || TMP1.width !== w) TMP1 = neuCv(w); return TMP1; }
    if (!TMP2 || TMP2.width !== w) TMP2 = neuCv(w);
    return TMP2;
  }
  const leeren = (cv) => { const x = cv.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.filter = "none"; x.clearRect(0, 0, cv.width, cv.height); return x; };

  function verlaufMalen(e, ctx) {
    const w = S.groesse, st = V.schnell === e.id ? 4 : 1;
    const img = ctx.createImageData(w, w), d = img.data;
    const lab = ISL && ISL.w === w ? ISL.labD : null;
    const R = e.durch && lab ? relativ(anker(e)) : null;
    const T = e.nurTeil && lab ? teilFlags(e.nurTeil) : null;
    const cols = e.farben.map(rgb), n = cols.length;
    const x1 = e.p1[0], y1 = e.p1[1], dx = e.p2[0] - x1, dy = e.p2[1] - y1;
    const L2 = dx * dx + dy * dy || 1, Lr = Math.sqrt(L2), rund = e.art === "rund";
    const wd = Math.max(0.015, 1 - (e.haerte || 0) / 100), ras = Math.max(3, e.raster || 16), stil = e.stil || "glatt";
    const aEnde = e.ende ? 0 : 255;
    let segI = 0, segU = 0;
    const seg = (px, py) => {
      let t = rund ? Math.hypot(px - x1, py - y1) / Lr : ((px - x1) * dx + (py - y1) * dy) / L2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      let u;
      if (n === 2) { segI = 0; u = t; } else if (t < 0.5) { segI = 0; u = t * 2; } else { segI = 1; u = t * 2 - 1; }
      u = (u - 0.5) / wd + 0.5;
      segU = u < 0 ? 0 : u > 1 ? 1 : u;
    };
    const m = R ? R.m : null;
    for (let y = 0; y < w; y += st) {
      for (let x = 0; x < w; x += st) {
        const i = y * w + x, il = lab ? lab[i] : 0;
        if (T && !T[il]) continue;
        let px = x + 0.5, py = y + 0.5;
        if (R && R.f[il]) { const o = il * 6; const nx = m[o] * px + m[o + 2] * py + m[o + 4]; py = m[o + 1] * px + m[o + 3] * py + m[o + 5]; px = nx; }
        let wahlB = 0, u = 0;
        if (stil === "glatt") { seg(px, py); u = segU; }
        else {
          const gx = Math.floor(px / ras), gy = Math.floor(py / ras);
          const ccx = (gx + 0.5) * ras, ccy = (gy + 0.5) * ras;
          seg(ccx, ccy);
          if (stil === "pixel") wahlB = segU > (BAYER[((gy & 7) << 3) | (gx & 7)] + 0.5) / 64 ? 1 : 0;
          else { const r = ras * 0.75 * Math.sqrt(segU); const ddx = px - ccx, ddy = py - ccy; wahlB = ddx * ddx + ddy * ddy < r * r ? 1 : 0; }
        }
        const ca = cols[segI], cb = cols[segI + 1];
        const aB = segI + 1 === n - 1 ? aEnde : 255;
        let r, g, b, a;
        if (stil === "glatt") {
          if (aB === 0) { r = ca[0]; g = ca[1]; b = ca[2]; a = 255 * (1 - u); }
          else { r = ca[0] + (cb[0] - ca[0]) * u; g = ca[1] + (cb[1] - ca[1]) * u; b = ca[2] + (cb[2] - ca[2]) * u; a = 255; }
        } else if (wahlB) { r = cb[0]; g = cb[1]; b = cb[2]; a = aB; }
        else { r = ca[0]; g = ca[1]; b = ca[2]; a = 255; }
        if (st === 1) { const k = i * 4; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = a; }
        else for (let yy = y; yy < y + st && yy < w; yy++) for (let xx = x; xx < x + st && xx < w; xx++) { const k = (yy * w + xx) * 4; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = a; }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function teilMalen(e, ctx) {
    const f = teilFlags(e.teil);
    if (!f || !ISL || ISL.w !== S.groesse) return;
    ctx.drawImage(teilMaske(e.teil), 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = e.farbe;
    ctx.fillRect(0, 0, S.groesse, S.groesse);
    ctx.globalCompositeOperation = "source-over";
  }

  function textMass(e) {
    const s = schrift(e.schrift), x = tmpCv(2).getContext("2d");
    x.font = `${s.w} ${e.groesse}px "${s.fam}"`;
    const zeilen = String(e.text || " ").split("\n");
    const bw = Math.max(...zeilen.map((z) => x.measureText(z).width), 10);
    return { b: bw + (e.rand || 0) * 2, h: e.groesse * 1.05 * zeilen.length + (e.rand || 0) * 2, zeilen, font: x.font };
  }
  // halbe Breite/Höhe eines Elements (für Griffe und Klicks)
  function halbMass(e) {
    if (e.typ === "form") return [e.b / 2, e.h / 2];
    if (e.typ === "logo") { const im = A[e.bild] && A[e.bild].img; return im ? [im.width * e.skala / 2, im.height * e.skala / 2] : [60, 60]; }
    if (e.typ === "text") { const m = textMass(e); return [m.b / 2, m.h / 2]; }
    return [0, 0];
  }
  function zeichneRoh(e, x) {
    x.save();
    x.translate(e.x, e.y);
    x.rotate((e.dreh || 0) * Math.PI / 180);
    if (e.typ === "form") {
      if (e.weich > 0) x.filter = `blur(${e.weich}px)`;
      x.fillStyle = e.farbe;
      if (e.art === "kreis") { x.beginPath(); x.ellipse(0, 0, Math.max(1, e.b / 2), Math.max(1, e.h / 2), 0, 0, Math.PI * 2); x.fill(); }
      else if (e.art === "streifen") {
        const n = Math.max(1, Math.round(e.anzahl || 3)), gap = e.luecke || 0, sh = (e.h - gap * (n - 1)) / n;
        for (let k = 0; k < n; k++) x.fillRect(-e.b / 2, -e.h / 2 + k * (sh + gap), e.b, Math.max(1, sh));
      } else x.fillRect(-e.b / 2, -e.h / 2, e.b, e.h);
    } else if (e.typ === "logo") {
      const a = A[e.bild], im = a && a.img;
      if (im) {
        const bw = im.width * e.skala, bh = im.height * e.skala;
        if (e.spiegel) x.scale(-1, 1);
        if (e.faerben) {
          const t = neuCv(Math.max(1, Math.round(bw)), Math.max(1, Math.round(bh))), tx = t.getContext("2d");
          tx.drawImage(im, 0, 0, t.width, t.height);
          tx.globalCompositeOperation = "source-in"; tx.fillStyle = e.farbe; tx.fillRect(0, 0, t.width, t.height);
          x.drawImage(t, -bw / 2, -bh / 2, bw, bh);
        } else x.drawImage(im, -bw / 2, -bh / 2, bw, bh);
      }
    } else if (e.typ === "text") {
      const m = textMass(e);
      x.font = m.font; x.textAlign = "center"; x.textBaseline = "middle";
      const lh = e.groesse * 1.05, y0 = -(m.zeilen.length - 1) * lh / 2;
      m.zeilen.forEach((z, k) => {
        if (e.rand > 0) { x.lineJoin = "round"; x.lineWidth = e.rand * 2; x.strokeStyle = e.randFarbe; x.strokeText(z, 0, y0 + k * lh); }
        x.fillStyle = e.farbe; x.fillText(z, 0, y0 + k * lh);
      });
    }
    x.restore();
  }
  // Inhalt (gezeichnet in den Koordinaten des Bezugs-Teils) auf die verbundenen Teile übertragen
  function ueberNaehte(roh, K) {
    const R = relativ(K);
    if (!R || !R.liste.length) return roh;
    const out = tmpCv(2), ox = leeren(out);
    ox.drawImage(roh, 0, 0);
    for (const X of R.liste) {
      const mk = inselMaske(X), o = X * 6;
      const m = [R.m[o], R.m[o + 1], R.m[o + 2], R.m[o + 3], R.m[o + 4], R.m[o + 5]], im = inv(m);
      ox.globalCompositeOperation = "destination-out";
      ox.drawImage(mk.cv, mk.x, mk.y);
      const t = neuCv(mk.w, mk.h), tx = t.getContext("2d");
      tx.setTransform(im[0], im[1], im[2], im[3], im[4] - mk.x, im[5] - mk.y);
      tx.drawImage(roh, 0, 0);
      tx.setTransform(1, 0, 0, 1, 0, 0);
      tx.globalCompositeOperation = "destination-in";
      tx.drawImage(mk.cv, 0, 0);
      ox.globalCompositeOperation = "source-over";
      ox.drawImage(t, mk.x, mk.y);
    }
    return out;
  }
  const ebKey = (e) => JSON.stringify(e) + "|" + VER.naht + "|" + VER.insel + "|" + VER.teil + "|" + VER.font + "|" + S.groesse +
    (e.typ === "logo" ? "|" + !!(A[e.bild] && A[e.bild].img) : "") + (V.schnell === e.id ? "|s" : "");
  function ebenenBild(e) {
    const key = ebKey(e);
    let c = CACHE.get(e.id);
    if (c && c.key === key && c.cv.width === S.groesse) return c.cv;
    if (!c) { c = { cv: neuCv(S.groesse), key: "" }; CACHE.set(e.id, c); }
    if (c.cv.width !== S.groesse) c.cv.width = c.cv.height = S.groesse;
    const x = leeren(c.cv);
    if (e.typ === "verlauf") verlaufMalen(e, x);
    else if (e.typ === "teil") teilMalen(e, x);
    else {
      const roh = tmpCv(1), rx = leeren(roh);
      zeichneRoh(e, rx);
      const K = e.durch ? anker(e) : 0;
      x.drawImage(K ? ueberNaehte(roh, K) : roh, 0, 0);
      if (e.nurTeil && ISL) { x.globalCompositeOperation = "destination-in"; x.drawImage(teilMaske(e.nurTeil), 0, 0); x.globalCompositeOperation = "source-over"; }
    }
    c.key = key;
    return c.cv;
  }
  function rendern() {
    const w = S.groesse;
    if (!ERG || ERG.width !== w) ERG = neuCv(w);
    const x = ERG.getContext("2d");
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    x.fillStyle = S.grund.farbe; x.fillRect(0, 0, w, w);
    const u = S.untergrund && A[S.untergrund];
    if (u && u.img) x.drawImage(u.img, 0, 0, w, w); else if (u) assetLaden(S.untergrund);
    for (const e of S.ebenen) {
      if (!e.an) continue;
      if (e.typ === "logo" && !(A[e.bild] && A[e.bild].img)) { assetLaden(e.bild); continue; }
      x.globalAlpha = klemm((e.deck ?? 100) / 100, 0, 1);
      x.drawImage(ebenenBild(e), 0, 0);
    }
    x.globalAlpha = 1;
    for (const id of [...CACHE.keys()]) if (!S.ebenen.some((e) => e.id === id)) CACHE.delete(id);
  }
  const specNoetig = () => S.grund.finish !== "std" || S.ebenen.some((e) => e.an && e.finish && e.finish !== "erbe");
  function specRendern() {
    const w = S.groesse, cv = neuCv(w), x = cv.getContext("2d");
    const g = (GRUND_FINISH.find((f) => f[0] === S.grund.finish) || GRUND_FINISH[0])[3];
    x.fillStyle = `rgb(${g[0]},${g[1]},${g[2]})`; x.fillRect(0, 0, w, w);
    const t = neuCv(w), tx = t.getContext("2d");
    for (const e of S.ebenen) {
      if (!e.an || !e.finish || e.finish === "erbe") continue;
      const f = (FINISH.find((q) => q[0] === e.finish) || [])[3];
      if (!f) continue;
      tx.globalCompositeOperation = "source-over"; tx.clearRect(0, 0, w, w);
      tx.drawImage(ebenenBild(e), 0, 0);
      tx.globalCompositeOperation = "source-in"; tx.fillStyle = `rgb(${f[0]},${f[1]},${f[2]})`; tx.fillRect(0, 0, w, w);
      x.globalAlpha = klemm((e.deck ?? 100) / 100, 0, 1);
      x.drawImage(t, 0, 0);
      x.globalAlpha = 1;
    }
    return cv;
  }

  /* ---------------- Überlagerungen (nur Ansicht) ---------------- */
  function linienOverlay() {
    if (!LINIEN_CV) { LINIEN_OV = null; return; }
    const w = LINIEN_CV.width, cv = neuCv(w), x = cv.getContext("2d");
    x.drawImage(LINIEN_CV, 0, 0);
    x.globalCompositeOperation = "source-in"; x.fillStyle = "#2fd3ff"; x.fillRect(0, 0, w, w);
    LINIEN_OV = cv;
  }
  function inselOverlay() {
    if (!ISL) { INSEL_OV = null; return; }
    const w = ISL.w, cv = neuCv(w), x = cv.getContext("2d"), img = x.createImageData(w, w), d = img.data;
    const farbe = [];
    for (let k = 0; k <= ISL.n; k++) { const h = (k * 137.508) % 360, f = hsl(h, 70, 55); farbe.push(f); }
    for (let i = 0; i < ISL.lab.length; i++) { const id = ISL.lab[i]; if (!id) continue; const f = farbe[id], k = i * 4; d[k] = f[0]; d[k + 1] = f[1]; d[k + 2] = f[2]; d[k + 3] = 120; }
    x.putImageData(img, 0, 0);
    INSEL_OV = cv;
  }
  function hsl(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
  }
  // Test-Muster: Streifen laufen über verbundene Teile durch, wenn die Nahtstellen stimmen
  function testOverlay() {
    const G = nahtGraph();
    if (!G || !ISL) { TEST_OV = null; return; }
    const w = ISL.w, cv = neuCv(w), x = cv.getContext("2d"), img = x.createImageData(w, w), d = img.data, lab = ISL.labD;
    for (let y = 0; y < w; y++) for (let xx = 0; xx < w; xx++) {
      const i = y * w + xx, il = lab[i];
      if (!il || !G.grp[il]) continue;
      const m = G.M[il];
      const px = m[0] * (xx + 0.5) + m[2] * (y + 0.5) + m[4], py = m[1] * (xx + 0.5) + m[3] * (y + 0.5) + m[5];
      const k = i * 4, an = (Math.floor((px + py) / 40) & 1) === 0, quer = (Math.floor((px - py) / 160) & 1) === 0;
      d[k] = an ? 255 : 20; d[k + 1] = an ? (quer ? 210 : 120) : 20; d[k + 2] = an ? 0 : 20; d[k + 3] = 175;
    }
    x.putImageData(img, 0, 0);
    TEST_OV = cv;
  }

  /* ---------------- Rückgängig ---------------- */
  const HIST = { u: [], r: [], gruppe: "", zeit: 0 };
  const snap = () => JSON.stringify({ name: S.name, art: S.art, nummer: S.nummer, grund: S.grund, untergrund: S.untergrund, teile: S.teile, nahte: S.nahte, ebenen: S.ebenen });
  function merken(gruppe) {
    const jetzt = Date.now();
    if (gruppe && gruppe === HIST.gruppe && jetzt - HIST.zeit < 1200) { HIST.zeit = jetzt; V.dirty = true; return; }
    HIST.u.push(snap());
    if (HIST.u.length > 80) HIST.u.shift();
    HIST.r.length = 0;
    HIST.gruppe = gruppe || ""; HIST.zeit = jetzt;
    V.dirty = true;
  }
  function zurueck(vor) {
    const von = vor ? HIST.r : HIST.u, nach = vor ? HIST.u : HIST.r;
    if (!von.length) return;
    nach.push(snap());
    const z = JSON.parse(von.pop());
    const teileAlt = JSON.stringify([S.teile, S.nahte]);
    Object.assign(S, z);
    if (JSON.stringify([S.teile, S.nahte]) !== teileAlt) { VER.teil++; VER.naht++; profilSpeichern(); }
    HIST.gruppe = "";
    if (V.sel && !S.ebenen.some((e) => e.id === V.sel)) V.sel = null;
    V.dirty = true;
    allesZeichnen();
    planen();
  }

  /* ---------------- Profile (Teile + Nahtstellen pro Vorlage, nur im eigenen Browser) ---------------- */
  let PROFIL_KEY = "";
  function vorlagenKey(cv) {
    const d = cv.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height).data;
    let h = 2166136261;
    for (let i = 3; i < d.length; i += 4 * 97) { h ^= d[i] > 60 ? 1 : 0; h = Math.imul(h, 16777619) >>> 0; h ^= i & 255; h = Math.imul(h, 16777619) >>> 0; }
    return cv.width + "-" + h.toString(36);
  }
  function profilSpeichern() {
    if (!PROFIL_KEY) return;
    try { localStorage.setItem(LS_PROFIL + PROFIL_KEY, JSON.stringify({ name: S.vorlageName, teile: S.teile, nahte: S.nahte })); } catch (e) { /* voll */ }
  }
  function profilLaden() {
    try { const p = JSON.parse(localStorage.getItem(LS_PROFIL + PROFIL_KEY) || "null"); return p && Array.isArray(p.teile) ? p : null; } catch (e) { return null; }
  }

  /* ---------------- Vorlage, Untergrund, Stand laden ---------------- */
  function psdBibliothek() {
    if (window.agPsd) return Promise.resolve();
    return new Promise((ok, nein) => {
      const s = document.createElement("script");
      s.src = PSD_JS;
      s.onload = () => window.agPsd ? ok() : nein(new Error("PSD-Leser fehlt"));
      s.onerror = () => nein(new Error("PSD-Leser konnte nicht geladen werden"));
      document.head.appendChild(s);
    });
  }
  function ebenenSammeln(liste, pfad, out) {
    for (const l of liste || []) {
      const name = (pfad ? pfad + " › " : "") + (l.name || "Ebene");
      if (l.children) ebenenSammeln(l.children, name, out);
      else if (l.canvas && l.canvas.width && l.canvas.height) out.push({ name, cv: l.canvas, left: l.left || 0, top: l.top || 0 });
    }
    return out;
  }
  function deckung(eb, w) {
    const d = eb.cv.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, eb.cv.width, eb.cv.height).data;
    let n = 0, s = 0;
    for (let i = 3; i < d.length; i += 4 * 53) { s++; if (d[i] > 60) n++; }
    return (n / Math.max(1, s)) * (eb.cv.width * eb.cv.height) / (w * w);
  }
  function linienPunkte(eb) {
    const n = eb.name.toLowerCase();
    if (/wire|drahtgitter|mesh/.test(n)) return 100;
    if (/\b(lines?|linien|uv|guide|template|vorlage|outline)\b/.test(n)) return 50;
    if (/turn off|before export|ausschalten/.test(n)) return 20;
    return 0;
  }
  // Linienbild aus einer PSD-Ebene: durchsichtige Ebene → was gezeichnet ist; volle Ebene → dunkle Linien
  function linienAusEbene(eb, w) {
    const cv = neuCv(w), x = cv.getContext("2d", { willReadFrequently: true });
    x.drawImage(eb.cv, eb.left, eb.top);
    const img = x.getImageData(0, 0, w, w), d = img.data;
    let voll = 0, s = 0;
    for (let i = 3; i < d.length; i += 4 * 61) { s++; if (d[i] > 200) voll++; }
    if (voll / s > 0.6) {
      for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; d[i + 3] = d[i + 3] > 60 && l < 110 ? 255 : 0; }
    } else for (let i = 0; i < d.length; i += 4) d[i + 3] = d[i + 3] > 60 ? 255 : 0;
    for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 255; }
    x.putImageData(img, 0, 0);
    return cv;
  }
  function linienSetzen(cv, name, nachfrage) {
    const w = cv.width;
    status("Teile werden erkannt …", true);
    LINIEN_CV = cv;
    S.groesse = w;
    ISL = inselnBerechnen(cv);
    VER.insel++; VER.teil++; VER.naht++;
    GRAPH = null;
    TEILMASKE.clear();
    linienOverlay(); inselOverlay(); TEST_OV = null;
    const key = vorlagenKey(cv);
    if (nachfrage && key !== PROFIL_KEY && (S.teile.length || S.nahte.length)) { S.teile = []; S.nahte = []; S.ebenen = S.ebenen.filter((e) => e.typ !== "teil"); }
    PROFIL_KEY = key;
    if (!S.teile.length && !S.nahte.length) {
      const p = profilLaden();
      if (p) { S.teile = p.teile || []; S.nahte = p.nahte || []; VER.teil++; VER.naht++; toast("Teile und Nahtstellen für diese Vorlage wieder geladen", true); }
    }
    S.linien = assetNeu(cv.toDataURL("image/png"));
    S.linienEbene = name || "";
    status("");
  }
  async function vorlageLaden(file) {
    const n = file.name.toLowerCase();
    try {
      status("Vorlage wird geladen …", true);
      merken();
      if (n.endsWith(".psd")) {
        await psdBibliothek();
        const buf = await leseDatei(file);
        await new Promise((r) => setTimeout(r, 20));
        const psd = window.agPsd.readPsd(buf, { skipThumbnail: true, skipCompositeImageData: true, skipLinkedFilesData: true });
        const w = psd.width;
        if (!w || psd.width !== psd.height) throw new Error("Die Vorlage muss quadratisch sein (z. B. 2048 × 2048)");
        const ebenen = ebenenSammeln(psd.children, "", []);
        if (!ebenen.length) throw new Error("In der PSD wurden keine Ebenen gefunden");
        for (const eb of ebenen) { eb.punkte = linienPunkte(eb); eb.deck = deckung(eb, w); }
        PSD_EBENEN = { w, liste: ebenen };
        const kand = ebenen.filter((e) => e.deck > 0.002);
        kand.sort((a, b) => b.punkte - a.punkte || Math.abs(a.deck - 0.15) - Math.abs(b.deck - 0.15));
        const wahl = kand[0] || ebenen[0];
        S.vorlageName = file.name;
        linienSetzen(linienAusEbene(wahl, w), wahl.name, true);
      } else {
        const cv = n.endsWith(".tga") ? tgaLesen(await leseDatei(file)) : await (async () => { const im = await bildAusUrl(await leseDatei(file, "url")); const c = neuCv(im.width, im.height); c.getContext("2d").drawImage(im, 0, 0); return c; })();
        if (cv.width !== cv.height) throw new Error("Das Linienbild muss quadratisch sein");
        PSD_EBENEN = null;
        S.vorlageName = file.name;
        linienSetzen(linienAusEbene({ cv, left: 0, top: 0, name: file.name }, cv.width), file.name, true);
      }
      V.eingepasst = false;
      allesZeichnen();
      einpassen();
      planen();
      toast(`Vorlage geladen: ${ISL.n} Teile erkannt`, true);
    } catch (e) {
      status("");
      toast(e.message || "Vorlage konnte nicht geladen werden");
    }
  }
  function linienEbeneWechseln(name) {
    if (!PSD_EBENEN) return;
    const eb = PSD_EBENEN.liste.find((x) => x.name === name);
    if (!eb) return;
    merken();
    linienSetzen(linienAusEbene(eb, PSD_EBENEN.w), eb.name, true);
    allesZeichnen();
    planen();
    toast(`${ISL.n} Teile erkannt`, true);
  }
  async function untergrundLaden(file) {
    try {
      status("Lackierung wird geladen …", true);
      const n = file.name.toLowerCase();
      let cv;
      if (n.endsWith(".tga")) cv = tgaLesen(await leseDatei(file));
      else { const im = await bildAusUrl(await leseDatei(file, "url")); cv = neuCv(im.width, im.height); cv.getContext("2d").drawImage(im, 0, 0); }
      merken();
      if (!LINIEN_CV) S.groesse = Math.max(cv.width, cv.height) || 2048;
      S.untergrund = assetNeu(cv.toDataURL("image/png"));
      status("");
      allesZeichnen();
      if (!V.eingepasst) einpassen();
      planen();
      toast("Lackierung geladen – sie liegt jetzt als Untergrund unter deinen Ebenen", true);
    } catch (e) { status(""); toast(e.message || "Datei konnte nicht geladen werden"); }
  }
  async function standLaden(file) {
    try {
      const j = JSON.parse(await file.text());
      if (!j || j.typ !== "f2f-livery" || !j.stand) throw new Error("Das ist keine Stand-Datei vom Livery-Editor");
      merken();
      for (const [id, url] of Object.entries(j.assets || {})) { A[id] = { url, img: null }; assetLaden(id); }
      S = Object.assign(neuerStand(), j.stand);
      CACHE.clear(); TEILMASKE.clear();
      V.sel = null; V.modus = null;
      if (S.linien && A[S.linien]) {
        const im = await bildAusUrl(A[S.linien].url);
        const cv = neuCv(im.width, im.height); cv.getContext("2d").drawImage(im, 0, 0);
        LINIEN_CV = cv; ISL = inselnBerechnen(cv);
        PROFIL_KEY = vorlagenKey(cv);
        linienOverlay(); inselOverlay();
      } else { LINIEN_CV = null; ISL = null; LINIEN_OV = null; INSEL_OV = null; PROFIL_KEY = ""; }
      PSD_EBENEN = null; TEST_OV = null;
      VER.insel++; VER.teil++; VER.naht++; GRAPH = null;
      V.dirty = false;
      allesZeichnen(); einpassen(); planen();
      toast("Stand geladen – du kannst weitermachen", true);
    } catch (e) { toast(e.message || "Stand konnte nicht geladen werden"); }
  }

  /* ---------------- Speichern ---------------- */
  const kundeOk = () => /^\d{2,9}$/.test(KUNDE);
  function dateiNamen() {
    const id = kundeOk() ? KUNDE : "DEINEID";
    if (S.art === "helm") return { haupt: `helmet_${id}.tga`, spec: null };
    if (S.art === "anzug") return { haupt: `suit_${id}.tga`, spec: null };
    return { haupt: (S.nummer === "eigen" ? "car_num_" : "car_") + id + ".tga", spec: `car_spec_${id}.tga` };
  }
  function herunterladen(name, daten, typ) {
    const b = daten instanceof Blob ? daten : new Blob([daten], { type: typ || "application/octet-stream" });
    const u = URL.createObjectURL(b), a = document.createElement("a");
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
  async function ordnerRecht(h) {
    try {
      if ((await h.queryPermission({ mode: "readwrite" })) === "granted") return true;
      return (await h.requestPermission({ mode: "readwrite" })) === "granted";
    } catch (e) { return false; }
  }
  async function ordnerWaehlen() {
    if (!window.showDirectoryPicker) { toast("Dein Browser kann keine Ordner wählen – nimm Chrome oder Edge. Die Dateien landen sonst im Download-Ordner."); return; }
    try {
      const h = await window.showDirectoryPicker({ id: "f2f-iracing-paint", mode: "readwrite", startIn: "documents" });
      ORDNER = h;
      await IDB.set("ordner", h).catch(() => {});
      zeichneSpeichern();
      const n = h.name.toLowerCase();
      if (S.art === "auto" && n === "paint") toast("Das ist der paint-Ordner. Für ein Auto bitte den Ordner des Autos darin wählen.");
      else if (["iracing", "documents", "dokumente"].includes(n)) toast("Bitte den Ordner Dokumente › iRacing › paint › [Auto] wählen.");
      else toast("Ordner gewählt: " + h.name, true);
    } catch (e) { /* abgebrochen */ }
  }
  async function schreiben(name, bytes) {
    if (ORDNER && await ordnerRecht(ORDNER)) {
      const fh = await ORDNER.getFileHandle(name, { create: true });
      const wr = await fh.createWritable();
      await wr.write(bytes);
      await wr.close();
      return "ordner";
    }
    herunterladen(name, bytes, "image/x-tga");
    return "download";
  }
  async function fuerIracing() {
    if (!kundeOk()) { toast("Bitte oben erst deine iRacing-Kunden-ID eintragen"); const f = $("#lv-kunde"); if (f) { f.focus(); f.scrollIntoView({ behavior: "smooth", block: "center" }); } return; }
    const knopf = $("[data-act=fuerIracing]");
    if (knopf) knopf.disabled = true;
    try {
      status("Datei für iRacing wird gebaut …", true);
      await new Promise((r) => setTimeout(r, 30));
      V.schnell = null;
      rendern();
      const nm = dateiNamen();
      const wo = await schreiben(nm.haupt, tgaSchreiben(ERG));
      let txt = nm.haupt;
      if (nm.spec && specNoetig()) { await schreiben(nm.spec, tgaSchreiben(specRendern())); txt += " und " + nm.spec; }
      status("");
      toast(wo === "ordner" ? `Gespeichert in „${ORDNER.name}“: ${txt}` : `Heruntergeladen: ${txt} – jetzt in den iRacing-Ordner verschieben`, true);
    } catch (e) { status(""); toast("Speichern fehlgeschlagen: " + (e.message || e)); }
    finally { if (knopf) knopf.disabled = false; }
  }
  async function standSpeichern() {
    const ids = new Set([S.untergrund, S.linien, ...S.ebenen.filter((e) => e.typ === "logo").map((e) => e.bild)].filter(Boolean));
    const assets = {};
    for (const id of ids) if (A[id]) assets[id] = A[id].url;
    const daten = JSON.stringify({ typ: "f2f-livery", v: 1, gespeichert: new Date().toISOString(), stand: S, assets });
    const name = "Livery-Stand " + (dateiName(S.name) || "ohne Name") + ".json";
    try {
      if (window.showSaveFilePicker) {
        const fh = await window.showSaveFilePicker({ id: "f2f-livery-stand", suggestedName: name, types: [{ description: "Livery-Stand", accept: { "application/json": [".json"] } }] });
        const wr = await fh.createWritable(); await wr.write(daten); await wr.close();
      } else herunterladen(name, new Blob([daten], { type: "application/json" }));
      V.dirty = false;
      toast("Stand gespeichert – mit „Stand laden“ kannst du später weitermachen", true);
    } catch (e) { if (e && e.name !== "AbortError") toast("Stand konnte nicht gespeichert werden"); }
  }

  /* ---------------- neue Ebenen ---------------- */
  function sichtMitte() {
    const v = $(".lv-view");
    if (!v) return [S.groesse / 2, S.groesse / 2];
    return [klemm((v.clientWidth / 2 - V.px) / V.zoom, 0, S.groesse), klemm((v.clientHeight / 2 - V.py) / V.zoom, 0, S.groesse)];
  }
  function groesstesTeil() {
    if (!ISL || !ISL.n) return null;
    let best = 1;
    for (let k = 2; k <= ISL.n; k++) if (ISL.area[k] > ISL.area[best]) best = k;
    return ISL.box[best];
  }
  function ebeneNeu(typ, extra) {
    const w = S.groesse, [mx, my] = sichtMitte();
    const basis = { id: uid(), typ, an: true, deck: 100, finish: "erbe", nurTeil: "", durch: true };
    let e;
    if (typ === "verlauf") {
      const b = groesstesTeil() || [w * 0.2, w * 0.4, w * 0.8, w * 0.6];
      const y = (b[1] + b[3]) / 2;
      e = { ...basis, name: "Verlauf", farben: ["#e11324", "#111111"], ende: false, art: "linear", stil: "glatt", haerte: 35, raster: 18, p1: [b[0] + (b[2] - b[0]) * 0.35, y], p2: [b[0] + (b[2] - b[0]) * 0.75, y] };
    } else if (typ === "form") e = { ...basis, name: "Form", art: "rechteck", farbe: "#111111", x: mx, y: my, b: Math.round(w * 0.3), h: Math.round(w * 0.05), dreh: 0, weich: 0, anzahl: 3, luecke: 12 };
    else if (typ === "text") e = { ...basis, name: "Text", text: "F2F", schrift: "Saira Condensed", groesse: Math.round(w * 0.08), farbe: "#ffffff", rand: 0, randFarbe: "#000000", x: mx, y: my, dreh: 0 };
    else if (typ === "logo") e = { ...basis, name: extra.name || "Logo", bild: extra.bild, x: mx, y: my, skala: extra.skala || 1, dreh: 0, spiegel: false, faerben: false, farbe: "#ffffff" };
    else if (typ === "teil") e = { ...basis, name: "Teil: " + extra.name, teil: extra.teil, farbe: extra.farbe || "#111111", durch: false };
    merken();
    if (typ === "teil") {
      // Teil-Farben unter Logos und Text einsortieren
      let i = S.ebenen.length;
      while (i > 0 && (S.ebenen[i - 1].typ === "logo" || S.ebenen[i - 1].typ === "text")) i--;
      S.ebenen.splice(i, 0, e);
    } else S.ebenen.push(e);
    V.sel = e.id;
    if (typ === "text") schrift(e.schrift);
    allesZeichnen();
    planen();
    return e;
  }
  async function logoDatei(file) {
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error("Das Bild ist zu groß (höchstens 8 MB)");
      const url = await leseDatei(file, "url");
      const im = await bildAusUrl(url);
      const id = assetNeu(url);
      A[id].img = im;
      const ziel = S.groesse * 0.18, skala = Math.min(4, ziel / Math.max(im.width, im.height));
      ebeneNeu("logo", { bild: id, name: dateiName(file.name.replace(/\.[^.]+$/, "")) || "Logo", skala: Math.round(skala * 1000) / 1000 });
    } catch (e) { toast(e.message || "Bild konnte nicht geladen werden"); }
  }

  /* ---------------- Ansicht ---------------- */
  function einpassen() {
    const v = root && $(".lv-view");
    if (!v || !v.clientWidth) return;
    const w = S.groesse;
    V.zoom = Math.min(v.clientWidth / w, v.clientHeight / w) * 0.96;
    V.px = (v.clientWidth - w * V.zoom) / 2;
    V.py = (v.clientHeight - w * V.zoom) / 2;
    V.eingepasst = true;
    zoomAnzeige();
    zeigen();
  }
  function zoomUm(f, sx, sy) {
    const v = $(".lv-view");
    if (sx == null) { sx = v.clientWidth / 2; sy = v.clientHeight / 2; }
    const nz = klemm(V.zoom * f, 0.05, 8);
    V.px = sx - (sx - V.px) * nz / V.zoom;
    V.py = sy - (sy - V.py) * nz / V.zoom;
    V.zoom = nz;
    zoomAnzeige();
    zeigen();
  }
  const zoomAnzeige = () => { const z = $("#lv-zoom"); if (z) z.textContent = Math.round(V.zoom * 100) + " %"; };
  function planen() {
    braucht = true;
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (!aktiv()) return;
      if (braucht) { braucht = false; rendern(); }
      zeigen();
    });
  }
  const zuSchirm = (x, y) => [x * V.zoom + V.px, y * V.zoom + V.py];
  const zuBild = (sx, sy) => [(sx - V.px) / V.zoom, (sy - V.py) / V.zoom];
  function zeigen() {
    if (!cvs || !aktiv()) return;
    const v = cvs.parentElement, dpr = window.devicePixelRatio || 1;
    const cw = v.clientWidth, ch = v.clientHeight;
    if (cvs.width !== Math.round(cw * dpr) || cvs.height !== Math.round(ch * dpr)) { cvs.width = Math.round(cw * dpr); cvs.height = Math.round(ch * dpr); }
    const x = vctx;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, cw, ch);
    const w = S.groesse;
    x.save();
    x.translate(V.px, V.py);
    x.scale(V.zoom, V.zoom);
    x.imageSmoothingEnabled = V.zoom < 1.5;
    if (ERG) x.drawImage(ERG, 0, 0);
    if (V.test && TEST_OV) x.drawImage(TEST_OV, 0, 0);
    const inseln = V.inseln || V.modus === "teil" || V.modus === "naht";
    if (inseln && INSEL_OV) { x.globalAlpha = 0.9; x.drawImage(INSEL_OV, 0, 0); x.globalAlpha = 1; }
    if (V.linien && LINIEN_OV) { x.globalAlpha = 0.55; x.drawImage(LINIEN_OV, 0, 0); x.globalAlpha = 1; }
    if (V.modus === "teil" && V.teilId && ISL) {
      const key = V.teilId + "|" + VER.teil + "|" + VER.insel;
      if (TEIL_TINT.key !== key) {
        const t = TEIL_TINT.cv && TEIL_TINT.cv.width === w ? TEIL_TINT.cv : neuCv(w), tx = leeren(t);
        tx.drawImage(teilMaske(V.teilId), 0, 0);
        tx.globalCompositeOperation = "source-in"; tx.fillStyle = "rgba(225,19,36,.75)"; tx.fillRect(0, 0, w, w);
        tx.globalCompositeOperation = "source-over";
        TEIL_TINT = { key, cv: t };
      }
      x.drawImage(TEIL_TINT.cv, 0, 0);
    }
    if (V.zeigeNaht && ISL) {
      const nt = S.nahte.find((q) => q.id === V.zeigeNaht);
      if (nt) for (const [p, col] of [[nt.a[0], "rgba(47,211,255,.6)"], [nt.b[0], "rgba(255,160,0,.6)"]]) {
        const id = inselAn(p[0], p[1]);
        if (!id) continue;
        const mk = inselMaske(id), t = neuCv(mk.w, mk.h), tx = t.getContext("2d");
        tx.drawImage(mk.cv, 0, 0); tx.globalCompositeOperation = "source-in"; tx.fillStyle = col; tx.fillRect(0, 0, mk.w, mk.h);
        x.drawImage(t, mk.x, mk.y);
      }
    }
    x.restore();
    // Rand des Bildes
    const [r0x, r0y] = zuSchirm(0, 0);
    x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = 1; x.strokeRect(r0x - 0.5, r0y - 0.5, w * V.zoom + 1, w * V.zoom + 1);
    // Nahtstellen
    const punkt = (p, farbe, txt) => {
      const [sx, sy] = zuSchirm(p[0], p[1]);
      x.beginPath(); x.arc(sx, sy, 9, 0, Math.PI * 2); x.fillStyle = farbe; x.fill();
      x.lineWidth = 2; x.strokeStyle = "#000"; x.stroke();
      x.fillStyle = "#000"; x.font = "800 11px Barlow, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, sx, sy + 0.5);
    };
    const strich = (a, b, farbe) => { const [ax, ay] = zuSchirm(a[0], a[1]), [bx, by] = zuSchirm(b[0], b[1]); x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.lineWidth = 3; x.strokeStyle = farbe; x.stroke(); };
    const nahtSicht = V.modus === "naht" || V.zeigeNaht || V.test || V.inseln;
    if (nahtSicht) for (const nt of S.nahte) {
      if (V.zeigeNaht && V.zeigeNaht !== nt.id) continue;
      strich(nt.a[0], nt.a[1], "#2fd3ff"); strich(nt.b[0], nt.b[1], "#ffa000");
      punkt(nt.a[0], "#2fd3ff", "1"); punkt(nt.a[1], "#2fd3ff", "2"); punkt(nt.b[0], "#ffa000", "1"); punkt(nt.b[1], "#ffa000", "2");
    }
    if (V.modus === "naht") V.nahtPkte.forEach((p, i) => { if (i === 1) strich(V.nahtPkte[0], p, "#2fd3ff"); if (i === 3) strich(V.nahtPkte[2], p, "#ffa000"); punkt(p, i < 2 ? "#2fd3ff" : "#ffa000", String(i % 2 + 1)); });
    // Griffe der gewählten Ebene
    const e = !V.modus && S.ebenen.find((q) => q.id === V.sel);
    if (e && e.an) griffeZeichnen(e, x);
  }
  function griffe(e) {
    if (e.typ === "verlauf") return { p1: zuSchirm(e.p1[0], e.p1[1]), p2: zuSchirm(e.p2[0], e.p2[1]) };
    if (e.typ === "teil") return null;
    const [hw, hh] = halbMass(e), r = (e.dreh || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const p = (lx, ly) => zuSchirm(e.x + lx * c - ly * s, e.y + lx * s + ly * c);
    const rotAbst = hh + 46 / V.zoom;
    return { ecken: [p(-hw, -hh), p(hw, -hh), p(hw, hh), p(-hw, hh)], skal: p(hw, hh), rot: p(0, -rotAbst), oben: p(0, -hh), mitte: zuSchirm(e.x, e.y) };
  }
  function griffeZeichnen(e, x) {
    const g = griffe(e);
    if (!g) return;
    x.save();
    if (e.typ === "verlauf") {
      x.setLineDash([6, 5]); x.lineWidth = 2; x.strokeStyle = "#fff";
      x.beginPath(); x.moveTo(g.p1[0], g.p1[1]); x.lineTo(g.p2[0], g.p2[1]); x.stroke();
      if (e.art === "rund") { x.beginPath(); x.arc(g.p1[0], g.p1[1], Math.hypot(g.p2[0] - g.p1[0], g.p2[1] - g.p1[1]), 0, Math.PI * 2); x.stroke(); }
      x.setLineDash([]);
      for (const [p, f, t] of [[g.p1, e.farben[0], "1"], [g.p2, e.farben[e.farben.length - 1], "2"]]) {
        x.beginPath(); x.arc(p[0], p[1], 11, 0, Math.PI * 2); x.fillStyle = f; x.fill(); x.lineWidth = 3; x.strokeStyle = "#fff"; x.stroke();
        x.fillStyle = "#fff"; x.strokeStyle = "#000"; x.lineWidth = 3; x.font = "800 12px Barlow, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
        x.strokeText(t, p[0], p[1] + 0.5); x.fillText(t, p[0], p[1] + 0.5);
      }
    } else {
      x.lineWidth = 1.5; x.strokeStyle = "#fff"; x.setLineDash([5, 4]);
      x.beginPath(); g.ecken.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.stroke();
      x.setLineDash([]);
      x.beginPath(); x.moveTo(g.oben[0], g.oben[1]); x.lineTo(g.rot[0], g.rot[1]); x.stroke();
      x.fillStyle = "#e11324"; x.strokeStyle = "#fff"; x.lineWidth = 2;
      x.fillRect(g.skal[0] - 7, g.skal[1] - 7, 14, 14); x.strokeRect(g.skal[0] - 7, g.skal[1] - 7, 14, 14);
      x.beginPath(); x.arc(g.rot[0], g.rot[1], 8, 0, Math.PI * 2); x.fill(); x.stroke();
    }
    x.restore();
  }
  function trifftEbene(e, bx, by) {
    if (!e.an || e.typ === "verlauf" || e.typ === "teil") return false;
    const [hw, hh] = halbMass(e), r = -(e.dreh || 0) * Math.PI / 180;
    const dx = bx - e.x, dy = by - e.y, lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r);
    return Math.abs(lx) <= hw + 4 / V.zoom && Math.abs(ly) <= hh + 4 / V.zoom;
  }

  /* ---------------- Klicks im Bild ---------------- */
  function randPunkt(bx, by, nurInsel, ohneInsel) {
    if (!ISL) return null;
    const w = ISL.w, lab = ISL.lab, r = Math.max(4, Math.round(16 / V.zoom));
    const cx = Math.floor(bx), cy = Math.floor(by);
    let best = null, bd = Infinity;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= w || y >= ISL.h) continue;
      const i = y * w + x, id = lab[i];
      if (!id || (nurInsel && id !== nurInsel) || (ohneInsel && id === ohneInsel)) continue;
      const rand = x === 0 || y === 0 || x === w - 1 || y === ISL.h - 1 || lab[i - 1] !== id || lab[i + 1] !== id || lab[i - w] !== id || lab[i + w] !== id;
      if (!rand) continue;
      const dd = dx * dx + dy * dy;
      if (dd < bd) { bd = dd; best = { p: [x + 0.5, y + 0.5], id }; }
    }
    return best;
  }
  function klickTeil(bx, by) {
    const t = S.teile.find((q) => q.id === V.teilId);
    if (!t) return;
    const id = inselAn(bx, by);
    if (!id) { toast("Da ist kein Teil – klick direkt auf ein Stück der Vorlage"); return; }
    merken();
    const schon = t.pkte.findIndex((p) => inselAn(p[0], p[1]) === id);
    if (schon >= 0) t.pkte = t.pkte.filter((p) => inselAn(p[0], p[1]) !== id);
    else t.pkte.push([Math.round(bx), Math.round(by)]);
    VER.teil++;
    profilSpeichern();
    zeichneTeile(); zeichneStatus();
    planen();
  }
  function klickNaht(bx, by) {
    const P = V.nahtPkte, schritt = P.length;
    const idA = schritt >= 1 ? inselAn(P[0][0], P[0][1], true) : 0;
    const idB = schritt >= 3 ? inselAn(P[2][0], P[2][1], true) : 0;
    const r = schritt === 1 ? randPunkt(bx, by, idA) : schritt === 2 ? randPunkt(bx, by, 0, idA) : schritt === 3 ? randPunkt(bx, by, idB) : randPunkt(bx, by);
    if (!r) { toast(schritt === 1 || schritt === 3 ? "Klick auf die Kante desselben Teils" : schritt === 2 ? "Klick auf die Kante eines anderen Teils" : "Klick nah an die Kante eines Teils"); return; }
    P.push(r.p);
    if (P.length === 4) {
      if (Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) < 6 || Math.hypot(P[3][0] - P[2][0], P[3][1] - P[2][1]) < 6) {
        toast("Punkt 1 und Punkt 2 liegen zu nah beieinander – bitte weiter auseinander setzen");
        V.nahtPkte = []; zeichneStatus(); zeigen(); return;
      }
      merken();
      S.nahte.push({ id: uid(), a: [P[0], P[1]], b: [P[2], P[3]] });
      VER.naht++; GRAPH = null;
      profilSpeichern();
      V.nahtPkte = [];
      V.modus = null;
      V.test = true; testOverlay();
      toast("Nahtstelle gespeichert – das Test-Muster zeigt, ob die Streifen sauber durchlaufen", true);
      zeichneNahte(); zeichneWerkzeug();
      planen();
    }
    zeichneStatus();
    zeigen();
  }
  function zeigerBinden() {
    cvs.addEventListener("pointerdown", (ev) => {
      if (ev.button === 2) return;
      cvs.setPointerCapture(ev.pointerId);
      const r = cvs.getBoundingClientRect(), sx = ev.clientX - r.left, sy = ev.clientY - r.top, [bx, by] = zuBild(sx, sy);
      const d = { art: "pan", sx, sy, px: V.px, py: V.py, bx, by, bewegt: false };
      if (!V.modus && ev.button === 0) {
        const e = S.ebenen.find((q) => q.id === V.sel);
        const g = e && e.an ? griffe(e) : null;
        const nah = (p) => p && Math.hypot(p[0] - sx, p[1] - sy) < 14;
        if (e && g && e.typ === "verlauf" && (nah(g.p1) || nah(g.p2))) { d.art = nah(g.p2) ? "p2" : "p1"; d.e = e; d.alt = JSON.parse(JSON.stringify([e.p1, e.p2])); }
        else if (e && g && g.rot && nah(g.rot)) { d.art = "rot"; d.e = e; }
        else if (e && g && g.skal && nah(g.skal)) { d.art = "skal"; d.e = e; d.alt = { b: e.b, h: e.h, skala: e.skala, groesse: e.groesse }; d.dist0 = Math.hypot(bx - e.x, by - e.y) || 1; }
        else if (e && trifftEbene(e, bx, by)) { d.art = "move"; d.e = e; d.ox = e.x; d.oy = e.y; }
        else {
          const tr = [...S.ebenen].reverse().find((q) => trifftEbene(q, bx, by));
          if (tr) { V.sel = tr.id; d.art = "move"; d.e = tr; d.ox = tr.x; d.oy = tr.y; zeichneEbenen(); zeichneEig(); }
        }
      }
      V.drag = d;
      cvs.style.cursor = d.art === "pan" ? "grabbing" : "move";
    });
    cvs.addEventListener("pointermove", (ev) => {
      const d = V.drag;
      const r = cvs.getBoundingClientRect(), sx = ev.clientX - r.left, sy = ev.clientY - r.top;
      if (!d) { cursorSetzen(sx, sy); return; }
      if (!d.bewegt && Math.hypot(sx - d.sx, sy - d.sy) < 3) return;
      if (!d.bewegt && d.e) merken();
      d.bewegt = true;
      const [bx, by] = zuBild(sx, sy), e = d.e;
      if (d.art === "pan") { V.px = d.px + sx - d.sx; V.py = d.py + sy - d.sy; zeigen(); return; }
      if (d.art === "p1" || d.art === "p2") { e[d.art] = [Math.round(bx), Math.round(by)]; V.schnell = e.id; }
      else if (d.art === "move") { e.x = Math.round(d.ox + bx - d.bx); e.y = Math.round(d.oy + by - d.by); }
      else if (d.art === "rot") { let a = Math.atan2(by - e.y, bx - e.x) * 180 / Math.PI + 90; if (ev.shiftKey) a = Math.round(a / 15) * 15; e.dreh = Math.round(((a + 540) % 360) - 180); }
      else if (d.art === "skal") {
        if (e.typ === "form") {
          const rr = -(e.dreh || 0) * Math.PI / 180, dx = bx - e.x, dy = by - e.y;
          e.b = Math.max(4, Math.round(Math.abs(dx * Math.cos(rr) - dy * Math.sin(rr)) * 2));
          e.h = Math.max(2, Math.round(Math.abs(dx * Math.sin(rr) + dy * Math.cos(rr)) * 2));
        } else {
          const f = Math.max(0.02, Math.hypot(bx - e.x, by - e.y) / d.dist0);
          if (e.typ === "logo") e.skala = Math.round(d.alt.skala * f * 1000) / 1000;
          else e.groesse = Math.max(8, Math.round(d.alt.groesse * f));
        }
      }
      zeichneEigWerte();
      planen();
    });
    const los = (ev) => {
      const d = V.drag;
      V.drag = null;
      cvs.style.cursor = "";
      if (!d) return;
      if (d.bewegt) {
        if (V.schnell) { V.schnell = null; planen(); }
        if (d.e) { zeichneEig(); }
        return;
      }
      if (ev.type === "pointercancel") return;
      if (V.modus === "teil") klickTeil(d.bx, d.by);
      else if (V.modus === "naht") klickNaht(d.bx, d.by);
    };
    cvs.addEventListener("pointerup", los);
    cvs.addEventListener("pointercancel", los);
    cvs.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      const r = cvs.getBoundingClientRect();
      zoomUm(ev.deltaY < 0 ? 1.15 : 1 / 1.15, ev.clientX - r.left, ev.clientY - r.top);
    }, { passive: false });
    cvs.addEventListener("contextmenu", (ev) => ev.preventDefault());
  }
  function cursorSetzen(sx, sy) {
    if (V.modus) { cvs.style.cursor = "crosshair"; return; }
    const e = S.ebenen.find((q) => q.id === V.sel), g = e && e.an ? griffe(e) : null;
    const nah = (p) => p && Math.hypot(p[0] - sx, p[1] - sy) < 14;
    const [bx, by] = zuBild(sx, sy);
    if (g && (nah(g.p1) || nah(g.p2) || nah(g.rot) || nah(g.skal))) cvs.style.cursor = "pointer";
    else if (S.ebenen.some((q) => trifftEbene(q, bx, by))) cvs.style.cursor = "move";
    else cvs.style.cursor = "grab";
  }

  /* ---------------- Oberfläche (HTML) ---------------- */
  const knopf = (act, titel, wofuer, cls = "", attr = "") => `<button type="button" class="lv-kn ${cls}" data-act="${act}" ${attr}><b>${titel}</b>${wofuer ? `<small>${wofuer}</small>` : ""}</button>`;
  const klein = (act, txt, title, attr = "") => `<button type="button" class="lv-k" data-act="${act}" title="${esc(title || "")}" ${attr}>${txt}</button>`;
  const wahl = (feld, liste, wert, attr = "") => `<div class="lv-wahl">${liste.map(([k, t, tip]) => `<button type="button" class="${k === wert ? "on" : ""}" data-wahl="${feld}" data-wert="${k}" ${attr} ${tip ? `title="${esc(tip)}"` : ""}>${t}</button>`).join("")}</div>`;
  const finishSelect = (feld, wert, liste = FINISH, attr = "") => `<select class="tm-select" data-f="${feld}" ${attr}>${liste.map(([k, t]) => `<option value="${k}" ${k === wert ? "selected" : ""}>${t}</option>`).join("")}</select>
    <small>${esc((liste.find((f) => f[0] === wert) || liste[0])[2])}</small>`;

  function css() {
    if (document.getElementById("lv-css")) return;
    const st = document.createElement("style");
    st.id = "lv-css";
    st.textContent = `
.lv{--g:14px}
.lv-anl{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:16px}
.lv-anl-k{background:var(--panel);border:1px solid var(--line);padding:12px 12px 14px;display:flex;flex-direction:column}
.lv-anl-k svg{width:100%;height:auto;display:block;margin-bottom:10px;border:1px solid var(--line);background:#0b0c10}
.lv-anl-k b{font-family:var(--disp);font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:15px;display:flex;gap:9px;align-items:center;line-height:1.15}
.lv-anl-k b i{font-style:normal;flex:none;width:24px;height:24px;display:grid;place-items:center;background:var(--red);color:#fff;font-size:14px}
.lv-anl-k p{color:var(--steel);font-size:13.5px;line-height:1.45;margin-top:6px}
.lv-anl-k p em{font-style:normal;color:var(--white);font-weight:600}
.lv-start-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px 18px;margin-bottom:14px}
.lv-feld{margin-bottom:12px;min-width:0}
.lv-feld:last-child{margin-bottom:0}
.lv-feld>label:not(.tm-switch),.lv-feld>.lbl{display:block;font-family:var(--disp);font-weight:700;font-size:13.5px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:6px}
.lv-feld small,.lv-klein{display:block;color:var(--steel);font-size:12.5px;line-height:1.4;margin-top:4px}
.lv-wahl{display:flex;flex-wrap:wrap;gap:6px}
.lv-wahl button{font:600 13.5px var(--body);color:var(--steel);background:#0d0e12;border:1px solid var(--line);padding:7px 11px;cursor:pointer;transition:.14s}
.lv-wahl button:hover{color:#fff;border-color:var(--steel-d)}
.lv-wahl button.on{color:#fff;border-color:var(--red);background:rgba(225,19,36,.16)}
.lv-knoepfe{display:flex;flex-wrap:wrap;gap:10px}
.lv-kn{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;cursor:pointer;background:#0d0e12;border:2px solid var(--line);color:#fff;padding:10px 14px;transition:.15s;min-width:0}
.lv-kn b{font-family:var(--disp);font-weight:800;font-size:15px;letter-spacing:.07em;text-transform:uppercase;line-height:1.1}
.lv-kn small{font:500 12.5px var(--body);color:var(--steel);line-height:1.3}
.lv-kn:hover{border-color:var(--red)}
.lv-kn.red{background:var(--red);border-color:var(--red);box-shadow:0 8px 26px var(--red-glow)}
.lv-kn.red small{color:rgba(255,255,255,.85)}
.lv-kn.red:hover{background:var(--red-deep);border-color:var(--red-deep)}
.lv-kn:disabled{opacity:.45;cursor:default}
.lv-kn.voll{width:100%}
.lv-vorlage{margin-top:14px;padding:12px 14px;border:1px solid var(--line);background:#0d0e12;display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center;font-size:14px}
.lv-vorlage .ok{color:#38d26b;font-weight:700}
.lv-vorlage select{max-width:420px}
.lv-ed{display:grid;grid-template-columns:270px minmax(0,1fr) 330px;gap:var(--g);align-items:start}
.lv-col{background:var(--panel);border:1px solid var(--line);padding:14px}
.lv-col h5,.lv-unten h5{font-family:var(--disp);font-weight:800;font-size:15px;letter-spacing:.14em;text-transform:uppercase;display:flex;align-items:center;gap:10px;margin-bottom:10px}
.lv-col h5::before{content:"";width:14px;height:2px;background:var(--red)}
.lv-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px}
.lv-bar .sep{width:1px;height:26px;background:var(--line);margin:0 4px}
.lv-k{font:700 13px var(--body);color:var(--white);background:#0d0e12;border:1px solid var(--line);padding:6px 10px;cursor:pointer;transition:.14s;line-height:1.2}
.lv-k:hover{border-color:var(--red)}
.lv-k.on{border-color:var(--red);background:rgba(225,19,36,.16)}
.lv-k:disabled{opacity:.4;cursor:default}
.lv-zoom{font:700 13px var(--body);color:var(--steel);min-width:52px;text-align:center}
.lv-view{position:relative;height:min(74vh,860px);min-height:440px;background:repeating-conic-gradient(#0b0c10 0 25%,#0f1015 0 50%) 0 0/24px 24px;border:1px solid var(--line);overflow:hidden;touch-action:none}
.lv-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}
.lv-leer{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:var(--steel);font-size:15px;pointer-events:none;padding:20px}
.lv-leer>div{background:rgba(13,14,18,.92);border:1px solid var(--line);padding:18px 22px;max-width:460px}
.lv-leer b{display:block;font-family:var(--disp);font-size:22px;letter-spacing:.06em;text-transform:uppercase;color:#fff;margin-bottom:6px}
.lv-status{margin-top:8px;padding:9px 12px;border:1px solid var(--line);background:#0d0e12;font-size:13.5px;color:var(--steel);display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;min-height:42px}
.lv-status.modus{border-color:var(--red);border-left:3px solid var(--red);color:#fff;background:rgba(225,19,36,.08)}
.lv-status.arbeit{color:#fff}
.lv-drop{outline:3px dashed var(--red);outline-offset:-3px}
.lv-ebliste{display:flex;flex-direction:column;gap:5px;margin-bottom:10px}
.lv-eb{display:flex;flex-direction:column;gap:5px;padding:7px 8px;border:1px solid var(--line);background:#0d0e12;cursor:pointer;min-width:0}
.lv-eb-o,.lv-eb-u{display:flex;align-items:center;gap:7px;min-width:0}
.lv-eb:hover{border-color:var(--steel-d)}
.lv-eb.on{border-color:var(--red);background:rgba(225,19,36,.12)}
.lv-eb.aus .lv-eb-n{opacity:.45}
.lv-eb input[type=checkbox]{accent-color:var(--red);width:16px;height:16px;flex:none;cursor:pointer}
.lv-eb-t{font:800 10.5px var(--disp);letter-spacing:.1em;text-transform:uppercase;color:var(--steel);background:var(--panel2);padding:2px 5px;flex:none}
.lv-eb-f{width:14px;height:14px;flex:none;border:1px solid rgba(255,255,255,.25)}
.lv-eb-n{flex:1;min-width:0;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lv-eb .lv-k{padding:3px 6px;font-size:12px}
.lv-neu{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px}
.lv-neu .lv-kn{padding:8px 10px}
.lv-neu .lv-kn b{font-size:13.5px}
.lv-neu .lv-kn small{font-size:11.5px}
.lv-grund{border-top:1px solid var(--line);padding-top:12px;margin-top:4px}
.lv-reihe{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
input.lv-farbe{width:46px;height:36px;border:1px solid var(--line);background:#0d0e12;padding:2px;cursor:pointer;flex:none}
input.lv-r{width:100%;accent-color:var(--red);cursor:pointer}
.lv-wert{font:700 12.5px var(--body);color:var(--white);float:right}
.lv-unten{display:grid;grid-template-columns:1fr 1fr;gap:var(--g);margin-top:var(--g)}
.lv-unten .tm-box{margin-bottom:0}
.lv-zeile{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:9px 0;border-top:1px solid var(--line)}
.lv-zeile:first-child{border-top:0}
.lv-zeile .nm{font-weight:700;min-width:110px}
.lv-zeile .nm small{display:block;font-weight:500;color:var(--steel);font-size:12px}
.lv-zeile select{width:auto;max-width:210px;padding:7px 8px;font-size:13px}
.lv-erkl{display:grid;grid-template-columns:200px 1fr;gap:14px;align-items:center;margin-bottom:12px}
.lv-erkl svg{width:100%;height:auto;border:1px solid var(--line);background:#0b0c10}
.lv-erkl p{color:var(--steel);font-size:13.5px;line-height:1.5}
.lv-erkl p b{color:#fff}
.lv-dateien{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}
.lv-datei{font:700 14px ui-monospace,Consolas,monospace;padding:6px 10px;border:1px solid var(--line);background:#0d0e12}
.lv-speichern-g{display:grid;grid-template-columns:1.2fr 1fr;gap:18px}
.lv-hinweise{color:var(--steel);font-size:13.5px;line-height:1.55;padding-left:18px}
.lv-hinweise li{margin-bottom:4px}
.lv-hinweise b{color:#fff}
@media(max-width:1500px){.lv-anl{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:1380px){.lv-ed{grid-template-columns:250px minmax(0,1fr)}.lv-rechts{grid-column:1/-1}.lv-start-g{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:980px){.lv-ed,.lv-unten,.lv-speichern-g{grid-template-columns:1fr}.lv-anl{grid-template-columns:repeat(2,minmax(0,1fr))}.lv-erkl{grid-template-columns:1fr}}
@media(max-width:560px){.lv-anl,.lv-start-g{grid-template-columns:1fr}}
`;
    document.head.appendChild(st);
  }

  /* ---------------- Bilder für die Anleitung ---------------- */
  const svgNum = (x, y, n) => `<g><circle cx="${x}" cy="${y}" r="8" fill="#e11324"/><text x="${x}" y="${y + 3.6}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${n}</text></g>`;
  const SVG_KOPF = `xmlns="http://www.w3.org/2000/svg" font-family="Barlow, sans-serif" viewBox="0 0 280 160"`;
  function anleitungBilder() {
    const fenster = `<rect x="6" y="6" width="268" height="148" rx="3" fill="#14161c" stroke="#2a2e38"/><rect x="6" y="6" width="268" height="14" rx="3" fill="#1c1f27"/><circle cx="14" cy="13" r="2.2" fill="#e11324"/><circle cx="21" cy="13" r="2.2" fill="#5a616b"/><circle cx="28" cy="13" r="2.2" fill="#5a616b"/>`;
    const b1 = `<svg ${SVG_KOPF}>${fenster}
      <text x="40" y="16" font-size="7.5" fill="#8b929c">iRacing</text>
      <rect x="6" y="20" width="58" height="134" fill="#101217"/>
      <text x="13" y="36" font-size="8" fill="#8b929c">Home</text><text x="13" y="50" font-size="8" fill="#8b929c">Go Racing</text>
      <rect x="9" y="56" width="52" height="15" fill="rgba(225,19,36,.22)" stroke="#e11324"/><text x="13" y="66.5" font-size="8" font-weight="700" fill="#fff">My Content</text>
      <text x="20" y="82" font-size="8" fill="#fff">› Cars</text>
      ${svgNum(58, 52, 1)}
      <text x="74" y="36" font-size="9" font-weight="700" fill="#fff">Cars</text>
      ${[0, 1, 2].map((i) => `<rect x="72" y="${44 + i * 22}" width="128" height="18" fill="${i === 0 ? "#1d2029" : "#171920"}"/><text x="78" y="${56 + i * 22}" font-size="8" fill="#cfd3da">${["GT3-Auto", "Prototyp", "Tourenwagen"][i]}</text><text x="186" y="${56.5 + i * 22}" font-size="11" font-weight="800" fill="${i === 0 ? "#fff" : "#5a616b"}">⋯</text>`).join("")}
      <rect x="181" y="45" width="17" height="16" fill="none" stroke="#e11324" stroke-width="1.5"/>${svgNum(203, 41, 2)}
      <rect x="150" y="64" width="54" height="34" fill="#22252e" stroke="#3a3f4b"/><text x="157" y="77" font-size="8" fill="#8b929c">Car Model</text>
      <rect x="152" y="81" width="50" height="14" fill="rgba(225,19,36,.22)" stroke="#e11324"/><text x="157" y="91" font-size="8" font-weight="700" fill="#fff">Paint</text>${svgNum(146, 88, 3)}
      <rect x="208" y="112" width="60" height="22" fill="#e11324"/><text x="238" y="121" text-anchor="middle" font-size="7" font-weight="800" fill="#fff">DOWNLOAD</text><text x="238" y="130" text-anchor="middle" font-size="7" font-weight="800" fill="#fff">TEMPLATE</text>${svgNum(212, 108, 4)}
      <text x="74" y="128" font-size="7.5" fill="#8b929c">Datei: …_template.psd</text>
    </svg>`;
    const b2 = `<svg ${SVG_KOPF}>${fenster}
      <rect x="6" y="20" width="268" height="20" fill="#101217"/><text x="14" y="33" font-size="8" fill="#8b929c">iRacing</text>
      <circle cx="254" cy="30" r="7.5" fill="#2a2e38" stroke="#e11324" stroke-width="1.6"/><path d="M248.5 31.5a5.5 5.5 0 0 1 11 0v1.6h-11z" fill="#cfd3da"/>${svgNum(238, 30, 1)}
      <rect x="196" y="42" width="72" height="44" fill="#22252e" stroke="#3a3f4b"/>
      <rect x="198" y="45" width="68" height="14" fill="rgba(225,19,36,.22)" stroke="#e11324"/><text x="204" y="55" font-size="8" font-weight="700" fill="#fff">Profile</text>${svgNum(190, 52, 2)}
      <text x="204" y="70" font-size="8" fill="#8b929c">Account</text><text x="204" y="81" font-size="8" fill="#8b929c">Log out</text>
      <rect x="16" y="56" width="150" height="80" fill="#171920" stroke="#2a2e38"/>
      <circle cx="38" cy="78" r="12" fill="#2a2e38"/><text x="58" y="75" font-size="9" font-weight="700" fill="#fff">Max Muster</text>
      <rect x="56" y="80" width="100" height="16" fill="rgba(225,19,36,.18)" stroke="#e11324"/><text x="61" y="91.5" font-size="8.5" font-weight="700" fill="#fff">Customer ID: 123456</text>${svgNum(160, 76, 3)}
      <text x="24" y="118" font-size="8" fill="#8b929c">Diese Nummer hier eintragen</text>
    </svg>`;
    const b3 = `<svg ${SVG_KOPF}><rect x="6" y="6" width="268" height="148" fill="#0b0c10" stroke="#2a2e38"/>
      <defs><linearGradient id="lvg1" x1="0" x2="1"><stop offset="0" stop-color="#e11324"/><stop offset="1" stop-color="#111"/></linearGradient></defs>
      <path d="M18 30h150l14 22v26H18z" fill="url(#lvg1)" stroke="#2fd3ff" stroke-width=".8"/>
      <path d="M18 92h150l14 -0v26l-14 10H18z" fill="url(#lvg1)" stroke="#2fd3ff" stroke-width=".8" transform="translate(0 4)"/>
      <rect x="196" y="30" width="62" height="40" fill="#e9ecf0" stroke="#2fd3ff" stroke-width=".8"/>
      <ellipse cx="214" cy="100" rx="10" ry="7" fill="#111" stroke="#e11324" stroke-width="2"/><ellipse cx="244" cy="100" rx="10" ry="7" fill="#111" stroke="#e11324" stroke-width="2"/>
      <path d="M230 122l6 14 3-6 6 5 3-3-6-5 6-3z" fill="#fff" stroke="#000" stroke-width=".8"/>
      <text x="200" y="84" font-size="8" font-weight="700" fill="#fff">Spiegel</text>
      <text x="22" y="148" font-size="8" fill="#8b929c">Verlauf über Tür und Seite</text>
    </svg>`;
    const b4 = `<svg ${SVG_KOPF}>${fenster}
      <rect x="12" y="24" width="256" height="16" fill="#0d0e12" stroke="#2a2e38"/>
      <text x="18" y="35" font-size="8" fill="#cfd3da">Dokumente › iRacing › paint › <tspan font-weight="800" fill="#fff">[Auto-Ordner]</tspan></text>${svgNum(262, 24, 1)}
      <rect x="12" y="50" width="256" height="18" fill="rgba(225,19,36,.18)" stroke="#e11324"/><text x="20" y="62" font-size="9" font-weight="700" fill="#fff" font-family="Consolas, monospace">car_123456.tga</text><text x="200" y="62" font-size="8" fill="#8b929c">Lackierung</text>
      <rect x="12" y="72" width="256" height="18" fill="#171920"/><text x="20" y="84" font-size="9" fill="#cfd3da" font-family="Consolas, monospace">car_spec_123456.tga</text><text x="200" y="84" font-size="8" fill="#8b929c">Oberfläche</text>
      <rect x="12" y="94" width="256" height="18" fill="#171920"/><text x="20" y="106" font-size="9" fill="#8b929c" font-family="Consolas, monospace">car_spec_123456.mip</text><text x="200" y="106" font-size="8" fill="#8b929c">macht iRacing</text>
      <text x="16" y="134" font-size="8" fill="#8b929c">Den Ordner gibt es erst, wenn du das Auto</text><text x="16" y="145" font-size="8" fill="#8b929c">einmal gefahren bist.</text>
    </svg>`;
    const b5 = `<svg ${SVG_KOPF}>${fenster}
      <text x="14" y="33" font-size="8" fill="#8b929c">My Content › Cars › <tspan fill="#fff" font-weight="700">Car Model</tspan></text>
      <path d="M48 112c4-16 22-24 44-26l30-14c22-8 52-8 74 0l22 12c18 2 32 8 36 22l2 10H46z" fill="#e11324" stroke="#fff" stroke-width="1"/>
      <path d="M126 76c18-6 40-6 58 0l14 10h-86z" fill="#1b1e26"/>
      <circle cx="90" cy="120" r="13" fill="#111" stroke="#5a616b" stroke-width="3"/><circle cx="214" cy="120" r="13" fill="#111" stroke="#5a616b" stroke-width="3"/>
      <path d="M244 46a14 14 0 1 1-4-10" fill="none" stroke="#38d26b" stroke-width="2.5"/><path d="M241 30l0 8 7-2z" fill="#38d26b"/>
      <text x="210" y="70" font-size="7.5" fill="#38d26b">lädt beim</text><text x="210" y="79" font-size="7.5" fill="#38d26b">Speichern neu</text>
      <text x="14" y="148" font-size="8" fill="#8b929c">Für andere sichtbar: bei Trading Paints hochladen</text>
    </svg>`;
    return [b1, b2, b3, b4, b5];
  }
  function nahtBild() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" font-family="Barlow, sans-serif">
      <rect width="200" height="120" fill="#0b0c10"/>
      <path d="M10 22h70v60H10z" fill="#2a2e38"/><path d="M118 34h66l-6 52h-60z" fill="#2a2e38"/>
      <path d="M10 40h70v10H10z" fill="#e11324"/><path d="M118 54h63l-1 10h-62z" fill="#e11324"/>
      <line x1="80" y1="22" x2="80" y2="82" stroke="#2fd3ff" stroke-width="2.5"/><line x1="118" y1="34" x2="118" y2="86" stroke="#ffa000" stroke-width="2.5"/>
      <circle cx="80" cy="24" r="6" fill="#2fd3ff"/><text x="80" y="27" text-anchor="middle" font-size="8" font-weight="800">1</text>
      <circle cx="80" cy="80" r="6" fill="#2fd3ff"/><text x="80" y="83" text-anchor="middle" font-size="8" font-weight="800">2</text>
      <circle cx="118" cy="36" r="6" fill="#ffa000"/><text x="118" y="39" text-anchor="middle" font-size="8" font-weight="800">1</text>
      <circle cx="118" cy="84" r="6" fill="#ffa000"/><text x="118" y="87" text-anchor="middle" font-size="8" font-weight="800">2</text>
      <path d="M88 52h22" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3" marker-end="url(#lvpf)"/>
      <defs><marker id="lvpf" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0l6 3-6 3z" fill="#fff"/></marker></defs>
      <text x="45" y="100" text-anchor="middle" font-size="9" fill="#cfd3da">Tür</text><text x="150" y="100" text-anchor="middle" font-size="9" fill="#cfd3da">hinterer Kotflügel</text>
      <text x="100" y="114" text-anchor="middle" font-size="8" fill="#8b929c">Streifen läuft automatisch durch</text>
    </svg>`;
  }

  function grundHtml() {
    const ank = anleitungBilder();
    const karten = [
      ["Vorlage holen", `iRacing-App öffnen → <em>My Content</em> → <em>Cars</em> → beim Auto auf <em>⋯</em> → <em>Paint</em> → <em>Download Template</em>. Ist es eine .zip: erst entpacken. Du brauchst die <em>.psd</em>-Datei.`],
      ["Kunden-ID finden", `In der iRacing-App oben rechts auf den <em>Helm</em> → <em>Profile</em>. Oben steht deine <em>Customer ID</em>. Die trägst du hier unten bei „Start" ein.`],
      ["Lackieren", `<em>Vorlage laden</em> drücken oder die .psd ins Bild ziehen. Dann Farben, Verläufe, Logos und Text dazu. Teile wie Spiegel färbst du unten bei <em>Teile</em>.`],
      ["Speichern", `<em>Für iRacing speichern</em> drücken und einmal den Ordner <em>Dokumente › iRacing › paint › [Auto-Ordner]</em> wählen. Den Ordner legt iRacing an, wenn du das Auto einmal gefahren bist.`],
      ["Ansehen", `iRacing-App → <em>My Content</em> → <em>Cars</em> → Auto wählen. Die 3D-Ansicht lädt bei jedem Speichern neu. Damit andere die Lackierung im Rennen sehen: bei <em>Trading Paints</em> hochladen.`]
    ];
    return `<div class="lv">
      <div class="lv-anl">${karten.map(([t, p], i) => `<div class="lv-anl-k">${ank[i]}<b><i>${i + 1}</i>${t}</b><p>${p}</p></div>`).join("")}</div>
      <div class="tm-box">
        <h5>Start</h5>
        <div class="lv-start-g">
          <div class="lv-feld"><span class="lbl">Was malst du?</span><div id="lv-art"></div><small>bestimmt den Dateinamen für iRacing</small></div>
          <div class="lv-feld"><label for="lv-kunde">Deine iRacing-Kunden-ID</label><input class="tm-input" id="lv-kunde" inputmode="numeric" autocomplete="off" placeholder="z. B. 123456"><small>steht in der iRacing-App: Helm oben rechts → Profile (Bild 2)</small></div>
          <div class="lv-feld" id="lv-num-feld"><span class="lbl">Startnummer</span><div id="lv-nummer"></div><small>„setzt iRacing“ → car_ID.tga · „male ich selbst“ → car_num_ID.tga</small></div>
          <div class="lv-feld"><label for="lv-name">Name der Lackierung</label><input class="tm-input" id="lv-name" maxlength="60" placeholder="z. B. F2F Red 2027"><small>nur für den Namen der Stand-Datei</small></div>
        </div>
        <div class="lv-knoepfe">
          ${knopf("vorlage", "Vorlage laden", "PSD aus iRacing – daraus erkennt das Tool die Teile", "red")}
          ${knopf("untergrund", "Vorhandene Lackierung laden", "TGA oder PNG – z. B. um nur die Spiegel umzufärben")}
          ${knopf("standLaden", "Stand laden", "gespeicherten Stand öffnen und weitermachen")}
        </div>
        <div id="lv-vorlage"></div>
        <input type="file" id="lv-f-vorlage" accept=".psd,.png,.tga" hidden>
        <input type="file" id="lv-f-untergrund" accept=".tga,.png,.jpg,.jpeg,.webp" hidden>
        <input type="file" id="lv-f-stand" accept=".json,application/json" hidden>
        <input type="file" id="lv-f-logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
      </div>
      <div class="lv-ed">
        <div class="lv-col lv-links" id="lv-ebenen"></div>
        <div class="lv-mitte">
          <div class="lv-bar" id="lv-werkzeug"></div>
          <div class="lv-view"><canvas id="lv-cv"></canvas><div class="lv-leer" id="lv-leer"></div></div>
          <div class="lv-status" id="lv-status"></div>
        </div>
        <div class="lv-col lv-rechts" id="lv-eig"></div>
      </div>
      <div class="lv-unten">
        <div class="tm-box" id="lv-teile"></div>
        <div class="tm-box" id="lv-nahte"></div>
      </div>
      <div class="tm-box" id="lv-speichern" style="margin-top:var(--g)"></div>
    </div>`;
  }

  function allesZeichnen() {
    if (!aktiv()) return;
    const k = $("#lv-kunde"); if (k && document.activeElement !== k) k.value = KUNDE;
    const nm = $("#lv-name"); if (nm && document.activeElement !== nm) nm.value = S.name || "";
    $("#lv-art").innerHTML = wahl("art", [["auto", "Auto"], ["helm", "Helm"], ["anzug", "Anzug"]], S.art, 'data-s="1"');
    $("#lv-nummer").innerHTML = wahl("nummer", [["iracing", "setzt iRacing"], ["eigen", "male ich selbst"]], S.nummer, 'data-s="1"');
    $("#lv-num-feld").style.display = S.art === "auto" ? "" : "none";
    zeichneVorlage(); zeichneEbenen(); zeichneWerkzeug(); zeichneEig(); zeichneTeile(); zeichneNahte(); zeichneSpeichern(); zeichneStatus();
    const leer = $("#lv-leer");
    if (leer) leer.innerHTML = LINIEN_CV || S.untergrund || S.ebenen.length ? "" : `<div><b>Noch keine Vorlage</b>Oben auf „Vorlage laden“ drücken oder die .psd hier hineinziehen.<br>Du kannst auch gleich mit Grundfarbe und Ebenen anfangen.</div>`;
  }
  function zeichneVorlage() {
    const el = $("#lv-vorlage");
    if (!el) return;
    if (!LINIEN_CV && !S.untergrund) { el.innerHTML = ""; return; }
    let h = `<div class="lv-vorlage">`;
    if (LINIEN_CV) h += `<span><span class="ok">✓ Vorlage:</span> ${esc(S.vorlageName || "geladen")} · ${S.groesse} × ${S.groesse} · <b>${ISL ? ISL.n : 0} Teile erkannt</b></span>`;
    else h += `<span>Keine Vorlage geladen – ohne Vorlage gehen <b>Teile</b> und <b>Nahtstellen</b> nicht.</span>`;
    if (PSD_EBENEN && PSD_EBENEN.liste.length > 1) {
      h += `<label class="lv-reihe"><span>Linien-Ebene <small class="lv-klein" style="display:inline;margin:0">(daraus erkennt das Tool die Teile)</small></span>
        <select class="tm-select" data-act-change="linienEbene">${PSD_EBENEN.liste.map((e) => `<option value="${esc(e.name)}" ${e.name === S.linienEbene ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select></label>`;
    }
    if (S.untergrund) h += `<span><span class="ok">✓ Untergrund:</span> vorhandene Lackierung ${klein("untergrundWeg", "entfernen", "Untergrund wieder rausnehmen")}</span>`;
    el.innerHTML = h + `</div>`;
  }
  const TYP_TXT = { verlauf: "Verlauf", form: "Form", logo: "Logo", text: "Text", teil: "Teil" };
  function ebFarbe(e) {
    if (e.typ === "verlauf") return `linear-gradient(90deg,${e.farben.join(",")})`;
    if (e.typ === "logo") return e.faerben ? e.farbe : "repeating-linear-gradient(45deg,#888 0 3px,#444 3px 6px)";
    return e.farbe;
  }
  function zeichneEbenen() {
    const el = $("#lv-ebenen");
    if (!el) return;
    const liste = [...S.ebenen].reverse();
    el.innerHTML = `<h5>Ebenen</h5>
      <div class="lv-neu">
        ${knopf("neuVerlauf", "+ Verlauf", "Übergang zwischen Farben")}
        ${knopf("neuForm", "+ Form", "Streifen, Fläche, Kreis")}
        ${knopf("neuLogo", "+ Logo / Bild", "Aufkleber, Sponsor")}
        ${knopf("neuText", "+ Text", "Name, Nummer, Schrift")}
      </div>
      <div class="lv-ebliste">${liste.length ? liste.map((e) => `
        <div class="lv-eb ${e.id === V.sel ? "on" : ""} ${e.an ? "" : "aus"}" data-act="sel" data-id="${e.id}">
          <div class="lv-eb-o"><input type="checkbox" data-act="an" data-id="${e.id}" ${e.an ? "checked" : ""} title="sichtbar an/aus">
            <span class="lv-eb-f" style="background:${ebFarbe(e)}"></span><span class="lv-eb-n">${esc(e.name)}</span></div>
          <div class="lv-eb-u"><span class="lv-eb-t">${TYP_TXT[e.typ]}</span><span style="flex:1"></span>
            ${klein("hoch", "▲", "nach vorne", `data-id="${e.id}"`)}${klein("runter", "▼", "nach hinten", `data-id="${e.id}"`)}${e.typ === "teil" ? "" : klein("dup", "⧉", "kopieren", `data-id="${e.id}"`)}${klein("weg", "✕", "löschen", `data-id="${e.id}"`)}</div>
        </div>`).join("") : `<p class="lv-klein">Noch keine Ebenen. Oben eine neue anlegen.</p>`}</div>
      <p class="lv-klein">Oben = vorne. Haken = sichtbar · ▲▼ = nach vorne/hinten · ⧉ = kopieren · ✕ = löschen</p>
      <div class="lv-grund">
        <div class="lv-feld"><label for="lv-grundfarbe">Grundfarbe</label>
          <div class="lv-reihe"><input type="color" class="lv-farbe" id="lv-grundfarbe" data-g="farbe" value="${S.grund.farbe}"><span class="lv-klein" style="margin:0">Farbe unter allem${S.untergrund ? " (liegt unter der geladenen Lackierung)" : ""}</span></div></div>
        <div class="lv-feld"><label>Oberfläche Grundlack</label>${finishSelect("grundFinish", S.grund.finish, GRUND_FINISH, 'data-g="finish"')}</div>
      </div>`;
  }
  function zeichneWerkzeug() {
    const el = $("#lv-werkzeug");
    if (!el) return;
    el.innerHTML = `${klein("fit", "Ganz zeigen", "ganzes Bild einpassen")}${klein("zoomRaus", "−", "verkleinern")}<span class="lv-zoom" id="lv-zoom">${Math.round(V.zoom * 100)} %</span>${klein("zoomRein", "+", "vergrößern")}${klein("zoom100", "100 %", "Originalgröße")}
      <span class="sep"></span>
      ${klein("linien", "Linien", "Linien der Vorlage anzeigen (werden nicht gespeichert)", V.linien ? 'aria-pressed="true"' : "").replace('class="lv-k"', `class="lv-k${V.linien ? " on" : ""}"`)}
      ${klein("inseln", "Teile färben", "erkannte Teile bunt anzeigen", "").replace('class="lv-k"', `class="lv-k${V.inseln ? " on" : ""}"`)}
      ${klein("test", "Test-Muster", "zeigt, ob Streifen über Nahtstellen durchlaufen", S.nahte.length ? "" : "disabled").replace('class="lv-k"', `class="lv-k${V.test ? " on" : ""}"`)}
      <span class="sep"></span>
      ${klein("undo", "↶ Rückgängig", "Strg + Z", HIST.u.length ? "" : "disabled")}${klein("redo", "↷ Wiederholen", "Strg + Y", HIST.r.length ? "" : "disabled")}`;
  }
  let statusArbeit = "";
  function status(t, arbeit) {
    statusArbeit = arbeit ? t : "";
    zeichneStatus();
  }
  function zeichneStatus() {
    const el = $("#lv-status");
    if (!el) return;
    el.className = "lv-status";
    if (statusArbeit) { el.classList.add("arbeit"); el.textContent = statusArbeit; return; }
    if (V.modus === "teil") {
      const t = S.teile.find((q) => q.id === V.teilId);
      el.classList.add("modus");
      el.innerHTML = `<span><b>Teil „${esc(t ? t.name : "")}“:</b> klick im Bild auf alle Stücke, die dazugehören (z. B. linker und rechter Spiegel). Nochmal klicken = abwählen. Gewählt: ${t ? teilAnzahl(t) : 0}</span>${klein("modusAus", "Fertig", "Auswahl beenden")}`;
      return;
    }
    if (V.modus === "naht") {
      const schritte = ["Teil A: <b>Punkt 1</b> auf die Kante klicken (z. B. oberes Ende der Tür-Hinterkante)",
        "Teil A: <b>Punkt 2</b> auf dieselbe Kante klicken (unteres Ende)",
        "Teil B: <b>Punkt 1</b> an die Stelle, die am Auto an Punkt 1 von Teil A stößt",
        "Teil B: <b>Punkt 2</b> an die Stelle, die an Punkt 2 von Teil A stößt"];
      el.classList.add("modus");
      el.innerHTML = `<span>${schritte[V.nahtPkte.length] || ""}</span>${klein("modusAus", "Abbrechen", "Nahtstelle nicht anlegen")}`;
      return;
    }
    const e = S.ebenen.find((q) => q.id === V.sel);
    let t = "Bild ziehen = verschieben · Mausrad = zoomen · Dateien (.psd, .tga, .json) kannst du einfach hier hineinziehen";
    if (e && e.typ === "verlauf") t = "Verlauf: die Punkte <b>1</b> und <b>2</b> im Bild ziehen = Richtung und Länge des Übergangs";
    else if (e && e.typ !== "teil") t = "Ziehen = verschieben · rotes Quadrat = Größe · roter Punkt oben = drehen (mit Umschalt in 15°-Schritten)";
    el.innerHTML = `<span>${t}</span>`;
  }

  // Eigenschaften der gewählten Ebene
  const feld = (label, inhalt, hilfe = "", fid = "") => `<div class="lv-feld">${label ? `<label ${fid ? `for="${fid}"` : ""}>${label}</label>` : ""}${inhalt}${hilfe ? `<small>${hilfe}</small>` : ""}</div>`;
  const farbFeld = (f, wert, label, hilfe) => feld(label, `<input type="color" class="lv-farbe" data-f="${f}" value="${wert}">`, hilfe);
  const regler = (f, wert, min, max, schritt, label, hilfe, einheit = "") => feld(`${label}<span class="lv-wert" data-wert-von="${f}">${wert}${einheit}</span>`, `<input type="range" class="lv-r" data-f="${f}" data-num="1" data-einheit="${einheit}" min="${min}" max="${max}" step="${schritt}" value="${wert}">`, hilfe);
  function teilOptionen(wert) {
    return `<select class="tm-select" data-f="nurTeil"><option value="">Ganzes Auto</option>${S.teile.map((t) => `<option value="${t.id}" ${t.id === wert ? "selected" : ""}>nur ${esc(t.name)}</option>`).join("")}</select>`;
  }
  function zeichneEig() {
    const el = $("#lv-eig");
    if (!el) return;
    const e = S.ebenen.find((q) => q.id === V.sel);
    if (!e) { el.innerHTML = `<h5>Eigenschaften</h5><p class="lv-klein">Links eine Ebene anklicken oder eine neue anlegen. Hier stellst du dann Farbe, Größe und Oberfläche ein.</p>`; return; }
    let h = `<h5>Eigenschaften</h5>` + feld("Name", `<input class="tm-input" data-f="name" maxlength="40" value="${esc(e.name)}">`);
    if (e.typ === "verlauf") {
      h += `<div class="lv-feld"><label>Farben</label><div class="lv-reihe">${e.farben.map((c, i) => `<input type="color" class="lv-farbe" data-f="farben.${i}" value="${c}" title="Farbe ${i + 1}">`).join("")}
          ${e.farben.length < 3 ? klein("farbeDazu", "+ 3. Farbe", "dritte Farbe in der Mitte") : klein("farbeWeg", "− 3. Farbe", "dritte Farbe entfernen")}</div>
          <small>Farbe 1 liegt bei Punkt 1, die letzte bei Punkt 2</small></div>`;
      h += feld("", `<label class="tm-switch"><input type="checkbox" data-f="ende" ${e.ende ? "checked" : ""}><span class="s"></span>Letzte Farbe durchsichtig</label>`, "Verlauf läuft ins Darunterliegende aus");
      h += feld("Art", wahl("art", [["linear", "Gerade"], ["rund", "Rund"]], e.art), "Gerade = von Punkt 1 zu Punkt 2 · Rund = Kreis um Punkt 1");
      h += feld("Übergang", wahl("stil", [["glatt", "Glatt"], ["punkte", "Punkte"], ["pixel", "Pixel"]], e.stil), "Glatt = weich · Punkte = Rasterpunkte · Pixel = Pixel-Muster");
      h += regler("haerte", e.haerte, 0, 100, 1, "Härte", "0 = sehr weicher Übergang · 100 = harte Kante", " %");
      if (e.stil !== "glatt") h += regler("raster", e.raster, 4, 120, 1, "Größe Punkte/Pixel", "", " px");
    } else if (e.typ === "form") {
      h += feld("Form", wahl("art", [["rechteck", "Rechteck"], ["streifen", "Streifen"], ["kreis", "Kreis / Oval"]], e.art));
      h += farbFeld("farbe", e.farbe, "Farbe");
      h += regler("b", e.b, 2, S.groesse * 1.5, 1, "Breite", "", " px") + regler("h", e.h, 2, S.groesse, 1, "Höhe", "", " px");
      if (e.art === "streifen") h += regler("anzahl", e.anzahl, 1, 12, 1, "Anzahl Streifen", "") + regler("luecke", e.luecke, 0, 200, 1, "Abstand", "", " px");
      h += regler("dreh", e.dreh, -180, 180, 1, "Drehung", "", "°") + regler("weich", e.weich, 0, 80, 1, "Weiche Kante", "0 = scharf", " px");
    } else if (e.typ === "logo") {
      h += feld("Bild", klein("logoTausch", "Anderes Bild wählen", "Bild austauschen"));
      h += regler("skala", e.skala, 0.02, 6, 0.01, "Größe", "", "×") + regler("dreh", e.dreh, -180, 180, 1, "Drehung", "", "°");
      h += feld("", `<label class="tm-switch"><input type="checkbox" data-f="spiegel" ${e.spiegel ? "checked" : ""}><span class="s"></span>Spiegeln</label>`, "z. B. für die andere Autoseite");
      h += feld("", `<label class="tm-switch"><input type="checkbox" data-f="faerben" ${e.faerben ? "checked" : ""}><span class="s"></span>Einfarbig einfärben</label>`, "ganzes Logo in einer Farbe");
      if (e.faerben) h += farbFeld("farbe", e.farbe, "Farbe Logo");
    } else if (e.typ === "text") {
      h += feld("Text", `<textarea class="tm-input" data-f="text" rows="2" maxlength="80">${esc(e.text)}</textarea>`, "Enter = neue Zeile");
      h += feld("Schrift", `<select class="tm-select" data-f="schrift">${SCHRIFTEN.map((s) => `<option ${s[0] === e.schrift ? "selected" : ""}>${s[0]}</option>`).join("")}</select>`);
      h += farbFeld("farbe", e.farbe, "Farbe") + regler("groesse", e.groesse, 8, Math.round(S.groesse * 0.4), 1, "Größe", "", " px");
      h += regler("rand", e.rand, 0, 40, 1, "Rand", "0 = kein Rand", " px");
      if (e.rand > 0) h += farbFeld("randFarbe", e.randFarbe, "Farbe Rand");
      h += regler("dreh", e.dreh, -180, 180, 1, "Drehung", "", "°");
    } else if (e.typ === "teil") {
      const t = S.teile.find((q) => q.id === e.teil);
      h += `<p class="lv-klein" style="margin-bottom:12px">Färbt das Teil „${esc(t ? t.name : "?")}“ komplett. Welche Stücke dazugehören, stellst du unten bei <b>Teile</b> ein.</p>`;
      h += farbFeld("farbe", e.farbe, "Farbe");
    }
    h += regler("deck", e.deck, 0, 100, 1, "Deckkraft", "100 = voll · 0 = unsichtbar", " %");
    h += feld("Oberfläche", finishSelect("finish", e.finish), "Matt, Metallic, Chrom … wird als eigene Datei (car_spec) gespeichert");
    if (e.typ !== "teil") {
      h += feld("Wo?", teilOptionen(e.nurTeil), S.teile.length ? "nur auf einem Teil malen (z. B. nur Dach)" : "Teile legst du unten bei „Teile“ an");
      h += feld("", `<label class="tm-switch"><input type="checkbox" data-f="durch" ${e.durch ? "checked" : ""} ${S.nahte.length ? "" : "disabled"}><span class="s"></span>Über Nahtstellen durchgehend</label>`,
        S.nahte.length ? "läuft automatisch auf verbundene Teile weiter (z. B. Tür → Kotflügel)" : "geht, sobald du unten eine Nahtstelle angelegt hast");
    }
    el.innerHTML = h;
  }
  // nur Zahlen nachführen (beim Ziehen im Bild), ohne das Feld neu zu bauen
  function zeichneEigWerte() {
    const e = S.ebenen.find((q) => q.id === V.sel), el = $("#lv-eig");
    if (!e || !el) return;
    el.querySelectorAll("input[data-num]").forEach((inp) => {
      const f = inp.dataset.f;
      if (e[f] === undefined) return;
      inp.value = e[f];
      const w = el.querySelector(`[data-wert-von="${f}"]`);
      if (w) w.textContent = e[f] + (inp.dataset.einheit || "");
    });
  }
  function zeichneTeile() {
    const el = $("#lv-teile");
    if (!el) return;
    let h = `<h5>Teile (Spiegel, Flaps, Scheibe …)</h5>`;
    if (!ISL) { el.innerHTML = h + `<p class="lv-klein">Erst oben eine <b>Vorlage laden</b> – daraus erkennt das Tool die einzelnen Teile.</p>`; return; }
    h += `<p class="hint">Teil anlegen, im Bild alle Stücke anklicken (z. B. linker und rechter Spiegel), dann Farbe wählen. Gespeichert wird das pro Vorlage in deinem Browser – beim nächsten Mal sind die Teile schon da.</p>
      <div class="lv-reihe" style="margin-bottom:12px">
        <select class="tm-select" id="lv-teilname" style="width:auto">${TEIL_NAMEN.map((n) => `<option>${n}</option>`).join("")}<option value="">Eigener Name …</option></select>
        <input class="tm-input" id="lv-teilname2" maxlength="30" placeholder="eigener Name" style="width:150px;display:none">
        ${knopf("teilNeu", "Teil anlegen", "danach im Bild anklicken")}
      </div>`;
    h += S.teile.length ? S.teile.map((t) => {
      const e = S.ebenen.find((q) => q.typ === "teil" && q.teil === t.id);
      const anz = teilAnzahl(t);
      return `<div class="lv-zeile">
        <span class="nm">${esc(t.name)}<small>${anz} ${anz === 1 ? "Stück" : "Stücke"}</small></span>
        <input type="color" class="lv-farbe" data-teilfarbe="${t.id}" value="${e ? e.farbe : "#111111"}" title="Farbe für dieses Teil">
        <span class="lv-klein" style="margin:0">${e ? "Farbe" : "noch keine Farbe"}</span>
        ${e ? `<span class="lv-klein" style="margin:0">Oberfläche</span><select class="tm-select" data-teilfinish="${t.id}">${FINISH.map(([k, n]) => `<option value="${k}" ${k === e.finish ? "selected" : ""}>${n}</option>`).join("")}</select>` : ""}
        ${klein("teilWaehlen", V.modus === "teil" && V.teilId === t.id ? "Fertig" : "Stücke wählen", "im Bild anklicken, welche Stücke dazugehören", `data-id="${t.id}"`)}
        ${e ? klein("teilFarbeWeg", "Farbe weg", "Farbe von diesem Teil entfernen", `data-id="${t.id}"`) : ""}
        ${klein("teilWeg", "Löschen", "Teil löschen", `data-id="${t.id}"`)}
      </div>`;
    }).join("") : `<p class="lv-klein">Noch keine Teile angelegt.</p>`;
    el.innerHTML = h;
  }
  function zeichneNahte() {
    const el = $("#lv-nahte");
    if (!el) return;
    let h = `<h5>Nahtstellen (Übergänge über Teile hinweg)</h5>`;
    if (!ISL) { el.innerHTML = h + `<p class="lv-klein">Erst oben eine <b>Vorlage laden</b>.</p>`; return; }
    h += `<div class="lv-erkl">${nahtBild()}<p>Am Auto stoßen z. B. <b>Tür</b> und <b>hinterer Kotflügel</b> aneinander, in der Vorlage liegen sie getrennt. Einmal pro Auto die gemeinsame Kante an beiden Teilen anklicken – <b>Punkt 1</b> und <b>Punkt 2</b> jeweils an derselben Stelle. Danach laufen Verläufe, Streifen, Logos und Text automatisch rüber. Mit <b>Test-Muster</b> siehst du, ob es passt.</p></div>
      <div class="lv-reihe" style="margin-bottom:10px">${knopf("nahtNeu", V.modus === "naht" ? "Abbrechen" : "Neue Nahtstelle", V.modus === "naht" ? "Nahtstelle nicht anlegen" : "4 Klicks: 2 an Teil A, 2 an Teil B", V.modus === "naht" ? "" : "red")}</div>`;
    h += S.nahte.length ? S.nahte.map((nt, i) => {
      const a = inselAn(nt.a[0][0], nt.a[0][1], true) || inselAn(nt.a[0][0], nt.a[0][1]), b = inselAn(nt.b[0][0], nt.b[0][1], true) || inselAn(nt.b[0][0], nt.b[0][1]);
      return `<div class="lv-zeile"><span class="nm">Nahtstelle ${i + 1}<small>Stück ${a || "?"} ↔ Stück ${b || "?"}${!a || !b ? " · passt nicht zur Vorlage" : ""}</small></span>
        ${klein("nahtZeigen", V.zeigeNaht === nt.id ? "Nicht mehr zeigen" : "Zeigen", "beide Teile im Bild hervorheben", `data-id="${nt.id}"`)}
        ${klein("nahtWeg", "Löschen", "Nahtstelle löschen", `data-id="${nt.id}"`)}</div>`;
    }).join("") : `<p class="lv-klein">Noch keine Nahtstellen.</p>`;
    el.innerHTML = h;
  }
  function zeichneSpeichern() {
    const el = $("#lv-speichern");
    if (!el) return;
    const nm = dateiNamen(), spec = nm.spec && specNoetig();
    const kannOrdner = !!window.showDirectoryPicker;
    const ziel = S.art === "auto" ? "Dokumente › iRacing › paint › [Auto-Ordner]" : "Dokumente › iRacing › paint (für alle Autos) oder in den Ordner eines Autos";
    el.innerHTML = `<h5>Für iRacing speichern</h5>
      <div class="lv-speichern-g">
        <div>
          <div class="lv-klein" style="margin:0">Diese Dateien werden gespeichert:</div>
          <div class="lv-dateien"><span class="lv-datei">${esc(nm.haupt)}</span>${spec ? `<span class="lv-datei">${esc(nm.spec)}</span>` : ""}</div>
          ${kundeOk() ? "" : `<p class="lv-klein" style="color:#ffb3b9;margin:0 0 10px">Oben bei „Start“ fehlt noch deine Kunden-ID.</p>`}
          <div class="lv-knoepfe">
            ${kannOrdner ? knopf("ordner", ORDNER ? "Ordner: " + esc(ORDNER.name) : "Ordner wählen", ORDNER ? "anderen Ordner wählen" : "einmalig: " + ziel) : ""}
            ${knopf("fuerIracing", "Für iRacing speichern", ORDNER ? "schreibt direkt in den Ordner" : kannOrdner ? "ohne Ordner: landet im Download-Ordner" : "landet im Download-Ordner", "red")}
            ${knopf("standSpeichern", "Stand speichern", "zum Weitermachen – als Datei auf deinem PC")}
          </div>
        </div>
        <ul class="lv-hinweise">
          <li>Ziel-Ordner: <b>${ziel}</b>${kannOrdner ? "" : " – dein Browser kann keine Ordner wählen, die Datei landet in Downloads und du verschiebst sie dorthin"}.</li>
          ${S.art === "auto" ? `<li>Liegt im Ordner noch die andere Datei (car_… bzw. car_num_…), lösch sie, damit iRacing die richtige nimmt.</li>` : ""}
          ${spec ? `<li><b>${esc(nm.spec)}</b> wird gespeichert, weil du eine Oberfläche (Matt, Metallic, Chrom …) benutzt. iRacing macht daraus beim Laden des Autos eine .mip – die brauchst du für Trading Paints.</li>` : nm.spec ? `<li>Keine Oberflächen-Datei nötig – alles ist „Standard von iRacing“.</li>` : ""}
          <li>Hast du bei Trading Paints für dieses Auto eine Lackierung aktiv, kann der Trading Paints Downloader deine Datei überschreiben.</li>
          <li>„Stand speichern“ speichert alles inklusive Bilder als .json-Datei. Auf dem Server wird nichts gespeichert.</li>
        </ul>
      </div>`;
  }

  /* ---------------- Ereignisse ---------------- */
  function ebeneVon(id) { return S.ebenen.find((e) => e.id === id); }
  function binden() {
    root.addEventListener("click", (ev) => {
      const t = ev.target.closest("[data-act],[data-wahl]");
      if (!t || !root.contains(t)) return;
      if (t.dataset.wahl) { wahlKlick(t); return; }
      const act = t.dataset.act, id = t.dataset.id;
      if (act === "an") { ev.stopPropagation(); return; }
      aktion(act, id, t);
    });
    root.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.act === "an") { const e = ebeneVon(t.dataset.id); if (e) { merken(); e.an = t.checked; zeichneEbenen(); planen(); zeichneSpeichern(); } return; }
      if (t.dataset.actChange === "linienEbene") { linienEbeneWechseln(t.value); return; }
      if (t.id === "lv-teilname") { const z = $("#lv-teilname2"); z.style.display = t.value ? "none" : ""; if (!t.value) z.focus(); return; }
      if (t.dataset.teilfinish) { const e = S.ebenen.find((q) => q.typ === "teil" && q.teil === t.dataset.teilfinish); if (e) { merken(); e.finish = t.value; planen(); zeichneSpeichern(); zeichneEig(); } return; }
      if (t.type === "file") return;
      eingabe(t, true);
    });
    root.addEventListener("input", (ev) => {
      const t = ev.target;
      if (t.id === "lv-kunde") { KUNDE = t.value.replace(/\D/g, "").slice(0, 9); if (t.value !== KUNDE) t.value = KUNDE; try { localStorage.setItem(LS_KUNDE, KUNDE); } catch (e) { /* */ } zeichneSpeichern(); return; }
      if (t.id === "lv-name") { merken("name"); S.name = t.value; return; }
      if (t.dataset.teilfarbe) { teilFarbe(t.dataset.teilfarbe, t.value); return; }
      if (t.type === "range" || t.type === "color" || t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && t.type === "text")) eingabe(t, false);
    });
    const fi = (id, fn) => $(id).addEventListener("change", (ev) => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; if (f) fn(f); });
    fi("#lv-f-vorlage", vorlageLaden);
    fi("#lv-f-untergrund", untergrundLaden);
    fi("#lv-f-stand", standLaden);
    fi("#lv-f-logo", (f) => { if (LOGO_TAUSCH) logoTauschen(f); else logoDatei(f); });
    // Dateien ins Bild ziehen
    const lv = root.querySelector(".lv");
    lv.addEventListener("dragover", (ev) => { if (ev.dataTransfer && [...ev.dataTransfer.types].includes("Files")) { ev.preventDefault(); lv.classList.add("lv-drop"); } });
    lv.addEventListener("dragleave", (ev) => { if (!lv.contains(ev.relatedTarget)) lv.classList.remove("lv-drop"); });
    lv.addEventListener("drop", (ev) => {
      lv.classList.remove("lv-drop");
      const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (!f) return;
      ev.preventDefault();
      const n = f.name.toLowerCase();
      if (n.endsWith(".psd")) vorlageLaden(f);
      else if (n.endsWith(".json")) standLaden(f);
      else if (/\.(tga|png|jpe?g|webp)$/.test(n)) untergrundLaden(f);
      else toast("Diese Datei kenne ich nicht (.psd, .tga, .png oder .json)");
    });
    zeigerBinden();
    ro = new ResizeObserver(() => { if (!aktiv()) return; if (!V.eingepasst) einpassen(); else zeigen(); });
    ro.observe(root.querySelector(".lv-view"));
    if (!globalGebunden) {
      globalGebunden = true;
      window.addEventListener("keydown", (ev) => {
        if (!aktiv()) return;
        const tag = (ev.target.tagName || "").toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        const k = ev.key.toLowerCase();
        if ((ev.ctrlKey || ev.metaKey) && k === "z" && !ev.shiftKey) { ev.preventDefault(); zurueck(false); }
        else if ((ev.ctrlKey || ev.metaKey) && (k === "y" || (k === "z" && ev.shiftKey))) { ev.preventDefault(); zurueck(true); }
        else if (k === "escape" && V.modus) { modusAus(); }
        else if ((k === "delete") && V.sel) { aktion("weg", V.sel); }
      });
      window.addEventListener("beforeunload", (ev) => { if (aktiv() && V.dirty) { ev.preventDefault(); ev.returnValue = ""; } });
    }
  }
  let LOGO_TAUSCH = null;
  async function logoTauschen(file) {
    const e = ebeneVon(LOGO_TAUSCH);
    LOGO_TAUSCH = null;
    if (!e) return;
    try {
      const url = await leseDatei(file, "url"), im = await bildAusUrl(url), id = assetNeu(url);
      A[id].img = im;
      merken();
      const alt = A[e.bild] && A[e.bild].img;
      if (alt) e.skala = Math.round(e.skala * Math.max(alt.width, alt.height) / Math.max(im.width, im.height) * 1000) / 1000;
      e.bild = id;
      e.name = dateiName(file.name.replace(/\.[^.]+$/, "")) || e.name;
      zeichneEbenen(); zeichneEig(); planen();
    } catch (er) { toast(er.message); }
  }
  function wahlKlick(t) {
    const f = t.dataset.wahl, w = t.dataset.wert;
    if (t.dataset.s) {
      if (S[f] === w) return;
      merken(); S[f] = w;
      $("#lv-art").innerHTML = wahl("art", [["auto", "Auto"], ["helm", "Helm"], ["anzug", "Anzug"]], S.art, 'data-s="1"');
      $("#lv-nummer").innerHTML = wahl("nummer", [["iracing", "setzt iRacing"], ["eigen", "male ich selbst"]], S.nummer, 'data-s="1"');
      $("#lv-num-feld").style.display = S.art === "auto" ? "" : "none";
      zeichneSpeichern();
      return;
    }
    const e = ebeneVon(V.sel);
    if (!e || e[f] === w) return;
    merken(); e[f] = w;
    zeichneEig(); zeichneEbenen(); planen();
  }
  function eingabe(t, fertig) {
    if (t.dataset.g) {
      merken("grund-" + t.dataset.g);
      S.grund[t.dataset.g] = t.value;
      if (t.dataset.g === "finish") { zeichneSpeichern(); zeichneEbenen(); }
      planen();
      return;
    }
    const f = t.dataset.f;
    const e = ebeneVon(V.sel);
    if (!f || !e) return;
    let wert = t.type === "checkbox" ? t.checked : t.dataset.num ? zahl(t.value) : t.value;
    merken("eb-" + e.id + "-" + f);
    if (f.startsWith("farben.")) e.farben[Number(f.split(".")[1])] = wert;
    else e[f] = wert;
    if (f === "schrift") schrift(wert);
    if (t.dataset.num) { const w = $(`[data-wert-von="${f}"]`); if (w) w.textContent = wert + (t.dataset.einheit || ""); }
    if (f === "name" || f === "farbe" || f.startsWith("farben.")) zeichneEbenen();
    if (fertig && (f === "faerben" || f === "rand" || f === "finish" || f === "nurTeil" || f === "stil")) zeichneEig();
    if (f === "finish") zeichneSpeichern();
    if (t.type === "range" && e.typ === "verlauf" && !fertig) { V.schnell = e.id; clearTimeout(eingabe.t); eingabe.t = setTimeout(() => { V.schnell = null; planen(); }, 220); }
    planen();
  }
  function teilFarbe(teilId, farbe) {
    const t = S.teile.find((q) => q.id === teilId);
    if (!t) return;
    let e = S.ebenen.find((q) => q.typ === "teil" && q.teil === teilId);
    if (!e) { e = ebeneNeu("teil", { teil: teilId, name: t.name, farbe }); zeichneTeile(); return; }
    merken("teilfarbe-" + teilId);
    e.farbe = farbe;
    zeichneEbenen();
    if (V.sel === e.id) zeichneEig();
    planen();
  }
  function modusAus() {
    V.modus = null; V.teilId = null; V.nahtPkte = [];
    zeichneTeile(); zeichneNahte(); zeichneStatus(); zeigen();
  }
  function aktion(act, id, t) {
    const e = id ? ebeneVon(id) : null;
    switch (act) {
      case "vorlage": $("#lv-f-vorlage").click(); break;
      case "untergrund": $("#lv-f-untergrund").click(); break;
      case "standLaden": $("#lv-f-stand").click(); break;
      case "untergrundWeg": merken(); S.untergrund = null; allesZeichnen(); planen(); break;
      case "neuVerlauf": ebeneNeu("verlauf"); break;
      case "neuForm": ebeneNeu("form"); break;
      case "neuText": ebeneNeu("text"); break;
      case "neuLogo": LOGO_TAUSCH = null; $("#lv-f-logo").click(); break;
      case "logoTausch": LOGO_TAUSCH = V.sel; $("#lv-f-logo").click(); break;
      case "sel": if (V.modus) modusAus(); V.sel = id; zeichneEbenen(); zeichneEig(); zeichneStatus(); zeigen(); break;
      case "hoch": case "runter": {
        const i = S.ebenen.indexOf(e), j = act === "hoch" ? i + 1 : i - 1;
        if (i < 0 || j < 0 || j >= S.ebenen.length) return;
        merken(); [S.ebenen[i], S.ebenen[j]] = [S.ebenen[j], S.ebenen[i]];
        zeichneEbenen(); planen(); break;
      }
      case "dup": {
        if (!e) return;
        merken();
        const k = JSON.parse(JSON.stringify(e));
        k.id = uid(); k.name = e.name + " (Kopie)";
        if (k.x !== undefined) { k.x += 30; k.y += 30; }
        if (k.typ === "teil") return;
        S.ebenen.splice(S.ebenen.indexOf(e) + 1, 0, k);
        V.sel = k.id;
        zeichneEbenen(); zeichneEig(); planen(); break;
      }
      case "weg":
        if (!e) return;
        merken(); S.ebenen = S.ebenen.filter((q) => q !== e);
        if (V.sel === e.id) V.sel = null;
        toast("Ebene gelöscht – mit „Rückgängig“ holst du sie zurück", true);
        zeichneEbenen(); zeichneEig(); zeichneTeile(); zeichneSpeichern(); zeichneStatus(); planen(); break;
      case "farbeDazu": { const v = ebeneVon(V.sel); if (!v) return; merken(); v.farben.splice(1, 0, "#ffffff"); zeichneEig(); zeichneEbenen(); planen(); break; }
      case "farbeWeg": { const v = ebeneVon(V.sel); if (!v || v.farben.length < 3) return; merken(); v.farben.splice(1, 1); zeichneEig(); zeichneEbenen(); planen(); break; }
      case "fit": einpassen(); break;
      case "zoomRein": zoomUm(1.25); break;
      case "zoomRaus": zoomUm(1 / 1.25); break;
      case "zoom100": zoomUm(1 / V.zoom); break;
      case "linien": V.linien = !V.linien; zeichneWerkzeug(); zeigen(); break;
      case "inseln": V.inseln = !V.inseln; zeichneWerkzeug(); zeigen(); break;
      case "test": V.test = !V.test; if (V.test) testOverlay(); zeichneWerkzeug(); zeigen(); break;
      case "undo": zurueck(false); break;
      case "redo": zurueck(true); break;
      case "modusAus": modusAus(); break;
      case "teilNeu": {
        const s = $("#lv-teilname"), name = (s.value || $("#lv-teilname2").value || "").trim();
        if (!name) { toast("Bitte einen Namen für das Teil eingeben"); $("#lv-teilname2").focus(); return; }
        merken();
        const tn = { id: uid(), name: name.slice(0, 30), pkte: [] };
        S.teile.push(tn);
        VER.teil++; profilSpeichern();
        V.modus = "teil"; V.teilId = tn.id; V.sel = null;
        zeichneTeile(); zeichneEig(); zeichneEbenen(); zeichneStatus(); zeigen();
        break;
      }
      case "teilWaehlen":
        if (V.modus === "teil" && V.teilId === id) { modusAus(); break; }
        V.modus = "teil"; V.teilId = id; V.nahtPkte = []; V.sel = null;
        zeichneTeile(); zeichneNahte(); zeichneEig(); zeichneEbenen(); zeichneStatus(); zeigen();
        $(".lv-view").scrollIntoView({ behavior: "smooth", block: "center" });
        break;
      case "teilFarbeWeg": {
        const tl = S.ebenen.find((q) => q.typ === "teil" && q.teil === id);
        if (!tl) return;
        merken(); S.ebenen = S.ebenen.filter((q) => q !== tl);
        if (V.sel === tl.id) V.sel = null;
        allesZeichnen(); planen(); break;
      }
      case "teilWeg": {
        merken();
        S.teile = S.teile.filter((q) => q.id !== id);
        S.ebenen = S.ebenen.filter((q) => !(q.typ === "teil" && q.teil === id));
        for (const q of S.ebenen) if (q.nurTeil === id) q.nurTeil = "";
        if (V.teilId === id) { V.modus = null; V.teilId = null; }
        VER.teil++; profilSpeichern();
        allesZeichnen(); planen(); break;
      }
      case "nahtNeu":
        if (V.modus === "naht") { modusAus(); break; }
        V.modus = "naht"; V.nahtPkte = []; V.teilId = null; V.sel = null;
        zeichneNahte(); zeichneTeile(); zeichneEig(); zeichneEbenen(); zeichneStatus(); zeigen();
        $(".lv-view").scrollIntoView({ behavior: "smooth", block: "center" });
        break;
      case "nahtWeg":
        merken(); S.nahte = S.nahte.filter((q) => q.id !== id);
        if (V.zeigeNaht === id) V.zeigeNaht = null;
        VER.naht++; GRAPH = null; profilSpeichern();
        if (V.test) testOverlay();
        if (!S.nahte.length) V.test = false;
        zeichneNahte(); zeichneWerkzeug(); zeichneEig(); planen(); break;
      case "nahtZeigen":
        V.zeigeNaht = V.zeigeNaht === id ? null : id;
        zeichneNahte(); zeigen(); break;
      case "ordner": ordnerWaehlen(); break;
      case "fuerIracing": fuerIracing(); break;
      case "standSpeichern": standSpeichern(); break;
    }
    if (["undo", "redo"].includes(act)) return;
    zeichneWerkzeugLeise();
  }
  // nur Rückgängig-Knöpfe aktualisieren
  function zeichneWerkzeugLeise() {
    const u = root && root.querySelector("[data-act=undo]"), r = root && root.querySelector("[data-act=redo]");
    if (u) u.disabled = !HIST.u.length;
    if (r) r.disabled = !HIST.r.length;
  }

  /* ---------------- Start ---------------- */
  async function mount(el, ctx) {
    C = ctx; root = el;
    css();
    try { KUNDE = (localStorage.getItem(LS_KUNDE) || "").replace(/\D/g, ""); } catch (e) { KUNDE = ""; }
    el.innerHTML = C.panelHead("livery", "Livery-Editor", '<span class="tm-badge grey">Speichert nur bei dir</span>') + grundHtml();
    cvs = root.querySelector("#lv-cv");
    vctx = cvs.getContext("2d");
    V.eingepasst = false;
    binden();
    allesZeichnen();
    planen();
    requestAnimationFrame(() => { einpassen(); planen(); });
    if (!ORDNER && window.showDirectoryPicker) {
      try { const h = await IDB.get("ordner"); if (h && h.kind === "directory") { ORDNER = h; zeichneSpeichern(); } } catch (e) { /* */ }
    }
    // gelegentlich Undo-Knöpfe nachführen (z. B. nach Ziehen im Bild)
    const t = setInterval(() => { if (!aktiv()) { clearInterval(t); if (ro) ro.disconnect(); return; } zeichneWerkzeugLeise(); }, 700);
  }

  window.F2FLivery = { mount, _test: { tgaLesen, tgaSchreiben, stand: () => S, isl: () => ISL, ansicht: () => V, rendern, erg: () => ERG } };
})();
