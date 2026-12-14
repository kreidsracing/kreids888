// ═══════════════════════════════════════════════════════════
// kreids-insta · Instagram-Poster für Kreids888 (privates Konto)
// • Ankündigung (Feed) X Tage vorher, Raceday-Story am Renntag, Rennergebnis (Feed)
// • Tabellenstand, Monatsbilanz, Meilensteine (Feed) und „Jetzt live“ (Story, sobald kreids888-live „live“ meldet)
// • Daten aus dem Kreids-Dashboard (kreids888-admin): Streamkalender + SPR-Ergebnisse
// • Die Bilder zeichnet das Dashboard im Browser (insta-bilder.js) und schickt sie hierher:
//   Im Gratis-Tarif hat ein Worker nur 10 ms Rechenzeit – zu wenig zum Zeichnen.
// • Der Worker plant, holt KI-Hintergründe (Cloudflare-KI, gratis), speichert und postet.
// • YouTube-Thumbnail: Vorlage + Spruch pro Rennen werden hier gespeichert, gezeichnet wird im Browser.
// • Nur mit Dashboard-Login nutzbar (Token wird bei kreids888-admin /api/check geprüft)
// • 🎬 Clips (Clip-Fabrik): fertige Neon-Videos aus dem Dashboard, eins pro Tag als Reel (+ TikTok-Entwurf)
// Routen: GET /bild/:id/:v.jpg · GET /hintergrund/:rennen · GET /logo.png · GET /cvideo/:id/:v.mp4 · GET /cbild/:id.jpg · /api/* (Bearer-Token)
// ═══════════════════════════════════════════════════════════
import { DurableObject } from 'cloudflare:workers';
import { ADMIN, ERG_TAGE, LIVE_VOR, LOOKS, EDIT_FELDER, NEUE_ARTEN, ladeDaten, ladeSaison, bauePlan, eigeneRennen, rennKey, inhaltSchluessel, kurzHash, bildtext, platzText } from './plan.js';
import { kiBild, sprueche, STIMMUNGEN, KAMERAS, autos } from './ki.js';
import { konto, posten, pruefen, tokenVerlaengern, verlaengerbar, zahlen, karussellPosten } from './insta.js';
import { istUhrzeit, berlin, berlinZuMs, tageZurueck } from './zeit.js';
import { ytEingerichtet, ytAnmeldeLink, ytCodeTauschen, ytZugang, ytKanal, ytStreams, ytPlanen, ytThumbnail, ytTexte, ytLetzteBeschreibung, ytInfos, ytShortHochladen, ytZahlen, ytTitelSetzen, ytQuerMeta, ytOeffentlich } from './youtube.js';
import { ttEingerichtet, ttAnmeldeLink, ttCodeTauschen, ttZugang, ttKonto, ttEntwurf, ttVideoEntwurf } from './tiktok.js';
import { discordEingerichtet, discordMelden, textTeile, ART_NAME, FARBE } from './discord.js';
import { textMitTags, titelMitTags } from './tags.js';

// ─── Speicher (Durable Object, SQLite) ──────────────────────
export class Speicher extends DurableObject {
  async lies(k) { const v = await this.ctx.storage.get(k); return v === undefined ? null : v; }
  async schreib(k, v) { await this.ctx.storage.put(k, v); }
  async loesch(keys) { await this.ctx.storage.delete(keys); }
  async liste(prefix) { return Object.fromEntries(await this.ctx.storage.list({ prefix })); }
  // Große Werte (Bilder, Video-Stücke): nicht im Speicher des Objekts behalten – sonst wird es bei Videos zu voll
  async liesGross(k) { const v = await this.ctx.storage.get(k, { noCache: true }); return v === undefined ? null : v; }
  async schreibGross(k, v) { await this.ctx.storage.put(k, v, { noCache: true }); }
  // Wie viele Stücke prefix0 … prefix(n-1) sind da? (zählt im Objekt, schickt keine Daten herum)
  async vorhanden(prefix, n) { let da = 0; for (let i = 0; i < n; i++) if ((await this.ctx.storage.get(prefix + i, { noCache: true })) !== undefined) da++; return da; }
}
const speicher = env => env.SPEICHER.get(env.SPEICHER.idFromName('kreids-insta'));

// ─── Einstellungen ──────────────────────────────────────────
const TYPEN = ['Rennen', 'Stream', 'Training'];
const CFG_STANDARD = {
  modus: 'freigabe',
  ankuendigung: { aktiv: true, tage: 2, zeit: '19:00' },
  story: { aktiv: true, zeit: '12:00' },
  ergebnis: { aktiv: true, zeit: '18:00' },
  woche: { aktiv: true, zeit: '17:00', pose: 'pose_02_zeigt_auf_dich.png' },   // Wochenplan-Story sonntags
  tabelle: { aktiv: true, zeit: '18:00' },   // Tabellenstand 2 Tage nach dem Rennen
  monat: { aktiv: true, zeit: '18:00' },     // Monatsbilanz am 1. des Monats
  meilen: { aktiv: true, zeit: '20:00' },    // Meilenstein am Tag nach dem Rennen
  live: { aktiv: false },                    // „Jetzt live“-Story: aus (13.12.2026, Stream läuft auf Twitch, der Post „Live ab xx Uhr“ reicht)
  // Vorlagen-Wechsel pro Art: reihe | zufall | fest (+ fest = Vorlagen-ID), kreids = fertiges Kreids-Design mit im Wechsel
  vorlagen: { ank: { modus: 'reihe', kreids: true, fest: '' }, story: { modus: 'reihe', kreids: true, fest: '' }, erg: { modus: 'reihe', kreids: true, fest: '' }, woche: { modus: 'reihe', kreids: true, fest: '' } },
  // YouTube: geplanter Livestream pro Rennen (X Tage vorher), Thumbnail kommt automatisch aus dem Editor
  // beschrQuelle: 'letzter' = Beschreibung vom letzten eigenen YouTube-Stream, 'eigen' = Text unten
  // naechstes: das nächste Rennen gleich anlegen, sobald das vorige vorbei ist (sonst erst „tage“ vorher)
  youtube: { aktiv: true, tage: 3, naechstes: true, sichtbar: 'public', stream: '', beschrQuelle: 'letzter',
    titel: '🔴 {spruch} | {strecke} – {serie} {runde}',
    beschreibung: 'Live ab {zeit} Uhr: {serie} · {runde} · {strecke}\n{klassen}\n\n🌐 f2f-motorsport.com\n#simracing #iracing #kreids888' },
  // TikTok: diese Post-Arten gehen zusätzlich als Entwurf in die TikTok-Inbox
  tiktok: { typen: ['story', 'woche', 'erg'] },
  format: {},                                // je Art „beitrag“ oder „story“ – leer = Standard (Raceday, Wochenplan, Jetzt live als Story, Rest als Beitrag)
  typen: ['Rennen', 'Stream'],
  liveAb: 'quali',
  kiHinweis: true,
  stimmung: 'zufall',
  kamera: 'zufall',
  text: '{countdown}: {serie} in {strecke}!\n{wochentag}, {datum} · Live ab {live} Uhr\nLive auf {livezeile}\n\nAlle Infos: Link in Bio\n#simracing #iracing #kreids888',
  textErgebnis: '{platz} in {strecke}! 🏁\n{serie} · {datum}\nStart {startplatz} → Ziel {ziel} · {delta}\n{punkte} Punkte\n\n#simracing #iracing #kreids888',
  textTabelle: '📊 Tabellenstand {serie} nach {runde}\n{platz} mit {punkte} Punkten · {abstand}\n\nWer holt sich den Titel? 👇\n#simracing #iracing #kreids888',
  textMonat: '📅 Mein {monat} in Zahlen\n🏁 Rennen: {rennen} · 🥇 Siege: {siege} · 🏆 Podien: {podien}\n⭐ Bestes Rennen: {bestes}\n\nWie lief dein Monat? 👇\n#simracing #iracing #kreids888',
  textMeilen: '🏆 {meilenstein}!\nDanke an alle, die dabei sind 🙏\n{serie} · {strecke} · {datum}\n\n#simracing #iracing #kreids888'
};
// 13.12.2026: live auf Twitch (YouTube und TikTok bekommen weiter Videos). Alte Texte mit „YouTube“ werden beim Laden umgestellt.
const TWITCH = 'https://www.twitch.tv/kreids888';
const LIVE_TEXT = 'Twitch · kreids888';
const aufTwitch = t => String(t || '').replace(/live auf youtube/gi, m => m[0] === 'L' ? 'Live auf Twitch' : 'live auf Twitch');
const DESIGN_STANDARD = {
  farbe1: '#e11324', farbe2: '#ffffff', liveText: LIVE_TEXT, fahrzeuge: '',
  logoUrl: 'https://i.postimg.cc/cC8FkHnv/kreidslogo-twitch-u-yt-3.png', logoVersion: 1,
  team: '', teamSchwarz: true,                  // Team-Bild aus f2f-motorsport.com/team/bilder
  logoAn: true, teamAn: true, spruchAn: true,   // Ebenen ein/aus
  layout: null                                  // Plätze/Größen der Ebenen für feed + story (null = Standard, siehe insta-bilder.js)
};
// Ebenen-Plätze prüfen: { feed|story: { logo|team: {cx,cy,b}, spruch: {x,y,g} } }
function layoutPruefen(l) {
  if (!l || typeof l !== 'object') return null;
  const zahl = (v, min, max) => Math.round(Math.max(min, Math.min(max, Number(v) || 0)));
  const o = {};
  for (const f of ['feed', 'story']) {
    const q = l[f] || {}, H = f === 'story' ? 1920 : 1350;
    o[f] = {};
    for (const e of ['logo', 'team']) if (q[e]) o[f][e] = { cx: zahl(q[e].cx, -200, 1280), cy: zahl(q[e].cy, -200, H + 200), b: zahl(q[e].b, 40, 1400) };
    if (q.spruch) o[f].spruch = { x: zahl(q.spruch.x, -100, 1000), y: zahl(q.spruch.y, -100, H), g: zahl(q.spruch.g, 30, 220) };
  }
  return o;
}
// Videos liegen in Stücken (Durable-Object-Werte höchstens 2 MB)
const TEIL = 1900000, VIDEO_MAX = 60e6, VIDEO_FEHLT = 'Video fehlt noch: im Dashboard den Reiter „Instagram“ einmal öffnen, dann wird es gezeichnet.';
async function strom(req, s, prefix, teile, groesse, typ) {
  let start = 0, ende = groesse - 1, status = 200;
  const r = (req.headers.get('Range') || '').match(/bytes=(\d*)-(\d*)/);
  if (r && (r[1] || r[2])) {
    if (r[1] === '') start = Math.max(0, groesse - Number(r[2])); else { start = Number(r[1]); if (r[2]) ende = Math.min(groesse - 1, Number(r[2])); }
    status = 206;
  }
  if (start > ende || start >= groesse) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${groesse}`, ...CORS } });
  const erster = Math.floor(start / TEIL), letzter = Math.min(teile - 1, Math.floor(ende / TEIL));
  // FixedLengthStream: Cloudflare schickt dann eine echte Content-Length (Instagram/TikTok wollen die)
  const { readable, writable } = typeof FixedLengthStream === 'function' ? new FixedLengthStream(ende - start + 1) : new TransformStream();
  (async () => {
    const w = writable.getWriter();
    try {
      for (let i = erster; i <= letzter; i++) {
        const u8 = await s.liesGross(prefix + i);
        if (!u8) throw new Error('Stück fehlt');
        await w.write(u8.subarray(i === erster ? start - i * TEIL : 0, i === letzter ? ende - i * TEIL + 1 : u8.length));
      }
      await w.close();
    } catch (e) { try { await w.abort(e); } catch (x) { /* egal */ } }
  })();
  const h = { 'Content-Type': typ, 'Content-Length': String(ende - start + 1), 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400', ...CORS };
  if (status === 206) h['Content-Range'] = `bytes ${start}-${ende}/${groesse}`;
  return new Response(readable, { status, headers: h });
}
const KI_PRO_TAG = 10;   // FLUX.2 klein ≈ 400 Neuronen pro Bild → bleibt sicher im Gratiskontingent (10.000/Tag)
const BILD_FEHLT = 'Bild fehlt noch: im Dashboard den Reiter „Instagram“ einmal öffnen, dann wird es gezeichnet.';

function cfgPruefen(e) {
  const c = {};
  c.modus = e.modus === 'auto' ? 'auto' : 'freigabe';
  const a = e.ankuendigung || {}, st = e.story || {}, er = e.ergebnis || {};
  c.ankuendigung = { aktiv: a.aktiv !== false, tage: Math.max(0, Math.min(14, parseInt(a.tage, 10) || 0)), zeit: istUhrzeit(a.zeit) ? a.zeit : '19:00' };
  c.story = { aktiv: st.aktiv !== false, zeit: istUhrzeit(st.zeit) ? st.zeit : '12:00' };
  c.ergebnis = { aktiv: er.aktiv !== false, zeit: istUhrzeit(er.zeit) ? er.zeit : '18:00' };
  const yt = e.youtube || {}, ytStd = CFG_STANDARD.youtube;
  c.youtube = {
    aktiv: yt.aktiv !== false, tage: Math.max(1, Math.min(14, parseInt(yt.tage, 10) || ytStd.tage)), sichtbar: yt.sichtbar === 'unlisted' ? 'unlisted' : 'public',
    stream: /^[A-Za-z0-9_-]{0,80}$/.test(String(yt.stream || '')) ? String(yt.stream || '') : '',
    titel: typeof yt.titel === 'string' && yt.titel.trim() ? yt.titel.slice(0, 200) : ytStd.titel,
    beschreibung: typeof yt.beschreibung === 'string' ? yt.beschreibung.slice(0, 4000) : ytStd.beschreibung,
    beschrQuelle: yt.beschrQuelle === 'eigen' ? 'eigen' : 'letzter',
    naechstes: yt.naechstes !== false
  };
  const tk = e.tiktok || {};
  c.tiktok = { typen: Array.isArray(tk.typen) ? ['ank', 'story', 'erg', 'woche', 'tab', 'monat', 'meilen', 'live'].filter(t => tk.typen.includes(t)) : CFG_STANDARD.tiktok.typen.slice() };
  const wo = e.woche || {};
  c.woche = { aktiv: wo.aktiv !== false, zeit: istUhrzeit(wo.zeit) ? wo.zeit : '17:00', pose: /^[A-Za-z0-9_.-]{1,80}\.(png|webp)$/.test(String(wo.pose || '')) || wo.pose === '' ? wo.pose : CFG_STANDARD.woche.pose };
  const tb = e.tabelle || {}, mo = e.monat || {}, me = e.meilen || {}, li = e.live || {};
  c.tabelle = { aktiv: tb.aktiv !== false, zeit: istUhrzeit(tb.zeit) ? tb.zeit : '18:00' };
  c.monat = { aktiv: mo.aktiv !== false, zeit: istUhrzeit(mo.zeit) ? mo.zeit : '18:00' };
  c.meilen = { aktiv: me.aktiv !== false, zeit: istUhrzeit(me.zeit) ? me.zeit : '20:00' };
  c.live = { aktiv: false };   // 13.12.2026: keine „Jetzt live“-Story mehr (li bleibt ungenutzt)
  const fo = e.format || {};
  c.format = {};
  for (const t of ['ank', 'story', 'erg', 'woche', 'tab', 'monat', 'meilen', 'live']) if (fo[t] === 'beitrag' || fo[t] === 'story') c.format[t] = fo[t];
  const vl = e.vorlagen || {};
  c.vorlagen = {};
  for (const t of ['ank', 'story', 'erg', 'woche']) {
    const x = vl[t] || {};
    c.vorlagen[t] = { modus: ['reihe', 'zufall', 'fest'].includes(x.modus) ? x.modus : 'reihe', kreids: x.kreids !== false, fest: /^[a-z0-9]{1,40}$/.test(String(x.fest || '')) ? x.fest : '' };
  }
  c.typen = Array.isArray(e.typen) ? TYPEN.filter(t => e.typen.includes(t)) : CFG_STANDARD.typen.slice();
  c.liveAb = ['quali', 'rennen', 'start'].includes(e.liveAb) ? e.liveAb : 'quali';
  c.kiHinweis = e.kiHinweis !== false;
  c.stimmung = e.stimmung in STIMMUNGEN ? e.stimmung : 'zufall';
  c.kamera = e.kamera in KAMERAS ? e.kamera : 'zufall';
  c.text = typeof e.text === 'string' && e.text.trim() ? e.text.slice(0, 2000) : CFG_STANDARD.text;
  c.textErgebnis = typeof e.textErgebnis === 'string' && e.textErgebnis.trim() ? e.textErgebnis.slice(0, 2000) : CFG_STANDARD.textErgebnis;
  for (const k of ['textTabelle', 'textMonat', 'textMeilen']) c[k] = typeof e[k] === 'string' && e[k].trim() ? e[k].slice(0, 2000) : CFG_STANDARD[k];
  for (const k of ['text', 'textErgebnis', 'textTabelle', 'textMonat', 'textMeilen']) c[k] = aufTwitch(c[k]);   // 13.12.2026: live auf Twitch statt YouTube
  return c;
}
async function ladeCfg(s) {
  const c = (await s.lies('cfg')) || {};
  return cfgPruefen({
    ...CFG_STANDARD, ...c,
    ankuendigung: { ...CFG_STANDARD.ankuendigung, ...(c.ankuendigung || {}) },
    story: { ...CFG_STANDARD.story, ...(c.story || {}) },
    ergebnis: { ...CFG_STANDARD.ergebnis, ...(c.ergebnis || {}) },
    woche: { ...CFG_STANDARD.woche, ...(c.woche || {}) },
    tabelle: { ...CFG_STANDARD.tabelle, ...(c.tabelle || {}) },
    monat: { ...CFG_STANDARD.monat, ...(c.monat || {}) },
    meilen: { ...CFG_STANDARD.meilen, ...(c.meilen || {}) },
    live: { ...CFG_STANDARD.live, ...(c.live || {}) },
    youtube: { ...CFG_STANDARD.youtube, ...(c.youtube || {}) },
    tiktok: { ...CFG_STANDARD.tiktok, ...(c.tiktok || {}) },
    vorlagen: { ...CFG_STANDARD.vorlagen, ...(c.vorlagen || {}) }
  });
}
async function ladeDesign(s) {
  const d = { ...DESIGN_STANDARD, ...((await s.lies('design')) || {}) };
  if (/youtube/i.test(d.liveText || '')) d.liveText = LIVE_TEXT;   // „Live auf …“ zeigt jetzt Twitch (13.12.2026)
  return d;
}
const farbeOk = f => /^#[0-9a-f]{6}$/i.test(String(f || ''));

// ─── Daten: Streamkalender + SPR-Ergebnisse + eigene Ergebnisse ──
// Eigene Rennen werden unter renn:<rennen> gemerkt (nur wenn sich etwas ändert),
// von Hand eingetragene Ergebnisse liegen unter merg:<rennen>.
async function datenLaden(s, jetzt = Date.now()) {
  const daten = await ladeDaten();
  try { daten.saison = await ladeSaison(s, daten, jetzt); } catch (e) { daten.saison = {}; }   // 🏆 Saisonfinale: Zahl der Rennen je SPR-Serie (ohne sie gibt es nur kein Finale-Schild)
  const [gemerkt, ergebnisse] = await Promise.all([s.liste('renn:'), s.liste('merg:')]);
  for (const [rk, r] of Object.entries(eigeneRennen(daten, jetzt))) {
    if (JSON.stringify(gemerkt['renn:' + rk] || null) !== JSON.stringify(r)) { await s.schreib('renn:' + rk, r); gemerkt['renn:' + rk] = r; }
  }
  daten.eigene = Object.entries(ergebnisse).map(([k, e]) => ({ rk: k.slice(5), ergebnis: e, rennen: gemerkt['renn:' + k.slice(5)] || null }))
    .filter(x => x.rennen);
  // Rennen, bei denen noch ein Ergebnis eingetragen werden kann (gestartet, höchstens 5 Tage her)
  daten.offen = Object.entries(gemerkt)
    .filter(([k, r]) => r && r.startMs <= jetzt && r.startMs > jetzt - ERG_TAGE * 86400000 && !ergebnisse['merg:' + k.slice(5)])
    .map(([k, r]) => ({ rennKey: k.slice(5), ...r }))
    .sort((a, b) => b.startMs - a.startMs);
  return daten;
}

// ─── Bilder ─────────────────────────────────────────────────
function bildTyp(u8) {
  if (u8[0] === 0x89 && u8[1] === 0x50) return 'image/png';
  if (u8[0] === 0xff && u8[1] === 0xd8) return 'image/jpeg';
  if (u8[0] === 0x52 && u8[1] === 0x49) return 'image/webp';
  if (u8[0] === 0x47 && u8[1] === 0x49) return 'image/gif';
  return '';
}
// Schrift-Datei erkennen (TTF, OTF, WOFF, WOFF2)
function schriftTyp(u8) {
  const k = String.fromCharCode(u8[0], u8[1], u8[2], u8[3]);
  if (k === 'wOF2') return 'font/woff2';
  if (k === 'wOFF') return 'font/woff';
  if (k === 'OTTO') return 'font/otf';
  if ((u8[0] === 0 && u8[1] === 1 && u8[2] === 0 && u8[3] === 0) || k === 'true') return 'font/ttf';
  return '';
}
// Bild aus dem Netz (Logo, Kalender-Bild) unverändert durchreichen – mit CORS, damit der Browser damit zeichnen darf
async function durchreichen(url) {
  url = String(url || '').trim();
  if (!/^https:\/\//i.test(url) || url.length > 500) return null;
  try {
    const r = await fetch(url, {
      cf: { cacheTtl: 86400, cacheEverything: true }, signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36', Accept: 'image/png,image/jpeg,image/webp,image/*;q=0.8' }
    });
    const typ = r.headers.get('content-type') || '';
    if (!r.ok || !/^image\//i.test(typ)) return null;
    return new Response(r.body, { headers: { 'Content-Type': typ, 'Cache-Control': 'public, max-age=86400', ...CORS } });
  } catch (e) { return null; }
}

// KI-Hintergrund für ein Rennen (Ankündigung, Story und Ergebnis teilen sich EIN Bild)
async function hintergrundKI(env, s, post, design, cfg, wunsch, neu) {
  const rk = rennKey(post.id);
  if (!neu && await s.lies('bgv:' + rk)) return { ok: true };
  const tag = new Date().toISOString().slice(0, 10);
  const heute = (await s.lies('ki:' + tag)) || 0;
  try {
    if (!env.AI) throw new Error('Cloudflare-KI ist nicht eingerichtet.');
    const k = await kiBild(env, post, {
      stimmung: (wunsch && wunsch.stimmung) || cfg.stimmung,
      kamera: (wunsch && wunsch.kamera) || cfg.kamera,
      fahrzeuge: design.fahrzeuge || ''
    }, { flux: heute < KI_PRO_TAG });
    await s.schreib('ki:' + tag, heute + 1);
    const bgv = ((await s.lies('bgv:' + rk)) || 0) + 1;
    await s.schreibGross('bgr:' + rk, k.bild);
    await s.schreib('bgv:' + rk, bgv);
    await s.schreib('bgm:' + rk, { quelle: 'ki', modell: k.modell, kiFehler: '', zeit: Date.now(), startMs: post.startMs });
    return { ok: true, bgv };
  } catch (e) {
    const m = (await s.lies('bgm:' + rk)) || {};
    const kiFehler = String((e && e.message) || e).slice(0, 300);
    await s.schreib('bgm:' + rk, { ...m, kiFehler, zeit: Date.now(), startMs: post.startMs });
    return { ok: false, kiFehler };
  }
}

// ─── Instagram ──────────────────────────────────────────────
const basis = env => String(env.IG_TOKEN || '').slice(-16);
async function aktuellerToken(env, s) {
  const t = await s.lies('token');
  if (t && t.wert && t.basis === basis(env)) return t.wert;
  return env.IG_TOKEN || '';
}
async function kontoLesen(env, s, erzwingen) {
  const token = await aktuellerToken(env, s);
  if (!token) return { verbunden: false, fehler: 'Noch kein Instagram-Token eingetragen.' };
  const uid = String(env.IG_USER_ID || '').trim();
  const k = await s.lies('konto');
  if (!erzwingen && k && k.verbunden && k.basis === basis(env) && k.uid === uid && Date.now() - k.zeit < 6 * 3600000) return k;
  try {
    const d = await konto(token, uid);
    const neu = { verbunden: true, user_id: d.user_id, username: d.username || '', zeit: Date.now(), basis: basis(env), uid };
    await s.schreib('konto', neu);
    return neu;
  } catch (e) {
    return { verbunden: false, fehler: String(e.message || e) };
  }
}
async function tokenPflege(env, s) {
  if (!env.IG_TOKEN || !verlaengerbar(env.IG_TOKEN)) return;
  const t = await s.lies('token');
  const jetzt = Date.now();
  const gleich = t && t.basis === basis(env);
  if (gleich && jetzt - t.zeit < 7 * 86400000) return;
  const alt = (gleich && t.wert) || env.IG_TOKEN;
  try {
    const d = await tokenVerlaengern(alt);
    await s.schreib('token', { wert: d.access_token || alt, basis: basis(env), zeit: jetzt, gueltigBis: d.expires_in ? jetzt + d.expires_in * 1000 : 0 });
  } catch (e) {
    await s.schreib('token', { wert: alt, basis: basis(env), zeit: jetzt - 6 * 86400000, fehler: String(e.message || e).slice(0, 200) });
  }
}

const STORY_ARTEN = ['story', 'woche', 'live'];
// Geht der Post in die Story? Standard wie STORY_ARTEN, in den Einstellungen je Art umstellbar
const istStory = (typ, cfg) => { const f = cfg && cfg.format && cfg.format[typ]; return f ? f === 'story' : STORY_ARTEN.includes(typ); };
const formatAbweichend = (typ, cfg) => istStory(typ, cfg) !== STORY_ARTEN.includes(typ);
// Läuft der Stream gerade? (kreids888-live, derselbe Dienst wie „ON AIR“ auf f2f-motorsport.com)
const LIVE_API = 'https://kreids888-live.kreids.workers.dev/';
async function liveJetzt() {
  try {
    const r = await fetch(LIVE_API, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    const d = r.ok ? await r.json() : null;
    return !!d && d.state === 'live';
  } catch (e) { return false; }
}
async function veroeffentlichen(env, s, post, design, cfg) {
  const zust = (await s.lies('post:' + post.id)) || {};
  // Sperre gegen doppeltes Posten (Zeitplan und „Jetzt posten“ gleichzeitig)
  if (zust.gepostet || (zust.laeuft && Date.now() - zust.laeuft < 5 * 60000)) return zust;
  if (!zust.version) { zust.fehler = BILD_FEHLT; await s.schreib('post:' + post.id, zust); return zust; }
  const videoOk = zust.video && zust.video.hash === zust.hash;
  if (zust.istVideo && !videoOk) { zust.fehler = VIDEO_FEHLT; await s.schreib('post:' + post.id, zust); return zust; }
  zust.laeuft = Date.now();
  await s.schreib('post:' + post.id, zust);
  const token = await aktuellerToken(env, s);
  try {
    if (!token) throw new Error('Kein Instagram-Token eingetragen.');
    const k = await kontoLesen(env, s, false);
    if (!k.verbunden) throw new Error(k.fehler || 'Instagram nicht verbunden.');
    const mediaId = await posten({
      token, uid: k.user_id,
      bildUrl: `${env.ORIGIN}/bild/${post.id}/${zust.version}.jpg`,
      videoUrl: zust.istVideo ? `${env.ORIGIN}/pvideo/${post.id}/${zust.video.v}.mp4` : '',
      typ: istStory(post.typ, cfg) ? 'story' : 'ank', text: istStory(post.typ, cfg) ? '' : bildtext(post, cfg, design, zust.werte, zust.edit),
      tags: [], kiHinweis: cfg.kiHinweis && !!zust.ki
    });
    zust.gepostet = { zeit: Date.now(), mediaId };
    zust.fehler = '';
    if (post.typ !== 'live') await dcMelden(s, async () => {   // „Jetzt live“ meldet Teil 1d
      let link = ''; try { link = (await pruefen(token, mediaId)).link || ''; } catch (e) { /* ohne Link */ }
      zust.gepostet.link = link;
      const story = istStory(post.typ, cfg), name = ART_NAME[post.typ] || 'Post', t = textTeile(story ? '' : bildtext(post, cfg, design, zust.werte, zust.edit));
      const was = [post.track || post.titel, post.serie].filter(Boolean).join(' – ');
      await discordMelden(env, {
        text: story ? `📱 Neue Instagram-Story: **${name}**` : `📸 Neuer Instagram-Beitrag: **${name}**`,
        titel: story ? (was ? `${name} · ${was}` : name) : (t.titel || name), link: link || (k.username ? `https://www.instagram.com/${k.username}/` : ''),
        beschreibung: story ? 'Story – 24 Stunden zu sehen' : t.rest, bild: `${env.ORIGIN}/bild/${post.id}/${zust.version}.jpg`,
        farbe: FARBE.instagram, fuss: story ? 'Instagram · Story' : 'Instagram · Beitrag'
      });
    });
  } catch (e) {
    zust.fehler = String((e && e.message) || e).slice(0, 400);
    zust.versuche = (zust.versuche || 0) + 1;
  }
  zust.laeuft = 0;
  await s.schreib('post:' + post.id, zust);
  return zust;
}
// Discord-Meldung: Fehler nur merken (fürs Dashboard), Posten läuft immer weiter
async function dcMelden(s, fn) {
  try { await fn(); await s.loesch('dc:fehler'); }
  catch (e) { try { await s.schreib('dc:fehler', { zeit: Date.now(), text: String((e && e.message) || e).slice(0, 200) }); } catch (e2) { /* egal */ } }
}

