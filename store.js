// Datenspeicher.
// - Lokaler Modus (config.js leer): alles nur im Browser, mehrere Profile auf einem Gerät.
// - Cloud-Modus (config.js ausgefüllt): Login über Supabase. Jede Person hat ein eigenes
//   Konto und sieht nur ihre eigenen Daten. Änderungen werden sofort lokal gespeichert
//   (funktioniert also auch ohne Netz im Studio) und im Hintergrund hochgeladen.

import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const LOCAL_KEY = 'gymlog.v1';
const CLOUD_PREFIX = 'gymlog.cloud.';
const LAST_USER = 'gymlog.lastUser';
const TABLE = 'gymlog_data';

const empty = () => ({ profiles: [], active: null, data: {} });
const emptyDoc = () => ({ profile: null, plan: null, sessions: [], custom: [], notes: {}, body: [], diary: {}, settings: {} });

export const cloudEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let state = empty();
let client = null;
let user = null;           // { id, email } im Cloud-Modus
let sync = 'ok';           // ok | pending | offline | error
let pushTimer = null;
const listeners = new Set();
const syncListeners = new Set();

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export function onChange(fn) { listeners.add(fn); }
export function onSync(fn) { syncListeners.add(fn); }
export function syncStatus() { return sync; }
export function currentUser() { return user; }
function setSync(s) { if (s !== sync) { sync = s; syncListeners.forEach(fn => fn(s)); } }

// ---------- Start ----------
// Liefert { needsLogin: true } wenn im Cloud-Modus niemand angemeldet ist.
export async function init() {
  if (!cloudEnabled) {
    try { state = JSON.parse(localStorage.getItem(LOCAL_KEY)) || empty(); } catch { state = empty(); }
    return { needsLogin: false };
  }
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await client.auth.getSession();
    if (!data.session) return { needsLogin: true };
    await startUser(data.session.user);
  } catch {
    // Offline beim ersten Laden: mit den zuletzt gespeicherten Daten weitermachen
    const last = localStorage.getItem(LAST_USER);
    if (!last) return { needsLogin: true, offline: true };
    user = JSON.parse(last);
    applyDoc(readCache().doc);
    setSync('offline');
  }
  window.addEventListener('online', () => flush());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  return { needsLogin: false };
}

export async function signIn(email, password) {
  if (!client) throw new Error('Keine Verbindung zum Server. Prüfe dein Internet.');
  let res;
  try { res = await client.auth.signInWithPassword({ email, password }); }
  catch { throw new Error('Keine Verbindung zum Server. Prüfe dein Internet.'); }
  const { data, error } = res;
  if (error) {
    const m = error.message || '';
    if (m === 'Invalid login credentials') throw new Error('E-Mail oder Passwort stimmt nicht.');
    if (m === 'Email not confirmed') throw new Error('Die E-Mail-Adresse ist noch nicht bestätigt.');
    if (/fetch|network/i.test(m) || error.status === 0) throw new Error('Keine Verbindung zum Server. Prüfe dein Internet.');
    throw new Error(m);
  }
  await startUser(data.user);
}

export async function signOut() {
  await flush();
  if (sync === 'pending' || sync === 'offline') throw new Error('Noch nicht alles hochgeladen. Bitte mit Internet erneut versuchen.');
  await client?.auth.signOut();
  localStorage.removeItem(CLOUD_PREFIX + user.id);
  localStorage.removeItem(LAST_USER);
  user = null; state = empty();
}

async function startUser(u) {
  user = { id: u.id, email: u.email };
  localStorage.setItem(LAST_USER, JSON.stringify(user));
  const cache = readCache();
  applyDoc(cache.doc);
  await pullAndMerge();
}

// ---------- Abgleich ----------
function readCache() {
  try { return JSON.parse(localStorage.getItem(CLOUD_PREFIX + user.id)) || { doc: emptyDoc(), savedAt: null, dirty: false }; }
  catch { return { doc: emptyDoc(), savedAt: null, dirty: false }; }
}
function writeCache(doc, dirty) {
  localStorage.setItem(CLOUD_PREFIX + user.id, JSON.stringify({ doc, savedAt: new Date().toISOString(), dirty }));
}
function toDoc() {
  const d = state.data[user.id] || { plan: null, sessions: [], custom: [] };
  const p = state.profiles[0];
  return { profile: p ? { name: p.name, color: p.color } : null, plan: d.plan, sessions: d.sessions, custom: d.custom, notes: d.notes || {}, body: d.body || [], diary: d.diary || {}, settings: d.settings || {} };
}
function applyDoc(doc) {
  doc = Object.assign(emptyDoc(), doc || {});
  state = {
    profiles: doc.profile ? [{ id: user.id, name: doc.profile.name, color: doc.profile.color }] : [],
    active: doc.profile ? user.id : null,
    data: { [user.id]: { plan: doc.plan, sessions: doc.sessions || [], custom: doc.custom || [], notes: doc.notes || {}, body: doc.body || [], diary: doc.diary || {}, settings: doc.settings || {} } },
  };
}

