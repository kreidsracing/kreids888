/* ===========================================================
   Gemeinsames Menü + Ticker + Footer für ALLE Seiten.
   Hier EINMAL ändern -> gilt überall.
   Ticker füllt sich automatisch aus dem Teamdashboard.
   =========================================================== */
const LINKS = [
  {href:"/#team",     label:"Team"},
  {href:"/#raceteam", label:"Raceteam"},
  {href:"/#termine",  label:"Termine"},
  {href:"/bilder.html", label:"Bilder"},
  {href:"/live.html", label:"Live"},
  {href:"/team/",     label:"Teambereich"},
];
const JOIN = "/#mitglied";
const TEAM_API = "/api/team/public";

/* --- Ticker: Fallback-Text (wird automatisch mit Teamdaten ergänzt) --- */
const TICKER = [
  "Flag to Flag Motorsport",
  "Konstanz bis ins Ziel",
  "iRacing · GT3 · Prototypen · Endurance",
  "Fahrer gesucht, jetzt auf Discord bewerben",
];

function buildTickerItems(list){
  return list.map(t=>`<span class="ticker-item">${escapeHtml(t)}</span><span class="ticker-sep" aria-hidden="true"></span>`).join("");
}
function escapeHtml(s){
  return String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
}

// Aktiv-Erkennung ohne ".html" und ohne "/" am Ende (Cloudflare kürzt /live.html zu /live).
const navKey = p => p.replace(/^\//,"").replace(/\/$/,"").replace(/\.html$/,"");
const current = navKey(location.pathname) || "index";

// ---- TICKER + NAV ----
const tickerItems = buildTickerItems(TICKER);
const navHTML = `
<div class="ticker">
  <div class="ticker-track">
    <span class="ticker-set">${tickerItems}</span>
    <span class="ticker-set" aria-hidden="true">${tickerItems}</span>
  </div>
</div>
<div class="navbar">
  <div class="container nav-in">
    <a class="brand f2-brand" href="/"><img src="/team/bilder/f2f-logo.webp" alt="" width="38" height="38"><span><span class="k">FLAG TO FLAG</span><small>Motorsport</small></span></a>
    <button class="burger" id="burger" aria-label="Menü öffnen"><span></span><span></span><span></span></button>
    <div class="nav-links" id="navlinks">
      ${LINKS.map(l=>`<a class="${!l.href.includes("#") && current===navKey(l.href)?'active':''}" href="${l.href}">${l.label}</a>`).join("")}
      <a class="live-pill" href="${JOIN}"><span>Mitglied werden</span></a>
    </div>
  </div>
</div>`;

// ---- FOOTER ----
const footHTML = `
<div class="container foot-in">
  <a class="foot-brand f2-foot" href="/"><img src="/team/bilder/f2f-logo.webp" alt="" width="56" height="56"><span>FLAG TO FLAG <span class="r">MOTORSPORT</span></span></a>
  <div class="foot-motto" aria-label="Teammotto: Konstanz bis ins Ziel">
    <span class="foot-motto-lbl">Teammotto</span>
    <span class="foot-motto-line"><span class="fm-strong">Konstanz</span> <span class="fm-sheen">bis ins Ziel</span></span>
  </div>
</div>
<div class="container"><div class="foot-note">© 2026 Flag to Flag Motorsport · Privates Hobbyprojekt<span class="foot-legal"><a href="/team/">Teambereich</a><a href="/impressum.html">Impressum</a><a href="/impressum.html#datenschutz">Datenschutz</a></span></div></div>`;

const navEl=document.getElementById("site-nav");
const footEl=document.getElementById("site-footer");
if(navEl) navEl.innerHTML=navHTML;
if(footEl) footEl.innerHTML=footHTML;

// ---- Logo-Stil für Menü/Footer (einmal für alle Seiten) ----
(function(){
  const st=document.createElement("style");
  st.textContent=`.f2-brand{gap:10px}.f2-brand img{width:38px;height:38px;filter:drop-shadow(0 0 8px rgba(225,19,36,.45))}
.f2-brand>span{display:flex;flex-direction:column;line-height:.9}.f2-brand .k{font-size:21px;letter-spacing:.03em}
.f2-brand small{font-family:var(--disp);font-weight:700;font-size:11px;letter-spacing:.34em;text-transform:uppercase;color:var(--red)}
.f2-foot{display:flex;align-items:center;gap:14px}.f2-foot img{width:56px;height:56px}
@media(max-width:760px){.nav-links .live-pill{margin:14px 0 6px;justify-content:center}}`;
  document.head.appendChild(st);
})();

// ---- Ticker automatisch aus den Teamdaten (Fallback bleibt sonst stehen) ----
(async function refreshTicker(){
  const get = p => fetch(TEAM_API + p).then(r => r.ok ? r.json() : null).catch(() => null);
  const [st, dc, bz] = await Promise.all([get("/stint"), get("/discord"), get("/bestzeiten")]);
  const msg = [];
  const e = st && st.event;
  if (e) {
    const live = Date.now() >= e.start && (!e.ende || Date.now() < e.ende);
    msg.push((live ? "🔴 Läuft gerade: " : "Nächstes Event: ") + e.name + (e.track ? " · " + e.track : ""));
  }
  if (dc && dc.ok) msg.push(dc.members + " Teammitglieder · noch " + Math.max(0, 12 - dc.members) + " Plätze frei");
  const l = bz && bz.ready && bz.laps && bz.laps[0];
  if (l) {
    const s = Number(l.time) || 0, m = Math.floor(s / 60), r = s - m * 60;
    msg.push("Teamrekord: " + l.driver + " · " + String(l.track || "").replace(/\s*\(.*\)$/, "") + " · " + m + ":" + (r < 10 ? "0" : "") + r.toFixed(3));
  }
  if (!msg.length) return;
  const items = buildTickerItems(msg.concat(TICKER));
  document.querySelectorAll(".ticker-set").forEach(el => el.innerHTML = items);
})();

// ---- Hamburger-Menü umschalten ----
const burger=document.getElementById("burger");
const navlinks=document.getElementById("navlinks");
if(burger&&navlinks){
  burger.addEventListener("click",()=>{
    const open=navlinks.classList.toggle("open");
    burger.classList.toggle("x",open);
    burger.setAttribute("aria-label",open?"Menü schließen":"Menü öffnen");
  });
  navlinks.addEventListener("click",e=>{
    if(e.target.closest("a")){ navlinks.classList.remove("open"); burger.classList.remove("x"); burger.setAttribute("aria-label","Menü öffnen"); }
  });
}