// ─── YouTube: Livestreams planen ────────────────────────────
// Ein Rennen = Daten der Story (sonst Ankündigung) + Spruch aus dem Thumbnail. Zustand unter yt:<rennen>,
// Thumbnail-Datei (vom Dashboard gezeichnet) unter ytb:<rennen>, dazu ytbh:<rennen> = { h, typ }.
function ytRennenListe(plan, thrs) {
  const m = new Map();
  for (const p of plan) {
    if (p.typ !== 'story' && p.typ !== 'ank') continue;
    const rk = rennKey(p.id), alt = m.get(rk);
    if (!alt || p.typ === 'story') m.set(rk, { ...p, rennKey: rk, spruch: ((thrs['thr:' + rk] || {}).spruch) || '' });
  }
  return [...m.values()].sort((a, b) => a.startMs - b.startMs);
}
// yt:-Schlüssel, die kein Rennen sind
const YT_META = ['yt:token', 'yt:fehler', 'yt:kanal', 'yt:eigene', 'yt:beschr'];
const ytHash = (r, cfg, beschr) => kurzHash(JSON.stringify([ytTexte(r, cfg.youtube, beschr), r.liveMs, cfg.youtube.sichtbar]));
// IDs aller Livestreams, die das Dashboard angelegt hat (die zählen nicht als „eigener“ Stream für die Beschreibung)
async function ytEigene(s) {
  const l = new Set((await s.lies('yt:eigene')) || []);
  for (const [k, z] of Object.entries(await s.liste('yt:'))) if (!YT_META.includes(k) && z && z.id) l.add(z.id);
  return l;
}
async function ytEigeneMerken(s, id) {
  const l = (await s.lies('yt:eigene')) || [];
  if (!l.includes(id)) { l.push(id); await s.schreib('yt:eigene', l.slice(-300)); }
}
// Beschreibung für die Streams: vom letzten eigenen YouTube-Stream (alle 3 Std. neu geholt). '' = eigener Text.
async function ytBeschreibung(s, zugang, cfg, frisch) {
  if (cfg.youtube.beschrQuelle === 'eigen') return '';
  let b = await s.lies('yt:beschr');
  if (zugang && (!b || frisch || Date.now() - (b.geholt || 0) > 3 * 3600000)) {
    try { const x = await ytLetzteBeschreibung(zugang, await ytEigene(s)); b = { ...(x || { text: '' }), geholt: Date.now() }; await s.schreib('yt:beschr', b); }
    catch (e) { /* alte Beschreibung behalten */ }
  }
  return (b && b.text) || '';
}
async function ytEinRennen(env, s, zugang, r, cfg, erzwingen, beschr) {
  const z = (await s.lies('yt:' + r.rennKey)) || {};
  if (!erzwingen && z.fehler && Date.now() - (z.zeit || 0) < 3600000) return z;
  const hash = ytHash(r, cfg, beschr);
  try {
    if (!z.id || z.hash !== hash || erzwingen) {
      const neu = !z.id;
      z.id = await ytPlanen(zugang, r, cfg.youtube, z.id, beschr); z.hash = hash;
      z.titel = ytTexte(r, cfg.youtube, beschr).titel;
      if (neu) {
        await ytEigeneMerken(s, z.id);
        const b = berlin(r.liveMs || r.startMs);
        await dcMelden(s, () => discordMelden(env, { text: '📅 Neuer YouTube-Stream geplant', titel: z.titel, link: 'https://youtu.be/' + z.id,
          beschreibung: `Live am ${b.wochentag}, ${b.tag} um ${b.zeit} Uhr`, bild: `https://i.ytimg.com/vi/${z.id}/hqdefault.jpg`, farbe: FARBE.youtube, fuss: 'YouTube · Livestream' }));
      }
    }
    const th = await s.lies('ytbh:' + r.rennKey);
    if (th && th.h && th.h !== z.thumbH) {
      const bytes = await s.liesGross('ytb:' + r.rennKey);
      if (bytes) { await ytThumbnail(zugang, z.id, bytes, th.typ === 'png' ? 'image/png' : 'image/jpeg'); z.thumbH = th.h; }
    }
    z.fehler = '';
  } catch (e) {
    z.fehler = String((e && e.message) || e).slice(0, 300);
    // Livestream wurde in YouTube gelöscht → beim nächsten Mal neu anlegen
    if (/not ?found|liveBroadcastNotFound|videoNotFound/i.test(z.fehler)) { delete z.id; delete z.hash; delete z.thumbH; }
  }
  z.zeit = Date.now(); z.startMs = r.startMs; z.liveMs = r.liveMs || r.startMs;
  await s.schreib('yt:' + r.rennKey, z);
  return z;
}
const YT_LIVE_AUS = true;
// Läuft gerade noch ein vom Dashboard angelegter Livestream? Vorbei = auf YouTube beendet, spätestens 4 Std. nach Live-Beginn.
const YT_VORBEI_NACH = 4 * 3600000;
async function ytLaeuftNoch(s, zugang, jetzt) {
  for (const [k, z] of Object.entries(await s.liste('yt:'))) {
    if (YT_META.includes(k) || !z || !z.id || z.vorbei) continue;
    const ab = z.liveMs || z.startMs || 0;
    if (!ab || ab > jetzt) continue;
    let vorbei = jetzt > ab + YT_VORBEI_NACH;
    if (!vorbei) {
      try { const i = (await ytInfos(zugang, [z.id]))[z.id]; vorbei = !i || i.status === 'complete' || i.status === 'revoked'; }
      catch (e) { vorbei = false; }
    }
    if (!vorbei) return true;
    await s.schreib(k, { ...z, vorbei: true });
  }
  return false;
}
async function ytAbgleich(env, s, plan, cfg, jetzt) {
  if (YT_LIVE_AUS) return;   // 13.12.2026: Streams laufen auf Twitch – keine YouTube-Livestreams mehr anlegen (Thumbnail gibt es weiter zum Laden)
  if (!cfg.youtube.aktiv || !ytEingerichtet(env) || !(await s.lies('yt:token'))) return;
  const zugang = await ytZugang(env, s);
  const thrs = await s.liste('thr:');
  const beschr = await ytBeschreibung(s, zugang, cfg);
  const liste = ytRennenListe(plan, thrs);
  // Das nächste Rennen gleich anlegen, sobald das vorige vorbei ist – egal wie weit weg
  let naechstes = '';
  if (cfg.youtube.naechstes) {
    const k = liste.find(r => r.startMs > jetzt);
    if (k && k.startMs - jetzt > cfg.youtube.tage * 86400000 && !(await ytLaeuftNoch(s, zugang, jetzt))) naechstes = k.rennKey;
  }
  let n = 2;   // höchstens 2 Rennen pro Lauf (Gratis-Tarif)
  for (const r of liste) {
    if (r.startMs <= jetzt) continue;
    const z = (await s.lies('yt:' + r.rennKey)) || {};
    // Noch nicht angelegt und weiter weg als „Tage vorher“: warten. Schon auf YouTube: immer aktuell halten (Text, Zeit, Thumbnail).
    if (!z.id && r.rennKey !== naechstes && r.startMs - jetzt > cfg.youtube.tage * 86400000) continue;
    const th = await s.lies('ytbh:' + r.rennKey);
    if (z.id && z.hash === ytHash(r, cfg, beschr) && (!th || th.h === z.thumbH)) continue;
    if (n-- <= 0) break;
    await ytEinRennen(env, s, zugang, r, cfg, false, beschr);
  }
}