async function pullAndMerge() {
  const local = readCache();
  try {
    const { data, error } = await client.from(TABLE).select('data, updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    const localNewer = local.dirty && (!data || new Date(local.savedAt) > new Date(data.updated_at));
    if (data && !localNewer) {
      applyDoc(data.data);
      writeCache(data.data, false);
      setSync('ok');
    } else {
      applyDoc(local.doc);
      await push();
    }
  } catch {
    setSync('offline');
  }
}

async function push() {
  if (!client || !user) return;
  const doc = toDoc();
  try {
    const { error } = await client.from(TABLE).upsert({ user_id: user.id, data: doc, updated_at: new Date().toISOString() });
    if (error) throw error;
    writeCache(doc, false);
    setSync('ok');
  } catch {
    setSync(navigator.onLine ? 'error' : 'offline');
  }
}

async function flush() {
  if (!cloudEnabled || !user) return;
  clearTimeout(pushTimer);
  if (readCache().dirty) await push();
}

// Beim Zurückkehren in die App: neue Daten von anderen Geräten holen
async function refresh() {
  if (!client || !user) return;
  if (readCache().dirty) { await push(); return; }
  if (activeSession()) return; // laufendes Training nicht überschreiben
  const before = JSON.stringify(toDoc());
  await pullAndMerge();
  if (JSON.stringify(toDoc()) !== before) listeners.forEach(fn => fn());
}

function save() {
  if (!cloudEnabled) {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
    return;
  }
  writeCache(toDoc(), true);
  setSync('pending');
  clearTimeout(pushTimer);
  pushTimer = setTimeout(push, 800);
  saveListeners.forEach(fn => fn());
}

// ---------- Profile ----------
export function profiles() { return state.profiles; }
export function activeProfile() { return state.profiles.find(p => p.id === state.active) || null; }
export function addProfile(name, color) {
  if (cloudEnabled) {
    // Im Cloud-Modus gehört genau ein Profil zum Konto
    state.profiles = [{ id: user.id, name, color }];
    state.active = user.id;
    state.data[user.id] ||= { plan: null, sessions: [], custom: [] };
    save();
    return state.profiles[0];
  }
  const p = { id: uid(), name, color };
  state.profiles.push(p);
  state.data[p.id] = { plan: null, sessions: [], custom: [] };
  state.active = p.id;
  save();
  return p;
}
export function setActive(id) { state.active = id; save(); }

function me() {
  const d = state.data[state.active];
  if (!d) throw new Error('Kein Profil aktiv');
  return d;
}

// ---------- Plan ----------
export function plan() { return me().plan; }
export function setPlan(p) { me().plan = p; save(); }

// ---------- Eigene Übungen ----------
export function customExercises() { return state.active ? me().custom : []; }
export function addCustomExercise(ex) { me().custom.push(ex); save(); }

// ---------- Notizen zu Übungen ----------
export function note(exId) { return state.active ? (me().notes || {})[exId] || '' : ''; }
export function setNote(exId, text) {
  const d = me(); d.notes ||= {};
  if (text) d.notes[exId] = text; else delete d.notes[exId];
  save();
}

// ---------- Körperdaten ----------
// Einträge { id, date, weight, fat, waist, chest, arm, hip } – alle Werte optional
export function bodyLog() { return state.active ? [...(me().body || [])].sort((a, b) => new Date(a.date) - new Date(b.date)) : []; }
export function addBody(entry) { const d = me(); d.body ||= []; d.body.push({ id: uid(), ...entry }); save(); }
export function deleteBody(id) { const d = me(); d.body = (d.body || []).filter(x => x.id !== id); save(); }

// ---------- Einstellungen pro Profil ----------
export function setting(k) { return state.active ? (me().settings || {})[k] : undefined; }
export function setSetting(k, v) { const d = me(); d.settings ||= {}; d.settings[k] = v; save(); }

// ---------- Tagebuch (Zyklus, Essen, Beschwerden) ----------
// Schlüssel: Datum 'JJJJ-MM-TT'. Eintrag: { period: 'leicht'|'mittel'|'stark', breakfast, lunch, dinner, complaints, tags: [] }
export function diary() { return state.active ? (me().diary || {}) : {}; }
export function diaryDay(key) { return diary()[key] || {}; }
export function setDiaryDay(key, entry) {
  const d = me(); d.diary ||= {};
  const clean = {};
  for (const [k, v] of Object.entries(entry)) {
    if (Array.isArray(v) ? v.length : (v !== undefined && v !== null && String(v).trim() !== '')) clean[k] = typeof v === 'string' ? v.trim() : v;
  }
  if (Object.keys(clean).length) d.diary[key] = clean; else delete d.diary[key];
  save();
}

// ---------- Trainingseinheiten ----------
export function sessions() { return me().sessions; }
export function activeSession() { return state.active ? me().sessions.find(s => !s.finished) || null : null; }
export function saveSession(s) {
  const list = me().sessions;
  const i = list.findIndex(x => x.id === s.id);
  if (i >= 0) list[i] = s; else list.push(s);
  save();
}
export function deleteSession(id) {
  const d = me();
  d.sessions = d.sessions.filter(s => s.id !== id);
  save();
}

// Verlauf einer Übung (abgeschlossene Sätze), neueste zuerst.
export function historyFor(exId, excludeSessionId) {
  return me().sessions
    .filter(s => s.id !== excludeSessionId)
    .flatMap(s => s.entries.filter(e => e.exId === exId).map(e => ({
      date: s.date, sessionId: s.id, light: !!e.light,
      sets: e.sets.filter(x => x.done && !x.warm),
    })))
    .filter(h => h.sets.length)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

// ---------- Umzug lokaler Daten ins Konto ----------
// Profile, die vor dem Login nur auf diesem Gerät gespeichert wurden.
export function localProfiles() {
  try {
    const old = JSON.parse(localStorage.getItem(LOCAL_KEY));
    return (old?.profiles || []).map(p => ({ ...p, count: old.data[p.id]?.sessions?.length || 0 }));
  } catch { return []; }
}
export function adoptLocalProfile(id) {
  const old = JSON.parse(localStorage.getItem(LOCAL_KEY));
  const p = old.profiles.find(x => x.id === id);
  const d = old.data[id] || {};
  applyDoc({ profile: { name: p.name, color: p.color }, plan: d.plan, sessions: d.sessions || [], custom: d.custom || [], notes: d.notes || {}, body: d.body || [], diary: d.diary || {}, settings: d.settings || {} });
  save();
}

// ---------- Partner (nur Cloud-Modus, braucht setup-partner.sql) ----------
// Geteilt wird nur eine Zusammenfassung in gymlog_shared, die die App selbst zusammenstellt.
const SHARED_TABLE = 'gymlog_shared';
const saveListeners = new Set();
export function onSaved(fn) { saveListeners.add(fn); }
const PARTNER_CODES = ['already_paired', 'already_linked', 'invalid_code', 'own_code', 'too_many', 'not_linked'];
function partnerError(error) {
  const m = error?.message || '';
  if (/gymlog_|schema cache|does not exist|PGRST20|PGRST202/i.test(m) && !PARTNER_CODES.some(k => m.includes(k))) return new Error('setup');
  for (const k of PARTNER_CODES) if (m.includes(k)) return new Error(k);
  if (/fetch|network/i.test(m) || !navigator.onLine) return new Error('offline');
  return new Error(m || 'error');
}
async function rpc(name, args) {
  if (!client || !user) throw new Error('offline');
  let res; try { res = await client.rpc(name, args); } catch { throw new Error('offline'); }
  if (res.error) throw partnerError(res.error);
  return res.data;
}
export const pairStatus = () => rpc('gymlog_pair_status');
export const pairCreate = () => rpc('gymlog_pair_create');
export const pairJoin = code => rpc('gymlog_pair_join', { p_code: code });
export const unpair = () => rpc('gymlog_unpair');
export async function publishShared(data) {
  if (!client || !user) return false;
  const key = 'gymlog.sharedSent.' + user.id, json = JSON.stringify(data);
  if (localStorage.getItem(key) === json) return true;
  const { error } = await client.from(SHARED_TABLE).upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
  if (error) return false;
  localStorage.setItem(key, json);
  return true;
}
export function forgetShared() { if (user) localStorage.removeItem('gymlog.sharedSent.' + user.id); }
// ---------- Mehrere Verbindungen (braucht setup-verbindungen.sql) ----------
// Pro verbundener Person eine eigene Zusammenfassung (gymlog_shared_to) mit genau den freigegebenen Bereichen.
const SHARED_TO = 'gymlog_shared_to';
export const linksList = () => rpc('gymlog_links_list');
export const inviteStatus = () => rpc('gymlog_invite_status');
export const inviteCreate = () => rpc('gymlog_invite_create');
export const inviteJoin = code => rpc('gymlog_invite_join', { p_code: code });
export const permSet = (other, perms) => rpc('gymlog_perm_set', { other, p: perms });
export const unlink = other => rpc('gymlog_unlink', { other });
const sentKey = viewer => `gymlog.sentTo.${user?.id}.${viewer}`;
export async function publishTo(viewer, data) {
  if (!client || !user) return false;
  const json = JSON.stringify(data);
  if (localStorage.getItem(sentKey(viewer)) === json) return true;
  const { error } = await client.from(SHARED_TO).upsert({ owner: user.id, viewer, data, updated_at: new Date().toISOString() });
  if (error) return false;
  localStorage.setItem(sentKey(viewer), json);
  return true;
}
export function forgetSentTo(viewer) { if (user) localStorage.removeItem(sentKey(viewer)); }
// Alle Zusammenfassungen, die andere für mich veröffentlicht haben → { [owner]: data }
export async function fetchSharedToMe() {
  if (!client || !user) throw new Error('offline');
  const { data, error } = await client.from(SHARED_TO).select('owner, data, updated_at').eq('viewer', user.id);
  if (error) throw partnerError(error);
  return Object.fromEntries((data || []).map(r => [r.owner, { ...r.data, updatedAt: r.updated_at }]));
}

// Zusammenfassung der verbundenen Person (RLS liefert nur deren Zeile)
export async function fetchPartner() {
  if (!client || !user) throw new Error('offline');
  const { data, error } = await client.from(SHARED_TABLE).select('data, updated_at').neq('user_id', user.id).maybeSingle();
  if (error) throw partnerError(error);
  return data ? { ...data.data, updatedAt: data.updated_at } : null;
}

// ---------- Rezepte (Cloud: braucht setup-rezepte.sql, Link-Import zusätzlich die Edge Function) ----------
// Rezepte liegen in einer eigenen Tabelle, damit beide Personen eines Paares darauf zugreifen können.
// Lokaler Modus: nur zum Ausprobieren im Browser (ohne Link-Import).
const RECIPE_TABLE = 'gymlog_recipes', RECIPE_BUCKET = 'gymlog-recipes';
const recipeKey = () => 'gymlog.recipes.' + (user?.id || 'local');
export function cachedRecipes() { try { return JSON.parse(localStorage.getItem(recipeKey())) || []; } catch { return []; } }
function setRecipeCache(list) { try { localStorage.setItem(recipeKey(), JSON.stringify(list)); } catch { /* Speicher voll: Liste kommt beim nächsten Mal aus dem Netz */ } }
function recipeError(error) {
  const m = error?.message || String(error || '');
  if (/gymlog_recipes|schema cache|does not exist|PGRST20|bucket not found|42P01/i.test(m)) return new Error('setup');
  if (/fetch|network|Failed to send/i.test(m) || !navigator.onLine) return new Error('offline');
  return new Error(m || 'error');
}
export async function fetchRecipes() {
  if (!cloudEnabled) return cachedRecipes();
  if (!client || !user) throw new Error('offline');
  let res; try { res = await client.from(RECIPE_TABLE).select('id, owner, data, updated_at'); } catch (e) { throw recipeError(e); }
  if (res.error) throw recipeError(res.error);
  const list = res.data.map(r => ({ ...r.data, id: r.id, owner: r.owner, updatedAt: r.updated_at }));
  setRecipeCache(list);
  return list;
}
export async function saveRecipe(r) {
  const { owner, updatedAt, ...data } = r;
  const now = new Date().toISOString();
  if (!cloudEnabled) {
    const list = cachedRecipes().filter(x => x.id !== r.id);
    const saved = { ...data, owner: 'local', updatedAt: now };
    list.push(saved); setRecipeCache(list);
    return saved;
  }
  if (!client || !user) throw new Error('offline');
  let res;
  try {
    res = owner
      ? await client.from(RECIPE_TABLE).update({ data, updated_at: now }).eq('id', r.id).select('owner').single()
      : await client.from(RECIPE_TABLE).insert({ id: r.id, data, updated_at: now }).select('owner').single();
  } catch (e) { throw recipeError(e); }
  if (res.error) throw recipeError(res.error);
  const saved = { ...data, owner: res.data.owner, updatedAt: now };
  setRecipeCache([...cachedRecipes().filter(x => x.id !== r.id), saved]);
  return saved;
}
export async function deleteRecipe(r) {
  if (cloudEnabled) {
    if (!client || !user) throw new Error('offline');
    const files = [r.image, r.pdf].filter(p => p && !String(p).startsWith('data:'));
    if (files.length) await client.storage.from(RECIPE_BUCKET).remove(files).catch(() => {});
    const { error } = await client.from(RECIPE_TABLE).delete().eq('id', r.id);
    if (error) throw recipeError(error);
  }
  setRecipeCache(cachedRecipes().filter(x => x.id !== r.id));
}
const blobToDataUrl = blob => new Promise((ok, fail) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = fail; fr.readAsDataURL(blob); });
// Lädt eine Datei (PDF oder Bild) hoch und liefert den Speicherpfad
export async function uploadRecipeFile(owner, name, blob) {
  if (!cloudEnabled) return blobToDataUrl(blob);
  if (!client || !user) throw new Error('offline');
  const path = `${owner || user.id}/${name}`;
  const { error } = await client.storage.from(RECIPE_BUCKET).upload(path, blob, { upsert: true, contentType: blob.type });
  if (error) throw recipeError(error);
  return path;
}
export async function removeRecipeFile(path) {
  if (cloudEnabled && client && path && !String(path).startsWith('data:')) await client.storage.from(RECIPE_BUCKET).remove([path]).catch(() => {});
}
const signed = new Map();
// Adresse zum Anzeigen einer Datei (zeitlich begrenzt gültig, da der Speicher privat ist)
export async function recipeFileUrl(path) {
  if (!path) return null;
  if (String(path).startsWith('data:')) return path;
  const hit = signed.get(path);
  if (hit && hit.until > Date.now()) return hit.url;
  const { data, error } = await client.storage.from(RECIPE_BUCKET).createSignedUrl(path, 3600);
  if (error) throw recipeError(error);
  signed.set(path, { url: data.signedUrl, until: Date.now() + 50 * 60000 });
  return data.signedUrl;
}
export async function recipeFileData(path) {
  const url = await recipeFileUrl(path);
  if (!url || url.startsWith('data:')) return url;
  const res = await fetch(url); if (!res.ok) throw new Error('offline');
  return blobToDataUrl(await res.blob());
}
// Rezept-Webseite über die Edge Function "rezept-import" auslesen
export async function importRecipeUrl(url) {
  if (!cloudEnabled) throw new Error('local');
  if (!client || !user) throw new Error('offline');
  let res; try { res = await client.functions.invoke('rezept-import', { body: { url } }); } catch { throw new Error('offline'); }
  if (res.error) {
    const st = res.error.context?.status;
    let body = null; try { body = await res.error.context?.json(); } catch { /* keine Details */ }
    if (st === 404 && !body?.error) throw new Error('setup_fn');
    if (body?.error) throw Object.assign(new Error(body.error), { detail: body.detail || '' });
    if (st === 503 || st === 504 || st === 546) throw Object.assign(new Error('fn_down'), { detail: `fn_${st}` });
    if (st === 401 || st === 403) throw Object.assign(new Error('auth'), { detail: `http_${st}` });
    throw Object.assign(new Error(navigator.onLine ? (res.error.name === 'FunctionsFetchError' ? 'setup_fn' : 'unreachable') : 'offline'), { detail: st ? `fn_${st}` : res.error.name || '' });
  }
  return res.data;
}

// ---------- Sicherung ----------
export function exportJson() { return JSON.stringify(cloudEnabled ? toDoc() : state, null, 2); }
export function importJson(text) {
  const parsed = JSON.parse(text);
  if (cloudEnabled) {
    // Akzeptiert eine Cloud-Sicherung oder ein Profil aus einer lokalen Sicherung
    let doc = parsed;
    if (Array.isArray(parsed.profiles)) {
      const p = parsed.profiles.find(x => x.id === parsed.active) || parsed.profiles[0];
      if (!p) throw new Error('Ungültige Datei');
      doc = { profile: { name: p.name, color: p.color }, ...parsed.data[p.id] };
    }
    if (!Array.isArray(doc.sessions)) throw new Error('Ungültige Datei');
    applyDoc(doc);
  } else {
    if (!parsed || !Array.isArray(parsed.profiles) || typeof parsed.data !== 'object') throw new Error('Ungültige Datei');
    state = parsed;
  }
  save();
}
