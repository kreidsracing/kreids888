/* ===========================================================
   TEAM-BEREICH  Flag to Flag Motorsport
   - öffentliche Teamseite (Vorstellung + Login)
   - Dashboard nach Discord-Login (Menü links, Bereiche, Tools, Admin)
   Spricht mit dem Worker "kreids888-team" unter /api/team
   =========================================================== */
(function () {
  const API = "/api/team";
  const IMG = "/team/bilder/";
  const view = document.getElementById("tm-view");
  const userBox = document.getElementById("tm-user");
  const barNav = document.getElementById("tm-bar-nav");

  // Discord-Einladung für Bewerber – leer = Knopf wird nicht angezeigt
  const JOIN_URL = "https://discord.gg/HFurqDE4q5";

  const I = (d, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? "currentColor" : "none"}" stroke="${fill ? "none" : "currentColor"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    home: I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    news: I('<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 13h5M8 16h3"/>'),
    calendar: I('<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2"/>'),
    clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    flag: I('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
    wrench: I('<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8-1.3-1.3a4 4 0 0 0-5-5L14 2z"/><path d="M3 21l6-6"/>'),
    file: I('<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'),
    helmet: I('<path d="M4 15a8 8 0 0 1 16-2v4H9a5 5 0 0 1-5-2z"/><path d="M12 13h8M4 15v3h16"/>'),
    trophy: I('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'),
    activity: I('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),
    people: I('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16 14.2c2.9.2 5 2.6 5 5.8"/>'),
    heart: I('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
    target: I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
    brush: I('<path d="M20 3 9.5 13.5M14 4l6 6"/><path d="M9.5 13.5c-2.5-.5-4.5 1-5 3.5-.3 1.6-1 2.5-2 3 3 .8 6.5.3 8-1.5 1.3-1.6 1-3.8-1-5z"/>'),
    gear: I('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
    ai: I('<rect x="5" y="7" width="14" height="12" rx="2"/><path d="M12 7V4M9 12h.01M15 12h.01M9.5 16h5M2 12v3M22 12v3"/>'),
    image: I('<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>'),
    insta: I('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>'),
    car: I('<path d="M3 15l2-5a3 3 0 0 1 2.8-2h8.4A3 3 0 0 1 19 10l2 5v3H3z"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/>'),
    pin: I('<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>'),
    lock: I('<rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    trainer: I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
    trackguide: I('<path d="M7 21l3-18M17 21l-3-18"/><path d="M6.2 14.5h11.6" stroke-width="3"/>'),   // NEU (19.12.2026): Straße mit Linie
    clipper: I('<rect x="3" y="6" width="13" height="12" rx="1"/><path d="M16 10l5-3v10l-5-3z"/>'),
    garage61: I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6M12 2v3"/>'),
    admin: I('<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M9 12l2 2 4-4"/>'),
    logout: I('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>'),
    discord: I('<path d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.5 0L8.6 3a19.6 19.6 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18a19.8 19.8 0 0 0 6 3l1.3-2a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 12.2 0l.5.4c-.7.4-1.3.7-2 1l1.3 2a19.7 19.7 0 0 0 6-3c.5-5.1-.8-9.6-3.6-13.6zM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.5 8 10.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4z"/>', true),
    arrow: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    link: I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    ext: I('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    eye: I('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    stint: I('<path d="M4 4h16v16H4z"/><path d="M4 9h16M9 9v11M14 13h3M14 16h3"/><path d="M6.5 6.5h.01"/>'),
    gauge: I('<path d="M3.5 18a9 9 0 1 1 17 0"/><path d="M12 15l4.5-5.5"/><circle cx="12" cy="15" r="1.4" fill="currentColor"/>'),
    // NEU (18.12.2026): Suche oben, „Mehr“ in der Handy-Leiste, Hinweis-Symbol bei „Das musst du tun“
    search: I('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    mehr: I('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
    warn: I('<path d="M12 7v6M12 17h.01"/>'),
  };

  // Bereiche im Dashboard (alle Teammitglieder) – vorerst Platzhalter
  const SECTIONS = [
    { id: "news",   label: "Team News",     icon: "news" },
    { id: "fahrer", label: "Mein Profil", icon: "helmet" },
    { id: "rennbilder", label: "Rennbilder", icon: "image" },   // NEU (02.12.2026)
  ];

  // Tools – sichtbar je nach Rolle (Admin vergibt)
  const PANELS = {
    trainer:  { title: "Team-Trainer", desc: "Live-Coach, Setup-Berater und Streckenvergleich – direkt im Dashboard.", live: true },
    garage61: { title: "Garage 61", desc: "Team-Bestenliste und Bestzeit-Posts direkt in Discord.", live: true },
    links:    { title: "Links", desc: "Wichtige Links fürs Team.", live: true },
    stint:    { title: "Stintplaner", desc: "Stints, Sprit und Fahrer für Endurance-Rennen planen.", live: true },
  };
  const SESSION = { 1: "Training", 2: "Quali", 3: "Rennen" };

  let ME = null;

  /* ---------------- Helfer ---------------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hex = (n) => n ? "#" + n.toString(16).padStart(6, "0") : "";
  const fmtLap = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return (m ? m + ":" + (r < 10 ? "0" : "") : "") + r.toFixed(3); };
  const fmtDate = (iso) => { if (!iso) return "–"; const d = new Date(iso); return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) + " · " + d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); };
  const isRecent = (iso) => iso && Date.now() - Date.parse(iso) < 2 * 864e5;
  // MAIN_IN: Unterbereich einer Seite mit Reitern (Inhalte, Auswertung) – die bisherigen Seiten zeichnen dann dort hinein
  let MAIN_IN = null;
  const main = () => (MAIN_IN && document.body.contains(MAIN_IN) && MAIN_IN) || document.getElementById("td-main") || view;

  async function api(path, opts = {}) {
    const r = await fetch(API + path, {
      credentials: "same-origin",
      headers: opts.body ? { "Content-Type": "application/json" } : {},
      ...opts,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    let data = {};
    try { data = await r.json(); } catch (e) { /* leer */ }
    if (!r.ok) throw new Error(data.error || "Fehler " + r.status);
    return data;
  }

  let toastT;
  function toast(msg, ok) {
    const t = document.getElementById("tm-toast");
    t.textContent = msg;
    t.className = "tm-toast show" + (ok ? " ok" : "");
    clearTimeout(toastT);
    toastT = setTimeout(() => (t.className = "tm-toast"), 3800);
  }

  /* ---------------- Discord-Vorschau (NEU 18.12.2026): jede Nachricht vorher sehen ----------------
     Zeigt Nachrichten so, wie sie in Discord ankommen – genau der Text, den der Worker schicken würde. */
  function dvMd(t, name) {
    const inline = (z) => z
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/\*([^*]+)\*/g, "<i>$1</i>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/&lt;@&amp;(\d+)&gt;/g, '<span class="dv-m">@Rolle</span>')
      .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="dv-m">@${esc((name && name(id)) || "Fahrer")}</span>`);
    return esc(String(t || "")).split("\n").map(z => /^### /.test(z) ? `<b class="dv-h">${inline(z.slice(4))}</b>`
      : /^&gt; ?/.test(z) ? `<span class="dv-q">${inline(z.replace(/^&gt; ?/, ""))}</span>` : inline(z)).join("<br>");
  }
  function dvNachricht(n, o = {}) {
    const b = (n && n.body) || {}, e = (b.embeds || [])[0] || null, md = (t) => dvMd(t, o.name);
    const bild = (u) => esc(String(u || "").replace(/^https:\/\/f2f-motorsport\.com\//, "/"));
    const zeit = (iso) => { const d = new Date(iso); if (isNaN(d)) return ""; const h = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); return d.toDateString() === new Date().toDateString() ? "Heute um " + h : d.toLocaleDateString("de-DE") + " " + h; };
    const jetzt = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const felder = e && (e.fields || []).length ? `<div class="dv-felder">${e.fields.map(f => `<div class="dv-f${f.inline ? "" : " voll"}">${f.name && f.name !== "\u200B" ? `<b>${md(f.name)}</b>` : ""}<div>${md(f.value)}</div></div>`).join("")}</div>` : "";
    const fuss = e && (e.footer || e.timestamp) ? `<div class="dv-fuss">${esc(e.footer ? e.footer.text : "")}${e.footer && e.timestamp ? " • " : ""}${e.timestamp ? zeit(e.timestamp) : ""}</div>` : "";
    return `<div class="dv-msg"><img class="dv-ava" src="/team/bilder/f2f-logo.webp" alt="">
      <div class="dv-main"><div class="dv-kopf"><b>F2F Bot</b><span class="dv-bot">BOT</span><time>Heute um ${jetzt}</time></div>
        ${b.content ? `<div class="dv-inhalt">${md(b.content)}</div>` : ""}
        ${e ? `<div class="dv-embed" style="--dc:#${Number(e.color == null ? 14750500 : e.color).toString(16).padStart(6, "0")}"><div class="dv-e-in">
          ${e.author ? `<div class="dv-autor">${e.author.icon_url ? `<img src="${bild(e.author.icon_url)}" alt="" onerror="this.remove()">` : ""}<span>${esc(e.author.name || "")}</span></div>` : ""}
          ${e.title ? `<div class="dv-titel">${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${md(e.title)}</a>` : md(e.title)}</div>` : ""}
          ${e.description ? `<div class="dv-text">${md(e.description)}</div>` : ""}
          ${felder}${e.image && e.image.url ? `<img class="dv-bild" src="${bild(e.image.url)}" alt="" onerror="this.remove()">` : ""}${fuss}</div>
          ${e.thumbnail && e.thumbnail.url ? `<img class="dv-thumb" src="${bild(e.thumbnail.url)}" alt="" onerror="this.remove()">` : ""}</div>` : ""}
      </div></div>`;
  }
  // o: { titel, text, nachrichten: [{ kanal, body, ueber }], knoepfe: [{ t, w, rot }], aktion(w), kanal(id) → Name, name(uid) → Name }
  // Antwort: der Wert des gedrückten Knopfs (null = abgebrochen). aktion läuft vorher; schlägt sie fehl, bleibt das Fenster offen.
  let dvOffen = null;
  function dvDialog(o) {
    if (dvOffen) dvOffen(null);
    return new Promise((fertig) => {
      const d = document.createElement("div");
      d.className = "dv-dlg";
      const n = o.nachrichten || [];
      d.innerHTML = `<div class="dv-dlg-in" role="dialog" aria-modal="true" aria-label="${esc(o.titel)}">
        <h4>${esc(o.titel)}</h4>${o.text ? `<p class="dv-dlg-txt">${o.text}</p>` : ""}
        ${n.map(x => `${x.ueber ? `<div class="dv-ueber">${esc(x.ueber)}</div>` : ""}<div class="dv-ziel">${o.kanal && x.kanal && o.kanal(x.kanal) ? "Kanal: # " + esc(o.kanal(x.kanal)) : "Nachricht in Discord"}</div>${dvNachricht(x, o)}`).join("")}
        <div class="dv-dlg-akt">${(o.knoepfe || []).map((k, i) => `<button type="button" class="tm-btn${k.rot ? " red" : ""}" data-k="${i}"><span>${esc(k.t)}</span></button>`).join("")}</div></div>`;
      document.body.appendChild(d);
      const zu = (w) => { d.remove(); document.removeEventListener("keydown", taste); if (dvOffen === schliessen) dvOffen = null; fertig(w); };
      const schliessen = (w) => zu(w);
      dvOffen = schliessen;
      const taste = (e) => { if (e.key === "Escape") zu(null); };
      document.addEventListener("keydown", taste);
      d.onclick = (e) => { if (e.target === d) zu(null); };
      const knoepfe = [...d.querySelectorAll("[data-k]")];
      knoepfe.forEach(b => b.onclick = async () => {
        const k = o.knoepfe[Number(b.dataset.k)], w = k.w === undefined ? null : k.w;
        if (w === null || !o.aktion) return zu(w);
        knoepfe.forEach(x => (x.disabled = true));
        try { await o.aktion(w); zu(w); }
        catch (x) { toast(x.message); knoepfe.forEach(y => (y.disabled = false)); }
      });
      const haupt = knoepfe.find(b => b.classList.contains("red")) || knoepfe[knoepfe.length - 1];
      if (haupt) haupt.focus();
    });
  }

  /* ---------------- Nutzung mitzählen (für Admin-Bereich „Nutzung") ---------------- */
  const NUTZ = { b: {}, neu: true, offen: false };
  function merke(id) {
    if (!ME || !ME.access || id === "nutzung" || id === "limits") return;
    NUTZ.b[id] = (NUTZ.b[id] || 0) + 1;
    NUTZ.offen = true;
  }
  function nutzungSenden() {
    if (!NUTZ.offen) return;
    const body = JSON.stringify({ b: NUTZ.b, neu: NUTZ.neu });
    NUTZ.b = {}; NUTZ.neu = false; NUTZ.offen = false;
    try {
      fetch(API + "/usage", { method: "POST", credentials: "same-origin", keepalive: true, headers: { "Content-Type": "application/json" }, body }).catch(() => {});
    } catch (e) { /* egal */ }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") nutzungSenden(); });
  window.addEventListener("pagehide", nutzungSenden);

  const btn = (label, cls = "", attrs = "") => `<button class="tm-btn ${cls}" ${attrs}><span>${label}</span></button>`;
  const chip = (r) => `<span class="tm-chip"><i style="${r.color ? "background:" + hex(r.color) : ""}"></i>${esc(r.name)}</span>`;
  const secHead = (kicker, title, icon) => `<div class="tp-h"><span class="tp-h-ic">${ICONS[icon]}</span><div><div class="tp-h-k">${esc(kicker)}</div><h3>${title}</h3></div></div>`;

  /* ---------------- Start ---------------- */
  let loginFehler = "";   // NEU (02.12.2026): merkt sich einen Login-Fehler für renderLoginDirekt
  async function init() {
    const err = new URLSearchParams(location.search).get("fehler");
    loginFehler = err || "";
    if (err) {
      toast({ abgebrochen: "Anmeldung abgebrochen.", sitzung: "Sitzung abgelaufen – bitte nochmal anmelden.", discord: "Discord hat die Anmeldung abgelehnt." }[err] || "Anmeldung fehlgeschlagen.");
      history.replaceState(null, "", location.pathname + location.hash);
    }
    try {
      ME = await api("/me");
    } catch (e) {
      ME = { loggedIn: false, offline: true };
    }
    renderUser();
    window.addEventListener("hashchange", render);
    render();
  }

  function renderUser() {
    if (!ME.loggedIn) {
      userBox.innerHTML = `<a class="tm-bar-login" href="${API}/login">${ICONS.discord}<span>Zum Teamdashboard</span></a>`;
      return;
    }
    userBox.innerHTML = `
      <div class="tm-me">
        <div class="tm-ava" style="background-image:url('${esc(ME.user.avatar)}')"></div>
        <div class="tm-me-txt">
          <div class="tm-me-name">${esc(ME.user.name)}</div>
          <div class="tm-me-sub">${ME.isAdmin ? "Admin" : ME.gast ? "Gastfahrer" : ME.access ? "Teammitglied" : "Gast"}</div>
        </div>
        <button class="tm-icon-btn" id="tm-logout" title="Abmelden" aria-label="Abmelden">${ICONS.logout}</button>
      </div>`;
    document.getElementById("tm-logout").onclick = async () => {
      await api("/logout", { method: "POST" }).catch(() => {});
      location.href = "/team/";
    };
  }

  function render() {
    if (window.F2FTrainer) window.F2FTrainer.unmount();
    if (window.F2FTrackguide) window.F2FTrackguide.unmount();
    const inside = ME.loggedIn && ME.access;
    barNav.hidden = true;   // GEÄNDERT (02.12.2026): alte öffentliche Teamseite wird nicht mehr gezeigt
    if (!inside) {   // NEU (18.12.2026): ohne Zugang keine Suche, keine Live-Anzeige, keine Handy-Leiste
      ["mb3", "tb3-search", "tb3-live"].forEach(i => { const el = document.getElementById(i); if (el) el.hidden = true; });
      return renderLoginDirekt();
    }
    try { sessionStorage.removeItem("f2f_login_versuch"); } catch (e) { /* egal */ }
    renderShell();
  }

  /* NEU (02.12.2026): Teambereich ohne Zwischenseite.
     Nicht angemeldet → direkt weiter zum Discord-Login (einmal pro Minute, damit es keine Schleife gibt).
     Klappt der Login nicht oder fehlt die Team-Rolle → schlichte Login-Karte. */
  function renderLoginDirekt() {
    let zuletzt = 0;
    try { zuletzt = +sessionStorage.getItem("f2f_login_versuch") || 0; } catch (e) { /* egal */ }
    if (!ME.loggedIn && !ME.offline && !loginFehler && Date.now() - zuletzt > 60000) {
      try { sessionStorage.setItem("f2f_login_versuch", String(Date.now())); } catch (e) { /* egal */ }
      view.innerHTML = `<div class="tm-box" style="max-width:460px;margin:60px auto;text-align:center"><div class="tm-loading"><span></span><span></span><span></span></div><p class="tm-muted" style="margin:14px 0 0">Weiter zum Discord Login …</p></div>`;
      location.replace(API + "/login");
      return;
    }
    const fehler = loginFehler ? `<p class="tp-login-sub" style="color:#ff8a8a">Der Login hat nicht geklappt. Versuch es bitte noch einmal.</p>` : "";
    const karte = (ME.loggedIn && !ME.access) || ME.offline ? loginCard() : `
      <div class="tp-login-h">${ICONS.discord}<b>Team Login</b></div>
      <p class="tp-login-sub">Nur für Teammitglieder. Melde dich mit deinem Discord-Konto an.</p>
      ${fehler}
      <a class="tp-login-btn" href="${API}/login">${ICONS.discord}<span>Mit Discord anmelden</span></a>`;
    view.innerHTML = `<div class="tm-box" style="max-width:460px;margin:60px auto">${karte}
      <p style="margin:18px 0 0;text-align:center"><a href="/" style="color:var(--steel)">Zur Startseite</a></p></div>`;
  }

  /* ================================================================
     ÖFFENTLICHE TEAMSEITE (wird seit 02.12.2026 nicht mehr angezeigt)
     ================================================================ */
  // Livery Show: Bilder nach team/bilder/liveries/ legen und hier eintragen
  const LIVERIES = [
    // { datei: "porsche-gt3r.webp", titel: "Porsche 911 GT3 R – Teamlivery" },
  ];

  const VALUES = [
    ["target", "Konstanz", "Sauber fahren, Runde für Runde – bis ins Ziel."],
    ["people", "Teamgeist", "Gemeinsam mehr erreichen, auf und neben der Strecke."],
    ["heart", "Leidenschaft", "Simracing ist unser Ding – mit vollem Einsatz."],
  ];
  const FEATURES = [
    ["trophy", "Team- & Endurance-Rennen", "Wir fahren aktiv Ligen und Endurance-Rennen in iRacing."],
    ["people", "Aktive Community", "Motivierte und hilfsbereite Teamkollegen."],
    ["brush", "Eigene Teamliveries", "Designs für das Team und für Einzelevents."],
    ["gear", "Struktur & Support", "Gemeinsam schneller werden."],
    ["calendar", "Flexible Einsätze", "Serien und Events – je nach Interesse und Zeit."],
    ["ai", "AI-Trainer", "Eigener KI-Coach für jedes Teammitglied."],
  ];

  function loginCard() {
    if (ME.offline) return `
      <div class="tp-login-h">${ICONS.discord}<b>Team Login</b></div>
      <p class="tp-login-sub">Der Login ist gerade nicht erreichbar. Versuch es gleich nochmal.</p>`;
    if (ME.loggedIn && !ME.access) return `
      <div class="tp-login-h">${ICONS.lock}<b>${ME.inServer ? "Kein Team-Zugang" : "Nicht auf dem Server"}</b></div>
      <p class="tp-login-sub">${ME.inServer
        ? "Du bist angemeldet, aber dir fehlt die Team-Rolle. Melde dich bei der Teamleitung, wenn du zu F2F Motorsport gehörst."
        : "Dein Discord-Konto ist nicht auf unserem Server. Tritt zuerst bei und melde dich dann erneut an."}</p>
      ${ME.roles && ME.roles.length ? `<div class="tm-roles">${ME.roles.map(chip).join("")}</div>` : ""}`;
    // für neue Fahrer: was sie bei uns erwartet
    const items = [["🏁", "Endurance-Rennen mit echtem Stintplan und Teamstrategie"], ["⏱️", "Telemetrie und Bestzeiten über Garage 61"], ["🎯", "Eigener KI-Trainer für schnellere Runden"], ["🎨", "Eigene Team-Liveries"], ["🤝", "Festes Team statt Zufallsgrid"]];
    return `
      <div class="tp-login-h">${ICONS.discord}<b>Team Login</b></div>
      <p class="tp-login-sub">Nur für Teammitglieder. Interner Bereich.</p>
      <a class="tp-login-btn" href="${API}/login">${ICONS.discord}<span>Mit Discord anmelden</span></a>
      <div class="tp-neu">
        <b class="tp-neu-h">Das erwartet dich:</b>
        <ul class="tp-neu-list">${items.map(([ic, t]) => `<li><span class="tp-neu-ic">${ic}</span><span>${t}</span></li>`).join("")}</ul>
        <button type="button" class="tp-neu-btn" data-scroll="tp-join">Jetzt bewerben und Platz sichern →</button>
      </div>`;
  }

  const ph = (w) => `<span class="sk" style="width:${w}"></span>`;

  function renderPublic() {
    const join = JOIN_URL
      ? `<a class="tm-btn red" href="${esc(JOIN_URL)}" target="_blank" rel="noopener"><span>${ICONS.discord} Zum Discord</span></a>`
      : `<p class="tm-muted">Schreib uns einfach auf Discord an – wir melden uns.</p>`;

    view.innerHTML = `
      <section class="tp-top">
        <div class="tp-hero">
          <div class="tp-hero-bg" style="background-image:url('${IMG}f2f-cars.webp')"></div>
          <div class="tp-hero-in">
            <img class="tp-motto" src="${IMG}f2f-motto.webp" alt="Konstanz bis ins Ziel" width="1200" height="462">
            <div class="tp-kicker"><i></i>Simracing <em>/</em> Team <em>/</em> Leidenschaft</div>
          </div>
        </div>
        <aside class="tp-login">${loginCard()}</aside>
      </section>

      <div class="tp-grid">
        <div class="tp-col">
          <section class="tp-next" id="tp-news">
            <div class="tp-next-bg" id="tp-news-bg" style="background-image:url('${IMG}f2f-cars.webp')"></div>
            <div class="tp-next-in">
              <div class="tp-label">${ICONS.news} Team News</div>
              <h4 id="tp-news-t">Neuigkeiten aus dem Team</h4>
              <div class="tp-next-sub" id="tp-news-d">Flag to Flag Motorsport</div>
              <a class="tp-pill" href="${API}/login">Mehr im Teambereich</a>
            </div>
          </section>

          <section class="tp-about" id="tp-team">
            <div class="tp-about-txt">
              <div class="tp-label">${ICONS.people} Über uns</div>
              <h4>Mehr als nur ein Rennteam.</h4>
              <p><b>Flag to Flag Motorsport</b> ist ein engagiertes, aktives Simracing-Team auf iRacing. Gegründet wurde F2F am <b>24. September 2026</b> von Teamchef <b>Stefan Kreid</b> – die Idee eines eigenen Rennteams geht damit in die zweite Runde, diesmal komplett eigenständig und getrennt von der Community Snail Pace Racing.</p>
              <p>Wir bleiben bewusst klein: <b>maximal 10 bis 12 Fahrer</b>, damit jeder seinen Platz im Team hat. Unser Fokus liegt klar auf <b>Gemeinschaft</b>, <b>Weiterentwicklung</b> und jeder Menge <b>Spaß</b> beim gemeinsamen Fahren.</p>
              <p>Natürlich wollen wir gewinnen – vor allem aber wollen wir jedes Rennen ins Ziel bringen. Nicht umsonst lautet unser Teammotto: <b class="r">Konstanz bis ins Ziel.</b></p>
            </div>
            <div class="tp-facts">
              <div><span>Gegründet</span><b>24.09.2026</b></div>
              <div><span>Teamchef</span><b>Stefan Kreid</b></div>
              <div><span>Kader</span><b>max. 10–12 Fahrer</b></div>
              <div><span>Fokus</span><b>Ligen · Endurance</b></div>
              <div><span>Klassen</span><b>GT3 · Prototypen</b></div>
              <div><span>Plattform</span><b>iRacing</b></div>
            </div>
            <div class="tp-values">${VALUES.map(([ic, t, d]) => `
              <div class="tp-value"><span>${ICONS[ic]}</span><b>${t}</b><small>${d}</small></div>`).join("")}
            </div>
          </section>
        </div>

        <aside class="tp-side">
          <div class="tp-widget" id="tp-best">
            <div class="tp-widget-h">${ICONS.trophy}<b>Aktuelle Bestzeiten</b></div>
            ${[0, 1, 2, 3].map(() => `<div class="tp-row"><div class="tp-row-m">${ph("70%")}${ph("45%")}</div><span class="tp-pos">–:––</span></div>`).join("")}
          </div>
          <div class="tp-widget" id="tp-events">
            <div class="tp-widget-h">${ICONS.calendar}<b>Nächste Events</b></div>
            ${[0, 1, 2].map(() => `<div class="tp-row"><span class="tp-date">--.--</span><div class="tp-row-m">${ph("65%")}${ph("40%")}</div></div>`).join("")}
          </div>
        </aside>
      </div>

      <section class="tp-sec" id="tp-fahrer">
        ${secHead("Line-up", "Das Raceteam", "helmet")}
        <div class="tp-drivers" id="tp-drivers">${[1, 2, 3, 4].map(n => `
          <div class="tp-driver">
            <div class="tp-driver-img">${ICONS.helmet}<span class="tp-nr">#--</span></div>
            <div class="tp-driver-b"><b>Fahrer ${n}</b><small>GT3 / Prototypen · iRacing</small></div>
          </div>`).join("")}
        </div>
      </section>

      <section class="tp-sec" id="tp-woche" hidden>
        <div class="tp-h wk-h">
          <img class="wk-logo" src="${IMG}f2f-logo.webp" alt="F2F Motorsport" width="48" height="48">
          <div><div class="tp-h-k" id="tp-woche-kw">Training</div><h3>Trainingswoche bei <span class="r">Flag to Flag Motorsport</span></h3></div>
          <span class="wk-motto">Konstanz bis ins Ziel.</span>
        </div>
        <div id="tp-woche-k"></div>
      </section>

      <section class="tp-sec" id="tp-event">
        ${secHead("Nächstes Event", "Wir sind am <span class=\"r\">Start</span>", "flag")}
        <div id="tp-event-box"><div class="tm-loading"><span></span><span></span><span></span></div></div>
      </section>

      <section class="tp-sec tp-recruit">
        <div>
          ${secHead("Fahrer gesucht", "Simracing-Team <span class=\"r\">sucht dich!</span>", "flag")}
          <p class="tp-recruit-lead">Aktive Fahrer sind willkommen. Du fährst gern Ligen oder Endurance und willst als Team schneller werden? Dann melde dich bei uns.</p>
          <ul class="tp-feats">${FEATURES.map(([ic, t, d]) => `<li><span>${ICONS[ic]}</span><div><b>${t}</b><small>${d}</small></div></li>`).join("")}</ul>
          ${join}
        </div>
        <img class="tp-poster" src="${IMG}f2f-recruiting.webp" alt="Simracing-Team sucht dich – Flag to Flag Motorsport" width="1400" height="788" loading="lazy">
      </section>

      <section class="tp-sec tp-join" id="tp-join">
        <div class="tp-join-txt">
          <div class="tp-h-k">Teammitglied werden</div>
          <h3>Bock auf <span class="r">Flag to Flag?</span></h3>
          <p>Du fährst gern Ligen oder Endurance, willst als Team schneller werden und suchst Leute, mit denen Simracing richtig Spaß macht? Dann komm auf unseren Discord und bewirb dich. Dort lernst du das Team kennen, fährst die ersten Trainings mit und wir schauen gemeinsam, ob es passt.</p>
          <ol class="tp-join-steps">
            <li><span>1</span><div><b>Discord beitreten</b><small>Ein Klick auf den Knopf genügt.</small></div></li>
            <li><span>2</span><div><b>Bewerben</b><small>Wer bist du, was fährst du, welches iRating, wie viel Zeit hast du?</small></div></li>
            <li><span>3</span><div><b>Probetraining</b><small>Ein paar Runden mit dem Team, damit wir uns kennenlernen.</small></div></li>
            <li><span>4</span><div><b>Mitfahren</b><small>Trainings, Setup-Abende und die ersten Rennen im F2F-Auto.</small></div></li>
          </ol>
        </div>
        <div class="tp-join-card">
          <img src="${IMG}f2f-logo.webp" alt="F2F Motorsport" width="96" height="96">
          <b>F2F Motorsport</b>
          <div class="tp-join-stats" id="tp-join-stats"><span><em id="tp-dc-all">…</em> Teammitglieder</span><span>noch <em id="tp-dc-on">…</em> Plätze frei</span></div>
          <a class="tp-join-btn" href="${JOIN_URL}" target="_blank" rel="noopener">${ICONS.discord}<span>Jetzt bewerben</span></a>
          <small>Plätze sind begrenzt: maximal 10 bis 12 Fahrer.</small>
        </div>
      </section>`;

    // Discord: Mitglieder / online
    fetch(API + "/public/discord").then(r => r.json()).then(d => {
      if (!d.ok) { const el = document.getElementById("tp-join-stats"); if (el) el.remove(); return; }
      const a = document.getElementById("tp-dc-on"), b = document.getElementById("tp-dc-all");
      if (a) a.textContent = Math.max(0, 12 - d.members); // freie Plätze (Kader max. 12)
      if (b) b.textContent = d.members;
    }).catch(() => {});

    // Neueste Team-News (nur Titel + Bild)
    fetch(API + "/public/news").then(r => r.json()).then(d => {
      const n = d.news;
      if (!n || !document.getElementById("tp-news-t")) return;
      document.getElementById("tp-news-t").textContent = n.title;
      document.getElementById("tp-news-d").textContent = new Date(n.created).toLocaleDateString("de-DE", { day: "2-digit", month: "long", year: "numeric" });
      if (n.image) document.getElementById("tp-news-bg").style.backgroundImage = "url('" + n.image.replace(/'/g, "%27") + "')";
    }).catch(() => {});

    // Aktuelle Bestzeiten (Team-Rekorde aus Garage 61)
    fetch(API + "/public/bestzeiten").then(r => r.json()).then(d => {
      const el = document.getElementById("tp-best");
      if (!el) return;
      const head = `<div class="tp-widget-h">${ICONS.trophy}<b>Teamrekorde</b>${d.ready && d.laps.length ? '<span class="tb-live">● live aus Garage 61</span>' : ""}</div>`;
      if (!d.ready || !d.laps.length) {
        el.innerHTML = head + `<div class="tp-widget-f">${d.ready ? "Noch keine Bestzeiten in den letzten 30 Tagen" : "Bestzeiten erscheinen, sobald Garage 61 die Rundenzeiten freischaltet"}</div>`;
        return;
      }
      const vor = (iso) => {
        const m = (Date.now() - Date.parse(iso)) / 60000;
        if (m < 60) return "vor " + Math.max(1, Math.round(m)) + " Min.";
        if (m < 24 * 60) return "vor " + Math.round(m / 60) + " Std.";
        const t = Math.round(m / 1440);
        return t === 1 ? "gestern" : "vor " + t + " Tagen";
      };
      const kurz = (n) => String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join("").toUpperCase();
      el.innerHTML = head + d.laps.map((l, i) => {
        const m = String(l.track || "").match(/^(.*?)\s*\((.*)\)$/);
        const name = m ? m[1] : l.track, variante = m ? m[2] : "";
        return `
        <div class="tb-row${i === 0 ? " neu" : ""}">
          <div class="tb-top"><b class="tb-track">${esc(name)}</b><span class="tb-lap">${fmtLap(l.time)}</span></div>
          ${variante ? `<div class="tb-var">${esc(variante)}</div>` : ""}
          <div class="tb-fahrer"><span class="tb-av">${esc(kurz(l.driver))}</span><span class="tb-name">${esc(l.driver)}</span>${isRecent(l.startTime) ? '<span class="tb-tag neu">NEU</span>' : ""}${l.bop ? '<span class="tb-tag bop">BOP</span>' : ""}<span class="tb-wann">${vor(l.startTime)}</span></div>
          <div class="tb-car">${esc(l.car)}</div>
        </div>`;
      }).join("");
    }).catch(() => {});

    // Nächste Events aus dem Rennkalender (F2F-Dashboard)
    fetch(API + "/public/kalender").then(r => r.json()).then(d => {
      const el = document.getElementById("tp-events");
      if (!el) return;
      const next = (d.entries || []).slice(0, 4);
      el.innerHTML = `<div class="tp-widget-h">${ICONS.calendar}<b>Nächste Events</b></div>` + (next.length ? next.map(e => `
        <div class="tp-row">
          <span class="tp-date">${e.date.slice(8, 10)}.${e.date.slice(5, 7)}.</span>
          <div class="tp-row-m"><b class="tp-b">${esc(e.title)}</b><small>${e.time ? esc(e.time) + " Uhr" : ""}${e.type ? " · " + esc(e.type) : ""}</small></div>
        </div>`).join("") : '<div class="tp-widget-f">Keine Termine eingetragen</div>');
    }).catch(() => {});

    // Trainingswoche (nur Team-Summen aus Garage 61)
    fetch(API + "/public/woche").then(r => r.json()).then(d => {
      const sec = document.getElementById("tp-woche");
      if (!sec || !d.ready || (!d.jetzt.laps && !d.vorher.laps)) return;
      document.getElementById("tp-woche-k").innerHTML = wocheKacheln(d, false);
      document.getElementById("tp-woche-kw").textContent = "Training · KW " + d.kwVorher;
      sec.hidden = false;
    }).catch(() => {});

    // nächstes Event aus dem Stintplaner
    fetch(API + "/public/stint").then(r => r.json()).then(d => {
      const el = document.getElementById("tp-event-box");
      if (!el) return;
      const e = d.event;
      if (!e) { el.innerHTML = `<div class="tpe tpe-leer"><b>Aktuell ist kein Event geplant.</b><span>Schau bald wieder rein.</span></div>`; return; }
      const pad = (n) => String(n).padStart(2, "0");
      const tag = (iso) => { const [y, m, t] = iso.split("-"); return t + "." + m + "." + y; };
      const wann = e.von ? (e.bis && e.bis !== e.von ? tag(e.von) + " bis " + tag(e.bis) : tag(e.von)) : new Date(e.start).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
      const zeit = (ms) => { const x = new Date(ms); return pad(x.getHours()) + ":" + pad(x.getMinutes()); };
      const laenge = e.mode === "runden" ? e.runden + " Runden" : (e.dauerMin % 60 ? Math.floor(e.dauerMin / 60) + " h " + (e.dauerMin % 60) + " min" : e.dauerMin / 60 + " Stunden");
      const farbe = (n) => /black|schwarz/i.test(n) ? "#3a3f4b" : /white|wei/i.test(n) ? "#e9ecf1" : /silver|silber/i.test(n) ? "#a7afba" : "#e11324";
      el.innerHTML = `<div class="tpe">
        <div class="tpe-main">
          <div class="tpe-k">${ICONS.flag}<span>${esc(e.track || "Strecke folgt")}</span></div>
          <h4>${esc(e.name)}</h4>
          <div class="tpe-facts"><span>${ICONS.calendar}${esc(wann)}</span><span>${ICONS.clock}${e.zeiten && e.zeiten.length ? "Startzeiten " + e.zeiten.join(", ") + " Uhr" : zeit(e.start) + " Uhr"}</span><span>${ICONS.flag}${laenge}</span></div>
          <div class="tpe-cd" id="tpe-cd"></div>
        </div>
      </div>`;
      const cd = document.getElementById("tpe-cd");
      const tick = () => {
        if (!document.body.contains(cd)) return clearInterval(ti);
        const rest = e.start - Date.now();
        if (rest <= 0) { cd.innerHTML = Date.now() < e.ende ? '<span class="tpe-live">● Läuft gerade</span>' : ""; return; }
        const t = Math.floor(rest / 864e5), h = Math.floor(rest / 36e5) % 24, m = Math.floor(rest / 6e4) % 60, sek = Math.floor(rest / 1e3) % 60;
        cd.innerHTML = [[t, "Tage"], [h, "Std"], [m, "Min"], [sek, "Sek"]].map(([v, l]) => `<div><b>${pad(v)}</b><small>${l}</small></div>`).join("");
      };
      const ti = setInterval(tick, 1000); tick();
    }).catch(() => { const el = document.getElementById("tp-event-box"); if (el) el.innerHTML = ""; });

    // freigegebene Fahrerprofile statt Platzhalter
    fetch(API + "/public/raceteam").then(r => r.json()).then(d => {
      const el = document.getElementById("tp-drivers");
      if (el && d.team && d.team.length) el.innerHTML = d.team.map(p => driverCard(p, p.name, p.avatar)).join("");
    }).catch(() => {});

    document.querySelectorAll(".tm-bar-nav [data-scroll], .tp-neu-btn[data-scroll]").forEach(b => {
      b.onclick = () => document.getElementById(b.dataset.scroll).scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  /* ================================================================
     DASHBOARD (nach Login)
     ================================================================ */
  /* ---------------- Events (Stintplaner) und Live: für die Zahlen im Menü, die Anzeige oben und die Startseite ---------------- */
  // GEÄNDERT (18.12.2026): Die Events stehen nicht mehr als Liste im Menü – sie kommen auf die Startseite und unter „Rennen“.
  let EVNAV = null, EVNAV_AT = 0, EVLIVE = null, liveT = null;
  const evEnde = (p) => Math.max(p.start, ...p.cars.map(c => c.start || p.start)) + (p.mode === "zeit" ? p.dauerMin * 60000 : 6 * 3600000);
  const meinAutoIn = (p) => p.cars.find(c => c.drivers.includes(ME.user.id));
  // kommende Events, bei denen ich in einem Auto bin und meine Verfügbarkeit noch fehlt
  function fehlendeAngaben() {
    const now = Date.now(), ich = ME.user.id;
    return (EVNAV || []).filter(p => evEnde(p) > now && meinAutoIn(p) && p.av && p.av[ich] === false).sort((a, b) => a.start - b.start);
  }
  // Zahlen im Menü (links und Handy-Leiste) und Live-Anzeige oben auffrischen
  function navZahlen() {
    if (!ME || !ME.user) return;
    const fehlt = fehlendeAngaben().length;
    const aktiv = (EVLIVE || []).filter(r => r.aktiv);
    document.querySelectorAll('[data-zahl="rennen"]').forEach(el => {
      el.textContent = fehlt || "";
      el.hidden = !fehlt;
      el.title = fehlt ? "Deine Verfügbarkeit fehlt bei " + fehlt + (fehlt === 1 ? " Event" : " Events") : "";
    });
    document.querySelectorAll('[data-zahl="live"]').forEach(el => {
      el.innerHTML = aktiv.length ? `<i></i>${aktiv.length}` : "";
      el.hidden = !aktiv.length;
      el.title = aktiv.length ? aktiv.length + " gerade live" : "";
    });
    liveOben(aktiv);
  }
  // Kopfleiste: „● 1 live · Tobi · Monza · Ansehen →“ (nur wenn jemand fährt)
  function liveOben(aktiv) {
    const el = document.getElementById("tb3-live");
    if (!el) return;
    const drin = ME && ME.loggedIn && ME.access && ME.panels && ME.panels.stint;
    if (!drin || !aktiv.length) { el.hidden = true; el.innerHTML = ""; return; }
    const r = [...aktiv].sort((a, b) => (b.team ? 1 : 0) - (a.team ? 1 : 0) || b.zuletzt - a.zuletzt)[0];
    el.href = "#spotting/" + encodeURIComponent(r.sub);
    el.innerHTML = `<i></i><b>${aktiv.length} live</b><span class="tb3-live-w">${esc([r.von, r.strecke].filter(Boolean).join(" · "))}</span><em>Ansehen →</em>`;
    el.title = "Live ansehen (Spotting)";
    el.hidden = false;
  }
  function ladeEvNav(force) {
    if (!ME || !ME.panels || !ME.panels.stint) return;
    if (!force && EVNAV && Date.now() - EVNAV_AT < 60000) return;
    EVNAV_AT = Date.now();
    api("/stint/list").then(d => {
      EVNAV = d.list || [];
      navZahlen();
    }).catch(() => {});
  }
  window.F2FEvNav = { refresh: () => ladeEvNav(true) };
  // wer gerade live ist (Spotting-Liste) – alle 2 Min.
  function ladeLive() {
    if (!ME || !ME.panels || !ME.panels.stint) return Promise.resolve([]);
    return api("/spotting/live").then(d => {
      EVLIVE = d.rennen || [];
      navZahlen();
      return EVLIVE;
    }).catch(() => EVLIVE || []);
  }
  function liveTakt() {
    clearInterval(liveT);
    ladeLive();
    liveT = setInterval(() => { if (document.visibilityState === "visible" && document.getElementById("td-main")) ladeLive().then(w => { if (document.getElementById("w-live")) zeichneLive(w); }); }, 120000);
  }

  // Admin-Kästen und in welchem Verwaltungs-Bereich sie stehen
  const ADMIN_TEILE = [["status", "Status"], ["zugang", "Zugang"], ["panels", "Panels"], ["g61", "Garage 61 → Discord"], ["woche", "Wochen-Post"], ["abw", "Abwesenheiten"], ["stint", "Stintplaner"], ["links", "Links"], ["erinn", "Renn-Erinnerungen"], ["limits", "Limit-Warnung"], ["ergebnisse", "Rennergebnisse"], ["spotlive", "Spotting · Live-Meldung"], ["spotting", "Spotting"]];
  const DISCORD_TEILE = ["g61", "woche", "erinn", "ergebnisse", "spotlive", "limits"];
  const VERW = [["discord-posts", "discord", "Discord-Posts"], ["team-zugang", "people", "Team & Zugang"], ["inhalte", "file", "Inhalte"], ["auswertung", "gauge", "Auswertung"]];
  const verwTabs = (aktiv) => `<div class="vw-tabs">${VERW.map(([k, , t]) => `<a href="#${k}" class="${k === aktiv ? "on" : ""}">${esc(t)}</a>`).join("")}</div>`;
  const verwKopf = (aktiv) => panelHead(VERW.find(v => v[0] === aktiv)[1], "Verwaltung", '<span class="tm-badge">Nur Admin</span>') + verwTabs(aktiv);
  const INHALTE = [["news", "News schreiben", () => renderNewsAdmin()], ["profile", "Fahrerprofile", () => renderProfilesAdmin()], ["kalender", "Rennkalender", () => renderKalenderAdmin()], ["liveries", "Liveries", () => renderLiveriesAdmin()]];
  const AUSWERTUNG = [["aktivitaet", "Discord-Aktivität", () => renderActivity()], ["nutzung", "Dashboard-Nutzung", () => renderNutzung()], ["limits", "Cloudflare-Limits", () => renderLimits()]];
  // Verwaltungs-Bereich mit Unterreitern: die bisherigen Seiten zeichnen unverändert in den Unterbereich
  function renderUnter(bereich, sub, liste) {
    const e = liste.find(x => x[0] === sub) || liste[0];
    main().innerHTML = verwKopf(bereich) + `<div class="vw-unter">${liste.map(([k, t]) => `<a href="#${bereich}/${k}" class="${k === e[0] ? "on" : ""}">${esc(t)}</a>`).join("")}</div><div id="vw-in"></div>`;
    MAIN_IN = document.getElementById("vw-in");
    return e[2]();
  }
  function renderVerw(bereich, fn) {
    main().innerHTML = verwKopf(bereich) + `<p class="vw-zurueck"><a href="#${bereich}">← zur Übersicht</a></p><div id="vw-in"></div>`;
    MAIN_IN = document.getElementById("vw-in");
    return fn();
  }
  // Admin-Kasten öffnen und hinscrollen (ohne neu zu laden, damit nichts Ungespeichertes verloren geht)
  function adminOeffnen(teil) {
    const el = document.getElementById("adm-" + teil);
    if (!el) return false;
    el.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    document.querySelectorAll("[data-admteil]").forEach(a => a.classList.toggle("on", a.dataset.admteil === teil));
    return true;
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("[data-admteil]");
    if (a && document.getElementById("adm") && adminOeffnen(a.dataset.admteil)) e.preventDefault();
  });

  // alte Adressen (Lesezeichen, Links in Discord-Posts) auf die neue Ordnung umleiten
  // (Objekte ohne Prototyp: #constructor, #__proto__, #toString liefern sonst Object-Methoden und die Seite bleibt leer)
  const ALT_ADR = Object.assign(Object.create(null), { aktivitaet: "auswertung/aktivitaet", nutzung: "auswertung/nutzung", limits: "auswertung/limits", "news-schreiben": "inhalte/news",
    fahrerprofile: "inhalte/profile", "kalender-admin": "inhalte/kalender", admin: "team-zugang", posts: "discord-posts/g61-posts", woche: "garage61/training",
    garage61: "garage61/rennen", "garage61/woche": "garage61/training", "garage61/fleiss": "garage61/training", "garage61/trips": "garage61/training", "garage61/board": "garage61/bestzeiten",
    trainer: "trainer/live", setup: "setup/berater", trackguide: "trackguide/video" });   // NEU (18.12.2026): Garage 61, Team-Trainer, Setup-Hilfe mit festen Reitern
  // für die Nutzungs-Statistik die bisherigen Namen weiterverwenden
  const MERKE_ALS = Object.assign(Object.create(null), { "inhalte/news": "news-schreiben", "inhalte/profile": "fahrerprofile", "inhalte/kalender": "kalender-admin", "auswertung/aktivitaet": "aktivitaet",
    "auswertung/nutzung": "nutzung", "auswertung/limits": "limits", "discord-posts/g61-posts": "posts" });

  /* ================================================================
     NEUER AUFBAU (18.12.2026): feste Bereiche im Menü (Name + wofür),
     Reiter oben im Bereich, Leiste unten am Handy, Suche oben
     ================================================================ */
  // Bereiche je nach Rolle/Panels. tabs: [Adresse, Name] – der erste Reiter ist das Ziel im Menü.
  function bereiche() {
    const P = ME.panels || {}, gast = !!ME.gast, admin = !!ME.isAdmin;
    const B = [];
    if (!gast) B.push({ k: "start", ic: "home", t: "Start", d: "Überblick und To-dos", tabs: [["", "Start"]] });
    const ren = [];
    if (P.stint) ren.push(["stint", "Events"]);
    if (!gast) ren.push(["abwesend", "Abwesenheiten"]);   // Gastfahrer: nur Events und Spotting
    if (ren.length) B.push({ k: "rennen", ic: "flag", t: "Rennen", d: ren.map(x => x[1]).join(" · "), tabs: ren, zahl: "rennen" });
    if (P.stint) B.push({ k: "live", ic: "eye", t: "Live", d: "Spotting · wer fährt", tabs: [["spotting", "Spotting"]], zahl: "live" });
    if (gast) return B;
    // NEU (18.12.2026): statt „Training“ drei eigene Punkte – Garage 61, Team-Trainer, Setup-Hilfe (je eine Reiterleiste oben)
    if (P.garage61) B.push({ k: "garage61", ic: "garage61", t: "Garage 61", d: "Rennen · Training · Bestzeiten",
      tabs: [["garage61/rennen", "Nächstes Rennen"], ["garage61/training", "Training"], ["garage61/bestzeiten", "Bestzeiten"], ["garage61/ratings", "iRating"]] });
    if (P.trainer) {
      B.push({ k: "trainer", ic: "trainer", t: "Team-Trainer", d: "Live-Coach · Streckenvergleich",
        tabs: [["trainer/live", "Live-Coach"], ["trainer/vergleich", "Streckenvergleich"], ["trainer/anleitung", "Anleitung"]] });
      B.push({ k: "setup", ic: "wrench", t: "Setup-Hilfe", d: "Berater · Optimizer · Vergleich",
        tabs: [["setup/berater", "Setup-Berater"], ["setup/optimizer", "Setup-Optimizer"], ["setup/vergleich", "Setup-Vergleich"], ["setup/anleitung", "Anleitung"]] });
      // NEU (19.12.2026): Trackguide – Video einer gefahrenen Runde mit den Brems- und Gaspunkten einer Garage-61-Runde
      B.push({ k: "trackguide", ic: "trackguide", t: "Trackguide", d: "Video mit Brems- und Gaspunkten",
        tabs: [["trackguide/video", "Video erstellen"], ["trackguide/anleitung", "Anleitung"]] });
    }
    const tm = SECTIONS.map(s => [s.id, s.label]);
    if (P.links) tm.push(["links", "Links"]);
    B.push({ k: "team", ic: "people", t: "Team", d: "News · Profil · Bilder", tabs: tm });
    if (admin) {
      B.push({ k: "verwaltung", ic: "admin", t: "Verwaltung", d: "Discord · Zugang · Inhalte", tabs: VERW.map(([k, , t]) => [k, t]), admin: true });
      B.push({ k: "kreids", ic: "insta", t: "Kreids", d: "Stream · Instagram", tabs: [["streamkalender", "Streamkalender"], ["instagram", "Instagram"]], admin: true });
    }
    return B;
  }
  // zu welchem Bereich gehört eine Adresse
  function gruppeVon(id) {
    const a = id.split("/")[0];
    if (!a) return "start";
    if (a === "stint" || a === "abwesend") return "rennen";
    if (a === "spotting") return "live";
    if (a === "garage61") return "garage61";
    if (a === "trainer") return "trainer";
    if (a === "setup") return "setup";
    if (a === "trackguide") return "trackguide";
    if (SECTIONS.some(s => s.id === a) || a === "links") return "team";
    if (VERW.some(v => v[0] === a)) return "verwaltung";
    if (a === "streamkalender" || a === "instagram") return "kreids";
    if (a === "mehr") return "mehr";
    return "start";
  }
  const tabAn = (id, h) => h === "" ? id === "" : id === h || id.startsWith(h + "/");
  const bereichHref = (b) => "#" + b.tabs[0][0];
  function navHtml(B, g) {
    let h = "", adminTitel = false;
    for (const b of B) {
      if (b.admin && !adminTitel) { h += '<div class="nv3-h">Nur Admin</div>'; adminTitel = true; }
      const on = b.k === g;
      h += `<a class="nv3-a${on ? " on" : ""}" href="${bereichHref(b)}"${on ? ' aria-current="page"' : ""}>`
        + `<span class="nv3-ic">${ICONS[b.ic] || ""}</span><span class="nv3-t"><b>${esc(b.t)}</b><small>${esc(b.d)}</small></span>`
        + (b.zahl ? `<span class="nv3-z ${b.zahl}" data-zahl="${b.zahl}" hidden></span>` : "") + `</a>`;
    }
    return h;
  }
  // Handy: Leiste unten – Start, Rennen, Live, Garage 61 und „Mehr“ (dort stehen alle Bereiche)
  function handyLeiste(B, g) {
    const el = document.getElementById("mb3");
    if (!el) return;
    const haupt = ["start", "rennen", "live", "garage61"];
    const rest = B.filter(b => !haupt.includes(b.k));
    let h = B.filter(b => haupt.includes(b.k)).map(b => `<a class="${b.k === g ? "on" : ""}" href="${bereichHref(b)}">${ICONS[b.ic]}<span>${esc(b.t)}</span>${b.zahl ? `<em class="nv3-z ${b.zahl}" data-zahl="${b.zahl}" hidden></em>` : ""}</a>`).join("");
    if (rest.length === 1) h += `<a class="${rest[0].k === g ? "on" : ""}" href="${bereichHref(rest[0])}">${ICONS[rest[0].ic]}<span>${esc(rest[0].t)}</span></a>`;
    else if (rest.length) h += `<a class="${!haupt.includes(g) ? "on" : ""}" href="#mehr">${ICONS.mehr}<span>Mehr</span></a>`;
    el.innerHTML = h;
    el.hidden = !h;
  }
  // „Mehr“: alle Bereiche untereinander (vor allem fürs Handy)
  function renderMehr() {
    main().innerHTML = panelHead("mehr", "Alle Bereiche") + `<nav class="nv3 nv3-mehr" aria-label="Alle Bereiche">${navHtml(bereiche(), "mehr")}</nav>`;
    navZahlen();
  }

  /* ---------------- Suche oben (Strg + K): Bereiche, Events, News ---------------- */
  let SUCH_NEWS = null;
  function sucheEinrichten() {
    const box = document.getElementById("tb3-search");
    if (!box || box.dataset.an) return;
    box.dataset.an = "1";
    box.hidden = false;
    box.innerHTML = `<label class="tb3-s">${ICONS.search}<input type="search" id="tb3-q" placeholder="Suchen: Event, Bereich, News …" aria-label="Im Teambereich suchen" autocomplete="off" spellcheck="false"><kbd title="Tastenkürzel zum Suchen">Strg K</kbd></label><div class="tb3-res" id="tb3-res" role="listbox" aria-label="Suchergebnisse" hidden></div>`;
    const q = document.getElementById("tb3-q"), res = document.getElementById("tb3-res");
    let treffer = [], wahl = 0;
    const eintraege = () => {
      const E = [];
      for (const b of bereiche()) {
        E.push({ t: b.t, d: b.d, h: bereichHref(b), ic: b.ic });
        if (b.tabs.length > 1) for (const [h, t] of b.tabs) E.push({ t, d: "Bereich " + b.t, h: "#" + h, ic: b.ic });
      }
      for (const p of EVNAV || []) E.push({ t: p.name, d: "Event · " + new Date(p.start).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) + (p.track ? " · " + p.track : ""), h: "#stint/" + p.id, ic: "calendar" });
      for (const n of SUCH_NEWS || []) E.push({ t: n.title, d: "News · " + fmtDay(n.created), h: "#news", ic: "news" });
      return E;
    };
    const schliessen = () => { res.hidden = true; q.value = ""; treffer = []; };
    const zeige = () => {
      const s = q.value.trim().toLowerCase();
      if (!s) { res.hidden = true; return; }
      const w = s.split(/\s+/), gesehen = new Set();
      treffer = eintraege().filter(e => { const x = (e.t + " " + e.d).toLowerCase(); return w.every(v => x.includes(v)); })
        .filter(e => { const k = e.h + "|" + e.t; if (gesehen.has(k)) return false; gesehen.add(k); return true; }).slice(0, 8);
      wahl = 0;
      res.innerHTML = treffer.length
        ? treffer.map((e, i) => `<a href="${esc(e.h)}" class="${i === wahl ? "on" : ""}" role="option">${ICONS[e.ic] || ""}<span><b>${esc(e.t)}</b><small>${esc(e.d)}</small></span></a>`).join("")
        : '<div class="tb3-leer">Nichts gefunden</div>';
      res.hidden = false;
    };
    q.addEventListener("input", zeige);
    q.addEventListener("focus", () => {
      if (!SUCH_NEWS && !ME.gast) api("/news").then(d => { SUCH_NEWS = d.news || []; if (q.value) zeige(); }).catch(() => { SUCH_NEWS = []; });
      if (q.value) zeige();
    });
    q.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!treffer.length) return;
        wahl = (wahl + (e.key === "ArrowDown" ? 1 : treffer.length - 1)) % treffer.length;
        res.querySelectorAll("a").forEach((a, i) => a.classList.toggle("on", i === wahl));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (treffer[wahl]) { location.hash = treffer[wahl].h; schliessen(); q.blur(); }
      } else if (e.key === "Escape") { schliessen(); q.blur(); }
    });
    res.addEventListener("click", (e) => { if (e.target.closest("a")) { schliessen(); q.blur(); } });
    document.addEventListener("click", (e) => { if (!box.contains(e.target)) res.hidden = true; });
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "k" || e.key === "K")) { e.preventDefault(); q.focus(); q.select(); }
    });
  }

  function renderShell() {
    let id = location.hash.replace("#", "");
    const neu = id.startsWith("admin/") ? (DISCORD_TEILE.includes(id.slice(6)) ? "discord-posts/" : "team-zugang/") + id.slice(6) : ALT_ADR[id];
    if (neu) { id = neu; history.replaceState(null, "", "#" + id); }
    const gast = !!ME.gast;   // 🎟 Gastfahrer (Verwaltung → Team & Zugang → Zugang → Gast-Rollen)
    if (gast && !(id === "stint" || id.startsWith("stint/") || id === "spotting" || id.startsWith("spotting/"))) { id = "stint"; history.replaceState(null, "", "#stint"); }
    MAIN_IN = null;
    const B = bereiche();
    const g = gruppeVon(id);
    const grp = B.find(b => b.k === g);

    view.innerHTML = `
      <div class="td td3">
        <aside class="td-side nv3-side">
          <nav class="nv3" aria-label="Team-Menü">${navHtml(B, g)}</nav>
        </aside>
        <div class="td-main" id="td-main"></div>
      </div>`;
    // Reiter oben, wenn der Bereich mehrere Seiten hat (Verwaltung hat eigene Reiter)
    if (grp && grp.tabs.length > 1 && g !== "verwaltung") {
      const m = document.getElementById("td-main");
      m.innerHTML = `<nav class="gt3" aria-label="${esc(grp.t)}">${grp.tabs.map(([h, t]) => `<a href="#${h}" class="${tabAn(id, h) ? "on" : ""}"${tabAn(id, h) ? ' aria-current="page"' : ""}>${esc(t)}</a>`).join("")}</nav><div id="gt3-in"></div>`;
      MAIN_IN = document.getElementById("gt3-in");
    }
    handyLeiste(B, g);
    sucheEinrichten();
    navZahlen();
    ladeEvNav(false);
    if (!liveT) liveTakt();
    if (!id.startsWith("garage61")) merke(MERKE_ALS[id] || (id.startsWith("stint/") ? "stint" : id.startsWith("spotting/") ? "spotting" : (id.startsWith("setup/") || id.startsWith("trackguide/")) ? "trainer" : id.split("/")[0] || "dashboard"));
    if (id.startsWith("garage61/") && ME.panels.garage61) return renderG61(id.slice(9));
    if (ME.isAdmin) {
      if (id === "discord-posts/g61-posts") return renderVerw("discord-posts", renderPosts);
      if (id === "discord-posts" || id.startsWith("discord-posts/")) return renderAdmin(id.slice(14), "discord");
      if (id === "team-zugang" || id.startsWith("team-zugang/")) return renderAdmin(id.slice(12), "zugang");
      if (id === "inhalte" || id.startsWith("inhalte/")) return renderUnter("inhalte", id.slice(8) || "news", INHALTE);
      if (id === "auswertung" || id.startsWith("auswertung/")) return renderUnter("auswertung", id.slice(11) || "aktivitaet", AUSWERTUNG);
      if (id === "streamkalender") return renderEinbett("cal", "calendar", "Streamkalender");
      if (id === "instagram") return renderEinbett("insta", "insta", "Instagram");
    }
    if (id === "mehr") return renderMehr();
    if (id === "news") return renderNews();
    if (id === "fahrer") return renderProfile();
    if (id === "rennbilder") return renderRennbilder();
    if (id === "abwesend") return renderAbwesend();
    if (id === "links" && ME.panels.links) return renderLinks();
    if (id === "garage61" && ME.panels.garage61) return renderG61();
    if ((id.startsWith("trainer/") || id.startsWith("setup/")) && ME.panels.trainer && window.F2FTrainer)   // GEÄNDERT (18.12.2026): Reiter kommt aus der Adresse
      return window.F2FTrainer.mount(main(), { api, esc, toast, ICONS, panelHead, btn }, id);
    if (id.startsWith("trackguide/") && ME.panels.trainer && window.F2FTrackguide)   // NEU (19.12.2026)
      return window.F2FTrackguide.mount(main(), { api, esc, toast, ICONS, panelHead, btn }, id);
    if ((id === "stint" || id.startsWith("stint/")) && ME.panels.stint && window.F2FStint)
      return window.F2FStint.mount(main(), { api, esc, toast, ICONS, panelHead, btn, ME, discord: { dialog: dvDialog, nachricht: dvNachricht } }, id.slice(6));
    if ((id === "spotting" || id.startsWith("spotting/")) && ME.panels.stint && window.F2FSpotting)
      return window.F2FSpotting.mount(main(), { api, esc, toast, ICONS, panelHead, btn, ME }, id.slice(9));
    if (Object.hasOwn(PANELS, id) && ME.panels[id]) return renderSoon(PANELS[id].title, id, PANELS[id].desc);
    renderHome();
  }

  // NEU 13.12.2026: Streamkalender und Instagram (früher F2F-Dashboard, admin.f2f-motorsport.com) direkt hier.
  // Das Fenster meldet sich über /api/team/admin-sso mit deinem Discord-Login an und zeigt nur den gewählten Bereich.
  let EINBETT_HOER = null;
  function renderEinbett(tab, icon, titel) {
    main().innerHTML = panelHead(icon, titel, '<span class="tm-badge">Nur Admin</span>') +
      `<div class="td-einbett"><iframe src="${API}/admin-sso" title="${esc(titel)}"></iframe></div>`;
    const fr = main().querySelector(".td-einbett iframe");
    if (EINBETT_HOER) window.removeEventListener("message", EINBETT_HOER);
    EINBETT_HOER = e => { if (fr.isConnected && e.source === fr.contentWindow && e.data && e.data.k888bereit) fr.contentWindow.postMessage({ k888tab: tab }, "https://admin.f2f-motorsport.com"); };
    window.addEventListener("message", EINBETT_HOER);
  }

  function panelHead(icon, title, badge = "") {
    return `<div class="td-head"><span class="td-head-ic">${ICONS[icon] || ""}</span><h3>${esc(title)}</h3>${badge}</div>`;
  }

  function renderSoon(title, icon, desc) {
    main().innerHTML = panelHead(icon, title, '<span class="tm-badge grey">In Vorbereitung</span>') + `
      <div class="tm-box tm-soon">
        <div class="big">Coming soon</div>
        <p>${esc(desc)} Dieser Bereich wird gerade gebaut.</p>
      </div>`;
  }

  /* ================================================================
     STARTSEITE (NEU 18.12.2026)
     Nächstes Rennen (Startampel-Countdown, dein Einsatz) · Das musst du tun ·
     Vorbereitung · Live jetzt · Trainingswoche · Team News · Danach
     ================================================================ */
  const HERO_BILD = (t) => /spa/i.test(t || "") ? "f2f-eau-rouge.webp" : /nürburg|nurburg|nordschleife/i.test(t || "") ? "f2f-grid.webp" : "f2f-cars.webp";
  const pad2 = (n) => String(n).padStart(2, "0");
  const uhr = (ms) => { const x = new Date(ms); return pad2(x.getHours()) + ":" + pad2(x.getMinutes()); };
  const laengeTxt = (p) => p.mode === "runden" ? p.runden + " Runden" : p.dauerMin % 60 ? Math.floor(p.dauerMin / 60) + " h " + (p.dauerMin % 60) + " min" : p.dauerMin / 60 + (p.dauerMin === 60 ? " Stunde" : " Stunden");
  const kopf3 = (icon, titel, extra = "") => `<div class="st3-h">${ICONS[icon]}<h4>${titel}</h4>${extra}</div>`;
  let TODO = {}, cdT = null;

  function renderHome() {
    const P = ME.panels || {};
    TODO = { av: P.stint ? null : [], prof: null, ziel: P.garage61 ? null : "" };
    main().innerHTML = `
      ${P.stint ? `<section class="st3-hero" id="st3-hero" aria-label="Nächstes Rennen"><div class="st3-hero-in"><div class="tm-loading"><span></span><span></span><span></span></div></div></section>`
        : `<section class="td-welcome" style="--img:url('${IMG}f2f-cars.webp')"><div class="td-welcome-in"><div class="tp-label">${ICONS.home} Start</div><h3>Willkommen zurück, <span class="r">${esc(ME.user.name)}</span></h3></div></section>`}
      <section class="st3-todo" aria-label="Das musst du tun">
        <div class="st3-todo-k"><h4>Das musst du tun</h4><span>Erledigtes verschwindet von selbst.</span></div>
        <div class="st3-todo-l" id="st3-todo"><div class="st3-leer">Wird geprüft …</div></div>
      </section>
      <div class="st3-reihe">
        ${P.garage61 ? `<section class="st3-card" id="st3-prep">${kopf3("flag", "Vorbereitung")}<div class="st3-b"><div class="st3-leer">Lädt …</div></div></section>` : ""}
        ${P.stint ? `<section class="st3-card" id="w-live">${kopf3("eye", "Live jetzt", '<a class="st3-more" href="#spotting">Spotting →</a>')}<div class="st3-b"><div class="st3-leer">Lädt …</div></div></section>` : ""}
        ${P.garage61 ? `<section class="st3-card" id="w-woche">${kopf3("activity", "Trainingswoche", '<a class="st3-more" href="#garage61/training">Übersicht →</a>')}<div class="st3-b"><div class="st3-leer">Lädt …</div></div></section>` : ""}
      </div>
      <div class="st3-reihe">
        <section class="st3-card st3-breit" id="w-news">${kopf3("news", "Team News", '<a class="st3-more" href="#news">Alle News →</a>')}<div class="st3-b0"><div class="st3-leer">Lädt …</div></div></section>
        ${P.stint ? `<section class="st3-card" id="st3-danach">${kopf3("calendar", "Danach", '<a class="st3-more" href="#stint">Alle Events →</a>')}<div class="st3-b0"><div class="st3-leer">Lädt …</div></div></section>` : ""}
      </div>
      <p class="nu-hint">Hinweis: Um das Dashboard zu verbessern, wird erfasst, welche Bereiche genutzt werden und was hier eingetragen wird. Gespeichert wird das 30 Tage.</p>`;

    if (P.stint) {
      st3Rennen();
      if (EVLIVE) zeichneLive(EVLIVE);
      ladeLive().then(zeichneLive);
    }
    api("/profile/me").then(d => { TODO.prof = d.draft ? "" : "neu"; zeichneTodo(); }).catch(() => { TODO.prof = ""; zeichneTodo(); });
    if (P.garage61) {
      api("/g61/woche").then(d => { zeichneWoche(d); TODO.ziel = d.ready && d.ziel && d.jetzt.laps < d.ziel ? d : ""; zeichneTodo(); })
        .catch(() => { const el = document.getElementById("w-woche"); if (el) el.remove(); TODO.ziel = ""; zeichneTodo(); });
      api("/g61/rennen").then(zeichnePrep).catch(() => { const el = document.getElementById("st3-prep"); if (el) el.remove(); });
    }
    api("/news").then(zeichneNews).catch(() => { const el = document.getElementById("w-news"); if (el) el.querySelector(".st3-b0").innerHTML = '<div class="st3-leer">News konnten nicht geladen werden.</div>'; });
  }

  // Events laden → Kasten „Nächstes Rennen“, „Danach“ und fehlende Verfügbarkeiten
  async function st3Rennen() {
    let list = EVNAV;
    try { if (!list) { list = (await api("/stint/list")).list || []; EVNAV = list; EVNAV_AT = Date.now(); navZahlen(); } }
    catch (e) {
      const h = document.getElementById("st3-hero");
      if (h) h.innerHTML = `<div class="st3-hero-in"><p class="st3-meta">${esc(e.message)}</p></div>`;
      TODO.av = []; zeichneTodo(); return;
    }
    const now = Date.now();
    const kommend = list.filter(p => evEnde(p) > now).sort((a, b) => a.start - b.start);
    const p = kommend.find(meinAutoIn) || kommend[0];
    TODO.av = fehlendeAngaben();
    zeichneTodo();
    zeichneHero(p);
    zeichneDanach(kommend.filter(x => x !== p).slice(0, 3));
  }

  function zeichneHero(p) {
    const el = document.getElementById("st3-hero");
    if (!el) return;
    clearInterval(cdT);
    if (!p) {
      el.style.setProperty("--bild", `url('${IMG}f2f-cars.webp')`);
      el.innerHTML = `<div class="st3-hero-in"><div class="st3-hero-l">
        <div class="st3-kick"><span class="st3-tag">Nächstes Rennen</span></div>
        <h3>Kein Event geplant</h3>
        <p class="st3-meta">Sobald ein Event angelegt ist, steht es hier – mit Countdown und deinem Stint.</p>
        <div class="st3-btns">${ME.isAdmin ? `<a class="st3-btn rot" href="#stint/neu"><b>Neues Event</b><small>Im Stintplaner anlegen</small></a>` : ""}<a class="st3-btn" href="#stint"><b>Alle Events</b><small>Kommende und vergangene</small></a></div>
      </div></div>`;
      return;
    }
    const auto = meinAutoIn(p);
    const start = auto && auto.start || p.start;
    const now = Date.now(), live = now >= start && now < evEnde(p);
    const tag = new Date(start).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
    const fehlt = auto && p.av && p.av[ME.user.id] === false;
    const autoHref = auto ? "#stint/" + p.id + "/" + auto.key : "";
    const autoTxt = auto ? [auto.name, auto.carName].filter(Boolean).join(" · ") : "";
    el.style.setProperty("--bild", `url('${IMG}${HERO_BILD((p.track || "") + " " + p.name)}')`);
    el.innerHTML = `<div class="st3-hero-in">
      <div class="st3-hero-l">
        <div class="st3-kick"><span class="st3-tag${live ? " live" : ""}">${live ? "● Läuft gerade" : "Nächstes Rennen"}</span><span>${esc(tag)} · ${uhr(start)} Uhr</span></div>
        <h3><a href="#stint/${esc(p.id)}">${esc(p.name)}</a></h3>
        <p class="st3-meta">${esc([p.track, laengeTxt(p), autoTxt].filter(Boolean).join(" · "))}</p>
        ${live ? "" : '<div class="st3-cd" id="st3-cd" role="timer"></div>'}
        <div class="st3-btns">
          ${live ? `<a class="st3-btn rot" href="#spotting"><b>Spotting öffnen</b><small>Feld, Flaggen, Sprit live</small></a>` : ""}
          ${auto ? `<a class="st3-btn${live ? "" : " rot"}" href="${autoHref}/plan"><b>Mein Stintplan</b><small>Wann du fährst</small></a>
            <a class="st3-btn" href="${autoHref}"><b>Mein Fahrzeug</b><small>Fahrer und Verfügbarkeit</small></a>` : ""}
          <a class="st3-btn" href="#stint/${esc(p.id)}"><b>Event-Infos</b><small>Zeitplan, Notizen, Regeln</small></a>
        </div>
      </div>
      <div class="st3-einsatz">
        <div class="st3-einsatz-h">Dein Einsatz</div>
        ${auto ? `<dl>
          <dt>Auto</dt><dd>${esc(autoTxt || "–")}</dd>
          <dt>Dein Stint</dt><dd id="st3-stint">wird geladen …</dd>
          <dt>Mit dir</dt><dd id="st3-mit">wird geladen …</dd>
          <dt>Verfügbarkeit</dt><dd>${fehlt ? `<a class="st3-warn" href="${autoHref}">fehlt noch – eintragen</a>` : '<span class="st3-gut">✓ eingetragen</span>'}</dd>
        </dl>` : `<p>Du bist für dieses Event noch nicht eingeteilt.</p><a class="st3-more" href="#stint/${esc(p.id)}">Zum Event und eintragen →</a>`}
      </div>
    </div>`;
    if (!live) st3Countdown(start);
    // eigener Stint und Mitfahrer aus dem Stintplan (Zeitplan pro Auto: i = Stint, u = Fahrer, v = Beginn)
    if (auto) api("/stint/plan?id=" + encodeURIComponent(p.id)).then(r => {
      const z = document.getElementById("st3-stint"), m = document.getElementById("st3-mit");
      if (!z || !m) return;
      const car = ((r.plan || {}).cars || []).find(c => c.key === auto.key);
      const plan = car && Array.isArray(car.schedule) ? [...car.schedule].sort((a, b) => a.v - b.v) : [];
      const meine = plan.map((x, n) => ({ ...x, bis: (plan[n + 1] || {}).v || evEnde(p) })).filter(x => x.u === ME.user.id && x.bis > Date.now());
      z.innerHTML = meine.length ? meine.slice(0, 2).map(x => `Stint ${x.i + 1} · ${uhr(x.v)}–${uhr(x.bis)} Uhr`).join("<br>") + (meine.length > 2 ? ` <small class="tm-muted">+ ${meine.length - 2} weitere</small>` : "")
        : '<span class="tm-muted">noch kein Stint eingeplant</span>';
      const mit = car ? (car.drivers || []).filter(d => d && d.uid !== ME.user.id).map(d => d.name).filter(Boolean) : [];
      m.innerHTML = mit.length ? esc(mit.join(", ")) : '<span class="tm-muted">noch niemand</span>';
    }).catch(() => { ["st3-stint", "st3-mit"].forEach(i => { const x = document.getElementById(i); if (x) x.innerHTML = '<span class="tm-muted">–</span>'; }); });
  }

  // Countdown als Startampel: je Feld zwei rote Lichter, das zweite Licht bei den Sekunden blinkt
  function st3Countdown(ziel) {
    clearInterval(cdT);
    const cd = document.getElementById("st3-cd");
    if (!cd) return;
    const ruhig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = () => {
      if (!document.body.contains(cd)) return clearInterval(cdT);
      const rest = ziel - Date.now();
      if (rest <= 0) { clearInterval(cdT); cd.innerHTML = '<span class="st3-tag live">● Läuft gerade</span>'; return; }
      const t = Math.floor(rest / 864e5), h = Math.floor(rest / 36e5) % 24, m = Math.floor(rest / 6e4) % 60, s = Math.floor(rest / 1e3) % 60;
      cd.innerHTML = [[t, "Tage"], [h, "Std"], [m, "Min"], [s, "Sek"]].map(([v, l], i) =>
        `<div><span class="st3-lamp" aria-hidden="true"><i></i><i${i === 3 && !ruhig && s % 2 ? ' class="aus"' : ""}></i></span><b>${pad2(v)}</b><small>${l}</small></div>`).join("");
      cd.setAttribute("aria-label", `Start in ${t} Tagen, ${h} Stunden und ${m} Minuten`);
    };
    tick();
    cdT = setInterval(tick, 1000);
  }

  // „Das musst du tun“: fehlende Verfügbarkeit, fehlendes Fahrerprofil, Wochenziel
  function zeichneTodo() {
    const el = document.getElementById("st3-todo");
    if (!el) return;
    const T = TODO, items = [];
    for (const p of T.av || []) {
      const a = meinAutoIn(p);
      items.push({ warn: true, ic: "warn", t: p.name + " · " + new Date(p.start).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }), d: "Deine Verfügbarkeit fehlt noch", h: "#stint/" + p.id + "/" + a.key, b: "Eintragen" });
    }
    if (T.prof === "neu") items.push({ ic: "helmet", t: "Dein Fahrerprofil fehlt", d: "Erscheint nach Freigabe auf der Teamseite", h: "#fahrer", b: "Profil anlegen" });
    if (T.ziel) {
      const rest = 7 - T.ziel.tage;
      items.push({ ic: "gauge", t: "Wochenziel Team", d: `Noch ${zahlDE(T.ziel.ziel - T.ziel.jetzt.laps)} Runden · ${rest > 0 ? "noch " + rest + (rest === 1 ? " Tag" : " Tage") : "letzter Tag"}`, h: "#garage61/training", b: "Zum Training" });
    }
    const fertig = T.av !== null && T.prof !== null && T.ziel !== null;
    if (!items.length) {
      el.innerHTML = fertig ? '<div class="st3-ok"><b>✓ Du bist startklar.</b> Gerade ist nichts offen.</div>' : '<div class="st3-leer">Wird geprüft …</div>';
      return;
    }
    el.innerHTML = items.map(x => `<div class="st3-todo-i${x.warn ? " warn" : ""}"><span class="st3-todo-ic">${ICONS[x.ic]}</span><span class="st3-todo-t"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span><a class="st3-todo-b" href="${esc(x.h)}">${esc(x.b)}</a></div>`).join("");
  }

  // „Danach“: die nächsten Events nach dem großen Kasten
  function zeichneDanach(list) {
    const el = document.getElementById("st3-danach");
    if (!el) return;
    const ich = ME.user.id;
    el.querySelector(".st3-b0").innerHTML = list.length ? list.map(p => {
      const d = new Date(p.start), a = meinAutoIn(p), fehlt = a && p.av && p.av[ich] === false;
      const info = [d.toLocaleDateString("de-DE", { weekday: "short" }) + " · " + uhr(p.start) + " Uhr", p.track || ""].filter(Boolean).join(" · ");
      return `<a class="st3-ev" href="#stint/${esc(p.id)}"><span class="st3-dat"><b>${pad2(d.getDate())}</b><small>${esc(d.toLocaleDateString("de-DE", { month: "short" }).replace(".", "").toUpperCase())}</small></span>`
        + `<span class="st3-ev-t"><b>${esc(p.name)}</b><small>${esc(info)}${fehlt ? ' · <span class="st3-warn">Verfügbarkeit fehlt</span>' : ""}</small></span></a>`;
    }).join("") : '<div class="st3-leer">Danach ist noch nichts geplant.</div>';
  }

  // „Live jetzt“: wer gerade mit F2F Overlay/Toolbox fährt (aus der Spotting-Liste)
  const LIVE_TYP = { "Race": "Rennen", "Lone Qualify": "Quali", "Open Qualify": "Quali", "Qualify": "Quali", "Practice": "Training", "Lone Practice": "Training", "Warmup": "Warm-up", "Offline Testing": "Testfahrt" };
  function zeichneLive(liste) {
    const el = document.getElementById("w-live");
    if (!el) return;
    const r = [...(liste || [])].sort((a, b) => (b.aktiv - a.aktiv) || b.zuletzt - a.zuletzt).slice(0, 4);
    el.querySelector(".st3-b").innerHTML = (r.length ? r.map(x => `<a class="st3-live${x.aktiv ? "" : " aus"}" href="#spotting/${esc(x.sub)}"><i></i>
      <span><b>${esc(x.von || "?")} · ${esc(x.strecke || "Rennen " + x.sub)}</b>
      <small>${x.aktiv ? esc([LIVE_TYP[x.typ] || x.typ, (x.teams || []).join(", "), x.autos ? x.autos + " Autos" : ""].filter(Boolean).join(" · "))
        : "Beendet vor " + Math.max(1, Math.round((Date.now() - x.zuletzt) / 6e4)) + " Min."}</small></span>${x.aktiv ? "<em>Ansehen →</em>" : ""}</a>`).join("")
      : '<div class="st3-leer">Gerade fährt niemand.</div>')
      + '<p class="st3-fuss">Wer mit F2F Overlay oder der Toolbox fährt, erscheint hier von selbst.</p>';
  }

  // „Trainingswoche“: diese Woche als Tankanzeige (Wochenziel) + drei Zahlen
  function zeichneWoche(d) {
    const el = document.getElementById("w-woche");
    if (!el) return;
    if (!d.ready) { el.remove(); return; }
    el.querySelector("h4").textContent = "Trainingswoche · KW " + d.kw;
    const j = d.jetzt || {}, sauber = j.laps ? Math.round(j.clean / j.laps * 100) + " %" : "–";
    let oben;
    if (d.ziel) {
      const p = Math.min(100, Math.round((j.laps || 0) / d.ziel * 100)), rest = 7 - d.tage;
      oben = `<div class="st3-tank"><div class="st3-tank-t"><b>Wochenziel Team</b><span>${zahlDE(j.laps)} / ${zahlDE(d.ziel)} Runden</span></div>
        <div class="st3-tank-bar" role="img" aria-label="${p} Prozent vom Wochenziel"><i style="width:${p}%"></i></div>
        <small>${j.laps >= d.ziel ? "Ziel erreicht ✓" : "Tank " + p + " % voll · " + (rest > 0 ? "noch " + rest + (rest === 1 ? " Tag" : " Tage") : "letzter Tag")}</small></div>`;
    } else oben = `<div class="st3-tank"><div class="st3-tank-t"><b>Diese Woche</b><span>${zahlDE(j.laps)} Runden</span></div></div>`;
    el.querySelector(".st3-b").innerHTML = oben + `<div class="st3-mini">
      <div><b>${j.active || 0} / ${d.mitglieder}</b><small>Fahrer aktiv</small></div>
      <div><b>${sauber}</b><small>saubere Runden</small></div>
      <div><b>${fmtH(j.time)}</b><small>auf der Strecke</small></div></div>`;
  }

  // NEU (18.12.2026): „Vorbereitung“ – wer die Strecke des nächsten Rennens schon gefahren ist (Garage 61, letzte 30 Tage)
  function zeichnePrep(d) {
    const el = document.getElementById("st3-prep");
    if (!el) return;
    if (!d.ready) { el.remove(); return; }
    const b = el.querySelector(".st3-b");
    if (!d.rennen || !d.rennen.length) { b.innerHTML = '<div class="st3-leer">Im Rennkalender steht gerade kein Rennen.</div>'; return; }
    // passend zum Event oben (gleiche Strecke), sonst das nächste Rennen aus dem Rennkalender
    const ev = (EVNAV || []).filter(p => evEnde(p) > Date.now()).sort((a, c) => a.start - c.start);
    const held = ev.find(meinAutoIn) || ev[0];
    const norm = (s) => kurzStrecke(s).toLowerCase().trim();
    const ht = held && held.track ? norm(held.track) : "";
    const r = (ht && d.rennen.find(x => [x.track, ...(x.strecken || [])].some(s => s && (norm(s).includes(ht) || ht.includes(norm(s)))))) || d.rennen[0];
    const strecke = kurzStrecke((r.strecken || [])[0] || r.track || r.title);
    const zeilen = (r.fahrer || []).map(f => ({ n: f.n, l: (f.zeilen || []).reduce((s, z) => s + (z.laps || 0), 0) }))
      .concat((r.nicht || []).map(x => ({ n: x.n, l: 0 }))).sort((a, c) => c.l - a.l);
    const max = Math.max(1, ...zeilen.map(z => z.l));
    const stufe = (l) => l >= 40 ? ["fit", "fit"] : l > 0 ? ["wenig", "wenig"] : ["fehlt", "fehlt"];
    const zeig = zeilen.slice(0, 6);
    const gleich = held && r.title === held.name;
    b.innerHTML = `<p class="st3-klein"><b class="st3-weiss">${esc(strecke)}</b> · ${gleich ? "" : esc(r.title) + " · "}${new Date(r.at).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })}<br>Runden der letzten 30 Tage · grün ab 40 Runden</p>
      ${zeig.length ? `<div class="st3-prep">${zeig.map(z => { const [k, t] = stufe(z.l); return `<b title="${esc(z.n)}">${esc(z.n)}</b><span class="st3-bar"><i class="${k}" style="width:${Math.round(z.l / max * 100)}%"></i></span><span class="st3-st ${k}">${zahlDE(z.l)} · ${t}</span>`; }).join("")}</div>` : '<div class="st3-leer">Noch keine Fahrer gefunden.</div>'}
      ${zeilen.length > zeig.length ? `<p class="st3-klein">+ ${zeilen.length - zeig.length} weitere</p>` : ""}
      ${r.schnell ? `<div class="st3-best"><span>Teambestzeit</span><b>${fmtLap(r.schnell.t)}</b><span>${esc(r.schnell.n)}</span></div>` : ""}`;
    const k = el.querySelector(".st3-h");
    if (!k.querySelector(".st3-more")) k.insertAdjacentHTML("beforeend", '<a class="st3-more" href="#garage61/rennen">Details →</a>');
  }

  // „Team News“: die neuesten drei
  function zeichneNews(d) {
    const el = document.getElementById("w-news");
    if (!el) return;
    const top = (d.news || []).slice(0, 3);
    el.querySelector(".st3-b0").innerHTML = top.length ? top.map(n => {
      const txt = String(n.text || "");
      return `<a class="st3-news" href="#news"><span class="st3-news-d">${fmtDay(n.created)}</span><span><b>${esc(n.title)}</b><small>${esc(txt.slice(0, 120))}${txt.length > 120 ? " …" : ""}</small></span></a>`;
    }).join("") : '<div class="st3-leer">Noch keine Mitteilungen.</div>';
  }

  const fmtDay = (iso) => new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  const fmtLong = (iso) => new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "long", year: "numeric" });

  /* ---------------- Team News (alle) ---------------- */
  async function renderNews() {
    main().innerHTML = panelHead("news", "Team News") + '<div id="nl"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("nl");
    let d;
    try { d = await api("/news"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    if (ME.isAdmin) document.querySelector(".td-head").insertAdjacentHTML("beforeend", `<a class="tm-btn sm red" href="#inhalte/news"><span>News schreiben</span></a>`);
    box.innerHTML = d.news.length ? d.news.map(n => newsCard(n)).join("") :
      `<div class="tm-box tm-soon"><div class="big">Noch leer</div><p>Hier erscheinen Updates und Mitteilungen der Teamleitung.</p></div>`;
  }

  function newsCard(n, admin) {
    return `
      <article class="tn-card">
        ${n.image ? `<img class="tn-img" src="${esc(n.image)}" alt="" loading="lazy">` : ""}
        <div class="tn-body">
          <div class="tn-meta">${fmtLong(n.created)} · ${esc(n.author && n.author.name || "")}${n.msgId ? ` · <span class="tn-dc">${ICONS.discord} in Discord gepostet</span>` : ""}</div>
          <h4>${esc(n.title)}</h4>
          <div class="tn-text">${esc(n.text).replace(/\n/g, "<br>")}</div>
          ${admin ? `<div class="tm-actions" style="margin-top:12px">${btn("Löschen", "sm", `data-del="${n.id}" data-dc="${n.msgId ? 1 : 0}"`)}</div>` : ""}
        </div>
      </article>`;
  }

  /* ---------------- News schreiben (Admin) ---------------- */
  async function renderNewsAdmin() {
    main().innerHTML = panelHead("news", "News schreiben", '<span class="tm-badge">Nur Admin</span>') + '<div id="na"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("na");
    let meta, list;
    try { [meta, list] = await Promise.all([api("/admin/news/meta"), api("/news")]); }
    catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }

    box.innerHTML = `
      <div class="tm-box">
        <h5>Neue News</h5>
        <p class="hint">Erscheint unter „Team News" und wird – wenn ein Kanal gewählt ist – vom Bot in Discord gepostet.</p>
        <div class="tm-row"><label for="n-title">Titel</label><input class="tm-input" id="n-title" maxlength="200" placeholder="z. B. Neues Team-Livery ist fertig"></div>
        <div class="tm-row"><label for="n-text">Text</label><textarea class="tm-input tm-area" id="n-text" maxlength="3800" rows="7" placeholder="Was gibt es Neues?"></textarea></div>
        <div class="tm-row"><label for="n-img">Bild / GIF<small>optional, direkter Link (.jpg .png .gif)</small></label><input class="tm-input" id="n-img" type="url" placeholder="https://…"></div>
        <div class="tm-row"><label for="n-ch">Discord-Kanal</label>
          <select class="tm-select" id="n-ch"><option value="">– nicht in Discord posten –</option>${meta.channels.map(c => `<option value="${c.id}" ${c.id === meta.lastChannel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div>
        <div class="tm-row"><label for="n-ping">Ping<small>optional</small></label>
          <select class="tm-select" id="n-ping"><option value="">– niemanden pingen –</option>${meta.roles.map(r => `<option value="${r.id}">@${esc(r.name)}</option>`).join("")}</select></div>
        <div class="tm-actions">${btn("Veröffentlichen", "red", 'id="n-send"')}</div>
      </div>
      <div class="td-label">Bisherige News</div>
      <div id="n-list">${list.news.length ? list.news.map(n => newsCard(n, true)).join("") : '<p class="tm-muted">Noch keine News.</p>'}</div>`;

    const send = document.getElementById("n-send");
    send.onclick = async () => {
      const body = {
        title: document.getElementById("n-title").value, text: document.getElementById("n-text").value,
        image: document.getElementById("n-img").value, channel: document.getElementById("n-ch").value, ping: document.getElementById("n-ping").value,
      };
      if (!body.title.trim() || !body.text.trim()) return toast("Titel und Text ausfüllen");
      send.disabled = true;
      try { const r = await api("/admin/news", { method: "POST", body }); toast(r.info, true); renderNewsAdmin(); }
      catch (e) { toast(e.message); send.disabled = false; }
    };
    box.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      const dc = b.dataset.dc === "1" && confirm("Auch die Nachricht in Discord löschen?");
      if (!confirm("News wirklich löschen?")) return;
      b.disabled = true;
      try { const r = await api("/admin/news/delete", { method: "POST", body: { id: b.dataset.del, discord: dc } }); toast(r.info, true); renderNewsAdmin(); }
      catch (e) { toast(e.message); b.disabled = false; }
    });
  }

  /* ---------------- Liveries (Galerie auf der Startseite) ---------------- */
  // NEU (29.11.2026): Bilder hochladen und löschen, Galerie auf f2f-motorsport.com ein- und ausschalten
  async function liveryVerkleinern(file) {
    const bmp = await createImageBitmap(file).catch(() => null);
    if (!bmp) throw new Error("Das Bild lässt sich nicht lesen. Bitte JPG, PNG oder WebP nehmen.");
    const k = Math.min(1, 1920 / bmp.width);
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    let blob = await new Promise(r => c.toBlob(r, "image/webp", 0.85));
    if (!blob || blob.type !== "image/webp") blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.86));
    if (!blob) throw new Error("Das Bild konnte nicht verkleinert werden.");
    return blob;
  }

  async function renderLiveriesAdmin() {
    main().innerHTML = panelHead("image", "Liveries", '<span class="tm-badge">Nur Admin</span>') + '<div id="lv"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("lv");
    let d;
    try { d = await api("/admin/liveries"); }
    catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    const anz = d.items.length;
    const kb = (n) => n ? Math.round(n / 1024) + " KB" : "";

    box.innerHTML = `
      <div class="tm-box">
        <h5>Galerie auf der Startseite</h5>
        <p class="hint">Hier schaltest du den Bereich „Unsere Liveries“ auf f2f-motorsport.com ein oder aus. Er ist nur zu sehen, wenn der Haken gesetzt ist und mindestens ein Bild drin ist.</p>
        <div class="tm-row"><div class="lbl">Anzeigen</div><div>
          <label class="tm-switch"><input type="checkbox" id="lv-on" ${d.enabled ? "checked" : ""}><span class="s"></span>Galerie auf der Startseite zeigen</label>
          ${d.enabled && !anz ? '<small style="display:block;margin-top:8px;color:var(--steel)">Eingeschaltet, aber noch kein Bild drin. Auf der Startseite erscheint die Galerie erst mit dem ersten Bild.</small>' : ""}
        </div></div>
        <div class="tm-actions">${btn("Speichern", "red", 'id="lv-save"')}</div>
      </div>
      <div class="tm-box">
        <h5>Neues Bild hochladen</h5>
        <p class="hint">Das Bild kommt direkt in die Galerie. Am besten Querformat 16:9. Es wird vor dem Hochladen automatisch verkleinert.</p>
        <div class="tm-row"><label for="lv-file">Bild<small>JPG, PNG oder WebP</small></label><div>
          <input class="tm-input" id="lv-file" type="file" accept="image/jpeg,image/png,image/webp">
          <img id="lv-prev" alt="Vorschau" style="display:none;margin-top:10px;width:240px;max-width:100%;aspect-ratio:16/9;object-fit:cover;border:1px solid var(--line)">
        </div></div>
        <div class="tm-row"><label for="lv-title">Titel<small>steht groß unter dem Bild</small></label><input class="tm-input" id="lv-title" maxlength="80" placeholder="z. B. Porsche 911 GT3 R (992)"></div>
        <div class="tm-row"><label for="lv-sub">Untertitel<small>optional, klein darunter</small></label><input class="tm-input" id="lv-sub" maxlength="120" placeholder="z. B. #888 · Fahrername"></div>
        <div class="tm-actions">${btn("Hochladen", "red", 'id="lv-up"')}<small id="lv-hint" style="color:var(--steel)">${anz} von ${d.max} Bildern</small></div>
      </div>
      <div class="td-label">Bilder in der Galerie (${anz})</div>
      <div id="lv-list">${anz ? d.items.map(x => `
        <div class="tm-box" style="display:flex;flex-wrap:wrap;align-items:center;gap:14px 18px;padding:14px 18px">
          <img src="${esc(x.url)}" alt="" loading="lazy" style="width:160px;aspect-ratio:16/9;object-fit:cover;flex:none">
          <div style="flex:1;min-width:180px"><b style="display:block;font-family:var(--disp);font-weight:800;font-size:18px;text-transform:uppercase">${esc(x.title)}</b>
            <small style="color:var(--steel)">${esc([x.sub, kb(x.size)].filter(Boolean).join(" · "))}</small></div>
          ${btn("Löschen", "sm", `data-del="${esc(x.id)}"`)}
        </div>`).join("") : '<p class="tm-muted">Noch keine Bilder hochgeladen.</p>'}</div>`;

    document.getElementById("lv-save").onclick = async (ev) => {
      const b = ev.currentTarget; b.disabled = true;
      try { const r = await api("/admin/liveries/settings", { method: "POST", body: { enabled: document.getElementById("lv-on").checked } }); toast(r.info, true); renderLiveriesAdmin(); }
      catch (e) { toast(e.message); b.disabled = false; }
    };

    const fileIn = document.getElementById("lv-file"), prev = document.getElementById("lv-prev");
    fileIn.onchange = () => {
      const f = fileIn.files[0];
      if (prev.src) URL.revokeObjectURL(prev.src);
      if (f) { prev.src = URL.createObjectURL(f); prev.style.display = "block"; } else { prev.removeAttribute("src"); prev.style.display = "none"; }
    };

    document.getElementById("lv-up").onclick = async (ev) => {
      const b = ev.currentTarget, f = fileIn.files[0], title = document.getElementById("lv-title").value.trim();
      if (!f) return toast("Bitte zuerst ein Bild auswählen");
      if (!title) return toast("Bitte einen Titel eingeben");
      if (anz >= d.max) return toast("Höchstens " + d.max + " Bilder. Bitte erst eins löschen.");
      b.disabled = true; document.getElementById("lv-hint").textContent = "Wird verkleinert und hochgeladen …";
      try {
        const blob = await liveryVerkleinern(f);
        const fd = new FormData();
        fd.append("bild", blob, blob.type === "image/webp" ? "livery.webp" : "livery.jpg");
        fd.append("title", title);
        fd.append("sub", document.getElementById("lv-sub").value.trim());
        const r = await fetch(API + "/admin/liveries/upload", { method: "POST", credentials: "same-origin", body: fd });
        let data = {};
        try { data = await r.json(); } catch (e) { /* leer */ }
        if (!r.ok) throw new Error(data.error || "Fehler " + r.status);
        toast(data.info || "Bild hochgeladen", true);
        renderLiveriesAdmin();
      } catch (e) {
        toast(e.message); b.disabled = false; document.getElementById("lv-hint").textContent = anz + " von " + d.max + " Bildern";
      }
    };

    box.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      if (!confirm("Bild wirklich löschen? Es verschwindet dann auch von der Startseite.")) return;
      b.disabled = true;
      try { const r = await api("/admin/liveries/delete", { method: "POST", body: { id: b.dataset.del } }); toast(r.info, true); renderLiveriesAdmin(); }
      catch (e) { toast(e.message); b.disabled = false; }
    });
  }

  /* ---------------- Rennbilder (NEU 02.12.2026) ----------------
     Bilder für f2f-motorsport.com/bilder.html. Wer hochladen darf, stellt der Admin hier ein. */
  async function bildVerkleinern(file, breite, qualitaet) {
    const bmp = await createImageBitmap(file).catch(() => null);
    if (!bmp) throw new Error("Das Bild „" + file.name + "“ lässt sich nicht lesen. Bitte JPG, PNG oder WebP nehmen.");
    const k = Math.min(1, breite / bmp.width);
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    let blob = await new Promise(r => c.toBlob(r, "image/webp", qualitaet));
    if (!blob || blob.type !== "image/webp") blob = await new Promise(r => c.toBlob(r, "image/jpeg", qualitaet));
    if (!blob) throw new Error("Das Bild konnte nicht verkleinert werden.");
    return blob;
  }

  async function renderRennbilder() {
    main().innerHTML = panelHead("image", "Rennbilder", '<a class="tm-badge" href="/bilder.html" target="_blank" rel="noopener" style="text-decoration:none">Seite ansehen ↗</a>') + '<div id="rb"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("rb");
    let d;
    try { d = await api("/rennbilder"); }
    catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    const anz = d.items.length;
    const heute = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const datumText = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4) : "";
    // Bisherige Rennen als Vorschläge (füllen Strecke und Datum mit aus)
    const alben = [];
    for (const x of d.items) if (!alben.some(a => a.rennen === x.rennen && a.datum === x.datum)) alben.push({ rennen: x.rennen, strecke: x.strecke, datum: x.datum });

    const admin = d.isAdmin ? `
      <div class="tm-box">
        <h5>Wer darf Rennbilder hochladen?</h5>
        <p class="hint">Bei „Alle Teamfahrer“ kann jeder Fahrer im Teambereich Bilder hochladen und seine eigenen wieder löschen. Du als Admin kannst immer alle Bilder löschen. Gastfahrer dürfen nie hochladen.</p>
        <div class="tm-row"><label for="rb-wer">Hochladen erlaubt für</label>
          <select class="tm-select" id="rb-wer"><option value="admins" ${d.wer === "admins" ? "selected" : ""}>Nur Admins</option><option value="alle" ${d.wer === "alle" ? "selected" : ""}>Alle Teamfahrer</option></select></div>
        <div class="tm-actions">${btn("Speichern", "red", 'id="rb-wer-save"')}</div>
      </div>` : "";

    const hoch = d.darf ? `
      <div class="tm-box">
        <h5>Neue Rennbilder hochladen</h5>
        <p class="hint">Du kannst mehrere Bilder auf einmal auswählen. Sie kommen alle zum selben Rennen. Unter jedes Bild schreibst du eine kurze Beschriftung. Die Bilder werden vor dem Hochladen automatisch verkleinert.</p>
        <div class="tm-row"><label for="rb-rennen">Rennen<small>Name des Rennens</small></label><div>
          <input class="tm-input" id="rb-rennen" maxlength="80" list="rb-alben" placeholder="z. B. Spa 6 Stunden">
          <datalist id="rb-alben">${alben.map(a => `<option value="${esc(a.rennen)}">${esc([a.strecke, datumText(a.datum)].filter(Boolean).join(" · "))}</option>`).join("")}</datalist></div></div>
        <div class="tm-row"><label for="rb-strecke">Strecke<small>optional</small></label><input class="tm-input" id="rb-strecke" maxlength="80" placeholder="z. B. Spa-Francorchamps"></div>
        <div class="tm-row"><label for="rb-datum">Datum<small>Tag des Rennens</small></label><input class="tm-input" id="rb-datum" type="date" value="${heute}" max="${heute}" style="max-width:220px"></div>
        <div class="tm-row"><label for="rb-file">Bilder<small>JPG, PNG oder WebP</small></label><input class="tm-input" id="rb-file" type="file" accept="image/jpeg,image/png,image/webp" multiple></div>
        <div id="rb-wahl"></div>
        <div class="tm-actions">${btn("Hochladen", "red", 'id="rb-up"')}<small id="rb-hint" style="color:var(--steel)">${anz} von ${d.max} Bildern</small></div>
      </div>` : `
      <div class="tm-box"><h5>Hochladen</h5><p class="hint" style="margin:0">Rennbilder hochladen ist gerade nur für Admins freigeschaltet. Schick deine Bilder einfach an einen Admin.</p></div>`;

    const gruppen = [];
    for (const x of d.items) { let g = gruppen.find(a => a.rennen === x.rennen && a.datum === x.datum); if (!g) gruppen.push(g = { rennen: x.rennen, strecke: x.strecke, datum: x.datum, bilder: [] }); g.bilder.push(x); }
    const liste = anz ? gruppen.map(g => `
      <div class="tm-box" style="padding:14px 18px">
        <div style="display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 14px;margin-bottom:12px">
          <b style="font-family:var(--disp);font-weight:800;font-size:18px;text-transform:uppercase">${esc(g.rennen)}</b>
          <small style="color:var(--steel)">${esc([g.strecke, datumText(g.datum), g.bilder.length + (g.bilder.length === 1 ? " Bild" : " Bilder")].filter(Boolean).join(" · "))}</small></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px">${g.bilder.map(x => `
          <div style="min-width:0">
            <a href="${esc(x.url)}" target="_blank" rel="noopener" title="Bild groß öffnen"><img src="${esc(x.thumb)}" alt="" loading="lazy" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border:1px solid var(--line)"></a>
            <small style="display:block;margin-top:6px;line-height:1.35">${esc(x.caption || "ohne Beschriftung")}</small>
            <small style="display:block;color:var(--steel);margin:2px 0 6px">${esc(x.von || "")}</small>
            ${x.darfLoeschen ? btn("Löschen", "sm", `data-del="${esc(x.id)}"`) : ""}
          </div>`).join("")}</div>
      </div>`).join("") : '<p class="tm-muted">Noch keine Rennbilder hochgeladen.</p>';

    box.innerHTML = admin + hoch + `<div class="td-label">Bilder auf der Seite (${anz})</div><div id="rb-list">${liste}</div>`;

    if (d.isAdmin) document.getElementById("rb-wer-save").onclick = async (ev) => {
      const b = ev.currentTarget; b.disabled = true;
      try { const r = await api("/admin/rennbilder/settings", { method: "POST", body: { wer: document.getElementById("rb-wer").value } }); toast(r.info, true); renderRennbilder(); }
      catch (e) { toast(e.message); b.disabled = false; }
    };

    if (d.darf) {
      const rennIn = document.getElementById("rb-rennen"), fileIn = document.getElementById("rb-file"), wahl = document.getElementById("rb-wahl");
      rennIn.addEventListener("change", () => {
        const a = alben.find(x => x.rennen === rennIn.value.trim()); if (!a) return;
        if (a.strecke) document.getElementById("rb-strecke").value = a.strecke;
        if (a.datum) document.getElementById("rb-datum").value = a.datum;
      });
      let urls = [];
      fileIn.onchange = () => {
        urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
        const files = [...fileIn.files].slice(0, 20);
        if (fileIn.files.length > 20) toast("Höchstens 20 Bilder auf einmal. Die ersten 20 sind ausgewählt.");
        wahl.innerHTML = files.length ? `<div style="display:grid;gap:10px;margin:4px 0 10px">${files.map((f, i) => { const u = URL.createObjectURL(f); urls.push(u); return `
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <img src="${u}" alt="" style="width:120px;aspect-ratio:16/9;object-fit:cover;border:1px solid var(--line);flex:none">
            <input class="tm-input" data-cap="${i}" maxlength="200" placeholder="Beschriftung, z. B. Start in Spa, alle sauber durch La Source" style="flex:1;min-width:200px" aria-label="Beschriftung für Bild ${i + 1}">
          </div>`; }).join("")}</div>` : "";
      };
      document.getElementById("rb-up").onclick = async (ev) => {
        const b = ev.currentTarget, files = [...fileIn.files].slice(0, 20), rennen = rennIn.value.trim(), datum = document.getElementById("rb-datum").value;
        if (!rennen) return toast("Bitte das Rennen eintragen");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) return toast("Bitte ein Datum wählen");
        if (!files.length) return toast("Bitte zuerst Bilder auswählen");
        if (anz + files.length > d.max) return toast("Höchstens " + d.max + " Bilder. Bitte erst alte Bilder löschen.");
        b.disabled = true; fileIn.disabled = true;
        const hint = document.getElementById("rb-hint");
        let fertig = 0;
        try {
          for (let i = 0; i < files.length; i++) {
            hint.textContent = "Bild " + (i + 1) + " von " + files.length + " wird verkleinert und hochgeladen …";
            const gross = await bildVerkleinern(files[i], 1920, 0.85), klein = await bildVerkleinern(files[i], 480, 0.8);
            const fd = new FormData(), end = (x) => x.type === "image/webp" ? ".webp" : ".jpg";
            fd.append("bild", gross, "bild" + end(gross));
            fd.append("klein", klein, "klein" + end(klein));
            fd.append("rennen", rennen);
            fd.append("strecke", document.getElementById("rb-strecke").value.trim());
            fd.append("datum", datum);
            fd.append("caption", (wahl.querySelector(`[data-cap="${i}"]`) || {}).value || "");
            const r = await fetch(API + "/rennbilder/upload", { method: "POST", credentials: "same-origin", body: fd });
            let data = {};
            try { data = await r.json(); } catch (e) { /* leer */ }
            if (!r.ok) throw new Error(data.error || "Fehler " + r.status);
            fertig++;
          }
          toast(fertig === 1 ? "Bild hochgeladen" : fertig + " Bilder hochgeladen", true);
          renderRennbilder();
        } catch (e) {
          toast((fertig ? fertig + " hochgeladen, dann Fehler: " : "") + e.message);
          if (fertig) return renderRennbilder();
          b.disabled = false; fileIn.disabled = false; hint.textContent = anz + " von " + d.max + " Bildern";
        }
      };
    }

    box.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      if (!confirm("Bild wirklich löschen? Es verschwindet dann auch von der Rennbilder-Seite.")) return;
      b.disabled = true;
      try { const r = await api("/rennbilder/delete", { method: "POST", body: { id: b.dataset.del } }); toast(r.info, true); renderRennbilder(); }
      catch (e) { toast(e.message); b.disabled = false; }
    });
  }

  /* ---------------- Fahrerprofil ---------------- */
  const KLASSEN = ["", "GT3", "Prototypen", "GT3 & Prototypen"];

  function driverCard(p, name, avatar) {
    const img = p.foto || "";
    return `
      <div class="tp-driver">
        <div class="tp-driver-img${img ? " photo" : ""}">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : avatar ? `<img class="ava" src="${esc(avatar)}" alt="" loading="lazy">` : ICONS.helmet}
          <span class="tp-nr">#${esc(p.nr || "--")}</span></div>
        <div class="tp-driver-b">
          <b>${esc(name)}</b>
          <small>${esc([p.klasse, p.auto].filter(Boolean).join(" · ") || "F2F Motorsport")}${p.land ? " · " + esc(p.land) : ""}</small>
          ${p.text ? `<p class="tp-driver-t">${esc(p.text)}</p>` : ""}
        </div>
      </div>`;
  }

  function profileForm(p) {
    p = p || {};
    const f = (id, label, val, attrs = "", hint = "") => `<div class="tm-row"><label for="pf-${id}">${label}${hint ? `<small>${hint}</small>` : ""}</label><input class="tm-input" id="pf-${id}" value="${esc(val || "")}" ${attrs}></div>`;
    return `
      ${f("nr", "Startnummer", p.nr, 'inputmode="numeric" maxlength="4" placeholder="z. B. 888"')}
      <div class="tm-row"><label for="pf-klasse">Klasse</label><select class="tm-select" id="pf-klasse">${KLASSEN.map(k => `<option value="${k}" ${k === (p.klasse || "") ? "selected" : ""}>${k || "– bitte wählen –"}</option>`).join("")}</select></div>
      ${f("auto", "Lieblingsauto", p.auto, 'maxlength="60" placeholder="z. B. Porsche 911 GT3 R (992)"')}
      ${f("land", "Land / Region", p.land, 'maxlength="40" placeholder="z. B. Saarland, DE"')}
      ${f("iracing", "iRacing-Name", p.iracing, 'maxlength="60"')}
      ${f("foto", "Foto", p.foto, 'type="url" maxlength="400" placeholder="https://…"', "Link zu einem Bild – leer = Discord-Bild")}
      <div class="tm-row"><label for="pf-text">Über mich<small>max. 600 Zeichen</small></label><textarea class="tm-input tm-area" id="pf-text" maxlength="600" rows="5">${esc(p.text || "")}</textarea></div>`;
  }

  const readForm = () => Object.fromEntries(["nr", "klasse", "auto", "land", "iracing", "foto", "text"].map(k => [k, document.getElementById("pf-" + k).value]));

  async function renderProfile() {
    main().innerHTML = panelHead("helmet", "Mein Profil") + '<div id="pf"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("pf");
    let d;
    try { d = await api("/profile/me"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    const st = !d.draft ? ["Noch nicht ausgefüllt", "grey"] : d.pending ? ["Änderungen warten auf Freigabe", "wait"] : ["Öffentlich sichtbar", "live"];
    box.innerHTML = `
      <div class="pf-grid">
        <div class="tm-box">
          <h5>Mein Fahrerprofil <span class="tm-badge ${st[1]}">${st[0]}</span></h5>
          <p class="hint">Nach Freigabe durch die Teamleitung erscheint dein Profil auf der Teamseite unter „Das Raceteam". Bis dahin bleibt die zuletzt freigegebene Version sichtbar.</p>
          ${profileForm(d.draft)}
          <div class="tm-actions">${btn("Speichern", "red", 'id="pf-save"')}</div>
        </div>
        <div>
          <div class="td-label" style="margin-top:0">Vorschau</div>
          <div id="pf-prev" class="pf-prev"></div>
        </div>
      </div>
      <div id="abw-box"></div>`;
    abwFormular(document.getElementById("abw-box"), () => renderProfile());
    const prev = () => (document.getElementById("pf-prev").innerHTML = driverCard(readForm(), ME.user.name, ME.user.avatar));
    prev();
    box.querySelectorAll("input,select,textarea").forEach(el => el.addEventListener("input", prev));
    const save = document.getElementById("pf-save");
    save.onclick = async () => {
      save.disabled = true;
      try { const r = await api("/profile/me", { method: "POST", body: readForm() }); toast(r.info, true); renderProfile(); }
      catch (e) { toast(e.message); save.disabled = false; }
    };
  }

  /* ---------------- Fahrerprofile (Admin) ---------------- */
  async function renderProfilesAdmin(openId) {
    main().innerHTML = panelHead("helmet", "Fahrerprofile", '<span class="tm-badge">Nur Admin</span>') + '<div id="pa"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("pa");
    let d;
    try { d = await api("/admin/profiles"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    const state = (m) => !m.draft ? ["Leer", "grey"] : m.pending ? ["Wartet auf Freigabe", "wait"] : m.pub ? ["Öffentlich", "live"] : ["Ausgeblendet", "grey"];
    box.innerHTML = `
      <p class="tm-muted" style="margin-bottom:12px">Alle Mitglieder mit Team-Rolle. Fahrer pflegen ihr Profil selbst – du gibst frei oder überschreibst alles. Was du speicherst, ist sofort freigegeben. Mit ▲▼ legst du die Reihenfolge fest – so stehen sie auch öffentlich unter „Das Raceteam".</p>
      <div class="pa-list">${d.members.map((m, i) => {
        const [lbl, cls] = state(m);
        return `
          <div class="pa-row${m.id === openId ? " open" : ""}" data-id="${m.id}">
            <div class="pa-line">
            <div class="pa-move">
              <button type="button" data-mv="-1" title="Nach oben" ${i === 0 ? "disabled" : ""}>▲</button>
              <button type="button" data-mv="1" title="Nach unten" ${i === d.members.length - 1 ? "disabled" : ""}>▼</button>
            </div>
            <button class="pa-head" type="button">
              <img class="ta-ava" src="${esc(m.avatar)}" alt="" loading="lazy">
              <b>${esc(m.name)}</b>
              <span class="pa-nr">${m.draft && m.draft.nr ? "#" + esc(m.draft.nr) : ""}</span>
              <span class="tm-badge ${cls}">${lbl}</span>
            </button>
            </div>
            <div class="pa-body"></div>
          </div>`;
      }).join("") || '<p class="tm-muted" style="padding:16px">Keine Mitglieder mit Team-Rolle gefunden – im Admin unter „Team-Rollen" festlegen.</p>'}</div>`;

    const open = (row) => {
      const m = d.members.find(x => x.id === row.dataset.id);
      box.querySelectorAll(".pa-row.open").forEach(r => { if (r !== row) { r.classList.remove("open"); r.querySelector(".pa-body").innerHTML = ""; } });
      row.classList.toggle("open");
      const body = row.querySelector(".pa-body");
      if (!row.classList.contains("open")) { body.innerHTML = ""; return; }
      body.innerHTML = `
        <div class="pf-grid">
          <div>${m.pending ? '<p class="tm-muted" style="margin-bottom:6px">Das Formular zeigt die <b>neue, noch nicht freigegebene</b> Version des Fahrers.</p>' : ""}${profileForm(m.draft || m.pub)}
            <div class="tm-actions">
              ${btn("Speichern & freigeben", "red", 'data-act="save"')}
              ${m.pending ? btn("Änderung freigeben", "sm", 'data-act="approve"') : ""}
              ${m.pub ? btn("Öffentlich ausblenden", "sm", 'data-act="hide"') : ""}
            </div></div>
          <div><div class="td-label" style="margin-top:0">Vorschau</div><div class="pf-prev"></div>
            ${m.pub && m.pending ? `<div class="td-label">Aktuell öffentlich</div><div class="pf-prev">${driverCard(m.pub, m.name, m.avatar)}</div>` : ""}</div>
        </div>`;
      const prev = () => (body.querySelector(".pf-prev").innerHTML = driverCard(readForm(), m.name, m.avatar));
      prev();
      body.querySelectorAll("input,select,textarea").forEach(el => el.addEventListener("input", prev));
      body.querySelectorAll("[data-act]").forEach(b => b.onclick = async () => {
        b.disabled = true;
        try {
          const r = await api("/admin/profile", { method: "POST", body: { uid: m.id, action: b.dataset.act, profile: readForm() } });
          toast(r.info, true); renderProfilesAdmin(m.id);
        } catch (e) { toast(e.message); b.disabled = false; }
      });
    };
    box.querySelectorAll(".pa-head").forEach(h => h.onclick = () => open(h.closest(".pa-row")));
    box.querySelectorAll("[data-mv]").forEach(b => b.onclick = async () => {
      const id = b.closest(".pa-row").dataset.id;
      const i = d.members.findIndex(x => x.id === id), j = i + Number(b.dataset.mv);
      if (j < 0 || j >= d.members.length) return;
      const ids = d.members.map(x => x.id);
      [ids[i], ids[j]] = [ids[j], ids[i]];
      try { await api("/admin/profile/order", { method: "POST", body: { order: ids } }); renderProfilesAdmin(); }
      catch (e) { toast(e.message); }
    });
    if (openId) { const r = box.querySelector(`.pa-row[data-id="${openId}"]`); if (r) { r.classList.remove("open"); open(r); } }
  }

  /* ---------------- Abwesenheiten ---------------- */
  const GRUENDE = { urlaub: "🏖️ Im Urlaub", nv: "⛔ Nicht verfügbar", keinezeit: "⏳ Keine Zeit", sonst: "✏️ Sonstiges", keine: "🔒 Keine Angabe" };
  const wann = (ms) => new Date(ms).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + " Uhr";

  function abwFormular(el, nachher, vs) {
    const heute = new Date().toLocaleDateString("sv-SE");
    el.innerHTML = `
      <div class="tm-box" style="margin-top:16px">
        <h5>Abwesenheit eintragen</h5>
        <p class="hint">${vs ? "Erscheint unter „Abwesenheiten“. Bevor etwas im Team-Discord gepostet wird, siehst du die Nachricht." : "Wird im Team-Discord gepostet und erscheint unter „Abwesenheiten\"."} In Discord geht es auch mit <b>/abwesend</b>.</p>
        <div class="tm-row"><label for="ab-grund">Grund</label>
          <select class="tm-select" id="ab-grund">${Object.entries(GRUENDE).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
        <div class="tm-row"><label for="ab-text">Hinweis<small>optional</small></label><input class="tm-input" id="ab-text" maxlength="120" placeholder="z. B. Familienfeier, Spätschicht …"></div>
        <div class="tm-row"><div class="lbl">Von</div><div class="ka-when ab-when"><input class="tm-input" id="ab-vd" type="date" value="${heute}"><input class="tm-input" id="ab-vz" type="time" value="00:00"></div></div>
        <div class="tm-row"><div class="lbl">Bis</div><div class="ka-when ab-when"><input class="tm-input" id="ab-bd" type="date" value="${heute}"><input class="tm-input" id="ab-bz" type="time" value="23:59"></div></div>
        <div class="tm-actions">${btn("Eintragen", "red", 'id="ab-save"')}</div>
      </div>`;
    const b = document.getElementById("ab-save");
    b.onclick = async () => {
      const v = (id) => document.getElementById(id).value;
      const daten = { grund: v("ab-grund"), text: v("ab-text"), von: v("ab-vd") + "T" + v("ab-vz"), bis: v("ab-bd") + "T" + v("ab-bz") };
      b.disabled = true;
      try {
        // NEU (18.12.2026): erst zeigen, was in Discord gepostet würde
        const vor = vs ? await api("/abwesend", { method: "POST", body: { ...daten, vorschau: true } }) : null;
        if (vor && vor.vorschau && vor.vorschau.length) {
          b.disabled = false;
          await dvDialog({ titel: "Abwesenheit eintragen", text: "Diese Nachricht geht in den Abwesenheiten-Kanal:", nachrichten: vor.vorschau,
            knoepfe: [{ t: "Abbrechen" }, { t: "Nur eintragen", w: "still" }, { t: "Eintragen und senden", w: "senden", rot: true }],
            aktion: async (w) => { const r = await api("/abwesend", { method: "POST", body: { ...daten, ...(w === "still" ? { still: true } : {}) } }); toast(w === "still" ? "Abwesenheit eingetragen, ohne Discord" : r.info, true); nachher(); } });
          return;
        }
        const r = await api("/abwesend", { method: "POST", body: daten });
        toast(r.info, true); nachher();
      } catch (e) { toast(e.message); b.disabled = false; }
    };
  }

  async function renderAbwesend() {
    main().innerHTML = panelHead("clock", "Abwesenheiten") + '<div id="abw"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("abw");
    let d;
    try { d = await api("/abwesend"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    const now = Date.now();
    const zeile = (a) => `
      <div class="ab-row${a.von <= now ? " jetzt" : ""}">
        <span class="ab-dot"></span>
        <div class="ab-main"><b>${esc(a.name)}</b><small>${GRUENDE[a.grund] || ""}${a.text ? " · " + esc(a.text) : ""}</small></div>
        <div class="ab-zeit">${wann(a.von)}<br><span>bis</span> ${wann(a.bis)}</div>
        ${a.uid === d.me || ME.isAdmin ? btn("✕", "sm", `data-abdel="${a.id}" title="Löschen"`) : "<span></span>"}
      </div>`;
    const jetzt = d.list.filter(a => a.von <= now), bald = d.list.filter(a => a.von > now);
    box.innerHTML = `
      <div class="td-label" style="margin-top:0">Gerade abwesend</div>
      <div class="ta-list">${jetzt.length ? jetzt.map(zeile).join("") : '<p class="tm-muted" style="padding:14px 16px">🏁 Alle an Bord!</p>'}</div>
      <div class="td-label">Demnächst</div>
      <div class="ta-list">${bald.length ? bald.map(zeile).join("") : '<p class="tm-muted" style="padding:14px 16px">Nichts geplant.</p>'}</div>
      <div id="abw-form"></div>`;
    abwFormular(document.getElementById("abw-form"), () => renderAbwesend(), !!d.vorschau);
    box.querySelectorAll("[data-abdel]").forEach(b => b.onclick = async () => {
      try {
        // NEU (18.12.2026): bei einer laufenden Abwesenheit postet der Bot „ist wieder da“ – vorher zeigen
        const vor = d.vorschau ? await api("/abwesend/delete", { method: "POST", body: { id: b.dataset.abdel, vorschau: true } }) : null;
        if (vor && vor.vorschau && vor.vorschau.length) {
          await dvDialog({ titel: "Abwesenheit löschen", text: "Beim Löschen kann diese Nachricht in den Abwesenheiten-Kanal gehen:", nachrichten: vor.vorschau,
            knoepfe: [{ t: "Abbrechen" }, { t: "Nur löschen", w: "still" }, { t: "Löschen und senden", w: "senden", rot: true }],
            aktion: async (w) => { const r = await api("/abwesend/delete", { method: "POST", body: { id: b.dataset.abdel, ...(w === "still" ? { still: true } : {}) } }); toast(r.info || "Gelöscht", r.ok !== false); renderAbwesend(); } });
          return;
        }
        if (!confirm("Abwesenheit löschen?")) return;
        const r = await api("/abwesend/delete", { method: "POST", body: { id: b.dataset.abdel } }); toast(r.info || "Gelöscht", r.ok !== false); renderAbwesend();
      } catch (e) { toast(e.message); }
    });
  }

  /* ---------------- Discord-Posts aus Garage 61 (Admin) ---------------- */
  const POST_INFO = {
    rekord:   { t: "🏆 Neuer Teamrekord", h: "Wird ein Teamrekord gebrochen, kommt sofort ein Post mit alter und neuer Zeit und Abstand. Runden mit und ohne BoP werden getrennt gewertet und getrennt gepostet. Geprüft wird alle 10 Minuten (nachts Mo–Fr von 1 bis 6 Uhr alle 20).", wann: "sofort", abstand: true },
    buch:     { t: "📖 Rekordbuch", h: "Alle Teamrekorde der Rennstrecke, pro Auto und getrennt mit und ohne BoP. Kommt automatisch vor jedem Rennen aus dem Kalender, für die Strecke genau dieses Rennens.", wann: "rennen", abstand: true },
    besten:   { t: "📊 Bestenliste vor dem Rennen", h: "Die Besten des Teams auf der Strecke vom nächsten Rennen, mit Abstand zur Bestzeit.", wann: "tage", abstand: true, plaetze: true },
    karte:    { t: "👤 Fahrerkarte", h: "Bestzeiten pro Fahrer mit Abstand zum Teamrekord. Automatisch am 1. des Monats für jeden, der im Vormonat eine neue Bestzeit gefahren ist.", wann: "monat", abstand: true },
    monat:    { t: "📅 Monatsrückblick", h: "Gebrochene Rekorde, meiste Runden, größter Sprung und Fahrer des Monats. Automatisch am 1. des Monats.", wann: "monat" },
    konstanz: { t: "🎯 Konstanz-Wertung", h: "Wer fährt die gleichmäßigsten Runden? Saubere Runden der letzten 7 Tage, mindestens 10 auf einer Kombi.", wann: "woche", plaetze: true },
    vorb:     { t: "🏁 Rennvorbereitung", h: "Vor dem nächsten Rennen: wer schon auf der Strecke trainiert hat, wer noch nicht und wer am schnellsten ist.", wann: "tage" },
  };
  const WTAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
  const ANZAHL = { buch: ["Fahrer pro Auto", "1 = nur Rekordhalter"], besten: ["Fahrer pro Auto", ""], karte: ["Strecken pro Karte", ""], monat: ["Fahrer pro Liste", "Rekorde, meiste Runden"], konstanz: ["Anzahl Fahrer", ""], vorb: ["Namen bei „schon trainiert“", "Rest als „+X weitere“"] };
  const PLATZHALTER = { rekord: "{strecke} {auto} {fahrer}", buch: "{strecke}", besten: "{strecke}", karte: "{fahrer}", monat: "{monat}", konstanz: "", vorb: "{strecke} {rennen}" };

  // Discord-Markdown (das Nötigste) für die Vorschau
  function dcMd(t) {
    let s = esc(t || "");
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    const out = [];
    let q = [];
    for (const z of s.split("\n")) {
      if (z.startsWith("&gt; ")) { q.push(z.slice(5)); continue; }
      if (q.length) { out.push(`<div class="dc-q">${q.join("<br>")}</div>`); q = []; }
      out.push(z);
    }
    if (q.length) out.push(`<div class="dc-q">${q.join("<br>")}</div>`);
    return out.join("<br>").replace(/<\/div><br>/g, "</div>");
  }

  function dcRender(r, roles) {
    if (!r.ok) return `<div class="dc-leer">${esc(r.info || "Keine Vorschau")}</div>`;
    const rolle = (id) => (roles.find(x => x.id === id) || {}).name || "Rolle";
    const content = r.content ? `<div class="dc-txt">${r.content.replace(/<@&(\d+)>/g, (_, id) => `<span class="dc-ping">@${esc(rolle(id))}</span>`)}</div>` : "";
    const embeds = (r.embeds || []).map(e => {
      const farbe = e.color != null ? "#" + Number(e.color).toString(16).padStart(6, "0") : "#1e1f22";
      const felder = (e.fields || []).map(f => `<div class="dc-f${f.inline ? " in" : ""}"><b>${dcMd(f.name === "​" ? "" : f.name)}</b><div>${dcMd(f.value)}</div></div>`).join("");
      const zeitTxt = e.timestamp ? new Date(e.timestamp).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
      return `<div class="dc-emb" style="border-left-color:${farbe}">
        <div class="dc-in">
          ${e.author ? `<div class="dc-au">${e.author.icon_url ? `<img src="${esc(e.author.icon_url)}" alt="">` : ""}${esc(e.author.name)}</div>` : ""}
          ${e.title ? `<div class="dc-ti">${dcMd(e.title)}</div>` : ""}
          ${e.description ? `<div class="dc-de">${dcMd(e.description)}</div>` : ""}
          ${felder ? `<div class="dc-fs">${felder}</div>` : ""}
          ${e.footer || zeitTxt ? `<div class="dc-fu">${e.footer ? esc(e.footer.text) : ""}${e.footer && zeitTxt ? " • " : ""}${zeitTxt}</div>` : ""}
        </div>
        ${e.thumbnail ? `<img class="dc-th" src="${esc(e.thumbnail.url)}" alt="">` : ""}
      </div>`;
    }).join("");
    return `<div class="dc-msg"><img class="dc-av" src="/team/bilder/f2f-logo.png" alt=""><div class="dc-body"><div class="dc-name">F2F Bot <span>APP</span> <i>Heute</i></div>${content}${embeds}</div></div>`;
  }

  async function renderPosts() {
    main().innerHTML = panelHead("trophy", "G61-Posts", '<span class="tm-badge">Garage 61</span>') + '<div id="dp"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("dp");
    let d;
    try { d = await api("/admin/posts"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    const P = d.posts, db = d.db, roles = d.roles || [];
    const opts = (list, val) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? "selected" : ""}>${esc(l)}</option>`).join("");
    const kanal = (k) => `<select class="tm-select" data-k="${k}" data-f="channel"><option value="">Kanal wählen</option>${opts(d.channels.map(c => [c.id, "# " + c.name]), P[k].channel)}</select>`;
    const bopSel = (k) => `<select class="tm-select" data-k="${k}" data-f="bop">${opts([["aktuell", "📅 Aktuelle BoP (diese Season)"], ["allzeit", "📚 Allzeit (alle Seasons)"], ...(k === "karte" ? [] : [["beide", "Beides zeigen"]])], P[k].bop)}</select>`;
    const zahl = (k, f, lo, hi, nach) => `<input class="tm-input" type="number" data-k="${k}" data-f="${f}" min="${lo}" max="${hi}" value="${P[k][f]}" style="max-width:90px"> <span class="tm-muted">${nach}</span>`;
    const stunde = (k) => `<select class="tm-select" data-k="${k}" data-f="stunde" style="width:auto">${opts(Array.from({ length: 24 }, (_, h) => [h, String(h).padStart(2, "0") + ":00 Uhr"]), P[k].stunde)}</select>`;
    const sw = (k, f, label, an) => `<label class="tm-switch"><input type="checkbox" data-k="${k}" data-f="${f}" ${an ? "checked" : ""}><span class="s"></span>${label}</label>`;
    const wann = (k) => {
      const w = POST_INFO[k].wann;
      if (w === "sofort") return '<span class="tm-muted">sofort, sobald ein Rekord fällt</span>';
      if (w === "woche") return `<div style="display:flex;gap:8px;flex-wrap:wrap"><select class="tm-select" data-k="${k}" data-f="tag" style="width:auto">${opts(WTAGE.map((t, i) => [i + 1, t]), P[k].tag)}</select>${stunde(k)}</div>`;
      if (w === "tage") return zahl(k, "tage", 1, 14, "Tage vor dem Rennen");
      if (w === "rennen") return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${zahl(k, "tage", 1, 14, "Tag(e) vor jedem Rennen um")}${stunde(k)}</div>`;
      return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="tm-muted">am 1. um</span>${stunde(k)}</div>`;
    };
    const strecken = `<option value="">Strecke vom nächsten Rennen</option>${opts(db.strecken.map(s => [s.id, s.tn]), "")}`;
    const extra = (k) => {
      if (k === "buch" || k === "besten" || k === "vorb") return `<select class="tm-select" data-x="${k}" data-f="track" style="width:auto;max-width:100%">${strecken}</select>`;
      if (k === "karte") return `<select class="tm-select" data-x="${k}" data-f="fahrer" style="width:auto"><option value="">Alle mit neuer Bestzeit</option>${opts(db.fahrer.map(f => [f.d, f.n]), "")}</select><select class="tm-select" data-x="${k}" data-f="monat" style="width:auto">${opts([["vormonat", "Letzter Monat"], ["dieser", "Dieser Monat"]], "vormonat")}</select>`;
      if (k === "monat") return `<select class="tm-select" data-x="${k}" data-f="monat" style="width:auto">${opts([["vormonat", "Letzter Monat"], ["dieser", "Dieser Monat bis jetzt"]], "vormonat")}</select>`;
      return "";
    };
    const aussehen = (k) => {
      const x = P[k], t = x.teile || {}, i = POST_INFO[k];
      return `<details class="dp-anp"><summary>🎨 Aussehen anpassen</summary>
        <div class="tm-row"><label>Titel<small>leer = Standard${PLATZHALTER[k] ? " · Platzhalter: " + esc(PLATZHALTER[k]) : ""}</small></label>
          <div><input class="tm-input" data-k="${k}" data-f="titel" maxlength="120" value="${esc(x.titel)}" placeholder="Standard-Titel"></div></div>
        <div class="tm-row"><label>Ansage<small>optional, steht oben im Post</small></label>
          <div><textarea class="tm-input" data-k="${k}" data-f="text" rows="2" maxlength="600" placeholder="z. B. Starke Leistung, Jungs!">${esc(x.text)}</textarea></div></div>
        <div class="tm-row"><div class="lbl">Farbe<small>Balken links</small></div>
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <label class="tm-switch"><input type="checkbox" data-k="${k}" data-f="eigenfarbe" ${x.farbe ? "checked" : ""}><span class="s"></span>Eigene Farbe</label>
            <input type="color" class="dp-farbe" data-k="${k}" data-f="farbe" value="${esc(x.farbe || "#e11324")}"></div></div>
        <div class="tm-row"><div class="lbl">Rolle pingen</div>
          <div><select class="tm-select" data-k="${k}" data-f="ping"><option value="">niemanden pingen</option>${opts(roles.map(r => [r.id, "@" + r.name]), x.ping)}</select></div></div>
        ${ANZAHL[k] ? `<div class="tm-row"><div class="lbl">${esc(ANZAHL[k][0])}${ANZAHL[k][1] ? `<small>${esc(ANZAHL[k][1])}</small>` : ""}</div><div><input class="tm-input" type="number" data-k="${k}" data-f="plaetze" min="1" max="15" value="${x.plaetze}" style="max-width:90px"> <span class="tm-muted">1 bis 15</span></div></div>` : ""}
        <div class="tm-row"><div class="lbl">Bausteine</div>
          <div style="display:flex;flex-direction:column;gap:12px">
            ${sw(k, "t:bop", "BOP-Angaben (⚖️)", t.bop !== false)}
            ${i.abstand ? sw(k, "t:abstand", "Abstand zur Bestzeit", t.abstand !== false) : ""}
            ${sw(k, "t:link", "Link zu Garage 61", t.link !== false)}
            ${sw(k, "t:fuss", "Fußzeile mit Datum", t.fuss !== false)}
          </div></div>
      </details>`;
    };
    const r = d.rennen;
    const rennTxt = r ? `${esc(r.title)} am ${fmtDate(new Date(r.at).toISOString())}${r.track ? " · " + esc(r.track) : ""} → ${r.strecke ? "<b>" + esc(r.strecke) + "</b>" : '<span class="tm-err">noch keine Runden auf dieser Strecke</span>'}` : "kein Rennen im Kalender";

    box.innerHTML = `
      <div class="tm-box">
        <h5>Rekord-Datenbank</h5>
        <p class="hint">Holt die Rundenzeiten aus Garage 61 (alle 10 Minuten, nachts Mo–Fr von 1 bis 6 Uhr alle 20 · nur Strecken mit neuen Runden). Alle Posts, die Bestenliste und die Startseite lesen daraus.</p>
        <div class="tm-status" style="margin-top:14px">
          <div class="tm-stat"><span class="tm-dot ${d.ready && !db.fehler ? "" : "off"}"></span><div><b>${db.kombis} Strecke/Auto-Kombis</b><div class="tm-muted">${db.offen ? db.offen + " warten noch" : "alles aktuell"}${db.lauf ? " · Stand " + fmtDate(db.lauf) : ""}</div></div></div>
          <div class="tm-stat"><span class="tm-dot ${r && r.strecke ? "" : "off"}"></span><div><b>Nächstes Rennen</b><div class="tm-muted">${rennTxt}</div></div></div>
        </div>
        ${!d.ready ? '<p class="tm-err" style="margin-top:12px">Garage 61 ist noch nicht eingerichtet (Schlüssel und Team unter Verwaltung → Discord-Posts → Garage 61).</p>' : ""}
        ${db.fehler ? `<p class="tm-err" style="margin-top:12px">Letzter Fehler (${fmtDate(db.fehlerAt)}): ${esc(db.fehler)}</p>` : ""}
        ${db.bremse ? `<p class="tm-muted" style="margin-top:8px">Letzte Bremse von Garage 61 (${fmtDate(db.bremse.at)} · ${esc(db.bremse.path)}): ${esc(db.bremse.hdr || "keine Limit-Angaben mitgeschickt")}</p>` : ""}
        ${db.umbau ? `<p class="tm-muted" style="margin-top:8px">🔄 Bestzeiten werden neu geprüft – noch ${db.offen} Kombis offen. Bis dahin keine Rekord-Posts.</p>` : ""}
        ${db.voll ? `<p class="tm-muted" style="margin-top:8px">Hinweis (${fmtDate(db.voll)}): Garage 61 hat bei einer Kombi das Maximum von 300 Runden geliefert – ältere Runden könnten fehlen.</p>` : ""}
        ${db.kontingent ? `<p class="tm-muted" style="margin-top:8px">laps-Kontingent: <b>${esc(String(db.kontingent.rest))}</b> übrig (Stand ${fmtDate(db.kontingent.at)})${db.kontingent.hdr ? " · " + esc(db.kontingent.hdr) : ""}</p>` : ""}
        <div class="tm-actions" style="margin-top:12px">${btn("Daten holen", "sm", 'id="dp-scan"')}</div>
      </div>
      ${Object.keys(POST_INFO).map(k => `
      <details class="tm-box dp-post" id="dp-${k}">
        <summary><h5>${esc(POST_INFO[k].t)}</h5><span class="dp-st ${P[k].on ? "an" : ""}" data-st="${k}">${P[k].on ? "Aktiv" : "Aus"}</span><span class="dp-ch" data-chn="${k}">${P[k].channel ? "# " + esc((d.channels.find(c => c.id === P[k].channel) || {}).name || "") : "kein Kanal"}</span></summary>
        <p class="hint">${esc(POST_INFO[k].h)}</p>
        <div class="tm-row"><div class="lbl">Automatisch</div>${sw(k, "on", "An", P[k].on)}</div>
        <div class="tm-row"><div class="lbl">Discord-Kanal</div><div>${kanal(k)}</div></div>
        ${"bop" in P[k] ? `<div class="tm-row"><div class="lbl">Wertung<small>wird im Post angezeigt</small></div><div>${bopSel(k)}</div></div>` : ""}
        <div class="tm-row"><div class="lbl">Wann</div><div>${wann(k)}</div></div>
        ${aussehen(k)}
        <div class="tm-row"><div class="lbl">Vorschau<small>live, wird nicht gepostet</small></div>
          <div><div class="tm-actions" style="flex-wrap:wrap;margin-bottom:10px">${extra(k)}${btn("Jetzt senden", "sm red", `data-send="${k}"`)}</div>
          <div class="dc-wrap" data-prev="${k}"><div class="dc-leer">Lädt …</div></div>
          <p class="tm-muted" style="margin-top:8px">Zuletzt gesendet: ${d.last[k] ? fmtDate(d.last[k].at) + " · " + esc(d.last[k].info) : "noch nie"}</p></div></div>
      </details>`).join("")}
      <div class="tm-savebar" id="dp-bar"><span>Alles gespeichert</span>${btn("Speichern", "red", 'id="dp-save"')}</div>`;

    let dirty = false;
    // Status im eingeklappten Kopf mitziehen
    box.querySelectorAll('[data-f="on"]').forEach(el => el.addEventListener("change", () => { const st = box.querySelector(`[data-st="${el.dataset.k}"]`); if (st) { st.classList.toggle("an", el.checked); st.textContent = el.checked ? "Aktiv" : "Aus"; } }));
    box.querySelectorAll('[data-f="channel"]').forEach(el => el.addEventListener("change", () => { const ch = box.querySelector(`[data-chn="${el.dataset.k}"]`); if (ch) ch.textContent = el.value ? el.selectedOptions[0].text : "kein Kanal"; }));
    const markDirty = () => { dirty = true; const b = document.getElementById("dp-bar"); b.classList.add("dirty"); b.querySelector("span").textContent = "Ungespeicherte Änderungen"; };

    // Einstellungen eines Posts aus dem Formular lesen
    const lesen = (k) => {
      const o = JSON.parse(JSON.stringify(P[k]));
      o.teile = { ...(o.teile || {}) };
      let eigen = false, farbe = "";
      box.querySelectorAll(`[data-k="${k}"]`).forEach(el => {
        const f = el.dataset.f;
        if (f === "eigenfarbe") { eigen = el.checked; return; }
        if (f === "farbe") { farbe = el.value; return; }
        if (f.startsWith("t:")) { o.teile[f.slice(2)] = el.checked; return; }
        o[f] = el.type === "checkbox" ? el.checked : (["channel", "bop", "titel", "text", "ping"].includes(f) ? el.value : Number(el.value));
      });
      o.farbe = eigen ? farbe : "";
      return o;
    };
    const sammeln = () => Object.fromEntries(Object.keys(POST_INFO).map(k => [k, lesen(k)]));
    const speichern = async () => { await api("/admin/posts", { method: "POST", body: { posts: sammeln() } }); dirty = false; };

    // Live-Vorschau (nacheinander laden, damit Garage 61 nicht überrannt wird)
    const prevT = {}, prevNr = {};
    const vorschau = async (k) => {
      const ziel = box.querySelector(`[data-prev="${k}"]`);
      const body = { art: k, pc: lesen(k) };
      box.querySelectorAll(`[data-x="${k}"]`).forEach(el => { body[el.dataset.f] = el.value; });
      const nr = (prevNr[k] || 0) + 1; prevNr[k] = nr;
      ziel.classList.add("laedt");
      try {
        const x = await api("/admin/posts/vorschau", { method: "POST", body });
        if (prevNr[k] === nr) ziel.innerHTML = dcRender(x, roles);
      } catch (e) { if (prevNr[k] === nr) ziel.innerHTML = `<div class="dc-leer">${esc(e.message)}</div>`; }
      ziel.classList.remove("laedt");
    };
    const spaeter = (k) => { clearTimeout(prevT[k]); prevT[k] = setTimeout(() => vorschau(k), 500); };
    box.querySelectorAll("[data-k]").forEach(el => {
      const k = el.dataset.k;
      el.addEventListener("input", () => { markDirty(); spaeter(k); });
      el.addEventListener("change", () => { markDirty(); spaeter(k); });
    });
    box.querySelectorAll("[data-x]").forEach(el => el.addEventListener("change", () => spaeter(el.dataset.x)));
    (async () => { for (const k of Object.keys(POST_INFO)) await vorschau(k); })();

    const sb = document.getElementById("dp-save");
    sb.onclick = async () => {
      sb.disabled = true;
      try { await speichern(); toast("Gespeichert", true); renderPosts(); }
      catch (e) { toast(e.message); sb.disabled = false; }
    };
    const sc = document.getElementById("dp-scan");
    sc.onclick = async () => {
      sc.disabled = true;
      try { const x = await api("/admin/posts/scan", { method: "POST" }); toast(x.info || "Erledigt", x.ok); renderPosts(); }
      catch (e) { toast(e.message); sc.disabled = false; }
    };
    box.querySelectorAll("[data-send]").forEach(b => b.onclick = async () => {
      const k = b.dataset.send, body = { art: k };
      box.querySelectorAll(`[data-x="${k}"]`).forEach(el => { body[el.dataset.f] = el.value; });
      b.disabled = true;
      try {
        if (dirty) await speichern();
        const x = await api("/admin/posts/send", { method: "POST", body });
        toast(x.info || "Erledigt", x.ok);
        b.disabled = false;
      } catch (e) { toast(e.message); b.disabled = false; }
    });
  }

  /* ---------------- Rennkalender + Discord-Events (Admin) ---------------- */
  async function renderKalenderAdmin() {
    main().innerHTML = panelHead("calendar", "Rennkalender", '<span class="tm-badge">Nur Admin</span>') + '<div id="ka"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("ka");
    let d;
    try { d = await api("/admin/kalender"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    const tag = (iso) => new Date(iso).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
    const heute = new Date().toISOString().slice(0, 10);
    box.innerHTML = `
      <p class="tm-muted" style="margin-bottom:12px">Alle kommenden Termine aus deinem Rennkalender (<a class="ka-link" href="#streamkalender">Streamkalender</a>) und deine eigenen F2F-Einträge. Mit einem Klick legt der Bot daraus ein Discord-Event auf dem F2F-Server an.</p>
      <div class="ta-list ka-list">${d.entries.length ? d.entries.map(e => `
        <div class="ka-row" data-key="${esc(e.key)}">
          <div class="ka-date"><b>${tag(e.at)}</b><small>${esc(e.time || "")} Uhr</small></div>
          <div class="ka-main"><b>${esc(e.title)}</b><small>${esc([e.type, e.track, e.quelle === "eigen" ? "eigener Eintrag" : "aus dem Rennkalender"].filter(Boolean).join(" · "))}</small></div>
          <div class="ka-act">
            ${e.eventId
              ? `<a class="tm-badge live" href="https://discord.com/events/${d.guild}/${e.eventId}" target="_blank" rel="noopener">✓ Discord-Event</a>${btn("Event löschen", "sm", 'data-kev="del"')}`
              : btn(ICONS.discord + " Als Discord-Event", "sm red", 'data-kev="add"')}
            ${e.quelle === "eigen" ? btn("✕", "sm", 'data-kdel="1" title="Eintrag löschen"') : ""}
          </div>
        </div>`).join("") : '<p class="tm-muted" style="padding:16px">Keine kommenden Termine.</p>'}</div>

      <div class="tm-box" style="margin-top:16px">
        <h5>Eigener Eintrag</h5>
        <p class="hint">Für Trainings, Meetings oder Rennen, die nicht in deinem Rennkalender stehen.</p>
        <div class="tm-row"><label for="ke-title">Titel</label><input class="tm-input" id="ke-title" maxlength="100" placeholder="z. B. Teamtraining Spa"></div>
        <div class="tm-row"><div class="lbl">Wann</div><div class="ka-when">
          <input class="tm-input" id="ke-date" type="date" value="${heute}">
          <input class="tm-input" id="ke-time" type="time" value="20:00">
          <select class="tm-select" id="ke-dauer">${[0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 24].map(h => `<option value="${h}" ${h === 2 ? "selected" : ""}>${String(h).replace(".", ",")} Std.</option>`).join("")}</select>
        </div></div>
        <div class="tm-row"><label for="ke-type">Typ</label><select class="tm-select" id="ke-type">${["Training", "Rennen", "Meeting", "Termin"].map(t => `<option>${t}</option>`).join("")}</select></div>
        <div class="tm-row"><label for="ke-track">Strecke / Ort<small>optional</small></label><input class="tm-input" id="ke-track" maxlength="100" placeholder="z. B. Spa-Francorchamps"></div>
        <div class="tm-row"><label for="ke-desc">Beschreibung<small>optional</small></label><textarea class="tm-input tm-area" id="ke-desc" maxlength="900" rows="3"></textarea></div>
        <div class="tm-row"><div class="lbl">Discord</div><label class="tm-switch"><input type="checkbox" id="ke-dc" checked><span class="s"></span>Gleich als Discord-Event anlegen</label></div>
        <div class="tm-actions">${btn("Eintrag speichern", "red", 'id="ke-save"')}</div>
      </div>`;

    const call = async (b, path, body) => {
      b.disabled = true;
      try { const r = await api(path, { method: "POST", body }); toast(r.info || "Erledigt", r.ok !== false); renderKalenderAdmin(); }
      catch (e) { toast(e.message); b.disabled = false; }
    };
    box.querySelectorAll("[data-kev]").forEach(b => b.onclick = () => {
      const key = b.closest(".ka-row").dataset.key;
      if (b.dataset.kev === "del" && !confirm("Discord-Event wirklich löschen?")) return;
      call(b, b.dataset.kev === "del" ? "/admin/kalender/event/delete" : "/admin/kalender/event", { key });
    });
    box.querySelectorAll("[data-kdel]").forEach(b => b.onclick = () => {
      if (!confirm("Eigenen Eintrag löschen? Ein Discord-Event dazu wird mit gelöscht.")) return;
      call(b, "/admin/kalender/eigen/delete", { key: b.closest(".ka-row").dataset.key });
    });
    const sv = document.getElementById("ke-save");
    sv.onclick = () => call(sv, "/admin/kalender/eigen", {
      title: document.getElementById("ke-title").value, date: document.getElementById("ke-date").value,
      time: document.getElementById("ke-time").value, dauer: Number(document.getElementById("ke-dauer").value),
      type: document.getElementById("ke-type").value, track: document.getElementById("ke-track").value,
      desc: document.getElementById("ke-desc").value, discord: document.getElementById("ke-dc").checked,
    });
  }

  /* ---------------- Links ---------------- */
  const domain = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };

  async function renderLinks() {
    main().innerHTML = panelHead("link", "Links") + '<div id="lk"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    if (ME.isAdmin) document.querySelector(".td-head").insertAdjacentHTML("beforeend", `<a class="tm-btn sm" href="#team-zugang/links"><span>Links bearbeiten</span></a>`);
    const box = document.getElementById("lk");
    let d;
    try { d = await api("/links"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    box.innerHTML = d.links.length ? `<div class="lk-grid">${d.links.map(l => `
      <a class="lk-card" href="${esc(l.url)}" target="_blank" rel="noopener">
        <span class="lk-ic">${esc((l.title || "?").charAt(0).toUpperCase())}</span>
        <span class="lk-txt"><b>${esc(l.title)}</b>${l.desc ? `<small>${esc(l.desc)}</small>` : ""}<em>${esc(domain(l.url))}</em></span>
        <span class="lk-go">${ICONS.ext}</span>
      </a>`).join("")}</div>` : '<div class="tm-box tm-soon"><div class="big">Noch leer</div><p>Hier erscheinen wichtige Links fürs Team.</p></div>';
  }

  /* ---------------- Discord-Aktivität (nur Admin) ---------------- */
  const ago = (iso) => {
    if (!iso) return "nie";
    const d = Math.floor((Date.now() - Date.parse(iso)) / 864e5);
    return d <= 0 ? "heute" : d === 1 ? "gestern" : `vor ${d} Tagen`;
  };

  async function renderActivity() {
    main().innerHTML = panelHead("activity", "Discord-Aktivität", '<span class="tm-badge">Nur Admin</span>') + '<div id="act"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("act");
    let d;
    try { d = await api("/admin/activity"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }

    const runBtn = btn("Jetzt aktualisieren", "sm", 'id="act-run"');
    if (!d.ready) {
      box.innerHTML = `<div class="tm-box tm-soon"><div class="big">Noch keine Daten</div><p>Die Auswertung läuft automatisch alle 12 Stunden. Beim ersten Mal werden die Nachrichten der letzten 30 Tage gezählt.</p><div class="tm-actions" style="justify-content:center;margin-top:18px">${runBtn}</div></div>`;
      bindRun();
      return;
    }

    let onlyTeam = localStorage.getItem("f2f-act-team") === "1";
    const draw = () => {
      const rows = d.members.filter(m => !onlyTeam || m.team).sort((a, b) => b.m30 - a.m30 || b.m7 - a.m7 || a.name.localeCompare(b.name));
      const max = Math.max(1, ...rows.map(r => r.m30));
      const state = (m) => {
        const days = m.last ? (Date.now() - Date.parse(m.last)) / 864e5 : Infinity;
        return days <= 7 ? ["aktiv", "Aktiv"] : days <= 21 ? ["ruhig", "Ruhig"] : ["inaktiv", "Inaktiv"];
      };
      const head = `<div class="ta-row ta-head"><span></span><span>Mitglied</span><span>Anteil (30 Tage)</span><span class="r-al">Nachr. 7 Tage</span><span class="r-al">Nachr. 30 Tage</span><span class="c-al">Status</span><span class="r-al">Zuletzt aktiv</span></div>`;
      document.getElementById("act-list").innerHTML = head + (rows.length ? rows.map(m => {
        const [cls, lbl] = state(m);
        return `
          <div class="ta-row ${cls}">
            <img class="ta-ava" src="${esc(m.avatar)}" alt="" loading="lazy">
            <div class="ta-name"><b>${esc(m.name)}</b>${m.team ? '<span class="tm-badge">Team</span>' : ""}</div>
            <div class="ta-bar"><i style="width:${Math.round(m.m30 / max * 100)}%"></i></div>
            <div class="ta-num"><b>${m.m7}</b><small>7 Tage</small></div>
            <div class="ta-num"><b>${m.m30}</b><small>30 Tage</small></div>
            <div class="ta-stc"><span class="ta-st">${lbl}</span></div>
            <div class="ta-last">${ago(m.last)}</div>
          </div>`;
      }).join("") : '<p class="tm-muted" style="padding:16px">Keine Mitglieder gefunden.</p>');
    };

    box.innerHTML = `
      <div class="tm-box ta-top">
        <div>
          <div class="ta-upd">Letzte Aktualisierung: <b>${fmtDate(d.updated)}</b></div>
          <div class="tm-muted">Automatisch alle 12 Stunden · ${d.channels || 0} Kanäle · gezählt werden geschriebene Nachrichten${d.complete ? "" : ' · <span class="tm-err">noch nicht alle Kanäle durch</span>'}</div>
          ${d.membersError ? `<div class="tm-err" style="margin-top:6px">${esc(d.membersError)}</div>` : ""}
        </div>
        <div class="tm-actions">
          <label class="tm-switch"><input type="checkbox" id="act-team" ${onlyTeam ? "checked" : ""}><span class="s"></span>Nur Team</label>
          ${runBtn}
        </div>
      </div>
      <div class="ta-legend"><span class="aktiv">Aktiv</span> letzte 7 Tage <span class="ruhig">Ruhig</span> 8–21 Tage <span class="inaktiv">Inaktiv</span> länger / nie</div>
      <div class="ta-list" id="act-list"></div>`;
    draw();
    document.getElementById("act-team").onchange = (e) => {
      onlyTeam = e.target.checked;
      try { localStorage.setItem("f2f-act-team", onlyTeam ? "1" : "0"); } catch (x) { /* egal */ }
      draw();
    };
    bindRun();

    function bindRun() {
      const b = document.getElementById("act-run");
      b.onclick = async () => {
        b.disabled = true;
        try { const r = await api("/admin/activity/run", { method: "POST" }); toast(r.info, true); renderActivity(); }
        catch (e) { toast(e.message); b.disabled = false; }
      };
    }
  }

  /* ---------------- Wochenübersicht (Garage 61) ---------------- */
  const fmtH = (s) => {
    s = Math.round(s || 0);
    const H = Math.floor(s / 3600), M = Math.round((s % 3600) / 60);
    return H ? `${H} h ${String(M).padStart(2, "0")}` : `${M} min`;
  };
  const zahlDE = (n) => Number(n || 0).toLocaleString("de-DE");
  const trend = (diff, txt) => `<span class="wk-tr ${diff > 0 ? "up" : diff < 0 ? "down" : ""}">${diff > 0 ? "▲ " : diff < 0 ? "▼ " : ""}${txt}</span>`;
  const kachel = (label, wert, unten) => `<div class="wk-tile"><small>${label}</small><b>${wert}</b>${unten}</div>`;

  // Kacheln: letzte abgeschlossene Woche – öffentlich (3) oder intern (4)
  function wocheKacheln(d, intern) {
    const j = d.vorher, v = d.vorvorher, kv = "KW " + d.kwVorvorher;
    const rTrend = !v.laps ? trend(0, j.laps ? "–" : "keine Runden") : (() => { const p = Math.round((j.laps - v.laps) / v.laps * 100); return trend(p, `${Math.abs(p)} % zur ${kv}`); })();
    const da = j.active - v.active;
    const aTrend = da ? trend(da, `${da > 0 ? "+" : "−"}${Math.abs(da)} zur ${kv}`) : trend(0, `wie ${kv}`);
    const jetzt = `<div class="wk-now"><b>Diese Woche (KW ${d.kw}) bisher:</b> ${zahlDE(d.jetzt.laps)} Runden · ${fmtH(d.jetzt.time)} · ${d.jetzt.active} Fahrer</div>`;
    if (!intern) return `<div class="wk-tiles">
      ${kachel("Runden gefahren", zahlDE(j.laps), rTrend)}
      ${kachel("Zeit auf der Strecke", fmtH(j.time), `<span class="wk-tr">≈ ${fmtH(j.time / 7)} pro Tag</span>`)}
      ${kachel("Fahrer im Training", j.active, aTrend)}
    </div>${jetzt}`;
    const dt = j.time - v.time;
    const sj = j.laps ? Math.round(j.clean / j.laps * 100) : 0, sv = v.laps ? Math.round(v.clean / v.laps * 100) : 0;
    return `<div class="wk-tiles">
      ${kachel("Runden", zahlDE(j.laps), rTrend)}
      ${kachel("Zeit auf der Strecke", fmtH(j.time), dt ? trend(dt, `${fmtH(Math.abs(dt))} zur ${kv}`) : trend(0, `wie ${kv}`))}
      ${kachel("Fahrer aktiv", `${j.active} / ${d.mitglieder}`, aTrend)}
      ${kachel("Saubere Runden", j.laps ? sj + " %" : "–", j.laps && v.laps && sj !== sv ? trend(sj - sv, `${Math.abs(sj - sv)} % zur ${kv}`) : trend(0, j.laps && v.laps ? `wie ${kv}` : "–"))}
    </div>${jetzt}`;
  }

  function wocheZiel(d) {
    if (!d.ziel) return "";
    const p = Math.min(100, Math.round(d.jetzt.laps / d.ziel * 100));
    const rest = 7 - d.tage;
    const info = d.jetzt.laps >= d.ziel ? "Ziel erreicht ✓" : rest > 0 ? `noch ${rest} ${rest === 1 ? "Tag" : "Tage"}` : "letzter Tag";
    return `<div class="wk-goal${d.jetzt.laps >= d.ziel ? " done" : ""}">
      <div class="wk-goal-t"><b>Wochenziel: ${zahlDE(d.ziel)} Runden</b><span>${zahlDE(d.jetzt.laps)} / ${zahlDE(d.ziel)} · ${info}</span></div>
      <div class="wk-goal-bar"><i style="width:${p}%"></i></div>
    </div>`;
  }


  /* ---------------- Nutzung (nur Admin) ---------------- */
  const BEREICHE = {
    dashboard: "Start", news: "Team News", fahrer: "Mein Profil", abwesend: "Abwesenheiten", links: "Links", trainer: "Trainer", stint: "Stintplaner", spotting: "Spotting",
    "g61-woche": "Wochenübersicht", "g61-fleiss": "Trainingsfleiß", "g61-trips": "Fahrtenbuch", "g61-board": "Bestenliste", "g61-ratings": "iRating", "g61-rennen": "Nächstes Rennen", "g61-training": "Training", "g61-bestzeiten": "Bestzeiten",
    aktivitaet: "Aktivität", "news-schreiben": "News schreiben", fahrerprofile: "Fahrerprofile", "kalender-admin": "Rennkalender", admin: "Admin",
    "discord-posts": "Discord-Posts", "team-zugang": "Team & Zugang", posts: "G61-Posts",
  };
  const fmtWann = (ms) => {
    const min = Math.floor((Date.now() - ms) / 6e4);
    if (min < 1) return "gerade eben";
    if (min < 60) return `vor ${min} Min.`;
    if (min < 360) return `vor ${Math.floor(min / 60)} Std.`;
    return fmtDate(new Date(ms).toISOString());
  };

  async function renderNutzung() {
    main().innerHTML = panelHead("eye", "Dashboard-Nutzung", '<span class="tm-badge">Nur Admin</span>') + '<div id="nu"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("nu");
    let d;
    try { d = await api("/admin/usage"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }

    const head = `<div class="nu-row ta-head"><span></span><span>Mitglied</span><span class="r-al">Besuche 7 T.</span><span class="r-al">Besuche ${d.tage} T.</span><span>Meistgenutzt</span><span class="r-al">Zuletzt</span></div>`;
    const rows = d.leute.map(u => `
      <div class="nu-row">
        ${u.avatar ? `<img class="ta-ava" src="${esc(u.avatar)}" alt="" loading="lazy">` : '<span class="ta-ava"></span>'}
        <div class="ta-name"><b>${esc(u.name)}</b></div>
        <div class="ta-num"><b>${u.v7}</b><small>7 Tage</small></div>
        <div class="ta-num"><b>${u.v30}</b><small>${d.tage} Tage</small></div>
        <div class="nu-tags">${u.bereiche.length ? u.bereiche.map(b => `<span class="nu-tag">${esc(BEREICHE[b.id] || b.id)}<b>${b.n}</b></span>`).join("") : '<span class="tm-muted">–</span>'}</div>
        <div class="ta-last">${u.last ? fmtWann(Date.parse(u.last)) : "nie"}</div>
      </div>`).join("");
    const log = d.verlauf.map(a => `
      <div class="nu-log-row"><span class="t">${fmtWann(a.t)}</span><b>${esc(a.name)}</b><span>${esc(a.a)}</span></div>`).join("");

    box.innerHTML = `
      <div class="tm-box ta-top">
        <div>
          <div class="ta-upd">Wer nutzt das Dashboard – und wofür?</div>
          <div class="tm-muted">Gezählt werden geöffnete Bereiche und Aktionen · gespeichert ${d.tage} Tage · ein Besuch = einmal Dashboard öffnen</div>
        </div>
        <div class="tm-actions">${btn("Jetzt aktualisieren", "sm", 'id="nu-run"')}</div>
      </div>
      <div class="ta-list">${d.leute.length ? head + rows : '<p class="tm-muted" style="padding:16px">Noch keine Daten – sobald jemand das Dashboard nutzt, erscheint er hier.</p>'}</div>
      <div class="tm-box" style="margin-top:16px">
        <h5>Letzte Aktionen</h5>
        <div class="nu-log">${log || '<p class="tm-muted">Noch keine Aktionen.</p>'}</div>
      </div>`;
    document.getElementById("nu-run").onclick = renderNutzung;
  }

  /* ---------------- Cloudflare-Limits (nur Admin) ---------------- */
  async function renderLimits() {
    main().innerHTML = panelHead("gauge", "Cloudflare-Limits", '<span class="tm-badge">Nur Admin</span>') + '<div id="li"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("li");
    let d;
    try { d = await api("/admin/limits"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    if (!d.ready) {
      box.innerHTML = `<div class="tm-box tm-soon"><div class="big">Keine Daten</div><p class="tm-err">${esc(d.info || "Unbekannter Fehler")}</p><div class="tm-actions" style="justify-content:center;margin-top:18px">${btn("Nochmal versuchen", "sm", 'id="li-run"')}</div></div>`;
      document.getElementById("li-run").onclick = renderLimits;
      return;
    }
    const zahl = (n) => Number(n || 0).toLocaleString("de-DE");
    const farbe = (p) => p >= 90 ? "rot" : p >= 70 ? "gelb" : "";
    box.innerHTML = `
      <div class="tm-box ta-top">
        <div>
          <div class="ta-upd">Stand: <b>${fmtDate(d.at)}</b></div>
          <div class="tm-muted">Gilt für dein ganzes Cloudflare-Konto (alle Worker zusammen) · setzt sich täglich um <b>${esc(d.reset)} Uhr</b> zurück · Cloudflare liefert die Zahlen mit ein paar Minuten Verzögerung</div>
        </div>
        <div class="tm-actions">${btn("Jetzt aktualisieren", "sm", 'id="li-run"')}<a class="tm-btn sm" href="#discord-posts/limits"><span>Warnung einstellen</span></a></div>
      </div>
      <div class="ta-list">${d.metrics.map(m => `
        <div class="li-row ${farbe(m.pct)}">
          <b class="li-lbl">${esc(m.label)}</b>
          <div class="li-bar"><i style="width:${Math.min(100, m.pct)}%"></i></div>
          <div class="li-num"><b>${zahl(m.used)}</b> / ${zahl(m.limit)}</div>
          <div class="li-pct">${String(m.pct).replace(".", ",")} %</div>
        </div>`).join("")}</div>
      <div class="ta-legend" style="margin-top:10px"><span class="aktiv">Grün</span> unter 70 % <span class="ruhig">Gelb</span> ab 70 % <span class="inaktiv">Rot</span> ab 90 %</div>`;
    document.getElementById("li-run").onclick = renderLimits;
  }

  /* ---------------- Tools ---------------- */
  const TYPE_SHORT = { 1: "Training", 2: "Quali", 3: "Rennen" };
  const tripTable = (rows) => `
    <div class="tm-tbl-wrap"><table class="tm-tbl g6-trips">
      <tr class="th"><td>Datum</td><td>Fahrer</td><td>Auto</td><td>Strecke</td><td class="r-al">Zeit</td><td class="r-al">Runden</td><td class="r-al">Sauber</td></tr>
      ${rows.map(x => `<tr>
        <td class="d0">${new Date(x.day).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</td>
        <td class="n"><b>${esc(x.driver)}</b>${(x.types || []).map(ty => `<span class="g6-type t${ty}">${TYPE_SHORT[ty] || ""}</span>`).join("")}</td>
        <td>${esc(x.car)}</td>
        <td class="g6-track">${esc(x.track)}</td>
        <td class="r-al g6-n">${fmtHours(x.time)}</td>
        <td class="r-al g6-n">${x.laps}</td>
        <td class="r-al g6-n">${x.laps ? Math.round(x.clean / x.laps * 100) + " %" : "–"}</td>
      </tr>`).join("")}
    </table></div>`;

  const fmtHours = (sec) => { const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`; };

  const G61_ALT = { woche: "training", fleiss: "training", trips: "training", board: "bestzeiten" };
  async function renderG61(tab, days) {
    tab = G61_ALT[tab] || tab || "rennen";
    merke("g61-" + tab);
    days = days || 7;
    main().innerHTML = panelHead("garage61", "Garage 61") + `
      <div id="g61b"><div class="tm-loading"><span></span><span></span><span></span></div></div>`;   // GEÄNDERT (18.12.2026): Reiter stehen oben in der Bereichsleiste
    if (tab === "training") return renderTraining(days);
    if (tab === "bestzeiten") return renderBestzeiten();
    if (tab === "ratings") return renderRatings();
    return renderRennen();
  }

  const CAT_NAME = { sports_car: "Sports Car", formula_car: "Formula", oval: "Oval", dirt_road: "Dirt Road", dirt_oval: "Dirt Oval", road: "Road (alt)" };
  const catKey = (c) => String(c).toLowerCase().replace(/\s+/g, "_");

  async function renderRatings() {
    const box = document.getElementById("g61b");
    let d;
    try { d = await api("/g61/ratings"); } catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }
    if (!d.ready) { box.innerHTML = `<div class="tm-box tm-soon"><div class="big">Noch nicht verbunden</div><p>Garage 61 ist noch nicht eingerichtet.</p></div>`; return; }
    const ORDER = ["sports_car", "formula_car", "oval", "dirt_road", "dirt_oval", "road"];
    d.categories.sort((x, y) => ((ORDER.indexOf(catKey(x)) + 1 || 99) - (ORDER.indexOf(catKey(y)) + 1 || 99)));
    const sc = d.categories[0];
    d.drivers.sort((x, y) => (Number((x.r[sc] || {}).irNum) || 0) < (Number((y.r[sc] || {}).irNum) || 0) ? 1 : -1);
    const cats = d.categories;
    const lic = (sr) => { const c = String(sr || "").trim().charAt(0).toUpperCase(); return "ABCDR".includes(c) && c ? c : ""; };
    box.innerHTML = `
      <div class="g6-bar">
        <span class="tm-muted">iRating und Safety Rating aller Teammitglieder · sortiert nach ${esc(CAT_NAME[catKey(d.categories[0])] || d.categories[0] || "")} · Stand: ${fmtDate(d.at)}</span>
      </div>
      <div class="ta-list"><div class="tm-tbl-wrap"><table class="tm-tbl g6-ir">
        <tr class="th"><td>#</td><td>Fahrer</td>${cats.map(c => `<td class="c-al">${esc(CAT_NAME[catKey(c)] || c)}</td>`).join("")}</tr>
        ${d.drivers.map((x, i) => `<tr>
          <td class="p">${i + 1}</td><td class="n"><b>${esc(x.name)}</b></td>
          ${cats.map(c => { const r = x.r[c] || {}; const L = lic(r.sr);
            return r.ir
              ? `<td class="c-al"><div class="g6-cell"><b class="g6-irv">${esc(r.ir)}</b>${r.sr ? `<span class="g6-sr l${L}">${esc(r.sr)}</span>` : ""}</div></td>`
              : `<td class="c-al"><span class="g6-none">–</span></td>`; }).join("")}
        </tr>`).join("")}
      </table></div></div>`;
  }

  /* ---------------- Garage 61: Hilfen ---------------- */
  const vorTagen = (day) => {
    if (!day) return "–";
    const j = new Date(), h = Date.UTC(j.getFullYear(), j.getMonth(), j.getDate());
    const t = Math.round((h - Date.parse(String(day).slice(0, 10))) / 864e5);
    return t <= 0 ? "heute" : t === 1 ? "gestern" : `vor ${t} Tagen`;
  };
  const kurzStrecke = (s) => String(s || "").split(" (")[0].replace(/ – .*/, "");
  const bopTag = (g) => g === "m" ? '<span class="tm-bop" title="Mit BoP gefahren">BOP</span>' : '<span class="gr-ohne" title="Ohne BoP gefahren">ohne BoP</span>';
  const g61Fehler = (box, e) => { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}${/404/.test(e.message) ? " – ist der Worker schon aktualisiert?" : ""}</div>`; };
  const g61Leer = (box) => { box.innerHTML = '<div class="tm-box tm-soon"><div class="big">Noch nicht verbunden</div><p>Garage 61 ist noch nicht eingerichtet.</p></div>'; };

  /* ---------------- Garage 61: Nächstes Rennen ---------------- */
  async function renderRennen() {
    const box = document.getElementById("g61b");
    let d;
    try { d = await api("/g61/rennen"); } catch (e) { return g61Fehler(box, e); }
    if (!d.ready) return g61Leer(box);
    if (!d.rennen.length) { box.innerHTML = '<div class="tm-box tm-soon"><div class="big">Kein Rennen geplant</div><p>Im Rennkalender steht gerade kein kommendes Rennen.</p></div>'; return; }
    let sel = 0;
    const zeige = () => {
      const r = d.rennen[sel];
      const wann = new Date(r.at).toLocaleString("de-DE", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      const tage = Math.round((r.at - Date.now()) / 864e5);
      const zeilen = r.fahrer.map(f => f.zeilen.map((z, i) => `
          <tr class="${i ? "sub" : ""}">
            <td class="n">${i ? "" : `<b>${esc(f.n)}</b>`}</td>
            <td>${esc(z.car)}${r.mehrere ? `<small>${esc(z.tn)}</small>` : ""}</td>
            <td class="r-al g6-n">${z.laps}</td>
            <td class="gr-wann">${vorTagen(z.last)}</td>
            <td class="r-al">${z.best ? `<span class="t">${fmtLap(z.best.t)}</span>${bopTag(z.best.bop)}${z.best.saison ? "" : "<small>ältere Season</small>"}` : '<span class="tm-muted">noch keine Zeit</span>'}</td>
            <td class="r-al g">${z.best ? (z.gap ? "+" + z.gap.toFixed(3) : '<span class="gr-top">schnellste</span>') : ""}</td>
          </tr>`).join("")).join("");
      box.innerHTML = `
        ${d.rennen.length > 1 ? `<div class="g6-bar"><div class="g6-range">${d.rennen.map((x, i) => `<button type="button" data-r="${i}" class="${i === sel ? "on" : ""}">${new Date(x.at).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} · ${esc(kurzStrecke(x.strecken[0] || x.track || x.title))}</button>`).join("")}</div></div>` : ""}
        <div class="tm-box">
          <h5>${esc(r.title)}</h5>
          <p class="tm-muted">${esc(r.strecken.join(" · ") || r.track || "Strecke nicht gefunden")} · ${wann} Uhr · ${tage <= 0 ? "heute" : "in " + tage + (tage === 1 ? " Tag" : " Tagen")}</p>
          <div class="g6-kpis gr-kpis">
            <div><b>${r.fahrer.length} / ${r.mitglieder}</b><span>schon trainiert</span></div>
            <div><b>${zahlDE(r.laps)}</b><span>Runden auf der Strecke</span></div>
            <div><b>${r.schnell ? fmtLap(r.schnell.t) : "–"}</b><span>${r.schnell ? "Schnellster: " + esc(r.schnell.n) + (r.schnell.bop === "m" ? " · mit BoP" : " · ohne BoP") : "noch keine Zeit"}</span></div>
          </div>
        </div>
        ${r.fahrer.length ? `<div class="tm-board"><div class="tm-tbl-wrap"><table class="tm-tbl gr-tbl">
          <tr class="th"><td>Fahrer</td><td>Auto</td><td class="r-al">Runden</td><td>Zuletzt</td><td class="r-al">Bestzeit</td><td class="r-al">Abstand</td></tr>
          ${zeilen}
        </table></div></div>` : '<div class="tm-box tm-soon"><p>Auf dieser Strecke ist in den letzten 30 Tagen noch niemand gefahren.</p></div>'}
        ${r.nicht.length ? `<div class="tm-box gr-nicht"><h5>Noch nicht für dieses Rennen gefahren</h5>
          ${r.nicht.map(x => `<div class="gr-n-row"><b>${esc(x.n)}</b><span>${x.zuletzt ? `fährt: ${esc(kurzStrecke(x.zuletzt.tn))} · ${esc(x.zuletzt.car)} · ${vorTagen(x.zuletzt.day)}` : "seit 30 Tagen nichts gefahren"}</span></div>`).join("")}
        </div>` : ""}
        <p class="tm-muted">Runden der letzten 30 Tage · Bestzeit aus der aktuellen Season · Abstand zum Schnellsten mit gleicher Wertung (mit/ohne BoP) · Stand ${fmtDate(d.at)}${d.umbau ? " · Bestzeiten werden gerade neu geprüft, einzelne Zeiten können noch fehlen" : ""}</p>`;
      box.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { sel = Number(b.dataset.r); zeige(); });
    };
    zeige();
  }

  /* ---------------- Garage 61: Training ---------------- */
  const TR = { art: "t", ansicht: "strecke" };
  const istRennen = (s) => s === 2 || s === 3;
  const fahrten = (rows) => {
    const m = new Map();
    for (const r of rows) {
      const k = r.d + "|" + r.u + "|" + r.t + "|" + r.c;
      const x = m.get(k) || { d: r.d, u: r.u, t: r.t, c: r.c, l: 0, z: 0, s: [] };
      x.l += r.l; x.z += r.z;
      if (!x.s.includes(r.s)) x.s.push(r.s);
      m.set(k, x);
    }
    return [...m.values()].sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : b.z - a.z);
  };

  async function renderTraining(days) {
    const box = document.getElementById("g61b");
    let w, d;
    try { [w, d] = await Promise.all([api("/g61/woche").catch(() => null), api("/g61/training?tage=" + days)]); } catch (e) { return g61Fehler(box, e); }
    if (!d.ready) return g61Leer(box);
    const F = new Map(d.fahrer.map(f => [f.u, f]));
    const name = (u) => (F.get(u) || {}).n || u;
    const W = w && w.ready && Array.isArray(w.wochen) ? w.wochen : [];
    const wmax = Math.max(1, ...W.map(x => x.laps)), L0 = W.length - 1;
    const chart = W.length ? `<div class="tm-box">
        <h5>Wochenverlauf <span class="tm-muted" style="letter-spacing:0;text-transform:none;font-family:var(--body);font-weight:500">Runden pro Woche, alle Fahrten</span></h5>
        <div class="wk-chart">${W.map((x, i) => `<div class="wk-col${i === L0 ? " now" : ""}" title="KW ${x.kw} · ${zahlDE(x.laps)} Runden · ${fmtH(x.time)}"><span>${zahlDE(x.laps)}</span><i style="height:${Math.round(x.laps / wmax * 100)}%"></i></div>`).join("")}</div>
        <div class="wk-kw">${W.map((x, i) => `<span class="${i === L0 ? "now" : ""}">KW ${x.kw}${i === L0 ? " · läuft" : ""}</span>`).join("")}</div>
        ${wocheZiel(w)}
      </div>` : "";
    const knopf = (attr, wert, aktiv, text) => `<button type="button" ${attr}="${wert}" class="${aktiv ? "on" : ""}">${text}</button>`;
    const pct = (a, b) => b ? Math.round(a / b * 100) + " %" : "–";
    const fahrtTab = (liste, mitFahrer) => `<div class="tm-tbl-wrap"><table class="tm-tbl g6-trips">${liste.map(x => `<tr>
        <td class="d0">${fmtDay(x.d)}</td>
        <td class="${mitFahrer ? "n" : "g6-track"}">${mitFahrer ? `<b>${esc(name(x.u))}</b>` : `${esc(d.strecken[x.t])} · ${esc(d.autos[x.c])}`}</td>
        <td>${x.s.sort().map(ty => `<span class="g6-type t${ty}">${TYPE_SHORT[ty] || "Training"}</span>`).join("")}</td>
        <td class="r-al g6-n">${x.l} Rd.</td>
        <td class="r-al g6-n">${fmtHours(x.z)}</td></tr>`).join("")}</table></div>`;

    const zeichne = () => {
      const rows = d.rows.filter(r => TR.art === "a" || (TR.art === "r" ? istRennen(r.s) : !istRennen(r.s)));
      const sum = rows.reduce((a, r) => (a.l += r.l, a.cl += r.cl, a.z += r.z, a), { l: 0, cl: 0, z: 0 });
      const aktiv = new Set(rows.filter(r => r.z > 0).map(r => r.u)).size;
      const alle = new Set([...F.keys(), ...d.rows.map(r => r.u)]).size;
      const wort = TR.art === "t" ? "Trainingsfahrten" : TR.art === "r" ? "Rennen oder Qualis" : "Fahrten";
      let inhalt = "";
      if (!rows.length) inhalt = `<div class="tm-box tm-soon"><p>Keine ${wort} in den letzten ${days} Tagen.</p></div>`;
      else if (TR.ansicht === "strecke") {
        const K = new Map();
        for (const r of rows) {
          const k = r.t + "|" + r.c;
          const x = K.get(k) || { k, t: r.t, c: r.c, l: 0, z: 0, last: "", u: {} };
          x.l += r.l; x.z += r.z;
          if (r.d > x.last) x.last = r.d;
          x.u[r.u] = (x.u[r.u] || 0) + r.l;
          K.set(k, x);
        }
        const L = [...K.values()].sort((a, b) => b.l - a.l || b.z - a.z);
        inhalt = L.map((x, i) => {
          const b = d.best[x.k];
          const leute = Object.entries(x.u).sort((a, c) => c[1] - a[1]).map(([u, l]) => `${esc(name(u))} ${l} Rd.`).join(" · ");
          return `<div class="gt-k" data-k="${i}">
            <div class="gt-h"><span><span class="gr-pf">▸</span><b>${esc(d.strecken[x.t])}</b> · ${esc(d.autos[x.c])}${d.tags[x.t] ? `<span class="gt-tag">${esc(d.tags[x.t])}</span>` : ""}</span><span class="gt-sum">${zahlDE(x.l)} Runden · ${fmtHours(x.z)}</span></div>
            <div class="gt-ppl">${leute} · zuletzt ${vorTagen(x.last)}</div>
            <div class="gt-best">${b ? `Teambestzeit: ${esc(b.n)} <span class="t">${fmtLap(b.t)}</span>${bopTag(b.bop)}${b.saison ? "" : " · ältere Season"}` : "Teambestzeit: noch keine gespeichert"}</div>
            <div class="gt-trips" hidden></div>
          </div>`;
        }).join("");
        zeichne.L = L;
      } else {
        const P = new Map();
        const neu = (u) => ({ u, l: 0, cl: 0, z: 0, tage: new Set(), k: {} });
        for (const f of d.fahrer) P.set(f.u, neu(f.u));
        for (const r of rows) {
          if (!P.has(r.u)) P.set(r.u, neu(r.u));
          const x = P.get(r.u);
          x.l += r.l; x.cl += r.cl; x.z += r.z;
          if (r.z > 0) x.tage.add(r.d);
          x.k[r.t + "|" + r.c] = (x.k[r.t + "|" + r.c] || 0) + r.z;
        }
        const L = [...P.values()].sort((a, b) => b.z - a.z || name(a.u).localeCompare(name(b.u)));
        const max = Math.max(1, ...L.map(x => x.z));
        inhalt = `<div class="ta-list g6-list">
          <div class="g6-row ta-head"><span>#</span><span>Fahrer</span><span>Zeit auf der Strecke</span><span class="r-al">Runden</span><span class="r-al">Sauber</span><span class="r-al">Tage</span><span>Meist gefahren</span></div>
          ${L.map((x, i) => {
            const f = F.get(x.u) || {};
            const fav = Object.entries(x.k).sort((a, b) => b[1] - a[1])[0];
            const [ft, fc] = fav ? fav[0].split("|") : [];
            return `<div class="g6-row${x.z ? " gr-klick" : " zero"}" data-f="${i}">
              <span class="g6-pos">${x.z ? i + 1 : "–"}</span>
              <div class="g6-name"><b>${x.z ? '<span class="gr-pf">▸</span>' : ""}${esc(name(x.u))}</b>${f.ir ? `<small>iR ${esc(f.ir)}${f.sr ? " · " + esc(f.sr) : ""}</small>` : ""}</div>
              <div class="g6-time"><div class="ta-bar"><i style="width:${Math.round(x.z / max * 100)}%"></i></div><span>${x.z ? fmtHours(x.z) : "–"}</span></div>
              <span class="r-al g6-n">${x.l || "–"}</span>
              <span class="r-al g6-n">${pct(x.cl, x.l)}</span>
              <span class="r-al g6-n">${x.tage.size || "–"}</span>
              <div class="g6-fav">${fav ? `<b>${esc(d.autos[fc])}</b><small>${esc(d.strecken[ft])}</small>` : "<small>–</small>"}</div>
            </div>
            <div class="gr-trips" data-t="${i}" hidden></div>`;
          }).join("")}
        </div>`;
        zeichne.L = L;
      }
      box.innerHTML = `${chart}
        <div class="g6-bar"><div class="gt-filter">
          <div class="g6-range">${knopf("data-art", "t", TR.art === "t", "Training")}${knopf("data-art", "r", TR.art === "r", "Rennen")}${knopf("data-art", "a", TR.art === "a", "Alles")}</div>
          <div class="g6-range">${knopf("data-days", 7, days === 7, "7 Tage")}${knopf("data-days", 30, days === 30, "30 Tage")}</div>
          <div class="g6-range">${knopf("data-ans", "strecke", TR.ansicht === "strecke", "Nach Strecke")}${knopf("data-ans", "fahrer", TR.ansicht === "fahrer", "Nach Fahrer")}</div>
        </div></div>
        <div class="g6-kpis">
          <div><b>${fmtHours(sum.z)}</b><span>auf der Strecke</span></div>
          <div><b>${zahlDE(sum.l)}</b><span>Runden</span></div>
          <div><b>${pct(sum.cl, sum.l)}</b><span>saubere Runden</span></div>
          <div><b>${aktiv} / ${alle}</b><span>Fahrer aktiv</span></div>
        </div>
        ${inhalt}
        <p class="tm-muted" style="margin-top:12px">${TR.art === "r" ? "Rennen und Qualis" : TR.art === "t" ? "Nur Trainingsfahrten (ohne Rennen und Quali)" : "Alle Fahrten"} · letzte ${days} Tage · zum Aufklappen anklicken · Stand: ${fmtDate(d.at)}</p>`;
      box.querySelectorAll("[data-art]").forEach(b => b.onclick = () => { TR.art = b.dataset.art; zeichne(); });
      box.querySelectorAll("[data-ans]").forEach(b => b.onclick = () => { TR.ansicht = b.dataset.ans; zeichne(); });
      box.querySelectorAll("[data-days]").forEach(b => b.onclick = () => renderG61("training", Number(b.dataset.days)));
      box.querySelectorAll(".gt-k").forEach(k => k.querySelector(".gt-h").onclick = () => {
        const el = k.querySelector(".gt-trips"), auf = el.hidden, x = zeichne.L[k.dataset.k];
        el.hidden = !auf;
        k.classList.toggle("auf", auf);
        if (auf && !el.innerHTML) el.innerHTML = fahrtTab(fahrten(rows.filter(r => r.t === x.t && r.c === x.c)), true);
      });
      box.querySelectorAll(".gr-klick").forEach(row => row.onclick = () => {
        const el = box.querySelector(`[data-t="${row.dataset.f}"]`), auf = el.hidden, x = zeichne.L[row.dataset.f];
        el.hidden = !auf;
        row.classList.toggle("auf", auf);
        if (auf && !el.innerHTML) el.innerHTML = fahrtTab(fahrten(rows.filter(r => r.u === x.u)), false);
      });
    };
    zeichne();
  }

  /* ---------------- Garage 61: Bestzeiten ---------------- */
  async function renderBestzeiten() {
    const box = document.getElementById("g61b");
    let d;
    try { d = await api("/g61/strecken"); } catch (e) { return g61Fehler(box, e); }
    if (!d.strecken || !d.strecken.length) { box.innerHTML = '<div class="tm-box tm-soon"><div class="big">Noch keine Zeiten</div><p>Die Rekord-Datenbank ist noch leer. Sie füllt sich automatisch.</p></div>'; return; }
    const neu = d.neu || [];
    let scope = "cur", grp = "m", wahl = d.vorwahl || d.strecken[0].id, daten = null;
    box.innerHTML = `
      <div class="tm-box">
        <h5>Neue Bestzeiten <span class="tm-muted" style="letter-spacing:0;text-transform:none;font-family:var(--body);font-weight:500">letzte 7 Tage</span></h5>
        ${neu.length ? `<div class="tm-tbl-wrap"><table class="tm-tbl gr-tbl">${neu.map(x => `<tr>
          <td class="n"><b>${esc(x.n)}</b>${isRecent(x.at) ? '<span class="tm-new">NEU</span>' : ""}</td>
          <td>${esc(kurzStrecke(x.tn))}<small>${esc(x.car)}</small></td>
          <td class="r-al"><span class="t">${fmtLap(x.t)}</span>${bopTag(x.bop)}</td>
          <td class="r-al gr-p${x.p === 1 ? " p1" : ""}">P${x.p}</td>
          <td class="r-al g">${x.delta ? "−" + x.delta.toFixed(3) : ""}</td>
          <td class="d">${fmtDate(x.at)}</td></tr>`).join("")}</table></div>` : '<p class="tm-muted">In den letzten 7 Tagen keine neue Bestzeit.</p>'}
      </div>
      <div class="gs-ctrl gr-ctrl">
        <input class="tm-input" id="gs-such" placeholder="Strecke suchen …" autocomplete="off">
        <select class="tm-select" id="gs-sel"></select>
        <div class="gs-tog" role="group" aria-label="Wertung"><button type="button" data-sc="cur" class="on">📅 Season</button><button type="button" data-sc="all">📚 Allzeit</button></div>
        <div class="gs-tog" role="group" aria-label="BoP"><button type="button" data-bp="m" class="on">⚖️ Mit BoP</button><button type="button" data-bp="o">Ohne BoP</button></div>
      </div>
      <p class="tm-muted" style="margin:8px 0 14px">${d.rennen ? "Vorausgewählt: Strecke vom nächsten Rennen (" + esc(d.rennen) + "). " : ""}Verglichen wird immer nur mit gleicher Wertung.${d.umbau ? " Bestzeiten werden gerade neu geprüft, einzelne Zeiten können noch fehlen." : ""}</p>
      <div id="gs-out"></div>`;
    const sel = document.getElementById("gs-sel"), such = document.getElementById("gs-such"), out = document.getElementById("gs-out");
    const zeichnen = () => {
      if (!daten) return;
      const autos = daten.autos.map(a => ({ cn: String(a.cn).replace(/ · .*BoP$/, ""), bop: a.bop || (/mit BoP/.test(a.cn) ? "m" : "o"), l: (scope === "cur" ? a.cur : a.all) || [] }));
      const da = autos.filter(a => a.bop === grp && a.l.length);
      if (!da.length) {
        const anders = autos.some(a => a.bop !== grp && a.l.length);
        out.innerHTML = `<div class="tm-box tm-soon"><p>${scope === "cur" ? "In der aktuellen Season (" + esc(d.season) + ")" : "Allzeit"} gibt es hier keine Zeiten ${grp === "m" ? "mit" : "ohne"} BoP.${anders ? " Schalte auf „" + (grp === "m" ? "Ohne" : "Mit") + " BoP“ um." : scope === "cur" ? " Schalte auf Allzeit um." : ""}</p></div>`;
        return;
      }
      out.innerHTML = `<div class="tm-boards">${da.map(a => `
        <div class="tm-board">
          <div class="tm-board-h"><b>${esc(a.cn)}</b><span>${esc(daten.tn)} · ${a.l.length} Fahrer · ${grp === "m" ? "mit" : "ohne"} BoP</span></div>
          <div class="tm-tbl-wrap"><table class="tm-tbl">${a.l.map((x, i) => `
            <tr class="${i === 0 ? "first" : ""}">
              <td class="p">P${i + 1}</td>
              <td class="n">${esc(x.n)}${isRecent(x.at) ? '<span class="tm-new">NEU</span>' : ""}</td>
              <td class="t">${fmtLap(x.t)}</td>
              <td class="g">${i ? "+" + (x.t - a.l[0].t).toFixed(3) : ""}</td>
              <td class="d">${scope === "all" && x.se ? esc(x.se) + "<br>" : (SESSION[x.s] ? SESSION[x.s] + "<br>" : "")}${fmtDate(x.at)}</td>
            </tr>`).join("")}
          </table></div>
        </div>`).join("")}</div>`;
    };
    const laden = async () => {
      if (!wahl) return;
      out.innerHTML = '<div class="tm-loading"><span></span><span></span><span></span></div>';
      try { daten = await api("/g61/strecken?id=" + encodeURIComponent(wahl)); zeichnen(); }
      catch (e) { out.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; }
    };
    const liste = () => {
      const q = such.value.trim().toLowerCase();
      const t = d.strecken.filter(x => !q || x.tn.toLowerCase().includes(q));
      sel.innerHTML = t.map(x => `<option value="${x.id}" ${x.id === wahl ? "selected" : ""}>${esc(x.tn)}</option>`).join("") || '<option value="">Nichts gefunden</option>';
      if (t.length && !t.some(x => x.id === wahl)) { wahl = t[0].id; laden(); }
    };
    such.addEventListener("input", liste);
    sel.addEventListener("change", () => { wahl = sel.value; laden(); });
    box.querySelectorAll("[data-sc]").forEach(b => b.onclick = () => {
      scope = b.dataset.sc;
      box.querySelectorAll("[data-sc]").forEach(x => x.classList.toggle("on", x === b));
      zeichnen();
    });
    box.querySelectorAll("[data-bp]").forEach(b => b.onclick = () => {
      grp = b.dataset.bp;
      box.querySelectorAll("[data-bp]").forEach(x => x.classList.toggle("on", x === b));
      zeichnen();
    });
    liste();
    laden();
  }


  /* ---------------- Admin ---------------- */
  // Live-Meldung: für welche Sessions gepostet wird (wie spotPostArten im Worker; alte Einstellung nur/test als Standard)
  const postArten = (sp) => { sp = sp || {}; const p = sp.post || {}, alle = sp.nur === "alle"; return { team: p.team ?? true, daily: p.daily ?? alle, training: p.training ?? alle, test: p.test ?? !!sp.test }; };

  // „Was der Bot automatisch postet": eine Zeile pro Post mit Wann, Kanal, Ping, Status (Stand der gespeicherten Einstellungen)
  function postUebersicht(cfg, d, dp) {
    const kanal = (id, rest) => id ? `<span class="vw-kanal">#${esc(((d.channels || []).find(c => c.id === id) || {}).name || "unbekannt")}</span>${rest || ""}` : '<span class="tm-muted">kein Kanal</span>';
    const rolle = (id) => id ? "@" + esc(((d.roles || []).find(r => r.id === id) || {}).name || "Rolle") : "–";
    const zahn = (ziel) => ziel.startsWith("#")
      ? `<a class="vw-gear" href="${ziel}" title="Einstellungen öffnen">${ICONS.gear}</a>`
      : `<a class="vw-gear" href="#discord-posts/${ziel}" data-admteil="${ziel}" title="Einstellungen öffnen">${ICONS.gear}</a>`;
    const zeile = (name, wann, k, p, an, ziel) => `<tr><td><b>${name}</b></td><td><small>${wann}</small></td><td>${k}</td><td><small>${p}</small></td>
      <td>${an === null ? '<span class="vw-aus">je Post</span>' : an ? '<span class="vw-an">An</span>' : '<span class="vw-aus">Aus</span>'}</td><td>${zahn(ziel)}</td></tr>`;
    const gruppe = (t) => `<tr class="vw-gruppe"><td colspan="6">${t}</td></tr>`;
    const std = (h) => String(h ?? 18).padStart(2, "0") + ":00 Uhr";
    const und = (l) => l.filter(Boolean).join(" und ");
    const g = cfg.g61 || {}, wp = cfg.wpost || {}, wpa = cfg.wpostAuto || {}, rm = cfg.reminders || {}, er = cfg.ergebnisse || {};
    const sp = cfg.spotting || {}, li = cfg.limits || {}, ab = cfg.absences || {}, si = cfg.stint || {};
    const g61Posts = dp && dp.posts ? Object.keys(POST_INFO).map(k => {
      const P = dp.posts[k] || {}, w = POST_INFO[k].wann;
      const wann = w === "sofort" ? "sofort, wenn ein Teamrekord fällt" : w === "rennen" ? (P.tage || 1) + " Tag(e) vor jedem Rennen, " + std(P.stunde)
        : w === "tage" ? (P.tage || "?") + " Tage vor dem Rennen" : w === "woche" ? WTAGE[(P.tag || 1) - 1] + ", " + std(P.stunde) : "am 1. des Monats, " + std(P.stunde);
      return zeile(esc(POST_INFO[k].t), wann, kanal(P.channel), "–", !!P.on, "#discord-posts/g61-posts");
    }).join("") : zeile("Garage-61-Posts", "Rekorde, Rekordbuch, Bestenliste, Monatsrückblick …", '<span class="tm-muted">–</span>', "–", null, "#discord-posts/g61-posts");
    return `<div class="tm-box vw-posts"><h5>Was der Bot automatisch postet</h5>
      <p class="hint">Alles auf einen Blick. ⚙ öffnet die Einstellung des Posts (Kanal, Ping, Test-Knopf). Zeigt den gespeicherten Stand.</p>
      <div class="vw-tab-wrap"><table class="vw-tab"><thead><tr><th>Post</th><th>Wann</th><th>Kanal</th><th>Ping</th><th>Status</th><th></th></tr></thead><tbody>
      ${gruppe("Garage 61")}
      ${zeile("⏱️ Neue Bestzeiten", "alle 10 Min. geprüft" + (g.onlyTeamRecord ? ", nur Team-Rekorde (P1)" : ""), kanal(g.channel), "–", !!g.enabled, "g61")}
      ${zeile("📈 Wochen-Post Training", wpa.an ? WTAGE[(wpa.tag || 1) - 1] + ", " + std(wpa.stunde) : "nur von Hand", kanal(wp.channel || g.channel), rolle(wp.ping), !!wpa.an, "woche")}
      ${g61Posts}
      ${gruppe("Rennen")}
      ${zeile("⏰ Renn-Erinnerungen", (und([rm.h24 && "24 h", rm.h1 && "1 h"]) || "–") + " vor dem Start", kanal(rm.channel), rolle(rm.ping), !!rm.enabled, "erinn")}
      ${zeile("🗓️ Stintplaner", "Einteilungen und Stint-Erinnerungen (" + (si.vorlauf || 15) + " Min. vorher)", kanal(si.channel, '<small class="tm-muted"> · pro Event änderbar</small>'), si.stintPing ? "Fahrer" : "–", !!si.channel, "#team-zugang/stint")}
      ${zeile("🏁 Rennergebnisse", "nach der Zielflagge: " + (und([er.team !== false && "Teamrennen", er.alle && "Rennen der Mitglieder", er.overlay && "Overlay-Nutzer"]) || "–"), kanal(er.channel), er.ping ? rolle(er.ping) + " (nur Teamrennen)" : "–", !!er.an, "ergebnisse")}
      ${zeile("🔴 Spotting · Live-Meldung", "wenn jemand live geht: " + (Object.entries({ team: "Teamrennen", daily: "Dailys", training: "Training/Quali", test: "Offline-Testfahrten" }).filter(([k]) => postArten(sp)[k]).map(([, t]) => t).join(", ") || "–"), kanal(sp.channel), rolle(sp.ping), !!sp.an, "spotlive")}
      ${gruppe("Team")}
      ${zeile("📰 Team News", "beim Veröffentlichen", '<span class="tm-muted">wird beim Schreiben gewählt</span>', "je News", null, "#inhalte/news")}
      ${zeile("🏖️ Abwesenheiten", "wenn jemand eine Abwesenheit einträgt", kanal(ab.channel), "–", !!ab.channel, "#team-zugang/abw")}
      ${gruppe("System")}
      ${zeile("⚠️ Limit-Warnung", "Cloudflare-Gratis-Grenze " + (und([li.p90 && "ab 90 %", li.p100 && "bei 100 %"]) || "–"), kanal(li.channel), rolle(li.ping), !!li.enabled, "limits")}
      </tbody></table></div></div>`;
  }

  // Verwaltung → Discord-Posts (Übersicht + Post-Einstellungen) bzw. Team & Zugang; beide Ansichten haben alle Kästen,
  // die der anderen sind nur ausgeblendet, damit „Speichern" wie bisher alles auf einmal sichert
  async function renderAdmin(teil, modus) {
    modus = modus === "discord" ? "discord" : "zugang";
    main().innerHTML = verwKopf(modus === "discord" ? "discord-posts" : "team-zugang") + '<div id="adm"><div class="tm-loading"><span></span><span></span><span></span></div></div>';
    const box = document.getElementById("adm");
    let d, dp = null;
    try { [d, dp] = await Promise.all([api("/admin/config"), modus === "discord" ? api("/admin/posts").catch(() => null) : null]); }
    catch (e) { box.innerHTML = `<div class="tm-box tm-err">${esc(e.message)}</div>`; return; }

    const cfg = d.config;
    const sel = {
      teamRoles: new Set(cfg.teamRoles),
      gastRoles: new Set(cfg.gastRoles || []),
      adminRoles: new Set(cfg.adminRoles),
      panels: Object.fromEntries(d.panels.map(id => [id, new Set(cfg.panels[id] || [])])),
    };
    let dirty = false;

    const picker = (key) => d.roles.length
      ? `<div class="tm-roles" data-pick="${key}">${d.roles.map(r => `<button type="button" class="tm-chip" data-role="${r.id}"><i style="${r.color ? "background:" + hex(r.color) : ""}"></i>${esc(r.name)}</button>`).join("")}</div>`
      : '<span class="tm-err">Keine Rollen geladen – ist der Bot auf dem Server?</span>';

    // Fahrer-Schalter: alle mit Team-Rolle plus wer F2F Overlay oder die Toolbox verbunden hat; gespeichert wird, wer aus ist
    const FA_ARTEN = [["spot", "Spotting"], ["offline", "Offline"], ["erg", "Rennergebnis"]];
    const fahrerAus = Object.fromEntries(FA_ARTEN.map(([k]) => [k, new Set((cfg.fahrerAus || {})[k] || [])]));
    const appFahrer = d.appFahrer || [];
    const fahrerHtml = appFahrer.length
      ? `<div class="fa-liste">${appFahrer.map(f => `<div class="fa-zeile">
          <span class="fa-name">${esc(f.n)}<small>${f.team ? "" : "ohne Team-Rolle · "}${f.app ? "zuletzt verbunden " + (f.z ? esc(fmtDay(f.z)) : "?") : "noch nicht verbunden"}</small></span>
          ${FA_ARTEN.map(([k, l]) => `<label class="tm-switch"><input type="checkbox" data-fa-${k}="${esc(f.id)}" ${fahrerAus[k].has(f.id) ? "" : "checked"}><span class="s"></span>${l}</label>`).join("")}
        </div>`).join("")}</div>`
      : '<p class="tm-muted" style="margin:4px 0 0">Keine Fahrer gefunden. Hat die Team-Rolle Mitglieder?</p>';
    const sz = (cfg.spotting || {}).schutz || {}, doh = d.doHeute;
    const g = cfg.g61, gi = d.g61;
    const wp = cfg.wpost || {}, wpo = wp.opt || {}, wpa = cfg.wpostAuto || {};
    const teamOpts = gi.teams.length
      ? `<select class="tm-select" id="g61-team"><option value="">– Team wählen –</option>${gi.teams.map(t => `<option value="${esc(t.slug)}" ${t.slug === g.teamSlug ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select>`
      : `<input class="tm-input" id="g61-team" placeholder="Team-Slug aus Garage 61" value="${esc(g.teamSlug)}">`;

    box.innerHTML = `
      <div class="tm-box">
        <h5>Status</h5>
        <div class="tm-status" style="margin-top:14px">
          <div class="tm-stat">${d.guild && d.guild.icon ? `<img src="${esc(d.guild.icon)}" alt="">` : `<span class="tm-dot ${d.guild ? "" : "off"}"></span>`}<div><b>${d.guild ? esc(d.guild.name) : "Bot nicht auf dem Server"}</b><div class="tm-muted">Discord-Server</div></div></div>
          <div class="tm-stat"><span class="tm-dot ${d.roles.length ? "" : "off"}"></span><div><b>${d.roles.length} Rollen</b><div class="tm-muted">vom Bot gelesen</div></div></div>
          <div class="tm-stat"><span class="tm-dot ${gi.tokenSet && !gi.teamsError ? "" : "off"}"></span><div><b>Garage 61</b><div class="tm-muted">${gi.tokenSet ? (gi.teamsError ? esc(gi.teamsError) : "Schlüssel ok") : "Kein Schlüssel hinterlegt"}</div></div></div>
        </div>
      </div>

      <div class="tm-box">
        <h5>Zugang</h5>
        <p class="hint">Wer darf den Team-Bereich überhaupt betreten? Fest eingetragene Admins (${d.adminIds.length}) kommen immer rein.</p>
        <div class="tm-row"><div class="lbl">Team-Rollen<small>dürfen sich einloggen</small></div>${picker("teamRoles")}</div>
        <div class="tm-row"><div class="lbl">Admin-Rollen<small>sehen alles + diese Seite</small></div>${picker("adminRoles")}</div>
        ${Array.isArray(cfg.gastRoles) ? `<div class="tm-row"><div class="lbl">Gast-Rollen<small>Gastfahrer: sehen nur Events, Spotting und Stintplaner</small></div>${picker("gastRoles")}</div>
        <p class="hint">Gastfahrer dürfen sich einloggen und im Stintplaner alles, was ein Fahrer darf. Sie sehen kein Start, Garage 61, Team-Trainer, Setup-Hilfe, Trackguide, Team News, Mein Profil, Links und keine Abwesenheiten und stehen nicht bei den Fahrerprofilen. Wer auch eine Team-Rolle hat, zählt als Teammitglied.</p>`
        : '<p class="hint">Gast-Rollen (Gastfahrer sehen nur Events, Spotting und Stintplaner) gibt es erst, wenn der Team-Server auf dem neuen Stand ist.</p>'}
      </div>

      <div class="tm-box">
        <h5>Panels</h5>
        <p class="hint">Welche Rolle sieht welches Panel? Admins sehen immer alle.</p>
        ${d.panels.filter(id => id !== "livery").map(id => `<div class="tm-row"><div class="lbl">${esc(PANELS[id] ? PANELS[id].title : id)}</div>${picker("panel:" + id)}</div>`).join("")}
      </div>

      <div class="tm-box">
        <h5>Garage 61 → Discord</h5>
        <p class="hint">Alle 10 Minuten (nachts Mo–Fr von 1 bis 6 Uhr alle 20) wird geschaut, ob jemand aus dem Team eine neue persönliche Bestzeit gefahren ist – die wird dann im gewählten Discord-Kanal gepostet, mit Angabe ob mit oder ohne BOP.</p>
        <div class="tm-row"><label for="g61-team">Garage-61-Team</label><div>${teamOpts}</div></div>
        <div class="tm-row"><label for="g61-ch">Discord-Kanal<small>für Bestzeit-Posts</small></label>
          <div><select class="tm-select" id="g61-ch"><option value="">– Kanal wählen –</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === g.channel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Automatisch posten</div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <label class="tm-switch"><input type="checkbox" id="g61-on" ${g.enabled ? "checked" : ""}><span class="s"></span>Neue Bestzeiten posten</label>
            <label class="tm-switch"><input type="checkbox" id="g61-rec" ${g.onlyTeamRecord ? "checked" : ""}><span class="s"></span>Nur Team-Rekorde (P1)</label>
          </div></div>
        <div class="tm-row"><div class="lbl">Testen</div>
          <div>
            <div class="tm-actions">${btn("Test-Post senden", "sm", 'id="g61-test"')}${btn("Jetzt prüfen", "sm", 'id="g61-run"')}</div>
            <p class="tm-muted" style="margin-top:10px">Letzter Lauf: ${gi.lastRun ? fmtDate(gi.lastRun) + " – " + esc(gi.lastResult || "") : "noch keiner"}</p>
          </div></div>
      </div>

      <div class="tm-box">
        <h5>Wochen-Post</h5>
        <p class="hint">Trainingswoche auswählen, Inhalt festlegen, Vorschau ansehen und dann in Discord posten. Alle Zahlen kommen automatisch aus Garage 61.</p>
        <div class="tm-row"><label for="g61-ziel">Wochenziel<small>Runden pro Woche fürs ganze Team · 0 = aus · mit „Speichern" sichern</small></label>
          <div><input class="tm-input" id="g61-ziel" type="number" min="0" max="100000" step="50" value="${Number(g.ziel) || 0}" style="max-width:160px"> <span class="tm-muted">Runden</span></div></div>
        <div class="tm-row"><label for="wp-w">Woche</label>
          <div><select class="tm-select" id="wp-w" style="width:auto"><option value="">Lädt …</option></select></div></div>
        <div class="tm-row"><label for="wp-text">Ansage vom Teamchef<small>optional · wird groß hervorgehoben</small></label>
          <div><textarea class="tm-input" id="wp-text" rows="3" maxlength="600" placeholder="z. B. Starke Woche, Jungs! Samstag geht's nach Spa – alle nochmal auf die Strecke!"></textarea></div></div>
        <div class="tm-row"><div class="lbl">Inhalt</div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <label class="tm-switch"><input type="checkbox" id="wp-alle" ${wpo.alle !== false ? "checked" : ""}><span class="s"></span>Alle Fahrer zeigen (sonst nur Podium P1–P3)</label>
            <label class="tm-switch"><input type="checkbox" id="wp-vgl" ${wpo.vgl !== false ? "checked" : ""}><span class="s"></span>Vergleich zur Vorwoche</label>
            <label class="tm-switch"><input type="checkbox" id="wp-sprung" ${wpo.sprung !== false ? "checked" : ""}><span class="s"></span>Größter Sprung (meiste Runden mehr als in der Vorwoche)</label>
            <label class="tm-switch"><input type="checkbox" id="wp-ziel" ${wpo.ziel !== false ? "checked" : ""}><span class="s"></span>Wochenziel</label>
            <label class="tm-switch"><input type="checkbox" id="wp-sauber" ${wpo.sauber ? "checked" : ""}><span class="s"></span>Saubere Runden in %</label>
            <label class="tm-switch"><input type="checkbox" id="wp-top" ${wpo.top ? "checked" : ""}><span class="s"></span>Top-Strecken &amp; Top-Autos</label>
          </div></div>
        <div class="tm-row"><label for="wp-ch">Discord-Kanal</label>
          <div><select class="tm-select" id="wp-ch"><option value="">– Kanal wählen –</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === (wp.channel || g.channel) ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><label for="wp-ping">Rolle pingen<small>z. B. Teamfahrer</small></label>
          <div><select class="tm-select" id="wp-ping"><option value="">– niemanden pingen –</option>${d.roles.map(r => `<option value="${r.id}" ${r.id === wp.ping ? "selected" : ""}>@${esc(r.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Automatisch posten<small>postet die neueste Woche mit Kanal, Ping und Inhalt von oben · mit „Speichern" sichern</small></div>
          <div class="tm-actions"><label class="tm-switch"><input type="checkbox" id="wpa-an" ${wpa.an ? "checked" : ""}><span class="s"></span>An</label>
            <select class="tm-select" id="wpa-tag" style="width:auto">${["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"].map((t, i) => `<option value="${i + 1}" ${(wpa.tag || 1) === i + 1 ? "selected" : ""}>${t}</option>`).join("")}</select>
            <select class="tm-select" id="wpa-std" style="width:auto">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${(wpa.stunde ?? 18) === h ? "selected" : ""}>${String(h).padStart(2, "0")}:00 Uhr</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Posten</div>
          <div class="tm-actions">${btn("Vorschau", "sm", 'id="wp-prev"')}${btn("🏁 In Discord posten", "sm red", 'id="wp-send"')}</div></div>
        <div id="wp-vorschau"></div>
      </div>

      <div class="tm-box">
        <h5>Abwesenheiten</h5>
        <p class="hint">Neue Abwesenheiten postet der Bot in diesen Kanal. Für die Discord-Befehle /abwesend, /abwesenheiten und /zurueck einmal „Befehle einrichten" klicken.</p>
        <div class="tm-row"><label for="ab-ch">Discord-Kanal</label>
          <div><select class="tm-select" id="ab-ch"><option value="">– nicht posten –</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === (cfg.absences || {}).channel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Discord-Befehle</div><div class="tm-actions">${btn("Befehle einrichten", "sm", 'id="ab-cmds"')}</div></div>
      </div>

      <div class="tm-box">
        <h5>Stintplaner</h5>
        <p class="hint">Grundeinstellungen für alle Rennen. Pro Rennen kann im Stintplaner ein anderer Kanal gewählt werden.</p>
        <div class="tm-row"><label for="sp-ch">Standard-Kanal</label>
          <div><select class="tm-select" id="sp-ch"><option value="">– nicht posten –</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === (cfg.stint || {}).channel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Pings</div>
          <div class="tm-actions">
            <label class="tm-switch"><input type="checkbox" id="sp-ping" ${(cfg.stint || {}).stintPing !== false ? "checked" : ""}><span class="s"></span>Fahrer vor seinem Stint anpingen</label>
            <label class="tm-switch"><input type="checkbox" id="sp-av24" ${(cfg.stint || {}).avPing !== false ? "checked" : ""}><span class="s"></span>Fehlende Angaben automatisch erinnern</label>
          </div></div>
        <div class="tm-row"><label for="sp-ek">Erinnerungs-Kanal<small>für alle Events</small></label>
          <div><select class="tm-select" id="sp-ek"><option value="">wie Event-Kanal</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === (cfg.stint || {}).erinnKanal ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Erinnern<small>vor dem Start, nur wer noch etwas offen hat</small></div>
          <div class="tm-actions">${[14, 7, 5, 3, 2, 1].map(n => `<label class="tm-switch"><input type="checkbox" data-etag="${n}" ${((cfg.stint || {}).erinnTage || [7, 3, 1]).includes(n) ? "checked" : ""}><span class="s"></span>${n === 1 ? "1 Tag" : n + " Tage"}</label>`).join("")}</div></div>
        <div class="tm-row"><label for="sp-vor">Vorlauf Stint-Ping<small>wird alle 10 Min. geprüft</small></label>
          <div><select class="tm-select" id="sp-vor">${[10, 15, 20, 30, 45, 60].map(m => `<option value="${m}" ${m === ((cfg.stint || {}).vorlauf || 15) ? "selected" : ""}>${m} Minuten vorher</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Teams<small>zur Auswahl bei jedem Auto</small></div>
          <div><div id="sp-teams"></div><div class="tm-actions" style="margin-top:8px">${btn("+ Team", "sm", 'id="sp-team-add"')}</div></div></div>
      </div>

      <div class="tm-box">
        <h5>Links</h5>
        <p class="hint">Erscheinen im Dashboard unter „Links" für alle Teammitglieder. Mit ▲▼ sortieren.</p>
        <div id="lk-edit"></div>
        <div class="tm-actions" style="margin-top:10px">${btn("+ Link hinzufügen", "sm", 'id="lk-add"')}</div>
      </div>

      <div class="tm-box">
        <h5>Renn-Erinnerungen</h5>
        <p class="hint">Der Bot erinnert in Discord an jedes Rennen aus deinem Rennkalender (Streamkalender) – 24 Stunden und 1 Stunde vorher.</p>
        <div class="tm-row"><div class="lbl">Erinnerungen</div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <label class="tm-switch"><input type="checkbox" id="rm-on" ${cfg.reminders.enabled ? "checked" : ""}><span class="s"></span>An</label>
            <label class="tm-switch"><input type="checkbox" id="rm-24" ${cfg.reminders.h24 ? "checked" : ""}><span class="s"></span>24 Stunden vorher</label>
            <label class="tm-switch"><input type="checkbox" id="rm-1" ${cfg.reminders.h1 ? "checked" : ""}><span class="s"></span>1 Stunde vorher</label>
          </div></div>
        <div class="tm-row"><label for="rm-ch">Discord-Kanal</label>
          <div><select class="tm-select" id="rm-ch"><option value="">– Kanal wählen –</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === cfg.reminders.channel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><label for="rm-ping">Ping<small>Rolle, die erwähnt wird</small></label>
          <div><select class="tm-select" id="rm-ping"><option value="">– niemanden pingen –</option>${d.roles.map(r => `<option value="${r.id}" ${r.id === cfg.reminders.ping ? "selected" : ""}>@${esc(r.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Testen</div><div class="tm-actions">${btn("Test-Erinnerung senden", "sm", 'id="rm-test"')}</div></div>
      </div>

      <div class="tm-box">
        <h5>Limit-Warnung</h5>
        <p class="hint">Alle 10 Minuten wird geprüft, wie viel von den Cloudflare-Gratis-Limits heute schon verbraucht ist. Wird eine Schwelle erreicht, postet der Bot eine Warnung – höchstens einmal pro Tag und Schwelle. Übersicht unter „Limits".</p>
        <div class="tm-row"><div class="lbl">Warnung</div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <label class="tm-switch"><input type="checkbox" id="li-on" ${(cfg.limits || {}).enabled ? "checked" : ""}><span class="s"></span>An</label>
            <label class="tm-switch"><input type="checkbox" id="li-90" ${(cfg.limits || {}).p90 ? "checked" : ""}><span class="s"></span>Ab 90 % warnen</label>
            <label class="tm-switch"><input type="checkbox" id="li-100" ${(cfg.limits || {}).p100 ? "checked" : ""}><span class="s"></span>Bei 100 % (Limit erreicht) melden</label>
          </div></div>
        <div class="tm-row"><label for="li-ch">Discord-Kanal</label>
          <div><select class="tm-select" id="li-ch"><option value="">– Kanal wählen –</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === (cfg.limits || {}).channel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><label for="li-ping">Ping<small>Rolle, die erwähnt wird</small></label>
          <div><select class="tm-select" id="li-ping"><option value="">– niemanden pingen –</option>${d.roles.map(r => `<option value="${r.id}" ${r.id === (cfg.limits || {}).ping ? "selected" : ""}>@${esc(r.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Testen</div><div class="tm-actions">${btn("Test-Warnung senden", "sm", 'id="li-test"')}</div></div>
      </div>

      <div class="tm-box">
        <h5>Rennergebnisse</h5>
        <p class="hint">Nach einem Rennen schicken F2F Overlay bzw. die Toolbox das offizielle Ergebnis, der Bot postet es hier. Dafür einmal im Programm „Mit F2F verbinden" klicken. Fahren mehrere im selben Rennen, kommt nur ein Post, der um weitere Autos ergänzt wird.</p>
        <div class="tm-row"><div class="lbl">Posten</div>
          <div class="tm-actions"><label class="tm-switch"><input type="checkbox" id="er-an" ${(cfg.ergebnisse || {}).an ? "checked" : ""}><span class="s"></span>An</label></div></div>
        <div class="tm-row"><label for="er-ch">Discord-Kanal<small>für Teamrennen und als Standard</small></label>
          <div><select class="tm-select" id="er-ch"><option value="">– Kanal wählen –</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === (cfg.ergebnisse || {}).channel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Welche Rennen<small>mehrere möglich</small></div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <label class="tm-switch"><input type="checkbox" id="er-team" ${(cfg.ergebnisse || {}).team !== false ? "checked" : ""}><span class="s"></span>Teamrennen und Special Events (F2F-Teams)</label>
            <label class="tm-switch"><input type="checkbox" id="er-alle" ${(cfg.ergebnisse || {}).alle || (cfg.ergebnisse || {}).nur === "alle" ? "checked" : ""}><span class="s"></span>Alle anderen offiziellen Rennen von Teammitgliedern</label>
            <label class="tm-switch"><input type="checkbox" id="er-ov" ${(cfg.ergebnisse || {}).overlay ? "checked" : ""}><span class="s"></span>Rennen von allen, die F2F Overlay nutzen (auch ohne Team-Rolle)</label>
          </div></div>
        <div class="tm-row"><label for="er-ch-alle">Kanal für andere Rennen<small>Teammitglieder, leer = wie oben</small></label>
          <div><select class="tm-select" id="er-ch-alle"><option value="">wie oben</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === (cfg.ergebnisse || {}).kanalAlle ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><label for="er-ch-ov">Kanal für Overlay-Nutzer<small>ohne Team-Rolle, leer = wie oben</small></label>
          <div><select class="tm-select" id="er-ch-ov"><option value="">wie oben</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === (cfg.ergebnisse || {}).kanalOverlay ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><label for="er-ping">Ping<small>nur bei Teamrennen und Specials</small></label>
          <div><select class="tm-select" id="er-ping"><option value="">– niemanden pingen –</option>${d.roles.map(r => `<option value="${r.id}" ${r.id === (cfg.ergebnisse || {}).ping ? "selected" : ""}>@${esc(r.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Testen<small>erst speichern</small></div><div class="tm-actions">${btn("Test-Ergebnis posten", "sm", 'id="er-test"')}</div></div>
      </div>

      <div class="tm-box">
        <h5>Spotting · Live-Meldung</h5>
        <p class="hint">Geht jemand mit F2F Overlay bzw. der Toolbox live, postet der Bot eine Meldung mit Strecke, Session, Team, Auto, Startnummer und Klassen-SOF und einem Knopf zum Live-Spotting. Wechselt die Session (Training → Rennen), wird der Post angepasst, am Ende steht „Beendet" dran. Welche Sessions überhaupt ins Spotting kommen, steht unter Team &amp; Zugang → Spotting.</p>
        <div class="tm-row"><div class="lbl">Live-Meldung</div>
          <div class="tm-actions"><label class="tm-switch"><input type="checkbox" id="spl-an" ${(cfg.spotting || {}).an ? "checked" : ""}><span class="s"></span>An</label></div></div>
        <div class="tm-row"><div class="lbl">Wann<small>mehrere möglich · wechselt die Session (Training → Rennen), wird neu geprüft</small></div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <label class="tm-switch"><input type="checkbox" id="spl-p-team" ${postArten(cfg.spotting).team ? "checked" : ""}><span class="s"></span>Teamrennen und Special Events (alle Sessions)</label>
            <label class="tm-switch"><input type="checkbox" id="spl-p-daily" ${postArten(cfg.spotting).daily ? "checked" : ""}><span class="s"></span>Dailys / Einzelrennen (Rennen ohne Team)</label>
            <label class="tm-switch"><input type="checkbox" id="spl-p-training" ${postArten(cfg.spotting).training ? "checked" : ""}><span class="s"></span>Training und Quali (ohne Team)</label>
            <label class="tm-switch"><input type="checkbox" id="spl-p-test" ${postArten(cfg.spotting).test ? "checked" : ""}><span class="s"></span>Offline-Testfahrten</label>
          </div></div>
        <div class="tm-row"><label for="spl-ch">Discord-Kanal</label>
          <div><select class="tm-select" id="spl-ch"><option value="">– Kanal wählen –</option>${(d.channels || []).map(c => `<option value="${c.id}" ${c.id === (cfg.spotting || {}).channel ? "selected" : ""}># ${esc(c.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><label for="spl-ping">Ping<small>Rolle, die erwähnt wird</small></label>
          <div><select class="tm-select" id="spl-ping"><option value="">– niemanden pingen –</option>${d.roles.map(r => `<option value="${r.id}" ${r.id === (cfg.spotting || {}).ping ? "selected" : ""}>@${esc(r.name)}</option>`).join("")}</select></div></div>
        <div class="tm-row"><div class="lbl">Testen<small>erst speichern</small></div><div class="tm-actions">${btn("Test-Meldung posten", "sm", 'id="spl-test"')}</div></div>
      </div>

      <div class="tm-box">
        <h5>Spotting</h5>
        <p class="hint">Hier legst du fest, was F2F Overlay und die Toolbox ins Spotting schicken dürfen. Spotting ist die Live-Seite im Dashboard, dazu kommt die Live-Meldung im Discord. Was hier nicht durchkommt, ist nirgends live zu sehen und bekommt auch keine Live-Meldung. Rennergebnisse laufen getrennt davon, hier wirkt nur der Fahrer-Schalter „Rennergebnis“. Die Anordnung der Fenster stellst du direkt auf der Spotting-Seite ein, sie gilt dann für alle.</p>
        <div class="tm-row"><div class="lbl">Im Spotting zeigen<small>gilt für alle Fahrer, mehrere möglich</small></div>
          <div style="display:flex;flex-direction:column;gap:14px">
            <label class="tm-switch spz-sw"><input type="checkbox" id="spl-team" ${(cfg.spotting || {}).team !== false ? "checked" : ""}><span class="s"></span><span>Teamrennen und Special Events<small>Jede Session mit Team, auch Training und Quali vor dem Rennen. Aus: Teamrennen sind nicht live zu sehen und es kommt keine Live-Meldung.</small></span></label>
            <label class="tm-switch spz-sw"><input type="checkbox" id="spl-einzel" ${(cfg.spotting || {}).einzel !== false ? "checked" : ""}><span class="s"></span><span>Einzelrennen (Dailys, Training, Quali)<small>Alles online ohne Team. Aus: dafür kein Spotting und keine Live-Meldung. Pausiert außerdem beim Budget-Schutz.</small></span></label>
            <label class="tm-switch spz-sw"><input type="checkbox" id="spl-offline" ${(cfg.spotting || {}).test ? "checked" : ""}><span class="s"></span><span>Offline-Testfahrten<small>Offline in iRacing (Test Drive), allein auf der Strecke. Aus: dafür kein Spotting und keine Live-Meldung. Pausiert außerdem beim Budget-Schutz.</small></span></label>
          </div></div>
        <div class="tm-row"><div class="lbl">Budget-Schutz<small>Spotting und Rennergebnisse teilen sich das tägliche Gratis-Budget bei Cloudflare. Liegt der Verbrauch über der Grenze, startet bis 1 Uhr nachts kein neues Spotting dieser Art. 100 = nie pausieren. Teamrennen und Rennergebnisse laufen immer.</small></div>
          <div style="display:flex;flex-direction:column;gap:10px">
            <label class="fa-grenze">Offline-Testfahrten pausieren ab <input class="tm-input" type="number" id="sps-offline" min="5" max="100" step="5" value="${Number(sz.offline) || 50}"> %</label>
            <label class="fa-grenze">Training und Einzelrennen pausieren ab <input class="tm-input" type="number" id="sps-einzel" min="5" max="100" step="5" value="${Number(sz.einzel) || 80}"> %</label>
            <span class="tm-muted">${doh && doh.ready ? `Heute verbraucht: <b>${String(doh.max).replace(".", ",")} %</b> (Stand ${new Date(doh.at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr, setzt sich um 1 Uhr nachts zurück) · Details unter Auswertung → Cloudflare-Limits` : "Verbrauch gerade nicht abrufbar, dann wird nichts pausiert."}</span>
          </div></div>
        <div class="tm-row"><div class="lbl">Fahrer<small>alle mit Team-Rolle, dazu wer schon mit F2F Overlay oder Toolbox verbunden war. Live geht nur, was oben UND hier an ist.</small></div>
          <div><div class="fa-legende">
            <div><b>Spotting</b>Aus: Von diesem Fahrer geht nichts live, auch keine Teamrennen und keine Offline-Testfahrten. Ein Teamrennen kann trotzdem live sein, wenn ein Teamkollege im selben Rennen verbunden ist.</div>
            <div><b>Offline</b>Aus: Nur seine Offline-Testfahrten gehen nicht live. Rennen, Training und Quali laufen normal.</div>
            <div><b>Rennergebnis</b>Aus: Sein Programm schickt keine Ergebnisse. Fährt ein Teamkollege mit Schalter an im selben Rennen, kommt das Ergebnis trotzdem über ihn.</div>
          </div>${fahrerHtml}</div></div>
      </div>

      <div class="tm-savebar" id="savebar"><span>Alles gespeichert</span>${btn("Speichern", "red", 'id="tm-save"')}</div>`;

    // jeden Kasten einklappbar machen (Inhalte werden nur verschoben, Eingaben bleiben erhalten)
    [...box.children].forEach(k => {
      if (!k.classList.contains("tm-box")) return;
      const h = k.querySelector(":scope > h5");
      if (!h) return;
      const eintrag = ADMIN_TEILE.find(([, l]) => h.textContent.trim().startsWith(l));
      const det = document.createElement("details");
      det.className = k.className + " adm-teil";
      if (eintrag) det.id = "adm-" + eintrag[0];
      const sum = document.createElement("summary");
      sum.appendChild(h);
      det.appendChild(sum);
      while (k.firstChild) det.appendChild(k.firstChild);
      if (eintrag) det.hidden = DISCORD_TEILE.includes(eintrag[0]) !== (modus === "discord");
      k.replaceWith(det);
    });
    if (modus === "discord") box.insertAdjacentHTML("afterbegin", postUebersicht(cfg, d, dp));
    if (teil) setTimeout(() => adminOeffnen(teil), 50);

    // Rollen-Auswahl vorbelegen + umschalten
    const setFor = (key) => key.startsWith("panel:") ? sel.panels[key.slice(6)] : sel[key];
    box.querySelectorAll("[data-pick]").forEach(wrap => {
      const set = setFor(wrap.dataset.pick);
      wrap.querySelectorAll("[data-role]").forEach(b => {
        b.classList.toggle("on", set.has(b.dataset.role));
        b.setAttribute("aria-pressed", set.has(b.dataset.role));
        b.onclick = () => {
          set.has(b.dataset.role) ? set.delete(b.dataset.role) : set.add(b.dataset.role);
          b.classList.toggle("on");
          b.setAttribute("aria-pressed", b.classList.contains("on"));
          markDirty();
        };
      });
    });
    box.querySelectorAll("#g61-team,#g61-ziel,#g61-ch,#g61-on,#g61-rec,#rm-on,#rm-24,#rm-1,#rm-ch,#rm-ping,#ab-ch,#li-on,#li-90,#li-100,#li-ch,#li-ping,#sp-ch,#sp-vor,#sp-ek,#wpa-tag,#wpa-std,#wp-ch,#wp-ping").forEach(el => el.addEventListener("input", markDirty));
    box.querySelectorAll("#wpa-an,#wp-alle,#wp-vgl,#wp-sprung,#wp-ziel,#wp-sauber,#wp-top").forEach(el => el.addEventListener("change", markDirty));
    box.querySelectorAll("[data-etag]").forEach(el => el.addEventListener("change", markDirty));
    box.querySelectorAll("#sp-ping,#sp-av24").forEach(el => el.addEventListener("change", markDirty));
    // Stintplaner-Teams: Liste mit Eingabefeldern, ✕ zum Entfernen
    let spTeams = [...((cfg.stint || {}).teams || [])];
    const spTeamsSync = () => { spTeams = [...document.querySelectorAll("#sp-teams input")].map(i => i.value); };
    const spTeamsDraw = () => {
      document.getElementById("sp-teams").innerHTML = spTeams.map((t, i) => `<div class="sp-inline" style="margin-bottom:6px"><input class="tm-input" maxlength="40" value="${esc(t)}" style="flex:1 1 200px;width:auto"><button type="button" class="tm-btn sm" data-tdel="${i}"><span>✕</span></button></div>`).join("") || '<p class="tm-muted">Keine Teams angelegt.</p>';
      document.querySelectorAll("#sp-teams input").forEach(el => el.addEventListener("input", markDirty));
      document.querySelectorAll("#sp-teams [data-tdel]").forEach(b => b.onclick = () => { spTeamsSync(); spTeams.splice(Number(b.dataset.tdel), 1); spTeamsDraw(); markDirty(); });
    };
    spTeamsDraw();
    document.getElementById("sp-team-add").onclick = () => { spTeamsSync(); spTeams.push(""); spTeamsDraw(); markDirty(); const l = [...document.querySelectorAll("#sp-teams input")].pop(); if (l) l.focus(); };
    box.querySelectorAll("#g61-on,#g61-rec").forEach(el => el.addEventListener("change", markDirty));
    box.querySelectorAll("[data-fa-spot],[data-fa-erg],[data-fa-offline],[id^=spl-],[id^=er-],[id^=sps-]").forEach(el => el.addEventListener("change", markDirty));
    box.querySelectorAll("[id^=sps-]").forEach(el => el.addEventListener("input", markDirty));

    // ---- Links bearbeiten ----
    let links = (d.links || []).map(l => ({ ...l }));
    const lkSync = () => document.querySelectorAll(".lk-row").forEach((r, i) => {
      links[i] = { title: r.querySelector("[data-f=title]").value, url: r.querySelector("[data-f=url]").value, desc: r.querySelector("[data-f=desc]").value };
    });
    const lkDraw = () => {
      document.getElementById("lk-edit").innerHTML = links.map((l, i) => `
        <div class="lk-row">
          <div class="pa-move">
            <button type="button" data-lmv="-1" data-i="${i}" ${i === 0 ? "disabled" : ""}>▲</button>
            <button type="button" data-lmv="1" data-i="${i}" ${i === links.length - 1 ? "disabled" : ""}>▼</button>
          </div>
          <input class="tm-input" data-f="title" placeholder="Titel" maxlength="60" value="${esc(l.title)}">
          <input class="tm-input" data-f="url" placeholder="https://…" maxlength="500" value="${esc(l.url)}">
          <input class="tm-input" data-f="desc" placeholder="Beschreibung (optional)" maxlength="140" value="${esc(l.desc)}">
          <button type="button" class="tm-icon-btn" data-ldel="${i}" title="Löschen">✕</button>
        </div>`).join("") || '<p class="tm-muted">Noch keine Links.</p>';
      document.querySelectorAll(".lk-row input").forEach(el => el.addEventListener("input", markDirty));
      document.querySelectorAll("[data-lmv]").forEach(b => b.onclick = () => {
        lkSync(); const i = Number(b.dataset.i), j = i + Number(b.dataset.lmv);
        [links[i], links[j]] = [links[j], links[i]]; lkDraw(); markDirty();
      });
      document.querySelectorAll("[data-ldel]").forEach(b => b.onclick = () => {
        lkSync(); links.splice(Number(b.dataset.ldel), 1); lkDraw(); markDirty();
      });
    };
    lkDraw();
    document.getElementById("lk-add").onclick = () => { lkSync(); links.push({ title: "", url: "", desc: "" }); lkDraw(); markDirty(); };

    function markDirty() {
      dirty = true;
      const bar = document.getElementById("savebar");
      bar.classList.add("dirty");
      bar.querySelector("span").textContent = "Ungespeicherte Änderungen";
    }

    async function save() {
      const body = {
        teamRoles: [...sel.teamRoles],
        adminRoles: [...sel.adminRoles],
        ...(Array.isArray(cfg.gastRoles) ? { gastRoles: [...sel.gastRoles] } : {}),
        panels: Object.fromEntries(Object.entries(sel.panels).map(([k, v]) => [k, [...v]])),
        g61: {
          teamSlug: document.getElementById("g61-team").value,
          channel: document.getElementById("g61-ch").value,
          enabled: document.getElementById("g61-on").checked,
          onlyTeamRecord: document.getElementById("g61-rec").checked,
          ziel: Number(document.getElementById("g61-ziel").value) || 0,
        },
        reminders: {
          enabled: document.getElementById("rm-on").checked,
          channel: document.getElementById("rm-ch").value,
          ping: document.getElementById("rm-ping").value,
          h24: document.getElementById("rm-24").checked,
          h1: document.getElementById("rm-1").checked,
        },
        links: (lkSync(), links.filter(l => l.title.trim() && l.url.trim())),
        absences: { channel: document.getElementById("ab-ch").value },
        wpost: { channel: document.getElementById("wp-ch").value, ping: document.getElementById("wp-ping").value, opt: Object.fromEntries(["alle", "vgl", "sprung", "ziel", "sauber", "top"].map(k => [k, document.getElementById("wp-" + k).checked])) },
        wpostAuto: { an: document.getElementById("wpa-an").checked, tag: Number(document.getElementById("wpa-tag").value), stunde: Number(document.getElementById("wpa-std").value) },
        stint: {
          channel: document.getElementById("sp-ch").value,
          vorlauf: Number(document.getElementById("sp-vor").value) || 15,
          stintPing: document.getElementById("sp-ping").checked,
          avPing: document.getElementById("sp-av24").checked,
          erinnKanal: document.getElementById("sp-ek").value,
          erinnTage: [...document.querySelectorAll("[data-etag]:checked")].map(x => Number(x.dataset.etag)),
          teams: (spTeamsSync(), spTeams.map(t => t.trim()).filter(Boolean)),
        },
        spotting: {
          an: document.getElementById("spl-an").checked,
          nur: ["spl-p-daily", "spl-p-training"].some(k => document.getElementById(k).checked) ? "alle" : "team",
          post: { team: document.getElementById("spl-p-team").checked, daily: document.getElementById("spl-p-daily").checked, training: document.getElementById("spl-p-training").checked, test: document.getElementById("spl-p-test").checked },
          channel: document.getElementById("spl-ch").value,
          ping: document.getElementById("spl-ping").value,
          team: document.getElementById("spl-team").checked,
          einzel: document.getElementById("spl-einzel").checked,
          test: document.getElementById("spl-offline").checked,
          schutz: { offline: Number(document.getElementById("sps-offline").value) || 50, einzel: Number(document.getElementById("sps-einzel").value) || 80 },
        },
        ergebnisse: {
          an: document.getElementById("er-an").checked,
          channel: document.getElementById("er-ch").value,
          ping: document.getElementById("er-ping").value,
          team: document.getElementById("er-team").checked,
          alle: document.getElementById("er-alle").checked,
          overlay: document.getElementById("er-ov").checked,
          kanalAlle: document.getElementById("er-ch-alle").value,
          kanalOverlay: document.getElementById("er-ch-ov").value,
        },
        // wer nicht in der Liste steht (z. B. lange nicht verbunden), behält seine Einstellung
        fahrerAus: Object.fromEntries(FA_ARTEN.map(([k]) => [k, [
          ...[...fahrerAus[k]].filter(id => !appFahrer.some(f => f.id === id)),
          ...[...document.querySelectorAll(`[data-fa-${k}]`)].filter(x => !x.checked).map(x => x.getAttribute("data-fa-" + k))
        ]])),
        limits: {
          enabled: document.getElementById("li-on").checked,
          channel: document.getElementById("li-ch").value,
          ping: document.getElementById("li-ping").value,
          p90: document.getElementById("li-90").checked,
          p100: document.getElementById("li-100").checked,
        },
      };
      await api("/admin/config", { method: "POST", body });
      dirty = false;
      ME = await api("/me");
    }

    const saveBtn = document.getElementById("tm-save");
    saveBtn.onclick = async () => {
      saveBtn.disabled = true;
      try { await save(); toast("Gespeichert", true); renderAdmin(teil, modus); }
      catch (e) { toast(e.message); saveBtn.disabled = false; }
    };

    const action = (id, path) => {
      const b = document.getElementById(id);
      b.onclick = async () => {
        b.disabled = true;
        try {
          if (dirty) await save();
          const r = await api(path, { method: "POST" });
          toast(r.info || "Erledigt", r.ok);
          renderAdmin(teil, modus);
        } catch (e) { toast(e.message); b.disabled = false; }
      };
    };
    action("g61-test", "/admin/g61/test");
    action("g61-run", "/admin/g61/run");
    action("rm-test", "/admin/reminders/test");
    action("ab-cmds", "/admin/discord/commands");
    action("li-test", "/admin/limits/test");
    action("er-test", "/admin/ergebnis/test");
    action("spl-test", "/admin/spotting/test");

    // ---- Wochen-Post ----
    const wpSel = document.getElementById("wp-w");
    api("/g61/woche").then(w => {
      if (!w.ready) { wpSel.innerHTML = '<option value="">Garage 61 nicht eingerichtet</option>'; return; }
      const last = w.wochen.length - 1;
      wpSel.innerHTML = w.wochen.map((x, i) => `<option value="${i}" ${i === last ? "selected" : ""}>KW ${x.kw}${i === last ? " (läuft)" : ""} · ab ${fmtDay(x.start)} · ${Number(x.laps).toLocaleString("de-DE")} Runden</option>`).reverse().join("");
    }).catch(() => { wpSel.innerHTML = '<option value="">Wochen nicht ladbar</option>'; });

    const wpBody = (vorschau) => ({
      w: Number(wpSel.value),
      text: document.getElementById("wp-text").value,
      channel: document.getElementById("wp-ch").value,
      ping: document.getElementById("wp-ping").value,
      vorschau,
      opt: Object.fromEntries(["alle", "vgl", "sprung", "ziel", "sauber", "top"].map(k => [k, document.getElementById("wp-" + k).checked])),
    });
    const md = (t) => esc(t || "")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\*(.+?)\*/g, "<i>$1</i>");
    const mdBlock = (t) => {
      let out = "", quote = [];
      const flush = () => { if (quote.length) { out += `<blockquote>${quote.join("<br>")}</blockquote>`; quote = []; } };
      for (const line of String(t || "").split("\n")) {
        if (/^>\s?/.test(line)) { quote.push(md(line.replace(/^>\s?/, ""))); continue; }
        flush();
        if (line.startsWith("### ")) out += `<div class="dp-h3">${md(line.slice(4))}</div>`;
        else out += line ? `<div>${md(line)}</div>` : '<div class="dp-gap"></div>';
      }
      flush();
      return out;
    };
    const zeigeVorschau = (e, ping) => {
      const pingName = ping ? (d.roles.find(r => r.id === ping) || {}).name : "";
      document.getElementById("wp-vorschau").innerHTML = `
        <div class="dp">
          <div class="dp-label">Vorschau – so sieht der Post in Discord aus</div>
          ${pingName ? `<div class="dp-ping">@${esc(pingName)}</div>` : ""}
          <div class="dp-embed">
            <img class="dp-thumb" src="${IMG}f2f-logo.webp" alt="">
            <div class="dp-author">${esc(e.author.name)}</div>
            <div class="dp-title">${md(e.title)}</div>
            <div class="dp-desc">${mdBlock(e.description)}</div>
            <div class="dp-fields">${e.fields.map(f => `<div class="dp-field${f.inline ? " in" : ""}">${f.name !== "\u200B" ? `<div class="dp-fn">${md(f.name)}</div>` : ""}<div class="dp-fv">${mdBlock(f.value)}</div></div>`).join("")}</div>
            <div class="dp-foot">${esc(e.footer.text)}</div>
          </div>
        </div>`;
    };
    const wpPrev = document.getElementById("wp-prev");
    wpPrev.onclick = async () => {
      if (wpSel.value === "") return toast("Bitte eine Woche wählen");
      wpPrev.disabled = true;
      try {
        const b = wpBody(true);
        const r = await api("/admin/wochenpost", { method: "POST", body: b });
        if (r.embed) zeigeVorschau(r.embed, b.ping); else toast(r.info || "Fehler");
      } catch (e) { toast(e.message); }
      wpPrev.disabled = false;
    };
    const wpSend = document.getElementById("wp-send");
    wpSend.onclick = async () => {
      if (wpSel.value === "") return toast("Bitte eine Woche wählen");
      if (!confirm("Wochen-Post jetzt in Discord posten?")) return;
      wpSend.disabled = true;
      try {
        if (dirty) await save();
        const r = await api("/admin/wochenpost", { method: "POST", body: wpBody(false) });
        toast(r.info || "Erledigt", r.ok);
        if (r.ok) { document.getElementById("wp-text").value = ""; document.getElementById("wp-vorschau").innerHTML = ""; }
      } catch (e) { toast(e.message); }
      wpSend.disabled = false;
    };
  }


  init();
})();