// ─── TikTok: Entwurf in die Inbox ───────────────────────────
async function ttSenden(env, s, post, cfg, design) {
  const z = (await s.lies('post:' + post.id)) || {};
  if (!z.version) throw new Error('Bild fehlt noch – den Instagram-Reiter einmal öffnen.');
  if (z.istVideo && !(z.video && z.video.hash === z.hash)) throw new Error('Video fehlt noch – den Instagram-Reiter einmal öffnen.');
  const zugang = await ttZugang(env, s);
  const titel = titelMitTags(post.typ === 'woche' ? 'Stream Week' : post.typ === 'monat' ? 'Monatsbilanz' : [post.track || post.titel, post.serie].filter(Boolean).join(' · '), 90);
  const text = istStory(post.typ, cfg) ? textMitTags('#simracing #iracing #kreids888') : bildtext(post, cfg, design, z.werte, z.edit);
  try {
    const id = z.istVideo ? await ttVideoEntwurf(zugang, `${env.ORIGIN}/pvideo/${post.id}/${z.video.v}.mp4`)
      : await ttEntwurf(zugang, `${env.ORIGIN}/bild/${post.id}/${z.version}.jpg`, titel, text);
    z.tiktok = { zeit: Date.now(), publishId: id };
  } catch (e) {
    z.tiktok = { ...(z.tiktok || {}), fehler: String((e && e.message) || e).slice(0, 300), versuche: ((z.tiktok && z.tiktok.versuche) || 0) + 1, zuletzt: Date.now() };
  }
  await s.schreib('post:' + post.id, z);
  return z.tiktok;
}

// ─── 🎬 Clips (Clip-Fabrik) ─────────────────────────────────
// Das Dashboard baut aus einem Clip ein fertiges Neon-Video (MP4) und lädt es in Stücken hoch.
// clip:<id> = { id, vorlage, titel, text, postMs, insta, tiktok, test, thumbMs, video, gepostet, tt, fehler, versuche }
// ▶ quer (NEU 25.11.2026): YouTube-Video 16:9 aus der Toolbox. Liegt schon privat auf YouTube (ytq = { id }), kein Video hier im Speicher.
//   Zum Termin und nach der Freigabe schaltet der Zeitplan es öffentlich (dann yt = { id }).
// cvteil:<id>:<v>:<n> = Video-Stücke · cbild:<id> = Vorschaubild · clipcfg = { zeit, test }
const CLIP_STANDARD = { zeit: '18:30', test: true };
async function ladeClipCfg(s) {
  const c = (await s.lies('clipcfg')) || {};
  return { zeit: istUhrzeit(c.zeit) ? c.zeit : CLIP_STANDARD.zeit, test: c.test !== false, trailer: c.trailer !== false, abend: c.abend !== false, top5: c.top5 !== false, freigabe: c.freigabe !== false, luecken: c.luecken !== false, testFehler: c.testFehler || '', testFehlerZeit: c.testFehlerZeit || 0 };
}
// Clip ist ganz draußen (Instagram und/oder TikTok, je nachdem was angehakt war)
// 🤖 Automatik (NEU 20.11.2026): vom Dashboard von selbst gebaut (Stream-Trailer, Rennabend, Top 5). Geht nur mit Freigabe raus (abschaltbar).
const istAuto = c => !!(c && (c.auto || c.trailer || /^kar(top5|abend)$/.test(c.vorlage || '')));
const clipDraussen = c => (c.insta === false || !!c.gepostet) && (!c.tiktok || !!c.tt) && (!c.youtube || !!c.yt);
function clipPruefen(c, b) {
  const n = { ...c };
  if (typeof b.vorlage === 'string') n.vorlage = b.vorlage.replace(/[^a-z0-9]/g, '').slice(0, 20);
  if (typeof b.titel === 'string') n.titel = b.titel.replace(/[<>]/g, '').slice(0, 80);
  if (typeof b.text === 'string') n.text = b.text.replace(/[<>]/g, '').slice(0, 2200);
  if (b.postMs !== undefined) { const t = Number(b.postMs); if (t > Date.now() - 60000 && t < Date.now() + 120 * 86400000) n.postMs = t; }
  for (const k of ['insta', 'tiktok', 'youtube', 'test']) if (b[k] !== undefined) n[k] = b[k] !== false;
  if (b.thumbMs !== undefined) n.thumbMs = Math.max(0, Math.min(90000, Math.round(Number(b.thumbMs) || 0)));
  if (b.quer !== undefined && !c.ytq) n.quer = b.quer === true;                                               // ▶ YouTube-Video quer (nur YouTube)
  if (b.dauer !== undefined) n.dauer = Math.max(0, Math.min(n.quer ? 43200 : 180, Number(b.dauer) || 0));
  if (typeof b.trailer === 'string') n.trailer = b.trailer.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 160);   // 🔴 Stream-Trailer: gehört zu diesem Rennen
  if (b.trailerLive !== undefined) n.trailerLive = Math.max(0, Number(b.trailerLive) || 0);                 // … und nennt diese „Live ab“-Zeit
  if (typeof b.quelle === 'string') n.quelle = b.quelle.replace(/[^A-Za-z0-9_:.-]/g, '').slice(0, 160);      // woraus der Post gebaut ist (gegen Doppelte): top5:…, abend:…, tag2:…, bilder:…
  if (b.kar !== undefined) n.kar = b.kar === true;                                                           // 🖼 Karussell (Bilder statt Video): Instagram, auf Wunsch auch TikTok (Foto-Entwurf)
  if (b.nr !== undefined) n.nr = Math.max(0, Math.min(99999, Math.round(Number(b.nr) || 0)));                // 🔢 Folge in der Reihe
  if (n.kar) { n.youtube = false; n.test = false; }   // NEU 24.11.2026: Karussell darf auch zu TikTok (Foto-Entwurf), YouTube kann keine Bilder
  if (n.quer) { n.insta = false; n.tiktok = false; n.youtube = true; n.test = false; n.kar = false; }   // ▶ quer geht nur zu YouTube
  for (const k of ['auto', 'frei', 'aus']) if (b[k] !== undefined) n[k] = b[k] === true;
  if (typeof b.kreativ === 'string') n.kreativ = b.kreativ.replace(/[^a-z0-9]/g, '').slice(0, 40);              // 🎨 Kreativ-Post (NEU 13.12.2026): gehört zu diesem Entwurf
  if (b.story !== undefined) n.story = b.story === true;                                                     // … und geht als Story raus (Bild oder Video)
  if (n.kreativ) { n.youtube = false; n.test = false; }
  if (typeof b.einst === 'string') n.einst = b.einst.slice(0, 6000);                                         // ✏️ Einstellungen eines automatischen Posts (zum Bearbeiten)                     // 🤖 von selbst gebaut · ✓ freigegeben · ✕ nicht posten
  return n;
}
// Nächster freier Tag zur eingestellten Uhrzeit (ein Clip pro Tag)
async function naechsterClipPlatz(s, jetzt = Date.now()) {
  const cfg = await ladeClipCfg(s), clips = Object.values(await s.liste('clip:'));
  const belegt = new Set(clips.filter(c => c && c.postMs && !c.trailer && !c.kar).map(c => berlin(c.postMs).datum));   // Trailer und Karussells belegen keinen Clip-Tag
  const heute = berlin(jetzt).datum;
  for (let i = 0; i < 90; i++) {
    const tag = tageZurueck(heute, -i), ms = berlinZuMs(tag, cfg.zeit);
    if (ms > jetzt + 5 * 60000 && !belegt.has(tag)) return ms;
  }
  return jetzt + 3600000;
}
const clipTeile = c => [...(c && c.video ? Array.from({ length: c.video.teile || 0 }, (_, i) => `cvteil:${c.id}:${c.video.v}:${i}`) : []),
  ...(c && c.karussell ? Array.from({ length: c.karussell.n || 0 }, (_, i) => `ckar:${c.id}:${c.karussell.v}:${i}`) : [])];
