/* ==========================================================================
   NUESTRA GALERÍA · Lógica de la aplicación
   --------------------------------------------------------------------------
   1) CONFIGURACIÓN: pega aquí la URL y la clave "anon public" de tu proyecto
      de Supabase (Project Settings → API). Después ejecuta schema.sql en el
      SQL Editor de Supabase. Tienes la guía paso a paso en GUIA.md.
   ========================================================================== */
const SUPABASE_URL = "https://qqtrrpcwcnkgouldyxqx.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFxdHJycGN3Y25rZ291bGR5eHF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2MzQ1OTMsImV4cCI6MjExMzIxMDU5M30.MiDJsuxtGIJU-SFkcZcWLokrn8eAKNETe0I-uhpIXug";
const BUCKET = "fotos";
const MAX_MB = 50;
const PAGE = 30;
/* ========================================================================== */

(function () {
"use strict";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const show = (sel, on) => { const el = typeof sel === "string" ? $(sel) : sel; if (el) el.classList.toggle("hide", !on); };
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = (name, cls = "") => `<svg class="i${cls ? " " + cls : ""}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const lsGet = (k, def = "") => { try { return localStorage.getItem(k) ?? def; } catch { return def; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* --------------------------------------------------------------------------
   Temas
   -------------------------------------------------------------------------- */
const T = [
  ["crepusculo", "Crepúsculo", "#0b0a10", "#15131d", "#ff7a59", "#ffb86b", "#f7f4ef", "rgba(255,255,255,.09)"],
  ["default-dark", "Violeta", "#06060a", "#0d0d13", "#8b5cf6", "#a78bfa", "#f5f5f7", "rgba(255,255,255,.08)"],
  ["oled-claro", "OLED Claro", "#ffffff", "#f8f9fa", "#7e57c2", "#5e35b1", "#212529", "#dee2e6"],
  ["arctic-light", "Ártico Claro", "#eceff4", "#e5e9f0", "#5e81ac", "#3b577a", "#2e3440", "#d8dee9"],
  ["forest-deep", "Bosque Profundo", "#2d353b", "#343f44", "#a7c080", "#c0cc8e", "#d3c6aa", "#414b50"],
  ["ocean-night", "Océano Nocturno", "#1a1b26", "#24283b", "#7aa2f7", "#9dc0ff", "#c0caf5", "#292e42"],
  ["sunset-glow", "Atardecer Cálido", "#251a33", "#3a2b4d", "#ff9e64", "#ffb380", "#ede7fb", "#4a3a63"],
  ["rose-quartz", "Cuarzo Rosa", "#fdf2f4", "#f9e0e6", "#d64570", "#b23a5e", "#4a2b35", "#f0ccd6"],
  ["cyber-neon", "Cyber Neon", "#16121f", "#221a33", "#bd93f9", "#d5b3ff", "#e6e6f0", "#37294f"],
  ["vintage-sepia", "Vintage Sepia", "#fdf6e3", "#eee8d5", "#b58900", "#8f6900", "#586e75", "#ddd6c1"],
  ["crimson-night", "Noche Carmesí", "#170d10", "#241318", "#e5484d", "#ff6b70", "#f2e8ea", "#3d1f26"],
  ["lavender-dream", "Sueño Lavanda", "#f3f0fa", "#e9e4f6", "#7a5fd0", "#5f48b8", "#3a3552", "#d5cef0"],
  ["minty-cool", "Menta Fresca", "#f2fbf5", "#e0f5e9", "#2ea882", "#1f8a63", "#274740", "#c4e8d4"],
  ["grayscale-modern", "Escala de Grises", "#17181a", "#242527", "#9d9da8", "#c2c2cc", "#e8e8ec", "#33343a"],
  ["golden-hour", "Hora Dorada", "#fff9ef", "#ffefdb", "#d97706", "#b45309", "#57431f", "#f5dfb8"],
  ["deep-space", "Espacio Profundo", "#0f0d20", "#1d1936", "#9077e0", "#b8a6ff", "#e6e4f5", "#37305e"],
  ["pride-spectrum", "Pride Spectrum", "#ffffff", "#fdf3f8", "#e13c74", "#c22a5e", "#32204d", "#f6d5e5"],
  ["onyx", "Onyx", "#000000", "#0a0a0c", "#8e9aab", "#c3ccd9", "#f2f3f5", "#1c1d21"]
].map(([id, name, bg, elev, acc, strong, ink, border]) => ({ id, name, bg, elev, acc, strong, ink, border }));

const rgb = h => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map(c => c + c).join(""); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lum = h => { const [r, g, b] = rgb(h); return (.299 * r + .587 * g + .114 * b) / 255; };

/* --------------------------------------------------------------------------
   Estado
   -------------------------------------------------------------------------- */
const S = {
  user: null, db: null,
  nav: "inicio", albumId: null, profileId: null,
  search: "", kind: "all", sort: "recent",
  view: lsGet("vista", "grid") === "time" ? "time" : "grid",
  density: lsGet("dens", "comfy") === "compact" ? "compact" : "comfy",
  theme: lsGet("tema", "crepusculo"),
  orig: lsGet("orig", "0") === "1",
  albums: [], media: [], trash: [],
  favs: new Set(), rx: {}, commentCounts: {}, names: {}, bios: {}, avImg: {}, avPath: {},
  hasTrash: true, ready: false, loading: false, lastLoad: 0, loadToken: 0, purged: false,
  list: [], shown: 0, drawn: 0, lastMonth: "",
  lbOpen: false, lbId: null, lbList: [], comments: [], favDirty: false, slideshow: false, slideTimer: null,
  selectMode: false, selected: new Set(),
  uploading: false, channel: null, rtTimer: null, cmTimer: null, searchTimer: null,
  dragDepth: 0, touchX: 0, touchY: 0, noticeCleanIds: [], missingCleanIds: [], schemaNoticeShown: false
};
let db = null;
let modalResolve = null;
let authMode = "in";
let pendingAvatarPath = null;
let installPrompt = null;
let SPOT = [];
const Z = { s: 1, x: 0, y: 0, drag: null, pointers: new Map(), pinch: null, draggedAt: 0 };
const ST = { open: false, uid: null, groups: [], g: 0, media: [], i: 0, paused: false, muted: lsGet("stMute", "1") === "1", elapsed: 0, dur: 5200, lastTs: 0, raf: 0, token: 0, video: null, busy: false };
const selectPress = { timer: null, x: 0, y: 0, id: null, at: 0 };
const urlc = (() => {
  let c = {};
  try {
    c = JSON.parse(localStorage.getItem("urlc") || "{}") || {};
    const t0 = Date.now();
    for (const k in c) if (!c[k] || t0 - c[k].t > 86400 * 1000) delete c[k];
  } catch { c = {}; }
  return c;
})();

/* --------------------------------------------------------------------------
   Utilidades
   -------------------------------------------------------------------------- */
const thumbPath = p => String(p || "").replace(/\.[^./]+$/, "") + ".t.jpg";
const capOf = m => (/\.[a-z0-9]{2,5}$/i.test(m && m.caption || "") ? "" : ((m && m.caption) || "").trim());
const capL = m => capOf(m) || "Recuerdo de " + nameOf(m);

function fmt(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleString("es", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
}
function fmtLong(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
}
function relTime(iso) {
  const d = new Date(iso), diff = Date.now() - d.getTime();
  if (isNaN(diff)) return "";
  const min = Math.floor(diff / 60000);
  if (min < 1) return "ahora mismo";
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const days = Math.floor(h / 24);
  if (days < 7) return days === 1 ? "hace 1 día" : `hace ${days} días`;
  return d.toLocaleDateString("es", { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
}
function fmtBytes(n) {
  if (n == null || n === "") return "";
  let x = Number(n), i = 0; const u = ["B", "KB", "MB", "GB"];
  if (!isFinite(x)) return "";
  while (x >= 1024 && i < u.length - 1) { x /= 1024; i++; }
  return `${x.toFixed(i === 0 ? 0 : (x >= 100 ? 0 : 1))} ${u[i]}`;
}
const monthKey = iso => { const d = new Date(iso); return `${d.getFullYear()}-${d.getMonth()}`; };
const monthLabel = iso => new Date(iso).toLocaleDateString("es", { month: "long", year: "numeric" });
const hashCode = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); }));

function myName() {
  const u = S.user;
  return (u && u.user_metadata && String(u.user_metadata.name || "").trim()) || (u && u.email ? u.email.split("@")[0] : "") || "alguien";
}
function nameOfUser(uid) {
  return S.names[uid] || (S.user && uid === S.user.id ? myName() : "") || "alguien";
}
function nameOf(row) {
  if (!row) return "alguien";
  return S.names[row.user_id] || row.author_name || (S.user && row.user_id === S.user.id ? myName() : "") || "alguien";
}
function avatar(uid, name, cls = "") {
  const n = name || nameOfUser(uid);
  const c = "av" + (cls ? " " + cls : "");
  const url = S.avImg[uid];
  if (url) return `<span class="${c}"><img src="${esc(url)}" alt="" loading="lazy"></span>`;
  let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `<span class="${c}" style="background:linear-gradient(135deg,hsl(${h} 58% 46%),hsl(${(h + 38) % 360} 64% 34%))" aria-hidden="true">${esc((n.trim()[0] || "?").toUpperCase())}</span>`;
}

function errEs(e) {
  const m = String((e && e.message) || e || "");
  const map = [
    [/invalid login credentials|invalid login/i, "Correo o contraseña incorrectos."],
    [/email not confirmed|not confirmed/i, "Primero confirma tu correo: mira tu bandeja de entrada y pulsa el enlace."],
    [/user already registered|already registered|already been registered/i, "Ese correo ya tiene una cuenta. Prueba a entrar."],
    [/database error saving new user/i, "No se pudo crear la cuenta. Puede que el registro esté desactivado en Supabase (Authentication → Sign In / Providers)."],
    [/should be at least 6|at least 6|password.*(weak|short)|weak.?password/i, "La contraseña debe tener al menos 6 caracteres."],
    [/rate limit|too many|over_email_send_rate_limit|over_request_rate_limit/i, "Demasiados intentos seguidos. Espera un momento y vuelve a probar."],
    [/failed to fetch|networkerror|load failed|network request failed|fetch failed/i, "Sin conexión con el servidor. Revisa tu internet e inténtalo de nuevo."],
    [/bucket.*not found|bucket not found/i, "No existe el bucket «fotos». Ejecuta schema.sql en el SQL Editor de Supabase."],
    [/invalid api key|no api key|jwt|apikey/i, "La clave de Supabase no es válida. Revisa SUPABASE_URL y SUPABASE_ANON_KEY en app.js."],
    [/too large|exceeded|maximum.*size|payload too large|file size/i, `El archivo es demasiado grande (máximo ${MAX_MB} MB).`],
    [/duplicate key|already exists/i, "Eso ya existe."],
    [/deleted_at|description|avatar_path|size_bytes|column .* does not exist|could not find the .* column|schema cache/i, "Falta actualizar la base de datos. Ejecuta schema.sql en el SQL Editor de Supabase y recarga la página."],
    [/row-level security|permission denied|not allowed|violates row-level|new row violates/i, "No tienes permiso para hacer eso. Comprueba que ejecutaste schema.sql en Supabase."],
    [/user not found|session.*missing|not authenticated|jwt expired/i, "Tu sesión ha caducado. Vuelve a iniciar sesión."]
  ];
  return (map.find(([r]) => r.test(m)) || [0, m || "Algo salió mal. Inténtalo de nuevo."])[1];
}

/* --------------------------------------------------------------------------
   Toasts y avisos
   -------------------------------------------------------------------------- */
function toast(msg, type = "info", ms = 3800) {
  const box = $("#toasts"); if (!box) return;
  const t = document.createElement("div");
  t.className = "toast " + (type === "ok" ? "ok" : type === "err" ? "err" : "info");
  t.setAttribute("role", type === "err" ? "alert" : "status");
  t.innerHTML = ico(type === "ok" ? "check" : type === "err" ? "alert" : "info") + `<span>${esc(msg)}</span>`;
  box.appendChild(t);
  while (box.children.length > 4) box.firstElementChild.remove();
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 280); }, ms);
}
function showNotice(html) { const n = $("#notice"); n.innerHTML = html; n.classList.remove("hide"); }
function hideNotice() { const n = $("#notice"); n.classList.add("hide"); n.innerHTML = ""; S.missingCleanIds = []; }

/* --------------------------------------------------------------------------
   Sesión y pantallas de estado
   -------------------------------------------------------------------------- */
function hideSplash() { const s = $("#splash"); if (s) s.classList.add("off"); }
function fatal(msg) {
  hideSplash();
  show("#setup", false); show("#auth", false); show("#app", false); show("#fatal", true);
  const t = $("#fatalT"); if (t) t.textContent = msg;
}

/* --------------------------------------------------------------------------
   URLs firmadas (con caché en localStorage)
   -------------------------------------------------------------------------- */
async function signAll(paths) {
  const now = Date.now();
  const all = Array.from(new Set((paths || []).filter(Boolean)));
  const need = all.filter(p => !(urlc[p] && now - urlc[p].t < 20 * 3600e3));
  let ok = true, err = null;
  for (let i = 0; i < need.length; i += 100) {
    const chunk = need.slice(i, i + 100);
    let res;
    try { res = await db.storage.from(BUCKET).createSignedUrls(chunk, 86400); }
    catch (e) { res = { data: null, error: e }; }
    const { data, error } = res || {};
    if (error || !data) { ok = false; err = error || new Error("No se pudieron firmar las URLs"); continue; }
    const got = new Set();
    data.forEach(d => { if (d && d.signedUrl && !d.error) { urlc[d.path] = { u: d.signedUrl, t: now }; got.add(d.path); } });
    chunk.forEach(p => { if (!got.has(p) && /\.t\.jpg$/.test(p)) urlc[p] = { u: null, t: now }; });
  }
  try {
    for (const k in urlc) if (!urlc[k] || now - urlc[k].t > 86400 * 1000) delete urlc[k];
    localStorage.setItem("urlc", JSON.stringify(urlc));
  } catch {}
  return { ok, err, pick: p => (urlc[p] && urlc[p].u) || null };
}

/* --------------------------------------------------------------------------
   Carga de datos
   -------------------------------------------------------------------------- */
async function rpcNames() {
  try {
    const { data, error } = await db.rpc("user_names");
    if (error) return null;
    return data || [];
  } catch { return null; }
}
async function fetchActiveMedia() {
  let q = db.from("media").select("*").order("created_at", { ascending: false });
  if (S.hasTrash) q = q.is("deleted_at", null);
  let res = await q;
  if (res.error && S.hasTrash && /deleted_at/i.test(String(res.error.message || "") + String(res.error.details || ""))) {
    S.hasTrash = false;
    res = await db.from("media").select("*").order("created_at", { ascending: false });
  }
  return res;
}
function resetData() {
  S.albums = []; S.media = []; S.trash = [];
  S.favs = new Set(); S.rx = {}; S.commentCounts = {}; S.names = {}; S.bios = {}; S.avImg = {}; S.avPath = {};
  S.list = []; S.shown = 0; S.drawn = 0; S.ready = false; S.purged = false; S.lastLoad = 0; S.hasTrash = true;
  S.missingCleanIds = []; S.schemaNoticeShown = false;
  try { localStorage.removeItem("urlc"); localStorage.removeItem("snap"); } catch {}
  for (const k in urlc) delete urlc[k];
  hideNotice();
}

async function loadData(initial = false) {
  if (!S.user || (ST.open && !initial)) return;
  const my = ++S.loadToken;
  S.loading = true;
  if (initial && !S.ready) {
    show("#empty", false);
    $("#grid").innerHTML = '<div class="sk"></div>'.repeat(12);
    show("#toolbar", false);
  }
  const uid = S.user.id;
  const namesP = rpcNames();
  const albumsP = (async () => {
    let r = await db.from("albums").select("*").order("created_at", { ascending: true });
    if (r.error) r = await db.from("albums").select("id,name,user_id,created_at").order("created_at", { ascending: true });
    return r;
  })();
  const mediaP = fetchActiveMedia();
  const trashP = S.hasTrash
    ? db.from("media").select("*").eq("user_id", uid).not("deleted_at", "is", null).order("deleted_at", { ascending: false })
    : Promise.resolve({ data: [], error: null });
  const favP = db.from("favorites").select("media_id").eq("user_id", uid);
  const rxP = db.from("reactions").select("media_id,user_id,emoji");
  const profP = (async () => {
    let r = await db.from("profiles").select("id,bio,avatar_path");
    if (r.error) r = await db.from("profiles").select("id,bio");
    return r;
  })();
  const cmP = db.from("comments").select("media_id");

  const [namesR, albR, medR, trR, favR, rxR, profR, cmR] = await Promise.all([namesP, albumsP, mediaP, trashP, favP, rxP, profP, cmP]);
  if (my !== S.loadToken || !S.user || S.user.id !== uid) return;

  if (medR.error) {
    S.loading = false;
    if (initial && !S.ready) $("#grid").innerHTML = "";
    showNotice(`${ico("alert")}<span><b>No se pudieron cargar los recuerdos:</b> ${esc(errEs(medR.error))}</span><button class="close" data-action="notice-close" type="button" aria-label="Cerrar aviso">${ico("x")}</button>`);
    return;
  }

  S.albums = albR.data || [];
  if (S.nav === "album" && !S.albums.some(a => a.id === S.albumId)) { S.nav = "albums"; S.albumId = null; }

  const profs = profR.data || [];
  const rawMedia = medR.data || [];
  const rawTrash = S.hasTrash ? (trR.data || []) : [];
  const avPaths = profs.map(p => p.avatar_path).filter(Boolean);
  const paths = [...rawMedia.flatMap(m => [m.path, thumbPath(m.path)]), ...rawTrash.flatMap(m => [m.path, thumbPath(m.path)]), ...avPaths];
  let sg;
  try { sg = await signAll(paths); } catch (e) { sg = { ok: false, err: e, pick: () => null }; }
  if (my !== S.loadToken || !S.user || S.user.id !== uid) return;

  if (!sg.ok) {
    S.loading = false;
    if (initial && !S.ready) $("#grid").innerHTML = "";
    showNotice(`${ico("alert")}<span><b>No se pudieron cargar las fotos.</b> ${esc(errEs(sg.err))}</span><button class="close" data-action="notice-close" type="button" aria-label="Cerrar aviso">${ico("x")}</button>`);
    return;
  }

  const decorate = m => { m.url = sg.pick(m.path); m.turl = sg.pick(thumbPath(m.path)); return m; };
  let media = rawMedia.map(decorate);
  const trash = rawTrash.map(decorate).filter(m => m.url);
  const gone = media.filter(m => !m.url);
  const mineGone = gone.filter(m => m.user_id === uid);
  media = media.filter(m => m.url);

  // Nombres visibles (RPC) con respaldo local si la función no existe todavía
  const fallbackNames = {};
  rawMedia.forEach(m => { if (m.user_id && m.author_name) fallbackNames[m.user_id] = m.author_name; });
  const names = {};
  (namesR || []).forEach(x => { if (x && x.id && x.name) names[x.id] = x.name; });
  for (const k in fallbackNames) if (!names[k]) names[k] = fallbackNames[k];

  S.media = media; S.trash = trash;
  S.names = names;
  S.favs = new Set(((favR && favR.data) || []).map(x => x.media_id));
  S.rx = {};
  ((rxR && rxR.data) || []).forEach(x => { (S.rx[x.media_id] || (S.rx[x.media_id] = [])).push(x); });
  S.commentCounts = {};
  ((cmR && cmR.data) || []).forEach(x => { S.commentCounts[x.media_id] = (S.commentCounts[x.media_id] || 0) + 1; });
  S.bios = {}; S.avImg = {}; S.avPath = {};
  profs.forEach(p => { S.bios[p.id] = p.bio || ""; if (p.avatar_path) { S.avPath[p.id] = p.avatar_path; const u = sg.pick(p.avatar_path); if (u) S.avImg[p.id] = u; } });
  if (S.user && !S.names[uid]) S.names[uid] = myName();

  // Avisos
  if (gone.length) {
    S.missingCleanIds = mineGone.map(m => m.id);
    showNotice(`${ico("info")}<span><b>${gone.length} ${gone.length === 1 ? "recuerdo" : "recuerdos"} sin archivo</b> ${gone.length === 1 ? "fue ocultado" : "fueron ocultados"} porque su archivo ya no está en el almacenamiento.${mineGone.length ? ` Puedes borrar ${mineGone.length === 1 ? "ese registro tuyo" : `esos ${mineGone.length} registros tuyos`}.` : ""}</span>${mineGone.length ? `<button class="btn small ghost" data-action="clean-missing" type="button">${ico("trash")}Borrar los míos</button>` : ""}<button class="close" data-action="notice-close" type="button" aria-label="Cerrar aviso">${ico("x")}</button>`);
  } else if (!S.hasTrash && !S.schemaNoticeShown) {
    S.schemaNoticeShown = true;
    showNotice(`${ico("info")}<span><b>Base de datos antigua:</b> la papelera, las descripciones y otras mejoras no están disponibles. Ejecuta <code>schema.sql</code> en el SQL Editor de Supabase.</span><button class="close" data-action="notice-close" type="button" aria-label="Cerrar aviso">${ico("x")}</button>`);
  } else if (initial) {
    hideNotice();
  }

  S.loading = false; S.ready = true; S.lastLoad = Date.now();

  // Visor abierto: actualizar la instantánea de la lista sin cerrarlo
  if (S.lbOpen) {
    S.lbList = S.lbList.map(x => S.media.find(y => y.id === x.id) || x);
    if (!S.media.some(x => x.id === S.lbId)) {
      closeLb();
      toast("Ese recuerdo ya no está disponible.", "info");
    }
  }

  renderAll({ preserve: true });
  if (S.lbOpen) refreshLbPanel();
  setTimeout(handleHash, 0);

  purgeOld();
  setTimeout(backfill, 1200);
}

/* Purga automática de la papelera (más de 7 días) */
async function purgeOld() {
  if (!S.hasTrash || S.purged || !S.user) return;
  S.purged = true;
  try {
    let paths = [];
    const r = await db.rpc("purge_my_trash", { days: 7 });
    if (!r.error && Array.isArray(r.data)) {
      paths = r.data.map(x => x && (x.media_path || x.path)).filter(Boolean);
    } else if (r.error) {
      // Respaldo en el cliente si la función RPC no existe
      const cut = new Date(Date.now() - 7 * 864e5).toISOString();
      const q = await db.from("media").select("id,path").eq("user_id", S.user.id).lt("deleted_at", cut);
      const rows = (q && q.data) || [];
      if (rows.length) {
        await db.from("media").delete().in("id", rows.map(x => x.id));
        paths = rows.map(x => x.path).filter(Boolean);
      }
    }
    if (paths.length) {
      const files = paths.flatMap(p => [p, thumbPath(p)]);
      for (let i = 0; i < files.length; i += 100) {
        await db.storage.from(BUCKET).remove(files.slice(i, i + 100));
      }
    }
  } catch {}
}

/* --------------------------------------------------------------------------
   Miniaturas y reducción de imágenes
   -------------------------------------------------------------------------- */
function drawThumb(src, w, h) {
  const k = Math.min(1, 480 / Math.max(w || 1, h || 1));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round((w || 1) * k)); c.height = Math.max(1, Math.round((h || 1) * k));
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, "image/jpeg", .72));
}
async function makeThumb(src, kind) {
  try {
    if (kind === "image") {
      const bm = await createImageBitmap(src, { imageOrientation: "from-image" });
      const blob = await drawThumb(bm, bm.width, bm.height);
      const out = { blob, width: bm.width, height: bm.height };
      if (bm.close) bm.close();
      return out;
    }
    return await new Promise(res => {
      const v = document.createElement("video");
      const url = typeof src === "string" ? src : URL.createObjectURL(src);
      v.muted = true; v.playsInline = true; v.preload = "auto"; v.crossOrigin = "anonymous";
      let finished = false;
      const done = out => {
        if (finished) return; finished = true;
        clearTimeout(t);
        if (typeof src !== "string") URL.revokeObjectURL(url);
        v.removeAttribute("src"); try { v.load(); } catch {}
        res(out);
      };
      const t = setTimeout(() => done(null), 6000);
      v.onloadedmetadata = () => { try { v.currentTime = Math.min(1, (v.duration || 1) * .1); } catch { done(null); } };
      v.onseeked = async () => {
        if (!v.videoWidth) return done(null);
        const blob = await drawThumb(v, v.videoWidth, v.videoHeight).catch(() => null);
        done({ blob, width: v.videoWidth, height: v.videoHeight });
      };
      v.onerror = () => done(null);
      v.src = url;
    });
  } catch { return null; }
}
async function shrink(f) {
  if (!f.type.startsWith("image/") || f.type === "image/gif" || f.type === "image/svg+xml" || f.size < 350 * 1024) return f;
  try {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    if (bmp.close) bmp.close();
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.84));
    if (!blob || blob.size >= f.size) return f;
    const base = (f.name || "foto").replace(/\.[^.]+$/, "");
    return new File([blob], base + ".jpg", { type: "image/jpeg" });
  } catch { return f; }
}

/* Rellena miniaturas que falten en recuerdos propios (en segundo plano) */
let bfRunning = false, bfRounds = 0;
async function backfill() {
  if (bfRunning || !S.user || (navigator.connection && navigator.connection.saveData) || bfRounds >= 12) return;
  const todo = S.media.filter(m => !m.turl && m.url && m.user_id === S.user.id).slice(0, 20);
  if (!todo.length) return;
  bfRunning = true; bfRounds++;
  let fail = {};
  try { fail = JSON.parse(localStorage.getItem("bffail2") || "{}"); } catch {}
  const now = Date.now();
  const queue = todo.filter(m => !(fail[m.path] && now - fail[m.path] < 864e5));
  let i = 0, okn = 0;
  const work = async () => {
    while (i < queue.length) {
      const m = queue[i++];
      try {
        let src = m.url;
        if (m.kind !== "video") { const resp = await fetch(m.url); if (!resp.ok) throw 0; src = await resp.blob(); }
        const tb = await makeThumb(src, m.kind);
        if (!tb || !tb.blob) throw 0;
        const { error } = await db.storage.from(BUCKET).upload(thumbPath(m.path), tb.blob, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (error && !/exist|duplicate/i.test(String(error.message || ""))) throw 0;
        delete urlc[thumbPath(m.path)]; okn++;
      } catch { fail[m.path] = Date.now(); }
    }
  };
  await Promise.all([work(), work()]);
  try { localStorage.setItem("bffail2", JSON.stringify(fail)); localStorage.setItem("urlc", JSON.stringify(urlc)); } catch {}
  bfRunning = false;
  if (okn) { S.lastLoad = 0; await loadData(false); setTimeout(backfill, 1500); }
}

/* --------------------------------------------------------------------------
   Cálculos y ayudas de render
   -------------------------------------------------------------------------- */
const lazyIO = new IntersectionObserver(es => es.forEach(en => {
  if (en.isIntersecting) { const el = en.target; el.preload = "metadata"; el.src = el.dataset.src; lazyIO.unobserve(el); }
}), { rootMargin: "900px" });

function countAlbum(id) { let n = 0; for (const m of S.media) if (m.album_id === id) n++; return n; }
function countUserMedia(uid) { let n = 0; for (const m of S.media) if (m.user_id === uid) n++; return n; }
function countUserAlbums(uid) { let n = 0; for (const a of S.albums) if (a.user_id === uid) n++; return n; }
function favCount() { let n = 0; for (const m of S.media) if (S.favs.has(m.id)) n++; return n; }
function rxCount(m) { return (S.rx[m.id] || []).length; }
function topEmoji(m) {
  const l = S.rx[m.id] || []; if (!l.length) return null;
  const c = {}; let best = l[0].emoji, bn = 0;
  l.forEach(x => { c[x.emoji] = (c[x.emoji] || 0) + 1; if (c[x.emoji] > bn) { bn = c[x.emoji]; best = x.emoji; } });
  return best;
}
function mediaScore(m) {
  return rxCount(m) * 2 + (S.commentCounts[m.id] || 0) * 2 + (S.favs.has(m.id) ? 1 : 0);
}
function daysLeft(iso) {
  const t = new Date(iso || 0).getTime(); if (!isFinite(t)) return 0;
  return Math.max(0, Math.ceil((t + 7 * 864e5 - Date.now()) / 864e5));
}
function findMediaById(id) {
  return S.media.find(x => x.id === id) || S.trash.find(x => x.id === id) || null;
}
function userRxCount(uid) {
  let n = 0; for (const m of S.media) if (m.user_id === uid) n += rxCount(m); return n;
}
function userCmCount(uid) {
  let n = 0; for (const m of S.media) if (m.user_id === uid) n += (S.commentCounts[m.id] || 0); return n;
}
function seenStories() {
  try { const a = JSON.parse(localStorage.getItem("historiasVistas") || "[]"); return new Set(Array.isArray(a) ? a : []); } catch { return new Set(); }
}
function markStorySeen(id) {
  if (!id) return;
  const s = seenStories(); if (s.has(id)) return;
  s.add(id);
  try { localStorage.setItem("historiasVistas", JSON.stringify(Array.from(s).slice(-900))); } catch {}
}
function storyGroups() {
  const map = new Map();
  for (const m of S.media) {
    if (!m || !m.user_id) continue;
    if (!map.has(m.user_id)) map.set(m.user_id, []);
    map.get(m.user_id).push(m);
  }
  const me = S.user && S.user.id, seen = seenStories(), groups = [];
  map.forEach((items, uid) => {
    items.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
    const latest = new Date(items[items.length - 1].created_at || 0).getTime() || 0;
    groups.push({ uid, media: items, latest, seen: items.every(m => seen.has(m.id)) });
  });
  groups.sort((a, b) => (a.uid === me ? -1 : 0) - (b.uid === me ? -1 : 0) || b.latest - a.latest);
  return groups;
}
function spotlightList() {
  return S.media.map(m => ({ m, score: mediaScore(m) })).filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || new Date(b.m.created_at || 0) - new Date(a.m.created_at || 0))
    .slice(0, 6).map(x => x.m);
}
function tileCountersHTML(m) {
  const rn = rxCount(m), cn = S.commentCounts[m.id] || 0, top = topEmoji(m);
  let h = "";
  if (rn) h += `<span class="tile-cnt">${top ? esc(top) : ico("heart")} ${rn}</span>`;
  if (cn) h += `<span class="tile-cnt">${ico("comment")} ${cn}</span>`;
  return h;
}

/* --------------------------------------------------------------------------
   Barra lateral, menús y títulos
   -------------------------------------------------------------------------- */
function renderUserBits() {
  const u = S.user; if (!u) return;
  const me = u.id, n = myName(), bio = (S.bios[me] || "").trim(), bioTxt = bio || "Añade una bio";
  const av = avatar(me, n);
  const set = (sel, html) => { const el = $(sel); if (el) el.innerHTML = html; };
  set("#sideAvBtn", av); set("#topAvatar", av); set("#dAv", av);
  const tx = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt; };
  tx("#sideUserName", n); tx("#sideUserBio", bioTxt); tx("#topName", n);
  tx("#dHello", "Hola, " + n); tx("#dBio", bioTxt);
  const dOrig = $("#dOrig"); if (dOrig) dOrig.checked = S.orig;
}
function renderSideNav() {
  const me = S.user && S.user.id;
  const items = [
    { nav: "inicio", label: "Inicio", icon: "layers", count: S.media.length },
    { nav: "fav", label: "Favoritas", icon: "star", count: favCount() },
    { nav: "albums", label: "Álbumes", icon: "folder", count: S.albums.length },
    { nav: "profile", label: "Mi perfil", icon: "user" },
    { nav: "trash", label: "Papelera", icon: "trash", count: S.trash.length }
  ];
  $("#sideNav").innerHTML = items.map(it => {
    const on = it.nav === "profile" ? (S.nav === "profile" && S.profileId === me) : (it.nav === "albums" ? (S.nav === "albums" || S.nav === "album") : S.nav === it.nav);
    return `<button class="nav-item${on ? " on" : ""}" data-nav="${it.nav}" type="button">${ico(it.icon)}${it.label}${it.count != null ? `<span class="count">${it.count}</span>` : ""}</button>`;
  }).join("");
}
function renderAlbumQuick() {
  const box = $("#sideAlbumList");
  if (!S.albums.length) { box.innerHTML = `<span class="aq-empty">Aún no hay álbumes</span>`; return; }
  box.innerHTML = S.albums.map(a => `<button class="aq-item${S.nav === "album" && S.albumId === a.id ? " on" : ""}" data-album-quick="${esc(a.id)}" type="button" title="${esc(a.name)}">${ico("folder")}<span class="nm">${esc(a.name)}</span><span class="n">${countAlbum(a.id)}</span></button>`).join("");
}
function renderDrawerState() {
  $$("#drawer [data-nav]").forEach(b => {
    const k = b.dataset.nav;
    const on = k === "albums" ? (S.nav === "albums" || S.nav === "album") : k === "profile" ? (S.nav === "profile") : S.nav === k;
    b.classList.toggle("on", on);
  });
}
function renderBottomNav() {
  $$("#bottomNav [data-nav]").forEach(b => {
    const k = b.dataset.nav;
    const on = k === "albums" ? (S.nav === "albums" || S.nav === "album") : k === "profile" ? (S.nav === "profile") : S.nav === k;
    b.classList.toggle("on", on);
  });
}
function renderTopTitle() {
  const t = $("#topTitle"); if (!t) return;
  let txt = "Inicio";
  if (S.nav === "albums") txt = "Álbumes";
  else if (S.nav === "fav") txt = "Favoritas";
  else if (S.nav === "trash") txt = "Papelera";
  else if (S.nav === "album") { const a = S.albums.find(x => x.id === S.albumId); txt = a ? a.name : "Álbum"; }
  else if (S.nav === "profile") txt = S.profileId === (S.user && S.user.id) ? "Mi perfil" : nameOfUser(S.profileId);
  t.textContent = txt;
}
function renderChrome() {
  renderUserBits(); renderSideNav(); renderAlbumQuick(); renderDrawerState(); renderBottomNav(); renderTopTitle();
}

/* --------------------------------------------------------------------------
   Portada (Inicio)
   -------------------------------------------------------------------------- */
function renderHero() {
  const total = S.media.length;
  const nImg = S.media.reduce((n, m) => n + (m.kind === "image" ? 1 : 0), 0);
  const nVid = total - nImg;
  $("#heroStats").innerHTML =
    `<div class="hstat"><b>${total}</b><span>Recuerdos</span></div>` +
    `<div class="hstat"><b>${nImg}</b><span>Fotos</span></div>` +
    `<div class="hstat"><b>${nVid}</b><span>Videos</span></div>` +
    `<div class="hstat"><b>${S.albums.length}</b><span>Álbumes</span></div>`;
  let totalRx = 0, totalCm = 0;
  for (const m of S.media) { totalRx += rxCount(m); totalCm += (S.commentCounts[m.id] || 0); }
  const people = new Set(S.media.map(m => m.user_id).filter(Boolean)).size, favs = favCount();
  let soc = "";
  if (totalRx) soc += `<span class="pill-stat">${ico("heart")} ${totalRx} ${totalRx === 1 ? "reacción" : "reacciones"}</span>`;
  if (totalCm) soc += `<span class="pill-stat">${ico("comment")} ${totalCm} ${totalCm === 1 ? "comentario" : "comentarios"}</span>`;
  if (favs) soc += `<span class="pill-stat">${ico("star")} ${favs} ${favs === 1 ? "favorita" : "favoritas"}</span>`;
  if (people) soc += `<span class="pill-stat">${ico("users")} ${people} ${people === 1 ? "persona" : "personas"}</span>`;
  if (!soc) soc = `<span class="hs-empty">${ico("sparkles")}${total ? "Aún no hay reacciones ni comentarios. ¡Sé quien rompa el hielo!" : "Cuando subas recuerdos, aquí verás la actividad de la galería."}</span>`;
  const hsEl = $("#heroSocial"); if (hsEl) hsEl.innerHTML = soc;
  const picks = [];
  for (const m of S.media) {
    const u = m.turl || (m.kind === "image" ? m.url : "");
    if (u) picks.push({ m, u });
    if (picks.length >= 5) break;
  }
  const mos = $("#heroMosaic");
  if (picks.length) {
    mos.innerHTML = picks.map(p => `<button type="button" class="hm" data-hm="${esc(p.m.id)}" title="${esc(capL(p.m))}" aria-label="Abrir ${esc(capL(p.m))}" style="padding:0;cursor:pointer"><img src="${esc(p.u)}" alt="" loading="lazy"></button>`).join("");
    $("#heroBg").style.backgroundImage = `url("${picks[0].u}")`;
  } else {
    mos.innerHTML = ["camera", "image", "heart", "video", "sparkles"].map(ic => `<div class="hm ph">${ico(ic)}</div>`).join("");
    $("#heroBg").style.backgroundImage = "none";
  }
}

function renderStoriesTray() {
  const sec = $("#storiesSec"), tray = $("#storiesTray");
  if (!sec || !tray) return;
  if (S.nav !== "inicio" || !S.media.length) { sec.classList.add("hide"); tray.innerHTML = ""; return; }
  const groups = storyGroups();
  if (!groups.length) { sec.classList.add("hide"); tray.innerHTML = ""; return; }
  const me = S.user && S.user.id;
  tray.innerHTML = groups.map(g => {
    const own = g.uid === me, n = nameOfUser(g.uid), k = g.media.length;
    return `<button class="st-card${g.seen ? " seen" : ""}${own ? " own" : ""}" data-story="${esc(g.uid)}" type="button" aria-label="${own ? "Ver tus historias" : "Ver historias de " + esc(n)}">
      <span class="st-ring">${avatar(g.uid, n)}<span class="st-n">${k}</span></span>
      <b>${own ? "Tus historias" : esc(n)}</b>
      <small>${g.seen ? "Vistas" : (own ? "Toca para ver" : "Nuevo")}</small>
    </button>`;
  }).join("");
  sec.classList.remove("hide");
}

function renderSpotlight() {
  const sec = $("#spotlightSec"), rail = $("#spotRail");
  if (!sec || !rail) return;
  SPOT = S.nav === "inicio" ? spotlightList() : [];
  if (!SPOT.length) { sec.classList.add("hide"); rail.innerHTML = ""; return; }
  rail.innerHTML = SPOT.map((m, i) => {
    const u = m.turl || (m.kind === "image" ? m.url : ""), name = nameOf(m);
    return `<button class="spot-card" data-spot="${esc(m.id)}" type="button" aria-label="Abrir ${esc(capL(m))}">
      ${u ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async">` : ""}
      <span class="spot-shade"></span>
      <span class="spot-rank">#${i + 1} · ${ico("heart")} ${rxCount(m)}</span>
      ${m.kind === "video" ? `<span class="tile-badge spot-kind">${ico("play", "f")}Video</span>` : ""}
      <span class="spot-info">
        <span class="spot-cap">${esc(capL(m))}</span>
        <span class="spot-meta">
          <span class="who">${avatar(m.user_id, name, "xs")}<b>${esc(name)}</b></span>
          <span class="spot-cnt">${tileCountersHTML(m)}</span>
        </span>
      </span>
    </button>`;
  }).join("");
  sec.classList.remove("hide");
}

/* --------------------------------------------------------------------------
   Cabeceras de página (vistas que no son Inicio)
   -------------------------------------------------------------------------- */
function pageHeadHTML() {
  const nav = S.nav, me = S.user && S.user.id;
  if (nav === "albums") {
    return `<div class="ph-top"><div>
      <span class="eyebrow">${ico("folder")} Colecciones</span>
      <h1>Álbumes</h1>
      <p class="sub">Organiza tus recuerdos por viajes, personas o momentos. Cada persona edita sus propios álbumes; todos pueden verlos y disfrutar de ellos.</p>
    </div><div class="ph-actions"><button class="btn" data-action="new-album" type="button">${ico("folder-plus")}Nuevo álbum</button></div></div>`;
  }
  if (nav === "fav") {
    const n = favCount();
    return `<span class="eyebrow">${ico("star")} Tu selección</span>
      <h1>Favoritas</h1>
      <p class="sub">Los recuerdos que marcaste con una estrella. Esta lista es privada: solo tú puedes verla.</p>
      <div class="profile-stats"><span class="pill-stat">${ico("star")} ${n} ${n === 1 ? "recuerdo guardado" : "recuerdos guardados"}</span></div>`;
  }
  if (nav === "trash") {
    const n = S.trash.length;
    return `<div class="ph-top"><div>
      <span class="eyebrow">${ico("trash")} Se vacía sola a los 7 días</span>
      <h1>Papelera</h1>
      <p class="sub">Los recuerdos que borras se guardan aquí durante 7 días. Puedes restaurarlos cuando quieras o eliminarlos para siempre.</p>
    </div>${n ? `<div class="ph-actions"><button class="btn ghost" data-action="select-mode" type="button">${ico("select")}Seleccionar</button><button class="btn danger ghost" data-action="empty-trash" type="button">${ico("trash")}Vaciar papelera</button></div>` : ""}</div>
    <div class="profile-stats"><span class="pill-stat">${ico("trash")} ${n} ${n === 1 ? "recuerdo" : "recuerdos"}</span><span class="pill-stat">${ico("clock")} Se borran automáticamente a los 7 días</span></div>`;
  }
  if (nav === "album") {
    const a = S.albums.find(x => x.id === S.albumId); if (!a) return "";
    const mine = a.user_id === me, n = countAlbum(a.id);
    return `<button class="back-link" data-nav="albums" type="button">${ico("prev")}Todos los álbumes</button>
      <div class="ph-top"><div>
        <span class="eyebrow">${ico("folder")} Álbum</span>
        <h1>${esc(a.name)}</h1>
        <p class="sub">${esc((a.description || "").trim() || (mine ? "Sin descripción. Edita el álbum para añadir una y recordar de qué trata." : "Sin descripción."))}</p>
        <div class="profile-stats">
          <span class="pill-stat">${ico("image")} ${n} ${n === 1 ? "recuerdo" : "recuerdos"}</span>
          <span class="pill-stat">${ico("user")} Creado por ${esc(nameOfUser(a.user_id))}</span>
          ${a.created_at ? `<span class="pill-stat">${ico("clock")} ${esc(fmtLong(a.created_at))}</span>` : ""}
        </div>
      </div>${mine ? `<div class="ph-actions">
        <button class="btn" data-action="upload-here" type="button">${ico("upload")}Subir aquí</button>
        <button class="btn ghost" data-action="edit-album" type="button">${ico("edit")}Editar</button>
        <button class="btn danger ghost" data-action="delete-album" type="button">${ico("trash")}Borrar</button>
      </div>` : ""}</div>`;
  }
  if (nav === "profile") {
    const uid = S.profileId || me, mine = uid === me;
    const n = nameOfUser(uid), bio = (S.bios[uid] || "").trim();
    const nm = countUserMedia(uid), na = countUserAlbums(uid), nRx = userRxCount(uid), nCm = userCmCount(uid);
    return `${mine ? "" : `<button class="back-link" data-nav="inicio" type="button">${ico("prev")}Volver al inicio</button>`}
      <div class="profile-head">
        ${avatar(uid, n, "xl")}
        <div class="info">
          <span class="eyebrow">${ico("user")} ${mine ? "Tu perfil" : "Perfil"}</span>
          <h1>${esc(n)}</h1>
          <p class="bio">${esc(bio || (mine ? "Aún no tienes biografía. Cuéntale a los demás algo sobre ti." : "Sin biografía todavía."))}</p>
          <div class="profile-stats">
            <span class="pill-stat">${ico("image")} ${nm} ${nm === 1 ? "recuerdo" : "recuerdos"}</span>
            <span class="pill-stat">${ico("folder")} ${na} ${na === 1 ? "álbum" : "álbumes"}</span>
            <span class="pill-stat">${ico("heart")} ${nRx} ${nRx === 1 ? "reacción recibida" : "reacciones recibidas"}</span>
            <span class="pill-stat">${ico("comment")} ${nCm} ${nCm === 1 ? "comentario recibido" : "comentarios recibidos"}</span>
            ${mine ? `<span class="pill-stat">${ico("star")} ${favCount()} favoritas</span>` : ""}
          </div>
        </div>
        ${mine ? `<div class="ph-actions" style="margin-top:0"><button class="btn" data-action="edit-profile" type="button">${ico("edit")}Editar perfil</button></div>` : ""}
      </div>`;
  }
  return "";
}

/* --------------------------------------------------------------------------
   Vista de álbumes
   -------------------------------------------------------------------------- */
function albumCoverHTML(a) {
  const items = S.media.filter(m => m.album_id === a.id).map(m => m.turl || (m.kind === "image" ? m.url : "")).filter(Boolean).slice(0, 4);
  if (!items.length) return `<span class="album-mosaic"><span class="am-ph" style="grid-column:1/-1;grid-row:1/-1">${ico("folder")}</span></span>`;
  return `<span class="album-mosaic">${items.map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join("")}</span>`;
}
function renderAlbumsView() {
  const me = S.user && S.user.id;
  const list = S.albums.slice().sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  const newCard = `<button class="album-new" data-action="new-album" type="button">${ico("folder-plus")}Crear álbum</button>`;
  const cards = list.map(a => {
    const mine = a.user_id === me, n = countAlbum(a.id), desc = (a.description || "").trim();
    return `<article class="album-card">
      <button class="album-cover" data-album-open="${esc(a.id)}" type="button" aria-label="Abrir álbum ${esc(a.name)}">
        ${albumCoverHTML(a)}<span class="album-count">${n} ${n === 1 ? "recuerdo" : "recuerdos"}</span>
      </button>
      <div class="album-info">
        <div class="txt"><h3>${esc(a.name)}</h3><p>${esc(desc || (mine ? "Álbum tuyo · sin descripción" : "Por " + nameOfUser(a.user_id)))}</p></div>
        ${mine ? `<div class="album-tools">
          <button class="ib sm" data-album-edit="${esc(a.id)}" type="button" title="Editar álbum" aria-label="Editar álbum">${ico("edit")}</button>
          <button class="ib sm" data-album-del="${esc(a.id)}" type="button" title="Borrar álbum" aria-label="Borrar álbum">${ico("trash")}</button>
        </div>` : ""}
      </div></article>`;
  }).join("");
  const note = list.length ? "" : `<p class="sub" style="grid-column:1/-1;color:var(--soft);text-align:center;padding:.4rem 0 1rem">Aún no hay álbumes. Pulsa «Crear álbum» para organizar tus recuerdos por temas, viajes o personas.</p>`;
  $("#albumsGrid").innerHTML = newCard + cards + note;
}

/* --------------------------------------------------------------------------
   Filtros, orden y lista de recuerdos
   -------------------------------------------------------------------------- */
function buildList() {
  const base = S.nav === "trash" ? S.trash : S.media;
  const tokens = norm(S.search.trim()).split(/\s+/).filter(Boolean);
  let list = base.filter(m => {
    if (S.nav === "fav" && !S.favs.has(m.id)) return false;
    if (S.nav === "album" && m.album_id !== S.albumId) return false;
    if (S.nav === "profile" && m.user_id !== S.profileId) return false;
    return true;
  });
  if (S.kind !== "all" && S.nav !== "trash") list = list.filter(m => m.kind === S.kind);
  if (tokens.length) {
    list = list.filter(m => {
      const alb = m.album_id ? S.albums.find(a => a.id === m.album_id) : null;
      const hay = norm([capOf(m), nameOf(m), alb ? alb.name : ""].join(" "));
      return tokens.every(t => hay.includes(t));
    });
  }
  const byRecent = (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0);
  const sorters = {
    recent: byRecent,
    oldest: (a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0),
    reactions: (a, b) => rxCount(b) - rxCount(a) || byRecent(a, b),
    comments: (a, b) => (S.commentCounts[b.id] || 0) - (S.commentCounts[a.id] || 0) || byRecent(a, b),
    popular: (a, b) => mediaScore(b) - mediaScore(a) || byRecent(a, b),
    random: (a, b) => hashCode(a.id) - hashCode(b.id)
  };
  return list.slice().sort(sorters[S.sort] || byRecent);
}
function syncFilterUI() {
  $$("#kindSeg [data-kind]").forEach(b => b.classList.toggle("on", b.dataset.kind === S.kind));
  const sel = $("#sortSel"); if (sel && sel.value !== S.sort) sel.value = S.sort;
  const si = $("#searchInput");
  if (si && document.activeElement !== si && si.value !== S.search) si.value = S.search;
  const sc = $("#searchClear"); if (sc) sc.classList.toggle("hide", !S.search);
  updateViewButtons();
}
function updateViewButtons() {
  const vb = $("#viewBtn"), dn = $("#densityBtn"); if (!vb || !dn) return;
  if (S.view === "time") { vb.innerHTML = `${ico("grid")}<span>Cuadrícula</span>`; vb.title = "Ver como cuadrícula"; vb.setAttribute("aria-label", "Ver como cuadrícula"); }
  else { vb.innerHTML = `${ico("clock")}<span>Línea de tiempo</span>`; vb.title = "Ver como línea de tiempo"; vb.setAttribute("aria-label", "Ver como línea de tiempo"); }
  dn.innerHTML = ico("grid");
  dn.classList.toggle("on", S.density === "compact");
  dn.title = S.density === "compact" ? "Cuadrícula cómoda" : "Cuadrícula compacta";
  dn.setAttribute("aria-label", dn.title);
}
function updateResultLine() {
  const line = $("#resultLine"); if (!line) return;
  const q = S.search.trim(), active = !!q || S.kind !== "all";
  if (S.nav === "albums" || S.nav === "trash" || !active) { line.classList.add("hide"); line.innerHTML = ""; return; }
  const parts = [];
  if (q) parts.push(`para «${esc(q)}»`);
  if (S.kind !== "all") parts.push(S.kind === "image" ? "solo fotos" : "solo videos");
  line.innerHTML = `<span><b>${S.list.length}</b> ${S.list.length === 1 ? "recuerdo" : "recuerdos"} ${parts.join(" · ")}</span><button class="btn ghost small" data-action="clear-filters" type="button">${ico("x")}Limpiar filtros</button>`;
  line.classList.remove("hide");
}
function tileFeat(i) { return S.nav !== "trash" && S.view === "grid" && S.density !== "compact" && (i === 0 || i % 9 === 0); }
function tileHTML(m, i) {
  const fav = S.favs.has(m.id), trash = S.nav === "trash", name = nameOf(m), cap = capOf(m);
  const feat = tileFeat(i);
  let mediaHtml;
  if (m.kind === "video") {
    mediaHtml = m.turl
      ? `<img src="${esc(m.turl)}" loading="${i < 8 ? "eager" : "lazy"}" decoding="async" onload="this.classList.add('ok')" alt="${esc(capL(m))}">`
      : `<video data-src="${esc(m.url)}#t=0.1" muted playsinline preload="metadata"></video>`;
  } else {
    mediaHtml = `<img src="${esc(m.turl || m.url)}" loading="${i < 8 ? "eager" : "lazy"}" decoding="async" onload="this.classList.add('ok')" alt="${esc(capL(m))}">`;
  }
  const dLeft = trash ? daysLeft(m.deleted_at) : 0;
  const sel = S.selectMode && S.selected.has(m.id);
  const top = `<div class="tile-top">
      ${m.kind === "video" ? `<span class="tile-badge">${ico("play", "f")}Video</span>` : ""}
      ${trash
        ? `<span class="tile-days${dLeft <= 2 ? " urgent" : ""}">${ico("clock")}${dLeft <= 0 ? "Se borra hoy" : dLeft === 1 ? "Queda 1 día" : `Quedan ${dLeft} días`}</span>`
        : `<button class="tile-fav${fav ? " on" : ""}" data-tile-fav type="button" aria-label="${fav ? "Quitar de favoritas" : "Añadir a favoritas"}" aria-pressed="${fav}" title="${fav ? "Quitar de favoritas" : "Añadir a favoritas"}">${ico("star")}</button>
      <button class="tile-dl" data-tile-dl type="button" title="Descargar" aria-label="Descargar">${ico("download")}</button>`}
    </div>`;
  const capTxt = trash ? (cap || "En papelera · " + relTime(m.deleted_at)) : cap;
  const bottom = `<div class="tile-bottom">
      <div class="tile-cap">${esc(capTxt)}</div>
      <div class="tile-foot">
        <button class="tile-author" data-tile-author type="button" title="Ver perfil de ${esc(name)}">${avatar(m.user_id, name, "xs")}<span class="nm">${esc(name)}</span></button>
        <div class="tile-counters">${tileCountersHTML(m)}</div>
      </div>
      ${trash ? `<div class="tile-trash-acts">
        <button class="btn small" data-tile-restore type="button">${ico("restore")}Restaurar</button>
        <button class="btn small danger ghost" data-tile-purge type="button">${ico("trash")}Eliminar</button>
      </div>` : ""}
    </div>`;
  return `<article class="tile${feat ? " feat" : ""}${sel ? " sel-on" : ""}" data-i="${i}" data-id="${esc(m.id)}" role="button" tabindex="0" aria-label="${esc(capL(m))}">
    <div class="tile-media">${mediaHtml}</div>
    <div class="tile-shade"></div>
    <span class="tile-check" aria-hidden="true">${ico("check")}</span>
    ${top}${bottom}
  </article>`;
}
function monthTotal(key) { let n = 0; for (const m of S.list) if (monthKey(m.created_at) === key) n++; return n; }
function drawTiles(upTo) {
  const grid = $("#grid");
  const to = Math.min(upTo, S.list.length);
  if (to <= S.drawn) return;
  let html = "";
  for (let i = S.drawn; i < to; i++) {
    const m = S.list[i];
    if (S.view === "time") {
      const key = monthKey(m.created_at);
      if (key !== S.lastMonth) {
        S.lastMonth = key;
        const n = monthTotal(key);
        html += `<div class="month-head"><h3>${esc(monthLabel(m.created_at))}</h3><span>${n} ${n === 1 ? "recuerdo" : "recuerdos"}</span></div>`;
      }
    }
    html += tileHTML(m, i);
  }
  grid.insertAdjacentHTML("beforeend", html);
  S.drawn = to;
  if (S.selectMode) paintSelection();
  $$("video[data-src]:not([data-obs])", grid).forEach(v => { v.dataset.obs = "1"; lazyIO.observe(v); });
}
function appendNextPage() {
  if (S.drawn >= S.list.length) return false;
  S.shown = Math.min(S.list.length, Math.max(S.shown, PAGE) + PAGE);
  drawTiles(S.shown);
  S.shown = S.drawn;
  return true;
}
function maybeMore() {
  if (!S.user || S.nav === "albums" || S.drawn >= S.list.length) return;
  const sentinel = $("#sentinel"); if (!sentinel) return;
  let guard = 0;
  while (S.drawn < S.list.length && guard++ < 12) {
    const r = sentinel.getBoundingClientRect();
    if (r.top > window.innerHeight + 900) break;
    if (!appendNextPage()) break;
  }
}
function showLoadingMore(on) { show("#loadingMore", !!on); }
function renderEmpty() {
  const hasFilters = !!S.search.trim() || (S.kind !== "all" && S.nav !== "trash");
  let ic = "image", title = "Todavía no hay recuerdos aquí", text = "¡Sube el primero y empieza la colección!", act = "upload", label = "Subir recuerdos", actIcon = "upload";
  if (hasFilters) {
    ic = "search"; title = "Sin resultados"; text = "No encontramos recuerdos con esos filtros. Prueba con otras palabras o quítalos."; act = "clear"; label = "Limpiar filtros"; actIcon = "x";
  } else if (S.nav === "fav") {
    ic = "star"; title = "Aún no tienes favoritas"; text = "Toca la estrella de cualquier recuerdo que te guste y aparecerá aquí. Solo tú ves esta lista."; act = "inicio"; label = "Explorar recuerdos"; actIcon = "layers";
  } else if (S.nav === "album") {
    const a = S.albums.find(x => x.id === S.albumId), mine = !!(a && a.user_id === S.user.id);
    ic = "folder"; title = "Este álbum está vacío"; text = mine ? "Sube fotos o videos directamente a este álbum y empieza a llenarlo de recuerdos." : "Quien creó este álbum todavía no ha añadido recuerdos.";
    if (mine) { act = "upload-here"; label = "Subir aquí"; actIcon = "upload"; } else { act = "inicio"; label = "Ver todos los recuerdos"; actIcon = "layers"; }
  } else if (S.nav === "trash") {
    ic = "trash"; title = "La papelera está vacía"; text = "Los recuerdos que borres se guardarán aquí durante 7 días por si te arrepientes."; act = "inicio"; label = "Volver al inicio"; actIcon = "layers";
  } else if (S.nav === "profile") {
    const mine = S.profileId === S.user.id;
    ic = "user"; title = mine ? "Aún no has subido recuerdos" : `${nameOfUser(S.profileId)} no tiene recuerdos aquí`;
    text = mine ? "Comparte tus primeras fotos o videos para que aparezcan en tu perfil." : "Cuando suba fotos o videos, los verás en esta sección.";
    if (mine) { act = "upload"; label = "Subir recuerdos"; actIcon = "upload"; } else { act = "inicio"; label = "Volver al inicio"; actIcon = "layers"; }
  } else if (S.nav === "inicio") {
    title = "Todavía no hay recuerdos"; text = "Sube tus primeras fotos o videos y empieza la colección compartida."; ic = "image"; act = "upload"; label = "Subir recuerdos"; actIcon = "upload";
  }
  $("#emptyIc").innerHTML = ico(ic);
  $("#emptyTitle").textContent = title;
  $("#emptyText").textContent = text;
  const b = $("#emptyAction");
  if (act) { b.dataset.act = act; b.innerHTML = ico(actIcon) + esc(label); b.classList.remove("hide"); }
  else { b.dataset.act = ""; b.classList.add("hide"); }
}
function renderList(opts = {}) {
  if (!S.user) return;
  const preserve = !!opts.preserve;
  const grid = $("#grid");
  syncFilterUI();
  if (S.nav === "albums") {
    S.list = []; grid.innerHTML = "";
    show("#grid", false); show("#empty", false); show("#resultLine", false); showLoadingMore(false);
    return;
  }
  show("#grid", true);
  S.list = buildList();
  if (S.selectMode) {
    pruneSelection();
    if (!S.list.length) exitSelectMode();
  }
  grid.classList.toggle("compact", S.density === "compact");
  grid.classList.toggle("selecting", S.selectMode);
  updateResultLine();
  if (!S.list.length) {
    S.shown = 0; S.drawn = 0; S.lastMonth = ""; grid.innerHTML = "";
    renderEmpty(); show("#empty", true); showLoadingMore(false);
    renderSelBar();
    return;
  }
  show("#empty", false);
  const keep = preserve && S.drawn > 0 ? Math.max(S.drawn, PAGE) : PAGE;
  S.shown = Math.min(S.list.length, keep);
  S.drawn = 0; S.lastMonth = ""; grid.innerHTML = "";
  drawTiles(S.shown);
  S.shown = S.drawn;
  showLoadingMore(false);
  if (S.selectMode) { paintSelection(); renderSelBar(); }
  requestAnimationFrame(maybeMore);
}
function renderAll(opts = {}) {
  if (!S.user) return;
  renderChrome();
  const nav = S.nav;
  show("#hero", nav === "inicio");
  if (nav === "inicio") { renderHero(); renderStoriesTray(); renderSpotlight(); }
  else { show("#storiesSec", false); show("#spotlightSec", false); }
  const ph = $("#pageHead");
  if (nav !== "inicio") { ph.innerHTML = pageHeadHTML(); show(ph, true); } else { ph.innerHTML = ""; show(ph, false); }
  show("#toolbar", nav === "inicio" || nav === "fav" || nav === "album" || nav === "profile");
  const isAlbums = nav === "albums";
  show("#albumsView", isAlbums);
  if (isAlbums) {
    if (S.selectMode) exitSelectMode();
    S.list = []; S.shown = 0; S.drawn = 0;
    $("#grid").innerHTML = "";
    renderAlbumsView(); syncFilterUI();
    show("#grid", false); show("#empty", false); show("#resultLine", false); showLoadingMore(false);
  } else {
    renderList(opts);
  }
  syncSelectBtn();
  renderSelBar();
}

/* --------------------------------------------------------------------------
   Selección múltiple y acciones en lote
   -------------------------------------------------------------------------- */
function syncSelectBtn() {
  const b = $("#selectBtn"); if (!b) return;
  const can = !!S.user && S.nav !== "albums";
  b.classList.toggle("hide", !can);
  b.classList.toggle("on", S.selectMode);
  b.setAttribute("aria-pressed", String(S.selectMode));
  b.innerHTML = ico("select");
  b.title = S.selectMode ? "Salir de selección (Esc)" : "Seleccionar varios (S)";
  b.setAttribute("aria-label", b.title);
}
function pruneSelection() {
  if (!S.selected.size) return;
  const ok = new Set(S.list.map(m => m.id));
  for (const id of Array.from(S.selected)) if (!ok.has(id)) S.selected.delete(id);
}
function paintSelection() {
  const grid = $("#grid"); if (!grid) return;
  $$(".tile", grid).forEach(t => {
    const on = !!S.selectMode && S.selected.has(t.dataset.id);
    t.classList.toggle("sel-on", on);
    if (S.selectMode) t.setAttribute("aria-selected", String(on)); else t.removeAttribute("aria-selected");
  });
}
function syncSelectUI() {
  const grid = $("#grid"); if (grid) grid.classList.toggle("selecting", S.selectMode);
  syncSelectBtn();
  paintSelection();
  renderSelBar();
}
function enterSelectMode() {
  if (!S.user) return;
  if (S.nav === "albums" || !S.list.length) { toast("No hay recuerdos para seleccionar aquí.", "info"); return; }
  if (S.lbOpen) closeLb();
  S.selectMode = true; S.selected.clear();
  syncSelectUI();
  toast("Toca los recuerdos que quieras seleccionar. Pulsa Esc para salir.", "info", 2600);
}
function exitSelectMode() {
  const was = S.selectMode;
  S.selectMode = false; S.selected.clear();
  const grid = $("#grid"); if (grid) grid.classList.remove("selecting");
  if (was && S.user) paintSelection();
  syncSelectBtn();
  renderSelBar();
}
function toggleSelectMode() { if (S.selectMode) exitSelectMode(); else enterSelectMode(); }
function toggleSelected(id) {
  if (!S.selectMode || !id) return;
  if (!S.list.some(m => m.id === id)) return;
  if (S.selected.has(id)) S.selected.delete(id); else S.selected.add(id);
  paintSelection();
  renderSelBar();
}
function selectAllVisible() {
  if (!S.selectMode) return;
  if (S.list.length && S.selected.size >= S.list.length) S.selected.clear();
  else S.list.forEach(m => S.selected.add(m.id));
  paintSelection();
  renderSelBar();
}
function renderSelBar() {
  const bar = $("#selBar"); if (!bar) return;
  if (!S.selectMode) { bar.classList.add("hide"); bar.innerHTML = ""; document.body.classList.remove("has-selbar"); return; }
  const items = Array.from(S.selected).map(findMediaById).filter(Boolean);
  const n = items.length, all = S.list.length > 0 && n >= S.list.length;
  const trash = S.nav === "trash";
  const mine = items.filter(m => S.user && m.user_id === S.user.id && (trash ? S.trash.some(x => x.id === m.id) : S.media.some(x => x.id === m.id)));
  const allFav = n > 0 && items.every(m => S.favs.has(m.id));
  const anyFav = items.some(m => S.favs.has(m.id));
  let acts = "";
  acts += `<button class="btn ghost small" data-sel="all" type="button">${ico(all ? "x" : "select")}${all ? "Quitar todo" : "Seleccionar todo"}</button>`;
  if (!trash && n) acts += `<button class="btn ghost small" data-sel="fav" type="button">${ico("star")}${allFav ? "Quitar favoritas" : (anyFav ? "Completar favoritas" : "Añadir a favoritas")}</button>`;
  if (!trash && mine.length) acts += `<button class="btn ghost small" data-sel="move" type="button">${ico("folder")}Mover a álbum</button>`;
  if (!trash && n) acts += `<button class="btn ghost small" data-sel="download" type="button">${ico("download")}Descargar</button>`;
  if (trash && n) {
    acts += `<button class="btn small" data-sel="restore" type="button">${ico("restore")}Restaurar</button>`;
    acts += `<button class="btn small danger ghost" data-sel="purge" type="button">${ico("trash")}Eliminar para siempre</button>`;
  }
  if (!trash && mine.length) acts += `<button class="btn small danger ghost" data-sel="trash" type="button">${ico("trash")}${S.hasTrash ? "Mover a papelera" : "Eliminar"}</button>`;
  bar.innerHTML = `<div class="sel-bar-in">
    <span class="sel-count"><b>${n}</b> ${n === 1 ? "seleccionado" : "seleccionados"}${n && mine.length < n && !trash ? ` <small>· ${mine.length} ${mine.length === 1 ? "tuyo" : "tuyos"}</small>` : ""}</span>
    <div class="sel-actions">${acts}</div>
    <button class="sel-close" data-sel="close" type="button" title="Salir de selección (Esc)" aria-label="Salir de selección">${ico("x")}</button>
  </div>`;
  bar.classList.remove("hide");
  bar.classList.toggle("has-sel", n > 0);
  document.body.classList.add("has-selbar");
}
async function bulkFav(items) {
  const allFav = items.every(m => S.favs.has(m.id));
  const targets = items.filter(m => allFav ? S.favs.has(m.id) : !S.favs.has(m.id));
  if (!targets.length) return;
  targets.forEach(m => { if (allFav) S.favs.delete(m.id); else S.favs.add(m.id); paintFav(m.id); });
  let fails = 0;
  for (const m of targets) {
    try {
      const r = allFav
        ? await db.from("favorites").delete().match({ media_id: m.id, user_id: S.user.id })
        : await db.from("favorites").insert({ media_id: m.id });
      if (r && r.error) throw r.error;
    } catch {
      fails++;
      if (allFav) S.favs.add(m.id); else S.favs.delete(m.id);
      paintFav(m.id);
    }
  }
  renderSelBar();
  if (S.nav === "fav" && allFav) { if (!S.lbOpen) renderAll({ preserve: true }); }
  if (S.nav === "inicio") { renderHero(); renderSpotlight(); }
  if (S.nav === "profile" && S.profileId === S.user.id) { const ph = $("#pageHead"); if (ph) ph.innerHTML = pageHeadHTML(); }
  toast(fails ? `No se pudieron actualizar ${fails} ${fails === 1 ? "favorito" : "favoritos"}.` : (allFav ? `${targets.length} ${targets.length === 1 ? "quitado" : "quitados"} de favoritas` : `${targets.length} ${targets.length === 1 ? "añadido" : "añadidos"} a favoritas`), fails ? "err" : "ok", 2600);
}
async function bulkMove(items) {
  const mine = items.filter(m => m && m.user_id === S.user.id && S.media.some(x => x.id === m.id));
  if (!mine.length) { toast("Solo puedes mover tus propios recuerdos.", "info"); return; }
  const albums = myAlbums();
  const opts = [{ label: "Sin álbum", value: "", icon: "folder" }].concat(albums.map(a => ({ label: a.name, value: a.id, icon: "folder" })));
  const choice = await showChoice({
    title: `Mover ${mine.length === 1 ? "recuerdo" : mine.length + " recuerdos"} a un álbum`, icon: "folder",
    message: albums.length ? "Elige el álbum de destino." : "Aún no tienes álbumes. Puedes crear uno desde la barra lateral.",
    options: opts
  });
  if (choice === null) return;
  let ok = 0, fails = 0;
  for (const m of mine) {
    const dest = choice || null;
    if ((m.album_id || null) === dest) continue;
    try {
      const r = await db.from("media").update({ album_id: dest }).eq("id", m.id);
      if (r && r.error) throw r.error;
      m.album_id = dest; ok++;
    } catch { fails++; }
  }
  if (ok) {
    const destName = choice ? ((S.albums.find(a => a.id === choice) || {}).name || "el álbum") : "Sin álbum";
    exitSelectMode();
    renderAll({ preserve: true });
    toast(`${ok} ${ok === 1 ? "recuerdo movido" : "recuerdos movidos"} a ${destName}`, "ok", 2800);
  } else if (!fails) toast("Ya estaban en ese álbum.", "info");
  if (fails) toast(`No se ${fails === 1 ? "pudo" : "pudieron"} mover ${fails} ${fails === 1 ? "recuerdo" : "recuerdos"}.`, "err");
}
async function bulkDownload(items) {
  if (!items.length) return;
  toast(`Descargando ${items.length} ${items.length === 1 ? "recuerdo" : "recuerdos"}…`, "info", 2200);
  for (let i = 0; i < items.length; i++) {
    await download(items[i]);
    if (i < items.length - 1) await new Promise(r => setTimeout(r, 320));
  }
}
async function bulkTrash(items) {
  const mine = items.filter(m => m && m.user_id === S.user.id && S.media.some(x => x.id === m.id));
  if (!mine.length) { toast("Solo puedes borrar tus propios recuerdos.", "info"); return; }
  const n = mine.length, wasTrash = S.hasTrash;
  const ok = wasTrash
    ? await showConfirm({ title: `¿Mover ${n === 1 ? "este recuerdo" : `estos ${n} recuerdos`} a la papelera?`, message: "Se guardarán 7 días en la papelera y podrás restaurarlos cuando quieras.", confirmText: "Mover a papelera", danger: true, icon: "trash" })
    : await showConfirm({ title: `¿Eliminar ${n === 1 ? "este recuerdo" : `estos ${n} recuerdos`} para siempre?`, message: "Se borrarán definitivamente junto con sus archivos. No se puede deshacer.", confirmText: "Eliminar", danger: true, icon: "trash" });
  if (!ok) return;
  let done = 0, fails = 0;
  const now = new Date().toISOString();
  for (const m of mine) {
    try {
      if (wasTrash) {
        const r = await db.from("media").update({ deleted_at: now }).eq("id", m.id);
        if (r && r.error) throw r.error;
        m.deleted_at = now;
        S.media = S.media.filter(x => x.id !== m.id);
        if (!S.trash.some(x => x.id === m.id)) S.trash.unshift(m);
      } else {
        const r = await db.from("media").delete().eq("id", m.id);
        if (r && r.error) throw r.error;
        try { await db.storage.from(BUCKET).remove([m.path, thumbPath(m.path)]); } catch {}
        removeMediaEverywhere(m.id);
      }
      done++;
    } catch { fails++; }
  }
  exitSelectMode();
  renderAll({ preserve: true });
  if (done) toast(wasTrash ? `${done} ${done === 1 ? "recuerdo movido" : "recuerdos movidos"} a la papelera` : `${done} ${done === 1 ? "recuerdo eliminado" : "recuerdos eliminados"}`, "ok");
  if (fails) toast(`No se ${fails === 1 ? "pudo" : "pudieron"} procesar ${fails} ${fails === 1 ? "recuerdo" : "recuerdos"}.`, "err");
}
async function bulkRestore(items) {
  const mine = items.filter(m => m && m.user_id === S.user.id && S.trash.some(x => x.id === m.id));
  if (!mine.length) return;
  let done = 0, fails = 0;
  for (const m of mine) {
    try {
      const r = await db.from("media").update({ deleted_at: null }).eq("id", m.id);
      if (r && r.error) throw r.error;
      m.deleted_at = null;
      S.trash = S.trash.filter(x => x.id !== m.id);
      if (!S.media.some(x => x.id === m.id)) S.media.unshift(m);
      done++;
    } catch { fails++; }
  }
  S.media.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  exitSelectMode();
  renderAll({ preserve: true });
  if (done) toast(`${done} ${done === 1 ? "recuerdo restaurado" : "recuerdos restaurados"}`, "ok");
  if (fails) toast(`No se ${fails === 1 ? "pudo" : "pudieron"} restaurar ${fails} ${fails === 1 ? "recuerdo" : "recuerdos"}.`, "err");
}
async function bulkPurge(items) {
  const mine = items.filter(m => m && m.user_id === S.user.id && S.trash.some(x => x.id === m.id));
  if (!mine.length) return;
  const n = mine.length;
  const ok = await showConfirm({ title: `¿Eliminar ${n === 1 ? "este recuerdo" : `estos ${n} recuerdos`} para siempre?`, message: "Se borrarán definitivamente junto con sus archivos. No se puede deshacer.", confirmText: "Eliminar para siempre", danger: true, icon: "trash" });
  if (!ok) return;
  let done = 0, fails = 0; const files = [];
  for (const m of mine) {
    try {
      const r = await db.from("media").delete().eq("id", m.id);
      if (r && r.error) throw r.error;
      files.push(m.path, thumbPath(m.path));
      removeMediaEverywhere(m.id);
      done++;
    } catch { fails++; }
  }
  const clean = files.filter(Boolean);
  for (let i = 0; i < clean.length; i += 100) { try { await db.storage.from(BUCKET).remove(clean.slice(i, i + 100)); } catch {} }
  exitSelectMode();
  renderAll({ preserve: true });
  if (done) toast(`${done} ${done === 1 ? "recuerdo eliminado" : "recuerdos eliminados"} para siempre`, "ok");
  if (fails) toast(`No se ${fails === 1 ? "pudo" : "pudieron"} eliminar ${fails} ${fails === 1 ? "recuerdo" : "recuerdos"}.`, "err");
}
async function runSelAction(act, btn) {
  if (act === "close") { exitSelectMode(); return; }
  if (act === "all") { selectAllVisible(); return; }
  const items = Array.from(S.selected).map(findMediaById).filter(Boolean);
  if (!items.length) { toast("Selecciona al menos un recuerdo.", "info"); return; }
  if (act === "fav") await bulkFav(items);
  else if (act === "move") await bulkMove(items);
  else if (act === "download") await bulkDownload(items);
  else if (act === "trash") await bulkTrash(items);
  else if (act === "restore") await bulkRestore(items);
  else if (act === "purge") await bulkPurge(items);
}

/* --------------------------------------------------------------------------
   Azar, historias, instalación y atajos
   -------------------------------------------------------------------------- */
function randomMediaList() {
  if (S.nav === "trash") return S.trash.slice();
  if (S.nav === "albums") return S.media.slice();
  return S.list && S.list.length ? S.list.slice() : S.media.slice();
}
function openRandom() {
  if (!S.user) return;
  const pool = randomMediaList();
  if (!pool.length) { toast("Todavía no hay recuerdos para sorprenderte. ¡Sube el primero!", "info"); return; }
  let i = Math.floor(Math.random() * pool.length);
  if (S.lbOpen) {
    const cur = S.lbId;
    if (pool.length > 1 && pool[i] && pool[i].id === cur) i = (i + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
    openLbAt(pool, i); return;
  }
  if (ST.open) closeStories(true);
  openLbAt(pool, i);
}
function randomLb() {
  if (!S.lbOpen) return;
  if (S.lbList.length < 2) { toast("No hay más recuerdos en esta lista.", "info"); return; }
  const cur = lbIndex();
  let j = cur, guard = 0;
  while (j === cur && guard++ < 40) j = Math.floor(Math.random() * S.lbList.length);
  if (j === cur) j = (cur + 1) % S.lbList.length;
  openLb(j);
}
function openSpotlight(id) {
  let i = SPOT.findIndex(m => m.id === id);
  if (i >= 0) { openLbAt(SPOT.slice(), i); return; }
  openLbById(id, S.media.slice());
}

/* Historias */
function stCurrent() { return ST.media[ST.i] || null; }
function paintStPause() {
  const b = $("#stPause"); if (!b) return;
  b.title = ST.paused ? "Reanudar" : "Pausar";
  b.setAttribute("aria-label", b.title);
  const use = b.querySelector("use"); if (use) use.setAttribute("href", ST.paused ? "#i-play" : "#i-pause");
}
function paintStMute() {
  const b = $("#stMute"); if (!b) return;
  b.title = ST.muted ? "Activar sonido" : "Silenciar";
  b.setAttribute("aria-label", b.title);
  const use = b.querySelector("use"); if (use) use.setAttribute("href", ST.muted ? "#i-volume-off" : "#i-volume");
}
function stRenderReact(m) {
  const box = $("#stReact"); if (!box || !m) return;
  const l = rxList(m.id);
  box.innerHTML = EMO.map(e => {
    const n = l.filter(x => x.emoji === e).length, mine = l.some(x => x.emoji === e && x.user_id === S.user.id);
    return `<button class="rxb${mine ? " on" : ""}" data-st-rx="${e}" type="button" aria-pressed="${mine}" title="${mine ? "Quitar reacción" : "Reaccionar con " + e}">${e}${n ? ` <small>${n}</small>` : ""}</button>`;
  }).join("");
}
async function stReact(emoji) {
  const m = stCurrent(); if (!m || !ST.open) return;
  await react(m, emoji);
  if (ST.open && stCurrent() === m) stRenderReact(m);
}
function openStories(uid) {
  if (!S.user || !uid) return;
  const groups = storyGroups();
  const g = groups.findIndex(x => x.uid === uid);
  if (g < 0) { toast("Esa persona aún no tiene historias.", "info"); return; }
  if (S.lbOpen) closeLb();
  ST.groups = groups; ST.g = g; ST.uid = uid; ST.media = groups[g].media.slice();
  const seen = seenStories();
  const firstUnseen = ST.media.findIndex(m => !seen.has(m.id));
  ST.i = firstUnseen >= 0 ? firstUnseen : 0;
  ST.open = true; ST.paused = false; ST.elapsed = 0; ST.lastTs = 0; ST.video = null;
  const root = $("#stories");
  if (root) { root.classList.add("on"); root.setAttribute("aria-hidden", "false"); try { root.focus({ preventScroll: true }); } catch {} }
  document.body.style.overflow = "hidden";
  stShow();
}
function closeStories(silent) {
  const was = ST.open;
  ST.open = false; ST.token++; ST.paused = false;
  cancelAnimationFrame(ST.raf); ST.raf = 0; ST.lastTs = 0;
  if (ST.video) { try { ST.video.pause(); } catch {} ST.video = null; }
  const root = $("#stories");
  if (root) { root.classList.remove("on"); root.setAttribute("aria-hidden", "true"); }
  const md = $("#stMedia"); if (md) md.innerHTML = "";
  const bg = $("#storiesBg"); if (bg) bg.style.backgroundImage = "";
  document.body.style.overflow = S.lbOpen ? "hidden" : "";
  if (was) {
    renderStoriesTray();
    if (S.nav === "inicio" && S.ready) renderSpotlight();
    if (!silent && S.user && !S.lbOpen && !U.pumping && Date.now() - S.lastLoad > 45000) loadData(false);
  }
}
function stTick(now) {
  if (!ST.open || ST.paused) return;
  const m = stCurrent(); if (!m) return;
  const token = ST.token;
  let p = 0;
  if (m.kind === "video" && ST.video) {
    const v = ST.video, d = v.duration;
    if (isFinite(d) && d > 0) p = Math.min(1, v.currentTime / d);
    else p = 0;
  } else {
    if (!ST.lastTs) ST.lastTs = now;
    ST.elapsed += Math.max(0, now - ST.lastTs); ST.lastTs = now;
    if (ST.elapsed >= ST.dur) { stNext(); return; }
    p = Math.min(1, ST.elapsed / ST.dur);
  }
  const bars = $$("#stBars .st-bar b");
  for (let idx = 0; idx < bars.length; idx++) {
    bars[idx].style.width = idx < ST.i ? "100%" : idx === ST.i ? (p * 100).toFixed(2) + "%" : "0%";
  }
  if (ST.open && ST.token === token) ST.raf = requestAnimationFrame(stTick);
}
function stShow() {
  if (!ST.open) return;
  const m = stCurrent(); if (!m) { closeStories(); return; }
  ST.token++; const tok = ST.token;
  cancelAnimationFrame(ST.raf); ST.raf = 0; ST.lastTs = 0; ST.elapsed = 0; ST.paused = false; ST.video = null;
  markStorySeen(m.id);
  const name = nameOf(m);
  const av = $("#stAv"); if (av) av.innerHTML = avatar(m.user_id, name);
  const nm = $("#stName"); if (nm) nm.textContent = m.user_id === (S.user && S.user.id) ? "Tus historias" : name;
  const tm = $("#stTime"); if (tm) tm.textContent = `${relTime(m.created_at)} · ${ST.i + 1} de ${ST.media.length}`;
  const bars = $("#stBars");
  if (bars) bars.innerHTML = ST.media.map((_, idx) => `<span class="st-bar"><b style="width:${idx < ST.i ? "100%" : "0%"}"></b></span>`).join("");
  const bgUrl = m.turl || (m.kind === "image" ? m.url : "");
  const bg = $("#storiesBg"); if (bg) bg.style.backgroundImage = bgUrl ? `url("${bgUrl}")` : "none";
  const mediaBox = $("#stMedia");
  if (mediaBox) {
    if (m.kind === "video") {
      mediaBox.innerHTML = `<video src="${esc(m.url)}"${m.turl ? ` poster="${esc(m.turl)}"` : ""} playsinline autoplay preload="auto"${ST.muted ? " muted" : ""}></video>`;
      const v = mediaBox.querySelector("video");
      ST.video = v;
      if (v) {
        v.muted = ST.muted;
        v.addEventListener("ended", () => { if (ST.open && ST.token === tok && !ST.paused) stNext(); });
        v.addEventListener("error", () => {
          if (!ST.open || ST.token !== tok) return;
          toast("No se pudo reproducir este video.", "info", 2400);
          setTimeout(() => { if (ST.open && ST.token === tok) stNext(); }, 1400);
        });
        try { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } catch {}
      }
    } else {
      mediaBox.innerHTML = `<img src="${esc(m.url)}" alt="${esc(capL(m))}" draggable="false">`;
    }
  }
  const cap = $("#stCap"); if (cap) cap.textContent = capOf(m) || "";
  stRenderReact(m);
  const inp = $("#stReplyInput"); if (inp) { inp.value = ""; inp.disabled = false; }
  const send = $("#stReplyForm .cm-send"); if (send) send.disabled = false;
  const muteB = $("#stMute"); if (muteB) muteB.classList.toggle("hide", !ST.media.some(x => x.kind === "video"));
  paintStMute(); paintStPause();
  const prev = $("#stPrev"); if (prev) prev.disabled = ST.i <= 0 && ST.g <= 0;
  const root = $("#stories"); if (root) { try { root.focus({ preventScroll: true }); } catch {} }
  ST.raf = requestAnimationFrame(stTick);
}
function stNext() {
  if (!ST.open) return;
  if (ST.i < ST.media.length - 1) { ST.i++; stShow(); return; }
  if (ST.g < ST.groups.length - 1) {
    ST.g++; ST.uid = ST.groups[ST.g].uid; ST.media = ST.groups[ST.g].media.slice();
    const seen = seenStories();
    const fu = ST.media.findIndex(m => !seen.has(m.id));
    ST.i = fu >= 0 ? fu : 0;
    stShow(); return;
  }
  closeStories();
}
function stPrev() {
  if (!ST.open) return;
  if (ST.i > 0) { ST.i--; stShow(); return; }
  if (ST.g > 0) {
    ST.g--; ST.uid = ST.groups[ST.g].uid; ST.media = ST.groups[ST.g].media.slice(); ST.i = ST.media.length - 1; stShow(); return;
  }
  ST.elapsed = 0; ST.lastTs = 0; stShow();
}
function stTogglePause() {
  if (!ST.open) return;
  ST.paused = !ST.paused;
  if (ST.paused) {
    cancelAnimationFrame(ST.raf); ST.raf = 0;
    if (ST.video) { try { ST.video.pause(); } catch {} }
  } else {
    ST.lastTs = 0;
    if (ST.video) { try { const pr = ST.video.play(); if (pr && pr.catch) pr.catch(() => {}); } catch {} }
    if (!ST.raf) ST.raf = requestAnimationFrame(stTick);
  }
  paintStPause();
}
function stToggleMute() {
  ST.muted = !ST.muted; lsSet("stMute", ST.muted ? "1" : "0");
  if (ST.video) {
    ST.video.muted = ST.muted;
    if (!ST.paused) { try { const pr = ST.video.play(); if (pr && pr.catch) pr.catch(() => {}); } catch {} }
  }
  paintStMute();
  toast(ST.muted ? "Historias silenciadas" : "Sonido activado", "info", 1800);
}
async function stReply(e) {
  if (e) e.preventDefault();
  const m = stCurrent(); if (!m || !S.user || ST.busy) return;
  const inp = $("#stReplyInput"), btn = $("#stReplyForm .cm-send"); if (!inp) return;
  const body = inp.value.trim();
  if (!body) { inp.focus(); return; }
  if (body.length > 500) { toast("La respuesta es demasiado larga (máximo 500 caracteres).", "err"); return; }
  ST.busy = true; inp.disabled = true; if (btn) btn.disabled = true;
  let error;
  try { const r = await db.from("comments").insert({ media_id: m.id, body, author_name: myName() }); error = r.error; } catch (er) { error = er; }
  ST.busy = false; inp.disabled = false; if (btn) btn.disabled = false;
  if (error) { toast(errEs(error), "err"); return; }
  S.commentCounts[m.id] = (S.commentCounts[m.id] || 0) + 1;
  $$(`.tile[data-id="${m.id}"] .tile-counters`).forEach(el => { el.innerHTML = tileCountersHTML(m); });
  if (inp.value.trim() === body) inp.value = "";
  toast("Respuesta enviada como comentario", "ok", 2200);
  try { inp.focus(); } catch {}
}
function openCurrentInLb() {
  if (!ST.open) return;
  const m = stCurrent(); if (!m) return;
  const list = ST.media.slice(), idx = ST.i;
  closeStories(true);
  openLbAt(list, idx);
}
function stOpenProfile() {
  const uid = ST.uid; if (!uid) return;
  closeStories(true);
  openProfile(uid);
}

/* Instalación, atajos y conexión */
function isStandalone() {
  return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
}
function paintInstallUI() {
  const installed = isStandalone();
  $$('[data-action="install"]').forEach(b => {
    b.classList.toggle("install-ready", !!installPrompt && !installed);
    b.classList.toggle("installed", installed);
    b.title = installed ? "La app ya está instalada en este dispositivo" : (installPrompt ? "Instalar la app en este dispositivo" : "Cómo instalar la app");
  });
}
async function handleInstall() {
  closeDrawer();
  if (isStandalone()) { toast("Ya estás usando la app instalada. ¡Disfrútala!", "info", 2400); return; }
  if (installPrompt) {
    try {
      const p = installPrompt; installPrompt = null; paintInstallUI();
      p.prompt();
      const choice = await p.userChoice;
      if (choice && choice.outcome === "accepted") toast("¡App instalada! Ya puedes abrirla desde tu inicio.", "ok", 3200);
      else toast("Instalación cancelada. Puedes instalarla cuando quieras desde el menú.", "info", 2600);
    } catch { openInstallHelp(); }
    return;
  }
  openInstallHelp();
}
function openInstallHelp() {
  modalResolve = null;
  setModal(`<div class="modal-card">
    <div class="modal-ic">${ico("install")}</div>
    <h2>Instalar la galería</h2>
    <p class="m-sub">Puedes añadir Nuestra Galería a tu pantalla de inicio y usarla como una app. La interfaz funciona incluso sin conexión.</p>
    <div class="install-help">
      <div class="ih-row"><span class="ih-ic">${ico("menu")}</span><div><b>Android (Chrome, Edge, Samsung)</b><small>Abre el menú del navegador (⋮) y pulsa «Instalar app» o «Añadir a pantalla de inicio».</small></div></div>
      <div class="ih-row"><span class="ih-ic">${ico("install")}</span><div><b>Ordenador (Chrome, Edge)</b><small>Busca el icono de instalar en la barra de direcciones o en el menú del navegador.</small></div></div>
      <div class="ih-row"><span class="ih-ic">${ico("share")}</span><div><b>iPhone o iPad (Safari)</b><small>Toca Compartir y elige «Añadir a pantalla de inicio».</small></div></div>
    </div>
    <div class="modal-actions"><button class="btn" type="button" id="ihOk">${ico("check")}Entendido</button></div>
  </div>`);
  const b = $("#ihOk"); if (b) b.onclick = () => closeModal(true);
}
function openShortcutsModal() {
  modalResolve = null;
  const list = [
    ["/  o  Ctrl K", "Buscar recuerdos"],
    ["S", "Activar o salir de selección múltiple"],
    ["R", "Sorpréndeme: abrir un recuerdo al azar"],
    ["?", "Ver esta lista de atajos"],
    ["Esc", "Cerrar visor, historias, menú o selección"],
    ["←  →", "Visor e historias: anterior y siguiente"],
    ["Espacio", "Visor: pase de diapositivas · Historias: pausar"],
    ["+  −  0", "Visor: acercar, alejar y restablecer zoom"],
    ["F", "Visor: pantalla completa"],
    ["M", "Historias: activar o silenciar sonido"]
  ];
  setModal(`<div class="modal-card">
    <div class="modal-ic">${ico("keyboard")}</div>
    <h2>Atajos de teclado</h2>
    <p class="m-sub">Trucos rápidos para moverte por la galería sin tocar el ratón. En móvil puedes usar los botones equivalentes.</p>
    <div class="keys-grid">${list.map(([k, d]) => `<div class="key-row"><kbd>${esc(k)}</kbd><span>${esc(d)}</span></div>`).join("")}</div>
    <div class="modal-actions"><button class="btn" type="button" id="ksOk">${ico("check")}Entendido</button></div>
  </div>`);
  const b = $("#ksOk"); if (b) b.onclick = () => closeModal(true);
}
function updateNetStatus() {
  const chip = $("#netChip"); if (!chip) return;
  chip.classList.toggle("hide", navigator.onLine !== false);
}

/* --------------------------------------------------------------------------
   Favoritos
   -------------------------------------------------------------------------- */
function paintFav(id) {
  const on = S.favs.has(id);
  $$(`.tile[data-id="${id}"] .tile-fav`).forEach(b => {
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", on ? "Quitar de favoritas" : "Añadir a favoritas");
    b.title = on ? "Quitar de favoritas" : "Añadir a favoritas";
  });
  if (S.lbOpen && S.lbId === id) {
    const fb = $('[data-lb="fav"]');
    if (fb) { fb.classList.toggle("fav-on", on); fb.setAttribute("aria-pressed", String(on)); fb.innerHTML = ico("star") + (on ? "Favorita" : "Favorito"); }
  }
  const c = $('#sideNav [data-nav="fav"] .count'); if (c) c.textContent = favCount();
}
async function toggleFav(m) {
  if (!m || !S.user) return;
  const was = S.favs.has(m.id);
  if (was) S.favs.delete(m.id); else S.favs.add(m.id);
  paintFav(m.id);
  let error;
  try {
    const r = was
      ? await db.from("favorites").delete().match({ media_id: m.id, user_id: S.user.id })
      : await db.from("favorites").insert({ media_id: m.id });
    error = r.error;
  } catch (e) { error = e; }
  if (error) {
    if (was) S.favs.add(m.id); else S.favs.delete(m.id);
    paintFav(m.id);
    toast(errEs(error), "err");
    return;
  }
  if (S.nav === "fav") {
    if (S.lbOpen) S.favDirty = true;
    else if (was) renderAll({ preserve: true });
  }
  if (S.nav === "profile" && S.profileId === S.user.id) { const pill = $$("#pageHead .pill-stat").find(el => /favoritas/.test(el.textContent)); if (pill) pill.innerHTML = `${ico("star")} ${favCount()} favoritas`; }
}

/* --------------------------------------------------------------------------
   Reacciones
   -------------------------------------------------------------------------- */
const EMO = ["❤️", "😂", "😮", "🔥", "🥹", "👏"];
function rxList(id) { return S.rx[id] || (S.rx[id] = []); }
function renderLbRx(m) {
  const box = $("#lbRx"); if (!box) return;
  const l = rxList(m.id);
  box.innerHTML = EMO.map(e => {
    const n = l.filter(x => x.emoji === e).length, mine = l.some(x => x.emoji === e && x.user_id === S.user.id);
    return `<button class="rxb${mine ? " on" : ""}" data-rx="${e}" type="button" aria-pressed="${mine}" title="${mine ? "Quitar reacción" : "Reaccionar con " + e}">${e}${n ? ` <small>${n}</small>` : ""}</button>`;
  }).join("");
}
function paintRx(m) {
  if (S.lbOpen && S.lbId === m.id) renderLbRx(m);
  $$(`.tile[data-id="${m.id}"] .tile-counters`).forEach(el => { el.innerHTML = tileCountersHTML(m); });
}
async function react(m, emoji) {
  if (!m || !S.user) return;
  const l = rxList(m.id);
  const k = l.findIndex(x => x.emoji === emoji && x.user_id === S.user.id);
  if (k >= 0) {
    const [removed] = l.splice(k, 1);
    paintRx(m);
    let error;
    try { const r = await db.from("reactions").delete().match({ media_id: m.id, user_id: S.user.id, emoji }); error = r.error; } catch (e) { error = e; }
    if (error) { l.push(removed || { media_id: m.id, user_id: S.user.id, emoji }); paintRx(m); toast(errEs(error), "err"); }
  } else {
    const item = { media_id: m.id, user_id: S.user.id, emoji };
    l.push(item); paintRx(m);
    let error;
    try { const r = await db.from("reactions").insert({ media_id: m.id, emoji }); error = r.error; } catch (e) { error = e; }
    if (error) { const i = l.indexOf(item); if (i >= 0) l.splice(i, 1); paintRx(m); toast(errEs(error), "err"); }
  }
}

/* --------------------------------------------------------------------------
   Visor (lightbox)
   -------------------------------------------------------------------------- */
function lbIndex() { return S.lbList.findIndex(m => m.id === S.lbId); }
function currentLb() { return S.lbList[lbIndex()] || S.media.find(m => m.id === S.lbId) || null; }
function openLbAt(list, i) {
  if (!list || i < 0 || i >= list.length) return;
  S.lbList = list.slice(); S.lbId = list[i].id; showLb();
}
function openLb(i) { if (i < 0 || i >= S.lbList.length) return; S.lbId = S.lbList[i].id; showLb(); }
function openLbById(id, list) {
  const src = list || S.media, i = src.findIndex(m => m.id === id);
  if (i < 0) return false;
  S.lbList = src.slice(); S.lbId = id; showLb(); return true;
}
function setHashMedia(id) {
  const h = "#media=" + encodeURIComponent(id);
  if (location.hash !== h) { try { history.replaceState(null, "", location.pathname + location.search + h); } catch { location.hash = h; } }
}
function clearHashMedia() {
  if (location.hash.startsWith("#media=")) { try { history.replaceState(null, "", location.pathname + location.search); } catch { location.hash = ""; } }
}
const Z_MIN = 1, Z_MAX = 5;
function zoomMediaImg() { const box = $("#lbMedia"); return box ? box.querySelector("img") : null; }
function zoomClampXY() {
  const box = $("#lbMedia"), img = zoomMediaImg(); if (!box || !img) { Z.x = 0; Z.y = 0; return; }
  const bw = box.clientWidth || 1, bh = box.clientHeight || 1;
  const iw = img.clientWidth || 1, ih = img.clientHeight || 1;
  const mx = Math.max(0, (iw * Z.s - bw) / 2), my = Math.max(0, (ih * Z.s - bh) / 2);
  Z.x = Math.max(-mx, Math.min(mx, Z.x));
  Z.y = Math.max(-my, Math.min(my, Z.y));
}
function zoomApply() {
  const box = $("#lbMedia"), img = zoomMediaImg(); if (!box || !img) return;
  if (Z.s <= 1.001) { Z.s = 1; Z.x = 0; Z.y = 0; }
  Z.s = Math.max(Z_MIN, Math.min(Z_MAX, Z.s));
  zoomClampXY();
  const zoomed = Z.s > 1.001;
  box.classList.toggle("zoomed", zoomed);
  img.style.transform = zoomed ? `translate(${Z.x.toFixed(2)}px, ${Z.y.toFixed(2)}px) scale(${Z.s.toFixed(4)})` : "";
  const hint = $("#lbZoomHint");
  if (hint) {
    if (zoomed) {
      hint.innerHTML = `${ico("zoom")}<span>${Math.round(Z.s * 100)}% · Arrastra para mover · doble clic para restablecer</span>`;
      hint.classList.add("on");
    } else { hint.classList.remove("on"); hint.innerHTML = ""; }
  }
  const zb = $("#lbZoom");
  if (zb) {
    zb.classList.toggle("on", zoomed);
    zb.title = zoomed ? "Restablecer zoom (0)" : "Acercar ( + )";
    zb.setAttribute("aria-label", zb.title);
  }
}
function resetZoom() {
  Z.s = 1; Z.x = 0; Z.y = 0; Z.drag = null; Z.pinch = null; Z.pointers.clear();
  clearTimeout(Z.clickTimer); Z.clickTimer = 0;
  const box = $("#lbMedia");
  if (box) {
    box.classList.remove("zoomed", "dragging"); box.style.touchAction = "";
    const img = box.querySelector("img"); if (img) img.style.transform = "";
  }
  const hint = $("#lbZoomHint"); if (hint) { hint.classList.remove("on"); hint.innerHTML = ""; }
  const zb = $("#lbZoom");
  if (zb) { zb.classList.remove("on"); zb.title = "Acercar ( + )"; zb.setAttribute("aria-label", zb.title); }
}
function zoomAround(newS, cx, cy) {
  const box = $("#lbMedia"), img = zoomMediaImg(); if (!box || !img) return;
  const ns = Math.max(Z_MIN, Math.min(Z_MAX, newS));
  const r = box.getBoundingClientRect();
  if (!r.width || !r.height) { Z.s = ns; zoomApply(); return; }
  const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
  const os = Z.s || 1;
  Z.x = dx - ns * ((dx - Z.x) / os);
  Z.y = dy - ns * ((dy - Z.y) / os);
  Z.s = ns;
  zoomApply();
}
function zoomStep(dir) {
  const box = $("#lbMedia"), img = zoomMediaImg(); if (!box || !img) return;
  const r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (dir > 0) {
    if (Z.s >= Z_MAX - .01) return;
    zoomAround(Z.s <= 1.01 ? 2 : Math.min(Z_MAX, Z.s + .75), cx, cy);
  } else {
    if (Z.s <= 1.01) { resetZoom(); return; }
    const ns = Z.s - .75;
    if (ns <= 1.08) resetZoom(); else zoomAround(ns, cx, cy);
  }
}
function toggleZoom(e) {
  const box = $("#lbMedia"), img = zoomMediaImg(); if (!box || !img) return;
  if (Z.s > 1.01) { resetZoom(); return; }
  let cx, cy;
  if (e && typeof e.clientX === "number" && (e.clientX || e.clientY)) { cx = e.clientX; cy = e.clientY; }
  else { const r = box.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
  zoomAround(2.15, cx, cy);
}
function zoomPointerDown(e) {
  const box = $("#lbMedia"); if (!box || !S.lbOpen) return;
  const img = e.target && e.target.tagName === "IMG" ? e.target : null; if (!img) return;
  if (e.button != null && e.button > 0) return;
  Z.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { img.setPointerCapture(e.pointerId); } catch {}
  if (Z.pointers.size === 2) {
    const pts = Array.from(Z.pointers.values());
    Z.drag = null; box.classList.remove("dragging");
    Z.pinch = { s: Z.s, x: Z.x, y: Z.y, d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1, mx: (pts[0].x + pts[1].x) / 2, my: (pts[0].y + pts[1].y) / 2 };
    Z.pointers.forEach((_, id) => { try { img.setPointerCapture(id); } catch {} });
    box.style.touchAction = "none";
    return;
  }
  if (Z.pointers.size === 1 && Z.s > 1.01) {
    Z.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: Z.x, oy: Z.y, moved: false };
    box.style.touchAction = "none";
  }
}
function zoomPointerMove(e) {
  if (!S.lbOpen) return;
  const box = $("#lbMedia"); if (!box) return;
  if (Z.pointers.has(e.pointerId)) Z.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (Z.pinch && Z.pointers.size >= 2) {
    const pts = Array.from(Z.pointers.values());
    const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
    const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
    const ns = Math.max(Z_MIN, Math.min(Z_MAX, Z.pinch.s * (d / Z.pinch.d)));
    const r = box.getBoundingClientRect();
    const c0x = Z.pinch.mx - (r.left + r.width / 2), c0y = Z.pinch.my - (r.top + r.height / 2);
    const c1x = mx - (r.left + r.width / 2), c1y = my - (r.top + r.height / 2);
    const ux = (c0x - Z.pinch.x) / Z.pinch.s, uy = (c0y - Z.pinch.y) / Z.pinch.s;
    Z.s = ns; Z.x = c1x - ns * ux; Z.y = c1y - ns * uy;
    Z.draggedAt = Date.now();
    zoomApply();
    e.preventDefault();
    return;
  }
  if (Z.drag && Z.drag.id === e.pointerId) {
    const dx = e.clientX - Z.drag.sx, dy = e.clientY - Z.drag.sy;
    if (!Z.drag.moved && Math.hypot(dx, dy) > 4) { Z.drag.moved = true; box.classList.add("dragging"); }
    if (Z.drag.moved) {
      Z.x = Z.drag.ox + dx; Z.y = Z.drag.oy + dy;
      zoomApply();
      Z.draggedAt = Date.now();
      e.preventDefault();
    }
  }
}
function zoomPointerUp(e) {
  const box = $("#lbMedia");
  if (Z.pointers.has(e.pointerId)) Z.pointers.delete(e.pointerId);
  if (Z.drag && Z.drag.id === e.pointerId) {
    if (Z.drag.moved) Z.draggedAt = Date.now();
    Z.drag = null;
    if (box) box.classList.remove("dragging");
  }
  if (Z.pointers.size < 2) Z.pinch = null;
  if (Z.pointers.size === 0) { if (box) box.style.touchAction = ""; }
  else if (Z.pointers.size === 1 && Z.s > 1.01) {
    const id = Array.from(Z.pointers.keys())[0], p = Z.pointers.get(id);
    Z.drag = { id, sx: p.x, sy: p.y, ox: Z.x, oy: Z.y, moved: false };
  }
}
function zoomWheel(e) {
  const img = zoomMediaImg(); if (!img) return;
  e.preventDefault();
  const factor = Math.exp(-(e.deltaY || 0) * (e.deltaMode === 1 ? 0.045 : 0.0015));
  const ns = Math.max(Z_MIN, Math.min(Z_MAX, Z.s * factor));
  if (ns <= 1.02) { if (Z.s !== 1) resetZoom(); return; }
  zoomAround(ns, e.clientX, e.clientY);
}
function paintFullBtn() {
  const b = $("#lbFull"); if (!b) return;
  const on = typeof document !== "undefined" && !!document.fullscreenElement;
  b.classList.toggle("on", on);
  b.title = on ? "Salir de pantalla completa (F)" : "Pantalla completa (F)";
  b.setAttribute("aria-label", b.title);
  const use = b.querySelector("use"); if (use) use.setAttribute("href", on ? "#i-contract" : "#i-expand");
}
async function toggleFullscreen() {
  const el = $("#lb");
  try {
    if (document.fullscreenElement) { await document.exitFullscreen(); }
    else if (el && el.requestFullscreen) {
      try { await el.requestFullscreen(); } catch { await document.documentElement.requestFullscreen(); }
    } else { toast("Este navegador no permite pantalla completa aquí.", "info"); return; }
  } catch { toast("No se pudo activar la pantalla completa.", "err"); return; }
  paintFullBtn();
}
function stopSlideProgress() {
  const p = $("#lbProgress"), b = $("#lbProgressBar"); if (!p || !b) return;
  p.classList.remove("on"); b.style.transition = "none"; b.style.width = "0%";
}
function startSlideProgress() {
  const p = $("#lbProgress"), b = $("#lbProgressBar"); if (!p || !b) return;
  p.classList.add("on"); b.style.transition = "none"; b.style.width = "0%";
  void b.offsetWidth;
  b.style.transition = "width 4.2s linear"; b.style.width = "100%";
}
function paintSlideshowBtn() {
  const b = $("#lbSlideshow"); if (!b) return;
  b.classList.toggle("on", S.slideshow);
  b.title = S.slideshow ? "Pausar pase de diapositivas" : "Pase de diapositivas";
  b.setAttribute("aria-label", b.title);
  const use = b.querySelector("use"); if (use) use.setAttribute("href", S.slideshow ? "#i-pause" : "#i-play");
}
function stopSlideshow() { S.slideshow = false; clearTimeout(S.slideTimer); S.slideTimer = null; stopSlideProgress(); paintSlideshowBtn(); }
function advanceSlide() {
  if (!S.slideshow || !S.lbOpen) return;
  const i = lbIndex();
  if (i < 0 || S.lbList.length < 2) { scheduleSlide(); return; }
  openLb((i + 1) % S.lbList.length);
}
function scheduleSlide() {
  clearTimeout(S.slideTimer); S.slideTimer = null;
  stopSlideProgress();
  if (!S.slideshow || !S.lbOpen) return;
  const m = currentLb(); if (!m) return;
  if (m.kind === "video") {
    const v = $("#lbMedia video");
    if (!v) { S.slideTimer = setTimeout(advanceSlide, 4200); return; }
    try { v.loop = false; v.play().catch(() => {}); } catch {}
    let done = false;
    const adv = () => {
      if (done) return; done = true;
      clearTimeout(S.slideTimer); S.slideTimer = null;
      if (S.slideshow && S.lbOpen) advanceSlide();
    };
    v.addEventListener("ended", adv, { once: true });
    S.slideTimer = setTimeout(adv, 30000);
    return;
  }
  startSlideProgress();
  S.slideTimer = setTimeout(advanceSlide, 4200);
}
function toggleSlideshow() {
  if (!S.lbOpen) return;
  if (S.lbList.length < 2) { toast("No hay más recuerdos en esta vista para el pase de diapositivas.", "info"); return; }
  S.slideshow = !S.slideshow;
  paintSlideshowBtn();
  if (S.slideshow) scheduleSlide(); else { clearTimeout(S.slideTimer); S.slideTimer = null; stopSlideProgress(); }
}
function renderLbCaption(m) {
  const c = capOf(m), mine = !!(S.user && m.user_id === S.user.id);
  const alb = m.album_id ? S.albums.find(a => a.id === m.album_id) : null;
  let h = "";
  if (c) h += `<div>${esc(c)}</div>`;
  else if (!mine) h += `<div style="color:rgba(255,255,255,.45)">Sin descripción.</div>`;
  if (mine) h += `<button class="cap-edit" data-action="edit-caption" type="button">${c ? "Editar descripción" : "Añadir descripción"}</button>`;
  if (alb) h += `<div><button class="cap-album" data-action="open-album" data-album="${esc(alb.id)}" type="button">${ico("folder")}${esc(alb.name)}</button></div>`;
  $("#lbCap").innerHTML = h;
}
function renderLbActions(m) {
  const mine = !!(S.user && m.user_id === S.user.id), fav = S.favs.has(m.id);
  $("#lbActions").innerHTML =
    `<button class="btn small" data-lb="download" type="button">${ico("download")}Descargar</button>` +
    `<button class="btn small${fav ? " fav-on" : ""}" data-lb="fav" type="button" aria-pressed="${fav}">${ico("star")}${fav ? "Favorita" : "Favorito"}</button>` +
    `<button class="btn small" data-lb="copy" type="button">${ico("link")}Copiar enlace</button>` +
    `<button class="btn small" data-lb="share" type="button">${ico("share")}Compartir</button>` +
    (mine ? `<button class="btn small del" data-lb="delete" type="button">${ico("trash")}${S.hasTrash ? "Mover a papelera" : "Eliminar"}</button>` : "");
}
function renderLbPanel() {
  const m = currentLb(); if (!m) return;
  const name = nameOf(m);
  $("#lbAvBtn").innerHTML = avatar(m.user_id, name);
  $("#lbName").textContent = name;
  const bits = [fmt(m.created_at)];
  if (m.width && m.height) bits.push(`${m.width}×${m.height}`);
  if (m.size_bytes) bits.push(fmtBytes(m.size_bytes));
  $("#lbDate").textContent = bits.join(" · ");
  renderLbCaption(m); renderLbRx(m); renderLbActions(m);
}
function refreshLbPanel() {
  const m = currentLb(); if (!m) return;
  const idx = lbIndex();
  $("#lbCount").textContent = `${Math.max(0, idx) + 1} / ${S.lbList.length}`;
  $("#lbPrev").disabled = idx <= 0;
  $("#lbNext").disabled = idx < 0 || idx >= S.lbList.length - 1;
  renderLbPanel();
}
function showLb() {
  const m = currentLb(); if (!m) { closeLb(); return; }
  const lb = $("#lb"), idx = lbIndex();
  S.lbOpen = true; S.comments = []; S.commentsFor = null; S.cmToken = (S.cmToken || 0) + 1;
  lb.classList.add("on"); lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  try { lb.focus({ preventScroll: true }); } catch {}
  const bgUrl = m.turl || (m.kind === "image" ? m.url : "");
  lb.style.setProperty("--lb-bg", bgUrl ? `url("${bgUrl}")` : "none");
  $("#lbCount").textContent = `${idx + 1} / ${S.lbList.length}`;
  $("#lbPrev").disabled = idx <= 0;
  $("#lbNext").disabled = idx < 0 || idx >= S.lbList.length - 1;
  resetZoom();
  $("#lbMedia").innerHTML = m.kind === "video"
    ? `<video src="${esc(m.url)}"${m.turl ? ` poster="${esc(m.turl)}"` : ""} controls autoplay muted playsinline preload="auto"></video>`
    : `<img src="${esc(m.url)}" alt="${esc(capL(m))}" draggable="false"${m.turl ? ` style="background:center/contain no-repeat url('${esc(m.turl)}')"` : ""}>`;
  resetZoom();
  $("#lbZoom").disabled = m.kind === "video";
  paintFullBtn();
  [idx + 1, idx - 1].forEach(j => { const n = S.lbList[j]; if (n && n.kind === "image") { const im = new Image(); im.src = n.url; } });
  renderLbPanel();
  const cl = $("#lbCmList"); if (cl) cl.innerHTML = `<div class="cm-empty">Cargando comentarios…</div>`;
  const ci = $("#lbCmInput"); if (ci) { ci.value = ""; ci.disabled = false; }
  const cs = $("#lbCmSend"); if (cs) cs.disabled = false;
  loadComments(m);
  setHashMedia(m.id);
  paintSlideshowBtn();
  scheduleSlide();
}
function closeLb() {
  const lb = $("#lb"), wasOpen = S.lbOpen;
  S.lbOpen = false; S.lbId = null; S.lbList = []; S.comments = []; S.commentsFor = null; S.cmToken = (S.cmToken || 0) + 1;
  if (lb) { lb.classList.remove("on"); lb.setAttribute("aria-hidden", "true"); lb.style.removeProperty("--lb-bg"); }
  const md = $("#lbMedia"); if (md) { const v = md.querySelector("video"); if (v) { try { v.pause(); } catch {} } md.innerHTML = ""; }
  const cl = $("#lbCmList"); if (cl) cl.innerHTML = "";
  resetZoom();
  if (document.fullscreenElement && lb && document.fullscreenElement === lb) { try { document.exitFullscreen().catch(() => {}); } catch {} }
  paintFullBtn();
  document.body.style.overflow = ST.open ? "hidden" : "";
  stopSlideshow();
  if (wasOpen) clearHashMedia();
  if (!wasOpen) return;
  if (S.favDirty) { S.favDirty = false; if (S.user) renderAll({ preserve: true }); }
  else if (S.nav === "inicio" && S.user && S.ready) renderSpotlight();
}

/* Comentarios del visor */
async function loadComments(m) {
  if (!m) return;
  const id = m.id, tok = (S.cmToken || 0) + 1; S.cmToken = tok;
  let data, error;
  try { const r = await db.from("comments").select("*").eq("media_id", id).order("created_at", { ascending: true }); data = r.data; error = r.error; }
  catch (e) { error = e; }
  if (tok !== S.cmToken || !S.lbOpen || S.lbId !== id) return;
  if (error) { const box = $("#lbCmList"); if (box) box.innerHTML = `<div class="cm-empty">${esc(errEs(error))}</div>`; return; }
  S.commentsFor = id; S.comments = data || [];
  renderComments();
}
function renderComments() {
  const m = currentLb(); if (!m) return;
  const id = m.id, list = S.comments;
  S.commentCounts[id] = list.length;
  const cnt = $("#lbCmCount"); if (cnt) cnt.textContent = list.length ? String(list.length) : "";
  const box = $("#lbCmList"); if (!box) return;
  if (!list.length) { box.innerHTML = `<div class="cm-empty">Sé la primera persona en comentar 💬</div>`; }
  else {
    const owner = !!(S.user && m.user_id === S.user.id);
    box.innerHTML = list.map(c => {
      const canDel = owner || !!(S.user && c.user_id === S.user.id), nm = nameOf(c);
      return `<div class="cmt">${avatar(c.user_id, nm)}
        <div class="cmt-body">
          <div class="cmt-top"><b>${esc(nm)}</b><small>${esc(relTime(c.created_at))}</small>${canDel ? `<button class="cmt-del" data-cm-del="${esc(c.id)}" type="button" aria-label="Borrar comentario" title="Borrar comentario">${ico("trash")}</button>` : ""}</div>
          <div class="cmt-text">${esc(c.body)}</div>
        </div></div>`;
    }).join("");
  }
  $$(`.tile[data-id="${id}"] .tile-counters`).forEach(el => { el.innerHTML = tileCountersHTML(m); });
}
async function sendComment(m) {
  if (!m || !S.user) return;
  const inp = $("#lbCmInput"), btn = $("#lbCmSend"); if (!inp) return;
  const body = inp.value.trim();
  if (!body) { inp.focus(); return; }
  if (body.length > 500) { toast("El comentario es demasiado largo (máximo 500 caracteres).", "err"); return; }
  inp.disabled = true; if (btn) btn.disabled = true;
  let error;
  try { const r = await db.from("comments").insert({ media_id: m.id, body, author_name: myName() }); error = r.error; }
  catch (e) { error = e; }
  inp.disabled = false; if (btn) btn.disabled = false;
  if (error) { toast(errEs(error), "err"); return; }
  if (inp.value.trim() === body) inp.value = "";
  inp.focus();
  await loadComments(m);
}
async function deleteComment(cid) {
  const m = currentLb(); if (!m) return;
  let error;
  try { const r = await db.from("comments").delete().eq("id", cid); error = r.error; } catch (e) { error = e; }
  if (error) { toast(errEs(error), "err"); return; }
  S.comments = S.comments.filter(c => c.id !== cid);
  renderComments();
  toast("Comentario borrado", "ok", 2000);
}

/* Descargar, copiar enlace, descripción y borrar */
async function download(m) {
  if (!m || !m.url) return;
  const ext = (String(m.path || "").split(".").pop() || (m.kind === "video" ? "mp4" : "jpg")).toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const raw = (capOf(m) || "recuerdo").replace(/[\\/:*?"<>|]/g, "_").slice(0, 60).trim() || "recuerdo";
  const name = /\.[a-z0-9]{2,5}$/i.test(raw) ? raw : `${raw}.${ext}`;
  let r;
  try { r = await db.storage.from(BUCKET).createSignedUrl(m.path, 120, { download: name }); } catch (e) { r = { error: e }; }
  if (!r || r.error || !r.data) { toast(errEs((r && r.error) || "No se pudo descargar"), "err"); return; }
  const a = document.createElement("a");
  a.href = r.data.signedUrl; a.download = name; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
}
async function copyLink(m) {
  if (!m) return;
  const url = `${location.origin}${location.pathname}#media=${m.id}`;
  let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch {}
  if (!ok) {
    try {
      const ta = document.createElement("textarea"); ta.value = url; ta.style.cssText = "position:fixed;opacity:0;left:-9999px";
      document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove();
    } catch {}
  }
  if (ok) toast("Enlace copiado al portapapeles", "ok", 2400);
  else toast("No se pudo copiar. Este es el enlace: " + url, "err", 7000);
}
async function shareMedia(m) {
  if (!m) return;
  const url = `${location.origin}${location.pathname}#media=${m.id}`;
  const title = capL(m);
  if (navigator.share) {
    try {
      await navigator.share({ title, text: `Mira este recuerdo en Nuestra Galería: ${title}`, url });
      return;
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
  }
  return copyLink(m);
}
async function editCaption(m) {
  if (!m || !S.user || m.user_id !== S.user.id) return;
  const val = await showPrompt({ title: "Descripción", subtitle: "Cuenta qué momento es este recuerdo.", label: "Descripción del recuerdo", placeholder: "Ej.: Playa, verano 2026", value: capOf(m), maxlength: 500, multiline: true, confirmText: "Guardar descripción", icon: "edit", counter: true });
  if (val === null) return;
  const t = val.slice(0, 500);
  let error;
  try { const r = await db.from("media").update({ caption: t || null }).eq("id", m.id); error = r.error; } catch (e) { error = e; }
  if (error) { toast(errEs(error), "err"); return; }
  [S.media, S.trash, S.list, S.lbList].forEach(arr => arr.forEach(x => { if (x.id === m.id) x.caption = t; }));
  if (S.lbOpen && S.lbId === m.id) renderLbCaption(m);
  $$(`.tile[data-id="${m.id}"] .tile-cap`).forEach(el => { el.textContent = S.nav === "trash" ? (t || "En papelera · " + relTime(m.deleted_at)) : t; });
  toast("Descripción guardada", "ok", 2200);
}
function removeMediaEverywhere(id) {
  S.media = S.media.filter(x => x.id !== id);
  S.trash = S.trash.filter(x => x.id !== id);
  S.favs.delete(id);
  delete S.rx[id]; delete S.commentCounts[id];
  S.list = S.list.filter(x => x.id !== id);
  S.lbList = S.lbList.filter(x => x.id !== id);
}
async function deleteMedia(m) {
  if (!m || !S.user || m.user_id !== S.user.id) return;
  const wasTrash = S.hasTrash;
  const ok = wasTrash
    ? await showConfirm({ title: "¿Mover a la papelera?", message: "El recuerdo se guardará en tu papelera durante 7 días. Podrás restaurarlo cuando quieras.", confirmText: "Mover a papelera", danger: true, icon: "trash" })
    : await showConfirm({ title: "¿Eliminar para siempre?", message: "Este recuerdo y su archivo se borrarán definitivamente. No se puede deshacer.", confirmText: "Eliminar", danger: true, icon: "trash" });
  if (!ok) return;
  let error;
  if (wasTrash) {
    const now = new Date().toISOString();
    try { const r = await db.from("media").update({ deleted_at: now }).eq("id", m.id); error = r.error; } catch (e) { error = e; }
    if (error) { toast(errEs(error), "err"); return; }
    S.media = S.media.filter(x => x.id !== m.id);
    m.deleted_at = now;
    if (!S.trash.some(x => x.id === m.id)) S.trash.unshift(m);
  } else {
    try { const r = await db.from("media").delete().eq("id", m.id); error = r.error; } catch (e) { error = e; }
    if (error) { toast(errEs(error), "err"); return; }
    try { await db.storage.from(BUCKET).remove([m.path, thumbPath(m.path)]); } catch {}
    removeMediaEverywhere(m.id);
  }
  const oldIdx = lbIndex();
  S.lbList = S.lbList.filter(x => x.id !== m.id);
  if (S.lbOpen && S.lbId === m.id) {
    const nxt = S.lbList[oldIdx] || S.lbList[oldIdx - 1] || null;
    if (nxt) S.lbId = nxt.id; else closeLb();
  }
  renderAll({ preserve: true });
  if (S.lbOpen) showLb();
  toast(wasTrash ? "Recuerdo movido a la papelera" : "Recuerdo eliminado", "ok");
}

/* Papelera */
async function restoreTrash(m) {
  if (!m) return;
  let error;
  try { const r = await db.from("media").update({ deleted_at: null }).eq("id", m.id); error = r.error; } catch (e) { error = e; }
  if (error) { toast(errEs(error), "err"); return; }
  m.deleted_at = null;
  S.trash = S.trash.filter(x => x.id !== m.id);
  if (!S.media.some(x => x.id === m.id)) S.media.unshift(m);
  S.media.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  renderAll({ preserve: true });
  toast("Recuerdo restaurado", "ok");
}
async function purgeOne(m) {
  if (!m) return;
  const ok = await showConfirm({ title: "¿Eliminar para siempre?", message: "Este recuerdo y su archivo se borrarán definitivamente. No se puede deshacer.", confirmText: "Eliminar para siempre", danger: true, icon: "trash" });
  if (!ok) return;
  let error;
  try { const r = await db.from("media").delete().eq("id", m.id); error = r.error; } catch (e) { error = e; }
  if (error) { toast(errEs(error), "err"); return; }
  try { await db.storage.from(BUCKET).remove([m.path, thumbPath(m.path)]); } catch {}
  removeMediaEverywhere(m.id);
  renderAll({ preserve: true });
  toast("Recuerdo eliminado para siempre", "ok");
}
async function emptyTrash() {
  if (!S.trash.length) return;
  const n = S.trash.length;
  const opt = await showChoice({
    title: "¿Vaciar la papelera?", icon: "trash",
    message: `Se eliminarán ${n} ${n === 1 ? "recuerdo" : "recuerdos"} y sus archivos para siempre. No se puede deshacer.`,
    options: [{ label: "Eliminar todo para siempre", value: "yes", cls: "danger", icon: "trash" }]
  });
  if (opt !== "yes") return;
  const ids = S.trash.map(m => m.id), files = S.trash.flatMap(m => [m.path, thumbPath(m.path)]).filter(Boolean);
  let error;
  try { const r = await db.from("media").delete().in("id", ids); error = r.error; } catch (e) { error = e; }
  if (error) { toast(errEs(error), "err"); return; }
  for (let i = 0; i < files.length; i += 100) { try { await db.storage.from(BUCKET).remove(files.slice(i, i + 100)); } catch {} }
  S.trash = [];
  renderAll({ preserve: true });
  toast("Papelera vaciada", "ok");
}

/* --------------------------------------------------------------------------
   Subida de recuerdos (cola con estados, reintentos y arrastrar-y-soltar)
   -------------------------------------------------------------------------- */
const U = { queue: [], pumping: false, albumId: null };
let upSeq = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function myAlbums() { return S.albums.filter(a => a.user_id === S.user.id); }
function currentOwnAlbum() {
  return S.nav === "album" && S.albumId && S.albums.some(a => a.id === S.albumId && a.user_id === S.user.id) ? S.albumId : null;
}
function openFilePicker(albumId) {
  if (!S.user) return;
  if (albumId !== undefined) U.albumId = albumId || null;
  else { const own = currentOwnAlbum(); if (own) U.albumId = own; }
  if (U.albumId && !myAlbums().some(a => a.id === U.albumId)) U.albumId = null;
  const f = $("#file"); if (f) { f.value = ""; f.click(); }
}
function renderUpAlbumSelect() {
  const sel = $("#upAlbum"); if (!sel) return;
  const mine = myAlbums();
  if (U.albumId && !mine.some(a => a.id === U.albumId)) U.albumId = null;
  sel.innerHTML = `<option value="">Sin álbum</option>` + mine.map(a => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("");
  sel.value = U.albumId || "";
  sel.title = mine.length ? "Álbum de destino" : "Crea un álbum para organizar tus recuerdos";
}
function clearUploadQueue() {
  U.queue.forEach(it => { if (it.previewUrl) { try { URL.revokeObjectURL(it.previewUrl); } catch {} it.previewUrl = null; } });
  U.queue = [];
  const box = $("#upList"); if (box) box.innerHTML = "";
  const msg = $("#upMsg"); if (msg) msg.textContent = "";
  const bar = $("#upBar"); if (bar) bar.style.width = "0%";
  const retry = $("#upRetry"); if (retry) retry.classList.add("hide");
}
function upItemHTML(it) {
  let ic = ico("clock");
  if (it.status === "prep" || it.status === "up") ic = `<span class="up-spin"></span>`;
  else if (it.status === "done") ic = ico("check");
  else if (it.status === "err") ic = ico("alert");
  const thumb = it.previewUrl ? `<img src="${esc(it.previewUrl)}" alt="">` : ico(it.kind === "video" ? "video" : "image");
  return `<div class="up-item ${esc(it.status)}" data-up="${it.key}">
    <span class="up-thumb">${thumb}</span>
    <div class="up-meta"><b>${esc(it.name)}</b><small>${esc(it.msg || "En espera")}</small></div>
    <span class="up-status">${ic}</span>
  </div>`;
}
function renderUpList() { const box = $("#upList"); if (box) box.innerHTML = U.queue.map(upItemHTML).join(""); }
function updateUpItem(it) {
  const el = $(`#upList [data-up="${it.key}"]`);
  if (el) el.outerHTML = upItemHTML(it); else renderUpList();
}
function updateUpSummary() {
  const total = U.queue.length;
  const done = U.queue.filter(it => it.status === "done").length;
  const errs = U.queue.filter(it => it.status === "err").length;
  const finished = total > 0 && U.queue.every(it => it.status === "done" || it.status === "err");
  const pct = total ? Math.round(((done + errs) / total) * 100) : 0;
  const bar = $("#upBar"); if (bar) bar.style.width = pct + "%";
  const sum = $("#upSummary");
  if (sum) sum.textContent = !total ? "Preparando…" : finished ? `${done} de ${total} subidos${errs ? ` · ${errs} con error` : ""}` : `Subiendo ${done + errs} de ${total}…`;
  const retry = $("#upRetry"); if (retry) retry.classList.toggle("hide", !U.queue.some(it => it.status === "err" && !it.fatal));
}
function handleFiles(fileList) {
  if (!S.user) return;
  const files = Array.from(fileList || []);
  const valid = files.filter(f => f && ((f.type && (f.type.startsWith("image/") || f.type.startsWith("video/"))) || /\.(jpe?g|png|gif|webp|avif|heic|heif|bmp|svg|mp4|m4v|mov|webm|3gp|mkv)$/i.test(f.name || "")));
  if (!valid.length) { toast("Elige fotos o vídeos (imágenes o vídeos).", "err"); return; }
  if (!U.pumping && U.queue.length && U.queue.every(it => it.status === "done" || it.status === "err")) clearUploadQueue();
  const own = currentOwnAlbum();
  if (own) U.albumId = own;
  if (U.albumId && !myAlbums().some(a => a.id === U.albumId)) U.albumId = null;
  const up = $("#uploader"); if (up) up.classList.remove("hide");
  renderUpAlbumSelect();
  const msg = $("#upMsg"); if (msg) msg.textContent = "";
  const added = valid.length;
  valid.forEach(f => {
    const vid = (f.type && f.type.startsWith("video/")) || /\.(mp4|m4v|mov|webm|3gp|mkv)$/i.test(f.name || "");
    U.queue.push({
      key: ++upSeq, file: f, name: f.name || "archivo", kind: vid ? "video" : "image",
      previewUrl: (!vid && f.type && f.type.startsWith("image/")) ? URL.createObjectURL(f) : null,
      status: "wait", msg: "En espera", fatal: false
    });
  });
  renderUpList(); updateUpSummary();
  toast(`${added} ${added === 1 ? "archivo añadido" : "archivos añadidos"} a la cola de subida`, "info", 2200);
  pumpQueue();
}
async function runUploadItem(it) {
  it.status = "prep"; it.msg = "Preparando…"; it.fatal = false;
  updateUpItem(it); updateUpSummary();
  let objectPath = null;
  try {
    const f0 = it.file;
    if (!f0 || !f0.size) { const e = new Error("El archivo está vacío o no se puede leer."); e.fatal = true; throw e; }
    const kind = it.kind;
    let f = f0;
    if (kind === "image" && !S.orig) f = await shrink(f0);
    if (f.size > MAX_MB * 1048576) { const e = new Error(`Pesa más de ${MAX_MB} MB`); e.fatal = true; throw e; }
    const ext = ((f.name || "").split(".").pop() || (kind === "video" ? "mp4" : "jpg")).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
    const thumbP = makeThumb(f, kind);
    it.status = "up"; it.msg = kind === "video" ? "Subiendo vídeo…" : "Subiendo foto…"; updateUpItem(it);
    let upErr = null;
    for (let t = 0; t < 3; t++) {
      if (t) await sleep(800 * t);
      objectPath = `${S.user.id}/${uuid()}.${ext}`;
      try {
        const up = await db.storage.from(BUCKET).upload(objectPath, f, { contentType: f.type || undefined, cacheControl: "31536000" });
        if (!up.error) { upErr = null; break; }
        upErr = up.error;
      } catch (e) { upErr = e; }
      if (upErr && /payload too large|too large|exceeded|maximum/i.test(String(upErr.message || ""))) { const e = new Error(`Pesa más de ${MAX_MB} MB`); e.fatal = true; throw e; }
    }
    if (upErr) throw upErr;
    const tb = await thumbP; // la miniatura se preparó mientras subía el archivo
    let thumbObject = null;
    if (tb && tb.blob) {
      thumbObject = thumbPath(objectPath);
      try { await db.storage.from(BUCKET).upload(thumbObject, tb.blob, { contentType: "image/jpeg", cacheControl: "31536000" }); } catch {}
    }
    it.msg = "Guardando en la galería…"; updateUpItem(it);
    const album = U.albumId && myAlbums().some(a => a.id === U.albumId) ? U.albumId : null;
    const full = { album_id: album, path: objectPath, kind, caption: "", author_name: myName(), width: (tb && tb.width) || null, height: (tb && tb.height) || null, size_bytes: f.size || f0.size || null };
    let ins = await db.from("media").insert(full);
    if (ins.error && /width|height|size_bytes|column|schema/i.test(String(ins.error.message || "") + String(ins.error.details || ""))) {
      ins = await db.from("media").insert({ album_id: album, path: objectPath, kind, caption: "", author_name: myName() });
    }
    if (ins.error) throw ins.error;
    if (thumbObject) delete urlc[thumbObject];
    it.status = "done"; it.msg = `${kind === "video" ? "Vídeo" : "Foto"} · ${fmtBytes(f.size || f0.size)}`;
    updateUpItem(it); updateUpSummary();
  } catch (er) {
    if (objectPath) {
      const files = [objectPath, thumbPath(objectPath)];
      try { await db.storage.from(BUCKET).remove(files); } catch {}
    }
    it.status = "err";
    it.fatal = !!(er && er.fatal) || /pesa más de|demasiado grande|vacío|no se puede leer/i.test(String((er && er.message) || ""));
    it.msg = (er && /^pesa más de/i.test(er.message || "")) ? `Pesa más de ${MAX_MB} MB` : (er && er.fatal ? er.message : errEs(er));
    updateUpItem(it); updateUpSummary();
  }
}
async function pumpQueue() {
  if (U.pumping || !S.user) return;
  U.pumping = true; S.uploading = true;
  const worker = async () => {
    while (true) {
      const it = U.queue.find(x => x.status === "wait");
      if (!it) break;
      await runUploadItem(it);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  U.pumping = false;
  if (U.queue.some(x => x.status === "wait")) { pumpQueue(); return; }
  S.uploading = false;
  finishQueue();
}
function finishQueue() {
  const total = U.queue.length;
  const done = U.queue.filter(it => it.status === "done").length;
  const fails = U.queue.filter(it => it.status === "err");
  const odd = U.queue.filter(it => /\.(mov|heic|heif)$/i.test(it.name)).length;
  const msg = [];
  if (fails.length) msg.push(`${fails.length} no se ${fails.length === 1 ? "pudo" : "pudieron"} subir`);
  if (odd) msg.push(`${odd} archivo(s) .mov/HEIC pueden no verse en todos los dispositivos`);
  const um = $("#upMsg"); if (um) um.textContent = msg.join(" · ");
  updateUpSummary();
  if (done) {
    toast(fails.length ? `Se subieron ${done} de ${total} recuerdos` : `¡Listo! ${done} ${done === 1 ? "recuerdo subido" : "recuerdos subidos"}`, fails.length ? "info" : "ok");
    loadData(false);
  } else if (fails.length) {
    toast(`No se pudo subir nada: ${fails[0].msg}`, "err", 5200);
  }
  if (odd) toast(`${odd} archivo(s) .mov o HEIC pueden no verse en todos los dispositivos (mejor usa JPG/PNG/MP4).`, "info", 6500);
}
function retryFailedUploads() {
  let n = 0;
  U.queue.forEach(it => { if (it.status === "err" && !it.fatal) { it.status = "wait"; it.msg = "En espera"; n++; } });
  if (!n) { toast("No hay archivos que se puedan reintentar.", "info"); return; }
  const um = $("#upMsg"); if (um) um.textContent = "";
  renderUpList(); updateUpSummary();
  pumpQueue();
}

/* --------------------------------------------------------------------------
   Modales propios (dialog)
   -------------------------------------------------------------------------- */
function setModal(html, opts = {}) {
  const d = $("#modal");
  d.innerHTML = html;
  d.dataset.dismissible = opts.dismissible === false ? "0" : "1";
  if (!d.open) d.showModal();
}
function closeModal(value) {
  const d = $("#modal"), r = modalResolve;
  modalResolve = null;
  d.innerHTML = "";
  if (d.open) d.close();
  if (r) r(value === undefined ? null : value);
}
function showPrompt(o) {
  return new Promise(resolve => {
    modalResolve = resolve;
    const max = o.maxlength || 200, multiline = !!o.multiline, dismissible = o.dismissible !== false, fid = "mpField";
    setModal(`<form class="modal-card" id="mpForm" novalidate>
      <div class="modal-ic${o.danger ? " danger" : ""}">${ico(o.icon || "edit")}</div>
      <h2>${esc(o.title || "")}</h2>
      ${o.subtitle ? `<p class="m-sub">${esc(o.subtitle)}</p>` : ""}
      <div class="m-field">
        <label for="${fid}">${esc(o.label || "")}</label>
        ${multiline
          ? `<textarea id="${fid}" maxlength="${max}" placeholder="${esc(o.placeholder || "")}">${esc(o.value || "")}</textarea>`
          : `<input id="${fid}" type="text" maxlength="${max}" placeholder="${esc(o.placeholder || "")}" value="${esc(o.value || "")}" autocomplete="off">`}
        ${o.counter ? `<div class="hint" id="mpHint"></div>` : ""}
      </div>
      <div class="modal-actions">
        ${dismissible ? `<button class="btn ghost" type="button" id="mpCancel">Cancelar</button>` : ""}
        <button class="btn${o.danger ? " danger" : ""}" type="submit" id="mpOk">${esc(o.confirmText || "Guardar")}</button>
      </div>
    </form>`, { dismissible });
    const inp = $("#" + fid), form = $("#mpForm"), hint = $("#mpHint");
    const upd = () => { if (hint) { hint.textContent = `${inp.value.length}/${max}`; hint.classList.remove("warn"); } };
    if (hint) { inp.addEventListener("input", upd); upd(); }
    setTimeout(() => { try { inp.focus(); if (!multiline && o.value) inp.select(); } catch {} }, 40);
    const cancel = $("#mpCancel"); if (cancel) cancel.onclick = () => closeModal(null);
    form.onsubmit = e => {
      e.preventDefault();
      const raw = inp.value.trim();
      if (o.required && !raw) {
        inp.focus(); inp.style.borderColor = "#e5484d";
        if (hint) { hint.textContent = "Este campo es obligatorio."; hint.classList.add("warn"); }
        return;
      }
      closeModal(raw);
    };
  });
}
function showConfirm(o) {
  return new Promise(resolve => {
    modalResolve = resolve;
    setModal(`<div class="modal-card">
      <div class="modal-ic${o.danger ? " danger" : (o.ok ? " ok" : "")}">${ico(o.icon || (o.danger ? "alert" : "info"))}</div>
      <h2>${esc(o.title || "")}</h2>
      ${o.message ? `<p class="m-sub">${esc(o.message)}</p>` : ""}
      <div class="modal-actions">
        <button class="btn ghost" type="button" id="mcNo">${esc(o.cancelText || "Cancelar")}</button>
        <button class="btn${o.danger ? " danger" : ""}" type="button" id="mcYes">${esc(o.confirmText || "Confirmar")}</button>
      </div>
    </div>`);
    $("#mcNo").onclick = () => closeModal(false);
    $("#mcYes").onclick = () => closeModal(true);
    setTimeout(() => { const y = $("#mcYes"); if (y) y.focus(); }, 40);
  }).then(v => v === true);
}
function showChoice(o) {
  return new Promise(resolve => {
    modalResolve = resolve;
    const opts = o.options || [];
    setModal(`<div class="modal-card">
      <div class="modal-ic${o.danger ? " danger" : ""}">${ico(o.icon || "info")}</div>
      <h2>${esc(o.title || "")}</h2>
      ${o.message ? `<p class="m-sub">${esc(o.message)}</p>` : ""}
      <div class="modal-actions stack-choice">
        ${opts.map((op, i) => `<button class="btn ${op.cls || ""}" data-choice="${i}" type="button">${op.icon ? ico(op.icon) : ""}${esc(op.label)}</button>`).join("")}
        <button class="btn ghost" data-choice="-1" type="button">Cancelar</button>
      </div>
    </div>`);
    $$("#modal [data-choice]").forEach(b => { b.onclick = () => { const i = +b.dataset.choice; closeModal(i < 0 ? null : opts[i].value); }; });
  });
}

/* Temas */
function applyTheme() {
  const t = T.find(x => x.id === S.theme) || T[0];
  S.theme = t.id;
  const st = document.documentElement.style;
  const a = rgb(t.acc).join(","), s2 = rgb(t.strong).join(","), i = rgb(t.ink).join(",");
  st.setProperty("--bg", t.bg); st.setProperty("--card", t.elev); st.setProperty("--ink", t.ink);
  st.setProperty("--soft", `rgba(${i},.64)`); st.setProperty("--faint", `rgba(${i},.42)`);
  st.setProperty("--line", t.border); st.setProperty("--line2", `rgba(${i},.15)`);
  st.setProperty("--accent", t.acc); st.setProperty("--accent2", t.strong);
  st.setProperty("--on", lum(t.acc) > .6 ? "#111" : "#fff");
  st.setProperty("--glow", `rgba(${a},.42)`);
  st.setProperty("--bgfx", `radial-gradient(60% 38% at 85% -8%,rgba(${a},.22),transparent 70%),radial-gradient(45% 30% at 0% 0%,rgba(${s2},.1),transparent 70%),${t.bg}`);
  st.setProperty("color-scheme", lum(t.bg) > .5 ? "light" : "dark");
  document.documentElement.dataset.theme = t.id;
  const mt = $('meta[name="theme-color"]'); if (mt) mt.setAttribute("content", t.bg);
  const tn = $("#sideThemeName"); if (tn) tn.textContent = t.name;
}
function openThemesModal() {
  modalResolve = null;
  setModal(`<div class="modal-card">
    <div class="modal-ic">${ico("palette")}</div>
    <h2>Apariencia</h2>
    <p class="m-sub">Elige el tema que más te guste. Se guarda en este dispositivo.</p>
    <div class="theme-grid">${T.map(t => {
      const light = lum(t.bg) > .5, on = t.id === S.theme;
      return `<button class="theme-opt${on ? " on" : ""}" data-theme="${t.id}" type="button" aria-pressed="${on}">
        <div class="theme-preview" style="background:${t.bg};--tp-acc:${t.acc}"><i class="tp-a" style="background:${t.elev}"></i><i style="background:linear-gradient(135deg,${t.acc},${t.strong})"></i></div>
        <b>${esc(t.name)}</b><span>${light ? "Tema claro" : "Tema oscuro"}</span>
      </button>`;
    }).join("")}</div>
    <div class="modal-actions"><button class="btn" type="button" id="thDone">${ico("check")}Listo</button></div>
  </div>`);
  const grid = $("#modal .theme-grid");
  grid.addEventListener("click", e => {
    const b = e.target.closest("[data-theme]"); if (!b) return;
    S.theme = b.dataset.theme; lsSet("tema", S.theme); applyTheme();
    $$(".theme-opt", grid).forEach(x => { const on = x.dataset.theme === S.theme; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
  });
  $("#thDone").onclick = () => closeModal(null);
}

/* Recuperar contraseña */
function openRecoveryModal() {
  modalResolve = null;
  setModal(`<form class="modal-card" id="rcForm" novalidate>
    <div class="modal-ic">${ico("lock")}</div>
    <h2>Nueva contraseña</h2>
    <p class="m-sub">Escribe una contraseña nueva (mínimo 6 caracteres) para tu cuenta.</p>
    <div class="m-field"><label for="rcP1">Contraseña nueva</label><input id="rcP1" type="password" autocomplete="new-password" maxlength="72" placeholder="Mínimo 6 caracteres"></div>
    <div class="m-field"><label for="rcP2">Repite la contraseña</label><input id="rcP2" type="password" autocomplete="new-password" maxlength="72" placeholder="Escríbela otra vez"></div>
    <div class="msg" id="rcMsg"></div>
    <div class="modal-actions"><button class="btn ghost" type="button" id="rcCancel">Cancelar</button><button class="btn" type="submit" id="rcOk">${ico("check")}Guardar contraseña</button></div>
  </form>`);
  const msg = $("#rcMsg");
  $("#rcCancel").onclick = () => closeModal(null);
  $("#rcForm").onsubmit = async e => {
    e.preventDefault(); msg.className = "msg"; msg.textContent = "";
    const p1 = $("#rcP1").value, p2 = $("#rcP2").value;
    if (p1.length < 6) { msg.textContent = "La contraseña debe tener al menos 6 caracteres."; return; }
    if (p1 !== p2) { msg.textContent = "Las contraseñas no coinciden."; return; }
    const btn = $("#rcOk"); btn.disabled = true;
    try {
      const { error } = await db.auth.updateUser({ password: p1 });
      if (error) { msg.textContent = errEs(error); btn.disabled = false; return; }
      closeModal(true); toast("Contraseña actualizada. Ya puedes usar la galería.", "ok");
    } catch (er) { msg.textContent = errEs(er); btn.disabled = false; }
  };
  setTimeout(() => { const el = $("#rcP1"); if (el) el.focus(); }, 40);
}

/* --------------------------------------------------------------------------
   Perfil (nombre, bio y foto)
   -------------------------------------------------------------------------- */
async function saveMyName(newName) {
  let data, error;
  try { const r = await db.auth.updateUser({ data: { name: newName } }); data = r.data; error = r.error; } catch (e) { error = e; }
  if (error) return { error };
  if (data && data.user) S.user = data.user;
  if (S.user) S.names[S.user.id] = newName;
  try { await db.rpc("refresh_my_name"); } catch {}
  return { error: null };
}
async function openNameOnboarding() {
  if (!S.user) return;
  const name = await showPrompt({ title: "¿Cómo te llamas?", subtitle: "Así te verán las demás personas en la galería. Podrás cambiarlo cuando quieras desde tu perfil.", label: "Tu nombre", placeholder: "Ej.: Ana", value: "", maxlength: 40, required: true, confirmText: "Continuar", icon: "user", dismissible: false });
  if (name === null || !S.user) return;
  const r = await saveMyName(name);
  if (r.error) { toast(errEs(r.error), "err"); return; }
  toast(`¡Bienvenido/a, ${name}!`, "ok");
  renderAll({ preserve: true });
  loadData(false);
}
async function squarePic(file) {
  const bm = await createImageBitmap(file);
  const n = Math.min(bm.width, bm.height), c = document.createElement("canvas");
  c.width = c.height = 320;
  c.getContext("2d").drawImage(bm, (bm.width - n) / 2, (bm.height - n) / 2, n, n, 0, 0, 320, 320);
  if (bm.close) bm.close();
  return new Promise(r => c.toBlob(r, "image/jpeg", .85));
}
async function applyAvatarFile(file) {
  if (!file || !S.user) return;
  const me = S.user.id;
  const setNote = t => { const n = $("#peAvNote"); if (n) n.textContent = t; };
  setNote("Subiendo foto…");
  try {
    const blob = await squarePic(file);
    if (!blob) throw new Error("No se pudo procesar la imagen.");
    const path = `${me}/avatar-${uuid()}.jpg`;
    const up = await db.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (up.error) throw up.error;
    let r;
    try { r = await db.from("profiles").upsert({ id: me, avatar_path: path }); } catch (e) { r = { error: e }; }
    if (r.error) { try { await db.storage.from(BUCKET).remove([path]); } catch {} throw r.error; }
    const old = S.avPath[me];
    if (old && old !== path) { try { await db.storage.from(BUCKET).remove([old]); } catch {} }
    delete urlc[path];
    let url = null;
    try { const sg = await signAll([path]); url = sg.pick(path); } catch {}
    S.avPath[me] = path;
    if (url) S.avImg[me] = url; else delete S.avImg[me];
    const av = $("#peAv"); if (av) av.innerHTML = avatar(me, myName());
    const del = $("#peAvDel"); if (del) del.classList.remove("hide");
    setNote("");
    renderAll({ preserve: true });
    toast("Foto de perfil actualizada", "ok");
  } catch (er) {
    setNote("");
    toast("No se pudo cambiar la foto: " + errEs(er), "err", 5200);
  }
}
function openEditProfile() {
  if (!S.user) return;
  const me = S.user.id, cur = myName(), bio = S.bios[me] || "";
  modalResolve = null;
  setModal(`<div class="modal-card">
    <div class="modal-ic">${ico("user")}</div>
    <h2>Editar perfil</h2>
    <p class="m-sub">Así te ven las demás personas en la galería.</p>
    <div class="profile-edit-av">
      <span id="peAv">${avatar(me, cur)}</span>
      <div class="btns">
        <button class="btn small ghost" type="button" id="peAvPick">${ico("camera")}Cambiar foto</button>
        <button class="btn small ghost${S.avPath[me] ? "" : " hide"}" type="button" id="peAvDel">${ico("trash")}Quitar</button>
        <span id="peAvNote" style="flex-basis:100%;font-size:.74rem;color:var(--faint)"></span>
      </div>
    </div>
    <div class="m-field"><label for="peName">Nombre</label><input id="peName" type="text" maxlength="40" value="${esc(cur)}" placeholder="¿Cómo te llamas?" autocomplete="name"></div>
    <div class="m-field"><label for="peBio">Biografía</label><textarea id="peBio" maxlength="160" placeholder="Cuéntales algo sobre ti…">${esc(bio)}</textarea><div class="hint" id="peBioHint"></div></div>
    <div class="msg" id="peMsg"></div>
    <div class="modal-actions"><button class="btn ghost" type="button" id="peCancel">Cancelar</button><button class="btn" type="button" id="peSave">${ico("check")}Guardar cambios</button></div>
  </div>`);
  const bioEl = $("#peBio"), hint = $("#peBioHint"), msg = $("#peMsg");
  const updHint = () => { hint.textContent = `${bioEl.value.length}/160`; hint.classList.toggle("warn", bioEl.value.length >= 150); };
  bioEl.addEventListener("input", updHint); updHint();
  $("#peAvPick").onclick = () => { const f = $("#avatarFile"); if (f) { f.value = ""; f.click(); } };
  $("#peCancel").onclick = () => closeModal(null);
  $("#peAvDel").onclick = async () => {
    const old = S.avPath[me]; if (!old) return;
    const btn = $("#peAvDel"); btn.disabled = true;
    let error;
    try { const r = await db.from("profiles").upsert({ id: me, avatar_path: null }); error = r.error; } catch (e) { error = e; }
    btn.disabled = false;
    if (error) { toast(errEs(error), "err"); return; }
    try { await db.storage.from(BUCKET).remove([old]); } catch {}
    delete S.avPath[me]; delete S.avImg[me];
    const av = $("#peAv"); if (av) av.innerHTML = avatar(me, myName());
    btn.classList.add("hide");
    renderAll({ preserve: true });
    toast("Foto de perfil eliminada", "ok", 2200);
  };
  $("#peSave").onclick = async () => {
    msg.className = "msg"; msg.textContent = "";
    const newName = $("#peName").value.trim(), newBio = bioEl.value.trim();
    if (!newName) { msg.textContent = "El nombre no puede estar vacío."; $("#peName").focus(); return; }
    const btn = $("#peSave"); btn.disabled = true;
    try {
      if (newName !== cur) {
        const r = await saveMyName(newName);
        if (r.error) { msg.textContent = errEs(r.error); btn.disabled = false; return; }
      }
      let error;
      try { const r = await db.from("profiles").upsert({ id: me, bio: newBio || null }); error = r.error; } catch (e) { error = e; }
      if (error) { msg.textContent = errEs(error); btn.disabled = false; return; }
      S.bios[me] = newBio;
      closeModal(true);
      renderAll({ preserve: true });
      toast("Perfil actualizado", "ok");
      loadData(false);
    } catch (er) { msg.textContent = errEs(er); btn.disabled = false; }
  };
  setTimeout(() => { try { const el = $("#peName"); if (el) el.focus(); } catch {} }, 40);
}

/* --------------------------------------------------------------------------
   Álbumes (crear, editar, borrar y abrir)
   -------------------------------------------------------------------------- */
function openAlbumModal(album) {
  if (!S.user) return;
  modalResolve = null;
  const editing = !!album;
  setModal(`<div class="modal-card">
    <div class="modal-ic">${ico(editing ? "edit" : "folder-plus")}</div>
    <h2>${editing ? "Editar álbum" : "Nuevo álbum"}</h2>
    <p class="m-sub">${editing ? "Cambia el nombre o la descripción del álbum." : "Ponle un nombre bonito: viajes, cumpleaños, verano…"}</p>
    <div class="m-field"><label for="alName">Nombre</label><input id="alName" type="text" maxlength="80" placeholder="Ej.: Viaje a la playa" value="${esc(editing ? album.name : "")}" autocomplete="off"></div>
    <div class="m-field"><label for="alDesc">Descripción (opcional)</label><textarea id="alDesc" maxlength="200" placeholder="¿De qué trata este álbum?">${esc(editing ? (album.description || "") : "")}</textarea><div class="hint" id="alHint"></div></div>
    <div class="msg" id="alMsg"></div>
    <div class="modal-actions"><button class="btn ghost" type="button" id="alCancel">Cancelar</button><button class="btn" type="button" id="alSave">${ico("check")}${editing ? "Guardar cambios" : "Crear álbum"}</button></div>
  </div>`);
  const hint = $("#alHint"), desc = $("#alDesc"), nameEl = $("#alName");
  const upd = () => { hint.textContent = `${desc.value.length}/200`; };
  desc.addEventListener("input", upd); upd();
  setTimeout(() => { try { nameEl.focus(); } catch {} }, 40);
  $("#alCancel").onclick = () => closeModal(null);
  $("#alSave").onclick = async () => {
    const msg = $("#alMsg"); msg.className = "msg"; msg.textContent = "";
    const name = nameEl.value.trim(), description = desc.value.trim();
    if (!name) { msg.textContent = "Escribe un nombre para el álbum."; nameEl.focus(); return; }
    if (name.length > 80) { msg.textContent = "El nombre es demasiado largo (máximo 80)."; return; }
    const btn = $("#alSave"); btn.disabled = true;
    let error = null, data = null;
    try {
      if (editing) {
        let r = await db.from("albums").update({ name, description: description || null }).eq("id", album.id).select("*").maybeSingle();
        if (r.error && /description/i.test(String(r.error.message || ""))) r = await db.from("albums").update({ name }).eq("id", album.id).select("*").maybeSingle();
        error = r.error; data = r.data;
        if (!error) {
          const i = S.albums.findIndex(a => a.id === album.id);
          if (i >= 0) S.albums[i] = Object.assign({}, S.albums[i], data || {}, { name, description: description || null });
        }
      } else {
        let r = await db.from("albums").insert({ name, description: description || null }).select("*").maybeSingle();
        if (r.error && /description/i.test(String(r.error.message || ""))) r = await db.from("albums").insert({ name }).select("*").maybeSingle();
        error = r.error; data = r.data;
        if (!error) {
          if (data && data.id) S.albums.push(data);
          else { const rf = await db.from("albums").select("*").order("created_at", { ascending: true }); if (!rf.error && rf.data) S.albums = rf.data; }
        }
      }
    } catch (e) { error = e; }
    btn.disabled = false;
    if (error) { msg.textContent = errEs(error); return; }
    closeModal(true);
    renderAll({ preserve: true });
    toast(editing ? "Álbum actualizado" : "Álbum creado", "ok");
  };
}
async function deleteAlbum(album) {
  if (!album || !S.user || album.user_id !== S.user.id) return;
  const ok = await showConfirm({ title: `¿Borrar el álbum «${album.name}»?`, message: "Los recuerdos no se borran: pasarán a «Inicio» sin álbum. Esta acción no se puede deshacer.", confirmText: "Borrar álbum", danger: true, icon: "trash" });
  if (!ok) return;
  let error;
  try { const r = await db.from("albums").delete().eq("id", album.id); error = r.error; } catch (e) { error = e; }
  if (error) { toast(errEs(error), "err"); return; }
  S.albums = S.albums.filter(a => a.id !== album.id);
  S.media.forEach(m => { if (m.album_id === album.id) m.album_id = null; });
  S.trash.forEach(m => { if (m.album_id === album.id) m.album_id = null; });
  if (S.nav === "album" && S.albumId === album.id) { S.nav = "albums"; S.albumId = null; }
  renderAll({ preserve: true });
  toast("Álbum borrado. Sus recuerdos siguen en Inicio.", "ok");
}
function openAlbum(id) {
  const a = S.albums.find(x => x.id === id);
  if (!a) { toast("Ese álbum ya no existe.", "info"); loadData(false); return; }
  closeDrawer();
  go("album", { albumId: id });
}

/* --------------------------------------------------------------------------
   Acceso (entrar, crear cuenta, recuperar contraseña)
   -------------------------------------------------------------------------- */
function setAuthMsg(text, kind = "") {
  const m = $("#aMsg"); if (!m) return;
  m.className = "msg" + (kind ? " " + kind : "");
  m.textContent = text || "";
}
function setAuthMode(kind) {
  authMode = kind === "up" ? "up" : "in";
  const up = authMode === "up";
  $$("#authTabs [data-tab]").forEach(b => {
    const on = b.dataset.tab === authMode;
    b.classList.toggle("on", on);
    b.setAttribute("aria-selected", String(on));
  });
  show("#fName", up);
  const t = $("#authTitle"), sub = $("#authSub"), btn = $("#aSubmit"), pass = $("#aPass");
  if (t) t.textContent = up ? "Crea tu cuenta" : "Bienvenido de nuevo";
  if (sub) sub.textContent = up ? "Es gratis: solo necesitas un correo y una contraseña." : "Entra con tu cuenta para ver los recuerdos.";
  if (btn) { btn.disabled = false; btn.textContent = up ? "Crear cuenta" : "Entrar"; }
  if (pass) {
    pass.autocomplete = up ? "new-password" : "current-password";
    pass.placeholder = up ? "Crea una contraseña (mínimo 6)" : "Mínimo 6 caracteres";
    pass.type = "password";
  }
  const eyeUse = $("#aEye use"); if (eyeUse) eyeUse.setAttribute("href", "#i-eye");
  const forgotRow = $("#aForgot") && $("#aForgot").closest(".auth-row");
  show(forgotRow, !up);
  const foot = $("#authFoot");
  if (foot) foot.innerHTML = up
    ? `¿Ya tienes cuenta? <a href="#" id="aSwitch">Entrar</a>`
    : `¿No tienes cuenta? <a href="#" id="aSwitch">Crear una</a>`;
  setAuthMsg("", "");
}
async function doAuth() {
  if (!db) return;
  const email = (($("#aMail") || {}).value || "").trim().toLowerCase();
  const pass = ($("#aPass") || {}).value || "";
  const name = (($("#aName") || {}).value || "").trim();
  const up = authMode === "up";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setAuthMsg("Escribe un correo electrónico válido.", "err"); const el = $("#aMail"); if (el) el.focus(); return; }
  if (pass.length < 6) { setAuthMsg("La contraseña debe tener al menos 6 caracteres.", "err"); const el = $("#aPass"); if (el) el.focus(); return; }
  if (up && !name) { setAuthMsg("Escribe tu nombre para crear la cuenta.", "err"); const el = $("#aName"); if (el) el.focus(); return; }
  const btn = $("#aSubmit");
  if (btn) { btn.disabled = true; btn.textContent = up ? "Creando cuenta…" : "Entrando…"; }
  setAuthMsg("", "");
  let data = null, error = null;
  try {
    const r = up
      ? await db.auth.signUp({ email, password: pass, options: { data: { name } } })
      : await db.auth.signInWithPassword({ email, password: pass });
    data = r && r.data; error = r && r.error;
  } catch (e) { error = e; }
  if (btn) { btn.disabled = false; btn.textContent = up ? "Crear cuenta" : "Entrar"; }
  if (error) { setAuthMsg(errEs(error), "err"); return; }
  try {
    if (window.PasswordCredential) await navigator.credentials.store(new PasswordCredential({ id: email, password: pass, name: email }));
  } catch {}
  if (up) {
    if (data && data.session) { toast("¡Cuenta creada! Bienvenido/a a la galería.", "ok"); return; }
    setAuthMode("in");
    setAuthMsg("¡Cuenta creada! Revisa tu correo, confirma tu dirección y después entra aquí.", "ok");
  } else if (data && data.user) {
    handleUser(data.user);
  }
}

/* --------------------------------------------------------------------------
   Sesión, navegación y estado de la interfaz
   -------------------------------------------------------------------------- */
function closeDrawer() {
  const d = $("#drawer"); if (d) d.classList.add("hide");
  if (!S.lbOpen) document.body.style.overflow = "";
}
function openDrawer() {
  if (!S.user) return;
  renderUserBits(); renderDrawerState();
  const d = $("#drawer"); if (d) d.classList.remove("hide");
  document.body.style.overflow = "hidden";
}
function resetUiForUser() {
  S.nav = "inicio"; S.albumId = null; S.profileId = null;
  S.search = ""; S.kind = "all"; S.sort = "recent";
  S.lbId = null; S.lbList = []; S.comments = []; S.commentsFor = null; S.favDirty = false;
  S.dragDepth = 0; S.missingCleanIds = [];
  closeLb(); closeDrawer();
  if (S.selectMode) exitSelectMode();
  closeStories(true);
  clearUploadQueue();
  U.albumId = null;
  const up = $("#uploader"); if (up) up.classList.add("hide");
  const dr = $("#drop"); if (dr) dr.classList.add("hide");
  const f = $("#file"); if (f) f.value = "";
  const si = $("#searchInput"); if (si) si.value = "";
  const sc = $("#searchClear"); if (sc) sc.classList.add("hide");
  const dOrig = $("#dOrig"); if (dOrig) dOrig.checked = S.orig;
  const md = $("#modal");
  if (md && md.open) { modalResolve = null; md.innerHTML = ""; md.close(); }
  hideNotice();
  syncFilterUI();
}
function handleUser(u) {
  hideSplash();
  const prev = S.user;
  if (!u) {
    stopRT();
    const had = !!prev;
    S.user = null; S.db = null;
    resetUiForUser();
    if (had) resetData();
    clearTimeout(S.searchTimer);
    show("#app", false); show("#auth", true); show("#setup", false); show("#fatal", false);
    const pass = $("#aPass"); if (pass) pass.value = "";
    setAuthMode("in");
    return;
  }
  S.user = u;
  clearTimeout(S.searchTimer);
  show("#auth", false); show("#setup", false); show("#fatal", false); show("#app", true);
  if (!prev || prev.id !== u.id) {
    stopRT();
    resetData();
    resetUiForUser();
    renderAll({ preserve: false });
    loadData(true);
    startRT();
    const hasName = !!String((u.user_metadata && u.user_metadata.name) || "").trim();
    if (!hasName) {
      setTimeout(() => {
        if (!S.user || S.user.id !== u.id) return;
        if (String((S.user.user_metadata && S.user.user_metadata.name) || "").trim()) return;
        const md = $("#modal"); if (modalResolve || (md && md.open)) return;
        openNameOnboarding();
      }, 800);
    }
  } else {
    renderChrome();
  }
}
let authHooked = false;
async function initAuth() {
  if (!authHooked) {
    authHooked = true;
    try {
      db.auth.onAuthStateChange((event, session) => {
        if (event === "INITIAL_SESSION") return;
        const u = (session && session.user) || null;
        setTimeout(() => {
          handleUser(u);
          if (event === "PASSWORD_RECOVERY" && u) setTimeout(openRecoveryModal, 80);
        }, 0);
      });
    } catch {}
  }
  try {
    const r = await db.auth.getSession();
    const u = r && r.data && r.data.session && r.data.session.user;
    handleUser(u || null);
  } catch { handleUser(null); }
}
async function logout() {
  closeDrawer();
  const ok = await showConfirm({ title: "¿Cerrar sesión?", message: "Tendrás que volver a entrar con tu correo y contraseña.", confirmText: "Cerrar sesión", icon: "logout" });
  if (!ok) return;
  stopRT();
  try { await db.auth.signOut(); } catch (e) { toast(errEs(e), "err"); }
  handleUser(null);
}
function go(nav, opts = {}) {
  if (!S.user) return;
  if (!["inicio", "fav", "albums", "album", "profile", "trash"].includes(nav)) nav = "inicio";
  let albumId = null, profileId = null;
  if (nav === "album") {
    albumId = opts.albumId || S.albumId;
    if (!albumId || !S.albums.some(a => a.id === albumId)) { toast("Ese álbum ya no existe.", "info"); nav = "albums"; albumId = null; }
  }
  if (nav === "profile") profileId = opts.profileId || S.profileId || (S.user && S.user.id);
  closeDrawer();
  if (ST.open) closeStories(true);
  if (S.selectMode) exitSelectMode();
  if (S.lbOpen) closeLb();
  const changed = S.nav !== nav || S.albumId !== albumId || S.profileId !== profileId;
  S.nav = nav; S.albumId = albumId; S.profileId = profileId;
  if (changed) S.search = "";
  if (nav === "trash") S.kind = "all";
  renderAll({ preserve: false });
  try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch { window.scrollTo(0, 0); }
}
function openProfile(uid) {
  if (!uid || !S.user) return;
  if (S.lbOpen) closeLb();
  closeDrawer();
  go("profile", { profileId: uid });
}
function resetFilters() {
  S.search = ""; S.kind = "all";
  const si = $("#searchInput"); if (si) si.value = "";
  renderAll({ preserve: false });
  const tb = $("#toolbar"); if (tb && !tb.classList.contains("hide")) { try { si.focus(); } catch {} }
}
async function cleanMissing() {
  if (!S.user) return;
  const ids = (S.missingCleanIds || []).slice();
  if (!ids.length) { hideNotice(); return; }
  let error;
  try { const r = await db.from("media").delete().in("id", ids).eq("user_id", S.user.id); error = r.error; } catch (e) { error = e; }
  if (error) { toast(errEs(error), "err"); return; }
  const set = new Set(ids);
  S.media = S.media.filter(m => !set.has(m.id));
  hideNotice();
  renderAll({ preserve: true });
  toast(ids.length === 1 ? "Registro sin archivo borrado" : `${ids.length} registros sin archivo borrados`, "ok");
}

/* --------------------------------------------------------------------------
   Enlaces directos (#media=<id>)
   -------------------------------------------------------------------------- */
function hashMediaId() {
  const h = location.hash || "";
  if (!h.startsWith("#media=")) return null;
  try { return decodeURIComponent(h.slice(7)) || null; } catch { return null; }
}
function handleHash() {
  const id = hashMediaId();
  if (!id || !S.user || !S.ready) return;
  if (S.lbOpen && S.lbId === id) return;
  const active = S.media.some(x => x.id === id);
  const inTrash = !active && S.trash.some(x => x.id === id);
  if (!active && !inTrash) { clearHashMedia(); toast("Ese recuerdo no existe o ya no está disponible.", "info"); return; }
  if (inTrash) {
    if (S.nav !== "trash" || S.search.trim() || S.kind !== "all") {
      if (S.lbOpen) closeLb();
      S.nav = "trash"; S.albumId = null; S.profileId = null; S.search = ""; S.kind = "all";
      renderAll({ preserve: false });
    }
    const tlist = S.trash.slice().sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    openLbById(id, tlist);
    return;
  }
  const listView = S.nav === "inicio" || S.nav === "fav" || S.nav === "album" || S.nav === "profile";
  if (!listView || !buildList().some(x => x.id === id)) {
    if (S.lbOpen) closeLb();
    S.nav = "inicio"; S.albumId = null; S.profileId = null; S.search = ""; S.kind = "all";
    renderAll({ preserve: false });
  }
  const list = buildList();
  openLbById(id, list.some(x => x.id === id) ? list : S.media.slice());
}

/* --------------------------------------------------------------------------
   Tiempo real (Supabase Realtime)
   -------------------------------------------------------------------------- */
function rtBump() {
  clearTimeout(S.rtTimer);
  S.rtTimer = setTimeout(() => { if (S.user) loadData(false); }, 1200);
}
function rtComments(payload) {
  const row = (payload && (payload.new || payload.old)) || null;
  const mid = row && row.media_id;
  if (!mid) return;
  if (S.lbOpen && S.lbId === mid) {
    clearTimeout(S.cmTimer);
    S.cmTimer = setTimeout(() => {
      const m = currentLb();
      if (S.lbOpen && m && m.id === mid) loadComments(m);
    }, 650);
    return;
  }
  if (payload.eventType !== "INSERT" && payload.eventType !== "DELETE") return;
  if (S.commentCounts[mid] == null && payload.eventType === "DELETE") return;
  S.commentCounts[mid] = Math.max(0, (S.commentCounts[mid] || 0) + (payload.eventType === "INSERT" ? 1 : -1));
  const m = S.media.find(x => x.id === mid);
  if (m) $$(`.tile[data-id="${mid}"] .tile-counters`).forEach(el => { el.innerHTML = tileCountersHTML(m); });
}
function startRT() {
  if (S.channel || !db || typeof db.channel !== "function") return;
  try {
    const cfg = { schema: "public" };
    S.channel = db.channel("galeria")
      .on("postgres_changes", Object.assign({ event: "*", table: "media" }, cfg), rtBump)
      .on("postgres_changes", Object.assign({ event: "*", table: "reactions" }, cfg), rtBump)
      .on("postgres_changes", Object.assign({ event: "*", table: "favorites" }, cfg), rtBump)
      .on("postgres_changes", Object.assign({ event: "*", table: "albums" }, cfg), rtBump)
      .on("postgres_changes", Object.assign({ event: "*", table: "profiles" }, cfg), rtBump)
      .on("postgres_changes", Object.assign({ event: "*", table: "comments" }, cfg), rtComments)
      .subscribe();
  } catch { S.channel = null; }
}
function stopRT() {
  clearTimeout(S.rtTimer); clearTimeout(S.cmTimer); S.rtTimer = null; S.cmTimer = null;
  if (S.channel && db) { try { db.removeChannel(S.channel); } catch {} }
  S.channel = null;
}

/* --------------------------------------------------------------------------
   Eventos de la interfaz
   -------------------------------------------------------------------------- */
function bindStatic() {
  /* Modal <dialog> */
  const md = $("#modal");
  if (md) {
    md.addEventListener("cancel", e => {
      e.preventDefault();
      if (md.dataset.dismissible !== "0") closeModal(null);
    });
    md.addEventListener("close", () => {
      if (modalResolve) { const r = modalResolve; modalResolve = null; md.innerHTML = ""; r(null); }
    });
    md.addEventListener("click", e => {
      if (e.target === md && md.dataset.dismissible !== "0") closeModal(null);
    });
  }

  /* Delegación global de clics */
  document.addEventListener("click", e => {
    const t = e.target;
    if (!t || !t.closest) return;
    const actEl = t.closest("[data-action]");
    if (actEl) {
      const act = actEl.dataset.action;
      switch (act) {
        case "upload": openFilePicker(); break;
        case "upload-here": openFilePicker(actEl.dataset.album || currentOwnAlbum() || null); break;
        case "new-album": closeDrawer(); openAlbumModal(null); break;
        case "themes": closeDrawer(); openThemesModal(); break;
        case "profile": if (S.user) { closeDrawer(); openProfile(S.user.id); } break;
        case "edit-profile": closeDrawer(); openEditProfile(); break;
        case "logout": closeDrawer(); logout(); break;
        case "edit-album": { const a = S.albums.find(x => x.id === S.albumId); if (a) { closeDrawer(); openAlbumModal(a); } break; }
        case "delete-album": { const a = S.albums.find(x => x.id === S.albumId); if (a) deleteAlbum(a); break; }
        case "empty-trash": emptyTrash(); break;
        case "edit-caption": editCaption(currentLb()); break;
        case "open-album": { const id = actEl.dataset.album; closeLb(); openAlbum(id); break; }
        case "clear-filters": resetFilters(); break;
        case "clean-missing": cleanMissing(); break;
        case "notice-close": hideNotice(); break;
        case "install": handleInstall(); break;
        case "shortcuts": closeDrawer(); openShortcutsModal(); break;
        case "select-mode": toggleSelectMode(); break;
      }
      return;
    }
    const navEl = t.closest("[data-nav]");
    if (navEl) { e.preventDefault(); go(navEl.dataset.nav); return; }
    const aq = t.closest("[data-album-quick]");
    if (aq) { openAlbum(aq.dataset.albumQuick); return; }
    const ao = t.closest("[data-album-open]");
    if (ao) { openAlbum(ao.dataset.albumOpen); return; }
    const ae = t.closest("[data-album-edit]");
    if (ae) { const a = S.albums.find(x => x.id === ae.dataset.albumEdit); if (a) openAlbumModal(a); return; }
    const ad = t.closest("[data-album-del]");
    if (ad) { const a = S.albums.find(x => x.id === ad.dataset.albumDel); if (a) deleteAlbum(a); return; }
    const hm = t.closest("[data-hm]");
    if (hm) {
      const id = hm.dataset.hm;
      const i = S.list.findIndex(m => m.id === id);
      if (i >= 0) openLbAt(S.list, i); else openLbById(id, S.media.slice());
      return;
    }
    const stb = t.closest("[data-story]");
    if (stb) { openStories(stb.dataset.story); return; }
    const spb = t.closest("[data-spot]");
    if (spb) { openSpotlight(spb.dataset.spot); return; }
  });

  /* Selección múltiple */
  const selectBtn = $("#selectBtn");
  if (selectBtn) selectBtn.onclick = toggleSelectMode;
  const selBar = $("#selBar");
  if (selBar) selBar.addEventListener("click", async e => {
    const b = e.target.closest("[data-sel]"); if (!b || b.disabled) return;
    const act = b.dataset.sel;
    if (act === "close" || act === "all") { runSelAction(act, b); return; }
    const lock = $$("button", selBar).filter(x => x.dataset.sel !== "close");
    lock.forEach(x => { x.disabled = true; });
    selBar.classList.add("busy");
    try { await runSelAction(act, b); }
    finally { selBar.classList.remove("busy"); lock.forEach(x => { x.disabled = false; }); }
  });

  /* Botones de azar */
  const topRandom = $("#topRandom"); if (topRandom) topRandom.onclick = openRandom;
  const heroRandom = $("#heroRandom"); if (heroRandom) heroRandom.onclick = openRandom;

  /* Instalación y conexión */
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); installPrompt = e; paintInstallUI();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null; paintInstallUI();
    toast("¡App instalada! Ya puedes abrirla desde tu inicio.", "ok", 3200);
  });
  paintInstallUI();
  updateNetStatus();

  /* Menú lateral móvil */
  const menuBtn = $("#menuBtn"); if (menuBtn) menuBtn.onclick = openDrawer;
  const dClose = $("#dClose"); if (dClose) dClose.onclick = closeDrawer;
  const dScrim = $("#drawerScrim"); if (dScrim) dScrim.onclick = closeDrawer;
  const dOrig = $("#dOrig");
  if (dOrig) dOrig.addEventListener("change", () => {
    S.orig = !!dOrig.checked; lsSet("orig", S.orig ? "1" : "0");
    toast(S.orig ? "Las fotos se subirán en calidad original, sin reducir." : "Las fotos grandes se optimizarán antes de subir.", "info", 2800);
  });

  /* Acceso */
  const authTabs = $("#authTabs");
  if (authTabs) authTabs.addEventListener("click", e => {
    const b = e.target.closest("[data-tab]");
    if (b && b.dataset.tab !== authMode) setAuthMode(b.dataset.tab);
  });
  const authFoot = $("#authFoot");
  if (authFoot) authFoot.addEventListener("click", e => {
    if (!e.target.closest("#aSwitch")) return;
    e.preventDefault();
    setAuthMode(authMode === "in" ? "up" : "in");
    const f = authMode === "up" ? $("#aName") : $("#aMail");
    if (f) setTimeout(() => { try { f.focus(); } catch {} }, 30);
  });
  const authForm = $("#authForm");
  if (authForm) authForm.addEventListener("submit", e => { e.preventDefault(); doAuth(); });
  const aEye = $("#aEye");
  if (aEye) aEye.addEventListener("click", () => {
    const p = $("#aPass"); if (!p) return;
    const showPw = p.type === "password";
    p.type = showPw ? "text" : "password";
    const u = aEye.querySelector("use"); if (u) u.setAttribute("href", showPw ? "#i-eye-off" : "#i-eye");
    aEye.setAttribute("aria-label", showPw ? "Ocultar contraseña" : "Mostrar contraseña");
  });
  const aForgot = $("#aForgot");
  if (aForgot) aForgot.addEventListener("click", async e => {
    e.preventDefault();
    const mailEl = $("#aMail");
    const mail = ((mailEl && mailEl.value) || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) {
      setAuthMsg("Escribe primero tu correo arriba y vuelve a pulsar «¿Olvidaste tu contraseña?».", "err");
      if (mailEl) mailEl.focus();
      return;
    }
    aForgot.style.pointerEvents = "none"; aForgot.style.opacity = ".6";
    setAuthMsg("Enviando enlace de recuperación…", "");
    let error = null;
    try { const r = await db.auth.resetPasswordForEmail(mail, { redirectTo: location.origin + location.pathname }); error = r && r.error; }
    catch (er) { error = er; }
    aForgot.style.pointerEvents = ""; aForgot.style.opacity = "";
    if (error) { setAuthMsg(errEs(error), "err"); return; }
    setAuthMsg("Te enviamos un enlace para restablecer la contraseña. Revisa tu correo (y la carpeta de spam).", "ok");
  });

  /* Buscador y filtros */
  const si = $("#searchInput");
  const sc = $("#searchClear");
  if (si) {
    si.addEventListener("input", () => {
      S.search = si.value;
      if (sc) sc.classList.toggle("hide", !si.value);
      clearTimeout(S.searchTimer);
      S.searchTimer = setTimeout(() => { if (S.user && S.nav !== "albums") renderList({ preserve: false }); }, 160);
    });
    si.addEventListener("keydown", e => {
      if (e.key === "Escape" && si.value) { e.stopPropagation(); si.value = ""; S.search = ""; if (sc) sc.classList.add("hide"); renderList({ preserve: false }); }
    });
  }
  if (sc) sc.addEventListener("click", () => {
    S.search = "";
    if (si) { si.value = ""; si.focus(); }
    sc.classList.add("hide");
    renderList({ preserve: false });
  });
  const kindSeg = $("#kindSeg");
  if (kindSeg) kindSeg.addEventListener("click", e => {
    const b = e.target.closest("[data-kind]"); if (!b) return;
    S.kind = b.dataset.kind;
    renderList({ preserve: false });
  });
  const sortSel = $("#sortSel");
  if (sortSel) sortSel.addEventListener("change", () => { S.sort = sortSel.value; renderList({ preserve: false }); });
  const viewBtn = $("#viewBtn");
  if (viewBtn) viewBtn.addEventListener("click", () => {
    S.view = S.view === "grid" ? "time" : "grid";
    lsSet("vista", S.view);
    renderList({ preserve: false });
  });
  const densBtn = $("#densityBtn");
  if (densBtn) densBtn.addEventListener("click", () => {
    S.density = S.density === "compact" ? "comfy" : "compact";
    lsSet("dens", S.density);
    renderList({ preserve: false });
  });
  const topRefresh = $("#topRefresh");
  if (topRefresh) topRefresh.addEventListener("click", async () => {
    if (!S.user || S.loading) return;
    topRefresh.disabled = true; topRefresh.classList.add("spin");
    try { await loadData(false); } catch {}
    topRefresh.disabled = false; topRefresh.classList.remove("spin");
    if ($("#notice").classList.contains("hide")) toast("Galería actualizada", "ok", 1600);
  });

  /* Botón de la vista vacía */
  const emptyAction = $("#emptyAction");
  if (emptyAction) emptyAction.addEventListener("click", () => {
    const act = emptyAction.dataset.act;
    if (act === "upload") openFilePicker();
    else if (act === "upload-here") openFilePicker(S.albumId || currentOwnAlbum() || null);
    else if (act === "clear") resetFilters();
    else if (act === "inicio") go("inicio");
  });

  /* Rejilla de recuerdos */
  const grid = $("#grid");
  if (grid) {
    grid.addEventListener("click", e => {
      const tile = e.target.closest(".tile"); if (!tile) return;
      if (selectPress.at && Date.now() - selectPress.at < 550) { e.preventDefault(); selectPress.at = 0; return; }
      const id = tile.dataset.id;
      const m = (S.nav === "trash" ? S.trash : S.media).find(x => x.id === id) || S.list.find(x => x.id === id) || S.trash.find(x => x.id === id);
      if (!m) return;
      if (S.selectMode) { e.preventDefault(); toggleSelected(id); return; }
      if (e.target.closest("[data-tile-fav]")) { toggleFav(m); return; }
      if (e.target.closest("[data-tile-dl]")) { download(m); return; }
      if (e.target.closest("[data-tile-author]")) { openProfile(m.user_id); return; }
      if (e.target.closest("[data-tile-restore]")) { restoreTrash(m); return; }
      if (e.target.closest("[data-tile-purge]")) { purgeOne(m); return; }
      if (S.nav === "trash") return;
      const i = Number(tile.dataset.i);
      const at = isNaN(i) ? S.list.findIndex(x => x.id === id) : i;
      if (at >= 0) openLbAt(S.list, at);
    });
    grid.addEventListener("keydown", e => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const tile = e.target.closest(".tile");
      if (!tile || e.target !== tile) return;
      e.preventDefault();
      if (S.selectMode) { if (tile.dataset.id) toggleSelected(tile.dataset.id); return; }
      if (S.nav === "trash") return;
      const i = Number(tile.dataset.i);
      if (i >= 0 && S.list[i]) openLbAt(S.list, i);
    });
    grid.addEventListener("pointerdown", e => {
      if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
      if (e.button != null && e.button > 0) return;
      const tile = e.target.closest(".tile"); if (!tile) return;
      if (e.target.closest("button")) return;
      const id = tile.dataset.id; if (!id) return;
      clearTimeout(selectPress.timer);
      selectPress.id = id; selectPress.x = e.clientX; selectPress.y = e.clientY;
      selectPress.timer = setTimeout(() => {
        selectPress.timer = null;
        const cur = selectPress.id; if (!cur || !S.user) return;
        selectPress.at = Date.now();
        if (!S.selectMode) enterSelectMode();
        if (S.selectMode && !S.selected.has(cur)) toggleSelected(cur);
        try { if (navigator.vibrate) navigator.vibrate(12); } catch {}
      }, 520);
    });
    const cancelPress = e => {
      if (!selectPress.timer) return;
      if (e && e.type === "pointermove" && Math.hypot(e.clientX - selectPress.x, e.clientY - selectPress.y) < 12) return;
      clearTimeout(selectPress.timer); selectPress.timer = null; selectPress.id = null;
    };
    grid.addEventListener("pointermove", cancelPress, { passive: true });
    grid.addEventListener("pointerup", cancelPress, { passive: true });
    grid.addEventListener("pointercancel", cancelPress, { passive: true });
    grid.addEventListener("pointerleave", cancelPress, { passive: true });
    const retryCount = new WeakMap();
    grid.addEventListener("error", e => {
      const el = e.target;
      if (!el || (el.tagName !== "IMG" && el.tagName !== "VIDEO")) return;
      const n = retryCount.get(el) || 0;
      if (n >= 3) return;
      retryCount.set(el, n + 1);
      const raw = el.getAttribute("src") || el.dataset.src || "";
      if (!raw) return;
      setTimeout(() => {
        try {
          const u = new URL(raw, location.href);
          u.searchParams.set("r", String(n + 1));
          el.src = u.toString();
        } catch {}
      }, 500 * (n + 1));
    }, true);
  }

  /* Visor (lightbox) */
  const lb = $("#lb");
  const lbClose = $("#lbClose"); if (lbClose) lbClose.onclick = closeLb;
  const lbBack = $("#lbBackdrop"); if (lbBack) lbBack.onclick = closeLb;
  const lbStage = $("#lbStage");
  if (lbStage) lbStage.addEventListener("click", e => { if (e.target === lbStage) closeLb(); });
  const lbPrev = $("#lbPrev"), lbNext = $("#lbNext");
  if (lbPrev) lbPrev.onclick = () => { const i = lbIndex(); if (i > 0) openLb(i - 1); };
  if (lbNext) lbNext.onclick = () => { const i = lbIndex(); if (i >= 0 && i < S.lbList.length - 1) openLb(i + 1); };
  const lbMedia = $("#lbMedia");
  if (lbMedia) {
    lbMedia.addEventListener("click", e => {
      if (!S.lbOpen) return;
      const m = currentLb(); if (!m || m.kind !== "image") return;
      if (!e.target || e.target.tagName !== "IMG") return;
      if (e.detail > 1) return;
      if (Z.draggedAt && Date.now() - Z.draggedAt < 450) return;
      const cx = e.clientX, cy = e.clientY;
      clearTimeout(Z.clickTimer);
      Z.clickTimer = setTimeout(() => {
        Z.clickTimer = 0;
        if (!S.lbOpen) return;
        toggleZoom({ clientX: cx, clientY: cy });
      }, 210);
    });
    lbMedia.addEventListener("dblclick", e => {
      if (!S.lbOpen) return;
      const m = currentLb(); if (!m || m.kind !== "image") return;
      if (!e.target || e.target.tagName !== "IMG") return;
      e.preventDefault();
      clearTimeout(Z.clickTimer); Z.clickTimer = 0;
      if (Z.s > 1.01) resetZoom();
      else toggleZoom(e);
    });
    lbMedia.addEventListener("wheel", e => { if (S.lbOpen) zoomWheel(e); }, { passive: false });
    lbMedia.addEventListener("pointerdown", zoomPointerDown);
  }
  window.addEventListener("pointermove", e => { if (S.lbOpen && Z.pointers.size) zoomPointerMove(e); });
  window.addEventListener("pointerup", e => { if (Z.pointers.size) zoomPointerUp(e); });
  window.addEventListener("pointercancel", e => { if (Z.pointers.size) zoomPointerUp(e); });
  document.addEventListener("fullscreenchange", paintFullBtn);
  const lbZoom = $("#lbZoom");
  if (lbZoom) lbZoom.onclick = () => { const m = currentLb(); if (m && m.kind === "image") toggleZoom(); };
  const lbSlide = $("#lbSlideshow"); if (lbSlide) lbSlide.onclick = toggleSlideshow;
  const lbRandom = $("#lbRandom"); if (lbRandom) lbRandom.onclick = randomLb;
  const lbFull = $("#lbFull"); if (lbFull) lbFull.onclick = toggleFullscreen;
  const lbKeys = $("#lbKeys"); if (lbKeys) lbKeys.onclick = openShortcutsModal;
  const lbAvBtn = $("#lbAvBtn"), lbName = $("#lbName");
  const authorClick = () => { const m = currentLb(); if (m) openProfile(m.user_id); };
  if (lbAvBtn) lbAvBtn.onclick = authorClick;
  if (lbName) lbName.onclick = authorClick;
  const lbRx = $("#lbRx");
  if (lbRx) lbRx.addEventListener("click", e => {
    const b = e.target.closest("[data-rx]"); if (!b) return;
    const m = currentLb(); if (m) react(m, b.dataset.rx);
  });
  const lbActions = $("#lbActions");
  if (lbActions) lbActions.addEventListener("click", e => {
    const b = e.target.closest("[data-lb]"); if (!b) return;
    const m = currentLb(); if (!m) return;
    const k = b.dataset.lb;
    if (k === "download") download(m);
    else if (k === "fav") toggleFav(m);
    else if (k === "copy") copyLink(m);
    else if (k === "share") shareMedia(m);
    else if (k === "delete") deleteMedia(m);
  });
  const lbCmList = $("#lbCmList");
  if (lbCmList) lbCmList.addEventListener("click", e => {
    const b = e.target.closest("[data-cm-del]"); if (b) deleteComment(b.dataset.cmDel);
  });
  const lbCmForm = $("#lbCmForm");
  if (lbCmForm) lbCmForm.addEventListener("submit", e => {
    e.preventDefault();
    const m = currentLb(); if (m) sendComment(m);
  });
  if (lb) {
    lb.addEventListener("touchstart", e => {
      if (!S.lbOpen || !e.touches || e.touches.length !== 1) { S.touchX = 0; return; }
      const t = e.target;
      if (!t || !t.closest) { S.touchX = 0; return; }
      if (t.closest("#lbPanel") || t.closest(".lb-top") || t.closest("button") || (lbMedia && lbMedia.classList.contains("zoomed"))) { S.touchX = 0; return; }
      S.touchX = e.touches[0].clientX; S.touchY = e.touches[0].clientY;
    }, { passive: true });
    lb.addEventListener("touchend", e => {
      if (!S.lbOpen || !S.touchX) return;
      const t = e.changedTouches && e.changedTouches[0];
      const sx = S.touchX, sy = S.touchY; S.touchX = 0; S.touchY = 0;
      if (!t) return;
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      const i = lbIndex();
      if (dx < 0 && i >= 0 && i < S.lbList.length - 1) openLb(i + 1);
      else if (dx > 0 && i > 0) openLb(i - 1);
    }, { passive: true });
  }

  /* Historias */
  const stCloseBtn = $("#stClose"); if (stCloseBtn) stCloseBtn.onclick = () => closeStories();
  const stPauseBtn = $("#stPause"); if (stPauseBtn) stPauseBtn.onclick = stTogglePause;
  const stMuteBtn = $("#stMute"); if (stMuteBtn) stMuteBtn.onclick = stToggleMute;
  const stPrevBtn = $("#stPrev"); if (stPrevBtn) stPrevBtn.onclick = () => stPrev();
  const stNextBtn = $("#stNext"); if (stNextBtn) stNextBtn.onclick = () => stNext();
  const stReplyF = $("#stReplyForm");
  if (stReplyF) stReplyF.addEventListener("submit", e => stReply(e));
  const stReactBox = $("#stReact");
  if (stReactBox) stReactBox.addEventListener("click", e => {
    const b = e.target.closest("[data-st-rx]"); if (!b) return;
    stReact(b.dataset.stRx);
  });
  const stOpenBtn = $("#stOpenLb"); if (stOpenBtn) stOpenBtn.onclick = openCurrentInLb;
  const stAvBtn = $("#stAv"); if (stAvBtn) stAvBtn.onclick = stOpenProfile;
  const stStage = $("#stStage");
  if (stStage) {
    let sx = 0, sy = 0, st0 = 0;
    stStage.addEventListener("touchstart", e => {
      if (!ST.open || !e.touches || e.touches.length !== 1) { sx = 0; return; }
      const t = e.target;
      if (t && t.closest && t.closest("button, input, form, video")) { sx = 0; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st0 = Date.now();
    }, { passive: true });
    stStage.addEventListener("touchend", e => {
      if (!ST.open || !sx) return;
      const t = e.changedTouches && e.changedTouches[0];
      const x0 = sx, y0 = sy; sx = 0; sy = 0;
      if (!t || Date.now() - st0 > 900) return;
      const dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      if (dx < 0) stNext(); else stPrev();
    }, { passive: true });
  }

  /* Teclado */
  document.addEventListener("keydown", e => {
    const modal = $("#modal");
    if (modal && modal.open) return;
    const tgt = e.target || {};
    const tag = String(tgt.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select" || !!tgt.isContentEditable;
    const mod = e.ctrlKey || e.metaKey || e.altKey;
    const drawer = $("#drawer");
    if (ST.open) {
      if (e.key === "Escape") {
        if (typing) { try { tgt.blur(); } catch {} return; }
        e.preventDefault(); closeStories(); return;
      }
      if (typing) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); stPrev(); return; }
      if (e.key === "ArrowRight") { e.preventDefault(); stNext(); return; }
      if (e.key === " " && tag !== "button" && tag !== "a") { e.preventDefault(); stTogglePause(); return; }
      if ((e.key === "m" || e.key === "M") && !mod) { e.preventDefault(); stToggleMute(); return; }
      if (e.key === "?") { e.preventDefault(); openShortcutsModal(); return; }
      return;
    }
    if (e.key === "Escape") {
      if (drawer && !drawer.classList.contains("hide")) { closeDrawer(); return; }
      if (S.lbOpen) {
        if (typing) { try { tgt.blur(); } catch {} return; }
        closeLb(); return;
      }
      if (typing) {
        const inp = $("#searchInput");
        if (tgt === inp) {
          if (inp.value) { inp.value = ""; S.search = ""; if (sc) sc.classList.add("hide"); renderList({ preserve: false }); }
          else inp.blur();
        } else { try { tgt.blur(); } catch {} }
        return;
      }
      if (S.selectMode) { exitSelectMode(); return; }
      return;
    }
    if (S.lbOpen) {
      if (typing) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); const i = lbIndex(); if (i > 0) openLb(i - 1); return; }
      if (e.key === "ArrowRight") { e.preventDefault(); const i = lbIndex(); if (i >= 0 && i < S.lbList.length - 1) openLb(i + 1); return; }
      if (e.key === " " && !mod && tag !== "button" && tag !== "a" && tag !== "video" && tag !== "input" && tag !== "textarea") { e.preventDefault(); toggleSlideshow(); return; }
      if (!mod && (e.key === "+" || e.key === "=")) { e.preventDefault(); zoomStep(1); return; }
      if (!mod && (e.key === "-" || e.key === "_")) { e.preventDefault(); zoomStep(-1); return; }
      if (!mod && e.key === "0") { e.preventDefault(); resetZoom(); return; }
      if (!mod && (e.key === "f" || e.key === "F")) { e.preventDefault(); toggleFullscreen(); return; }
      if (!mod && (e.key === "r" || e.key === "R")) { randomLb(); return; }
      if (e.key === "?") { e.preventDefault(); openShortcutsModal(); return; }
      return;
    }
    if (!S.user) return;
    const focusSearch = () => {
      const tb = $("#toolbar");
      if (!tb || tb.classList.contains("hide")) return false;
      const input = $("#searchInput");
      if (!input) return false;
      e.preventDefault(); input.focus(); input.select();
      return true;
    };
    if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { focusSearch(); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "k" || e.key === "K")) { focusSearch(); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "a" || e.key === "A") && S.selectMode && !typing) { e.preventDefault(); selectAllVisible(); return; }
    if (typing || mod) return;
    if (e.key === "?") { e.preventDefault(); openShortcutsModal(); return; }
    if (e.key === "s" || e.key === "S") { if (S.nav !== "albums") { e.preventDefault(); toggleSelectMode(); } return; }
    if (e.key === "r" || e.key === "R") { e.preventDefault(); openRandom(); return; }
  });

  /* Selección de archivos y cola de subida */
  const file = $("#file");
  if (file) file.addEventListener("change", () => {
    if (file.files && file.files.length) handleFiles(file.files);
    file.value = "";
  });
  const avatarFile = $("#avatarFile");
  if (avatarFile) avatarFile.addEventListener("change", () => {
    const f = avatarFile.files && avatarFile.files[0];
    if (f) applyAvatarFile(f);
    avatarFile.value = "";
  });
  const upAlbum = $("#upAlbum");
  if (upAlbum) upAlbum.addEventListener("change", () => { U.albumId = upAlbum.value || null; });
  const upClose = $("#upClose");
  if (upClose) upClose.onclick = () => {
    const up = $("#uploader"); if (up) up.classList.add("hide");
    if (!U.pumping && U.queue.every(it => it.status === "done" || it.status === "err")) clearUploadQueue();
  };
  const upRetry = $("#upRetry"); if (upRetry) upRetry.onclick = retryFailedUploads;

  /* Arrastrar y soltar archivos */
  const isFileDrag = e => {
    const dt = e.dataTransfer;
    if (!dt) return false;
    if (dt.types) { for (let i = 0; i < dt.types.length; i++) if (dt.types[i] === "Files") return true; }
    return false;
  };
  const canDrop = () => {
    const m = $("#modal");
    return !!S.user && !(m && m.open) && !S.lbOpen;
  };
  window.addEventListener("dragenter", e => {
    if (!isFileDrag(e) || !canDrop()) return;
    e.preventDefault();
    S.dragDepth++;
    const d = $("#drop"); if (d) d.classList.remove("hide");
  });
  window.addEventListener("dragover", e => {
    if (!isFileDrag(e)) return;
    if (!canDrop()) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  });
  window.addEventListener("dragleave", e => {
    if (!S.dragDepth) return;
    S.dragDepth = Math.max(0, S.dragDepth - 1);
    if (!S.dragDepth) { const d = $("#drop"); if (d) d.classList.add("hide"); }
  });
  window.addEventListener("drop", e => {
    if (!isFileDrag(e) && !S.dragDepth) return;
    S.dragDepth = 0;
    const d = $("#drop"); if (d) d.classList.add("hide");
    if (!canDrop()) return;
    e.preventDefault();
    const files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length) handleFiles(files);
  });

  /* Aviso al cerrar con subidas en curso */
  window.addEventListener("beforeunload", e => {
    if (U.pumping || S.uploading) { e.preventDefault(); e.returnValue = ""; return ""; }
  });

  /* Carga infinita */
  const sentinel = $("#sentinel");
  if (sentinel && "IntersectionObserver" in window) {
    const fill = () => {
      if (!S.user || S.lbOpen) return;
      maybeMore();
      const s = $("#sentinel");
      if (s && S.user && S.drawn < S.list.length && s.getBoundingClientRect().top <= window.innerHeight + 900) setTimeout(fill, 70);
    };
    const io = new IntersectionObserver(es => {
      if (es.some(en => en.isIntersecting)) fill();
    }, { rootMargin: "700px 0px" });
    io.observe(sentinel);
  }

  /* Actualización automática y al volver a la pestaña */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !S.user || S.lbOpen || ST.open || S.uploading || U.pumping) return;
    if (Date.now() - S.lastLoad > 60000) loadData(false);
  });
  setInterval(() => {
    if (!S.user || document.hidden || S.lbOpen || ST.open || S.uploading || U.pumping) return;
    if (Date.now() - S.lastLoad > 5 * 60000) loadData(false);
  }, 60000);

  /* Conexión */
  window.addEventListener("offline", () => {
    updateNetStatus();
    toast("Te quedaste sin conexión. Algunas acciones pueden fallar.", "err", 4200);
  });
  window.addEventListener("online", () => {
    updateNetStatus();
    if (!S.user) return;
    toast("Conexión restablecida", "ok", 2200);
    if (!S.lbOpen && !ST.open && !U.pumping) loadData(false);
  });

  /* Ajustes de ventana */
  window.addEventListener("resize", () => {
    if (S.lbOpen && Z.s > 1) zoomApply();
  });

  /* Enlaces directos */
  window.addEventListener("hashchange", () => { handleHash(); });
}

/* --------------------------------------------------------------------------
   Arranque
   -------------------------------------------------------------------------- */
function registerSW() {
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
  const go = () => { try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch {} };
  if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
}
function boot() {
  applyTheme();
  bindStatic();
  setAuthMode("in");
  updateViewButtons();
  const url = String(SUPABASE_URL || "").trim();
  const key = String(SUPABASE_ANON_KEY || "").trim();
  const placeholder = !url || !key || key.length < 40 || /TU_|YOUR_|PEGA|AQUI|AQUÍ|xxxx|placeholder/i.test(url + " " + key) || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(url);
  if (placeholder) {
    hideSplash();
    show("#setup", true);
    return;
  }
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    fatal("No se pudo cargar la librería de Supabase. Comprueba tu conexión a internet y recarga la página.");
    return;
  }
  try {
    db = window.supabase.createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  } catch (e) {
    fatal("No se pudo conectar con Supabase: " + ((e && e.message) || e));
    return;
  }
  registerSW();
  initAuth();
  setTimeout(() => {
    hideSplash();
    const anyVisible = ["#auth", "#app", "#setup", "#fatal"].some(s => { const el = $(s); return el && !el.classList.contains("hide"); });
    if (!anyVisible && !S.user) { show("#auth", true); setAuthMode("in"); }
  }, 5000);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
else boot();

})();