const karUrls = (env, c) => Array.from({ length: (c.karussell && c.karussell.n) || 0 }, (_, i) => `${env.ORIGIN}/ckar/${c.id}/${c.karussell.v}/${i}.jpg`);
// Video eines Clips als Strom mit fester Länge (für den YouTube-Upload): über die eigene /cvideo-Adresse, sonst direkt aus dem Speicher
async function clipStrom(env, s, c) {
  const n = c.video.groesse;
  try {
    const r = await fetch(`${env.ORIGIN}/cvideo/${c.id}/${c.video.v}.mp4`);
    if (r.ok && r.body && Number(r.headers.get('Content-Length')) === n) {
      if (typeof FixedLengthStream !== 'function') return r.body;
      const { readable, writable } = new FixedLengthStream(n);
      r.body.pipeTo(writable).catch(() => { /* Upload bricht dann ab */ });
      return readable;
    }
    if (r.body) r.body.cancel().catch(() => {});
  } catch (e) { /* dann direkt */ }
  return (await strom(new Request('https://intern/'), s, `cvteil:${c.id}:${c.video.v}:`, c.video.teile, n, 'video/mp4')).body;
}
// Posten: Instagram-Reel (wahlweise als Test-Reel) und TikTok-Entwurf, jedes mit eigenen Versuchen
// 🔴 Jeder Clip zeigt auf den nächsten Stream (NEU 20.11.2026, ab 13.12.2026 live auf Twitch), gerechnet beim Posten (also immer aktuell)
const YT_KANAL = 'https://www.youtube.com/@Kreids888';
const TRAILER_VOR = 2.5 * 3600000;   // 🔴 Stream-Trailer gehen 2,5 Stunden vor „Live ab“ raus (das Dashboard baut sie)
// Alle kommenden Streams, auch wenn Story und Ankündigung aus sind (für die Stream-Trailer)
const planStreams = (daten, cfg, jetzt) => bauePlan(daten, { ...cfg, story: { ...(cfg.story || {}), aktiv: true, zeit: (cfg.story && cfg.story.zeit) || '12:00' } }, jetzt).filter(p => ['ank', 'story', 'live'].includes(p.typ));
async function streamHinweis(s) {
  try {
    const jetzt = Date.now(), plan = planStreams(await datenLaden(s), await ladeCfg(s), jetzt);   // nur echte Streams (der Wochenplan-Post hat Montag 00:00 als Zeit und ist kein Stream)
    const n = plan.filter(p => p.liveMs > jetzt && p.liveMs < jetzt + 14 * 86400000).sort((a, b) => a.liveMs - b.liveMs)[0];
    if (!n) return null;
    const b = berlin(n.liveMs);
    return { wann: `${b.wt} ${b.tag} ${b.zeit} Uhr`, link: TWITCH };   // live auf Twitch (13.12.2026)
  } catch (e) { return null; }
}
async function clipPosten(env, s, id, opt = {}) {
  let c = await s.lies('clip:' + id);
  if (!c) throw new Error('Clip nicht gefunden.');
  if (!c.video && !c.karussell) { c.fehler = c.kar ? 'Die Bilder fehlen noch. Bitte löschen, das Dashboard baut sie neu.' : 'Video fehlt noch – im Dashboard nochmal „Bauen“.'; await s.schreib('clip:' + id, c); return c; }
  if (c.laeuft && Date.now() - c.laeuft < 5 * 60000) return c;
  c.laeuft = Date.now();
  await s.schreib('clip:' + id, c);
  const videoUrl = c.video ? `${env.ORIGIN}/cvideo/${id}/${c.video.v}.mp4` : '', cfg = await ladeClipCfg(s);
  const text = textMitTags(c.text || '');   // #simracing #iracing #gt3 #crash am Ende der ersten Zeile (auch bei schon angelegten Clips)
  const strm = await streamHinweis(s);
  const textIg = c.kreativ ? text.trim() : `${text.trim()}\n\n🔴 Mehr davon live auf Twitch: kreids888${strm ? `\nNächster Stream: ${strm.wann}` : ''}`;   // 🎨 Kreativ: genau dein Text
  if (c.insta && !c.gepostet && opt.insta !== false) {
    try {
      const token = await aktuellerToken(env, s);
      if (!token) throw new Error('Kein Instagram-Token eingetragen.');
      const k = await kontoLesen(env, s, false);
      if (!k.verbunden) throw new Error(k.fehler || 'Instagram nicht verbunden.');
      // Test-Reel ging zuletzt nicht → eine Woche lang gleich normal posten, dann wieder probieren
      let test = !c.karussell && c.test !== false && cfg.test && !(cfg.testFehler && Date.now() - cfg.testFehlerZeit < 7 * 86400000), mediaId;
      const einzeln = c.kreativ && (c.story || (c.karussell && c.karussell.n === 1));   // 🎨 Kreativ: ein Bild, Story-Bild oder Story-Video
      try { mediaId = einzeln ? await posten({ token, uid: k.user_id, bildUrl: c.karussell ? karUrls(env, c)[0] : '', videoUrl: c.karussell ? '' : videoUrl, typ: c.story ? 'story' : 'ank', text: textIg })
        : c.karussell ? await karussellPosten({ token, uid: k.user_id, bildUrls: karUrls(env, c), text: textIg }) : await posten({ token, uid: k.user_id, videoUrl, typ: 'reel', text: textIg, thumbMs: c.thumbMs || 0, test }); }
      catch (e) {
        const msg = String((e && e.message) || e);
        if (!test || /verarbeiten/.test(msg)) throw e;
        // Test-Reels gehen (noch) nicht bei diesem Konto → normal posten und merken
        mediaId = await posten({ token, uid: k.user_id, videoUrl, typ: 'reel', text: textIg, thumbMs: c.thumbMs || 0 });
        test = false;
        await s.schreib('clipcfg', { ...cfg, testFehler: msg.slice(0, 200), testFehlerZeit: Date.now() });
      }
      c.gepostet = { zeit: Date.now(), mediaId, test };
      try { c.gepostet.link = (await pruefen(token, mediaId)).link || ''; } catch (e) { /* Link ist nur schön */ }
      c.fehler = '';
      const t = textTeile(text);
      const art = c.kreativ ? (c.story ? 'Story' : c.karussell ? (c.karussell.n > 1 ? 'Karussell' : 'Beitrag') : 'Reel') : '';
      await dcMelden(s, () => discordMelden(env, { text: art ? `🎨 Neuer Instagram-${art === 'Story' ? 'Story' : art === 'Reel' ? 'Reel' : art === 'Karussell' ? 'Karussell' : 'Beitrag'}` : (c.karussell ? '🖼 Neues Karussell auf Instagram' : '🎬 Neues Reel auf Instagram') + (test ? ' (Test-Reel)' : ''), titel: t.titel || c.titel || 'Neues Reel',
        link: c.gepostet.link || (k.username ? `https://www.instagram.com/${k.username}/reels/` : ''), beschreibung: t.rest, bild: `${env.ORIGIN}/cbild/${id}.jpg`,
        farbe: FARBE.instagram, fuss: art ? 'Instagram · ' + art : c.karussell ? 'Instagram · Karussell' : test ? 'Instagram · Test-Reel (zuerst für Nicht-Follower)' : 'Instagram · Reel' }));
    } catch (e) { c.fehler = String((e && e.message) || e).slice(0, 400); c.versuche = (c.versuche || 0) + 1; }
  }
  if (c.tiktok && !c.tt && opt.tiktok !== false && ttEingerichtet(env) && await s.lies('tt:token')) {
    try {
      const zugang = await ttZugang(env, s);
      // 🖼 Karussell → Foto-Beitrag mit allen Bildern als Entwurf (Musik in der TikTok-App), sonst das Video
      const publishId = c.karussell ? await ttEntwurf(zugang, karUrls(env, c), textTeile(text).titel || c.titel || '', textIg) : await ttVideoEntwurf(zugang, videoUrl);
      c.tt = { zeit: Date.now(), publishId }; c.ttFehler = '';
    }
    catch (e) { c.ttFehler = String((e && e.message) || e).slice(0, 300); c.ttVersuche = (c.ttVersuche || 0) + 1; }
  }
  if (c.youtube && !c.yt && opt.youtube !== false && ytEingerichtet(env) && await s.lies('yt:token')) {
    try {
      const zugang = await ytZugang(env, s), t = textTeile(text);
      const tags = [...new Set((text.match(/#[\p{L}\d_]+/gu) || []).map(x => x.slice(1).toLowerCase()))];
      const beschr = `${text.trim()}\n\n${strm ? `🔴 Nächster Stream: ${strm.wann} → ${strm.link}\n` : ''}▶ Kanal abonnieren: ${YT_KANAL}?sub_confirmation=1` + (/#shorts/i.test(text) ? '' : '\n\n#shorts');
      const v = await ytShortHochladen(zugang, { titel: titelMitTags(t.titel || c.titel || 'Simracing', 100), beschreibung: beschr, tags, body: await clipStrom(env, s, c), groesse: c.video.groesse });
      c.yt = { zeit: Date.now(), id: v.id, privat: v.sichtbar !== 'public', tags: true };
      c.ytFehler = '';
      if (!c.yt.privat) await dcMelden(s, () => discordMelden(env, { text: '▶ Neuer YouTube-Short', titel: t.titel || c.titel || 'Neuer Short', link: 'https://youtube.com/shorts/' + v.id,
        beschreibung: t.rest, bild: `${env.ORIGIN}/cbild/${id}.jpg`, farbe: FARBE.youtube, fuss: 'YouTube · Short' }));
    } catch (e) { c.ytFehler = String((e && e.message) || e).slice(0, 300); c.ytVersuche = (c.ytVersuche || 0) + 1; }
  }
  c.laeuft = 0;
  await s.schreib('clip:' + id, c);
  return c;
}
async function querOeffentlich(env, s, id) {
  const c = await s.lies('clip:' + id);
  if (!c || !c.quer || !c.ytq || c.yt) return c;
  try {
    const sichtbar = await ytOeffentlich(await ytZugang(env, s), c.ytq.id);
    c.yt = { zeit: Date.now(), id: c.ytq.id, privat: sichtbar !== 'public', tags: true };   // Titel hat die Pflicht-Hashtags schon seit dem Hochladen
    c.ytFehler = '';
    const t = textTeile(textMitTags(c.text || ''));
    if (!c.yt.privat) await dcMelden(s, () => discordMelden(env, { text: '▶ Neues Video auf YouTube', titel: c.titel || t.titel || 'Neues Video', link: 'https://youtu.be/' + c.ytq.id,
      beschreibung: t.rest, bild: `${env.ORIGIN}/cbild/${id}.jpg`, farbe: FARBE.youtube, fuss: 'YouTube · Video' }));
  } catch (e) { c.ytFehler = String((e && e.message) || e).slice(0, 300); c.ytVersuche = (c.ytVersuche || 0) + 1; }
  await s.schreib('clip:' + id, c);
  return c;
}
async function clipsListe(env, s) {
  const roh = await s.liste('clip:');
  return Object.values(roh).filter(c => c && c.id).sort((a, b) => (a.postMs || 0) - (b.postMs || 0)).map(c => ({
    id: c.id, vorlage: c.vorlage || '', titel: c.titel || '', text: c.text ? textMitTags(c.text) : '', postMs: c.postMs || 0, dauer: c.dauer || 0,
    insta: c.insta !== false, tiktok: !!c.tiktok, test: c.test !== false,
    video: c.video ? `${env.ORIGIN}/cvideo/${c.id}/${c.video.v}.mp4` : '', bild: c.bild ? `${env.ORIGIN}/cbild/${c.id}.jpg?v=${c.bild}` : '',
    gepostet: c.gepostet ? { zeit: c.gepostet.zeit || 0, link: c.gepostet.link || '', test: !!c.gepostet.test } : null,
    tt: c.tt ? { zeit: c.tt.zeit || 0 } : null, fehler: c.fehler || '', ttFehler: c.ttFehler || '', versuche: c.versuche || 0,
    youtube: !!c.youtube, yt: c.yt ? { zeit: c.yt.zeit || 0, link: (c.quer ? 'https://youtu.be/' : 'https://youtube.com/shorts/') + c.yt.id, privat: !!c.yt.privat } : null, ytFehler: c.ytFehler || '', weg: !!c.weg,
    quer: !!c.quer, ytq: c.ytq ? { id: c.ytq.id, zeit: c.ytq.zeit || 0, studio: 'https://studio.youtube.com/video/' + c.ytq.id + '/edit', bild: !!c.ytq.bild } : null,
    zahlen: c.zahlen || null, trailer: c.trailer || '', trailerLive: c.trailerLive || 0, quelle: c.quelle || '', nr: c.nr || 0,
    auto: istAuto(c), frei: !!c.frei, aus: !!c.aus, einst: c.einst || '',
    kar: !!c.kar, karussell: c.karussell ? c.karussell.n : 0, kbilder: c.karussell && !c.weg ? karUrls(env, c) : [],
    kreativ: c.kreativ || '', story: !!c.story
  }));
}

// ─── Zeitplan (alle 10 Minuten) ─────────────────────────────
async function zyklus(env) {
  const s = speicher(env);
  const jetzt = Date.now();
  const [cfg, design] = await Promise.all([ladeCfg(s), ladeDesign(s)]);
  let daten;
  try { daten = await datenLaden(s, jetzt); } catch (e) { await s.schreib('lauf', { zeit: jetzt, fehler: String(e.message || e) }); return; }
  const plan = bauePlan(daten, cfg, jetzt);
  const st = await s.liste('post:');
  // 1. Fällige Posts senden (nur mit fertigem Bild aus dem Dashboard)
  let live = null;   // kreids888-live höchstens einmal pro Lauf fragen
  for (const p of plan) {
    const z = st['post:' + p.id] || {};
    if (z.gepostet || z.uebersprungen || (z.versuche || 0) >= 3) continue;
    if (p.typ === 'live') {   // „Jetzt live“: sobald der Stream läuft (ab 45 Min. vor „Live ab“ bis 3 Std. danach)
      if (jetzt < p.postMs - LIVE_VOR || jetzt > p.liveBisMs || !(cfg.modus === 'auto' || z.freigegeben)) continue;
      if (live === null) live = await liveJetzt();
      if (live) await veroeffentlichen(env, s, p, design, cfg);
      continue;
    }
    if (p.postMs <= jetzt && ((cfg.modus === 'auto' && jetzt - p.postMs < VERPASST_NACH) || z.freigegeben)) await veroeffentlichen(env, s, p, design, cfg);
  }
  // 1b. TikTok-Entwürfe (gleiche Zeit wie Instagram, eigene Versuche; nur frische Posts, alte nur per Knopf)
  if (cfg.tiktok.typen.length && ttEingerichtet(env) && await s.lies('tt:token')) {
    const st2 = await s.liste('post:');
    for (const p of plan) {
      if (!cfg.tiktok.typen.includes(p.typ) || p.postMs > jetzt) continue;
      const z = st2['post:' + p.id] || {};
      if (p.typ === 'live' && !z.gepostet) continue;   // Jetzt live: erst, wenn du wirklich live bist
      if (z.uebersprungen || !z.version) continue;
      const frisch = jetzt - p.postMs < 6 * 3600000 || (z.gepostet && jetzt - (z.gepostet.zeit || 0) < 6 * 3600000);
      if (!frisch || !((cfg.modus === 'auto' && jetzt - p.postMs < VERPASST_NACH) || z.freigegeben || z.gepostet)) continue;
      if (z.tiktok && (z.tiktok.zeit || (z.tiktok.versuche || 0) >= 3 || jetzt - (z.tiktok.zuletzt || 0) < 3600000)) continue;
      try { await ttSenden(env, s, p, cfg, design); } catch (e) { /* nächster Lauf */ }
    }
  }
  // 1b2. 🎬 Clips: fällige posten (Instagram und TikTok je mit eigenen Versuchen, höchstens 24 Std. zu spät;
  //      YouTube-Shorts auch für ältere Clips nachziehen, höchstens 2 pro Lauf)
  try {
    const tok = ttEingerichtet(env) && !!(await s.lies('tt:token')), ytOk = ytEingerichtet(env) && !!(await s.lies('yt:token'));
    const clips = Object.values(await s.liste('clip:')).filter(c => c && c.id).sort((a, b) => (a.postMs || 0) - (b.postMs || 0));
    if (ytOk && !(await s.lies('clipyt'))) {   // einmalig: alle bisherigen Clips auch auf YouTube
      for (const c of clips) if (c.video && c.youtube === undefined) { c.youtube = true; await s.schreib('clip:' + c.id, c); }
      await s.schreib('clipyt', { zeit: jetzt });
    }
    if (ytOk) {   // schon hochgeladene Shorts: Pflicht-Hashtags in den Titel nachtragen (einmal je Short, höchstens 3 pro Lauf)
      let n = 3;
      for (const c of clips) {
        if (n <= 0 || !c.yt || !c.yt.id || c.yt.tags) continue;
        n--;
        try { await ytTitelSetzen(await ytZugang(env, s), c.yt.id, textTeile(textMitTags(c.text || '')).titel || c.titel || 'Simracing'); c.yt.tags = true; }
        catch (e) { if (/not ?found|videoNotFound/i.test(String(e.message || e))) c.yt.tags = 'weg'; else if ((c.yt.tagsV = (c.yt.tagsV || 0) + 1) >= 3) c.yt.tags = 'fehler'; }
        await s.schreib('clip:' + c.id, c);
      }
    }
    let ytFrei = 2;
    const freigabeNoetig = (await ladeClipCfg(s)).freigabe;
    for (const c of clips) {
      if ((!c.video && !c.karussell) || !c.postMs || c.postMs > jetzt || c.trailerWeg) continue;
      if (c.aus || (istAuto(c) && freigabeNoetig && !c.frei)) continue;   // „Nicht posten“ · 🤖 Automatik wartet auf Freigabe
      if (c.trailer && !c.gepostet && !c.tt && !c.yt) {   // 🔴 Trailer nur, wenn der Stream noch zur selben Zeit im Kalender steht
        const pl = planStreams(daten, cfg, jetzt).find(p => rennKey(p.id) === c.trailer);
        if (!pl || jetzt >= pl.liveMs || Math.abs(pl.liveMs - (c.trailerLive || c.postMs + TRAILER_VOR)) > 60000) {
          c.trailerWeg = true; c.fehler = 'Der Stream wurde verschoben oder abgesagt, oder er läuft schon. Dieser Trailer geht nicht raus.';
          await s.schreib('clip:' + c.id, c); continue;
        }
      }
      const frisch = jetzt - c.postMs <= 24 * 3600000;
      const insta = frisch && c.insta !== false && !c.gepostet && (c.versuche || 0) < 3;
      const tt = frisch && c.tiktok && !c.tt && tok && (c.ttVersuche || 0) < 3;
      const yt = ytOk && c.youtube && !c.yt && (c.ytVersuche || 0) < 3 && ytFrei > 0;
      if (yt) ytFrei--;
      if (insta || tt || yt) await clipPosten(env, s, c.id, { insta, tiktok: tt, youtube: yt });
    }
    // ▶ YouTube-Videos quer: liegen schon privat auf YouTube. Zum Termin (und nach der Freigabe) öffentlich schalten.
    if (ytOk) for (const c of clips) {
      if (!c.quer || !c.ytq || c.yt || c.aus || !c.postMs || c.postMs > jetzt || (c.ytVersuche || 0) >= 3) continue;
      if (freigabeNoetig && !c.frei) continue;   // wartet auf Freigabe (auch nach dem Termin: dann geht es gleich nach der Freigabe raus)
      await querOeffentlich(env, s, c.id);
    }
  } catch (e) { /* nächster Lauf */ }
  // 1b3. 📈 Zahlen der Clips (Aufrufe, Likes, Kommentare): in den ersten 3 Tagen alle 3 Std., danach einmal am Tag, nach 30 Tagen nicht mehr.
  //       Höchstens 4 Clips pro Lauf (wenige Abrufe, bleibt im Gratis-Kontingent).
  try {
    const gepostet = Object.values(await s.liste('clip:')).filter(c => c && c.id && ((c.gepostet && c.gepostet.mediaId) || (c.yt && c.yt.id)));
    const alter = c => jetzt - Math.max((c.gepostet && c.gepostet.zeit) || 0, (c.yt && c.yt.zeit) || 0);
    const dran = gepostet.filter(c => alter(c) < 30 * 86400000 && jetzt - ((c.zahlen && c.zahlen.zeit) || 0) > (alter(c) < 3 * 86400000 ? 3 : 24) * 3600000)
      .sort((a, b) => ((a.zahlen && a.zahlen.zeit) || 0) - ((b.zahlen && b.zahlen.zeit) || 0)).slice(0, 4);
    if (dran.length) {
      const ytIds = dran.filter(c => c.yt && c.yt.id).map(c => c.yt.id);
      let ytM = {};
      if (ytIds.length && ytEingerichtet(env) && await s.lies('yt:token')) { try { ytM = await ytZahlen(await ytZugang(env, s), ytIds); } catch (e) { /* nächster Lauf */ } }
      let token = ''; try { token = await aktuellerToken(env, s); } catch (e) { /* ohne Instagram */ }
      for (const c of dran) {
        const z = { ...(c.zahlen || {}), zeit: jetzt };
        if (c.yt && ytM[c.yt.id]) z.yt = ytM[c.yt.id];
        if (token && c.gepostet && c.gepostet.mediaId) { try { z.ig = await zahlen(token, c.gepostet.mediaId); } catch (e) { /* alte Zahlen bleiben */ } }
        const frisch = await s.lies('clip:' + c.id);
        if (frisch) { frisch.zahlen = z; await s.schreib('clip:' + c.id, frisch); }
      }
    }
  } catch (e) { /* nächster Lauf */ }
  // 1c. YouTube-Livestreams planen
  try { await ytAbgleich(env, s, plan, cfg, jetzt); } catch (e) { await s.schreib('yt:fehler', { zeit: jetzt, text: String(e.message || e).slice(0, 300) }); }
  // 1d. Discord: „Jetzt live“ – einmal, wenn der Stream startet (höchstens alle 2 Std.)
  if (discordEingerichtet(env)) {
    try {
      if (live === null) live = await liveJetzt();
      const dl = (await s.lies('dc:live')) || {};
      if (live && !dl.an) {
        if (jetzt - (dl.gemeldet || 0) > 2 * 3600000) {
          // 13.12.2026: live auf Twitch
          await dcMelden(s, () => discordMelden(env, { text: '🔴 **Kreids888 ist jetzt live!**', titel: 'Jetzt live auf Twitch',
            link: TWITCH, bild: '', farbe: FARBE.twitch, fuss: 'Twitch · live' }));
          dl.gemeldet = jetzt;
        }
        await s.schreib('dc:live', { ...dl, an: true });
      } else if (!live && dl.an) await s.schreib('dc:live', { ...dl, an: false });
    } catch (e) { /* nächster Lauf */ }
  }
  // 2. KI-Hintergründe für die Rennen der nächsten 48 Stunden (höchstens 2 pro Lauf)
  let ki = 2;
  const gesehen = new Set();
  for (const p of plan) {
    if (p.postMs - jetzt > 48 * 3600000 || ki <= 0) break;
    const rk = rennKey(p.id);
    if (p.typ === 'woche' || p.typ === 'monat' || gesehen.has(rk) || p.kalenderBild || (st['post:' + p.id] || {}).gepostet) continue;
    gesehen.add(rk);
    if (await s.lies('bgv:' + rk)) continue;
    const m = await s.lies('bgm:' + rk);
    if (m && m.kiFehler && jetzt - (m.zeit || 0) < 6 * 3600000) continue;
    ki--;
    await hintergrundKI(env, s, p, design, cfg, null, false);
  }
  // 2b. Thumbnail-Sprüche: jedes Rennen der nächsten 7 Tage bekommt von selbst einen eigenen (höchstens 2 pro Lauf)
  try {
    const thrs = await s.liste('thr:');
    const benutzt = new Set(Object.values(thrs).map(x => x && x.spruch).filter(Boolean));   // jeder Spruch nur einmal
    let n = 2;
    const fertig = new Set();
    for (const p of plan) {
      if (n <= 0) break;
      const rk = rennKey(p.id);
      if ((p.typ !== 'story' && p.typ !== 'ank') || fertig.has(rk) || p.startMs < jetzt || p.startMs - jetzt > 7 * 86400000) continue;
      fertig.add(rk);
      const alt = thrs['thr:' + rk] || {};
      if (alt.spruch) continue;
      n--;
      const { auto } = await sprueche(env, p, benutzt);
      if (!auto) continue;
      benutzt.add(auto);
      await s.schreib('thr:' + rk, { ...alt, spruch: auto, auto: true, startMs: alt.startMs || p.startMs });
    }
  } catch (e) { /* nächster Lauf */ }
  // 3. Token verlängern
  await tokenPflege(env, s);
  // 4. Aufräumen: Einträge älter als 14 Tage, alte KI-Tageszähler, Reste der alten Version (th:, thb:, nz:, nb:)
  const weg = [];
  // 4a. Gesendetes 1 Tag nach dem Senden löschen (dann haben Instagram, TikTok, YouTube und Discord es längst abgeholt)
  try {
    const frueher = ms => ms && ms < jetzt - 86400000;
    for (const [k, z0] of Object.entries(st)) {   // Post-Bilder und -Videos
      if (!z0 || z0.weg || !z0.gepostet || !frueher(z0.gepostet.zeit)) continue;
      const z = await s.lies(k); if (!z || z.weg || !z.gepostet) continue;
      const id = k.slice(5);
      weg.push('img:' + id);
      if (z.video) for (let i = 0; i < (z.video.teile || 0); i++) weg.push(`pvteil:${id}:${z.video.v}:${i}`);
      z.weg = jetzt; await s.schreib(k, z);
    }
    for (const c of Object.values(await s.liste('clip:'))) {   // Clip-Videos: wenn Instagram, TikTok und YouTube durch sind
      if (!c || c.weg || (!c.video && !c.karussell) || !clipDraussen(c)) continue;
      if (!frueher(Math.max((c.gepostet && c.gepostet.zeit) || 0, (c.tt && c.tt.zeit) || 0, (c.yt && c.yt.zeit) || 0))) continue;
      weg.push(...clipTeile(c));
      await s.schreib('clip:' + c.id, { ...c, video: null, karussell: null, weg: jetzt });   // das kleine Vorschaubild bleibt noch (für „Top 5 der Woche“)
    }
    for (const c of Object.values(await s.liste('clip:'))) {   // 🤖 Automatik, die nicht rausging (keine Freigabe / „Nicht posten“): Dateien nach 1 Tag, Eintrag nach 8 Tagen
      if (!c || !istAuto(c) || c.gepostet || c.tt || c.yt || !c.postMs) continue;
      if (c.postMs < jetzt - 8 * 86400000) { weg.push('clip:' + c.id, 'cbild:' + c.id, ...clipTeile(c)); continue; }
      if (c.postMs < jetzt - 86400000 && (c.video || c.karussell)) { weg.push(...clipTeile(c)); await s.schreib('clip:' + c.id, { ...c, video: null, karussell: null, weg: jetzt }); }
    }
    for (const c of Object.values(await s.liste('clip:'))) {   // Vorschaubilder: 9 Tage nach dem Aufräumen
      if (!c || !c.weg || !c.bild || c.weg > jetzt - 9 * 86400000) continue;
      weg.push('cbild:' + c.id);
      await s.schreib('clip:' + c.id, { ...c, bild: 0 });
    }
    const renn = new Map();   // Rennen → späteste Sendezeit (-1 = da kommt noch was)
    for (const p of plan) {
      const rk = rennKey(p.id), z = st['post:' + p.id] || {};
      const offen = !z.gepostet && !z.uebersprungen && (p.postMs + VERPASST_NACH > jetzt || (z.freigegeben && (z.versuche || 0) < 3) || (p.typ === 'live' && jetzt < (p.liveBisMs || 0)));
      const t = offen ? -1 : z.gepostet ? (z.gepostet.zeit || p.postMs) : p.postMs, alt = renn.has(rk) ? renn.get(rk) : 0;
      renn.set(rk, alt < 0 || t < 0 ? -1 : Math.max(alt, t));
    }
    for (const [rk, t] of renn) if (t > 0 && frueher(t)) weg.push('bgr:' + rk, 'bgv:' + rk);   // KI-Hintergrund, wenn alles zum Rennen draußen ist
    for (const [k, t] of Object.entries(await s.liste('ytbh:'))) if (t && frueher(t.startMs)) weg.push(k, 'ytb:' + k.slice(5));   // YouTube-Thumbnail nach dem Rennen
  } catch (e) { /* nächster Lauf */ }
  const alt = ms => !ms || ms < jetzt - 14 * 86400000;
  for (const [k, z] of Object.entries(st)) if (z && z.postMs && alt(z.postMs)) {
    weg.push(k, 'img:' + k.slice(5));
    if (z.video) for (let i = 0; i < (z.video.teile || 0); i++) weg.push(`pvteil:${k.slice(5)}:${z.video.v}:${i}`);
  }
  for (const [k, m] of Object.entries(await s.liste('bgm:'))) if (alt(m && m.startMs)) { const rk = k.slice(4); weg.push(k, 'bgr:' + rk, 'bgv:' + rk); }
  for (const [k, r] of Object.entries(await s.liste('renn:'))) if (alt(r && r.startMs)) weg.push(k, 'merg:' + k.slice(5));
  for (const [k, t] of Object.entries(await s.liste('thr:'))) if (alt(t && t.startMs)) weg.push(k);
  for (const [k, t] of Object.entries(await s.liste('kbu:'))) if (alt(t && t.startMs)) weg.push(k);
  for (const [k, t] of Object.entries(await s.liste('ytbh:'))) if (alt(t && t.startMs)) weg.push(k, 'ytb:' + k.slice(5));
  for (const [k, t] of Object.entries(await s.liste('yt:'))) if (!YT_META.includes(k) && t && t.startMs && alt(t.startMs)) weg.push(k);
  for (const [k, o] of Object.entries(await s.liste('os:'))) if (!o || o.zeit < jetzt - 30 * 60000) weg.push(k);
  for (const c of Object.values(await s.liste('clip:'))) if (c && c.postMs && c.postMs < jetzt - (clipDraussen(c) ? 14 : 30) * 86400000) weg.push('clip:' + c.id, 'cbild:' + c.id, ...clipTeile(c));
  for (const pre of ['th:', 'thb:', 'nz:', 'nb:']) weg.push(...Object.keys(await s.liste(pre)));
  const tagHeute = new Date().toISOString().slice(0, 10);
  for (const k of Object.keys(await s.liste('ki:'))) if (k !== 'ki:' + tagHeute) weg.push(k);
  for (let i = 0; i < weg.length; i += 120) await s.loesch(weg.slice(i, i + 120));   // höchstens 128 Schlüssel pro Löschen
  await s.schreib('lauf', { zeit: jetzt, ok: true, posts: plan.length });
}

// ─── HTTP ───────────────────────────────────────────────────
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Range',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges',
  'Access-Control-Max-Age': '86400'
};
const antwort = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
const fehler = (text, status = 400) => antwort({ error: text }, status);

// Login: dasselbe Token wie im Kreids-Dashboard, geprüft bei kreids888-admin (/api/check)
const PRUEFUNG = new Map();
async function istAdmin(req) {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!t) return false;
  const c = PRUEFUNG.get(t);
  if (c && c.bis > Date.now()) return c.ok;
  // ok: true = eingeloggt, false = Login abgelaufen, null = Dashboard hat nicht geantwortet (nicht merken)
  let ok = null;
  try {
    const r = await fetch(ADMIN + '/api/check', { headers: { Authorization: 'Bearer ' + t } });
    if (r.ok) { const d = await r.json().catch(() => null); if (d && typeof d.ok === 'boolean') ok = d.ok; }
    else if (r.status === 401 || r.status === 403) ok = false;
  } catch (e) { ok = null; }
  if (PRUEFUNG.size > 200) PRUEFUNG.clear();
  if (ok !== null) PRUEFUNG.set(t, { ok, bis: Date.now() + (ok ? 5 * 60000 : 10000) });
  return ok;
}

const VERPASST_NACH = 30 * 60000;
function status(z, cfg, p, jetzt) {
  if (z.gepostet) return 'gepostet';
  if (z.uebersprungen) return 'uebersprungen';
  if (z.fehler && z.fehler !== BILD_FEHLT) return 'fehler';
  if (cfg.modus === 'freigabe' && !z.freigegeben) return 'wartet';
  if (!z.freigegeben && p && (p.typ === 'live' ? jetzt > p.liveBisMs : jetzt - p.postMs > VERPASST_NACH)) return 'verpasst';
  return 'geplant';
}
const TYP_AUS_ID = id => /^woche_/.test(id) ? 'woche' : (String(id).match(/_(ank|story|erg|tab|meilen|live|monat)$/) || [])[1] || '';
const DATUM_AUS_ID = id => (String(id).match(/(\d{4}-\d{2}-\d{2})_(ank|story|erg|tab|meilen|live)$/) || [])[1] || '';
const QUELLE = { eigen: 'Eigenes Bild', gemini: 'Gemini-App', chatgpt: 'ChatGPT-App', ki: 'Cloudflare-KI' };

// ─── Vorlagen: welche Vorlage bekommt ein Post? ───
const ARTFORMAT = { ank: 'feed', erg: 'feed', story: 'story', woche: 'story' };
function vorlagenPool(typ, serie, vorlagen, cfg) {
  const c = cfg.vorlagen[typ] || {};
  const eigene = vorlagen.filter(v => v.an !== false && v.format === ARTFORMAT[typ] && (v.fuer || []).includes(typ));
  const fuerSerie = eigene.filter(v => (v.serien || []).length && (v.serien || []).includes(serie));
  const allgemein = eigene.filter(v => !(v.serien || []).length);
  // Gibt es Vorlagen nur für diese Serie, kommen nur die dran – sonst die allgemeinen
  const pool = (fuerSerie.length ? fuerSerie : allgemein).map(v => v.id);
  if (c.kreids !== false && !fuerSerie.length) pool.unshift('kreids');
  return pool.length ? pool : ['kreids'];
}
async function vorlagenZuteilen(s, plan, st, vorlagen, cfg) {
  const ids = new Set(vorlagen.map(v => v.id));
  const zaehler = {};
  for (const p of plan) {
    if (!ARTFORMAT[p.typ] && !NEUE_ARTEN.includes(p.typ)) continue;
    const key = 'post:' + p.id, z = st[key] || {};
    if (z.gepostet) continue;
    const pool = NEUE_ARTEN.includes(p.typ) ? LOOKS : vorlagenPool(p.typ, p.serie, vorlagen, cfg);
    if (z.vorlage && (z.vorlageFest ? (z.vorlage === 'kreids' || ids.has(z.vorlage) || (LOOKS.includes(z.vorlage) && pool === LOOKS)) : pool.includes(z.vorlage))) continue;
    const c = cfg.vorlagen[p.typ] || {};
    let id;
    if (c.modus === 'fest') id = pool.includes(c.fest) ? c.fest : pool[0];
    else if (c.modus === 'zufall') id = pool[Math.floor(Math.random() * pool.length)];
    else {
      if (zaehler[p.typ] === undefined) zaehler[p.typ] = (await s.lies('vzaehler:' + p.typ)) || 0;
      id = pool[zaehler[p.typ] % pool.length]; zaehler[p.typ]++;
    }
    const neu = { ...z, vorlage: id, vorlageFest: false };
    await s.schreib(key, neu); st[key] = neu;
  }
  for (const [t, n] of Object.entries(zaehler)) await s.schreib('vzaehler:' + t, n);
}

async function stand(env, s) {
  const jetzt = Date.now();
  const tag = new Date().toISOString().slice(0, 10);
  const [cfg, design, st, lauf, kiHeute, bgvs, bgms, kbus, thrs, vorlage, ytz, ytbh, ttTok, ytFehler] = await Promise.all([ladeCfg(s), ladeDesign(s), s.liste('post:'), s.lies('lauf'),
    s.lies('ki:' + tag), s.liste('bgv:'), s.liste('bgm:'), s.liste('kbu:'), s.liste('thr:'), s.lies('thumbvorlage'), s.liste('yt:'), s.liste('ytbh:'), s.lies('tt:token'), s.lies('yt:fehler')]);
  const dcFehler = await s.lies('dc:fehler');
  const daten = await datenLaden(s, jetzt);
  const plan = bauePlan(daten, cfg, jetzt);
  const k = await kontoLesen(env, s, false);
  // Link des Kalender-Bilds pro Rennen merken (für /hintergrund/:rennen)
  const alleStreams = planStreams(daten, cfg, jetzt);
  for (const p of [...plan, ...alleStreams]) {
    const rk = rennKey(p.id), alt = kbus['kbu:' + rk];
    if (p.kalenderBild && (!alt || alt.url !== p.kalenderBild)) { const neu = { url: p.kalenderBild, startMs: p.startMs }; await s.schreib('kbu:' + rk, neu); kbus['kbu:' + rk] = neu; }
  }
  const [vorlagenRoh, ablageRoh, videosRoh, kreativRoh, schriftRoh, spruecheRoh] = await Promise.all([s.liste('vorlage:'), s.liste('ablageinfo:'), s.liste('video:'), s.liste('kreativ:'), s.liste('schriftinfo:'), s.lies('sprueche')]);
  const vorlagen = Object.values(vorlagenRoh).filter(v => v && v.id).sort((a, b) => (a.erstellt || 0) - (b.erstellt || 0));
  const vVersion = Object.fromEntries(vorlagen.map(v => [v.id, v.v || 0]));
  await vorlagenZuteilen(s, plan, st, vorlagen, cfg);
  const posts = plan.map(p => {
    const z = st['post:' + p.id] || {};
    const rk = rennKey(p.id);
    const bgv = bgvs['bgv:' + rk] || 0;
    const m = bgms['bgm:' + rk] || {};
    const spruch = (thrs['thr:' + rk] || {}).spruch || '';
    const vid = NEUE_ARTEN.includes(p.typ) ? (LOOKS.includes(z.vorlage) ? z.vorlage : 'kreids') : z.vorlage && (z.vorlage === 'kreids' || vVersion[z.vorlage] !== undefined) ? z.vorlage : 'kreids';
    const rennVideo = (thrs['thr:' + rk] || {}).video || '';
    const soll = kurzHash(inhaltSchluessel({ ...p, spruch }, design, cfg, bgv) + '|' + vid + ':' + (vVersion[vid] || 0) + '|' + rennVideo + (z.edit ? '|' + JSON.stringify([z.edit.felder || null, z.edit.tabelle || null]) : '') + (formatAbweichend(p.typ, cfg) ? '|f:' + (istStory(p.typ, cfg) ? 'story' : 'beitrag') : ''));
    return {
      id: p.id, typ: p.typ, art: p.art, spr: p.spr, titel: p.titel, serie: p.serie, nr: p.nr, track: p.track, layout: p.layout, datum: p.datum,
      postMs: p.postMs, startMs: p.startMs, qualiMs: p.qualiMs || p.startMs, rennMs: p.rennMs || p.startMs, liveMs: p.liveMs, tage: p.tage || 0,
      klassen: p.klassen, reverseGrid: p.reverseGrid, finale: !!p.finale, spruch, liste: p.liste || null, bisDatum: p.bisDatum || '', pose: p.pose || '',
      ergebnis: p.ergebnis || null, platz: p.ergebnis ? platzText(p.ergebnis) : '', eigenesErgebnis: !!p.eigenesErgebnis,
      ligaId: p.ligaId || '', werte: p.werte || null, bestes: p.bestes || null, monat: p.monat || '', zahl: p.zahl || 0, wort: p.wort || '', zusatz: p.zusatz || '',
      liveBisMs: p.liveBisMs || 0, tab: z.werte || null,
      vorlage: vid, vorlageFest: !!z.vorlageFest, istVideo: !!z.istVideo,
      video: z.istVideo && z.video && z.video.hash === z.hash && !z.weg ? `${env.ORIGIN}/pvideo/${p.id}/${z.video.v}.mp4` : '', videoHash: z.video ? z.video.hash : '',
      status: status(z, cfg, p, jetzt), freigegeben: !!z.freigegeben, fehler: z.fehler || '', kiFehler: bgv ? '' : (m.kiFehler || ''),
      gepostet: z.gepostet || null, weg: !!z.weg,
      bild: z.version && !z.weg ? `${env.ORIGIN}/bild/${p.id}/${z.version}.jpg` : '',
      soll, veraltet: !!z.version && z.hash !== soll,
      hg: bgv ? `${env.ORIGIN}/hintergrund/${rk}?v=${bgv}` : p.kalenderBild ? `${env.ORIGIN}/hintergrund/${rk}?k=${kurzHash(p.kalenderBild)}` : '',
      bildQuelle: bgv ? (QUELLE[m.quelle] || '') + (m.modell ? ' (' + m.modell + ')' : '') : p.kalenderBild ? 'Bild aus dem Streamkalender' : '',
      rennKey: rk,
      thumb: thrs['thr:' + rk] || null,
      yt: p.typ === 'story' || p.typ === 'ank' ? (({ id, fehler, zeit, thumbH }) => ({ id: id || '', fehler: fehler || '', zeit: zeit || 0, thumbH: thumbH || '' }))(ytz['yt:' + rk] || {}) : null,
      ytThumbH: (ytbh['ytbh:' + rk] || {}).h || '',
      tiktok: z.tiktok ? { zeit: z.tiktok.zeit || 0, fehler: z.tiktok.zeit ? '' : (z.tiktok.fehler || '') } : null,
      autos: autos(p, design.fahrzeuge || ''),
      text: istStory(p.typ, cfg) ? '' : bildtext(p, cfg, design, z.werte, z.edit),
      textStandard: istStory(p.typ, cfg) ? '' : bildtext(p, cfg, design, z.werte, z.edit ? { ...z.edit, text: '' } : null),
      format: istStory(p.typ, cfg) ? 'story' : 'beitrag',
      edit: z.edit || null
    };
  });
  // Gepostet in den letzten 36 Stunden
  const imPlan = new Set(plan.map(p => p.id));
  const erledigt = Object.entries(st).map(([k, z]) => {
    if (!z) return null;
    const id = k.slice(5), wann = (z.gepostet && z.gepostet.zeit) || z.postMs || 0;
    if (jetzt - wann > 36 * 3600000) return null;
    if (!z.gepostet) return null;
    const i = z.info || {};
    return {
      id, typ: i.typ || TYP_AUS_ID(id), titel: i.titel || '', serie: i.serie || '', nr: i.nr || 0, track: i.track || '', layout: i.layout || '', datum: i.datum || DATUM_AUS_ID(id), bisDatum: i.bisDatum || '',
      wann, imPlan: imPlan.has(id), fehler: z.fehler || '',
      gepostet: z.gepostet ? { zeit: z.gepostet.zeit || 0, manuell: !!z.gepostet.manuell, mediaId: z.gepostet.mediaId || '' } : null,
      tiktok: z.tiktok ? { zeit: z.tiktok.zeit || 0, fehler: z.tiktok.zeit ? '' : (z.tiktok.fehler || '') } : null,
      bild: z.version && !z.weg ? `${env.ORIGIN}/bild/${id}/${z.version}.jpg` : '', weg: !!z.weg,
      video: z.istVideo && z.video && !z.weg ? `${env.ORIGIN}/pvideo/${id}/${z.video.v}.mp4` : ''
    };
  }).filter(Boolean).sort((a, b) => b.wann - a.wann);
  const [clips, clipcfg, clipnr] = await Promise.all([clipsListe(env, s), ladeClipCfg(s), s.lies('clipnr')]);
  // 🔴 Streams der nächsten 5 Tage (für die Stream-Trailer in der Clip-Fabrik)
  const alsStream = p => {
    const rk = rennKey(p.id), bgv = bgvs['bgv:' + rk] || 0;
    return [rk, { rennKey: rk, liveMs: p.liveMs, serie: p.serie || '', titel: p.titel || '', track: p.track || '', nr: p.nr || 0, yt: (ytz['yt:' + rk] || {}).id || '',
      hg: bgv ? `${env.ORIGIN}/hintergrund/${rk}?v=${bgv}` : p.kalenderBild ? `${env.ORIGIN}/hintergrund/${rk}?k=${kurzHash(p.kalenderBild)}` : '' }];
  };
  const streams = [...new Map(alleStreams.filter(p => p.liveMs > jetzt && p.liveMs < jetzt + 9 * 86400000).map(alsStream)).values()].sort((a, b) => a.liveMs - b.liveMs);
  // Streams der letzten 3 Tage (für den Vorschlag „Stream verpasst?“ an Tagen ohne Post)
  const streamsAlt = [...new Map(planStreams(daten, cfg, jetzt - 4 * 86400000).filter(p => p.liveMs <= jetzt && p.liveMs > jetzt - 3 * 86400000).map(alsStream)).values()].sort((a, b) => b.liveMs - a.liveMs);
  return {
    clips, clipcfg, streams, streamsAlt, clipnr: clipnr || {},
    erledigt, vorlagen,
    kreativ: Object.values(kreativRoh).filter(v => v && v.id).sort((a, b) => (b.v || 0) - (a.v || 0)),   // 🎨 Kreativ-Entwürfe (NEU 13.12.2026)
    sprueche: { eigene: (spruecheRoh && spruecheRoh.eigene) || [], benutzt: (spruecheRoh && spruecheRoh.benutzt) || [] },   // 💬 NEU 14.12.2026
    schriften: Object.entries(schriftRoh).map(([k, a]) => ({ id: k.slice(12), name: a.name || 'Schrift', url: `${env.ORIGIN}/schrift/${k.slice(12)}`, zeit: a.zeit || 0 })).sort((a, b) => a.zeit - b.zeit),
    videos: Object.entries(videosRoh).filter(([, v]) => v && v.fertig).map(([k, v]) => ({ id: k.slice(6), name: v.name || '', ton: !!v.ton, dauer: v.dauer || 0, url: `${env.ORIGIN}/video/${k.slice(6)}`, zeit: v.zeit || 0 })).sort((a, b) => b.zeit - a.zeit),
    ablage: Object.entries(ablageRoh).map(([k, a]) => ({ id: k.slice(11), name: a.name || '', url: `${env.ORIGIN}/ablage/${k.slice(11)}`, zeit: a.zeit || 0 })).sort((a, b) => b.zeit - a.zeit),
    cfg, design: { ...design, logoBild: design.logoUrl ? `${env.ORIGIN}/logo.png?v=${kurzHash(design.logoUrl)}` : '' },
    posts, offen: daten.offen || [], thumbVorlage: vorlage || null,
    konto: { verbunden: !!k.verbunden, username: k.username || '', fehler: k.fehler || '' },
    youtube: { eingerichtet: ytEingerichtet(env), verbunden: !!ytz['yt:token'], kanal: (ytz['yt:kanal'] || {}).name || '', fehler: ytFehler && ytFehler.zeit > Date.now() - 3600000 ? ytFehler.text : '' },
    tiktok: { eingerichtet: ttEingerichtet(env), verbunden: !!ttTok, name: (ttTok && ttTok.name) || '' },
    discord: { eingerichtet: discordEingerichtet(env), fehler: dcFehler && dcFehler.zeit > Date.now() - 86400000 ? dcFehler.text : '' },
    lauf: lauf || null, jetzt,
    ki: { genutzt: kiHeute || 0, max: KI_PRO_TAG, frei: Math.max(0, KI_PRO_TAG - (kiHeute || 0)) }
  };
}

async function postAusPlan(s, id) {
  const [cfg, design] = await Promise.all([ladeCfg(s), ladeDesign(s)]);
  const plan = bauePlan(await datenLaden(s), cfg, Date.now());
  return { p: plan.find(x => x.id === id), plan, cfg, design };
}
// Bild-Bytes aus dem Request (Dashboard schickt JPEG direkt, ohne JSON)
async function bildAusBody(req, max) {
  const u8 = new Uint8Array(await req.arrayBuffer());
  return u8.length >= 1000 && u8.length <= max && (bildTyp(u8) === 'image/jpeg' || bildTyp(u8) === 'image/png') ? u8 : null;
}

async function api(req, env, url) {
  const admin = await istAdmin(req);
  if (admin === null) return fehler('Das Kreids-Dashboard antwortet gerade nicht – in einer Minute „Nochmal laden“.', 503);
  if (!admin) return fehler('Bitte im Kreids-Dashboard neu einloggen.', 403);
  const s = speicher(env);
  const pfad = url.pathname;
  const json = () => req.json().catch(() => ({}));

  if (pfad === '/api/stand' && req.method === 'GET') return antwort(await stand(env, s));

  if (pfad === '/api/einstellungen' && req.method === 'POST') {
    const body = await json();
    await s.schreib('cfg', cfgPruefen(body.cfg || body));
    return antwort({ ok: true, cfg: await ladeCfg(s) });
  }

  if (pfad === '/api/design' && req.method === 'POST') {
    const body = await json();
    const alt = await ladeDesign(s);
    const neu = { ...alt };
    if (farbeOk(body.farbe1)) neu.farbe1 = body.farbe1;
    if (farbeOk(body.farbe2)) neu.farbe2 = body.farbe2;
    if (typeof body.liveText === 'string') neu.liveText = body.liveText.replace(/[<>]/g, '').slice(0, 60);
    if (typeof body.fahrzeuge === 'string') neu.fahrzeuge = body.fahrzeuge.replace(/[<>]/g, '').slice(0, 200);
    for (const k of ['logoAn', 'teamAn', 'spruchAn']) if (body[k] !== undefined) neu[k] = body[k] !== false;
    if (body.layout !== undefined) neu.layout = layoutPruefen(body.layout);
    if (typeof body.team === 'string') neu.team = /^[A-Za-z0-9_-]{1,60}\.(webp|png|jpg)$/.test(body.team) ? body.team : '';
    if (body.teamSchwarz !== undefined) neu.teamSchwarz = body.teamSchwarz !== false;
    if (typeof body.logoUrl === 'string') {
      const u = body.logoUrl.trim();
      if (u && !/^https:\/\//i.test(u)) return fehler('Logo-Link muss mit https:// anfangen.');
      if (u !== alt.logoUrl) { neu.logoUrl = u; neu.logoVersion = (alt.logoVersion || 0) + 1; }
    }
    await s.schreib('design', neu);
    return antwort({ ok: true });
  }

  // ─── 🎬 Clips ───
  if (pfad === '/api/clips/einstellungen' && req.method === 'POST') {
    const b = await json(), alt = await ladeClipCfg(s);
    const neuTest = b.test !== undefined ? b.test !== false : alt.test;
    await s.schreib('clipcfg', { zeit: istUhrzeit(b.zeit) ? b.zeit : alt.zeit, test: neuTest, trailer: b.trailer !== undefined ? b.trailer !== false : alt.trailer, abend: b.abend !== undefined ? b.abend !== false : alt.abend, top5: b.top5 !== undefined ? b.top5 !== false : alt.top5, freigabe: b.freigabe !== undefined ? b.freigabe !== false : alt.freigabe, luecken: b.luecken !== undefined ? b.luecken !== false : alt.luecken, testFehler: neuTest && !alt.test ? '' : alt.testFehler, testFehlerZeit: neuTest && !alt.test ? 0 : alt.testFehlerZeit });
    return antwort({ ok: true, clipcfg: await ladeClipCfg(s) });
  }
  if (pfad === '/api/clip/neu' && req.method === 'POST') {
    const b = await json(), id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const c = clipPruefen({ id, erstellt: Date.now(), insta: true, tiktok: false, test: true }, b);
    if (!c.postMs) c.postMs = await naechsterClipPlatz(s);
    if (c.nr && c.vorlage) { const z = (await s.lies('clipnr')) || {}; if (!(z[c.vorlage] >= c.nr)) { z[c.vorlage] = c.nr; await s.schreib('clipnr', z); } }   // 🔢 höchste Folge je Reihe
    await s.schreib('clip:' + id, c);
    return antwort({ ok: true, id, postMs: c.postMs, teil: TEIL });
  }
  if (pfad === '/api/clips/platz' && req.method === 'GET') return antwort({ postMs: await naechsterClipPlatz(s) });
  const cp = pfad.match(/^\/api\/clip\/([a-z0-9]{1,40})\/(videoteil|videofertig|bild|aendern|weg|jetzt|kbild|kfertig|tiktok|ytstart|ytfertig)(?:\/(\d{1,3}))?$/);
  if (cp && req.method === 'POST') {
    const [, id, was, nr] = cp;
    const c = await s.lies('clip:' + id);
    if (!c) return fehler('Clip nicht gefunden.', 404);
    if (was === 'videoteil') {
      const v = Number(url.searchParams.get('v')) || 0, u8 = new Uint8Array(await req.arrayBuffer());
      if (!v || !u8.length || u8.length > TEIL || !(Number(nr) >= 0 && Number(nr) < 40)) return fehler('Stück ungültig.');
      await s.schreibGross(`cvteil:${id}:${v}:${Number(nr)}`, u8);
      return antwort({ ok: true });
    }
    if (was === 'videofertig') {
      const v = Number(url.searchParams.get('v')) || 0, b = await json(), teile = Number(b.teile) || 0, groesse = Number(b.groesse) || 0;
      const da = await s.vorhanden(`cvteil:${id}:${v}:`, teile);
      if (groesse > VIDEO_MAX) return fehler(`Video zu groß (${Math.round(groesse / 1e6)} MB, höchstens ${Math.round(VIDEO_MAX / 1e6)} MB) – bitte kürzer schneiden.`);
      if (!v || !teile || da !== teile) return fehler(`Video unvollständig (${da} von ${teile}).`);
      const alt = c.video;
      c.video = { v, teile, groesse, zeit: Date.now() };
      if (c.fehler && /Video fehlt/.test(c.fehler)) c.fehler = '';
      await s.schreib('clip:' + id, c);
      if (alt && alt.v !== v) await s.loesch(clipTeile({ ...c, video: alt }));
      return antwort({ ok: true, video: `${env.ORIGIN}/cvideo/${id}/${v}.mp4` });
    }
    if (was === 'kbild') {   // 🖼 ein Bild des Karussells
      const v = Number(url.searchParams.get('v')) || 0, u8 = await bildAusBody(req, 1800000);
      if (!v || !u8 || !(Number(nr) >= 0 && Number(nr) < 10)) return fehler('Bild ungültig.');
      await s.schreibGross(`ckar:${id}:${v}:${Number(nr)}`, u8);
      return antwort({ ok: true });
    }
    if (was === 'kfertig') {
      const v = Number(url.searchParams.get('v')) || 0, n = Number((await json()).n) || 0;
      const da = n >= (c.kreativ ? 1 : 2) && n <= 10 ? await s.vorhanden(`ckar:${id}:${v}:`, n) : 0;   // 🎨 Kreativ: auch ein einzelnes Bild
      if (!v || da !== n) return fehler(`Karussell unvollständig (${da} von ${n}).`);
      const alt = c.karussell;
      c.karussell = { v, n, zeit: Date.now() }; c.kar = true; c.youtube = false; c.test = false; c.fehler = '';   // TikTok bleibt, wie im Dashboard gewählt
      await s.schreib('clip:' + id, c);
      if (alt && alt.v !== v) await s.loesch(clipTeile({ id, karussell: alt }));
      return antwort({ ok: true });
    }
    if (was === 'bild') {
      const u8 = await bildAusBody(req, 900000);
      if (!u8) return fehler('Vorschaubild ungültig.');
      await s.schreibGross('cbild:' + id, u8);
      c.bild = Date.now(); await s.schreib('clip:' + id, c);
      return antwort({ ok: true });
    }
    if (was === 'aendern') {
      if (clipDraussen(c)) return fehler('Dieser Clip ist schon draußen.');
      const n = clipPruefen(c, await json());
      if (n.postMs !== c.postMs) { n.versuche = 0; n.ttVersuche = 0; n.ytVersuche = 0; n.fehler = ''; }
      await s.schreib('clip:' + id, n);
      return antwort({ ok: true });
    }
    if (was === 'weg') { await s.loesch(['clip:' + id, 'cbild:' + id, ...clipTeile(c)]); return antwort({ ok: true }); }
    // ▶ YouTube-Video quer: Zugang und Daten für den Upload holen (das Dashboard lädt die Datei selbst privat zu YouTube) …
    if (was === 'ytstart') {
      if (!c.quer) return fehler('Das ist kein YouTube-Video (quer).');
      if (c.ytq) return fehler('Das Video ist schon auf YouTube.');
      if (!ytEingerichtet(env) || !(await s.lies('yt:token'))) return fehler('YouTube ist nicht verbunden (Reiter „YouTube · TikTok · Discord“).');
      const text = textMitTags(c.text || '');
      const tags = [...new Set([...(text.match(/#[\p{L}\d_]+/gu) || []).map(x => x.slice(1).toLowerCase()), 'simracing', 'iracing', 'gt3', 'crash'])];
      const beschreibung = `${text.trim()}\n\n▶ Kanal abonnieren: ${YT_KANAL}?sub_confirmation=1`;
      return antwort({ ok: true, zugang: await ytZugang(env, s), meta: ytQuerMeta({ titel: titelMitTags(c.titel || 'Simracing', 100), beschreibung, tags }) });
    }
    // … und danach melden: Video ist privat auf YouTube. Das Thumbnail (Vorschaubild dieses Clips) kommt gleich mit drauf.
    if (was === 'ytfertig') {
      if (!c.quer) return fehler('Das ist kein YouTube-Video (quer).');
      const vid = String((await json()).videoId || '');
      if (!/^[A-Za-z0-9_-]{6,20}$/.test(vid)) return fehler('YouTube-Video-ID ungültig.');
      c.ytq = { id: vid, zeit: Date.now(), bild: false }; c.ytFehler = ''; c.ytVersuche = 0;
      const u8 = await s.liesGross('cbild:' + id);
      if (u8) {
        try { await ytThumbnail(await ytZugang(env, s), vid, u8, bildTyp(u8) || 'image/jpeg'); c.ytq.bild = true; }
        catch (e) { c.ytFehler = 'Thumbnail: ' + String((e && e.message) || e).slice(0, 250); }
      }
      await s.schreib('clip:' + id, c);
      return antwort({ ok: true, thumbnail: c.ytq.bild, fehler: c.ytFehler || '' });
    }
    if (c.quer && (was === 'jetzt' || was === 'tiktok' || was === 'videoteil' || was === 'videofertig')) return fehler('Bei YouTube-Videos (quer): freigeben, dann geht es zum Termin raus.');
    if (was === 'tiktok') {   // NEU 24.11.2026: schon geposteten Clip/Karussell nachträglich als Entwurf an TikTok
      if (c.tt) return fehler('Ist schon als Entwurf bei TikTok.');
      if (!c.video && !c.karussell) return fehler(c.kar ? 'Die Bilder sind schon aufgeräumt (1 Tag nach dem Posten).' : 'Das Video ist schon aufgeräumt (1 Tag nach dem Posten).');
      if (!ttEingerichtet(env) || !(await s.lies('tt:token'))) return fehler('TikTok ist nicht verbunden.');
      c.tiktok = true; c.ttVersuche = 0; c.ttFehler = ''; c.laeuft = 0; await s.schreib('clip:' + id, c);
      const r = await clipPosten(env, s, id, { insta: false, youtube: false });
      if (!r.tt) return fehler('TikTok: ' + (r.ttFehler || 'ging nicht'), 502);
      return antwort({ ok: true, tiktok: true });
    }
    if (was === 'jetzt') {
      if (clipDraussen(c)) return fehler('Dieser Clip ist schon gepostet.');
      c.versuche = 0; c.ttVersuche = 0; c.ytVersuche = 0; c.laeuft = 0; await s.schreib('clip:' + id, c);
      const r = await clipPosten(env, s, id);
      if (r.fehler && !r.gepostet) return fehler(r.fehler, 502);
      return antwort({ ok: true, gepostet: !!r.gepostet, link: (r.gepostet && r.gepostet.link) || '', tiktok: !!r.tt, ttFehler: r.ttFehler || '', youtube: !!r.yt, ytFehler: r.ytFehler || '' });
    }
  }

  if (pfad === '/api/konto' && req.method === 'POST') {
    const k = await kontoLesen(env, s, true);
    return antwort({ verbunden: !!k.verbunden, username: k.username || '', fehler: k.fehler || '' });
  }

  // YouTube / TikTok verbinden: Anmelde-Link mit Einmal-Schlüssel (state), Rückweg /oauth/<dienst>
  const vb = pfad.match(/^\/api\/(verbinden|trennen)\/(youtube|tiktok)$/);
  if (vb && req.method === 'POST') {
    const [, was, dienst] = vb;
    if (was === 'trennen') { await s.loesch(dienst === 'youtube' ? ['yt:token', 'yt:kanal'] : ['tt:token']); return antwort({ ok: true }); }
    if (dienst === 'youtube' ? !ytEingerichtet(env) : !ttEingerichtet(env)) return fehler('Erst die Zugangsdaten in Cloudflare eintragen (siehe Anleitung).');
    const state = [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(16).padStart(2, '0')).join('');
    await s.schreib('os:' + state, { dienst, zeit: Date.now() });
    return antwort({ url: dienst === 'youtube' ? ytAnmeldeLink(env, state) : ttAnmeldeLink(env, state) });
  }
  if (pfad === '/api/youtube/streams' && req.method === 'GET') {
    try { return antwort({ streams: await ytStreams(await ytZugang(env, s)) }); } catch (e) { return fehler(e.message, 502); }
  }
  // Vom Dashboard angelegte Livestreams + die übernommene Beschreibung (für den Reiter „YouTube & TikTok“)
  if (pfad === '/api/youtube/liste' && req.method === 'GET') {
    try {
      const cfg = await ladeCfg(s), zugang = await ytZugang(env, s);
      await ytBeschreibung(s, zugang, cfg, url.searchParams.get('neu') === '1');
      const b = cfg.youtube.beschrQuelle === 'eigen' ? null : await s.lies('yt:beschr');
      const zs = Object.entries(await s.liste('yt:')).filter(([k, z]) => !YT_META.includes(k) && z && z.id).map(([k, z]) => ({ ...z, rk: k.slice(3) }));
      const infos = await ytInfos(zugang, zs.map(z => z.id));
      const streams = zs.map(z => {
        const i = infos[z.id];
        return { rk: z.rk, id: z.id, titel: (i && i.titel) || z.titel || '', start: (i && i.start) || z.liveMs || z.startMs || 0, status: i ? i.status : 'geloescht',
          sichtbar: i ? i.sichtbar : '', bild: (i && i.bild) || '', thumb: !!z.thumbH, thumbH: z.thumbH || '', fehler: z.fehler || '' };
      }).sort((a, b) => a.start - b.start);
      return antwort({ beschreibung: b && b.text ? { text: b.text, titel: b.titel || '', zeit: b.zeit || 0 } : null, streams });
    } catch (e) { return fehler(e.message, 502); }
  }
  const ytp = pfad.match(/^\/api\/youtube\/([A-Za-z0-9_-]{1,200})\/planen$/);
  if (ytp && req.method === 'POST') {
    const [cfg, thrs] = await Promise.all([ladeCfg(s), s.liste('thr:')]);
    const plan = bauePlan(await datenLaden(s), cfg, Date.now());
    const r = ytRennenListe(plan, thrs).find(x => x.rennKey === ytp[1]);
    if (!r) return fehler('Dieses Rennen ist nicht (mehr) in der Planung.', 404);
    const zugang = await ytZugang(env, s);
    const z = await ytEinRennen(env, s, zugang, r, cfg, true, await ytBeschreibung(s, zugang, cfg));
    return z.fehler ? fehler(z.fehler, 502) : antwort({ ok: true, id: z.id });
  }
  // ─── 🎨 Kreativ (NEU 13.12.2026): eigene Posts frei gestalten, bis zu 10 Seiten ───
  if (pfad === '/api/kreativ' && req.method === 'POST') {
    const v = (await json()).entwurf;
    const t = JSON.stringify(v || null);
    const seitenOk = v && Array.isArray(v.seiten) && v.seiten.length >= 1 && v.seiten.length <= 10 && v.seiten.every(x => x && typeof x === 'object' && Array.isArray(x.elemente) && x.hg && typeof x.hg === 'object');
    if (!v || typeof v !== 'object' || !seitenOk || !['feed', 'story'].includes(v.format) || t.length > 150000) return fehler(t.length > 150000 ? 'Entwurf zu groß (zu viele Ebenen).' : 'Entwurf ungültig.');
    if (v.format === 'story' && v.seiten.length > 1) return fehler('Eine Story hat nur eine Seite.');
    const id = /^[a-z0-9]{6,40}$/.test(String(v.id || '')) ? v.id : 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const alt = await s.lies('kreativ:' + id);
    const pm = Number(v.postMs) || 0;
    const neu = { id, name: String(v.name || 'Post').replace(/[<>]/g, '').slice(0, 60), format: v.format, dauer: Math.max(2, Math.min(15, Number(v.dauer) || 8)),
      seiten: v.seiten.map(x => ({ hg: x.hg, elemente: x.elemente })), text: String(v.text || '').replace(/[<>]/g, '').slice(0, 2200), postMs: pm > 0 ? pm : 0, tiktok: v.tiktok === true,
      clip: /^[a-z0-9]{1,40}$/.test(String(v.clip || '')) ? v.clip : '', v: Date.now(), erstellt: (alt && alt.erstellt) || Date.now() };
    await s.schreib('kreativ:' + id, neu);
    return antwort({ ok: true, id, v: neu.v });
  }
  const kw = pfad.match(/^\/api\/kreativ\/([a-z0-9]{1,40})\/weg$/);
  if (kw && req.method === 'POST') { await s.loesch(['kreativ:' + kw[1]]); return antwort({ ok: true }); }
  // 💬 Sprüche (NEU 14.12.2026): eigene Sprüche und die schon geposteten (damit keiner doppelt drankommt)
  if (pfad === '/api/sprueche' && req.method === 'POST') {
    const b = await json(), alt = (await s.lies('sprueche')) || {};
    const sauber = x => String(x || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
    let eigene = Array.isArray(alt.eigene) ? alt.eigene : [], benutzt = Array.isArray(alt.benutzt) ? alt.benutzt : [];
    if (Array.isArray(b.eigene)) eigene = b.eigene.map(sauber).filter(Boolean);
    if (b.neu) { const n = sauber(b.neu); if (n && !eigene.some(x => x.toLowerCase() === n.toLowerCase())) eigene.push(n); }
    if (Array.isArray(b.benutzt)) for (const x of b.benutzt.map(sauber).filter(Boolean)) if (!benutzt.includes(x)) benutzt.push(x);
    if (b.freigeben === true) benutzt = [];
    const neu = { eigene: [...new Set(eigene)].slice(0, 300), benutzt: benutzt.slice(-500) };
    await s.schreib('sprueche', neu);
    return antwort({ ok: true, ...neu });
  }
  // Eigene Schriften (TTF, OTF, WOFF, WOFF2 bis 1,5 MB) – für Kreativ und Vorlagen
  if (pfad === '/api/schrift' && req.method === 'POST') {
    const u8 = new Uint8Array(await req.arrayBuffer());
    const typ = schriftTyp(u8);
    if (u8.length < 1000 || u8.length > 1.5e6 || !typ) return fehler('Bitte eine Schrift-Datei (TTF, OTF, WOFF oder WOFF2) bis 1,5 MB.');
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    await s.schreibGross('schrift:' + id, u8);
    await s.schreib('schriftinfo:' + id, { name: String(url.searchParams.get('name') || 'Schrift').replace(/[<>"]/g, '').slice(0, 40), typ, zeit: Date.now() });
    return antwort({ ok: true, id, url: `${env.ORIGIN}/schrift/${id}` });
  }
  const sw = pfad.match(/^\/api\/schrift\/([a-z0-9]{1,40})\/weg$/);
  if (sw && req.method === 'POST') { await s.loesch(['schrift:' + sw[1], 'schriftinfo:' + sw[1]]); return antwort({ ok: true }); }
  // ─── Vorlagen ───
  if (pfad === '/api/vorlage' && req.method === 'POST') {
    const body = await json(), v = body.vorlage;
    const t = JSON.stringify(v || null);
    if (!v || typeof v !== 'object' || !Array.isArray(v.elemente) || !['feed', 'story'].includes(v.format) || t.length > 60000) return fehler('Vorlage ungültig.');
    const id = /^[a-z0-9]{6,40}$/.test(String(v.id || '')) ? v.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const alt = await s.lies('vorlage:' + id);
    const neu = { ...v, id, name: String(v.name || 'Vorlage').replace(/[<>]/g, '').slice(0, 40), fuer: (v.fuer || []).filter(f => ARTFORMAT[f] === v.format),
      serien: (v.serien || []).map(x => String(x).slice(0, 80)).slice(0, 30), v: Date.now(), erstellt: (alt && alt.erstellt) || Date.now() };
    // Nur Name/Zuordnung/Serien/an-aus geändert → Aussehen gleich → Version bleibt (Bilder müssen nicht neu)
    const inhalt = x => JSON.stringify([x.format, x.hg, x.elemente, x.dauer || 0]);
    if (alt && alt.v && inhalt(alt) === inhalt(neu)) neu.v = alt.v;
    await s.schreib('vorlage:' + id, neu);
    return antwort({ ok: true, id, v: neu.v });
  }
  const vw = pfad.match(/^\/api\/vorlage\/([a-z0-9]{1,40})\/weg$/);
  if (vw && req.method === 'POST') { await s.loesch(['vorlage:' + vw[1]]); return antwort({ ok: true }); }
  if (pfad === '/api/vorlagen/verteilen' && req.method === 'POST') {
    const st = await s.liste('post:');
    for (const [k, z] of Object.entries(st)) if (z && !z.gepostet && z.vorlage) { const n = { ...z }; delete n.vorlage; delete n.vorlageFest; await s.schreib(k, n); }
    return antwort({ ok: true });
  }
  // Ablage: eigene Bilder (PNG/JPG/WebP bis 1,9 MB)
  if (pfad === '/api/ablage' && req.method === 'POST') {
    const u8 = new Uint8Array(await req.arrayBuffer());
    const typ = bildTyp(u8);
    if (u8.length < 200 || u8.length > 1.9e6 || !['image/png', 'image/jpeg', 'image/webp'].includes(typ)) return fehler('Bitte PNG, JPG oder WebP bis 1,9 MB.');
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    await s.schreibGross('ablage:' + id, u8);
    await s.schreib('ablageinfo:' + id, { name: String(url.searchParams.get('name') || 'Bild').replace(/[<>]/g, '').slice(0, 60), typ, zeit: Date.now() });
    return antwort({ ok: true, id, url: `${env.ORIGIN}/ablage/${id}` });
  }
  const aw = pfad.match(/^\/api\/ablage\/([a-z0-9]{1,40})\/weg$/);
  if (aw && req.method === 'POST') { await s.loesch(['ablage:' + aw[1], 'ablageinfo:' + aw[1]]); return antwort({ ok: true }); }

  // ─── Videos: Ablage (Hintergrund-Videos) ───
  if (pfad === '/api/video/neu' && req.method === 'POST') {
    const b = await json(), groesse = Number(b.groesse) || 0;
    if (groesse < 1000 || groesse > VIDEO_MAX) return fehler('Video zu groß (höchstens 60 MB) – bitte kürzer schneiden.');
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    await s.schreib('video:' + id, { name: String(b.name || 'Video').replace(/[<>]/g, '').slice(0, 60), typ: /^video\/[a-z0-9.+-]{2,30}$/.test(String(b.typ || '')) ? b.typ : 'video/mp4',
      groesse, teile: Math.ceil(groesse / TEIL), ton: b.ton !== false, dauer: Math.max(0, Math.min(3600, Number(b.dauer) || 0)), fertig: false, zeit: Date.now() });
    return antwort({ ok: true, id, teil: TEIL, teile: Math.ceil(groesse / TEIL) });
  }
  const vt = pfad.match(/^\/api\/video\/([a-z0-9]{1,40})\/(teil|fertig|weg|ton)(?:\/(\d{1,3}))?$/);
  if (vt && req.method === 'POST') {
    const [, vid, was, nr] = vt, info = await s.lies('video:' + vid);
    if (!info) return fehler('Video nicht gefunden.', 404);
    if (was === 'teil') {
      const n = Number(nr), u8 = new Uint8Array(await req.arrayBuffer());
      if (!(n >= 0 && n < info.teile) || !u8.length || u8.length > TEIL) return fehler('Stück ungültig.');
      await s.schreibGross(`vteil:${vid}:${n}`, u8);
      return antwort({ ok: true });
    }
    if (was === 'fertig') {
      const da = await s.vorhanden(`vteil:${vid}:`, info.teile);
      if (da !== info.teile) return fehler(`Hochladen unvollständig (${da} von ${info.teile}).`);
      await s.schreib('video:' + vid, { ...info, fertig: true });
      return antwort({ ok: true, url: `${env.ORIGIN}/video/${vid}` });
    }
    if (was === 'ton') { const b = await json(); await s.schreib('video:' + vid, { ...info, ton: b.ton !== false }); return antwort({ ok: true }); }
    const weg = ['video:' + vid]; for (let i = 0; i < info.teile; i++) weg.push(`vteil:${vid}:${i}`);
    await s.loesch(weg);
    return antwort({ ok: true });
  }
  // ─── Fertiges Post-Video (im Dashboard gezeichnet, MP4) ───
  const pv = pfad.match(/^\/api\/post\/([A-Za-z0-9_-]{1,200})\/(videoteil|videofertig)(?:\/(\d{1,3}))?$/);
  if (pv && req.method === 'POST') {
    const [, id, was, nr] = pv, v = Number(url.searchParams.get('v')) || 0;
    if (!v) return fehler('Version fehlt.');
    if (was === 'videoteil') {
      const u8 = new Uint8Array(await req.arrayBuffer());
      if (!u8.length || u8.length > TEIL || !(Number(nr) >= 0 && Number(nr) < 40)) return fehler('Stück ungültig.');
      await s.schreibGross(`pvteil:${id}:${v}:${Number(nr)}`, u8);
      return antwort({ ok: true });
    }
    const b = await json(), teile = Number(b.teile) || 0, groesse = Number(b.groesse) || 0;
    const z = (await s.lies('post:' + id)) || {};
    if (z.gepostet) return fehler('Dieser Post ist schon gepostet.');
    const da = await s.vorhanden(`pvteil:${id}:${v}:`, teile);
    if (!teile || da !== teile) return fehler(`Video unvollständig (${da} von ${teile}).`);
    const alt = z.video;
    z.video = { v, teile, groesse, hash: String(b.hash || '').slice(0, 20), zeit: Date.now() };
    if (z.fehler === VIDEO_FEHLT) z.fehler = '';
    await s.schreib('post:' + id, z);
    if (alt && alt.v !== v) { const weg = []; for (let i = 0; i < (alt.teile || 0); i++) weg.push(`pvteil:${id}:${alt.v}:${i}`); if (weg.length) await s.loesch(weg); }
    return antwort({ ok: true, video: `${env.ORIGIN}/pvideo/${id}/${v}.mp4` });
  }

  // Thumbnail-Datei fürs YouTube-Video (vom Dashboard gezeichnet, PNG oder JPG unter 2 MB)
  const ytt = pfad.match(/^\/api\/ytthumb\/([A-Za-z0-9_-]{1,200})$/);
  if (ytt && req.method === 'POST') {
    const u8 = await bildAusBody(req, 2e6);
    if (!u8) return fehler('Thumbnail ungültig (PNG/JPG unter 2 MB).');
    await s.schreibGross('ytb:' + ytt[1], u8);
    await s.schreib('ytbh:' + ytt[1], { h: String(url.searchParams.get('h') || '').slice(0, 20), typ: bildTyp(u8) === 'image/png' ? 'png' : 'jpg', startMs: Number(url.searchParams.get('s')) || Date.now(), zeit: Date.now() });
    return antwort({ ok: true });
  }

  // YouTube-Thumbnail: Vorlage für alle Rennen
  if (pfad === '/api/thumbvorlage' && req.method === 'POST') {
    const body = await json();
    const t = JSON.stringify(body.vorlage || null);
    if (!body.vorlage || typeof body.vorlage !== 'object' || t.length > 60000) return fehler('Vorlage ungültig.');
    await s.schreib('thumbvorlage', body.vorlage);
    return antwort({ ok: true });
  }
  // YouTube-Thumbnail: Spruch und Ich-Bild für ein Rennen
  const th = pfad.match(/^\/api\/thumb\/([A-Za-z0-9_-]{1,200})$/);
  if (th && req.method === 'POST') {
    const body = await json();
    const alt = (await s.lies('thr:' + th[1])) || {};
    const neu = { ...alt, startMs: Number(body.startMs) || alt.startMs || Date.now() };
    if (typeof body.spruch === 'string') neu.spruch = body.spruch.replace(/[<>]/g, '').slice(0, 80);
    if (typeof body.pers === 'string') neu.pers = body.pers.replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 80);
    if (typeof body.video === 'string') neu.video = body.video.replace(/[^a-z0-9]/g, '').slice(0, 40);
    if (body.seed !== undefined) neu.seed = (Number(body.seed) >>> 0) || 0;
    if (body.vorlage === null) delete neu.vorlage;
    else if (body.vorlage !== undefined) {
      if (typeof body.vorlage !== 'object' || !Array.isArray(body.vorlage.elemente) || JSON.stringify(body.vorlage).length > 60000) return fehler('Vorlage ungültig.');
      neu.vorlage = body.vorlage;
    }
    if (typeof body.spruch === 'string') delete neu.auto;
    await s.schreib('thr:' + th[1], neu);
    return antwort({ ok: true });
  }
  // Discord: Test-Nachricht
  if (pfad === '/api/discord/test' && req.method === 'POST') {
    if (!discordEingerichtet(env)) return fehler('Discord ist noch nicht eingerichtet: In Cloudflare fehlt DISCORD_WEBHOOK.', 400);
    try {
      await discordMelden(env, { text: '✅ Test: Ab jetzt kommt hier eine Nachricht, sobald etwas gepostet wurde.', titel: 'kreids888 · Discord-Meldungen', link: 'https://f2f-motorsport.com',
        beschreibung: 'Instagram: Beitrag, Story, Reel\nYouTube: Stream geplant, jetzt live', fuss: 'Test' });
      await s.loesch('dc:fehler');
    } catch (e) { return fehler('Discord: ' + String((e && e.message) || e).slice(0, 200), 502); }
    return antwort({ ok: true });
  }
  // Clickbait-Sprüche (Cloudflare-KI, sonst feste Vorschläge)
  if (pfad === '/api/sprueche' && req.method === 'POST') {
    const body = await json();
    const { plan } = await postAusPlan(s, '');
    const rennen = plan.filter(x => rennKey(x.id) === body.rennKey);
    const p = rennen.find(x => x.typ === 'erg') || rennen[0];
    if (!p) return fehler('Dieses Rennen ist nicht (mehr) in der Planung.', 404);
    const thrs = await s.liste('thr:');
    return antwort(await sprueche(env, p, Object.values(thrs).map(x => x && x.spruch).filter(Boolean)));
  }

  // Ergebnis eines eigenen Rennens von Hand eintragen (oder mit loeschen: true wieder entfernen)
  if (pfad === '/api/ergebnis' && req.method === 'POST') {
    const body = await json();
    const rk = String(body.rennKey || '');
    if (!/^[A-Za-z0-9_-]{1,200}$/.test(rk) || !(await s.lies('renn:' + rk))) return fehler('Dieses Rennen kenne ich nicht (mehr).', 404);
    if (body.loeschen) {
      const z = (await s.lies('post:' + rk + '_erg')) || {};
      if (z.gepostet && !z.gepostet.manuell) return fehler('Das Ergebnis ist schon auf Instagram.');
      await s.loesch(['merg:' + rk, 'post:' + rk + '_erg', 'img:' + rk + '_erg']);
      return antwort({ ok: true });
    }
    const platz = x => { const n = parseInt(x, 10); return n >= 1 && n <= 99 ? n : null; };
    const st = ['DNF', 'DSQ'].includes(body.status) ? body.status : '';
    const ziel = st ? null : platz(body.ziel);
    if (!st && !ziel) return fehler('Bitte den Zielplatz eintragen (oder DNF/DSQ wählen).');
    await s.schreib('merg:' + rk, { start: platz(body.start), ziel, status: st || 'FIN', punkte: Math.max(0, Math.min(999, parseInt(body.punkte, 10) || 0)), zeit: Date.now() });
    return antwort({ ok: true });
  }

  // SPR-Serie (Fahrer, Rennen, Kalender) für den Tabellenstand – unverändert durchgereicht, gerechnet wird im Dashboard
  const sl = pfad.match(/^\/api\/spr\/liga\/([A-Za-z0-9_-]{1,60})$/);
  if (sl && req.method === 'GET') {
    try {
      const r = await fetch('https://api.snailpaceracing.org/api/liga/' + sl[1], { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
      if (!r.ok) return fehler(`SPR-Daten gerade nicht da (${r.status}).`, 502);
      return new Response(r.body, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
    } catch (e) { return fehler('SPR-Daten gerade nicht da.', 502); }
  }

  // Post bearbeiten: { felder: { titelText, … }, tabelle: [ … ], text } – leer = Standard, { zuruecksetzen: true } = alles zurück
  const ed = pfad.match(/^\/api\/post\/([A-Za-z0-9_-]{1,200})\/bearbeiten$/);
  if (ed && req.method === 'POST') {
    const body = await json(), z = (await s.lies('post:' + ed[1])) || {};
    if (z.gepostet) return fehler('Dieser Post ist schon auf Instagram.');
    if (body.zuruecksetzen) delete z.edit;
    else {
      const sauber = v => String(v == null ? '' : v).replace(/[<>]/g, '').slice(0, 80);
      const felder = {};
      for (const k of EDIT_FELDER) if (body.felder && body.felder[k] != null && String(body.felder[k]).trim() !== '') felder[k] = sauber(body.felder[k]);
      const tabelle = Array.isArray(body.tabelle) ? body.tabelle.slice(0, 15).map(r => r && r.luecke ? { luecke: true }
        : { pos: sauber(r && r.pos).slice(0, 4), name: sauber(r && r.name).slice(0, 40), pts: sauber(r && r.pts).slice(0, 8), delta: Math.max(-99, Math.min(99, parseInt(r && r.delta, 10) || 0)), ich: !!(r && r.ich) }) : null;
      const text = typeof body.text === 'string' ? body.text.slice(0, 2200) : '';
      z.edit = { felder, tabelle: tabelle && tabelle.length ? tabelle : null, text, zeit: Date.now() };
      if (!Object.keys(felder).length && !z.edit.tabelle && !text.trim()) delete z.edit;
    }
    await s.schreib('post:' + ed[1], z);
    return antwort({ ok: true, edit: z.edit || null });
  }

  const m = pfad.match(/^\/api\/post\/([A-Za-z0-9_-]{1,200})\/(fertig|bild|freigeben|ueberspringen|jetzt|manuell|eigenesbild|pruefen|tiktok|vorlage)$/);
  if (m && req.method === 'POST') {
    const [, id, aktion] = m;
    const z = (await s.lies('post:' + id)) || {};
    if (aktion === 'manuell' || aktion === 'freigeben' || aktion === 'ueberspringen') {
      const body = await json();
      if (aktion === 'manuell') {
        if (body.an === false) { delete z.gepostet; z.freigegeben = false; z.versuche = 0; z.fehler = ''; z.laeuft = 0; }
        else { z.gepostet = { zeit: Date.now(), manuell: true }; z.fehler = ''; }
      } else {
        if (aktion === 'freigeben') z.freigegeben = body.an !== false; else z.uebersprungen = body.an !== false;
        if (body.an !== false) { z.fehler = z.version ? '' : z.fehler; z.versuche = 0; }
      }
      await s.schreib('post:' + id, z);
      return antwort({ ok: true });
    }
    // Vorlage für diesen Post: { id } selbst wählen, { id: '' } = wieder automatisch, { wuerfeln: true } = eine andere
    if (aktion === 'vorlage') {
      const body = await json();
      if (z.gepostet) return fehler('Dieser Post ist schon gepostet.');
      if (body.wuerfeln) {
        const [cfg, liste, daten] = await Promise.all([ladeCfg(s), s.liste('vorlage:'), datenLaden(s)]);
        const p = bauePlan(daten, cfg, Date.now()).find(x => x.id === id);
        if (!p) return fehler('Diesen Post gibt es nicht (mehr).', 404);
        const pool = (NEUE_ARTEN.includes(p.typ) ? LOOKS : vorlagenPool(p.typ, p.serie, Object.values(liste), cfg)).filter(x => x !== z.vorlage);
        if (!pool.length) return fehler('Keine andere Vorlage für diese Art da – im Reiter „🧩 Vorlagen“ welche anlegen.');
        z.vorlage = pool[Math.floor(Math.random() * pool.length)]; z.vorlageFest = true;
      } else if (body.id) {
        if (body.id !== 'kreids' && !LOOKS.includes(body.id) && !(await s.lies('vorlage:' + String(body.id).replace(/[^a-z0-9]/g, '')))) return fehler('Vorlage nicht gefunden.', 404);
        z.vorlage = body.id; z.vorlageFest = true;
      } else { delete z.vorlage; delete z.vorlageFest; }
      await s.schreib('post:' + id, z);
      return antwort({ ok: true });
    }
    // Auf Instagram nachsehen, ob es den geposteten Post wirklich gibt
    if (aktion === 'pruefen') {
      const mid = z.gepostet && z.gepostet.mediaId;
      if (!mid) return fehler(z.gepostet ? 'Als selbst gepostet markiert – dazu gibt es keine Instagram-Nummer.' : 'Dieser Post wurde nicht über das Dashboard gepostet.');
      const token = await aktuellerToken(env, s);
      if (!token) return fehler('Kein Instagram-Token eingetragen.');
      try { return antwort({ ok: true, ...(await pruefen(token, mid)) }); }
      catch (e) { return antwort({ ok: false, fehler: e.message, mediaId: mid }); }
    }
    const rk = rennKey(id);
    // Fertiges Bild vom Dashboard (im Browser gezeichnet, JPEG)
    if (aktion === 'fertig') {
      if (z.gepostet) return fehler('Dieser Post ist schon auf Instagram.');
      const u8 = await bildAusBody(req, 8e6);
      if (!u8 || bildTyp(u8) !== 'image/jpeg') return fehler('Bild ungültig (JPEG bis 8 MB).');
      const { p } = await postAusPlan(s, id);
      if (!p) return fehler('Diesen Post gibt es im Streamkalender nicht (mehr).', 404);
      const [bgv, bgm] = await Promise.all([s.lies('bgv:' + rk), s.lies('bgm:' + rk)]);
      z.version = (z.version || 0) + 1;
      z.hash = String(url.searchParams.get('h') || '').slice(0, 20);
      z.istVideo = url.searchParams.get('video') === '1';
      z.postMs = p.postMs;
      z.info = { typ: p.typ, titel: p.titel || '', serie: p.serie || '', nr: p.nr || 0, track: p.track || '', layout: p.layout || '', datum: p.datum || '', bisDatum: p.bisDatum || '' };
      // Tabellenstand: Platz/Punkte für den Text (rechnet das Dashboard), fp = Fingerabdruck der Tabelle
      if (p.typ === 'tab') {
        let w = {}; try { w = JSON.parse(url.searchParams.get('w') || '{}') || {}; } catch (e) { w = {}; }
        const zahl = (v, min, max) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.max(min, Math.min(max, Math.round(Number(v)))) : null);
        z.werte = { platz: zahl(w.platz, 1, 999), punkte: zahl(w.punkte, -9999, 99999), abstand: zahl(w.abstand, 0, 99999), fp: String(w.fp || '').replace(/[^a-z0-9]/gi, '').slice(0, 20) };
      }
      z.erstellt = Date.now();
      z.ki = !!bgv && !!bgm && bgm.quelle === 'ki';
      if (z.fehler === BILD_FEHLT) z.fehler = '';
      await s.schreibGross('img:' + id, u8);
      await s.schreib('post:' + id, z);
      return antwort({ ok: true, bild: `${env.ORIGIN}/bild/${id}/${z.version}.jpg` });
    }
    // Eigenes Hintergrundbild (Gemini-App, ChatGPT-App, Screenshot …) für alle Posts dieses Rennens
    if (aktion === 'eigenesbild') {
      const u8 = await bildAusBody(req, 1.9e6);
      if (!u8) return fehler('Bitte ein JPG oder PNG bis 1,9 MB.');
      const { p } = await postAusPlan(s, id);
      if (!p) return fehler('Diesen Post gibt es im Streamkalender nicht (mehr).', 404);
      const herkunft = url.searchParams.get('herkunft');
      const bgv = ((await s.lies('bgv:' + rk)) || 0) + 1;
      await s.schreibGross('bgr:' + rk, u8);
      await s.schreib('bgv:' + rk, bgv);
      await s.schreib('bgm:' + rk, { quelle: ['gemini', 'chatgpt'].includes(herkunft) ? herkunft : 'eigen', modell: '', kiFehler: '', zeit: Date.now(), startMs: p.startMs });
      return antwort({ ok: true, bgv });
    }
    const body = await json();
    const { p, cfg, design } = await postAusPlan(s, id);
    if (!p) return fehler('Diesen Post gibt es im Streamkalender nicht (mehr).', 404);
    // KI-Hintergrund (neu: true = neues Bild, auch wenn schon eins da ist)
    if (aktion === 'bild') {
      const wunsch = { stimmung: body.stimmung in STIMMUNGEN ? body.stimmung : '', kamera: body.kamera in KAMERAS ? body.kamera : '' };
      const r = await hintergrundKI(env, s, p, design, cfg, wunsch, !!body.neu);
      return antwort({ ok: r.ok, kiFehler: r.kiFehler || '' });
    }
    if (aktion === 'tiktok') {
      try { const t = await ttSenden(env, s, p, cfg, design); return t.zeit ? antwort({ ok: true }) : fehler(t.fehler || 'TikTok ging nicht.', 502); }
      catch (e) { return fehler(e.message, 502); }
    }
    if (aktion === 'jetzt') {
      if (z.gepostet) return fehler('Dieser Post ist schon auf Instagram.');
      z.versuche = 0; z.fehler = ''; await s.schreib('post:' + id, z);
      const neu = await veroeffentlichen(env, s, p, design, cfg);
      if (neu.fehler) return fehler(neu.fehler, 502);
      if (!neu.gepostet) return fehler('Wird gerade schon vom automatischen Lauf gepostet – in 2 Minuten „🔄 Neu laden“.', 409);
      return antwort({ ok: true, mediaId: neu.gepostet.mediaId || '' });
    }
  }
  return fehler('Unbekannte Anfrage.', 404);
}

// Seite nach der Anmeldung (im Anmelde-Fenster)
function seite(ok, text) {
  return new Response(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kreids888</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0b0e;color:#f2f4f8;font:18px/1.5 system-ui,sans-serif;text-align:center">
<div><div style="font-size:54px">${ok ? '✅' : '⚠️'}</div><p>${text}</p><p style="color:#8a91a3;font-size:14px">Dieses Fenster kannst du schließen.</p></div>
<script>try{window.opener&&window.opener.postMessage({k888verbunden:${ok}},'*')}catch(e){}${ok ? 'setTimeout(function(){window.close()},2500)' : ''}</script></body></html>`,
    { status: ok ? 200 : 400, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
async function anmeldungFertig(env, url, dienst) {
  const s = speicher(env);
  const state = String(url.searchParams.get('state') || ''), code = String(url.searchParams.get('code') || '');
  const o = /^[0-9a-f]{36}$/.test(state) ? await s.lies('os:' + state) : null;
  if (!o || o.dienst !== dienst || Date.now() - o.zeit > 30 * 60000) return seite(false, 'Anmeldung abgelaufen – bitte im Dashboard nochmal auf „Verbinden“ klicken.');
  await s.loesch(['os:' + state]);
  if (!code) return seite(false, 'Anmeldung abgebrochen' + (url.searchParams.get('error') ? ' (' + String(url.searchParams.get('error')).replace(/[<>&"]/g, '') + ')' : '') + '.');
  try {
    if (dienst === 'youtube') {
      const t = await ytCodeTauschen(env, code);
      if (!t.refresh) return seite(false, 'Google hat keinen Dauer-Zugang geschickt. Bitte unter myaccount.google.com/permissions die App entfernen und nochmal verbinden.');
      await s.schreib('yt:token', t);
      const k = await ytKanal(t.access).catch(() => null);
      await s.schreib('yt:kanal', k || { name: '' });
      return seite(true, 'YouTube ist verbunden' + (k && k.name ? ' mit <b>' + k.name.replace(/[<>&"]/g, '') + '</b>' : '') + '.');
    }
    const t = await ttCodeTauschen(env, code);
    const k = await ttKonto(t.access).catch(() => ({ name: '' }));
    await s.schreib('tt:token', { ...t, name: k.name || '' });
    return seite(true, 'TikTok ist verbunden' + (k.name ? ' mit <b>' + k.name.replace(/[<>&"]/g, '') + '</b>' : '') + '.');
  } catch (e) {
    return seite(false, String((e && e.message) || e).replace(/[<>&"]/g, '').slice(0, 200));
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    try {
      // Fertiges Post-Bild (für Instagram und die Vorschau)
      const b = url.pathname.match(/^\/bild\/([A-Za-z0-9_-]{1,200})\/\d+\.jpg$/);
      if (b && req.method === 'GET') {
        const jpg = await speicher(env).liesGross('img:' + b[1]);
        if (!jpg) return new Response('Kein Bild', { status: 404, headers: CORS });
        const h = { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400', ...CORS };
        if (url.searchParams.has('laden')) h['Content-Disposition'] = `attachment; filename="kreids888-${b[1]}.jpg"`;
        return new Response(jpg, { headers: h });
      }
      // Videos: Hintergrund-Video aus der Ablage und fertiges Post-Video (mit Range, für Instagram/TikTok)
      const qv = url.pathname.match(/^\/video\/([a-z0-9]{1,40})$/);
      if (qv && (req.method === 'GET' || req.method === 'HEAD')) {
        const s = speicher(env), info = await s.lies('video:' + qv[1]);
        if (!info || !info.fertig) return new Response('Kein Video', { status: 404, headers: CORS });
        // .mov (H.264) spielt Chrome nur als video/mp4 ab
        return strom(req, s, `vteil:${qv[1]}:`, info.teile, info.groesse, !info.typ || /quicktime|x-m4v/.test(info.typ) ? 'video/mp4' : info.typ);
      }
      const ov = url.pathname.match(/^\/pvideo\/([A-Za-z0-9_-]{1,200})\/(\d+)\.mp4$/);
      if (ov && (req.method === 'GET' || req.method === 'HEAD')) {
        const s = speicher(env), z = await s.lies('post:' + ov[1]);
        if (!z || !z.video || String(z.video.v) !== ov[2]) return new Response('Kein Video', { status: 404, headers: CORS });
        return strom(req, s, `pvteil:${ov[1]}:${ov[2]}:`, z.video.teile, z.video.groesse, 'video/mp4');
      }
      // 🎬 Clip-Video (mit Range, für Instagram/TikTok) und Vorschaubild
      const cvid = url.pathname.match(/^\/cvideo\/([a-z0-9]{1,40})\/(\d+)\.mp4$/);
      if (cvid && (req.method === 'GET' || req.method === 'HEAD')) {
        const s = speicher(env), c = await s.lies('clip:' + cvid[1]);
        if (!c || !c.video || String(c.video.v) !== cvid[2]) return new Response('Kein Video', { status: 404, headers: CORS });
        return strom(req, s, `cvteil:${cvid[1]}:${cvid[2]}:`, c.video.teile, c.video.groesse, 'video/mp4');
      }
      const ck = url.pathname.match(/^\/ckar\/([a-z0-9]{1,40})\/(\d{1,16})\/(\d)\.jpg$/);
      if (ck && req.method === 'GET') {   // 🖼 Bild eines Karussells (holt Instagram ab)
        const u8 = await speicher(env).liesGross(`ckar:${ck[1]}:${ck[2]}:${ck[3]}`);
        if (!u8) return new Response('Kein Bild', { status: 404, headers: CORS });
        return new Response(u8, { headers: { 'Content-Type': bildTyp(u8) || 'image/jpeg', 'Cache-Control': 'public, max-age=86400', ...CORS } });
      }
      const cb = url.pathname.match(/^\/cbild\/([a-z0-9]{1,40})\.jpg$/);
      if (cb && req.method === 'GET') {
        const u8 = await speicher(env).liesGross('cbild:' + cb[1]);
        if (!u8) return new Response('Kein Bild', { status: 404, headers: CORS });
        return new Response(u8, { headers: { 'Content-Type': bildTyp(u8) || 'image/jpeg', 'Cache-Control': 'public, max-age=86400', ...CORS } });
      }
      // Eigene Schrift (für Kreativ und Vorlagen, NEU 13.12.2026)
      const sf = url.pathname.match(/^\/schrift\/([a-z0-9]{1,40})$/);
      if (sf && req.method === 'GET') {
        const u8 = await speicher(env).liesGross('schrift:' + sf[1]);
        if (!u8) return new Response('Keine Schrift', { status: 404, headers: CORS });
        return new Response(u8, { headers: { 'Content-Type': schriftTyp(u8) || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', ...CORS } });
      }
      // Eigenes Bild aus der Ablage (für Vorlagen)
      const ab = url.pathname.match(/^\/ablage\/([a-z0-9]{1,40})$/);
      if (ab && req.method === 'GET') {
        const u8 = await speicher(env).liesGross('ablage:' + ab[1]);
        if (!u8) return new Response('Kein Bild', { status: 404, headers: CORS });
        return new Response(u8, { headers: { 'Content-Type': bildTyp(u8) || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', ...CORS } });
      }
      // Hintergrund eines Rennens: KI-/eigenes Bild, sonst das Bild aus dem Streamkalender
      const hg = url.pathname.match(/^\/hintergrund\/([A-Za-z0-9_-]{1,200})$/);
      if (hg && req.method === 'GET') {
        const s = speicher(env);
        const bg = await s.liesGross('bgr:' + hg[1]);
        if (bg) return new Response(bg, { headers: { 'Content-Type': bildTyp(bg) || 'image/jpeg', 'Cache-Control': 'public, max-age=86400', ...CORS } });
        const k = await s.lies('kbu:' + hg[1]);
        return (k && await durchreichen(k.url)) || new Response('Kein Hintergrund', { status: 404, headers: CORS });
      }
      if (url.pathname === '/logo.png' && req.method === 'GET') {
        const d = await ladeDesign(speicher(env));
        return (await durchreichen(d.logoUrl)) || new Response('Kein Logo', { status: 404, headers: CORS });
      }
      if (url.pathname.startsWith('/api/')) return await api(req, env, url);
      // Rückweg nach der Anmeldung bei YouTube/TikTok
      const oa = url.pathname.match(/^\/oauth\/(youtube|tiktok)$/);
      if (oa && req.method === 'GET') return await anmeldungFertig(env, url, oa[1]);
      // Bestätigungsdatei für das TikTok-Entwicklerportal (Link-Anfang dieses Workers)
      if (env.TIKTOK_PRUEFDATEI && url.pathname === '/' + String(env.TIKTOK_PRUEFDATEI).trim()) {
        return new Response(String(env.TIKTOK_PRUEFINHALT || ''), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
      if (url.pathname === '/') return new Response('kreids-insta läuft.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      return new Response('Nicht gefunden', { status: 404 });
    } catch (e) {
      return fehler(String((e && e.message) || e), 500);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(zyklus(env));
  }
};
